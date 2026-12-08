// Dooreto: app shell. Owns state, the map, and all user actions.
import { store } from "./store.js";
import { ICON, catIcon } from "./icons.js";
import { esc, fa, clamp, haversine, debounce, fmtDistance } from "./util.js";
import { CATS } from "./taxonomy.js";
import { planRoutes, decorate, recalc, replaceStop, removeStop, insertStop, walkSpeed, alternativesFor, replaceWith } from "./planner.js";
import { walkingRoute, instruction } from "./router.js";
import { getWeather } from "./weather.js";
import { shareUrl, googleMapsUrl, placeMapsUrl, toGpx, download, decodeRoute } from "./share.js";
import { weekDays, listVenues, loadEvents } from "./events.js";
import * as V from "./views.js";

const DEFAULT_START = { lat: 35.7158, lon: 51.4094, label: "میدان ولیعصر", source: "default" };
const TEHRAN = { minLat: 35.55, maxLat: 35.86, minLon: 51.15, maxLon: 51.7 };
const ARRIVE_M = 45;
const $ = (s) => document.querySelector(s);
const wide = () => matchMedia("(min-width: 900px)").matches;

const state = {
  view: "plan",
  start: { ...DEFAULT_START },
  outsideTehran: false,
  form: { size: 2, kids: false, group: "couple", mood: "calm", interests: new Set(["nature", "cafe"]), minutes: 120, pace: "normal", loop: true, timeMode: "now", time: "18:00" },
  weather: null,
  places: [],
  placeMap: new Map(),
  favs: store.favs(),
  saved: store.saved(),
  results: null,
  ctx: null,
  seed: 1,
  placeView: null,
  guide: null,
  moreOpen: false,
  picker: null,
  profile: store.profile(),
  ev: { days: weekDays(), day: 0, group: "all", list: { open: [], unknown: [] }, limit: 15, showUnknown: false, events: [] },
  sheet: "mid",
};

/* ---------------------------------------------------------------- map */
const map = L.map("map", { zoomControl: false, zoomSnap: 0.5, maxZoom: 19 }).setView([DEFAULT_START.lat, DEFAULT_START.lon], 14);
map.attributionControl.setPrefix(false);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
L.control.zoom({ position: "bottomleft" }).addTo(map);
new ResizeObserver(() => map.invalidateSize()).observe($("#map"));
const routeLayer = L.layerGroup().addTo(map);
const stopLayer = L.layerGroup().addTo(map);
const divIcon = (html, size) => L.divIcon({ className: "", html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
const startMarker = L.marker([DEFAULT_START.lat, DEFAULT_START.lon], { icon: divIcon('<div class="pin-start"></div>', 22), draggable: true, keyboard: false, zIndexOffset: 500 }).addTo(map);
let userMarker = null;
let placeMarker = null;

startMarker.on("dragend", () => { const p = startMarker.getLatLng(); setStart(p.lat, p.lng, "map"); });
map.on("click", (e) => { if (state.view === "plan") setStart(e.latlng.lat, e.latlng.lng, "map"); });

function fitTo(points) {
  if (!points.length) return;
  const b = L.latLngBounds(points);
  const opts = wide()
    ? { paddingTopLeft: [40, 80], paddingBottomRight: [460, 40] }
    : { paddingTopLeft: [24, 80], paddingBottomRight: [24, panelPx() + 16] };
  map.fitBounds(b, { ...opts, maxZoom: 16, animate: true });
}

function drawRoute(route) {
  routeLayer.clearLayers();
  stopLayer.clearLayers();
  if (route) {
    if (route.geometry) {
      L.polyline(route.geometry, { color: "#fff", weight: 9, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(routeLayer);
      L.polyline(route.geometry, { color: "#111", weight: 4.5, lineCap: "round", lineJoin: "round", dashArray: route.source === "estimate" ? "2 9" : null }).addTo(routeLayer);
    }
    route.stops.forEach((s, i) => {
      const html = `<div class="pin stop" style="--c:${CATS[s.place.c].color}"><i>${catIcon(s.place.c, 2.2)}</i><b>${fa(i + 1)}</b></div>`;
      const m = L.marker([s.place.y, s.place.x], { icon: L.divIcon({ className: "", html, iconSize: [34, 41], iconAnchor: [17, 41] }), keyboard: false, zIndexOffset: 400 })
        .bindTooltip(esc(s.place.n), { direction: "top", offset: [0, -40] }).addTo(stopLayer);
      m.on("click", () => openPlace(s.place));
    });
  }
  drawPOIs();
}

/* ------------------------------------------- category pins (all places) */
const poiLayer = L.layerGroup().addTo(map);
const hiddenCats = new Set();
const MAJOR = new Set(["park", "museum", "historic", "attraction", "viewpoint", "gallery", "fun"]);
const MID = new Set([...MAJOR, "stage", "bazaar"]);
const iconCache = {};
const poiIcon = (cat, small) => iconCache[cat + small] ||= small
  ? L.divIcon({ className: "", iconSize: [20, 20], iconAnchor: [10, 10], html: `<div class="dot" style="--c:${CATS[cat].color}">${catIcon(cat, 2.6)}</div>` })
  : L.divIcon({ className: "", iconSize: [28, 34], iconAnchor: [14, 34], html: `<div class="pin" style="--c:${CATS[cat].color}"><i>${catIcon(cat, 2.3)}</i></div>` });
let poiTimer;
const refreshPOIs = () => { clearTimeout(poiTimer); poiTimer = setTimeout(drawPOIs, 120); };

function drawPOIs() {
  poiLayer.clearLayers();
  const z = map.getZoom();
  if (!state.places.length || z < 12.5) return;
  const b = map.getBounds().pad(0.1);
  const inRoute = new Set(activeRoute()?.stops.map((s) => s.place.i) || []);
  const allow = z < 14 ? MAJOR : z < 15 ? MID : null;
  const by = {};
  for (const p of state.places) {
    if (hiddenCats.has(p.c) || (allow && !allow.has(p.c)) || inRoute.has(p.i) || !b.contains([p.y, p.x])) continue;
    (by[p.c] ||= []).push(p);
  }
  const cats = Object.keys(by);
  const cap = Math.max(24, Math.ceil((z < 14 ? 110 : z < 15 ? 180 : 300) / Math.max(cats.length, 1)));
  for (const k of cats) {
    for (const p of by[k].sort((a, c) => (c.q || 0) - (a.q || 0)).slice(0, cap)) {
      L.marker([p.y, p.x], { icon: poiIcon(k, z < 15), keyboard: false, riseOnHover: true })
        .on("click", () => openPlace(p)).bindTooltip(esc(p.n), { direction: "top", offset: [0, z < 15 ? -10 : -30] }).addTo(poiLayer);
    }
  }
}
map.on("moveend", refreshPOIs);

function renderLegend() {
  $("#legend").innerHTML = V.legend(hiddenCats);
}
$("#legend").addEventListener("click", (e) => {
  const b = e.target.closest("[data-lg]");
  if (!b) return;
  const k = b.dataset.lg;
  if (k === "all") hiddenCats.clear();
  else if (hiddenCats.size === 0) { Object.keys(CATS).forEach((c) => c !== k && hiddenCats.add(c)); } // first tap isolates one category
  else if (hiddenCats.has(k)) hiddenCats.delete(k);
  else hiddenCats.add(k);
  if (hiddenCats.size === Object.keys(CATS).length) hiddenCats.clear();
  renderLegend();
  drawPOIs();
});

/* ------------------------------------------------------- bottom sheet */
const panel = $("#panel");
const panelPx = (mode = state.sheet) => {
  if (wide()) return 0;
  const vh = innerHeight;
  return { peek: 210, mid: Math.round(vh * 0.56), full: Math.round(vh * 0.9) }[mode];
};
function setSheet(mode) {
  state.sheet = mode;
  if (!wide()) panel.style.setProperty("--panel-h", panelPx(mode) + "px");
}
(() => {
  const handle = $("#handle");
  let startY, startH, moved;
  handle.addEventListener("pointerdown", (e) => { startY = e.clientY; startH = panel.offsetHeight; moved = false; handle.setPointerCapture(e.pointerId); panel.classList.add("dragging"); });
  handle.addEventListener("pointermove", (e) => {
    if (startY == null) return;
    const dy = startY - e.clientY;
    if (Math.abs(dy) > 4) moved = true;
    panel.style.setProperty("--panel-h", clamp(startH + dy, 150, innerHeight * 0.92) + "px");
  });
  const end = () => {
    if (startY == null) return;
    panel.classList.remove("dragging");
    const h = panel.offsetHeight;
    const modes = ["peek", "mid", "full"];
    let next;
    if (!moved) next = modes[(modes.indexOf(state.sheet) + 1) % 3];
    else next = modes.reduce((a, b) => (Math.abs(panelPx(b) - h) < Math.abs(panelPx(a) - h) ? b : a));
    startY = null;
    setSheet(next);
  };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
  handle.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSheet(state.sheet === "full" ? "mid" : "full"); } });
  addEventListener("resize", () => { map.invalidateSize(); if (!wide()) setSheet(state.sheet); });
})();

/* -------------------------------------------------------------- render */
function render() {
  const body = $("#content");
  const v = state.view;
  const html = {
    plan: () => V.viewPlan(state), loading: () => V.viewLoading(), empty: () => V.viewEmpty(),
    results: () => V.viewResults(state), place: () => V.viewPlace(state), guide: () => V.viewGuide(state),
    events: () => V.viewEvents(state), profile: () => V.viewProfile(state), about: () => V.viewAbout(state),
  }[v]();
  const focus = document.activeElement?.closest?.("[data-act]");
  const key = focus && [focus.dataset.act, focus.dataset.id];
  const top = body.dataset.view === v ? body.scrollTop : 0;
  body.innerHTML = html;
  body.dataset.view = v;
  body.scrollTop = top;
  $("#tabbar").innerHTML = V.tabbar(v);
  $("#legend").hidden = v !== "plan";
  $("#map").classList.toggle("has-route", ["results", "place", "guide"].includes(v) && !!state.results);
  if (key) body.querySelector(`[data-act="${key[0]}"]${key[1] != null ? `[data-id="${CSS.escape(key[1])}"]` : ""}`)?.focus({ preventScroll: true });
  const more = body.querySelector("details.more");
  if (more) { more.open = state.moreOpen; more.addEventListener("toggle", () => { state.moreOpen = more.open; }); }
}

let toastTimer;
function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

function go(view, sheet) {
  state.view = view;
  if (sheet) setSheet(sheet);
  render();
}

/* ------------------------------------------------------------ location */
const inTehran = (lat, lon) => lat >= TEHRAN.minLat && lat <= TEHRAN.maxLat && lon >= TEHRAN.minLon && lon <= TEHRAN.maxLon;
let lastWeatherAt = null;

function setStart(lat, lon, source, label = null) {
  state.start = { lat, lon, source, label };
  state.outsideTehran = !inTehran(lat, lon);
  startMarker.setLatLng([lat, lon]);
  if (state.view === "plan") render();
  if (!label) reverseLabel(lat, lon);
  if (!lastWeatherAt || haversine(lastWeatherAt, { lat, lon }) > 5000) refreshWeather();
}

const reverseLabel = debounce(async (lat, lon) => {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=fa&lat=${lat}&lon=${lon}`);
    const d = await r.json();
    const a = d.address || {};
    const label = [a.road || d.name, a.suburb || a.neighbourhood || a.city_district].filter(Boolean).join("، ");
    const cur = state.start;
    if (label && cur.lat === lat && cur.lon === lon) { cur.label = label; if (state.view === "plan") render(); }
  } catch { /* label stays generic */ }
}, 600);

async function refreshWeather() {
  lastWeatherAt = { lat: state.start.lat, lon: state.start.lon };
  state.weather = await getWeather(state.start.lat, state.start.lon);
  const el = $("#weather");
  if (state.weather) { el.hidden = false; el.textContent = `${state.weather.icon} ${fa(state.weather.temp)}°`; el.title = state.weather.label; }
  else el.hidden = true;
}

function locate() {
  if (!navigator.geolocation) return toast("مرورگرت موقعیت مکانی رو پشتیبانی نمی‌کنه. روی نقشه بزن.");
  toast("دارم موقعیتت رو پیدا می‌کنم…");
  navigator.geolocation.getCurrentPosition(
    (p) => {
      setStart(p.coords.latitude, p.coords.longitude, "gps");
      map.setView([p.coords.latitude, p.coords.longitude], 15);
      if (!inTehran(p.coords.latitude, p.coords.longitude)) toast("به نظر می‌رسه تهران نیستی. دورتو فعلاً فقط تهران رو می‌شناسه.", 4000);
    },
    () => toast("به موقعیتت دسترسی نداشتم. روی نقشه بزن یا جایی رو جست‌وجو کن.", 3800),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
  );
}

function openSearch() {
  const ov = $("#overlay");
  ov.className = "sheet-modal";
  ov.hidden = false;
  ov.innerHTML = `<div role="dialog" aria-label="جست‌وجوی مکان"><div class="row"><h2>از کجا شروع کنیم؟</h2><button class="icon-btn" data-ov="close" aria-label="بستن">${ICON.close}</button></div>
    <input id="q" type="search" placeholder="مثلاً: میدان تجریش، پارک ملت…" autocomplete="off" style="border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;min-height:48px;background:#fff">
    <div id="q-res" class="card-list"></div></div>`;
  const input = $("#q"), res = $("#q-res");
  input.focus();
  const run = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) { res.innerHTML = ""; return; }
    res.innerHTML = '<p class="muted">در حال جست‌وجو…</p>';
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=fa&countrycodes=ir&viewbox=51.15,35.86,51.7,35.55&bounded=1&q=${encodeURIComponent(q)}`);
      const list = await r.json();
      res.innerHTML = list.length
        ? list.map((x, i) => `<button class="card" data-ov="pick" data-i="${i}" style="text-align:start">${esc(x.display_name.split("،").slice(0, 3).join("،"))}</button>`).join("")
        : '<p class="muted">چیزی پیدا نشد.</p>';
      res._list = list;
    } catch { res.innerHTML = '<p class="muted">جست‌وجو الان کار نمی‌کنه. روی نقشه بزن.</p>'; }
  }, 450);
  input.addEventListener("input", run);
  ov.onclick = (e) => {
    const t = e.target.closest("[data-ov]");
    if (e.target === ov || t?.dataset.ov === "close") closeOverlay();
    else if (t?.dataset.ov === "pick") {
      const x = res._list[+t.dataset.i];
      setStart(+x.lat, +x.lon, "search", x.display_name.split("،")[0]);
      map.setView([+x.lat, +x.lon], 15);
      closeOverlay();
    }
  };
}
function closeOverlay() { const ov = $("#overlay"); ov.hidden = true; ov.innerHTML = ""; ov.onclick = null; }

/* -------------------------------------------------------------- planning */
function buildCtx() {
  const f = state.form;
  let startTime = new Date();
  if (f.timeMode === "custom") {
    const [h, m] = f.time.split(":").map(Number);
    startTime = new Date(); startTime.setHours(h, m, 0, 0);
    if (startTime < Date.now() - 30 * 60000) startTime.setDate(startTime.getDate() + 1);
  }
  const w = state.weather;
  const soon = Math.abs(startTime - Date.now()) < 3 * 3600000;
  return {
    start: { lat: state.start.lat, lon: state.start.lon }, places: state.places,
    interests: new Set(f.interests), mood: f.mood, group: f.group, size: f.size,
    minutes: f.minutes, pace: f.pace, loop: f.loop, startTime,
    weather: w ? (soon ? w : { sunrise: w.sunrise, sunset: w.sunset }) : null,
    favorites: state.favs, exclude: new Set(),
  };
}

const routePoints = (route, ctx) => {
  const pts = [ctx.start, ...route.stops.map((s) => ({ lat: s.place.y, lon: s.place.x }))];
  if (route.loop && route.stops.length) pts.push(ctx.start);
  return pts;
};

/** Fetch the real walking path, adopt its legs, and trim stops if it turns out too long. */
async function realize(route, ctx, depth = 0, trim = true) {
  const res = await walkingRoute(routePoints(route, ctx), walkSpeed(ctx));
  route.geometry = res.geometry;
  route.source = res.source;
  route.wp = res.waypoints;
  route.legs = res.legs;
  recalc(route, ctx);
  if (trim && res.source === "osm" && route.totals.totalMin > ctx.minutes * 1.15 && route.stops.length > 2 && depth < 3) {
    let worst = 0;
    route.stops.forEach((s, i) => { if (s.leg.duration > route.stops[worst].leg.duration) worst = i; });
    route.stops.splice(worst, 1);
    decorate(route, ctx);
    return realize(route, ctx, depth + 1);
  }
  return route;
}

async function generate() {
  go("loading", "mid");
  await new Promise((r) => setTimeout(r, 40)); // let the loading view paint
  const ctx = buildCtx();
  const { routes } = planRoutes(ctx, state.seed);
  if (!routes.length) { drawRoute(null); return go("empty"); }
  state.ctx = ctx;
  state.results = { routes, active: 0, mode: "compact" };
  // Only the first option waits for the real walking path; the others load while the user reads.
  routes.forEach((r, i) => { if (i) r._p = realize(r, ctx).then(() => { if (state.results?.routes === routes && routes[state.results.active] === r) { drawRoute(r); if (state.view === "results") render(); } }); });
  await realize(routes[0], ctx);
  persistPrefs();
  showResults();
}

async function ensureRealized(r) {
  if (r.geometry) return;
  toast("دارم مسیر پیاده رو حساب می‌کنم…", 8000);
  await (r._p ||= realize(r, state.ctx));
  $("#toast").classList.remove("show");
}

function showResults() {
  const r = state.results.routes[state.results.active];
  drawRoute(r);
  go("results", "mid");
  fitTo([[state.start.lat, state.start.lon], ...(r.geometry || r.stops.map((s) => [s.place.y, s.place.x]))]);
}

const activeRoute = () => state.results?.routes[state.results.active];

async function mutate(next, msg = "در حال به‌روزرسانی مسیر…") {
  toast(msg, 8000);
  await realize(next, state.ctx, 0, false); // the user chose this stop, so never auto-trim it
  state.results.routes[state.results.active] = next;
  $("#toast").classList.remove("show");
  drawRoute(next);
  render();
}

async function openSavedLike({ start, ids, loop, label, name }) {
  const ctx0 = buildCtx();
  state.start = { lat: start.lat, lon: start.lon, source: "saved", label: label || null };
  state.outsideTehran = !inTehran(start.lat, start.lon);
  startMarker.setLatLng([start.lat, start.lon]);
  state.form.loop = loop;
  const ctx = { ...ctx0, start: { lat: start.lat, lon: start.lon }, loop };
  const stops = ids.map((id) => state.placeMap.get(id)).filter(Boolean).map((p) => ({ place: p, dwell: dwellFor(p) }));
  if (!stops.length) return toast("جاهای این مسیر پیدا نشدن.");
  const route = decorate({ kind: "saved", label: name || "مسیر ذخیره‌شده", loop, stops, rejected: [] }, ctx);
  go("loading", "mid");
  await realize(route, ctx);
  state.ctx = ctx;
  state.results = { routes: [route], active: 0, mode: "compact" };
  if (!label) reverseLabel(start.lat, start.lon);
  showResults();
}
const dwellFor = (p) => { const d = CATS[p.c].dwell; return Array.isArray(d) ? d[(p.s || 1) - 1] : d; };

function refreshEvents() {
  const ev = state.ev;
  ev.days = weekDays();
  ev.list = listVenues(state.places, { day: ev.days[ev.day], group: ev.group, start: state.start });
}

function persistPrefs() {
  const f = state.form;
  store.setPrefs({ ...f, interests: [...f.interests], start: state.start.source === "default" ? null : { lat: state.start.lat, lon: state.start.lon, label: state.start.label } });
}

/* ------------------------------------------------------------- place view */
function openPlace(place) {
  state.placeView = { place, from: state.view === "place" ? state.placeView.from : state.view };
  placeMarker?.remove();
  placeMarker = L.circleMarker([place.y, place.x], { radius: 12, color: "#0e9488", weight: 3, fillColor: "#fff", fillOpacity: 0.9 }).addTo(map);
  map.panTo([place.y, place.x], { animate: true });
  go("place", "mid");
}

/* ---------------------------------------------------------------- picker */
function openPicker(idx) {
  const route = activeRoute();
  const by = alternativesFor(route, idx, state.ctx);
  const cats = Object.keys(by);
  if (!cats.length) return toast("جای مناسبی نزدیک این توقف پیدا نکردم.");
  const own = idx == null ? null : route.stops[idx].place.c;
  state.picker = { idx, by, cat: by[own] ? own : cats[0] };
  const ov = $("#overlay");
  ov.className = "sheet-modal";
  ov.hidden = false;
  paintPicker();
  ov.onclick = async (e) => {
    const t = e.target.closest("[data-pk]");
    if (e.target === ov || t?.dataset.pk === "close") return closePicker();
    if (!t) return;
    if (t.dataset.pk === "cat") { state.picker.cat = t.dataset.id; paintPicker(); }
    else if (t.dataset.pk === "pick") {
      const place = state.placeMap.get(t.dataset.id);
      const { idx: at } = state.picker;
      const r = activeRoute();
      closePicker();
      await mutate(at == null ? insertStop(r, place, state.ctx) : replaceWith(r, at, place, state.ctx), at == null ? "دارم به مسیر اضافه‌ش می‌کنم…" : "دارم جاش رو عوض می‌کنم…");
    }
  };
}
function paintPicker() { const ov = $("#overlay"); const top = ov.firstElementChild?.scrollTop || 0; ov.innerHTML = V.viewPicker(state); if (ov.firstElementChild) ov.firstElementChild.scrollTop = top; }
function closePicker() { state.picker = null; closeOverlay(); }

/* ---------------------------------------------------------------- guide */
let wakeLock = null;
function startGuide() {
  const route = activeRoute();
  if (!route?.stops.length) return;
  const g = state.guide = { route, i: 0, step: 0, pos: null, gps: false, arrived: false, done: false, sim: null, watch: null, instr: null, distToTarget: null, remainMin: null };
  go("guide", "mid");
  if (navigator.geolocation) {
    g.watch = navigator.geolocation.watchPosition(
      (p) => { g.gps = true; if (!g.sim) onPosition({ lat: p.coords.latitude, lon: p.coords.longitude }); },
      () => { g.gps = false; if (state.guide === g) render(); },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 },
    );
  }
  navigator.wakeLock?.request("screen").then((l) => { wakeLock = l; }).catch(() => {});
}

function guideTargets(g) {
  const pts = g.route.wp || [];
  const t = g.route.stops.map((s, i) => pts[i + 1] || { lat: s.place.y, lon: s.place.x });
  if (g.route.loop) t.push(state.ctx.start);
  return t;
}

function onPosition(pos) {
  const g = state.guide;
  if (!g || g.done) return;
  g.pos = pos;
  if (!userMarker) userMarker = L.marker([pos.lat, pos.lon], { icon: divIcon('<div class="pin-user"></div>', 18), keyboard: false, zIndexOffset: 900 }).addTo(map);
  userMarker.setLatLng([pos.lat, pos.lon]);
  map.panTo([pos.lat, pos.lon], { animate: true });
  const targets = guideTargets(g);
  const target = targets[g.i];
  const d = haversine(pos, target);
  g.distToTarget = d;
  const steps = g.route.legs[g.i]?.steps || [];
  const loc = (s) => ({ lat: s.maneuver.location[1], lon: s.maneuver.location[0] });
  while (g.step + 1 < steps.length - 1 && haversine(pos, loc(steps[g.step + 1])) < 25) g.step++;
  const up = steps[g.step + 1];
  g.instr = up ? `${haversine(pos, loc(up)) > 30 ? fmtDistance(haversine(pos, loc(up))) + " دیگه، " : ""}${instruction(up)}` : "مستقیم برو تا مقصد";
  const speed = walkSpeed(state.ctx);
  g.remainMin = (d * 1.2) / speed + g.route.legs.slice(g.i + 1).reduce((a, l) => a + l.distance / speed, 0);
  if (d < ARRIVE_M && !g.arrived) arrive();
  else if (state.view === "guide") render();
}

function countWalk(route) {
  state.profile.walks += 1;
  state.profile.meters += route.totals.walkM;
  store.setProfile(state.profile);
}

function arrive() {
  const g = state.guide;
  if (g.i >= g.route.stops.length) { g.done = true; stopSim(); countWalk(g.route); }
  else g.arrived = true;
  render();
}

function stopSim() { const g = state.guide; if (g?.sim) { clearInterval(g.sim); g.sim = null; } }

function toggleDemo() {
  const g = state.guide;
  if (g.sim) { stopSim(); return render(); }
  const pts = resample(g.route.geometry, 28);
  let idx = 0;
  g.sim = setInterval(() => {
    if (g.arrived || g.done) return;
    idx = Math.min(idx + 1, pts.length - 1);
    onPosition({ lat: pts[idx][0], lon: pts[idx][1] });
    if (idx >= pts.length - 1) { stopSim(); if (!g.arrived && !g.done) arrive(); }
  }, 450);
  render();
}

function resample(geom, step) {
  const out = [geom[0]];
  let carry = 0;
  for (let i = 1; i < geom.length; i++) {
    const a = { lat: geom[i - 1][0], lon: geom[i - 1][1] }, b = { lat: geom[i][0], lon: geom[i][1] };
    const seg = haversine(a, b);
    let pos = step - carry;
    while (pos <= seg) { const t = pos / seg; out.push([a.lat + (b.lat - a.lat) * t, a.lon + (b.lon - a.lon) * t]); pos += step; }
    carry = seg - (pos - step);
  }
  out.push(geom[geom.length - 1]);
  return out;
}

function endGuide() {
  const g = state.guide;
  if (g) { stopSim(); if (g.watch != null) navigator.geolocation.clearWatch(g.watch); }
  wakeLock?.release?.().catch(() => {}); wakeLock = null;
  userMarker?.remove(); userMarker = null;
  state.guide = null;
}

/* ---------------------------------------------------------------- actions */
/** Group type follows from head count, plus the "with kids" switch. */
function syncGroup() {
  const f = state.form;
  f.group = f.kids ? "family" : f.size === 1 ? "solo" : f.size === 2 ? "couple" : "friends";
}

const actions = {
  tab(id) {
    if (state.guide && id !== "plan") return toast("اول پیاده‌روی رو تموم کن یا راهنما رو ببند.");
    if (id === "plan") go(state.guide ? "guide" : state.results ? "results" : "plan", ["plan", "results"].includes(state.view) ? undefined : "mid");
    else if (id === "events") { refreshEvents(); go("events", "full"); }
    else go(id, "full");
  },
  "ev-day"(id) { state.ev.day = +id; state.ev.limit = 15; refreshEvents(); render(); },
  "ev-cat"(id) { state.ev.group = id; state.ev.limit = 15; refreshEvents(); render(); },
  "ev-more"() { state.ev.limit += 15; render(); },
  "ev-unknown"() { state.ev.showUnknown = true; render(); },
  locate, "search-start": openSearch, generate,
  about() { go("about", "mid"); },
  size(id) { state.form.size = clamp(state.form.size + +id, 1, 12); syncGroup(); render(); },
  kids() { state.form.kids = !state.form.kids; syncGroup(); render(); },
  mood(id) { state.form.mood = id; render(); },
  interest(id) { const s = state.form.interests; s.has(id) ? s.delete(id) : s.add(id); render(); },
  minutes(id) { state.form.minutes = +id; render(); },
  pace(id) { state.form.pace = id; persistPrefs(); render(); },
  loop(id) { state.form.loop = id === "1"; persistPrefs(); render(); },
  timemode(id) { state.form.timeMode = id; render(); },
  edit() { go("plan", "mid"); },
  async variant(id) {
    const r = state.results.routes[+id];
    await ensureRealized(r);
    state.results.active = +id;
    showResults();
  },
  reroll() { state.seed += 1; generate(); },
  place(id) { const p = state.placeMap.get(id); if (p) openPlace(p); },
  back() {
    placeMarker?.remove(); placeMarker = null;
    const from = state.placeView?.from || "plan";
    if (from === "results" && state.results) showResults();
    else go(from === "results" ? "plan" : from);
  },
  fav(id) {
    state.favs.has(id) ? state.favs.delete(id) : state.favs.add(id);
    store.setFavs(state.favs);
    render();
  },
  mode(id) { state.results.mode = id; render(); },
  swap(id) { openPicker(+id); },
  "add-stop"() { openPicker(null); },
  async replace(id) {
    const next = replaceStop(activeRoute(), +id, state.ctx);
    if (!next) return toast("جایگزین مناسبی نزدیکش پیدا نکردم.");
    await mutate(next);
  },
  async remove(id) {
    const r = activeRoute();
    if (r.stops.length <= 1) return toast("مسیر باید حداقل یه توقف داشته باشه.");
    await mutate(removeStop(r, +id, state.ctx));
  },
  async "add-place"(id) {
    const p = state.placeMap.get(id);
    await mutate(insertStop(activeRoute(), p, state.ctx), "دارم به مسیر اضافه‌ش می‌کنم…");
  },
  async "remove-place"(id) {
    const r = activeRoute();
    const i = r.stops.findIndex((s) => s.place.i === id);
    if (i < 0 || r.stops.length <= 1) return;
    await mutate(removeStop(r, i, state.ctx));
  },
  save() {
    const r = activeRoute();
    const first = r.stops[0].place.n;
    const item = {
      id: Date.now().toString(36), name: `${r.title} · ${first}`, savedAt: Date.now(), ids: r.stops.map((s) => s.place.i),
      loop: r.loop, start: { lat: state.start.lat, lon: state.start.lon }, startLabel: state.start.label,
    };
    state.saved = [item, ...state.saved].slice(0, 30);
    store.setSaved(state.saved);
    toast("مسیر ذخیره شد.");
  },
  async share() {
    const url = shareUrl(activeRoute(), state.start);
    try {
      if (navigator.share) await navigator.share({ title: "مسیر دورتو", text: `یه مسیر پیاده‌روی تو تهران: ${activeRoute().title}`, url });
      else { await navigator.clipboard.writeText(url); toast("لینک مسیر کپی شد."); }
    } catch (e) {
      if (e?.name !== "AbortError") { try { await navigator.clipboard.writeText(url); toast("لینک مسیر کپی شد."); } catch { toast("نشد لینک رو کپی کنم."); } }
    }
  },
  gmaps() { window.open(googleMapsUrl(activeRoute(), state.start), "_blank", "noopener"); },
  "place-maps"(id) { window.open(placeMapsUrl(state.placeMap.get(id)), "_blank", "noopener"); },
  gpx() {
    const r = activeRoute();
    download("dooreto-route.gpx", toGpx(r, r.geometry || [], r.title));
  },
  guide: startGuide,
  "arrive-now"() { arrive(); },
  "next-stop"() {
    const g = state.guide;
    g.i += 1; g.step = 0; g.arrived = false;
    if (g.i >= g.route.stops.length && !g.route.loop) { g.done = true; stopSim(); countWalk(g.route); }
    render();
  },
  demo: toggleDemo,
  "stop-guide"() { endGuide(); go("results", "mid"); },
  "finish-guide"() { endGuide(); go("results", "mid"); },
  "open-saved"(id) {
    const x = state.saved.find((s) => s.id === id);
    if (x) openSavedLike({ start: x.start, ids: x.ids, loop: x.loop, label: x.startLabel, name: x.name });
  },
  "del-saved"(id) { state.saved = state.saved.filter((s) => s.id !== id); store.setSaved(state.saved); render(); },
  "clear-data"() {
    if (!confirm("همه‌ی مسیرهای ذخیره‌شده و علاقه‌مندی‌ها پاک بشن؟")) return;
    store.clear(); state.saved = []; state.favs = new Set(); render(); toast("پاک شد.");
  },
};

$("#panel").addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el.dataset.id);
});
$("#btn-locate").innerHTML = ICON.locate;
$("#btn-locate").addEventListener("click", () => { locate(); });

$("#panel").addEventListener("input", (e) => {
  if (e.target.dataset.bind === "minutes") {
    const m = +e.target.value;
    state.form.minutes = m;
    e.target.style.setProperty("--pct", ((m - 30) / 270) * 100 + "%");
    const out = document.querySelector(".value");
    if (out) out.textContent = m >= 60 ? (m % 60 ? `${fa(Math.floor(m / 60))} ساعت و ${fa(m % 60)} دقیقه` : `${fa(m / 60)} ساعت`) : `${fa(m)} دقیقه`;
    document.querySelectorAll('[data-act="minutes"]').forEach((c) => c.setAttribute("aria-pressed", String(+c.dataset.id === m)));
  }
});
$("#panel").addEventListener("change", (e) => { if (e.target.dataset.bind === "time") state.form.time = e.target.value || "18:00"; });
$("#panel").addEventListener("input", (e) => {
  if (e.target.dataset.bind !== "name") return;
  state.profile.name = e.target.value.slice(0, 24);
  store.setProfile(state.profile);
  const av = document.querySelector(".avatar");
  if (av) av.textContent = state.profile.name.trim().charAt(0) || "د";
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#overlay").hidden) closeOverlay(); });

/* ------------------------------------------------------------------ boot */
function showWelcome() {
  const ov = $("#overlay");
  ov.className = "overlay";
  ov.hidden = false;
  const row = (icon, text) => `<div><span class="ico">${icon}</span><span>${text}</span></div>`;
  ov.innerHTML = `<div class="modal" role="dialog" aria-label="خوش اومدی">
    <img class="welcome-logo" src="assets/brand/logo-wordmark.svg" alt="دورتو" height="44">
    <h1>اطراف تو، پر از جاهایی که هنوز ندیدی</h1>
    <p class="muted">بگو کجایی، چند نفرید، حالت چطوره و چی دوست داری. دورتو یه مسیر پیاده‌روی تو تهران برات می‌چینه.</p>
    <div class="welcome-list">
      ${row(ICON.walk, "مسیر پیاده‌ی واقعی، نه خط مستقیم")}
      ${row(catIcon("gallery"), "هر دسته یه رنگ و آیکون داره")}
      ${row(ICON.swap, "از هر توقفی خوشت نیومد، عوضش کن")}
    </div>
    <button class="cta" id="go"><span>بزن بریم</span></button></div>`;
  $("#go").addEventListener("click", () => { store.setSeen(); closeOverlay(); });
}

async function boot() {
  const prefs = store.prefs();
  if (prefs.minutes) {
    Object.assign(state.form, { size: prefs.size ?? 2, kids: prefs.kids ?? false, mood: prefs.mood ?? "calm", minutes: prefs.minutes, pace: prefs.pace ?? "normal", loop: prefs.loop ?? true });
    if (Array.isArray(prefs.interests)) state.form.interests = new Set(prefs.interests);
  }
  if (prefs.start) { state.start = { ...prefs.start, source: "saved" }; startMarker.setLatLng([prefs.start.lat, prefs.start.lon]); map.setView([prefs.start.lat, prefs.start.lon], 14); }
  syncGroup();
  setSheet("mid");
  renderLegend();
  render();
  try {
    const data = await (await fetch("data/places.json")).json();
    state.places = data.places;
    state.places.forEach((p) => state.placeMap.set(p.i, p));
    drawPOIs();
    state.ev.events = await loadEvents();
  } catch {
    toast("نتونستم اطلاعات مکان‌ها رو بارگذاری کنم.", 5000);
  }
  refreshWeather();
  const shared = decodeRoute(location.hash);
  if (shared) { history.replaceState(null, "", location.pathname); openSavedLike({ ...shared, name: "مسیر اشتراکی" }); }
  else if (!store.seen()) showWelcome();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
