// Opening, video version: Feshi's own animation (img/feshi-push.mp4, 1280×720, 6.5 s, 195 frames, no audio track).
// In the video she pushes a WHITE wall to the right across a light-grey room. Here the grey room is keyed
// out live in WebGL, so the space she opens behind her is the black world with "Feshi is Here" waiting in it.
// Feshi (2026-11-30): she must start at the very beginning (the left edge of the white screen, not in the middle) and
// nothing may repeat. So the clip plays ONCE: she starts at the left edge, pushes, struggles (the wall stops), then
// the wall gives way and she rushes after it — the clip's own motion plus an easing glide carry the wall out of the
// right edge and then her too, before the last frame. No loop, no fade. The push has its own sound (audio.js push*).
// Falls back to the puppet (push.js) if video/WebGL fail.

// Wall edge (fraction of video width) for each of the 195 frames, measured from the clip.
const EDGE = [.3914, .3945, .3969, .4, .4031, .4062, .4094, .4125, .4156, .4188, .4211, .4242, .4273, .4305, .4328, .4359, .4383, .4414, .4437, .4469, .4492, .4523, .4547, .457, .4594, .4617, .4641, .4664, .4688, .4711, .4734, .4758, .4781, .4813, .4836, .4859, .4891, .4914, .4945, .4969, .5, .5023, .5055, .5086, .5117, .5148, .5172, .5203, .5234, .5266, .5297, .5328, .5359, .5391, .5414, .5445, .5484, .55, .5531, .5555, .5586, .5617, .5641, .5672, .5695, .5727, .575, .5773, .5797, .582, .5844, .5867, .5883, .5906, .5922, .5945, .5961, .5977, .5992, .6008, .6016, .6031, .6039, .6047, .6055, .6062, .6062, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .607, .6078, .6078, .6078, .6086, .6094, .6109, .6125, .6141, .6164, .618, .6203, .6227, .625, .6273, .6289, .632, .6344, .6367, .6391, .6406, .6414, .643, .6438, .6445, .6461, .6477, .65, .6531, .6555, .6578, .6602, .6625, .6648, .6672, .6695, .6719, .6742, .6766, .6789, .6813, .6836, .6859, .6883, .6906, .693, .6953, .6977, .6992, .7016, .7039, .7063, .7086, .7109, .7125, .7148, .7172, .7188, .7211, .7234, .725, .7273, .7297, .7312, .7336, .7352, .7375, .7398, .7414, .7438, .7469, .7492, .7523, .7555, .7586, .7617, .7648, .7688, .7727, .7766, .7805, .7852, .7891, .793];
const VW = 1280, VH = 720, FPS = 30, LAST = EDGE.length - 1;
const STALL_END = 113;        // frames 86–113: the wall does not move (she strains); after this it gives way
const BACK = .155;            // her back foot at the start, behind the wall edge (fraction of video width)
const OUT = .27;              // her widest stride reaches .22 behind the edge (measured); .27 = surely off screen
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function edgeAt(fi) { const f = clamp(fi, 0, LAST), i0 = Math.floor(f), k = f - i0; return EDGE[i0] + (EDGE[Math.min(LAST, i0 + 1)] - EDGE[i0]) * k; }

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `precision mediump float;
uniform sampler2D tex; uniform vec2 res; uniform vec4 rect; uniform float edge, vedge, band, lights, flash;
const vec3 GREY = vec3(240., 239., 244.) / 255.;
void main(){
  vec2 sp = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);          // screen px, top-left origin
  vec2 uv = (sp - rect.xy) / rect.zw;                                // video uv
  bool inside = uv.x >= 0. && uv.x <= 1. && uv.y >= 0. && uv.y <= 1.;
  vec3 c = inside ? texture2D(tex, uv).rgb : (sp.x < vedge ? GREY : vec3(1.));
  vec4 o;
  if (sp.x >= edge) {
    o = vec4(c, 1.);                                                 // the wall (and her hands on it)
  } else {
    // key out the grey room AND (after the last shove) the white wall: distance to the grey→white range
    vec3 seg = vec3(1.) - GREY; float k = clamp(dot(c - GREY, seg) / dot(seg, seg), 0., 1.);
    vec3 bg = GREY + seg * k;
    float a = smoothstep(.02, .28, length(c - bg));
    vec3 f = a > .001 ? clamp((c - (1. - a) * bg) / a, 0., 1.) : vec3(0.); // un-mix the light fringe
    // on black, the grey sheen on her hair/clothes read like a cap: darken grey (unsaturated) highlights only
    float sat = max(f.r, max(f.g, f.b)) - min(f.r, min(f.g, f.b)), lum = dot(f, vec3(.299, .587, .114));
    f *= 1. - .34 * smoothstep(.2, .55, lum) * (1. - smoothstep(.05, .13, sat));
    o = vec4(f * a, a);                                              // premultiplied
    float g = exp(-(edge - sp.x) / (26. + 90. * flash));             // pink light spilling from the wall edge
    vec3 pink = vec3(1., .31, .66);
    o.rgb += pink * g * (.22 + .9 * flash) * (1. - a); o.a = max(o.a, g * (.22 + .9 * flash) * (1. - a));
  }
  o = mix(vec4(1.), o, lights);                                      // starts all white, then the lights come on
  gl_FragColor = o;
}`;

function glProgram(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  return pr;
}


export async function runPushVideo(push, onDone, { start = Promise.resolve(), sound = null, load = null } = {}) {
  // ---- DOM: video (hidden source), keyed canvas, spot light behind her
  const video = document.createElement('video');
  Object.assign(video, { muted: true, defaultMuted: true, playsInline: true, preload: 'auto', src: 'img/feshi-push.mp4' });
  video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.volume = 0;
  video.className = 'push-src';
  const cv = document.createElement('canvas'); cv.className = 'push-gl';
  const spot = document.createElement('i'); spot.className = 'push-spot';
  push.classList.add('is-video');
  push.append(spot, cv, video);

  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) throw new Error('no webgl');
  const pr = glProgram(gl); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['res', 'rect', 'edge', 'vedge', 'band', 'lights', 'flash'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  // ---- layout: fit the action area to the screen; on phones the video sits a little lower
  let W = 0, H = 0, dpr = 1, s = 1, e0 = 0, travel = 0, oy = 0;
  function layout() {
    W = push.clientWidth; H = push.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    // as big as the height allows; on narrow screens small enough that her push (start → end) fits the width
    s = Math.min(H / VH, W / ((EDGE[LAST] - EDGE[0] + BACK) * VW * 1.08));
    e0 = BACK * VW * s + Math.max(10, W * .02);              // frame 0: her back foot at the left edge of the screen
    // where the wall edge must be at the last frame: off the right edge, and she (BACK behind it) off it too
    travel = W + OUT * VW * s - e0;
    oy = (W < H ? H * .6 : H * .52) - VH * s / 2;
    push.style.setProperty('--floor', (oy + VH * s * .86).toFixed(0) + 'px');
    push.style.setProperty('--spot-y', ((oy + VH * s * .68) / H * 100).toFixed(1) + '%');
  }
  layout(); addEventListener('resize', layout);

  // ---- state
  let raf = 0, done = false, exiting = false, walkT = 0, last = 0, hasFrame = false, lights = 0, lastEdge = 0, shownT = -1, shownAt = 0, playing = false;
  const name = push.querySelector('.push-name');
  const pct = document.createElement('p'); pct.className = 'push-pct'; push.append(pct);
  const cleanup = () => { cancelAnimationFrame(raf); removeEventListener('resize', layout); video.pause(); if (sound && sound.pushEnd) sound.pushEnd(); };
  const finish = () => { if (done) return; done = true; cleanup(); onDone(); }; // skip (click / Enter / Esc)
  let started = false;
  // skip on click — but while the browser is still holding the sound, the first click only turns the music on
  let wasWaiting = false;
  push.addEventListener('pointerdown', () => { wasWaiting = document.body.classList.contains('sound-wait'); });
  push.addEventListener('click', () => { if (started && !wasWaiting) finish(); wasWaiting = false; });
  addEventListener('keydown', function k(e) { if (started && (e.key === 'Escape' || e.key === 'Enter')) { removeEventListener('keydown', k); finish(); } });

  // She is gone: the name glides into the intro title (shared-element move), a chrome glint runs across it,
  // and the site fades in under it (body.from-push styles the tunnel + intro entrance).
  function exit() {
    if (exiting || done) return; exiting = true;
    const hero = document.querySelector('.hero-title');
    document.body.classList.add('from-push');
    name.classList.add('is-glint');
    cv.style.visibility = 'hidden'; spot.style.visibility = 'hidden'; // nothing of her may linger on screen
    if (hero) {
      const a = name.getBoundingClientRect(), b = hero.getBoundingClientRect();
      if (a.width && b.width) {
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2), k = b.width / a.width;
        name.animate([{ transform: 'translate(-50%, -50%)' }, { transform: `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(${k.toFixed(3)})` }],
          { duration: 1000, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'forwards' });
      }
    }
    setTimeout(() => { if (done) return; done = true; cleanup(); onDone(); }, 700);
  }

  // how much of the clip has arrived, for the loading progress. If the browser stops buffering (phones do), count it as
  // arrived after a few still seconds, so she never waits for it forever.
  let have = 0, haveAt = 0;
  function arrived(now) {
    const b = video.buffered, f = video.readyState >= 4 ? 1 : b.length && video.duration ? b.end(b.length - 1) / video.duration : 0;
    if (!haveAt || f > have) { have = Math.max(have, f); haveAt = now; }
    return have >= .99 || now - haveAt > 6000 ? 1 : have;
  }

  function frame(now) {
    if (load && load.video) load.video(arrived(now));
    const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
    if (video.readyState >= 2) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); hasFrame = true;
    }
    if (hasFrame && started) lights = Math.min(1, lights + dt / .5);
    // the frame actually on screen (requestVideoFrameCallback), so the cut along the wall never runs ahead of the picture
    // a smooth clock (last shown frame + time since), not video.currentTime, which moves in steps
    // real loading: she can only get as far as the site has downloaded; once all of it is here she carries on
    // (a little quicker when it arrived fast)
    if (load && started) {
      const allowed = load.p >= 1 ? Infinity : (.1 + .6 * load.p) * (video.duration || 6.5);
      if (video.currentTime >= allowed) { if (!video.paused) video.pause(); } else if (video.paused && !done && !video.ended) video.play().catch(() => {});
      const rate = load.p >= 1 && load.ms < 1500 ? 1.45 : 1;
      if (video.playbackRate !== rate) video.playbackRate = rate;
      pct.textContent = load.p < 1 ? `Loading ${Math.round(load.p * 100)}%` : '';
    }
    const fi = !started ? 0 : shownT >= 0 && playing && !video.paused ? Math.min(LAST, (shownT + Math.min(.1, (performance.now() - shownAt) / 1000)) * FPS) : video.currentTime * FPS;
    const ev = edgeAt(started && shownT >= 0 ? shownT * FPS : fi);            // the picture on screen: drives the cut
    // the clip's own wall motion, mapped so the whole push runs from the left edge to beyond the right edge:
    // natural pace until the stall ends, then the wall gives way and an easing glide takes over (no loop)
    const natural = (ev - EDGE[0]) * VW * s, full = (EDGE[LAST] - EDGE[0]) * VW * s;
    const g = clamp((fi - STALL_END) / (LAST - STALL_END), 0, 1);
    const extra = Math.max(0, travel - full) * g * g * g * (g * (6 * g - 15) + 10) ; // smootherstep: no sudden glide
    const edge = e0 + natural + extra;
    const rx = edge - ev * VW * s, ry = oy, sz = 1;
    if (g > 0 && !walkT) { walkT = now; if (sound && sound.pushBreak) sound.pushBreak(); }
    if (sound && sound.pushMove) sound.pushMove(started ? (edge - e0) / Math.max(1, travel) : 0);
    lastEdge = edge;
    if (walkT && edge - OUT * VW * s > W - 2) exit(); // even her back foot has left the frame

    push.style.setProperty('--edge', edge.toFixed(1) + 'px');
    spot.style.transform = `translate3d(${(edge - VW * s * .1).toFixed(1)}px,0,0)`;
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform1f(U.lights, lights); gl.uniform1f(U.flash, 0);
    // layout is in CSS px; gl_FragCoord is in device px, so everything is scaled by dpr
    gl.uniform2f(U.res, cv.width, cv.height);
    gl.uniform4f(U.rect, rx * dpr, ry * dpr, VW * s * sz * dpr, VH * s * sz * dpr); gl.uniform1f(U.edge, edge * dpr); gl.uniform1f(U.vedge, edge * dpr); gl.uniform1f(U.band, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!done) raf = requestAnimationFrame(frame);
  }
  video.addEventListener('ended', exit); // a very wide screen: the strides ran out first

  raf = requestAnimationFrame(frame);
  await start;
  // wait until the clip can play through, so her first steps never stutter while it is still loading
  if (video.readyState < 4) await new Promise((r) => { video.addEventListener('canplaythrough', r, { once: true }); setTimeout(r, 2500); });
  if (video.requestVideoFrameCallback) {
    const onFrame = (n, meta) => { shownT = meta.mediaTime; shownAt = performance.now(); if (!done) video.requestVideoFrameCallback(onFrame); };
    video.requestVideoFrameCallback(onFrame);
  }
  video.addEventListener('playing', () => { playing = true; }); video.addEventListener('waiting', () => { playing = false; });
  started = true; if (sound && sound.pushStart) sound.pushStart();
  try {
    await video.play();
  } catch (e) { // autoplay blocked (e.g. iPhone Low Power Mode) → puppet fallback
    done = true; cancelAnimationFrame(raf); cv.remove(); video.remove(); spot.remove(); push.classList.remove('is-video');
    throw e;
  }
  if (new URLSearchParams(location.search).has('debug')) {
    window.__push = { video, seek(sec) { video.pause(); video.currentTime = sec; }, get length() { return video.duration; } };
  }
  // if nothing plays within 4 s (slow network), go straight on
  setTimeout(() => { if (!hasFrame && !done) finish(); }, 4000);
}
