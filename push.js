// Opening: Feshi pushes the black wall off screen with both hands.
// A cut-out puppet rig built at runtime from one profile image (img/feshi-push.png, 133×395):
// head, body, two arms and two legs are separate canvases that turn around their own joints.
//
// Motion design (v2, natural):
//  - Gait: the planted foot stays fixed on the ground while the hip travels over it, so each leg's angle
//    comes from where its foot is (simple inverse kinematics). The swing foot lifts in an arc and lands
//    just ahead of the hip. Hip height follows the supporting leg, which gives a natural rise and fall.
//  - Push: the hip drives forward with an ease-in-out per step; the wall goes wherever the hands are.
//    The first steps are slow (the wall is heavy), there is a pause to catch breath halfway, then quicker
//    steps, a final shove, the wall gives way, she stumbles forward, drops her arms and breathes.
//  - Follow-through: lean, head and arms are damped springs, so they lag, overshoot and settle.
//  - Ambient: sweat from the brow (more when straining or pausing), dust at each footfall.
// The simulation runs at a fixed time step, so ?debug=1 can seek to any frame deterministically.

const IMG_W = 133, IMG_H = 395;
const SHOULDER = [76, 150], HIP = [80, 262], NECK = [74, 132], FEET = [70, 392], BROW = [112, 52];
const ARM_POLY = [[50, 140], [100, 140], [104, 182], [99, 218], [97, 270], [52, 270], [50, 218], [46, 182]];
const ARM_LEN = 118;            // shoulder → fingertips, image px
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rad = (d) => d * Math.PI / 180;

function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
function canvasPart(img, paint) {
  const c = document.createElement('canvas'); c.width = IMG_W; c.height = IMG_H;
  paint(c.getContext('2d'), img); return c;
}
const polyPath = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const shade = (g, a) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, IMG_W, IMG_H); g.globalCompositeOperation = 'source-over'; };

function hoodieColour(img) {
  const g = canvasPart(img, (x, im) => x.drawImage(im, 0, 0)).getContext('2d');
  const d = g.getImageData(30, 170, 16, 40).data; let r = 0, gg = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
  return n ? `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})` : '#2f2f33';
}

function buildRig(img, host) {
  const hood = hoodieColour(img);
  const arm = (dark) => canvasPart(img, (g, im) => { polyPath(g, ARM_POLY); g.clip(); g.drawImage(im, 0, 0); if (dark) shade(g, .45); });
  const leg = (dark) => canvasPart(img, (g, im) => {
    g.beginPath(); g.rect(0, 256, IMG_W, IMG_H); g.clip(); g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; polyPath(g, ARM_POLY); g.fillStyle = hood; g.fill(); // no fingertips on the hip
    g.globalCompositeOperation = 'source-over'; if (dark) shade(g, .45);
  });
  const body = canvasPart(img, (g, im) => {
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; polyPath(g, ARM_POLY); g.fillStyle = hood; g.fill(); // patch where the arm was
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, IMG_W, 124); g.clearRect(0, 270, IMG_W, IMG_H);
  });
  const head = canvasPart(img, (g, im) => { g.beginPath(); g.rect(0, 0, IMG_W, 138); g.clip(); g.drawImage(im, 0, 0); });
  const pct = ([x, y]) => `${(x / IMG_W * 100).toFixed(2)}% ${(y / IMG_H * 100).toFixed(2)}%`;
  const parts = {
    armBack: [arm(true), SHOULDER], legBack: [leg(true), HIP], body: [body, null],
    legFront: [leg(false), HIP], head: [head, NECK], armFront: [arm(false), SHOULDER],
  };
  const rig = document.createElement('div'); rig.className = 'push-rig';
  const el = {};
  for (const [name, [c, joint]] of Object.entries(parts)) {
    c.className = 'push-part push-' + name;
    if (joint) c.style.transformOrigin = pct(joint);
    rig.appendChild(c); el[name] = c;
    if (name === 'head') { // effort marks by the face
      const fx = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      fx.setAttribute('viewBox', '0 0 30 30'); fx.setAttribute('class', 'push-effort');
      fx.innerHTML = '<path d="M4 9c5-4 9 2 4 5"/><path d="M8 20c6-3 10 3 4 6"/>';
      rig.appendChild(fx); el.effort = fx;
    }
  }
  rig.style.transformOrigin = pct(HIP);
  host.appendChild(rig);
  return { rig, ...el };
}

// rotate point p around origin o by deg (CSS clockwise)
function rot([x, y], [ox, oy], deg) {
  const a = rad(deg), c = Math.cos(a), s = Math.sin(a), dx = x - ox, dy = y - oy;
  return [ox + dx * c - dy * s, oy + dx * s + dy * c];
}

export async function runPush(push, onDone) {
  const wall = push.querySelector('.push-wall'), host = push.querySelector('.push-char');
  let img;
  try { img = await loadImage('img/feshi-push.png'); } catch (e) { onDone(); return; }
  const R = buildRig(img, host);
  let raf = 0, done = false, live = true;
  const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); onDone(); };
  push.addEventListener('click', finish);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') finish(); }, { once: true });

  const fx = (cls, x, y, frames, ms) => {
    if (!live) return;
    const n = document.createElement('i'); n.className = cls; n.style.left = x + 'px'; n.style.top = y + 'px';
    push.appendChild(n); n.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' }).onfinish = () => n.remove();
  };
  const easeIO = (u) => .5 - .5 * Math.cos(Math.PI * u);
  const spring = (sp, target, k, c, dt) => { sp.vel += ((target - sp.v) * k - sp.vel * c) * dt; sp.v += sp.vel * dt; };

  // ---- layout + plan (depends on screen size)
  let W, Hs, H, s, Lw, ground, seq, S;
  const handOffset = (lean, arm) => {
    const tip = rot(rot([SHOULDER[0], SHOULDER[1] + ARM_LEN], SHOULDER, arm), HIP, lean);
    return (tip[0] - HIP[0]) * s;
  };
  function reset() {
    W = push.clientWidth; Hs = push.clientHeight;
    H = Math.min(Hs * .3, W * .42); s = H / IMG_H; Lw = (FEET[1] - HIP[1]) * s; ground = Hs / 2 + H / 2;
    host.style.width = IMG_W * s + 'px'; host.style.height = H + 'px';
    const startHand = .15 * W, endHand = .58 * W, stride = .8 * Lw; // she starts on screen, so strides stay natural
    const hip0 = startHand - handOffset(22, -68);
    const n = clamp(Math.round((endHand - startHand) / stride), 4, 10), d = (endHand - startHand) / n;
    seq = [{ type: 'lead', dur: .45 }];
    const pauseAt = Math.floor(n * .55);
    for (let i = 0; i < n; i++) {
      if (i === pauseAt) seq.push({ type: 'pause', dur: .55 });
      const dur = i < 2 ? .32 : i === n - 1 ? .3 : i > pauseAt ? .24 : .26;
      seq.push({ type: 'step', dur, d: i === n - 1 ? d * 1.15 : d });
    }
    seq.push({ type: 'give', dur: .65 }, { type: 'rest', dur: .45 });
    S = {
      t: 0, pi: 0, pt: 0, k: 0, hip: hip0, hipStart: hip0, prevHip: hip0, hipVel: 0,
      feet: [{ x: hip0 - .1 * Lw, lift: 0, from: 0, to: 0 }, { x: hip0 - .55 * Lw, lift: 0, from: 0, to: 0 }],
      sw: 1, effort: 0, wallX: 0, wall0: 0,
      lean: { v: 12, vel: 0 }, head: { v: -2, vel: 0 }, arm: { v: -68, vel: 0 },
      nextSweat: 0, entered: -1,
    };
  }

  function enter(ph) {
    S.hipStart = S.hip;
    if (ph.type === 'step' || ph.type === 'give') {
      S.sw = S.k % 2; S.k++;
      const f = S.feet[S.sw]; f.from = f.x;
      f.to = S.hip + (ph.type === 'give' ? 1.05 * Lw : (ph.d + .1 * Lw));
    }
    if (ph.type === 'give') S.wall0 = S.wallX;
    if (ph.type === 'rest') { // bring the trailing foot in under the hip, and start fading into the site
      S.sw = S.feet[0].x < S.feet[1].x ? 0 : 1; const f = S.feet[S.sw]; f.from = f.x; f.to = S.hip - .05 * Lw;
      if (!S.faded) { S.faded = true; if (live) onDone(); }
    }
  }

  function sim(dt) {
    S.t += dt;
    let ph = seq[S.pi];
    if (S.entered !== S.pi) { S.entered = S.pi; enter(ph); }
    S.pt += dt;
    const u = clamp(S.pt / ph.dur, 0, 1);
    let leanT = 22, headT = -3, armT = -68, pushing = true;
    if (ph.type === 'lead') { // plant the hands and lean in before the first step
      leanT = 12 + 10 * easeIO(u); S.effort = .4 * u;
    } else if (ph.type === 'step') {
      const e = easeIO(u), f = S.feet[S.sw];
      S.hip = S.hipStart + ph.d * e;
      f.x = f.from + (f.to - f.from) * easeIO(clamp(u * 1.15, 0, 1));
      f.lift = Math.sin(Math.PI * clamp(u * 1.15, 0, 1)) * .1 * Lw;
      S.effort = .45 + .55 * Math.sin(Math.PI * u);
      leanT = 21 + 5 * S.effort;
    } else if (ph.type === 'pause') { // stuck: heavy breathing, head drops, more sweat
      S.effort = .9; leanT = 25 + Math.sin(S.pt * 10) * 1.5; headT = -3 + 8 * Math.sin(Math.PI * u);
    } else if (ph.type === 'give') { // the wall gives way: it slides off, she stumbles after it
      pushing = false;
      S.wallX = S.wall0 + (1.25 * W - S.wall0) * u * u * u;
      const f = S.feet[S.sw];
      S.hip = S.hipStart + .95 * Lw * (1 - (1 - u) ** 3);
      f.x = f.from + (f.to - f.from) * easeIO(clamp(u * 1.4, 0, 1));
      f.lift = Math.sin(Math.PI * clamp(u * 1.4, 0, 1)) * .12 * Lw;
      S.effort = .3 * (1 - u); leanT = 6; armT = -10; headT = 4;
    } else { // rest: feet together, catch breath
      const f = S.feet[S.sw], q = clamp(u / .45, 0, 1);
      f.x = f.from + (f.to - f.from) * easeIO(q); f.lift = Math.sin(Math.PI * q) * .07 * Lw;
      pushing = false; S.effort = 0; leanT = 5 + Math.sin(S.pt * 9) * 1.2; armT = 0; headT = 2 + Math.sin(S.pt * 9 + 1) * 2;
    }
    if (u >= 1) {
      if (ph.type === 'step' || ph.type === 'give') {
        const f = S.feet[S.sw]; f.lift = 0;
        fx('push-dust', f.x - .2 * Lw, ground - 4, [{ transform: 'translate(0,0) scale(.3)', opacity: .5 }, { transform: 'translate(-18px,-8px) scale(1.3)', opacity: 0 }], 480);
      }
      S.pi++; S.pt = 0;
    }
    // springs (follow-through)
    const vel = (S.hip - S.prevHip) / dt, acc = (vel - S.hipVel) / dt; S.prevHip = S.hip; S.hipVel = vel;
    spring(S.lean, leanT, 70, 11, dt);
    spring(S.head, headT - clamp(acc / (Lw * 40), -6, 6), 90, 9, dt);
    spring(S.arm, armT, pushing ? 120 : 30, pushing ? 16 : 7, dt);
    if (pushing) S.wallX = S.hip + handOffset(S.lean.v, S.arm.v) + 2;
    return S.pi >= seq.length;
  }

  function render() {
    const tremble = Math.sin(S.t * 52) * S.effort * 1.8;
    const lean = S.lean.v, armF = S.arm.v + tremble, armB = S.arm.v + 6 - tremble * .7;
    // hip height follows the more upright supporting leg
    const ang = S.feet.map((f) => Math.asin(clamp((S.hip - f.x) / Lw, -.97, .97)));
    const support = Math.max(...S.feet.map((f, i) => (f.lift > .5 ? -1 : Math.cos(ang[i]))));
    const breathe = S.effort > .85 || seq[S.pi]?.type === 'rest' ? Math.sin(S.t * 10) * .012 * Lw : 0;
    const hy = ground - Lw * (support > 0 ? support : .97) + breathe;
    host.style.transform = `translate3d(${(S.hip - HIP[0] * s).toFixed(1)}px,${(hy - HIP[1] * s).toFixed(1)}px,0)`;
    R.rig.style.transform = `rotate(${lean.toFixed(2)}deg)`;
    const deg = (a) => a * 180 / Math.PI;
    [R.legFront, R.legBack].forEach((el, i) => {
      el.style.transform = `translateY(${(-S.feet[i].lift / s).toFixed(1) / IMG_H * 100}%) rotate(${(deg(ang[i]) - lean).toFixed(2)}deg)`;
    });
    R.head.style.transform = `rotate(${S.head.v.toFixed(2)}deg)`;
    R.armFront.style.transform = `rotate(${armF.toFixed(2)}deg)`;
    R.armBack.style.transform = `rotate(${armB.toFixed(2)}deg)`;
    R.effort.style.opacity = clamp(S.effort * 1.1 - .2, 0, 1).toFixed(2);
    R.effort.style.transform = `scale(${(.8 + S.effort * .35 + Math.max(0, Math.sin(S.t * 18)) * .1 * S.effort).toFixed(2)})`;
    wall.style.transform = `translate3d(${Math.max(0, S.wallX).toFixed(1)}px,0,0)`;
    // sweat: more while straining or stuck
    if (live && S.effort > .55 && S.t > S.nextSweat) {
      S.nextSweat = S.t + (S.effort > .85 ? .16 : .3) + Math.random() * .15;
      const b = rot(BROW, HIP, lean);
      const x = S.hip + (b[0] - HIP[0]) * s, y = hy + (b[1] - HIP[1]) * s, dx = -(14 + Math.random() * 26), up = 12 + Math.random() * 16;
      fx('push-sweat', x, y, [
        { transform: 'translate(0,0) rotate(-30deg) scale(.5)', opacity: 0 },
        { transform: `translate(${dx * .45}px,${-up}px) rotate(-60deg) scale(1)`, opacity: 1, offset: .3 },
        { transform: `translate(${dx}px,${up * 2}px) rotate(-120deg) scale(.7)`, opacity: 0 },
      ], 760);
    }
  }

  const DT = 1 / 120;
  let acc = 0, last = 0;
  function frame(now) {
    if (!last) last = now;
    acc += Math.min(.1, (now - last) / 1000); last = now;
    let ended = false;
    while (acc >= DT && !ended) { ended = sim(DT); acc -= DT; }
    render();
    if (ended) { setTimeout(finish, 150); return; }
    raf = requestAnimationFrame(frame);
  }
  reset();
  if (new URLSearchParams(location.search).has('debug')) { // ?debug=1: window.__push.seek(seconds) freezes that frame
    window.__push = {
      seek(sec) {
        cancelAnimationFrame(raf); reset(); live = false;
        for (let t = 0; t < sec && !sim(DT); t += DT);
        live = true; S.nextSweat = 0; render();
      },
      get length() { return seq.reduce((a, p) => a + p.dur, 0); },
    };
  }
  raf = requestAnimationFrame(frame);
}
