import { bindImageViewer } from './vendor/image-viewer.js?v=20261213-media-grid-3';
// "Orb" view for the Works gallery — modelled on the allanleone.com case-study sphere.
// • A REGULAR grid: every card is a curved patch of the sphere (equal longitude/latitude spans, aligned rows and
//   columns), so rows near the top/bottom read slightly narrower, exactly like a real globe of screens.
// • Thick glass: the bevel mirrors the card's own content back inward (the upside-down echo of the caption at the
//   bottom edge), with an R/G/B split at the rim, a thin specular edge, an inner shadow line and a sliding sheen.
// • Waves (the old separate "Waves" view, merged in): a slow swell runs over the surface and the cursor sends a ripple.
// • Mouse position steers (up/down tilts, left/right turns); drag / wheel / arrow keys work on both axes.
// • Opening: the camera flies in, the globe spins into place and the cards assemble outward with a stagger.
// • Click (studiomirage.io-style): the camera glides to the card and moves in until it fills the screen, the
//   neighbours sink into the dark, the project's video plays on it (always muted), then the chrome: Close (top
//   centre), name + tags (bottom left), "View case study" + "Scroll to see more" (bottom right); scrolling opens a
//   framed view of that picture or film with its facts, and the rest of its set underneath.
// Own canvas between the original WebGL layer (z 10) and the site's menus (z 40). No new libraries.
import * as THREE from './vendor/three.module.js';

const R = 10;                     // sphere radius
const COLS = 18, ROWS = 15;       // a complete ball, pole to pole: each row holds as many cards as its circle has room for (Feshi, 2026-12-05)
const LON_STEP = (Math.PI * 2) / COLS;
const GAP = .052;                 // gap as a fraction of a cell
const CARD_ASPECT = 1.62;         // width / height at the equator
const LON_SPAN = LON_STEP * (1 - GAP);
const LAT_SPAN = (R * LON_SPAN) / CARD_ASPECT / R;
const LAT_STEP = LAT_SPAN / (1 - GAP * 1.15);
const PITCH_MAX = 1.4;            // tilt all the way to either pole
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = (u) => 1 - Math.pow(1 - u, 4);
const easeOutExpo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
const easeInOut = (u) => (u < .5 ? 8 * u ** 4 : 1 - Math.pow(-2 * u + 2, 4) / 2);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function cardCanvas(project, img, withText, size = 1) {
  const W = 1024, H = 632, c = document.createElement('canvas'); c.width = W * size; c.height = H * size;
  const g = c.getContext('2d'); g.scale(size, size);
  g.fillStyle = '#121016'; g.fillRect(0, 0, W, H);
  if (img) { const k = Math.max(W / img.width, H / img.height); g.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k); }
  if (!withText) return c;
  const shade = g.createLinearGradient(0, H * .38, 0, H); shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  let fs = 66; g.font = `700 ${fs}px Unbounded, "Arial Black", sans-serif`;
  while (g.measureText(project.title).width > W - 150 && fs > 30) { fs -= 4; g.font = `700 ${fs}px Unbounded, "Arial Black", sans-serif`; }
  g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 18; g.fillText(project.title, 76, H - 128); g.shadowBlur = 0;
  const desc = (project.description || '').replace(/\s+/g, ' ').trim();
  g.font = '300 22px Unbounded, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,.82)';
  let line = desc; while (g.measureText(line).width > W - 150 && line.length > 4) line = line.slice(0, -2);
  if (line !== desc) line = line.replace(/\s*\S*$/, '') + '…';
  g.fillText(line, 78, H - 84);
  return c;
}
const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

const CARD_VERT = /* glsl */`
  attribute vec3 aFlat;
  uniform float uTime, uWave, uLift, uFlat, uIn, uRipple; uniform vec3 uHitN; uniform mat4 uFocusM;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vWave;
  void main(){
    vUv = uv;
    vec3 n = normalize(position);
    // waves: a slow swell over the globe + a ripple from where the cursor is
    float lon = atan(n.x, n.z), lat = asin(clamp(n.y, -1., 1.));
    float w = sin(lon * 3. + uTime * .9) * cos(lat * 4. - uTime * .7);
    float d = acos(clamp(dot(n, uHitN), -1., 1.));
    float rip = sin(d * 16. - uTime * 6.) * exp(-d * 4.5) * uRipple;
    vWave = w * .6 + rip;
    vec3 curved = n * (length(position) * mix(.58, 1., uIn) + w * uWave + rip * .32 + uLift);
    vec4 wc = modelMatrix * vec4(curved, 1.);
    vec4 wf = uFocusM * vec4(aFlat, 1.);
    vec4 wp = mix(wc, wf, uFlat);
    vN = normalize(mix(normalize(mat3(modelMatrix) * n), normalize(mat3(uFocusM) * vec3(0., 0., 1.)), uFlat));
    vV = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const CARD_FRAG = /* glsl */`
  uniform sampler2D uTex, uPlain; uniform vec2 uCrop; uniform float uHover, uAlpha, uAspect, uFocus, uDim, uIn;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vWave;
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  vec2 boxN(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r;
    vec2 n = (q.x > 0. && q.y > 0.) ? normalize(q) : (q.x > q.y ? vec2(1., 0.) : vec2(0., 1.)); return n * sign(p + 1e-5); }
  vec3 img(vec2 p){ vec2 uv = p / vec2(uAspect, 1.) + .5; return mix(texture2D(uTex, uv).rgb, texture2D(uPlain, (uv - .5) * uCrop + .5).rgb, uFocus); }
  void main(){
    vec2 b = vec2(uAspect, 1.) * .5, p = (vUv - .5) * vec2(uAspect, 1.);
    float r = .14, d = box(p, b, r);
    float aa = fwidth(d) * 1.2;
    float alpha = 1. - smoothstep(-aa, aa, d);
    if (alpha < .01) discard;
    float bw = mix(.06, .03, uFocus);                  // glass bevel width (thin, like the reference)
    float k = clamp(d + bw, 0., bw);                    // 0 inside → bw at the rim
    float t = k / bw;
    vec2 n = boxN(p, b, r);
    // the bevel mirrors the inside back out (upside-down echo), split into R/G/B like thick glass
    vec3 col = vec3(img(p - n * k * 1.94).r, img(p - n * k * 2.0).g, img(p - n * k * 2.07).b); // barely split: glass, not neon
    col = mix(col, img(p - n * bw * .5), t * .35);                          // soften the mirrored echo
    col *= 1. + .22 * t + .25 * uHover * t;
    col *= 1. - .3 * exp(-abs(d + bw) / .006) * step(.001, t + .001);   // thin shadow where the glass starts
    float facing = clamp(dot(vN, vV), 0., 1.);
    float edge = smoothstep(.013, 0., abs(d + .007)) * (.28 + .6 * clamp(dot(n, normalize(vec2(-.45, .9))), 0., 1.));
    float sheen = smoothstep(.34, 0., abs(vUv.y * .7 + vUv.x * .45 - .8 - vN.x * .9 + vN.y * .3)) * (.07 + .06 * uHover);
    col += vec3(edge) + vec3(sheen) + vec3(.012, .014, .02) * t;
    col *= 1. + vWave * .05;
    col *= .3 + .7 * pow(facing, .9);                   // sphere vignette
    col *= 1. - uDim * .88;
    gl_FragColor = vec4(col, alpha * uAlpha * uIn * (1. - uDim * .45));
  }`;
// Background: black with sparse silver light streaks (a little pink only here and there)
const BG_FRAG = /* glsl */`
  uniform float uTime, uAspect, uSpin, uDim, uIn; varying vec2 vUv;
  float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  void main(){
    vec2 p = (vUv - .5) * vec2(uAspect, 1.);
    float r = length(p), a = atan(p.y, p.x);
    float n = 220., id = floor((a / 6.28318 + .5) * n + uSpin * 6.), fa = fract((a / 6.28318 + .5) * n + uSpin * 6.) - .5;
    float sp = .1 + h(id) * .3, ph = fract(h(id + 7.) - uTime * sp);
    float len = .03 + h(id + 3.) * .06;
    float pos = .12 + ph * 1.1;
    float streak = smoothstep(len, 0., abs(r - pos)) * smoothstep(.22, 0., abs(fa)) * step(.66, h(id + 11.));
    vec3 tint = mix(vec3(.83, .84, .9), vec3(1., .31, .66), step(.88, h(id + 5.)));
    vec3 col = tint * streak * (.1 + .4 * r);
    col += vec3(.03, .026, .04) * exp(-r * r * 3.);
    gl_FragColor = vec4(col * (1. - uDim * .7) * uIn, 1.);
  }`;

// Sound for the gallery (Feshi, 2026-12-01): the site's previous calm pad plays under Works (on by default, same
// remembered choice as the tunnel: localStorage 'fih.sound.v2'), and every tab of the dock adds its own effect on top:
// Orb = the pad alone, Stretch = the pad starts to sway (slow vibrato + a soft low swell), Dust = glassy sparkles fall
// over it. Switching tabs plays a short transition; nothing starts or stops suddenly. Browsers hold audio until the
// first click / tap / key, so a small sound button says "Tap for sound" until then.
const sfx = (() => {
  let ctx = null, out = null, bed = null, layer = null, mode = null;
  const muted = () => new URLSearchParams(location.search).has('mute');
  const pref = () => { try { return localStorage.getItem('fih.sound.v2') !== '0'; } catch (e) { return true; } };
  let wanted = !muted() && pref();
  const ensure = () => { if (ctx || !wanted) return ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = .6; out.connect(ctx.destination); ctx.addEventListener('statechange', ui); return ctx; };
  const running = () => !!(ctx && ctx.state === 'running' && wanted);
  // Feshi (2026-12-01): the old droning pad was annoying here. Now: slow soft sine chords with a few quiet notes.
  const CHORDS = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 493.88], [174.61, 261.63, 329.63, 440], [196, 293.66, 329.63, 392]];
  const NOTES = [783.99, 659.25, 880, 587.33, 659.25, 523.25];
  const startBed = () => {
    if (!running() || bed) return;
    const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 3); f.type = 'lowpass'; f.frequency.value = 1400; f.Q.value = .5; f.connect(g).connect(out);
    let next = 0, n = 0;
    setInterval(() => {
      if (!running()) return; const now = ctx.currentTime; if (next < now) next = now + .05;
      while (next < now + .4) {
        const voice = (fr, attack, dur, vol, type) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = fr;
          og.gain.setValueAtTime(0, next); og.gain.linearRampToValueAtTime(vol, next + attack); og.gain.exponentialRampToValueAtTime(.0006, next + dur); o.connect(og).connect(f); o.start(next); o.stop(next + dur + .05); };
        if (n % 4 === 0) CHORDS[(n / 4) % 4].forEach((fr) => voice(fr, 2, 8, .02, 'sine'));
        if (n % 4 === 1 || n % 4 === 3) voice(NOTES[(n >> 1) % NOTES.length], .03, 2.4, .011, 'sine');
        n++; next += 1.6;
      }
    }, 150);
    bed = { g, f };
    setMode(document.documentElement.dataset.galleryMotion || 'orb', true);
  };
  const tone = (f, glide, dur, vol, type = 'sine', dest) => { if (!running()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + glide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest || out); o.start(t); o.stop(t + dur + .05); };
  // one effect layer per tab
  function setMode(m, quiet) {
    if (!bed || m === mode) return; const prev = mode; mode = m; const t = ctx.currentTime;
    if (layer) { clearInterval(layer.timer); layer.g.gain.setTargetAtTime(0, t, .8); const L = layer; setTimeout(() => L.stop && L.stop(), 4000); layer = null; }
    bed.f.frequency.setTargetAtTime(m === 'dust' ? 2200 : m === 'stretch' ? 900 : 1400, t, 1.5);
    const g = ctx.createGain(); g.gain.value = 0; g.connect(out); g.gain.setTargetAtTime(1, t, 1);
    if (m === 'stretch') { // a soft low swell that breathes in and out
      const o = ctx.createOscillator(), og = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 130.81; og.gain.value = .014; l.frequency.value = .2; lg.gain.value = .012; l.connect(lg).connect(og.gain);
      o.connect(og).connect(g); o.start(); l.start(); layer = { g, stop: () => { o.stop(); l.stop(); } };
    } else if (m === 'dust') { // glassy sparkles
      const notes = [1318.5, 1567.98, 1975.53, 2637, 1760, 2349.3];
      layer = { g, timer: setInterval(() => { if (Math.random() < .7) tone(notes[Math.floor(Math.random() * notes.length)], 0, 1.4, .006, 'sine', g); }, 900) };
    } else layer = { g };
    if (quiet || !prev) return;
    // the transition when a tab is chosen
    if (m === 'stretch') tone(220, 220, .9, .04, 'sine');
    else if (m === 'dust') [1567.98, 1975.53, 2349.3, 2637, 3135.96].forEach((f, k) => setTimeout(() => tone(f, 0, .8, .02, 'triangle'), k * 70));
    else [440, 659.25, 880].forEach((f, k) => setTimeout(() => tone(f, 0, 1.4, .025, 'triangle'), k * 90));
  }
  new MutationObserver(() => setMode(document.documentElement.dataset.galleryMotion)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-gallery-motion'] });

  // the sound button (bottom right)
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'works-sound';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="b" d="M3.5 9.2h3.4L12 5v14l-5.1-4.2H3.5z"/><path class="w" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg><span></span>';
  function ui() {
    const on = running(), wait = wanted && !on;
    btn.setAttribute('aria-pressed', String(wanted)); btn.setAttribute('aria-label', wanted ? 'Sound on' : 'Sound off');
    btn.classList.toggle('is-on', on); btn.classList.toggle('is-wait', wait);
    btn.querySelector('span').textContent = wait ? 'Tap for sound' : wanted ? 'Sound on' : 'Sound off';
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (running()) { wanted = false; out.gain.setTargetAtTime(0, ctx.currentTime, .3); }
    else { wanted = true; wake(); if (out) out.gain.setTargetAtTime(.6, ctx.currentTime, .3); }
    try { localStorage.setItem('fih.sound.v2', wanted ? '1' : '0'); } catch (err) { /* ignore */ }
    ui();
  });
  for (const ev of ['pointerdown', 'wheel']) btn.addEventListener(ev, (e) => e.stopPropagation());
  if (!muted()) document.body.appendChild(btn);

  function wake() { ensure(); if (!ctx || !wanted) return; ctx.resume().then(() => { startBed(); ui(); }).catch(() => {}); }
  wake(); ui(); // allowed straight away if the browser trusts the site
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, wake, { capture: true }));
  document.addEventListener('visibilitychange', () => { if (ctx && wanted) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
  // leaving for the tunnel / About / Contact: glide down instead of cutting off
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || !running() || e.metaKey || e.ctrlKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href); if (url.pathname === location.pathname) return;
    // links inside the gallery belong to its own router: only leaving it is faded (reloading them broke the page)
    const base = (window.PORTFOLIO_SITE && window.PORTFOLIO_SITE.basePath) || '/feshi-is-here/';
    if (url.origin === location.origin && url.pathname.startsWith(base.replace(/\/$/, ''))) return;
    e.preventDefault(); out.gain.setTargetAtTime(0, ctx.currentTime, .2); setTimeout(() => { location.href = a.href; }, 450);
  }, true);

  const scale = [523.25, 587.3, 659.25, 783.99, 880, 987.77, 1046.5];
  // a project / case study is open: the pad breathes up a little and opens, then settles back (glides of seconds)
  const padOn = (on) => {
    if (!bed) return; const t = ctx.currentTime;
    bed.g.gain.setTargetAtTime(on ? .75 : 1, t, 1.6);
    bed.f.frequency.setTargetAtTime(on ? 1000 : (mode === 'dust' ? 2200 : 1400), t, 1.8);
  };
  return {
    pad: padOn,
    hover(i) { tone(scale[i % scale.length], 0, .6, .022, 'sine'); },
    open() { tone(330, 0, 1.4, .03, 'triangle'); tone(495, 0, 1.6, .018); },
    close() { tone(440, -110, 1.2, .022, 'triangle'); },
    caseOpen() { [523.25, 659.25, 784].forEach((f, k) => setTimeout(() => tone(f, 0, 1.6, .024, 'triangle'), k * 160)); },
  };
})();

export function initSphereView({ projects, basePath }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'orb-view'; canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 120);

  const shared = { uTime: { value: 0 }, uWave: { value: .14 }, uRipple: { value: 0 }, uHitN: { value: new THREE.Vector3(0, 0, 1) } };
  const bgU = { uTime: shared.uTime, uAspect: { value: 1 }, uSpin: { value: 0 }, uDim: { value: 0 }, uIn: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: bgU, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }', fragmentShader: BG_FRAG }));
  bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);

  const globe = new THREE.Group(); scene.add(globe);
  // Every cover, mockup, screen and film still appears once (projects take turns, so neighbours differ);
  // the rest of the ball is filled by going round again.
  const lists = projects.flatMap((p, proj) => {
    const imgs = (Array.isArray(p.images) ? p.images : []).filter(Boolean);
    const srcs = [p.card || p.src, ...imgs.map((m) => m.thumb || m.src)];
    const list = [...new Set(srcs.filter(Boolean))].map((src) => ({ proj, src, piece: imgs.find((m) => m.title && (m.thumb || m.src) === src) }));
    return list.some((x) => x.piece) ? [0, 1, 2].map((n) => list.filter((_, k) => k % 3 === n)) : [list];
  });
  const seen = new Set(), tiles = [];
  for (let k = 0; k < Math.max(...lists.map((l) => l.length)); k++) for (const l of lists) if (l[k] && !seen.has(l[k].src)) { seen.add(l[k].src); tiles.push(l[k]); }
  const SIZE = matchMedia('(max-width: 760px)').matches ? .34 : .5; // many cards: smaller textures (the focused one is redrawn sharp)
  const queue = [];
  const textures = tiles.map(({ proj, src, piece }) => {
    const p = piece ? { title: piece.title, description: piece.desc } : projects[proj], T = { text: tex(cardCanvas(p, null, true, SIZE)), img: null };
    queue.push(() => new Promise((done) => {
      const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'high'; // the cards before the older engine's files
      im.onload = () => { T.img = im; T.text.image = cardCanvas(p, im, true, SIZE); T.text.needsUpdate = true; done(); };
      const small = src.replace(/\.jpg$/, '.tile.jpg'); // a light copy for the card; the full picture loads when it is opened
      im.onerror = () => { if (im.getAttribute('src') === small && small !== src) im.src = src; else done(); }; im.src = small;
    }));
    return T;
  });
  const load = () => { const job = queue.shift(); if (job) job().then(load); };
  for (let k = 0; k < 16; k++) load();

  // ---- the grid: each card a curved patch, plus a flat twin (aFlat) used when it flies to the front
  const SEG_X = 14, SEG_Y = 9;
  const cards = [];
  // rows from the equator outwards, so the covers (first in the list) are what greets the visitor
  const rows = Array.from({ length: ROWS }, (_, r) => r - (ROWS - 1) / 2).sort((p, q) => Math.abs(p) - Math.abs(q) || p - q);
  let next = 0;
  for (const r of rows) {
    const lat0 = r * LAT_STEP;
    const cols = Math.max(3, Math.round(COLS * Math.cos(lat0))), step = (Math.PI * 2) / cols, span = step * (1 - GAP);
    const cw = R * span * Math.cos(lat0), ch = R * LAT_SPAN;
    for (let c = 0; c < cols; c++) {
      const lon0 = c * step;
      const geo = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
      const pos = geo.attributes.position, uv = geo.attributes.uv, flat = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i), v = uv.getY(i);
        const lon = lon0 + (u - .5) * span, lat = lat0 + (v - .5) * LAT_SPAN;
        pos.setXYZ(i, R * Math.cos(lat) * Math.sin(lon), R * Math.sin(lat), R * Math.cos(lat) * Math.cos(lon));
        flat[i * 3] = (u - .5) * cw; flat[i * 3 + 1] = (v - .5) * ch; flat[i * 3 + 2] = 0;
      }
      geo.setAttribute('aFlat', new THREE.BufferAttribute(flat, 3));
      geo.computeBoundingSphere();
      const tile = next++ % tiles.length, proj = tiles[tile].proj;
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.FrontSide,
        uniforms: { uTex: { value: textures[tile].text }, uPlain: { value: textures[tile].text }, uHover: { value: 0 }, uAlpha: { value: 1 },
          uAspect: { value: cw / ch }, uCrop: { value: new THREE.Vector2(1, 1) }, uFocus: { value: 0 }, uDim: { value: 0 }, uLift: { value: 0 }, uFlat: { value: 0 }, uIn: { value: 0 },
          uFocusM: { value: new THREE.Matrix4() }, uTime: shared.uTime, uWave: shared.uWave, uRipple: shared.uRipple, uHitN: shared.uHitN },
        vertexShader: CARD_VERT, fragmentShader: CARD_FRAG });
      const m = new THREE.Mesh(geo, mat);
      const n = new THREE.Vector3(Math.cos(lat0) * Math.sin(lon0), Math.sin(lat0), Math.cos(lat0) * Math.cos(lon0));
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), n.clone().negate(), new THREE.Vector3(0, 1, 0)));
      m.userData = { proj, tile, hover: 0, n, q, cw, ch, inDelay: 0, lon0, lat0 };
      globe.add(m); cards.push(m);
    }
  }

  // ---- header (Orb view only): the bundle draws its own menu text inside its WebGL layer, which this canvas covers,
  // so in Orb its menus would be invisible; this header (same style as the tunnel site's) replaces them there.
  {
    const site = '../'; // two local ports (site = works + 3) or one address
    const head = document.createElement('header'); head.className = 'orb-head';
    head.innerHTML = `<a class="orb-brand" href="${site}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff4fa8" d="M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z"/></svg><span>Feshi is here</span></a>
      <nav class="orb-nav" aria-label="Main"><a href="${site}">Tunnel</a><a href="${basePath}" aria-current="page">Works</a><a href="${site}#/about">About</a><a href="${site}#/contact">Contact</a></nav>
      <a class="orb-talk" href="${site}#/contact">Let’s talk <span aria-hidden="true">↗</span></a>`;
    document.body.appendChild(head);
  }

  // ---- focus chrome (DOM), laid out like the reference: Close top centre, name + tags bottom left, actions
  // bottom right; the view itself is built below.
  const panel = document.createElement('div'); panel.className = 'orb-focus'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  panel.innerHTML = `<button class="orb-close" type="button">Close <span aria-hidden="true">×</span></button>
    <div class="ov-inner">
      <div class="ov-stage"><button class="ov-nav ov-prev" type="button" aria-label="Previous">‹</button><figure class="ov-frame"></figure><button class="ov-nav ov-next" type="button" aria-label="Next">›</button></div>
      <div class="ov-info"><h2 class="orb-title"></h2>
        <div class="ov-actions"><a class="orb-open orb-open-big ov-try" target="_blank" rel="noopener noreferrer">Try it <span aria-hidden="true">↗</span></a><a class="orb-open ov-case" target="_blank" rel="noopener noreferrer">View case study <span aria-hidden="true">↗</span></a></div><ul class="orb-tags"></ul><p class="orb-desc"></p></div>
      <h3 class="ov-count"></h3><div class="ov-all"></div>
    </div>`;
  panel.classList.add('orb-viewer'); panel.classList.remove('orb-focus');
  document.body.appendChild(panel);
  const $p = (s) => panel.querySelector(s);
  const pTitle = $p('.orb-title'), pTags = $p('.orb-tags'), pDesc = $p('.orb-desc'), pFrame = $p('.ov-frame'), pAll = $p('.ov-all'), pTry = $p('.ov-try'), pCase = $p('.ov-case');
  const escHtml = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- interaction
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let yaw = 0, pitch = 0, vYaw = .0009, pitchT = 0, drag = null, moved = 0, hovered = null, active = false;
  const mouse = { x: 0, y: 0, in: false };
  let lastY = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  const pickHit = () => { ray.setFromCamera(ndc, camera); return ray.intersectObjects(cards, false)[0] || null; };
  const inv = new THREE.Matrix4();
  canvas.addEventListener('pointerdown', (e) => { if (focus) return; drag = { x: e.clientX, y: e.clientY }; moved = 0; canvas.setPointerCapture?.(e.pointerId); e.stopPropagation(); });
  canvas.addEventListener('pointermove', (e) => {
    ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (e.pointerType === 'mouse') { mouse.x = ndc.x; mouse.y = ndc.y; mouse.in = true; }
    // up/down follows the pointer only while it moves, so a scroll or arrow key is not pulled straight back (Feshi, 2026-12-05)
    if (!drag && fine && e.pointerType === 'mouse') { if (lastY != null) pitchT = clamp(pitchT + (mouse.y - lastY) * .6, -PITCH_MAX, PITCH_MAX); lastY = mouse.y; }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
      vYaw = dx * .0035; pitchT = clamp(pitchT + dy * .004, -PITCH_MAX, PITCH_MAX);
    }
    e.stopPropagation();
  });
  const up = (e) => {
    if (!drag) return; drag = null;
    if (moved < 6) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); const h = pickHit(); if (h) openFocus(h.object); }
    e.stopPropagation();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { ndc.set(9, 9); mouse.in = false; lastY = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (focus) return;
    vYaw += e.deltaX * -.00012; pitchT = clamp(pitchT + e.deltaY * -.0012, -PITCH_MAX, PITCH_MAX);
    e.stopPropagation();
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (!active) return;
    if (focus) { if (e.key === 'Escape') closeFocus(); return; }
    if (e.key === 'ArrowLeft') vYaw += .02; if (e.key === 'ArrowRight') vYaw -= .02;
    if (e.key === 'ArrowUp') pitchT = clamp(pitchT + .1, -PITCH_MAX, PITCH_MAX); if (e.key === 'ArrowDown') pitchT = clamp(pitchT - .1, -PITCH_MAX, PITCH_MAX);
  });

  // ---- click → focus: the camera glides to the card and moves in until it fills the screen (studiomirage.io)
  let focus = null;
  const goTo = (slug) => {
    const link = document.querySelector(`#__nuxt a[href$="/projects/${slug}"]`);
    if (link) link.click(); else location.href = `${basePath.replace(/\/$/, '')}/projects/${slug}`;
  };
  const easeIO3 = (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const nearestAngle = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2;
  function fillZ(m) { // camera distance at which the card fills the width (a little bleed), never far taller than the screen
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), { cw, ch } = m.userData;
    return R + Math.max(cw / (2 * t * camera.aspect * 1.04), ch / (2 * t * 1.14));
  }
  // ---- the opened view: one framed picture or film, what it is, and everything else from the same set
  let items = [], at = 0, shownPr = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const itemsOf = (pr) => {
    const imgs = (Array.isArray(pr.images) ? pr.images : []).filter((x) => x && x.src);
    if (imgs.some((x) => x.title)) return imgs; // Visual Lab: its pieces
    const films = imgs.filter((x) => x.video), cover = { src: pr.card || pr.src, width: pr.width, height: pr.height, alt: pr.title, video: pr.video };
    return [cover, ...films.filter((x) => x.video !== pr.video), ...imgs.filter((x) => !x.video && x.src !== cover.src)];
  };
  function show(k, from) {
    at = (k + items.length) % items.length;
    const it = items[at], pr = shownPr, own = it.title;
    const ar = (it.width || 16) / (it.height || 10);
    pFrame.style.setProperty('--ar', ar);
    pFrame.innerHTML = it.video
      ? `<video src="${escHtml(it.video)}" poster="${escHtml(it.src)}" muted loop autoplay playsinline controls></video>`
      : `<img src="${escHtml(it.src)}" alt="${escHtml(it.alt || pr.title)}" decoding="async">`;
    const v = pFrame.querySelector('video'); if (v) { v.muted = true; v.play().catch(() => {}); }
    pTitle.textContent = own || pr.title; panel.setAttribute('aria-label', own || pr.title);
    const tags = own ? [it.kind, 'Visual Lab', 'Feshi Shahrabi'] : (Array.isArray(pr.tags) ? pr.tags : []).map((x) => x && x.title).filter(Boolean).slice(0, 3);
    pTags.innerHTML = tags.map((x, i) => `<li${i === 0 ? ' class="is-key"' : ''}>${escHtml(x)}</li>`).join('');
    pDesc.textContent = ((own ? it.desc : pr.description) || '').replace(/\s+/g, ' ').trim();
    [...pAll.children].forEach((b, i) => b.setAttribute('aria-pressed', i === at));
    if (!still.matches) {
      const r = pFrame.getBoundingClientRect();
      pFrame.animate(from
        ? [{ transform: `translate(${from.x - r.left - r.width / 2}px, ${from.y - r.top - r.height / 2}px) scale(.28)`, opacity: .2 }, { transform: 'none', opacity: 1 }]
        : [{ transform: 'scale(.96)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: from ? 720 : 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  }
  function fill(pr, src, from) {
    shownPr = pr; items = itemsOf(pr);
    const lab = items.some((x) => x.title);
    $p('.ov-count').textContent = lab ? `All of Visual Lab · ${items.length}` : `More from ${pr.title} · ${items.length}`;
    pAll.innerHTML = items.map((x, i) => `<button type="button" data-k="${i}" aria-label="${escHtml(x.title || x.alt || pr.title)}"><img src="${escHtml(x.src.replace(/\.jpg$/, '.tile.jpg'))}" alt="" loading="lazy" decoding="async">${x.video ? '<i aria-hidden="true">▶</i>' : ''}</button>`).join('');
    for (const [a, url] of [[pTry, pr.tryUrl], [pCase, pr.caseUrl]]) { a.hidden = !url; if (url) a.href = window.PORTFOLIO_GO(url); }
    pTry.innerHTML = `${escHtml(pr.tryLabel || 'Try it')} <span aria-hidden="true">↗</span>`;
    pTry.classList.toggle('is-fun', !!pr.tryLabel);
    panel.scrollTop = 0;
    const k = items.findIndex((x) => (x.thumb || x.src) === src || x.src === src);
    show(Math.max(0, k), from);
  }
  const hush = () => { const v = pFrame.querySelector('video'); if (v) v.pause(); };
  let lastPoint = null;
  canvas.addEventListener('pointerup', (e) => { lastPoint = { x: e.clientX, y: e.clientY }; }, true);
  function openFocus(m) {
    if (focus || intro < .7) return;
    const u = m.userData, pr = projects[u.proj];
    focus = { m, t: 0, dir: 1, dur: 1.35, from: { yaw, pitch, z: camera.position.z }, to: { yaw: nearestAngle(-u.lon0, yaw), pitch: u.lat0, z: fillZ(m) } };
    m.renderOrder = 10;
    panel.hidden = false;
    document.documentElement.classList.add('orb-focused'); canvas.style.cursor = 'default';
    fill(pr, tiles[u.tile].src, lastPoint || { x: innerWidth / 2, y: innerHeight / 2 });
    requestAnimationFrame(() => panel.classList.add('is-in'));
    $p('.orb-close').focus({ preventScroll: true });
    sfx.open(); sfx.pad(true);
  }
  function closeFocus() {
    if (!focus || focus.dir < 0) return;
    hush(); panel.classList.remove('is-in'); document.documentElement.classList.remove('orb-focused'); sfx.close(); sfx.pad(false);
    focus = { m: focus.m, t: 0, dir: -1, dur: 1.05, from: { yaw, pitch, z: camera.position.z }, to: { yaw, pitch: clamp(pitch, -PITCH_MAX, PITCH_MAX) * .6, z: baseZ } };
    pitchT = focus.to.pitch;
    setTimeout(() => { if (!focus) panel.hidden = true; }, 450);
  }
  panel.querySelector('.orb-close').addEventListener('click', closeFocus);
  $p('.ov-prev').addEventListener('click', () => show(at - 1));
  $p('.ov-next').addEventListener('click', () => show(at + 1));
  pAll.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; show(+b.dataset.k); panel.scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); });
  panel.addEventListener('click', (e) => { if (e.target === panel || e.target.classList.contains('ov-inner') || e.target.classList.contains('ov-stage')) closeFocus(); });
  addEventListener('keydown', (e) => { if (panel.hidden || !focus || document.documentElement.classList.contains('orb-case-open')) return;
    if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let touch = null; // phones: swipe the picture sideways
  pFrame.addEventListener('touchstart', (e) => { touch = e.touches[0].clientX; }, { passive: true });
  pFrame.addEventListener('touchend', (e) => { if (touch == null) return; const dx = e.changedTouches[0].clientX - touch; touch = null; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  [pTry, pCase].forEach((a) => a.addEventListener('click', () => hush())); // the film stops when the new tab opens

  // ---- full case study (our own dark page; the bundle's original white page stays reachable as a small link)
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const caseEl = document.createElement('div'); caseEl.className = 'orb-case'; caseEl.hidden = true;
  caseEl.setAttribute('role', 'dialog'); caseEl.setAttribute('aria-modal', 'true');
  document.body.appendChild(caseEl);
  let caseIdx = -1;
  function openCase(i) {
    caseIdx = (i + projects.length) % projects.length;
    const pr = projects[caseIdx];
    const tags = (Array.isArray(pr.tags) ? pr.tags : []).map((t) => t && t.title).filter(Boolean);
    const imgs = (Array.isArray(pr.images) ? pr.images : []).filter((im) => im && im.src);
    const media = pr.video
      ? `<video class="case-hero" src="${esc(pr.video)}" poster="${esc(pr.src)}" muted playsinline loop autoplay preload="metadata"></video>`
      : `<img class="case-hero" src="${esc(pr.src)}" alt="${esc(pr.title)}">`;
    const prev = projects[(caseIdx - 1 + projects.length) % projects.length], next = projects[(caseIdx + 1) % projects.length];
    caseEl.setAttribute('aria-label', pr.title);
    caseEl.innerHTML = `<div class="case-inner">
      <button class="orb-close case-close" type="button">Close <span aria-hidden="true">×</span></button>
      <p class="case-kicker">Project · ${String(caseIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}</p>
      <h2 class="case-title">${esc(pr.title)}</h2>
      <ul class="orb-tags case-tags">${tags.map((t, k) => `<li${k ? '' : ' class="is-key"'}>${esc(t)}</li>`).join('')}${+pr.awards > 0 ? `<li>${esc(pr.awards)} award${+pr.awards > 1 ? 's' : ''}</li>` : ''}</ul>
      <div class="case-media">${media}</div>
      <p class="case-desc">${esc((pr.description || '').replace(/\s+/g, ' ').trim())}</p>
      <div class="case-actions">
        ${pr.tryUrl ? `<a class="orb-open orb-open-big${pr.tryLabel ? ' is-fun' : ''}" href="${esc(window.PORTFOLIO_GO(pr.tryUrl))}" target="_blank" rel="noopener noreferrer">${esc(pr.tryLabel || 'Try it')} <span aria-hidden="true">↗</span></a>` : ''}
        ${pr.caseUrl ? `<a class="orb-open" href="${esc(window.PORTFOLIO_GO(pr.caseUrl))}" target="_blank" rel="noopener noreferrer">View case study <span aria-hidden="true">↗</span></a>` : ''}
        <a class="orb-open case-classic" href="${basePath.replace(/\/$/, '')}/projects/${esc(pr.slug)}">Original layout</a>
      </div>
      <div class="case-gallery">${imgs.map((im) => `<figure><button type="button" class="gallery-image-button" data-full-image="${esc(im.src)}" data-image-caption="${esc(im.alt || pr.title)}" aria-label="View ${esc(im.alt || pr.title)} full size"><img src="${esc(im.src)}" alt="${esc(im.alt || pr.title)}" loading="lazy" decoding="async"><span>View full size ↗</span></button><figcaption>${esc(im.alt || pr.title)}</figcaption></figure>`).join('')}</div>
      <nav class="case-nav" aria-label="More projects">
        <button type="button" class="case-step" data-step="-1"><small>Previous</small>${esc(prev.title)}</button>
        <button type="button" class="case-step" data-step="1"><small>Next</small>${esc(next.title)}</button>
      </nav>
    </div>`;
    caseEl.hidden = false; caseEl.scrollTop = 0; sfx.caseOpen();
    requestAnimationFrame(() => caseEl.classList.add('is-in'));
    bindImageViewer(caseEl, caseEl);
    document.documentElement.classList.add('orb-case-open');
    caseEl.querySelector('.case-close').addEventListener('click', closeCase);
    caseEl.querySelectorAll('.case-step').forEach((b) => b.addEventListener('click', () => openCase(caseIdx + +b.dataset.step)));
    caseEl.querySelector('.case-classic').addEventListener('click', (e) => { e.preventDefault(); closeCase(true); finishFocus(); goTo(pr.slug); });
    const v = caseEl.querySelector('video'); if (v) { v.muted = true; v.volume = 0; v.play().catch(() => {}); }
    caseEl.querySelector('.case-close').focus({ preventScroll: true });
  }
  function closeCase(instant) {
    if (caseEl.hidden) return;
    const v = caseEl.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    caseEl.classList.remove('is-in'); document.documentElement.classList.remove('orb-case-open');
    setTimeout(() => { caseEl.hidden = true; caseEl.innerHTML = ''; }, instant ? 0 : 500);
    if (focus) panel.querySelector('.orb-close').focus({ preventScroll: true });
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !caseEl.hidden) { e.stopImmediatePropagation(); closeCase(); } }, true);
  function finishFocus() {
    if (!focus) return;
    const m = focus.m, U = m.material.uniforms;
    sfx.pad(false);
    m.renderOrder = 0; U.uFocus.value = 0;
    focus = null; hush(); panel.classList.remove('is-in'); panel.hidden = true; document.documentElement.classList.remove('orb-focused');
  }

  // ---- opening (reference-style): camera flies in, globe spins into place, cards assemble with a stagger
  let intro = 0, introT0 = 0;
  const INTRO_MS = 1900;
  function startIntro(short) {
    intro = 0; introT0 = performance.now() - (short ? INTRO_MS * .45 : 0);
    document.documentElement.classList.remove('orb-ready'); void document.documentElement.offsetWidth;
    const front = new THREE.Vector3(0, 0, 1);
    cards.forEach((m) => { m.userData.inDelay = Math.acos(clamp(m.userData.n.dot(front), -1, 1)) / Math.PI * .55 + Math.random() * .08; });
  }

  // ---- lifecycle: shown only for the Orb view on the gallery's home route
  let fade = 0, dim = 0, baseZ = 36, everActive = false;
  function setActive(on) {
    active = on; canvas.classList.toggle('is-on', on); document.documentElement.classList.toggle('orb-active', on);
    if (!on && focus) { finishFocus(); dim = 0; }
    if (on) { startIntro(everActive); everActive = true; }
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    // far enough to see the ball's round outline; on a narrow screen it runs a little past the sides so cards stay tappable
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    baseZ = R / Math.sin(Math.atan(t * Math.min(1.02, camera.aspect * 1.5)));
    camera.updateProjectionMatrix(); bgU.uAspect.value = camera.aspect;
    if (focus && focus.dir > 0) focus.to = frontPose(focus.m);
  }
  addEventListener('resize', resize); resize();
  const home = () => location.pathname.replace(/\/$/, '') === basePath.replace(/\/$/, '');

  let last = performance.now(), rippleT = 0;
  const lastHit = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const want = document.documentElement.dataset.galleryMotion === 'orb' && home() && !document.querySelector('#__nuxt button[aria-expanded="true"]');
    if (want !== active) setActive(want);
    fade += ((active ? 1 : 0) - fade) * (1 - Math.exp(-dt * 6));
    canvas.style.opacity = fade.toFixed(3);
    canvas.style.visibility = fade < .01 ? 'hidden' : 'visible';
    if (fade < .01) return;
    shared.uTime.value = now / 1000;

    // opening
    const it = clamp((now - introT0) / INTRO_MS, 0, 1);
    intro = it;
    const ie = easeOutExpo(it);
    let camZ = baseZ + (1 - ie) * 16;
    bgU.uIn.value = smooth(0, .5, it);
    if (it > .55 && !document.documentElement.classList.contains('orb-ready')) document.documentElement.classList.add('orb-ready');

    if (!focus) { // steer: mouse position (desktop) + inertia from drags / wheel / keys
      const steerYaw = fine && mouse.in && !drag ? -mouse.x * Math.max(0, Math.abs(mouse.x) - .15) * .012 : 0;
      if (!drag) vYaw += (.0009 + steerYaw - vYaw) * (1 - Math.exp(-dt * 2.2));
      yaw += vYaw * dt * 60;
      pitch += (pitchT - pitch) * (1 - Math.exp(-dt * 3.2));
    } else { // the camera glides to the card / back out (one smooth in-out move, like the reference)
      const F = focus; F.t = Math.min(1, F.t + dt / F.dur); const e = easeIO3(F.t);
      yaw = F.from.yaw + (F.to.yaw - F.from.yaw) * e; pitch = F.from.pitch + (F.to.pitch - F.from.pitch) * e;
      camZ = F.from.z + (F.to.z - F.from.z) * e; vYaw = 0; pitchT = pitch;
      const U = F.m.material.uniforms;
      U.uFocus.value = F.dir > 0 ? smooth(.2, .85, F.t) : 1 - smooth(0, .55, F.t);
      const hu = F.m.userData; hu.hover *= Math.exp(-dt * 6);
      U.uHover.value = 0; U.uDim.value = 0; U.uIn.value = 1; U.uLift.value = hu.hover * .45;
      if (F.dir > 0 && F.t > .8 && !panel.classList.contains('is-in')) { panel.classList.add('is-in'); panel.querySelector('.orb-close').focus({ preventScroll: true }); }
      if (F.t >= 1 && F.dir < 0) finishFocus();
    }
    camera.position.set(0, 0, camZ);
    globe.rotation.set(pitch, yaw - (1 - ie) * 1.1, 0); bgU.uSpin.value = yaw;
    globe.updateMatrixWorld();

    // ripple from the cursor (in globe space), fading when the cursor rests
    const hit = active && !drag && !focus && it >= 1 ? pickHit() : null;
    if (hit) {
      inv.copy(globe.matrixWorld).invert();
      const hn = hit.point.clone().applyMatrix4(inv).normalize();
      if (hn.distanceTo(lastHit) > .01) { rippleT = Math.min(1, rippleT + dt * 3); lastHit.copy(hn); }
      shared.uHitN.value.lerp(hn, 1 - Math.exp(-dt * 10)).normalize();
    }
    rippleT *= Math.exp(-dt * 1.4);
    shared.uRipple.value = rippleT * .55;

    // neighbours sink into the dark while a card is open; the surface waves calm down
    const dimT = focus && focus.dir > 0 ? .82 : 0;
    dim += (dimT - dim) * (1 - Math.exp(-dt * (dimT ? 4 : 3.5)));
    bgU.uDim.value = dim; shared.uWave.value = .14 * (1 - dim);
    const h = hit ? hit.object : null;
    if (h !== hovered) { hovered = h; if (!focus) canvas.style.cursor = h ? 'pointer' : 'grab'; if (h) sfx.hover(h.userData.proj); }
    cards.forEach((m) => {
      const u = m.userData, U = m.material.uniforms;
      if (focus && m === focus.m) return;
      U.uIn.value = easeOutExpo(clamp((it * INTRO_MS / 1000 - u.inDelay) / .9, 0, 1));
      U.uDim.value = dim;
      u.hover += ((m === hovered ? 1 : 0) - u.hover) * (1 - Math.exp(-dt * 10));
      U.uHover.value = u.hover;
      U.uLift.value = u.hover * .45 - dim * .6;
    });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  if (new URLSearchParams(location.search).has('debug')) window.__orb = { get focus() { return focus; }, cards, openFocus, closeFocus, get intro() { return intro; } };
}
