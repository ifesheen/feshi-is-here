// Route planner: scores places for the current mood/group/interests/time/weather,
// then assembles a walkable chain of stops that fits the time budget.
import { CATS, MOOD_W, GROUP_W, BIG_GROUP_W, dwellOf } from "./taxonomy.js";
import { haversine, rng, clamp } from "./util.js";

export const DETOUR = 1.3; // straight line -> walking distance estimate
const MEALS = new Set(["restaurant"]);

export function walkSpeed(ctx) {
  const base = { slow: 55, normal: 75, fast: 95 }[ctx.pace] || 75; // metres / minute
  let f = 1;
  if (ctx.group === "family") f *= 0.8;
  if (ctx.size >= 6) f *= 0.9;
  return base * f;
}

function walkFraction(ctx) {
  let f = ctx.group === "family" ? 0.42 : 0.5;
  const w = ctx.weather;
  if (w && (w.temp > 34 || w.temp < 2)) f *= 0.8;
  return f;
}

/** 0..1.1: is this kind of place likely to be open / pleasant at hour h? */
export function timeFit(cat, h, dow, weather) {
  const sunset = weather?.sunset ?? 18.5, sunrise = weather?.sunrise ?? 6.5;
  const night = h > sunset + 0.5 || h < sunrise;
  const within = (a, b) => h >= a && h <= b;
  switch (cat) {
    case "park": case "viewpoint": return night ? 0.3 : 1;
    case "historic": return night ? 0.6 : 1;
    case "museum": case "gallery":
      return (within(9, 17.5) ? 1 : within(17.5, 19.5) ? 0.5 : 0.1) * (dow === 1 ? 0.5 : 1);
    case "books": return within(10, 21) ? 1 : 0.2;
    case "bazaar": return within(9, 20) ? 1 : 0.2;
    case "cafe": return within(8, 23) ? 1 : 0.3;
    case "restaurant": return within(12, 15.5) || within(18, 23) ? 1.1 : within(8, 18) ? 0.7 : 0.2;
    case "sweets": return within(11, 23) ? 1 : 0.3;
    case "stage": return within(16.5, 23.5) ? 1 : 0.4;
    case "fun": return within(10, 21) ? 1 : 0.2;
    case "attraction": return within(9, 19) ? 1 : 0.5;
    default: return 1;
  }
}

function weatherFit(cat, weather) {
  if (!weather) return 1;
  const cfg = CATS[cat];
  let f = 1;
  if (weather.rain || weather.snow) f *= cfg.outdoor ? (cat === "historic" ? 0.6 : 0.35) : 1.15;
  if (weather.temp > 34 || weather.temp < 2) f *= cfg.outdoor ? 0.6 : 1.05;
  return f;
}

export function midHour(ctx) {
  const d = new Date(ctx.startTime.getTime() + (ctx.minutes / 2) * 60000);
  return { h: d.getHours() + d.getMinutes() / 60, dow: d.getDay() };
}

export function scorePlace(p, ctx, mid = midHour(ctx)) {
  const cat = CATS[p.c];
  const interest = ctx.interests.size === 0 ? 0.7 : ctx.interests.has(cat.interest) ? 1 : 0.28;
  const mood = 0.35 + 0.65 * (MOOD_W[ctx.mood]?.[p.c] ?? 0.4);
  let group = GROUP_W[ctx.group]?.[p.c] ?? 1;
  if (ctx.size >= 5) group *= BIG_GROUP_W[p.c] ?? 1;
  const time = timeFit(p.c, mid.h, mid.dow, ctx.weather);
  const quality = 0.8 + 0.12 * (p.q || 0);
  const size = p.c === "park" ? [0.75, 1, 1.2][(p.s || 1) - 1] : 1;
  const fav = ctx.favorites?.has(p.i) ? 1.3 : 1;
  return interest * mood * group * time * weatherFit(p.c, ctx.weather) * quality * size * fav;
}

const ll = (c) => ({ lat: c.p.y, lon: c.p.x });
const chain = (start, stops, loop) => {
  let m = 0, prev = start;
  for (const c of stops) { const q = ll(c); m += haversine(prev, q) * DETOUR; prev = q; }
  if (loop && stops.length) m += haversine(prev, start) * DETOUR;
  return m;
};

function bestInsertion(start, stops, c, loop) {
  let best = null;
  for (let pos = 0; pos <= stops.length; pos++) {
    const trial = stops.slice(0, pos).concat(c, stops.slice(pos));
    const total = chain(start, trial, loop);
    if (!best || total < best.total) best = { pos, total };
  }
  return best;
}

function* permutations(arr) {
  if (arr.length <= 1) { yield arr; return; }
  for (let i = 0; i < arr.length; i++) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const p of permutations(rest)) yield [arr[i], ...p];
  }
}

function bestOrder(start, stops, loop) {
  if (stops.length < 2 || stops.length > 7) return stops;
  let best = stops, bestM = chain(start, stops, loop);
  for (const perm of permutations(stops)) {
    const m = chain(start, perm, loop);
    if (m < bestM - 1) { best = perm; bestM = m; }
  }
  return best;
}

function gather(ctx, rMax, mid) {
  const out = [];
  const exclude = ctx.exclude || new Set();
  const far = rMax * 1.8;
  const perInterest = {};
  const rim = []; // beyond rMax but within the extended radius
  for (const p of ctx.places) {
    if (exclude.has(p.i)) continue;
    const d = haversine(ctx.start, { lat: p.y, lon: p.x });
    if (d > far) continue;
    const s = scorePlace(p, ctx, mid);
    if (s < 0.1) continue;
    const c = { p, s, d, dwell: dwellOf(p) };
    if (d <= rMax) {
      out.push(c);
      const k = CATS[p.c].interest;
      perInterest[k] = (perInterest[k] || 0) + 1;
    } else rim.push(c);
  }
  // A wanted interest with almost nothing close by (e.g. parks downtown) may reach further out.
  for (const k of ctx.interests) {
    if ((perInterest[k] || 0) >= 4) continue;
    rim.filter((c) => CATS[c.p.c].interest === k).sort((a, b) => b.s - a.s).slice(0, 8).forEach((c) => out.push(c));
  }
  return out;
}

/** Top candidates per category, so abundant kinds (cafes) cannot crowd out rare ones (parks). */
function balancedPool(cands, perCat = 14) {
  const by = {};
  for (const c of cands.sort((a, b) => b.s - a.s)) (by[c.p.c] ||= []).length < perCat && by[c.p.c].push(c);
  return Object.values(by).flat();
}

function build(cands, ctx, o) {
  const speed = walkSpeed(ctx);
  const rand = rng(o.seed);
  const maxStops = o.maxStops ?? clamp(2 + Math.floor(o.minutes / 40), 2, 7);
  const pool = balancedPool(cands.filter((c) => !o.exclude.has(c.p.i)));
  const minStops = o.minutes >= 90 ? 3 : 2;
  const stops = [], count = {}, covered = new Set();
  let stay = 0;
  while (stops.length < maxStops) {
    const cur = chain(ctx.start, stops, ctx.loop);
    const options = [];
    for (const c of pool) {
      if (stops.includes(c) || stops.some((x) => haversine(ll(x), ll(c)) < 70)) continue; // same spot twice
      const ins = bestInsertion(ctx.start, stops, c, ctx.loop);
      const walkMin = ins.total / speed;
      if (walkMin + stay + c.dwell > o.minutes) continue;
      const interest = CATS[c.p.c].interest;
      let val = c.s * Math.pow(o.diversity, count[c.p.c] || 0);
      if (ctx.interests.has(interest) && !covered.has(interest)) val *= 1.3;
      if (MEALS.has(c.p.c) && stops.some((s) => MEALS.has(s.p.c)) && o.minutes < 200) val *= 0.4;
      const added = Math.max(0, (ins.total - cur) / speed);
      options.push({ c, ins, val, ratio: val / (added + 0.2 * c.dwell + 5) });
    }
    if (!options.length) break;
    options.sort((a, b) => b.ratio - a.ratio);
    let pick = options[0];
    if (o.jitter > 0 && options.length > 1) {
      const top = options.slice(0, 5);
      const w = top.map((x) => Math.pow(x.ratio / top[0].ratio, 1 / o.jitter));
      let r = rand() * w.reduce((a, b) => a + b, 0);
      pick = top.find((_, i) => (r -= w[i]) <= 0) || top[0];
    }
    if (stops.length >= minStops && pick.val < 0.18) break;
    stops.splice(pick.ins.pos, 0, pick.c);
    count[pick.c.p.c] = (count[pick.c.p.c] || 0) + 1;
    covered.add(CATS[pick.c.p.c].interest);
    stay += pick.c.dwell;
  }
  return bestOrder(ctx.start, stops, ctx.loop);
}

const MOOD_TITLE = {
  calm: "قدم‌زنی آروم", active: "گشت پرانرژی", romantic: "پیاده‌روی رمانتیک",
  curious: "گشت کنجکاوی", social: "گشت دورهمی",
};
const KIND_LABEL = { main: "پیشنهاد اصلی", diverse: "متفاوت‌تر", light: "سبک و نزدیک" };

function toRoute(kind, cands, ctx) {
  const speed = walkSpeed(ctx);
  const stops = cands.map((c) => ({ place: c.p, dwell: c.dwell }));
  return decorate({ kind, label: KIND_LABEL[kind], loop: ctx.loop, stops, rejected: [] }, ctx, speed);
}

/** Fills title, estimates and per-leg numbers from straight-line estimates. */
export function decorate(route, ctx, speed = walkSpeed(ctx)) {
  const pts = [ctx.start, ...route.stops.map((s) => ({ lat: s.place.y, lon: s.place.x }))];
  if (route.loop && route.stops.length) pts.push(ctx.start);
  route.legs = [];
  for (let i = 1; i < pts.length; i++) {
    const m = haversine(pts[i - 1], pts[i]) * DETOUR;
    route.legs.push({ distance: m, duration: (m / speed) * 60, estimated: true });
  }
  const cats = [...new Set(route.stops.map((s) => CATS[s.place.c].short))];
  route.title = MOOD_TITLE[ctx.mood] || "گشت دورتو";
  route.subtitle = cats.slice(0, 4).join(" · ");
  return recalc(route, ctx);
}

/** Recomputes totals and the clock schedule from route.legs (real or estimated). */
export function recalc(route, ctx) {
  let t = new Date(ctx.startTime);
  let walkM = 0, walkSec = 0, stay = 0;
  route.legs.forEach((l) => { walkM += l.distance; walkSec += l.duration; });
  route.stops.forEach((s, i) => {
    const leg = route.legs[i];
    t = new Date(t.getTime() + leg.duration * 1000);
    s.arrive = new Date(t);
    s.leg = leg;
    t = new Date(t.getTime() + s.dwell * 60000);
    s.leave = new Date(t);
    const fit = timeFit(s.place.c, s.arrive.getHours() + s.arrive.getMinutes() / 60, s.arrive.getDay(), ctx.weather);
    s.maybeClosed = fit < 0.5;
    stay += s.dwell;
  });
  if (route.loop && route.legs.length > route.stops.length) {
    t = new Date(t.getTime() + route.legs[route.legs.length - 1].duration * 1000);
  }
  route.end = t;
  route.totals = { walkM, walkMin: walkSec / 60, stayMin: stay, totalMin: walkSec / 60 + stay };
  return route;
}

const signature = (r) => r.stops.map((s) => s.place.i).sort().join("|");

/** Returns up to three distinct route options. */
export function planRoutes(ctx, seed = 1) {
  const speed = walkSpeed(ctx);
  const mid = midHour(ctx);
  const walkBudgetM = ctx.minutes * walkFraction(ctx) * speed;
  let rMax = clamp(ctx.loop ? walkBudgetM / (DETOUR * 2.2) : walkBudgetM / (DETOUR * 1.4), 500, 5000);
  let cands = [];
  for (let i = 0; i < 3; i++) {
    cands = gather(ctx, rMax, mid);
    if (cands.length >= 8) break;
    rMax *= 1.6;
  }
  if (cands.length < 2) return { routes: [], rMax, candidates: cands.length };

  const none = new Set();
  const a = build(cands, ctx, { seed, minutes: ctx.minutes, diversity: 0.65, jitter: 0, exclude: none });
  const routes = [];
  const push = (kind, picked) => {
    if (!picked.length) return;
    const r = toRoute(kind, picked, ctx);
    if (!routes.some((x) => signature(x) === signature(r))) routes.push(r);
  };
  push("main", a);
  const ex = new Set(a.slice(0, 2).map((c) => c.p.i));
  push("diverse", build(cands, ctx, { seed: seed + 7, minutes: ctx.minutes, diversity: 0.5, jitter: 0.6, exclude: ex }));
  const far = [...a].sort((x, y) => y.d - x.d)[0];
  push("light", build(cands, ctx, {
    seed: seed + 13, minutes: Math.round(ctx.minutes * 0.65), diversity: 0.65, jitter: 0.2,
    maxStops: clamp(2 + Math.floor(ctx.minutes / 70), 2, 4), exclude: new Set(far && a.length > 2 ? [far.p.i] : []),
  }));
  return { routes, rMax, candidates: cands.length };
}

/** Swap a stop for the next-best alternative nearby. Returns the new route or null. */
export function replaceStop(route, idx, ctx) {
  const cur = route.stops[idx];
  const rejected = new Set([...route.rejected, cur.place.i]);
  const inRoute = new Set(route.stops.map((s) => s.place.i));
  const speed = walkSpeed(ctx);
  const mid = midHour(ctx);
  const anchor = { lat: cur.place.y, lon: cur.place.x };
  const others = route.stops.filter((_, i) => i !== idx);
  const base = chain(ctx.start, route.stops.map((s) => ({ p: s.place })), route.loop);
  let best = null;
  for (const p of ctx.places) {
    if (inRoute.has(p.i) || rejected.has(p.i) || ctx.exclude?.has(p.i)) continue;
    if (haversine(anchor, { lat: p.y, lon: p.x }) > 1500) continue;
    const s = scorePlace(p, ctx, mid);
    if (s < 0.1) continue;
    const sameKind = CATS[p.c].interest === CATS[cur.place.c].interest ? 1.25 : 1;
    const dwell = dwellOf(p);
    const trial = route.stops.map((x, i) => (i === idx ? { p } : { p: x.place }));
    const total = chain(ctx.start, trial, route.loop);
    const tooLong = (total / speed) + others.reduce((a, x) => a + x.dwell, 0) + dwell > ctx.minutes * 1.1;
    if (tooLong) continue;
    const val = s * sameKind / (1 + Math.max(0, total - base) / 1200);
    if (!best || val > best.val) best = { p, dwell, val };
  }
  if (!best) return null;
  const next = { ...route, stops: route.stops.slice(), rejected: [...rejected] };
  next.stops[idx] = { place: best.p, dwell: best.dwell };
  return decorate(next, ctx, speed);
}

/**
 * Nearby alternatives grouped by category, for the swap/add picker.
 * idx = index of the stop being replaced, or null to add a new stop.
 */
export function alternativesFor(route, idx, ctx, perCat = 8) {
  const inRoute = new Set(route.stops.map((s) => s.place.i));
  const speed = walkSpeed(ctx);
  const mid = midHour(ctx);
  const anchor = idx == null ? ctx.start : { lat: route.stops[idx].place.y, lon: route.stops[idx].place.x };
  const radius = idx == null ? 2200 : 1800;
  const neutral = { ...ctx, interests: new Set() }; // the user picks the category explicitly here
  const current = route.stops.map((x) => ({ p: x.place }));
  const base = chain(ctx.start, current, route.loop);
  const by = {};
  for (const p of ctx.places) {
    if (inRoute.has(p.i)) continue;
    const d = haversine(anchor, { lat: p.y, lon: p.x });
    if (d > radius) continue;
    const sc = scorePlace(p, neutral, mid);
    if (sc < 0.08) continue;
    let total;
    if (idx == null) total = bestInsertion(ctx.start, current, { p }, route.loop).total;
    else total = chain(ctx.start, current.map((x, i) => (i === idx ? { p } : x)), route.loop);
    const addedMin = (total - base) / speed;
    (by[p.c] ||= []).push({ p, addedMin, val: sc / (1 + Math.max(0, addedMin) / 12) });
  }
  for (const k of Object.keys(by)) by[k] = by[k].sort((a, b) => b.val - a.val).slice(0, perCat);
  return by;
}

export function replaceWith(route, idx, place, ctx) {
  const next = { ...route, stops: route.stops.slice(), rejected: [...route.rejected, route.stops[idx].place.i] };
  next.stops[idx] = { place, dwell: dwellOf(place) };
  return decorate(next, ctx);
}

export function removeStop(route, idx, ctx) {
  const next = { ...route, stops: route.stops.filter((_, i) => i !== idx) };
  return decorate(next, ctx);
}

export function insertStop(route, place, ctx) {
  const stops = route.stops.map((s) => ({ p: s.place }));
  const ins = bestInsertion(ctx.start, stops, { p: place }, route.loop);
  const next = { ...route, stops: route.stops.slice() };
  next.stops.splice(ins.pos, 0, { place, dwell: dwellOf(place) });
  return decorate(next, ctx);
}

const MOOD_LINE = {
  calm: "برای حال‌وهوای آروم", active: "برای وقتی که انرژی داری", romantic: "برای یه قدم‌زنی خاص",
  curious: "برای کنجکاوی‌هات", social: "برای یه دورهمی شاد",
};
const GROUP_LINE = { solo: "تنهایی", couple: "دونفره", friends: "با دوستان", family: "با بچه‌ها" };

/** A short human explanation of why this route was chosen (templated, no network). */
export function explain(route, ctx) {
  const first = route.stops[0]?.place, last = route.stops[route.stops.length - 1]?.place;
  if (!first) return "";
  const kinds = [...new Set(route.stops.map((s) => CATS[s.place.c].short))];
  let t = `${MOOD_LINE[ctx.mood] || "برای امروزت"}، این مسیر ${GROUP_LINE[ctx.group] || ""} با ${kinds.slice(0, 3).join("، ")} چیده شده. `;
  t += `از ${first.n} شروع می‌کنی`;
  t += route.stops.length > 1 ? ` و به ${last.n} می‌رسی.` : ".";
  const w = ctx.weather;
  if (w?.rain || w?.snow) t += " هوا بارونیه، برای همین جاهای سرپوشیده رو جلو انداختم.";
  else if (w && w.temp > 34) t += " هوا گرمه، پس راه‌رفتن رو کم‌تر گرفتم.";
  else if (w && w.temp < 2) t += " هوا سرده، پس راه‌رفتن رو کم‌تر گرفتم.";
  if (route.stops.some((s) => s.maybeClosed)) t += " بعضی جاها شاید تو اون ساعت بسته باشن، قبل از رفتن ساعت کارشون رو چک کن.";
  return t;
}

export function placeScoreForDetail(p, ctx) {
  return scorePlace(p, ctx);
}
