// Pathscape (file name kept) — the intro scene before the tunnel. Earlier it was a moonlit night; Feshi asked
// for something more futuristic and eerie (2026-11-30): see the FRAG comment.
// (old moonscape intro:) An original, fully procedural night: black-and-white
// rolling hills (grassy foreground lit by the moon, a pale snowy slope behind), a city silhouette lost in fog on the
// horizon, drifting fog bands, a few stars, and one huge silver moon with a faint pink halo as the only light.
// Mood inspired by a moonlit black-and-white game world Feshi loves; nothing is copied from it.
// Scrolling into the tunnel = entering the UPSIDE DOWN: the whole world flips 180° around the horizon (a pink rift
// flares when it is edge-on), and on the other side the same land hangs from the top in a crimson-violet dusk, the
// moon is an eclipse with a pink corona and ash drifts the wrong way (upward). Then the camera dives into the
// eclipse and the tunnel takes over. (uFlip switches the palette at the edge-on moment, unseen.) One fullscreen shader on its own canvas, rendered at reduced resolution.

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
// "The path" — the intro scene (inspired by Feshi's long-exposure city photo; all procedural, nothing copied):
// a foggy dusk, a city whose lights smear vertically like a glitch, a silver moon over a dark sea with its road of
// glitter, and a road of light streaks flowing into the dot of the i. (Birds and tree removed — Feshi, 2026-11-30.) uFlip = the upside-down palette. uDiveC: dive target (canvas uv, y up).
uniform vec2 uRes; uniform float uTime, uDive, uFlip; uniform vec2 uDiveC; uniform vec2 uMouse; uniform vec3 uMoon;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float h1(float x){ return fract(sin(x * 91.7) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= .5; } return s; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * t); }
void main(){
  vec2 frag = gl_FragCoord.xy, uv = frag / uRes;
  float zoom = 1. + uDive * uDive * 5.5;
  vec2 q = uDiveC + (uv - uDiveC) / zoom;
  float ar = uRes.x / uRes.y, T = uTime;
  vec3 pink = mix(vec3(1., .31, .66), vec3(1., .16, .3), uFlip), silver = mix(vec3(.84, .85, .9), vec3(.95, .6, .66), uFlip);
  // glitch: now and then a band of the picture slides sideways (pixel-sort feel)
  float band = floor(q.y * 46.), gl = step(.985, h(vec2(band, floor(T * 3.)))) * (h(vec2(band, 7.)) - .5) * .06;
  q.x += gl;
  vec2 P = vec2(q.x * ar, q.y);
  vec2 par = uMouse * vec2(.01, .006);
  float yh = .42;                                   // horizon
  // ---- sky: grey dusk fog
  vec3 col = mix(vec3(.2, .19, .22), vec3(.045, .042, .055), smoothstep(yh, 1., q.y));
  col = mix(col, mix(col, vec3(.16, .05, .09), .8), uFlip);
  col += vec3(.06, .055, .07) * fbm(vec2(P.x * 1.3 + T * .02, q.y * 3.)) * smoothstep(1., yh, q.y);
  // pink light smeared along the left horizon (long exposure)
  float fl = exp(-abs(q.y - yh - .09) * 70.) * smoothstep(.55, 0., q.x);
  float lines = step(.55, n(vec2(2., q.y * 260.))) * exp(-abs(q.y - yh - .09) * 22.) * smoothstep(.6, .0, q.x) * .5;
  col += (fl * 1.2 + lines) * mix(pink, vec3(1.), .45);
  // ---- far city with vertically smeared lights
  float cx = (P.x + par.x * .4) * 34.;
  float bh = .02 + h(vec2(floor(cx), 1.)) * .1 + step(.86, h(vec2(floor(cx), 4.))) * .09;
  float city = step(q.y, yh + bh) * step(yh - .02, q.y);
  col = mix(col, vec3(.06, .055, .07), city * .92);
  float colId = floor(P.x * 230.), lit = step(.82, h1(colId)) ;
  float smearUp = smoothstep(yh + bh + .12, yh + bh * .3, q.y) * step(yh - .01, q.y);
  float smearDn = smoothstep(yh - .28, yh, q.y) * step(q.y, yh);           // reflections on the ground
  float flick = .6 + .4 * sin(T * (1. + h1(colId + 3.) * 4.) + colId);
  vec3 lightC = mix(silver, pink, step(.6, h1(colId + 9.)));
  col += lightC * lit * (smearUp * .45 + smearDn * .3) * flick * (.3 + .7 * smoothstep(.1, .34, abs(q.x - .5))); // quieter behind the title
  col += vec3(1.) * step(.995, h(floor(vec2(P.x * 300., q.y * 300.)))) * city * .8;   // windows
  // ---- the moon (Feshi: signs of the sea and the moon, no tree, no birds)
  vec2 mc = vec2(ar * .2 + par.x * .5, .77 + par.y * .5);
  float mr = .062, md = length(P - mc);
  float disc = smoothstep(mr, mr - .003, md);
  float crater = fbm((P - mc) * 38. + 3.) * .5 + fbm((P - mc) * 11.) * .5;
  vec3 moonC = mix(vec3(.93, .92, .96), vec3(1., .5, .55), uFlip) * (.78 + .3 * crater) * (1. - .25 * smoothstep(mr * .2, mr, length(P - mc - vec2(.02, -.015))));
  float hideCity = 1. - city * step(q.y, yh + bh);
  col = mix(col, moonC, disc * hideCity);
  col += mix(silver, pink, .35 + .4 * uFlip) * (exp(-max(0., md - mr) * 14.) * .22 + exp(-max(0., md - mr) * 60.) * .25) * (1. - disc);
  // ---- the sea: everything below the horizon is dark water, rippling, with the moon's broken road of light on it
  if (q.y < yh) {
    float dy = yh - q.y, persp = 1. / (dy + .02);
    vec3 sea = mix(vec3(.07, .07, .09), vec3(.018, .018, .026), smoothstep(0., .35, dy));
    sea = mix(sea, vec3(.08, .02, .04), uFlip * .8);
    float rip = n(vec2(P.x * 18. * persp * .08 + T * .08, persp * 4. - T * .6));
    float rip2 = n(vec2(P.x * 60. * persp * .05 - T * .05, persp * 9. + T * .35));
    float wave = smoothstep(.62, .9, rip * .6 + rip2 * .5);
    col = mix(col, sea, .66);
    col += silver * wave * .07 * (1. - smoothstep(0., .4, dy));
    // moon glitter: a vertical road of sparkles under the moon, broken by the waves
    float road = exp(-pow((P.x - mc.x) / (.025 + dy * .22), 2.));
    float glit = smoothstep(.55, .95, n(vec2(P.x * 140. + T * .4, persp * 22. - T * 1.4)));
    col += mix(silver, pink, .25 + .5 * uFlip) * road * glit * (.9 - dy) * .75;
    col += silver * exp(-dy * 260.) * .22;                                   // a thin bright line where sea meets sky
  }
  // ---- the path of light: it curves up from the foreground and flows INTO the dot of the i (uDiveC)
  vec2 dot = uDiveC;                                 // the moon-dot, in this canvas's uv
  float bottom = -.04;
  if (q.y < dot.y && q.y > bottom) {
    float t = (dot.y - q.y) / (dot.y - bottom);      // 0 at the dot → 1 at the bottom of the screen
    float pc = dot.x + .36 * t + .15 * sin(t * 4.2 - 1.1) * t + par.x * t;
    float w = .002 + .3 * pow(t, 1.45);
    float a = (q.x - pc) / w;                        // across the path: -1..1
    float depth = 1. / max(t, .02);
    float flow = fbm(vec2(a * 9., depth * 1.6 - T * 2.6));
    float streak = pow(flow, 2.) * 2.2 + .25;
    float core = smoothstep(1., .2, abs(a));
    vec3 pathC = mix(pink, vec3(1.), smoothstep(-.6, .2, a));
    pathC = mix(pathC, silver * vec3(.9, .85, 1.), smoothstep(.3, 1., a));
    float nearDot = smoothstep(.0, .06, t);          // fade into the dot's own glow
    col += pathC * core * streak * (.5 + .9 * t) * (.35 + .65 * nearDot);
    col += pink * exp(-max(0., abs(a) - 1.) * 4.) * .18 * (.3 + t);
    col += vec3(1.) * step(.992, h(floor(vec2(a * 40., depth * 30. - T * 40.)))) * core * .9;
    if (q.y < yh) { col = mix(col, col * .6 + vec3(.015), (1. - core) * .35); col += silver * .05 * fbm(vec2(q.x * 80., t * 4.)) * (1. - core); }
  }
  col += mix(pink, vec3(1.), .5) * exp(-length((q - dot) * vec2(ar, 1.)) * 40.) * .35;   // the dot drinks the light
  // ---- upside down: red lightning in the fog
  float bolt = pow(max(0., sin(T * 1.7) * sin(T * 4.3 + 1.)), 18.);
  col += vec3(1., .2, .35) * bolt * uFlip * (.35 + .65 * smoothstep(yh, 1., q.y));
  // ---- grain, scanlines, vignette, and the dive bloom
  col += (h(frag + fract(T) * 91.) - .5) * .05;
  col *= .93 + .07 * sin(frag.y * 1.6);
  col *= 1. - .6 * smoothstep(.5, 1.25, length((uv - .5) * vec2(ar, 1.)));
  col = mix(col, vec3(1., .42, .72), smoothstep(.5, .88, uDive) * (1. - smoothstep(.88, 1., uDive)) * .85);
  gl_FragColor = vec4(col, 1.);
}`;

export function createMoonscape(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uRes', 'uTime', 'uDive', 'uMouse', 'uMoon', 'uFlip', 'uDiveC'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
  let w = 0, h = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = -(e.clientY / innerHeight * 2 - 1); }, { passive: true });
  function resize() {
    const k = Math.min(devicePixelRatio || 1, 1.5) * .6; // reduced resolution: soft, matte and cheap
    w = Math.max(2, Math.round(innerWidth * k)); h = Math.max(2, Math.round(innerHeight * k));
    canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
  }
  resize(); addEventListener('resize', resize);
  return {
    canvas,
    // dive: 0 in the intro → 1 once inside the tunnel
    // st = { angle: flip angle in degrees (0 → 180, may overshoot a little), tilt: anticipation dip (0..1),
    //        dive: into the eclipse (0..1) } — driven by app.js (a timed sequence, or the scroll when scrubbing back)
    update(st, time, dt) {
      const angle = st.angle, dive = st.dive;
      document.documentElement.style.setProperty('--flip', angle.toFixed(2) + 'deg');
      document.documentElement.style.setProperty('--rift', Math.max(0, 1 - Math.abs(angle - 90) / 32).toFixed(3));
      document.documentElement.classList.toggle('is-upside', angle > 90);
      if (dive >= 1) { canvas.style.visibility = 'hidden'; return; }
      canvas.style.visibility = 'visible';
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 3); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 3);
      const portrait = innerWidth < innerHeight;
      gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uTime, time); gl.uniform1f(U.uDive, dive);
      gl.uniform1f(U.uFlip, angle > 90 ? 1 : 0);
      // dive target: the dot's screen point, mapped into this canvas (which is turned over once angle > 90°)
      if (st.dc) { const yTop = st.dc.y / innerHeight; gl.uniform2f(U.uDiveC, st.dc.x / innerWidth, angle > 90 ? yTop : 1 - yTop); }
      else gl.uniform2f(U.uDiveC, portrait ? .64 : .72, 1 - (portrait ? .22 : .27));
      gl.uniform2f(U.uMouse, mouse.x, mouse.y);
      gl.uniform3f(U.uMoon, portrait ? .64 : .72, portrait ? .22 : .27, portrait ? .12 : .17);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // the flip itself: the canvas turns over around the horizon like a page (a small dip first = anticipation)
      const a = angle - (st.tilt || 0) * 7, mid = Math.sin(Math.min(1, Math.max(0, angle / 180)) * Math.PI);
      canvas.style.transform = Math.abs(a) > .05 ? `perspective(1100px) rotateX(${a.toFixed(2)}deg) scale(${(1 + mid * .12).toFixed(3)})` : '';
      canvas.style.opacity = (1 - Math.max(0, (dive - .82) / .18)).toFixed(3);
      canvas.style.filter = dive > .02 ? `blur(${(dive * 6).toFixed(1)}px)` : (mid > .05 ? `blur(${(mid * 2).toFixed(1)}px)` : '');
    },
  };
}
