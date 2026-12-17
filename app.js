import { SITE, PROJECTS, SERVICES } from './data.js?v=20261217-yalda';
import load from './preload.js';
import { drawProjectArt } from './art.js?v=20261217-yalda';
import { Sound } from './audio.js';
import { caseHTML, bindCase } from './case.js?v=20261213-media-grid-3';
import { cardMotion } from './card-motion.js?v=20261217-yalda';

const $ = (s, r = document) => r.querySelector(s);
const body = document.body;
const sound = new Sound();
try { sound.userOff = localStorage.getItem('fih.sound.v2') === '0'; } catch (e) { /* ignore */ }
// ?mute: a silent mode for testing (never stored)
if (new URLSearchParams(location.search).has('mute')) { sound.userOff = true; sound.testMute = true; }
window.feshiSound = sound; // the About studio (same origin) plays its story cues through this engine
const pad2 = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------- Motion preference ----------------
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Motion is on by default (Feshi, 2026-12-05): "off" lasts only for this visit; an old saved "off" is cleared.
let stored = null; try { localStorage.removeItem('fih.motion'); stored = sessionStorage.getItem('fih.motion'); } catch (e) { /* storage unavailable */ }
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
const calm = reduce || stored === 'off' || !hasGL || new URLSearchParams(location.search).get('motion') === 'off';
if (calm) body.classList.add('is-calm');
$('#motion-toggle').textContent = calm ? 'Motion: off' : 'Motion: on';
$('#motion-toggle').addEventListener('click', () => {
  try { sessionStorage.setItem('fih.motion', calm ? 'on' : 'off'); } catch (e) { /* ignore */ }
  location.reload();
});

// ---------------- Clock ----------------
function clock() {
  const t = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const lt = $('#loader-time'); if (lt) lt.textContent = t;
}
clock(); setInterval(clock, 1000);

// ---------------- Static content ----------------
$('#services').innerHTML = SERVICES.map((s, i) => `<li style="--i:${i}"><span class="mono">${pad2(i + 1)}</span>${esc(s)}</li>`).join('');
document.querySelectorAll('.split').forEach((el) => {
  let i = el.parentElement.dataset.n = +(el.parentElement.dataset.n || 0);
  el.innerHTML = [...el.textContent].map((ch) => ch === ' ' ? ' ' : `<span class="ch" style="--i:${i++}">${esc(ch)}</span>`).join('');
  el.parentElement.dataset.n = i;
});
// The dot of the i in "Feshi" is a little moon — and the portal of the crossing into the upside down.
// The glyph is swapped for a dotless ı and the moon is placed exactly where the font draws its dot (measured below).
const tittle = (() => {
  const iCh = [...document.querySelectorAll('.hero-title .split:first-child .ch')].find((c) => c.textContent === 'i');
  if (!iCh) return null;
  iCh.textContent = 'ı'; iCh.classList.add('ch-i');
  const t = document.createElement('span'); t.className = 'tittle'; t.setAttribute('aria-hidden', 'true'); iCh.appendChild(t);
  return t;
})();
function measureTittle() {
  if (!tittle) return;
  const F = 200, X = 40, B = 260, c = document.createElement('canvas'); c.width = 320; c.height = 340;
  const g = c.getContext('2d', { willReadFrequently: true });
  const cs = getComputedStyle(document.querySelector('.hero-title'));
  g.font = `${cs.fontWeight} ${F}px ${cs.fontFamily}`; g.textBaseline = 'alphabetic'; g.fillText('i', X, B);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let y0 = -1, y1 = -1, x0 = 1e9, x1 = -1;
  for (let y = 0; y < c.height; y++) { // the first blob of ink from the top is the dot
    let any = false;
    for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { any = true; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (any) { if (y0 < 0) y0 = y; y1 = y; } else if (y0 >= 0) break;
  }
  if (y0 < 0) return;
  const m = g.measureText('i');
  const asc = m.fontBoundingBoxAscent || F * .97, desc = m.fontBoundingBoxDescent || F * .24;
  const baseline = (1 + (asc - desc) / F) / 2; // em from the top of a line-height:1 box
  const cx = ((x0 + x1) / 2 - X) / F, cy = baseline - (B - (y0 + y1) / 2) / F, dia = Math.max(x1 - x0, y1 - y0) / F;
  tittle.style.setProperty('--tx', cx.toFixed(4)); tittle.style.setProperty('--ty', cy.toFixed(4));
  tittle.style.setProperty('--td', (dia * 1.22).toFixed(4)); // a touch larger than the real dot: it is a moon
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(measureTittle);
$('#sr-works').innerHTML = PROJECTS.map((p) => `<a href="#/work/${p.slug}">${esc(p.title)} — ${esc(p.kind)}</a>`).join('');

// ---------------- Artwork ----------------
let canvases = [], playCard = null, cardWant = -1, cardSince = 0;
const artCache = new Map();
function art(i, v = 0) {
  const k = i + ':' + v;
  if (!artCache.has(k)) artCache.set(k, (v === 0 && canvases[i] ? canvases[i] : drawProjectArt(PROJECTS[i], i, v)).toDataURL('image/jpeg', .86));
  return artCache.get(k);
}

// Every load starts at the beginning (the moonscape intro), not where the browser left the scroll.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
addEventListener('pageshow', (e) => { if (e.persisted) window.scrollTo(0, 0); });

// ---------------- Opening push (Feshi pushes the wall aside: push.js) ----------------
// (declared here, before the push block uses them; Calm mode sets pushDone straight away)
let sceneReady = false, pushDone = false, entered = false;
{
  const push = $('#push');
  // Deep links (especially About from Works) open their page without replaying the home intro.
  if (calm || (location.hash && !['#', '#/'].includes(location.hash))) { push.remove(); pushDone = true; load.video(1); }
  else {
    const out = () => { if (pushDone) return; pushDone = true; tryEnter(); }; // the loader (with the push scene) fades as one
    // No gate (Feshi): she starts pushing at once and sound is ON by default. Browsers may still hold audio until the
    // visitor's first click / tap / key — then it comes in by itself (see "Sound on by default" below).
    const start = Promise.resolve();
    if (!new URLSearchParams(location.search).has('debug')) setTimeout(out, 90000); // safety net (long: a slow connection is allowed to take its time)
    // Feshi's own push video first (push-video.js); the puppet rig (push.js) if video or WebGL can't run.
    import('./push-video.js').then((m) => m.runPushVideo(push, out, { start, sound, load }))
      .catch((e) => { console.warn('Push video unavailable, using the puppet:', e); return start.then(() => import('./push.js')).then((m) => m.runPush(push, out)); })
      .catch(out);
  }
}

// ---------------- Loader ----------------
const loaderNum = $('#loader-num'), loaderBar = $('#loader-bar');
let shown = 0, targetPct = 8, lastL = performance.now();
const loaderTick = (now) => {
  const ldt = Math.min(.1, (now - lastL) / 1000); lastL = now;
  shown = Math.min(targetPct, shown + ldt * 90);
  const v = Math.min(100, Math.round(shown + .4));
  loaderNum.textContent = String(v).padStart(3, '0'); loaderBar.style.width = v + '%';
  if (body.classList.contains('is-ready')) return;
  if (v < 100) requestAnimationFrame(loaderTick); else showGate();
};
requestAnimationFrame(loaderTick);

let scene = null, moonscape = null;
async function boot() {
  await Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 1800))]);
  targetPct = 40;
  await Promise.all(PROJECTS.map((p) => new Promise((done) => { const m = new Image(); m.onload = () => { p.image = m; done(); }; m.onerror = done; m.src = p.card || p.art || p.cover; }))); // the card writes the title itself, so it takes the picture without text
  canvases = PROJECTS.map((p, i) => drawProjectArt(p, i, 0));
  targetPct = 70;
  if (!calm) {
    try {
      const { createScene, progressForZ, panelZ } = await import('./scene.js?v=20261217-yalda');
      scene = createScene($('#gl'), PROJECTS, canvases, { onGate: gateFlash });
      // if the GPU drops the WebGL context, fall back to the Calm view instead of a frozen black screen
      $('#gl').addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); try { sessionStorage.setItem('fih.motion', 'off'); } catch (err) { /* ignore */ } location.reload(); }, { once: true });
      scene.progressFor = (i) => progressForZ(panelZ(i));
      if (!reduce) playCard = cardMotion(PROJECTS, canvases, scene);
      if (new URLSearchParams(location.search).has('debug')) window.__fih = { scene, get prog() { return prog; } };
      scene.update(0, 0, .016, 0);
      // the moonlit hills of the intro (moonscape.js); scrolling into the tunnel dives into the moon
      try { const { createMoonscape } = await import('./moonscape.js'); moonscape = createMoonscape($('#moon')); } catch (err) { console.warn('moonscape off', err); }
    } catch (e) {
      console.error(e);
      try { sessionStorage.setItem('fih.motion', 'off'); } catch (err) { /* ignore */ }
      location.reload(); return;
    }
  } else { renderCalm(); enter(false); return; }
  targetPct = 101;
}
boot();

// No loader/sound-gate page any more: once the scene is ready and Feshi has pushed the wall away,
// the site goes straight to the intro. Sound stays off until the header toggle turns it on.
function showGate() { sceneReady = true; tryEnter(); }
function tryEnter() { if (sceneReady && pushDone) enter(false); }
function enter(withSound) {
  if (entered) return; entered = true;
  if (withSound) { sound.enable().then(() => { sound.whoosh(true); setTimeout(() => sound.chime(), 500); }); setSoundUI(true); }
  $('#loader').classList.add('is-done');
  body.classList.remove('is-loading'); body.classList.add('is-ready');
  setTimeout(() => $('#loader').setAttribute('hidden', ''), 1200);
  route();
}
$('#gate-sound').addEventListener('click', () => enter(true));
$('#gate-quiet').addEventListener('click', () => enter(false));

function setSoundUI(on) { const b = $('#sound-toggle'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); $('#sound-label').textContent = on ? (body.classList.contains('sound-wait') ? 'Tap for sound' : 'Sound on') : 'Sound off'; }
$('#sound-toggle').addEventListener('click', () => setSoundUI(sound.toggle()));
// Silence everything while the tab is hidden; bring the sound back only if it was on.
document.addEventListener('visibilitychange', () => {
  if (!sound.ctx) return;
  if (document.hidden) sound.ctx.suspend().catch(() => {});
  else if (sound.on) sound.ctx.resume().catch(() => {});
});
addEventListener('pagehide', () => { if (sound.ctx) sound.ctx.suspend().catch(() => {}); });

// ---------------- Pointer & HUD cursor ----------------
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (fine) document.documentElement.classList.add('has-cursor');
const cur = $('#cursor'), curLabel = $('#cursor-label'), curXY = $('#cursor-xy');
const mouse = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2 };
let downAt = null, overCanvas = false;
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; overCanvas = e.target === $('#gl');
  if (scene) scene.setPointer((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, e.pointerType === 'mouse' || !!downAt);
  const link = e.target.closest && e.target.closest('a, button');
  cur.classList.toggle('is-link', !!link && !hoveredPanel);
}, { passive: true });
// Hold anywhere in the tunnel (or hold Space) to warp; quick click = shockwave or open a panel.
const hold = { on: false, t: 0, warping: false, moved: false, key: false };
function holdStart(key = false) { if (!scene || body.classList.contains('page-open')) return; Object.assign(hold, { on: true, t: performance.now(), warping: false, moved: false, key }); }
function holdEnd(click) {
  if (!hold.on) return;
  const wasWarping = hold.warping; hold.on = false; hold.warping = false;
  cur.style.setProperty('--charge', 0);
  if (wasWarping) { scene.setWarp(0); scene.shock(1.4); sound.warpEnd(); return; }
  if (click) {
    const p = hoveredPanel ?? touchPick();
    if (p != null) { location.hash = '#/work/' + PROJECTS[p].slug; return; }
    if (prog < .06) { goTunnel(); return; } // on the intro, a click takes you into the tunnel
    scene.shock(.8); sound.thump();
  }
}
addEventListener('pointerdown', (e) => {
  downAt = { x: e.clientX, y: e.clientY }; cur.classList.add('is-down');
  if (scene) scene.setPointer((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, true);
  if (e.target === $('#gl') && e.button === 0) holdStart();
});
addEventListener('pointermove', (e) => {
  if (hold.on && !hold.key && !hold.warping && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10) { hold.on = false; cur.style.setProperty('--charge', 0); }
}, { passive: true });
addEventListener('pointerup', (e) => {
  cur.classList.remove('is-down');
  const moved = downAt ? Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) : 99; downAt = null;
  if (!hold.key) holdEnd(moved < 8 && e.target === $('#gl') && !body.classList.contains('page-open'));
});
addEventListener('pointercancel', () => { downAt = null; if (!hold.key) holdEnd(false); });
addEventListener('blur', () => holdEnd(false));
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || pageOpen || /^(INPUT|TEXTAREA|BUTTON|A)$/.test(document.activeElement?.tagName || '')) return;
  e.preventDefault(); holdStart(true);
});
addEventListener('keyup', (e) => { if (e.code === 'Space' && hold.key) holdEnd(false); });
$('#gl').addEventListener('contextmenu', (e) => e.preventDefault());

function gateFlash(i) { sound.gateCue(i || 0); } // the gates only pulse now (no text over the tunnel — Feshi)
function touchPick() { const h = scene.update(prog, 0, 0.0001, performance.now() / 1000); return h ? h.userData.index : null; }

// ---------------- Works link: local (two ports) or one public address (/tunnel/ + /feshi-is-here/) ----------------
{
  // one public address (/tunnel/ + /feshi-is-here/), or two local ports (works = site port - 3)
  const works = document.querySelector('.nav a[href*="feshi-is-here"]');
  if (works && location.pathname.startsWith('/tunnel/')) works.href = '/feshi-is-here/';
  else if (works && /80$/.test(location.port)) works.href = `http://${location.hostname}:${+location.port - 3}/feshi-is-here/`;
  // leaving for the gallery: the sound glides down instead of cutting off; the gallery's pad fades in on arrival
  if (works) works.addEventListener('click', (e) => {
    if (!sound.on || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); sound.disable(.5); setTimeout(() => { location.href = works.href; }, 650);
  });
}

// ---------------- Header: the highlight glides under the hovered (or current) nav item ----------------
{
  const nav = $('.nav'), hl = $('.nav-hl');
  const place = (a) => {
    nav.querySelectorAll('a').forEach((x) => x.classList.toggle('is-hl', x === a));
    if (!a) { hl.style.opacity = 0; return; }
    hl.style.opacity = 1; hl.style.width = a.offsetWidth + 'px'; hl.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  const current = () => nav.querySelector('a[aria-current]');
  nav.querySelectorAll('a').forEach((a) => { a.addEventListener('mouseenter', () => place(a)); a.addEventListener('focus', () => place(a)); });
  nav.addEventListener('mouseleave', () => place(current()));
  addEventListener('hashchange', () => setTimeout(() => place(current()), 30));
  addEventListener('resize', () => place(current()));
}

// ---------------- Intro → tunnel ----------------
function goTunnel() {
  if (cross.state === 'idle' && moonscape && !reduce && prog < .03) { startCross(); return; }
  if (cross.state === 'running') { cross.speed = 2.6; return; } // a second click hurries it along
  window.scrollTo({ top: scrollMax() * (scene ? scene.progressFor(0) : .16), behavior: reduce ? 'auto' : 'smooth' });
  sound.whoosh(true);
}
$('#cue-btn').addEventListener('click', goTunnel);

// ---------------- Crossing into the Upside Down ----------------
// The first time you leave the intro, a timed sequence plays (≈6 s) so it reads clearly:
// a small dip (anticipation) → a slow 180° turn that lingers edge-on while the rift flares → a little landing bounce
// → a pause in the upside down (header + footer turned over too, a caption) → the dive into the eclipse, where the
// interface rights itself and the tunnel begins. Scrolling is held during it. Scrolling back to the top scrubs it.
const cross = { state: 'idle', t: 0, speed: 1 };
const CROSS_LEN = 6.3;
const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const linger = (u) => .5 + .5 * Math.sign(u - .5) * Math.pow(Math.abs(2 * u - 1), 1.7); // slow at the edge-on moment
function crossAt(t) {
  const v = sm(3.15, 3.95, t);
  return {
    tilt: sm(0, .55, t) * (1 - sm(.55, 1.05, t)),
    angle: 180 * linger(sm(.75, 3.15, t)) + 10 * Math.sin(Math.PI * v) * (1 - v),
    caption: sm(3.5, 3.9, t) * (1 - sm(4.85, 5.2, t)),
    dive: sm(4.9, CROSS_LEN, t),
    ui: 180 * linger(sm(.75, 3.15, t)) + 180 * sm(5.0, 6.1, t),
  };
}
function scrubAt(p) { // after the sequence, scrolling back up reverses it by hand
  const a = 180 * sm(.04, .5, p), d = sm(.55, 1, p);
  return { tilt: 0, angle: a, caption: 0, dive: d, ui: a + 180 * d };
}
// The portal: a copy of the moon-dot that grows from where the dot is until it fills the screen, then fades onto the tunnel.
let portal = null;
function tittleCenter() {
  if (!tittle) return null;
  const r = tittle.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, d: Math.max(r.width, r.height) } : null;
}
function portalOpen() {
  const c = tittleCenter(); if (!c) return;
  portal = document.createElement('div'); portal.className = 'portal'; portal.setAttribute('aria-hidden', 'true');
  Object.assign(portal.style, { width: c.d + 'px', height: c.d + 'px', left: c.x - c.d / 2 + 'px', top: c.y - c.d / 2 + 'px' });
  portal.dataset.s = 2.1 * Math.hypot(Math.max(c.x, innerWidth - c.x), Math.max(c.y, innerHeight - c.y)) / c.d;
  document.body.appendChild(portal); tittle.style.visibility = 'hidden';
}
function portalScale(u) { if (portal) portal.style.transform = `scale(${(1 + (+portal.dataset.s - 1) * u * u * u).toFixed(3)})`; }
function portalClose(fade) {
  if (tittle) tittle.style.visibility = '';
  if (!portal) return;
  const p = portal; portal = null;
  if (fade) { p.classList.add('is-out'); setTimeout(() => p.remove(), 1000); } else p.remove();
}
const worksAhead = document.createElement('p'); worksAhead.className = 'works-ahead'; worksAhead.textContent = matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Scroll once more for all works ↓' : 'Swipe up once more for all works ↑'; document.body.appendChild(worksAhead);
const capEl = document.createElement('p'); capEl.className = 'cross-caption'; capEl.setAttribute('aria-live', 'polite');
capEl.hidden = true; // (the "Welcome to the upside down" line was removed — Feshi)
// when the tunnel opens, a line in the middle says to scroll; it leaves as soon as they do
const scrollHint = document.createElement('p'); scrollHint.className = 'scroll-hint'; scrollHint.setAttribute('aria-hidden', 'true');
scrollHint.innerHTML = `<span>${matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Scroll to explore' : 'Swipe up to explore'}</span><i>↓</i>`;
document.body.appendChild(scrollHint);
function startCross() {
  Object.assign(cross, { state: 'running', t: 0, speed: 1, impact: false });
  document.documentElement.classList.add('is-crossing');
  window.scrollTo(0, 0); sound.upsideTheme();
  // entering is the visitor's own gesture: the site's sound comes on here (the header button mutes it, remembered)
  if (!sound.userOff) sound.enable().then(() => { setSoundUI(true); try { localStorage.setItem('fih.sound.v2', '1'); } catch (e) { /* ignore */ } });
}
// Crossing effects: VHS static, screen shake, RGB split on the title, a flash when the world lands
const crossFx = document.createElement('div'); crossFx.className = 'crossfx'; crossFx.setAttribute('aria-hidden', 'true');
crossFx.innerHTML = '<canvas width="160" height="90"></canvas><i class="crossfx-flash"></i>'; document.body.appendChild(crossFx);
const fxCv = crossFx.firstChild, fxG = fxCv.getContext('2d'), fxImg = fxG.createImageData(160, 90);
function glitchAt(t) { // 0..1 — rises with the turn, peaks edge-on, punches at the landing, swells into the dive
  return Math.min(1, .25 * sm(0, .8, t) + .75 * Math.exp(-Math.pow((t - 1.95) / .35, 2)) + .9 * Math.exp(-Math.pow((t - 3.2) / .18, 2))
    + .18 * sm(3.4, 3.8, t) * (1 - sm(4.6, 4.9, t)) + .6 * sm(4.9, 6.1, t));
}
function drawCrossFx(g) {
  const root = document.documentElement.style;
  root.setProperty('--g', g.toFixed(3));
  root.setProperty('--shx', ((Math.random() - .5) * g * 14).toFixed(1) + 'px'); root.setProperty('--shy', ((Math.random() - .5) * g * 9).toFixed(1) + 'px');
  crossFx.style.opacity = (g * .32).toFixed(3);
  if (g < .01 || reduce) return;
  const d = fxImg.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255, band = (i / 640 | 0) % 7 === 0 ? 60 : 0; d[i] = v; d[i + 1] = v * .75; d[i + 2] = v * .85 + band; d[i + 3] = 255; }
  fxG.putImageData(fxImg, 0, 0);
}
function endCross() {
  cross.state = 'done';
  document.documentElement.classList.remove('is-crossing');
  window.scrollTo({ top: scrollMax() * .1, behavior: 'auto' }); prog = .1;
  portalScale(1); portalClose(true); // the portal opens onto the tunnel
  drawCrossFx(0);
}
const crossIntent = (e) => {
  if (!moonscape || reduce || body.classList.contains('is-loading') || pageOpen) return false;
  if (cross.state === 'running') { e.preventDefault(); return true; }
  if (introWaiting()) { e.preventDefault(); startCross(); return true; } // scrolling goes in, like a click (Feshi)
  return false;
};
function introWaiting() { return !!moonscape && !reduce && cross.state === 'idle' && prog < .03; }
{ // a click or tap anywhere on the intro goes in — except the very first one while the browser still holds the sound
  let press = null;
  addEventListener('pointerdown', (e) => { press = { t: performance.now(), x: e.clientX, y: e.clientY, wait: body.classList.contains('sound-wait') }; }, true);
  addEventListener('click', (e) => {
    if (!press || pageOpen || body.classList.contains('is-loading') || !introWaiting()) return;
    if (e.target.closest && e.target.closest('a, button, header, footer, #loader, #page')) return;
    if (press.wait || performance.now() - press.t > 350 || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) return;
    goTunnel();
  });
}
if (new URLSearchParams(location.search).has('debug')) { // ?debug=1: window.__cross.freeze(seconds) holds any moment
  window.__cross = { cross, freeze(t) { if (cross.state !== 'running') startCross(); cross.t = t; cross.speed = 0; }, play() { cross.speed = 1; } };
}
addEventListener('wheel', (e) => { if (e.deltaY > 2) crossIntent(e); else if (cross.state === 'running') e.preventDefault(); }, { passive: false });
let touchY0 = null;
addEventListener('touchstart', (e) => { touchY0 = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (touchY0 != null && touchY0 - e.touches[0].clientY > 12) crossIntent(e); else if (cross.state === 'running') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', 'End'].includes(e.key)) crossIntent(e); });
if (!fine) $('#cue-btn .cue-text').textContent = 'Swipe or tap to enter';

// ---------------- Smooth scroll ----------------
let prog = 0, vel = 0, lastT = performance.now(), hoveredPanel = null, lastNear = -1;
const chapters = [...document.querySelectorAll('.chapter')];
const labelsEl = $('#labels');
const labels = PROJECTS.map((p, i) => {
  const d = document.createElement('div'); d.className = 'label';
  d.innerHTML = `<span class="label-num">${pad2(i + 1)}</span><span class="label-txt"><b>${esc(p.title)}</b><small>${esc(p.kind)}</small></span><span class="label-go" aria-hidden="true">↗</span>`;
  d.addEventListener('click', () => { location.hash = '#/work/' + p.slug; }); // the name under a picture opens it too (Feshi)
  labelsEl.appendChild(d); return d;
});
const END_STOP = .96; // where the tunnel ends
const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);

function frame(now) {
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
  const target = body.classList.contains('page-open') ? prog : Math.min(1, scrollY / scrollMax());
  const prev = prog;
  prog += (target - prog) * (1 - Math.exp(-dt * 4.5));
  vel = dt > 0 ? (prog - prev) / dt : 0;

  if (scene && !body.classList.contains('is-loading')) {
    if (hold.on && !hold.warping) {
      const c = Math.min(1, (now - hold.t) / 420);
      cur.style.setProperty('--charge', c);
      if (c >= 1) { hold.warping = true; scene.setWarp(.55); sound.warpStart(); }
    }
    const W = scene.warp;
    body.classList.toggle('is-warping', W > .25);
    if (hold.warping && !pageOpen && !introWaiting() && !intoWorks.on && scrollY / scrollMax() < END_STOP) window.scrollBy(0, dt * innerHeight * 1.05 * Math.max(.2, W));
    // a held click (or Space) runs straight on into the Works gallery; scrolling stops at the end and needs one more push
    if (hold.warping && !pageOpen && !introWaiting() && scrollY / scrollMax() >= END_STOP - .004 && prog > END_STOP - .025) intoWorks();
    worksAhead.classList.toggle('is-on', !pageOpen && prog > END_STOP - .008);
    const h = scene.update(prog, vel, dt, now / 1000);
    let cs = null;
    if (cross.state === 'running') {
      cross.t += dt * cross.speed; cs = crossAt(cross.t);
      drawCrossFx(reduce ? 0 : glitchAt(cross.t));
      if (!cross.impact && cross.t >= 3.15) { cross.impact = true; crossFx.classList.remove('is-impact'); void crossFx.offsetWidth; crossFx.classList.add('is-impact'); }
      if (cs.dive > 0 && !portal) portalOpen();
      portalScale(sm(4.9, 6.05, cross.t));
      if (cross.t >= CROSS_LEN) { endCross(); cs = crossAt(CROSS_LEN); }
    } else {
      cs = scrubAt(Math.min(1, prog / .095));
      if (cross.state === 'done' && prog < .004) cross.state = 'idle';
    }
    cs.dc = portal ? { x: parseFloat(portal.style.left) + parseFloat(portal.style.width) / 2, y: parseFloat(portal.style.top) + parseFloat(portal.style.height) / 2 } : tittleCenter();
    if (moonscape) moonscape.update(cs, now / 1000, dt);
    document.documentElement.style.setProperty('--uiflip', cs.ui.toFixed(2) + 'deg');
    scrollHint.classList.toggle('is-on', cross.state === 'done' && !pageOpen && prog > .09 && prog < .125);
    const hi = h ? h.userData.index : null;
    if (hi !== hoveredPanel) { if (hi != null) sound.panel(hi); hoveredPanel = hi; }
    sound.setVelocity(vel);
    if (sound.ctx) sound.setZone(pageOpen ? (body.classList.contains('is-about') || /^#\/work\//.test(location.hash) ? (body.classList.contains('is-about') ? 'about' : 'case') : 'page') : prog < .1 ? 'path' : prog < .74 ? 'works' : prog < .88 ? 'caps' : 'exit');

    // chapters
    chapters.forEach((c, ci) => {
      const from = +c.dataset.from, to = +c.dataset.to, span = to - from;
      const local = (prog - from) / span;
      const fade = .18;
      let o = Math.min(1, local / fade, (1 - local) / fade);
      if (ci === 0) o = Math.min(1, (1 - local) / .35) * (1 - (cs ? cs.dive : 0));
      if (ci === chapters.length - 1) o = Math.min(1, local / .3);
      o = Math.max(0, o);
      c.style.opacity = o;
      c.classList.toggle('is-on', o > .01);
      c.classList.toggle('is-in', o > .5);
      const lift = ci === 0 ? -prog * 900 : (1 - o) * 40 * (local < .5 ? 1 : -1);
      c.style.transform = `translate3d(0, ${lift}px, 0) scale(${ci === 0 ? 1 + prog * 2.5 : 1})`;
    });
    $('#hud-fill').style.height = prog * 100 + '%';

    // labels
    let near = -1;
    scene.panels.forEach((m, i) => {
      const s = scene.project(m), el = labels[i];
      const win = innerWidth / innerHeight < .9 ? 10 : 15; // labels only when the panel is near (calmer)
      const vis = s.visible && s.dz < 1 && s.dz > -win;
      const o = vis ? Math.min(1, s.reveal) * Math.min(1, (s.dz + win) / 5) : 0;
      el.style.opacity = o.toFixed(3);
      el.style.pointerEvents = o > .35 && !pageOpen ? 'auto' : 'none';
      const lx = Math.max(12, Math.min(innerWidth - el.offsetWidth - 12, s.x - (m.userData.side < 0 ? el.offsetWidth : 0)));
      el.style.transform = `translate3d(${lx}px, ${s.y + 10}px, 0)`;
      if (s.dz < 3 && s.dz > -14) near = i;
    });
    if (near !== lastNear) { if (near >= 0) sound.tick(); lastNear = near; }
    // the mouse on a project plays its short film on the card, and the picture returns when the mouse moves away
    // (Feshi, 2026-12-07). Touch screens have no hover, so there the card the tunnel rests on plays.
    if (playCard) {
      const still = !pageOpen && !document.hidden && cross.state !== 'running' && !hold.warping && Math.abs(vel) < .05;
      const want = !still ? -1 : fine ? hoveredPanel ?? -1 : PROJECTS.findIndex((p, i) => Math.abs(prog - scene.progressFor(i)) < .016);
      if (want !== cardWant) { cardWant = want; cardSince = now; }
      playCard(now - cardSince > 120 ? want : -1, dt); // cards only passing under the mouse load nothing
    }
  }

  // cursor
  mouse.cx += (mouse.x - mouse.cx) * Math.min(1, dt * 18); mouse.cy += (mouse.y - mouse.cy) * Math.min(1, dt * 18);
  cur.style.transform = `translate3d(${mouse.cx}px, ${mouse.cy}px, 0)`;
  const onHome = !body.classList.contains('page-open') && !!scene;
  // a label only where it helps: "View" on a project (the ring fills while a warp charges; no constant hints)
  const hoverLabel = hoveredPanel != null && onHome ? 'View ↗' : previewLabel;
  cur.classList.toggle('is-panel', hoveredPanel != null && onHome);
  cur.classList.toggle('is-hover', !!hoverLabel);
  if (hoverLabel && curLabel.textContent !== hoverLabel) curLabel.textContent = hoverLabel;
  // works index preview follows cursor
  preview.style.transform = `translate3d(${mouse.cx + 24}px, ${mouse.cy - 100}px, 0) ${preview.classList.contains('is-on') ? '' : 'scale(.85)'}`;
  requestAnimationFrame(frame);
}
const preview = $('#preview'); let previewLabel = '';
requestAnimationFrame(frame);
addEventListener('resize', () => scene && scene.resize());

// ---------------- Pages ----------------
const page = $('#page'), inner = $('#page-inner'), wipe = $('#wipe');
let pageOpen = false;

function projectPage(i) {
  const ni = (i + 1) % PROJECTS.length;
  return caseHTML({ p: PROJECTS[i], i, total: PROJECTS.length, next: PROJECTS[ni], ni, esc, pad2 });
}
// ✕ on a project: back to exactly where the visitor was (the same spot in the tunnel, or the Works index) — Feshi
const closeBtn = document.createElement('button');
closeBtn.type = 'button'; closeBtn.className = 'cs-close'; closeBtn.hidden = true; closeBtn.textContent = '✕';
closeBtn.setAttribute('aria-label', 'Close project and go back'); closeBtn.setAttribute('data-sfx', '');
page.appendChild(closeBtn);
let back = null, lastRoute = '/', press = null;
addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY }; }, true);
const closeCase = () => { location.hash = back && back.from === '/works' ? '#/works' : '#/'; };
closeBtn.addEventListener('click', closeCase);
inner.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeCase(); });
function returnToSpot() {
  if (!back) return;
  const y = back.y; back = null;
  const go = () => { window.scrollTo({ top: y, behavior: 'instant' }); prog = Math.min(1, y / scrollMax()); };
  go(); requestAnimationFrame(go);
}
function worksPage() {
  return `
    <p class="mono kicker">Index · ${pad2(PROJECTS.length)} works</p>
    <h1 class="page-title">All <span class="outline">works</span></h1>
    <ul class="works-list">${PROJECTS.map((p, i) => `
      <li><a href="#/work/${p.slug}" data-i="${i}" data-sfx>
        <span class="mono">${pad2(i + 1)}</span><span class="t">${esc(p.title)}</span>
        <span class="mono kind">${esc(p.kind)}</span><span class="mono yr">${esc(p.year)}</span></a></li>`).join('')}
    </ul>`;
}
// About = Feshi's studio (about/index.html, from her handoff): a self-contained scene in its own frame, full screen
// under the site header. It talks back with postMessage (close → tunnel, navigate → a site route).
function aboutPage() {
  return `<div class="about-embed"><iframe class="about-frame" src="about/index.html" title="About Feshi — a little of my world"></iframe></div>`;
}
// Contact (redesigned 2026-11-30 — Feshi: "ugly, no motion, too plain"): a slowly turning sparkle-star orbit behind a
// title whose letters rise in, a live "open to new challenges" signal, the email as a big glass pill that sends
// sparkles when copied, glass cards for each way to reach her, and a slow marquee along the bottom.
function contactPage() {
  const letters = (t, k0 = 0) => [...t].map((c, i) => `<span class="ct-ch" style="--i:${i + k0}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
  const mail = `mailto:${esc(SITE.email)}?subject=${encodeURIComponent('Hello Feshi')}`;
  return `
    <div class="ct">
      <div class="ct-orbit" aria-hidden="true"><i></i><i></i><i></i><b class="ct-star"></b><span class="ct-sat"></span><span class="ct-sat ct-sat--2"></span></div>
      <p class="ct-status"><span class="ct-dot" aria-hidden="true"></span>Open to new challenges</p>
      <h1 class="ct-title" aria-label="Let's talk"><span aria-hidden="true">${letters("Let's")}</span> <span class="ct-pink" aria-hidden="true">${letters('talk', 6)}</span></h1>
      <p class="ct-lede">A product, an idea, or something that doesn’t have a name yet. Tell me about it.</p>
      <div class="ct-mail">
        <a class="ct-mail__addr" href="${mail}" data-sfx>${esc(SITE.email)}</a>
        <button class="ct-mail__copy" type="button" id="copy-email" data-sfx>Copy</button>
      </div>
      <ul class="ct-links" aria-label="Find me on">
        ${SITE.links.map((l) => l.url
          ? `<li><a class="ct-link" href="${esc(l.url)}" target="_blank" rel="noopener" data-sfx>${esc(l.label)} <span aria-hidden="true">↗</span></a></li>`
          : `<li><span class="ct-link is-soon" aria-disabled="true" title="Link coming soon">${esc(l.label)}</span></li>`).join('')}
      </ul>
      <div class="ct-marquee" aria-hidden="true"><div>${'<span>Feshi is here</span><b>✦</b><span>Let’s build the future</span><b>✦</b>'.repeat(6)}</div></div>
    </div>`;
}

function openPage(html, label) {
  const swap = () => {
    inner.innerHTML = html; page.scrollTop = 0; bindPage();
    const h1 = inner.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  };
  const isCase = html.includes('<article class="cs'); // a project opens as an iris from the click, without the wipe
  wipe.classList.remove('is-run'); void wipe.offsetWidth; $('#wipe-label').textContent = label; if (!isCase && label !== 'About') wipe.classList.add('is-run');
  if (isCase && press) { page.style.setProperty('--ox', press.x + 'px'); page.style.setProperty('--oy', press.y + 'px'); }
  if (!pageOpen) {
    pageOpen = true; body.classList.add('page-open'); document.documentElement.style.overflow = 'hidden';
    page.hidden = false; swap(); requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add('is-open')));
  } else if (label === 'About') swap(); else setTimeout(swap, 320);
}
function closePage() {
  if (!pageOpen) return;
  inner.querySelectorAll('video').forEach((v) => v.pause());
  pageOpen = false; page.classList.remove('is-open'); sound.whoosh(false); cur.classList.remove('is-away');
  if (scene) scene.release();
  body.classList.remove('is-diving');
  setTimeout(() => { if (!pageOpen) { page.hidden = true; inner.innerHTML = ''; body.classList.remove('page-open'); document.documentElement.style.overflow = ''; } }, 900);
}
function bindPage() {
  bindCase(page, inner, reduce || body.classList.contains('is-calm'));
  let quiet = false; // a film with its own sound hushes the site's music while it plays
  inner.querySelectorAll('.cs-film video').forEach((v) => {
    v.addEventListener('play', () => { inner.querySelectorAll('.cs-film video').forEach((o) => { if (o !== v) o.pause(); }); if (sound.on) { quiet = true; sound.disable(.3); } });
    v.addEventListener('pause', () => { setTimeout(() => { if (quiet && ![...inner.querySelectorAll('.cs-film video')].some((o) => !o.paused)) { quiet = false; sound.enable(); } }, 200); });
  });
  inner.querySelectorAll('.works-list a').forEach((a) => {
    a.addEventListener('pointerenter', () => { preview.querySelector('img').src = PROJECTS[+a.dataset.i].cover; preview.classList.add('is-on'); previewLabel = 'Open'; sound.hover(); });
    a.addEventListener('pointerleave', () => { preview.classList.remove('is-on'); previewLabel = ''; });
  });
  const frame = inner.querySelector('.about-frame');
  if (frame) { // the studio has its own cursor: hide ours while the pointer is over it; give it the keyboard once loaded
    frame.addEventListener('mouseenter', () => cur.classList.add('is-away'));
    frame.addEventListener('mouseleave', () => cur.classList.remove('is-away'));
    frame.addEventListener('load', () => { try { frame.contentWindow.focus(); } catch (e) { /* ignore */ } });
  }
  const copy = $('#copy-email');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(SITE.email); copy.textContent = 'Copied ✓'; sound.chime(); } catch (e) { copy.textContent = 'Select ↖'; }
    if (!reduce) { // a little burst of sparkles from the button
      const r = copy.getBoundingClientRect();
      for (let k = 0; k < 14; k++) {
        const sp = document.createElement('i'); sp.className = 'ct-spark';
        const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
        sp.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
        document.body.appendChild(sp); setTimeout(() => sp.remove(), 900);
      }
    }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2200);
  });
  if (fine && !reduce) inner.querySelectorAll('.ct-link:not(.is-soon)').forEach((c) => { // cards lean toward the pointer
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); c.style.setProperty('--mx', ((x + .5) * 100).toFixed(1) + '%'); });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}

function route() {
  if (body.classList.contains('is-loading')) return;
  preview.classList.remove('is-on'); previewLabel = '';
  const h = location.hash.replace(/^#/, '') || '/';
  page.classList.toggle('is-about', h === '/about'); // full-bleed frame for the studio only
  body.classList.toggle('is-about', h === '/about');
  document.querySelectorAll('.nav a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + h));
  const work = h.match(/^\/work\/([\w-]+)/);
  if (work && !back && (lastRoute === '/' || lastRoute === '/works')) back = { from: lastRoute, y: scrollY };
  lastRoute = h;
  page.classList.toggle('is-case', !!work || (h === '/' && page.classList.contains('is-case'))); // keep it while closing
  closeBtn.hidden = !work;
  if (work) {
    const i = PROJECTS.findIndex((p) => p.slug === work[1]);
    if (i < 0) { location.hash = '#/works'; return; }
    sound.whoosh(true);
    if (scene && !pageOpen) {
      // fly to the panel first, then reveal the case study
      const target = scene.progressFor(i);
      const max = scrollMax();
      if (Math.abs(prog - target) > .03) { window.scrollTo(0, target * max); prog = target; }
      scene.diveTo(i); scene.pulse(); body.classList.add('is-diving'); sound.dive();
      setTimeout(() => openPage(projectPage(i), 'Project ' + pad2(i + 1)), 650);
    } else openPage(projectPage(i), 'Project ' + pad2(i + 1));
    document.title = `${PROJECTS[i].title} — ${SITE.brand}`;
    return;
  }
  if (scene) scene.release();
  if (h !== '/') back = null;
  if (h === '/works') { sound.page('works'); openPage(worksPage(), 'Index'); document.title = `Works — ${SITE.brand}`; return; }
  if (h === '/about') { sound.page('about'); openPage(aboutPage(), 'About'); document.title = `About — ${SITE.brand}`; return; }
  if (h === '/contact') { sound.page('contact'); openPage(contactPage(), 'Contact'); document.title = `Contact — ${SITE.brand}`; return; }
  document.title = SITE.brand;
  closePage();
  returnToSpot();
}
addEventListener('hashchange', route);
// The name at the top left starts the site again from the very beginning: intro and all (Feshi, 2026-12-05)
$('.brand').addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return; // opening it in a new tab stays as it is
  e.preventDefault();
  history.scrollRestoration = 'manual';
  history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo(0, 0);
  location.reload();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && pageOpen) location.hash = '#/'; });
// Clicking About while About is already open starts the studio again from the top (the hash would not change)
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href="#/about"]');
  if (!a || location.hash !== '#/about') return;
  const frame = inner.querySelector('.about-frame'); if (!frame) return;
  e.preventDefault();
  wipe.classList.remove('is-run');
  frame.src = 'about/index.html?r=' + Date.now();
});
// messages from the About studio (same origin only)
addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
  if (e.data.type === 'feshi:close' && pageOpen) location.hash = '#/';
  if (e.data.type === 'feshi:navigate' && typeof e.data.hash === 'string' && /^#\/[\w/-]*$/.test(e.data.hash)) location.hash = e.data.hash;
});
document.addEventListener('pointerenter', (e) => { if (e.target.closest && e.target.matches && e.target.matches('[data-sfx]')) sound.hover(); }, true);
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-sfx]')) sound.tick(); });

// ---------------- Calm home ----------------
function renderCalm() {
  const c = $('#calm'); c.hidden = false;
  c.innerHTML = `
    <p class="mono kicker">Portfolio · Calm view</p>
    <h1 class="page-title calm-title">Feshi <span class="outline">is Here</span></h1>
    <p class="hero-sub">${esc(SITE.name)} — Product Designer from the <em>FUTURE</em></p>
    <div class="calm-grid">${PROJECTS.map((p, i) => `<a href="#/work/${p.slug}"><img src="${p.cover}" alt="${esc(p.title)}"><span><b>${esc(p.title)}</b><br><span class="mono dim">${esc(p.kind)}</span></span></a>`).join('')}</div>
    <p class="about-text">${esc(SITE.about)}</p>
    <a class="pill" href="#/contact">Start a conversation</a>`;
}
// back from the gallery (page restored from the back/forward cache): the sound returns softly
addEventListener('pageshow', (e) => { if (e.persisted && sound.ctx && !sound.userOff) sound.enable(); });

// ---------------- Sound on by default (Feshi, 2026-11-30) ----------------
// Try straight away (allowed when the browser trusts the site); otherwise the first click / tap / key turns it on.
// Only the header button (or ?mute) keeps it off; that choice is remembered.
{
  // the button shows the intent (on) at once; until the browser lets audio start it says "Tap for sound"
  const sync = () => { const running = !!(sound.ctx && sound.ctx.state === 'running' && sound.on); body.classList.toggle('sound-wait', !sound.userOff && !running); if (!sound.userOff) setSoundUI(true); if (running) $('#sound-label').textContent = 'Sound on'; };
  const tryOn = () => { if (sound.userOff) { sync(); return; } if (sound.on && sound.ctx.state === 'running') return;
    sound.enable().then(() => { if (sound.ctx && sound.ctx.state === 'running') { try { localStorage.setItem('fih.sound.v2', '1'); } catch (e) { /* ignore */ } } sync(); });
    if (sound.ctx && !sound.ctx.__fihSync) { sound.ctx.__fihSync = true; sound.ctx.addEventListener('statechange', sync); } };
  if (!calm) { tryOn(); sync(); if (!sound.userOff) $('#sound-label').textContent = 'Tap for sound'; }
  $('#sound-toggle').addEventListener('click', () => setTimeout(sync, 50));
  // (a press on the sound button itself is left to the button, or the first tap would switch it straight off)
  const first = (e) => { if (e.target && e.target.closest && e.target.closest('#sound-toggle')) return; tryOn(); if (sound.on && sound.ctx && sound.ctx.state === 'running') ['pointerdown', 'keydown', 'touchend'].forEach((ev) => removeEventListener(ev, first, true)); };
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, first, true));
}

// ---------------- End of a held warp → into the Works orb (Feshi, 2026-12-03) ----------------
function intoWorks() {
  if (intoWorks.on) return; intoWorks.on = true;
  const link = [...document.querySelectorAll('.nav a')].find((a) => a.textContent.trim() === 'Works');
  const veil = document.createElement('div'); veil.className = 'into-works';
  veil.innerHTML = '<i></i><p>Entering Works</p>'; document.body.appendChild(veil);
  if (sound.on) sound.dive();
  requestAnimationFrame(() => veil.classList.add('is-on'));
  setTimeout(() => { if (sound.on) sound.disable(.4); }, 700);
  setTimeout(() => { location.href = link.href; }, 1300);
}
addEventListener('pageshow', (e) => { if (e.persisted) { intoWorks.on = false; document.querySelectorAll('.into-works').forEach((v) => v.remove()); window.scrollTo(0, 0); } });

// ---------------- The tunnel moves one stop at a time (Feshi, 2026-12-07) ----------------
// One scroll / swipe / arrow = the next project. It never rests in between, it stops at the end of the tunnel, and
// only another push from there opens the Works gallery.
{
  const ENTRY = .1; // the tunnel mouth; above it the intro scrubs by hand as before
  const stops = () => [ENTRY, ...PROJECTS.map((p, i) => scene.progressFor(i)), .81, END_STOP];
  const active = () => scene && scene.progressFor && !pageOpen && cross.state !== 'running' && !intoWorks.on && !body.classList.contains('is-loading');
  const at = () => scrollY / scrollMax();
  let raf = 0, goal = null, arrived = 0, timer = 0, ty = null, swiped = false;
  let lastWheel = 0, lastAbs = 0, locked = false, steppedAt = 0, acc = 0;
  const glide = (p) => {
    cancelAnimationFrame(raf); clearTimeout(timer); goal = p;
    const from = scrollY, to = p * scrollMax(), t0 = performance.now(), dur = reduce ? 0 : Math.min(950, 560 + Math.abs(to - from) * .3);
    const tick = (now) => {
      const k = dur ? Math.min(1, Math.max(0, (now - t0) / dur)) : 1, e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      if (k < 1) raf = requestAnimationFrame(tick); else { goal = null; arrived = now; }
    };
    raf = requestAnimationFrame(tick);
  };
  const step = (dir) => {
    const list = stops(), p = goal ?? at();
    const next = dir > 0 ? list.find((v) => v > p + .012) : [...list].reverse().find((v) => v < p - .012);
    if (next != null) glide(next);
    else if (dir > 0 && performance.now() - arrived > 600) intoWorks();
  };
  // leave the intro (and the way back into it) to the browser
  const free = (dir) => (dir < 0 ? (goal ?? at()) <= ENTRY + .012 : goal == null && at() < ENTRY - .012);
  addEventListener('wheel', (e) => {
    const now = performance.now(), abs = Math.abs(e.deltaY), dir = Math.sign(e.deltaY);
    const quiet = now - lastWheel > 180, surge = now - steppedAt > 700 && abs > 40 && abs > lastAbs * 2; // a new swipe inside the old one's momentum
    lastWheel = now; lastAbs = abs;
    if (!active()) { locked = true; steppedAt = now; return; } // momentum left over from the crossing or a page must not step
    if (!dir || e.ctrlKey || abs < Math.abs(e.deltaX) || free(dir)) return;
    e.preventDefault();
    if (quiet) acc = 0;
    if (locked && ((quiet && now - steppedAt > 420) || surge)) locked = false;
    if (locked) return;
    acc += e.deltaY * (e.deltaMode === 1 ? 40 : 1);
    if (Math.abs(acc) < 20) return;
    locked = true; acc = 0; steppedAt = now;
    step(dir);
  }, { passive: false });
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; swiped = false; clearTimeout(timer); }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!active() || ty == null || e.touches.length > 1) return;
    const dy = ty - e.touches[0].clientY, dir = Math.sign(dy);
    if (!dir || free(dir)) return;
    e.preventDefault();
    if (!swiped && Math.abs(dy) > 36) { swiped = true; step(dir); }
  }, { passive: false });
  addEventListener('touchend', () => { ty = null; }, { passive: true });
  addEventListener('keydown', (e) => {
    const dir = ['ArrowDown', 'PageDown'].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (!dir || !active() || free(dir) || /input|textarea|select/i.test(e.target.tagName)) return;
    e.preventDefault(); if (!e.repeat) step(dir);
  });
  // anything else that moves the page (scrollbar, a held warp, the intro button) still ends on a stop
  const settle = () => {
    if (!active() || goal != null || ty != null) return;
    if (hold.on) { timer = setTimeout(settle, 250); return; }
    const p = at(); if (p < ENTRY + .012) return;
    const near = stops().reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
    if (Math.abs(near - p) * scrollMax() > 3) glide(near);
  };
  addEventListener('scroll', () => { if (goal != null) return; clearTimeout(timer); timer = setTimeout(settle, 260); }, { passive: true });
}
