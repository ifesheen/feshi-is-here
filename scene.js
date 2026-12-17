import * as THREE from './vendor/three.module.js';

// tunnel length: long enough that all project panels are behind the camera before Capabilities (progress .74),
// otherwise the last card sits under that list (Feshi, 2026-12-08). Add length when a work is added.
const L = 220;
const R = 6;             // tunnel radius
const CAM_START = 8;
const CAM_END = -L + 14;
export const GATE_P = [0.12, 0.74, 0.88]; // the Signal chapter was removed (Feshi, 2026-11-30)
const GATE_NAMES = ['Works', 'Capabilities', 'Exit portal'];

export function panelZ(i) { return -26.4 - i * 10.8; } // works start right after the crossing
export function progressForZ(z) { return (CAM_START - (z + 9)) / (CAM_START - CAM_END); }
const zForProgress = (p) => CAM_START + (CAM_END - CAM_START) * p;

// Serpentine tunnel path (identical formula in GLSL below)
function curve(z, out = new THREE.Vector2()) {
  return out.set(Math.sin(z * 0.045) * 2.2 + Math.sin(z * 0.017) * 1.5, Math.cos(z * 0.033) * 1.4 - 1.4);
}
const CURVE_GLSL = /* glsl */`
  vec2 curve(float z){ return vec2(sin(z*.045)*2.2 + sin(z*.017)*1.5, cos(z*.033)*1.4 - 1.4); }`;

// Zone palettes: arrival, works, capabilities, portal
const PALETTE = [
  ['#d9dbe3', '#ff4fa8'], // arrival: silver lines, pink light
  ['#ff4fa8', '#f2f2f5'], // works
  ['#ff2e88', '#d9dbe3'], // capabilities
  ['#ffffff', '#ffe3f0'], // exit: white light
].map(([a, b]) => [new THREE.Color(a), new THREE.Color(b)]);
const ZONE_P = [0, 0.12, 0.74, 0.88, 1.01];

export function createScene(canvas, projects, textures, opts = {}) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x050406, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050406, 0.03);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 260);
  camera.position.set(0, 0, CAM_START);
  let baseFov = 62;

  const colA = new THREE.Color('#d9dbe3'), colB = new THREE.Color('#ff4fa8');
  const shared = {
    uTime: { value: 0 }, uVel: { value: 0 }, uCamZ: { value: CAM_START }, uPulse: { value: 0 },
    uWarp: { value: 0 }, uTwist: { value: 0 },
    uShockZ: { value: -999 }, uShockT: { value: 99 },
    uPAng: { value: 0 }, uPAmt: { value: 0 },
    uColA: { value: colA }, uColB: { value: colB },
  };

  // ---- Tunnel wall ----
  const tunnelGeo = new THREE.CylinderGeometry(R, R, L + 60, 96, 220, true);
  tunnelGeo.rotateX(Math.PI / 2);
  tunnelGeo.translate(0, 0, -L / 2 + 10);
  const tunnelMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false,
    uniforms: shared,
    vertexShader: CURVE_GLSL + /* glsl */`
      uniform float uPAng, uPAmt, uCamZ, uShockZ, uShockT, uTime;
      varying vec3 vW; varying float vSpot; varying float vAng;
      void main(){
        vec3 p = position;
        float ang = atan(p.y, p.x);
        vAng = ang;
        // pointer "flashlight": wall bulges toward the cursor direction near the camera
        float da = abs(mod(ang - uPAng + 3.14159, 6.28318) - 3.14159);
        float zone = smoothstep(26., 4., abs(p.z - (uCamZ - 12.)));
        float spot = exp(-da * da * 6.) * uPAmt * zone;
        vSpot = spot;
        // shockwave ring travelling down the tunnel
        float sz = uShockZ - uShockT * 55.;
        float shock = smoothstep(4., 0., abs(p.z - sz)) * exp(-uShockT * 1.2);
        float breathe = sin(p.z * .35 - uTime * 2.) * .08;
        p.xy *= 1. - spot * .22 - shock * .18 + breathe * .1;
        p.xy += curve(p.z);
        vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uVel, uCamZ, uPulse, uWarp, uTwist, uShockZ, uShockT;
      uniform vec3 uColA, uColB;
      varying vec3 vW; varying float vSpot; varying float vAng;
      float h(float n){ return fract(sin(n*127.1)*43758.5453); }
      void main(){
        float z = vW.z;
        float ang = vAng / 6.28318 + .5 + z * uTwist * .002;
        float cols = 64.;
        float a = ang * cols;
        float id = floor(a);
        float gx = smoothstep(.06, 0., abs(fract(a) - .5) - .44);
        float gz = smoothstep(.06, 0., abs(fract(z * .25) - .5) - .46);
        // glitter: tiny star-dust that glints where the light falls (replaces the old tiles)
        vec2 gp = vec2(a * 2.6, z * 3.2);
        vec2 gi = floor(gp), gf = fract(gp) - .5;
        float gh = h(gi.x * 13.7 + gi.y * 71.3);
        vec2 go = vec2(h(gi.x + gi.y * 3.1 + 5.), h(gi.y + gi.x * 1.7 + 9.)) - .5;
        vec2 gd = gf - go * .55;
        float glint = pow(.5 + .5 * sin(uTime * (1.5 + gh * 5.) + gh * 40.), 5.);
        float spark = max(smoothstep(.05, 0., abs(gd.x)) * smoothstep(.32, 0., abs(gd.y)), smoothstep(.05, 0., abs(gd.y)) * smoothstep(.32, 0., abs(gd.x)));
        float glitter = step(.5, gh) * (spark + smoothstep(.1, 0., length(gd))) * (.25 + .75 * glint);
        float grid = max(gx, gz) * .07 + glitter * (vSpot * 2.4 + .05);
        float sp = 6. + h(id) * 14. + uVel * 60. + uWarp * 140.;
        float s = fract((z + uTime * sp) * (.012 + h(id+3.)*.02) + h(id+7.));
        float len = .04 + uVel * .4 + uWarp * .5;
        float streak = smoothstep(1. - len, 1., s) * step(.55 - uWarp * .35, h(id + 11.)) * smoothstep(.14 + uWarp * .2, .0, abs(fract(a) - .5));
        vec3 col = mix(uColA, uColB, smoothstep(.2, .8, sin(ang * 12.566 + z * .05 + uTime * .3) * .5 + .5));
        col = mix(col, vec3(1.), uWarp * .35);
        float d = abs(z - uCamZ);
        float near = exp(-d * (.045 - uWarp * .025));
        float ring = smoothstep(1.2, 0., abs(z - (uCamZ - 40. + fract(uTime * .15) * -80.))) * .5 + uPulse * smoothstep(3., 0., abs(z - uCamZ + 8.));
        float sz = uShockZ - uShockT * 55.;
        float shock = smoothstep(2.5, 0., abs(z - sz)) * exp(-uShockT * 1.1) * 1.7;
        float al = (grid + streak * 1.4 + ring * .4 + shock + vSpot * .25) * near;
        gl_FragColor = vec4(col * (grid * 1.2 + streak * 2.2 + ring + shock) + uColB * vSpot * .3 + vec3(1.) * glitter * vSpot * .9, al);
      }`,
  });
  scene.add(new THREE.Mesh(tunnelGeo, tunnelMat));

  // ---- Light rings ----
  const ringGeo = new THREE.TorusGeometry(R - 0.15, 0.025, 6, 120);
  const ringCount = 12; // calmer (was 24)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, ringCount);
  const ringZ = [];
  for (let i = 0; i < ringCount; i++) { ringZ.push(4 - i * (L / ringCount)); rings.setColorAt(i, new THREE.Color(i % 3 ? '#d9dbe3' : '#ff4fa8').multiplyScalar(.7)); }
  scene.add(rings);

  // (the long-exposure light ribbon was removed 2026-11-29 at Feshi's request)

  // ---- Ash of the Upside Down: soft grey-pink flecks that drift UPWARD (the wrong way) around the camera
  const ASH = small ? 260 : 520;
  const ashPos = new Float32Array(ASH * 3), ashSeed = new Float32Array(ASH);
  for (let i = 0; i < ASH; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (R - .4);
    ashPos[i * 3] = Math.cos(a) * r; ashPos[i * 3 + 1] = Math.sin(a) * r; ashPos[i * 3 + 2] = CAM_START - Math.random() * 40;
    ashSeed[i] = Math.random();
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3)); ashGeo.setAttribute('aSeed', new THREE.BufferAttribute(ashSeed, 1));
  const ash = new THREE.Points(ashGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: shared.uTime, uPx: { value: Math.min(devicePixelRatio || 1, 2) } },
    vertexShader: 'attribute float aSeed; uniform float uTime, uPx; varying float vS; varying float vF; void main(){ vS = aSeed; vec4 mv = modelViewMatrix * vec4(position, 1.); vF = smoothstep(-40., -3., mv.z) * smoothstep(-.5, -3., mv.z); gl_PointSize = uPx * (1.5 + aSeed * 3.) * (12. / -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uTime; varying float vS; varying float vF; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); float a = smoothstep(.5, .0, d) * vF * (.35 + .35 * sin(uTime * 2. + vS * 40.)); gl_FragColor = vec4(mix(vec3(.78, .74, .8), vec3(1., .45, .72), step(.7, vS)) * a, a); }',
  }));
  ash.frustumCulled = false; scene.add(ash);

  // ---- Speed streak particles ----
  const N = small ? 900 : 1600;
  const pos = new Float32Array(N * 2 * 3); const end = new Float32Array(N * 2); const seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, rr = 1.2 + Math.random() * (R - 1.6), z = 10 - Math.random() * (L + 30);
    for (let k = 0; k < 2; k++) { const j = i * 2 + k; pos.set([Math.cos(a) * rr, Math.sin(a) * rr, z], j * 3); end[j] = k; seed[j] = Math.random(); }
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: shared,
    vertexShader: CURVE_GLSL + /* glsl */`
      attribute float aEnd, aSeed; uniform float uVel, uTime, uCamZ, uWarp, uShockZ, uShockT; varying float vA; varying float vS;
      void main(){
        vec3 p = position;
        p.z += aEnd * (0.08 + uVel * 9. + uWarp * 14.);
        float sz = uShockZ - uShockT * 55.;
        float kick = smoothstep(6., 0., abs(p.z - sz)) * exp(-uShockT);
        p.xy *= 1. + sin(uTime * .4 + aSeed * 6.28) * .03 + kick * .5;
        p.xy += curve(p.z);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vA = (1. - aEnd * .9) * exp(-abs(p.z - uCamZ) * .05) * (1. + uWarp + kick * 2.); vS = aSeed;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColA, uColB; varying float vA; varying float vS;
      void main(){ gl_FragColor = vec4(mix(uColA, uColB, step(.6, vS)) * 1.4, vA); }`,
  });
  scene.add(new THREE.LineSegments(pGeo, pMat));

  // ---- Stars (small and large) that the cursor pushes around ----
  // Three flat star shapes: a 4-point sparkle, an 8-point burst and a classic 5-point star.
  function starShape(points, outer, inner, curve) {
    const sh = new THREE.Shape();
    for (let k = 0; k < points; k++) {
      const a0 = (k / points) * Math.PI * 2 + Math.PI / 2, a1 = a0 + Math.PI / points, a2 = a0 + (2 * Math.PI) / points;
      if (k === 0) sh.moveTo(Math.cos(a0) * outer, Math.sin(a0) * outer);
      if (curve) sh.quadraticCurveTo(Math.cos(a1) * inner, Math.sin(a1) * inner, Math.cos(a2) * outer, Math.sin(a2) * outer);
      else { sh.lineTo(Math.cos(a1) * inner, Math.sin(a1) * inner); sh.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer); }
    }
    return new THREE.ShapeGeometry(sh, 10);
  }
  const SH = small ? 70 : 140; // calmer: fewer stars (was 110 / 240)

  // One sparkle language for every star in the tunnel: the concave 4-point star of the logo, drawn as a soft
  // glowing shape in a shader (an astroid: |x|^½ + |y|^½ = 1), with a light core. Billboard quads, additive.
  const SPARK_FN = /* glsl */`
    float astroid(vec2 p){ return sqrt(abs(p.x)) + sqrt(abs(p.y)); }`;
  const sparkGeo = new THREE.PlaneGeometry(2, 2);
  const starGeos = [sparkGeo, sparkGeo, sparkGeo];
  const starShare = [.6, .25, .15];
  const shardMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vCol;
      void main(){ vUv = uv; vCol = vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: SPARK_FN + `
      varying vec2 vUv; varying vec3 vCol;
      void main(){ vec2 p = (vUv - .5) * 2.; float a = astroid(p);
        float body = smoothstep(1., .62, a), halo = smoothstep(1.35, .9, a) * .18, core = exp(-dot(p, p) * 22.);
        float al = body * .85 + halo + core;
        gl_FragColor = vec4(vCol * al + vec3(1.) * core * .7, al); }`,
  });
  const shardData = [];
  const sc = new THREE.Color();
  const counts = starShare.map((f, k) => (k < 2 ? Math.round(SH * f) : 0)); counts[2] = SH - counts[0] - counts[1];
  const starMeshes = starGeos.map((g, k) => { const m = new THREE.InstancedMesh(g, shardMat, counts[k]); scene.add(m); return m; });
  const used = [0, 0, 0];
  for (let i = 0; i < SH; i++) {
    const kind = i < counts[0] ? 0 : i < counts[0] + counts[1] ? 1 : 2;
    const a = Math.random() * Math.PI * 2, r = .8 + Math.random() * 4.2;
    const big = Math.random() < .05; // only a few larger stars, and still small
    shardData.push({ base: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 6 - Math.random() * (L + 6)), off: new THREE.Vector3(), v: new THREE.Vector3(),
      rot: new THREE.Euler(0, 0, Math.random() * 6), spin: (Math.random() - .5) * 1.6, ph: Math.random() * 6.28,
      s: big ? .07 + Math.random() * .04 : .018 + Math.random() * .03, mesh: starMeshes[kind], idx: used[kind]++ });
    starMeshes[kind].setColorAt(shardData[i].idx, sc.set(['#ffffff', '#d4d6de', '#ff4fa8', '#ff8cc6'][i % 4]).multiplyScalar(.95));
  }

  // (the text rings around the tunnel were removed 2026-11-30 at Feshi's request)

  // ---- Star gates between chapters (4-point sparkle outlines, like the logo) ----
  // A closed star path (concave sides) turned into a glowing neon tube, plus a filled star membrane.
  function sparklePoints(R, inner = .2, seg = 18) {
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const a0 = k * Math.PI / 2 + Math.PI / 2, a1 = a0 + Math.PI / 2;
      const p0 = new THREE.Vector2(Math.cos(a0) * R, Math.sin(a0) * R), p1 = new THREE.Vector2(Math.cos(a1) * R, Math.sin(a1) * R);
      for (let j = 0; j < seg; j++) { const t = j / seg, u = 1 - t; pts.push(new THREE.Vector2(u * u * p0.x + 2 * u * t * 0 * R * inner + t * t * p1.x, u * u * p0.y + t * t * p1.y)); }
    }
    return pts; // quadratic curve through the centre-pull control (0,0) gives the concave sparkle sides
  }
  class LoopCurve extends THREE.Curve {
    constructor(pts) { super(); this.pts = pts; }
    getPoint(t, out = new THREE.Vector3()) {
      const n = this.pts.length, f = t * n, i = Math.floor(f) % n, j = (i + 1) % n, k = f - Math.floor(f);
      return out.set(this.pts[i].x + (this.pts[j].x - this.pts[i].x) * k, this.pts[i].y + (this.pts[j].y - this.pts[i].y) * k, 0);
    }
  }
  const starTube = (R, thick, color, op) => new THREE.Mesh(new THREE.TubeGeometry(new LoopCurve(sparklePoints(R)), 288, thick, 5, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
  const gates = GATE_P.map((p, i) => {
    const g = new THREE.Group();
    const z = zForProgress(p) - 7;
    const c = curve(z); g.position.set(c.x, c.y, z);
    // a refined sparkle: thin pink→white concave outline, a soft glow, light running along the edge, two fine rays
    const memMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uFlash: { value: 0 }, uTime: shared.uTime, uNear: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: SPARK_FN + `
        uniform float uFlash, uTime, uNear; varying vec2 vUv;
        void main(){ vec2 p = (vUv - .5) * 2.4; float a = astroid(p), ang = atan(p.y, p.x);
          float line = smoothstep(.03, 0., abs(a - 1.));
          float glow = smoothstep(.28, 0., abs(a - 1.)) * .3;
          float run = .55 + .45 * sin(ang * 2. - uTime * 1.6);                       // light travelling round the edge
          float inner = smoothstep(1., .2, a) * .05;
          float rays = exp(-abs(p.y) * 70.) * exp(-abs(p.x) * 1.2) + exp(-abs(p.x) * 70.) * exp(-abs(p.y) * 1.2);
          float core = exp(-dot(p, p) * 40.);
          vec3 col = mix(vec3(1., .31, .66), vec3(1.), line * run * .7 + core);
          float al = ((line * run + glow + inner) + rays * .35 + core * .8) * uNear + uFlash * (inner * 4. + glow);
          gl_FragColor = vec4(col * al, al); }`,
    });
    const mem = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), memMat);
    g.add(mem);
    g.userData = { z, passed: CAM_START < z, flash: 0, mem: memMat, name: GATE_NAMES[i], index: i };
    scene.add(g); return g;
  });

  // ---- Project panels ----
  const panelGeo = new THREE.PlaneGeometry(3.8, 2.375, 40, 25);
  const panels = projects.map((p, i) => {
    const tex = new THREE.CanvasTexture(textures[i]);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: shared.uTime, uVel: shared.uVel, uWarp: shared.uWarp, uTex: { value: tex }, uHover: { value: 0 }, uMouse: { value: new THREE.Vector2(.5, .5) }, uReveal: { value: 0 }, uFocus: { value: 0 }, uShock: { value: 0 } },
      vertexShader: /* glsl */`
        uniform float uHover, uTime, uVel, uShock; uniform vec2 uMouse; varying vec2 vUv; varying float vBend;
        void main(){
          vUv = uv; vec3 p = position;
          float d = distance(uv, uMouse);
          float bulge = uHover * smoothstep(.6, 0., d) * .35;
          float wave = sin(uv.x * 6. + uTime * 2.) * .04 * (uVel * 6. + uHover * .5) + sin(d * 30. - uTime * 14.) * uShock * .12;
          p.z += bulge + wave;
          p.x += sin(uv.y * 3.1416) * uVel * -1.2;
          vBend = bulge;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uTex; uniform float uHover, uTime, uVel, uReveal, uWarp, uShock; uniform vec2 uMouse;
        varying vec2 vUv; varying float vBend;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){
          vec2 uv = vUv;
          float band = floor(uv.y * 24.);
          float glitch = max(1. - uReveal, uWarp * .6 + uShock * .5);
          float g = step(1. - glitch, h(vec2(band, floor(uTime * 12.))) * .9 + .05);
          uv.x += g * (h(vec2(band, 1.)) - .5) * .2;
          vec2 dir = (uv - uMouse) * (uHover * .02 + uVel * .25 + uWarp * .05);
          vec3 c;
          c.r = texture2D(uTex, uv + dir).r;
          c.g = texture2D(uTex, uv).g;
          c.b = texture2D(uTex, uv - dir).b;
          c *= .85 + .15 * sin(uv.y * 600. + uTime * 8.);
          c += vec3(1.,.31,.66) * vBend * .6;
          float sweep = smoothstep(.06, 0., abs(uv.x - fract(uTime * .6) * 1.4 + .2 - uv.y * .3)) * uHover;
          c += vec3(1.,.86,.93) * sweep * .5;
          vec2 e = min(uv, 1. - uv);
          float edge = smoothstep(.012, .0, min(e.x, e.y));
          c += vec3(1.,.31,.66) * edge * (.6 + uHover);
          float a = smoothstep(.0, .25, uReveal) * (1. - g * .6);
          gl_FragColor = vec4(c, a);
        }`,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    const side = i % 2 ? 1 : -1;
    mesh.position.z = panelZ(i);
    mesh.userData = { index: i, hover: 0, side, baseX: side * 2.3, baseRotY: -side * .38, narrow: false };
    scene.add(mesh);
    return mesh;
  });

  // ---- Exit portal ----
  const portal = new THREE.Group();
  const pc = curve(-L + 2); portal.position.set(pc.x, pc.y, -L + 2);
  const portalMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: shared,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: /* glsl */`
      // a lit sparkler: white-hot core, flickering spark rays that crackle at their tips
      uniform float uTime, uWarp; varying vec2 vUv;
      float hh(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      void main(){
        vec2 p = vUv - .5; float r = length(p) * 2.; float a = atan(p.y, p.x);
        float core = exp(-r * r * 70.) * 1.8 + exp(-r * r * 10.) * .45;
        float n = 56.; float u = (a / 6.28318 + .5) * n; float id = floor(u), fa = fract(u) - .5;
        float t = floor(uTime * (13. + uWarp * 20.) + hh(id) * 10.);
        float len = .22 + .72 * hh(id * 3.1 + t);
        float on = step(.4, hh(id * 7.7 + t));
        float ray = smoothstep(.16, 0., abs(fa)) * smoothstep(len, len * .15, r) * on;
        float tipR = len * (.75 + .15 * hh(id + t));
        float tip = smoothstep(.05, 0., abs(r - tipR)) * smoothstep(.45, 0., abs(fa)) * on * step(.45, hh(id * 1.3 + t * .7));
        vec3 c = vec3(1.) * core + mix(vec3(1., .36, .68), vec3(1.), .35 + .4 * (1. - r)) * ray * .55 + vec3(1., .82, .92) * tip * .6;
        float al = clamp(core + ray + tip, 0., 1.) * smoothstep(1., .8, r);
        gl_FragColor = vec4(c, al);
      }`,
  });
  portal.add(new THREE.Mesh(new THREE.PlaneGeometry(10, 10), portalMat));
  for (let k = 0; k < 4; k++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(3.2 + k * .55, .02 + k * .008, 8, 160), new THREE.MeshBasicMaterial({ color: k % 2 ? '#d4d6de' : '#ff4fa8', transparent: true, opacity: .55 - k * .1, blending: THREE.AdditiveBlending }));
    t.position.z = k * 1.2; portal.add(t);
  }
  // 3D sparks flying out of the sparkler towards you, arcing down under gravity
  const SPN = small ? 140 : 260;
  const spPos = new Float32Array(SPN * 6), spCol = new Float32Array(SPN * 6);
  const spD = Array.from({ length: SPN }, () => ({ age: 0, life: 1, v: new THREE.Vector3(), pink: false }));
  const respawn = (d, warm) => {
    const a = Math.random() * Math.PI * 2, sp = 2.5 + Math.random() * 5;
    d.v.set(Math.cos(a) * sp, Math.sin(a) * sp, 1.5 + Math.random() * 4); d.life = .5 + Math.random() * .9; d.age = warm ? Math.random() * d.life : 0; d.pink = Math.random() < .45;
  };
  spD.forEach((d) => respawn(d, true));
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3)); spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const sparks = new THREE.LineSegments(spGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sparks.frustumCulled = false; sparks.position.z = .2; portal.add(sparks);

  // A cluster of glowing spores at the very end, with pink veins reaching out and beads of light running along them.
  const sporeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,230,242,.85)'); gr.addColorStop(1, 'rgba(255,120,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const SPC = small ? 900 : 1800;
  const scPos = new Float32Array(SPC * 3), scCol = new Float32Array(SPC * 3);
  for (let i = 0; i < SPC; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u);
    const r = Math.random() < .3 ? .9 + Math.random() * 1.6 : Math.pow(Math.random(), 1.7) * 1.1; // dense core, loose halo
    scPos.set([q * Math.cos(a) * r, u * r, q * Math.sin(a) * r * .6], i * 3);
    const pink = Math.random() < .3; scCol.set(pink ? [1, .55, .8] : [1, 1, 1], i * 3);
  }
  const scGeo = new THREE.BufferGeometry(); scGeo.setAttribute('position', new THREE.BufferAttribute(scPos, 3)); scGeo.setAttribute('color', new THREE.BufferAttribute(scCol, 3));
  const sporeCluster = new THREE.Points(scGeo, new THREE.PointsMaterial({ size: .22, map: sporeTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  sporeCluster.position.z = .6; portal.add(sporeCluster);
  // veins
  const vSeg = [], vD = [];
  const walk = (x, y, ang, steps, len, d, depth) => {
    for (let k = 0; k < steps; k++) {
      ang += (Math.random() - .5) * .8; const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      vSeg.push(x, y, (Math.random() - .5) * .2, nx, ny, (Math.random() - .5) * .2); vD.push(d, d + len); d += len;
      if (depth < 2 && Math.random() < .25) walk(nx, ny, ang + (Math.random() < .5 ? 1 : -1) * (.5 + Math.random() * .7), 3 + (Math.random() * 6 | 0), len * .8, d, depth + 1);
      x = nx; y = ny;
    }
  };
  for (let i = 0; i < 22; i++) walk(0, 0, i / 22 * Math.PI * 2 + Math.random() * .3, 14 + (Math.random() * 8 | 0), .32, 0, 0);
  const vMax = Math.max(...vD);
  const veinGeo = new THREE.BufferGeometry();
  veinGeo.setAttribute('position', new THREE.Float32BufferAttribute(vSeg, 3));
  veinGeo.setAttribute('aD', new THREE.Float32BufferAttribute(vD.map((v) => v / vMax), 1));
  const veinMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uA: { value: 0 } },
    vertexShader: 'attribute float aD; varying float vD; void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uTime, uA; varying float vD; void main(){ float bead = pow(.5 + .5 * sin(vD * 60. - uTime * 6.), 14.); vec3 c = mix(vec3(1., .3, .64), vec3(1.), bead); gl_FragColor = vec4(c, uA * (.35 + bead * .9) * (1. - vD * .6)); }' });
  const veins = new THREE.LineSegments(veinGeo, veinMat); veins.position.z = .4; veins.frustumCulled = false; portal.add(veins);
  function updateSporeEnd(time, near) {
    veinMat.uniforms.uA.value = near;
    sporeCluster.material.opacity = near;
    sporeCluster.rotation.y = time * .25; sporeCluster.rotation.x = Math.sin(time * .3) * .2;
    const s = 1.45 + Math.sin(time * 1.6) * .05; sporeCluster.scale.setScalar(s); veins.scale.setScalar(1.3);
  }
  function updateSparks(dt, W) {
    for (let i = 0; i < SPN; i++) {
      const d = spD[i]; d.age += dt * (1 + W * 2);
      if (d.age > d.life) respawn(d, false);
      const t = d.age, x = d.v.x * t, y = d.v.y * t - 2.2 * t * t, z = d.v.z * t;
      const tail = .045 + W * .05, k = i * 6, f = 1 - t / d.life;
      spPos[k] = x; spPos[k + 1] = y; spPos[k + 2] = z;
      spPos[k + 3] = x - d.v.x * tail; spPos[k + 4] = y - (d.v.y - 4.4 * t) * tail; spPos[k + 5] = z - d.v.z * tail;
      const c = d.pink ? [1, .42, .72] : [1, .96, .98];
      spCol[k] = c[0] * f; spCol[k + 1] = c[1] * f; spCol[k + 2] = c[2] * f; spCol[k + 3] = spCol[k + 4] = spCol[k + 5] = 0;
    }
    spGeo.attributes.position.needsUpdate = true; spGeo.attributes.color.needsUpdate = true;
  }
  scene.add(portal);

  // ---- Mycelium: a living network that grows across the screen during chapter 01 (Signal) ----
  // Same motion as the main site's "End-to-end" chapter: veins grow out from a glowing core,
  // light pulses run along them, and they brighten near the pointer. It rides on the camera,
  // so it stays in view while the tunnel flies past behind it.
  const MYC_ON = false; // turned off 2026-11-28 (too busy in the middle); set true to bring it back
  const MYC_P = [.095, .245]; // progress range (chapter 01)
  const mycU = { uGrow: { value: 0 }, uAlpha: { value: 0 }, uTime: shared.uTime, uPtr: { value: new THREE.Vector3(99, 99, 0) } };
  const mycMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: mycU,
    vertexShader: 'attribute float aD; varying float vD; varying vec3 vP; void main(){ vD = aD; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      uniform float uGrow, uAlpha, uTime; uniform vec3 uPtr; varying float vD; varying vec3 vP;
      void main(){
        if (vD > uGrow) discard;
        float front = 1. - smoothstep(0., .07, uGrow - vD);
        float pulse = .5 + .5 * sin(vD * 40. - uTime * 3.);
        float near = exp(-pow(length(vP.xy - uPtr.xy), 2.) * 1.6);
        vec3 col = mix(vec3(1., .25, .6), vec3(1., .85, .95), front + near * .6);
        gl_FragColor = vec4(col, uAlpha * (.35 + .35 * pulse + front + near * .9));
      }`,
  });
  const myc = new THREE.Group(); myc.position.z = -9; myc.renderOrder = 5;
  camera.add(myc); scene.add(camera);
  const mycCoreTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,120,190,.55)'); gr.addColorStop(1, 'rgba(255,80,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const mycCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: mycCoreTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  mycCore.renderOrder = 6; myc.add(mycCore);
  let mycLines = null, mycHalf = [1, 1];
  function buildMycelium() {
    if (mycLines) { myc.remove(mycLines); mycLines.geometry.dispose(); }
    const halfH = 9 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * camera.aspect; mycHalf = [halfW, halfH];
    const segs = [], ds = []; let maxD = 0;
    const rx = Math.min(halfW * .78, 7.5), ry = halfH * .66, O = new THREE.Vector2(0, -.15);
    const walk = (from, dir, steps, len, d0, depth) => {
      let p = from.clone(), d = d0, a = Math.atan2(dir.y, dir.x);
      for (let k = 0; k < steps; k++) {
        a += (Math.random() - .5) * .7;
        const q = p.clone().add(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(len)), z1 = (Math.random() - .5) * .4;
        segs.push(p.x, p.y, z1, q.x, q.y, z1); ds.push(d, d + len); d += len; maxD = Math.max(maxD, d);
        if (depth < 3 && Math.random() < .22) walk(q, new THREE.Vector2(Math.cos(a + (Math.random() < .5 ? 1 : -1) * (.6 + Math.random() * .6)), Math.sin(a)), 3 + Math.floor(Math.random() * 6), len * .8, d, depth + 1);
        p = q;
      }
    };
    for (let i = 0; i < 7; i++) { // trunks out to seven ends, with side branches
      const a = -Math.PI / 2 + (i + .5) / 7 * Math.PI * 2 + .25, end = new THREE.Vector2(Math.cos(a) * rx, Math.sin(a) * ry + O.y);
      let prev = O.clone(), d = 0;
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, base = O.clone().lerp(end, t), perp = new THREE.Vector2(-(end.y - O.y), end.x - O.x).normalize();
        const q = k === 16 ? base : base.add(perp.multiplyScalar(Math.sin(t * Math.PI * (2 + i % 3)) * .45 + (Math.random() - .5) * .2));
        const len = q.distanceTo(prev);
        segs.push(prev.x, prev.y, 0, q.x, q.y, 0); ds.push(d, d + len); d += len;
        if (Math.random() < .35) walk(q, new THREE.Vector2(q.x - prev.x, q.y - prev.y).rotateAround(new THREE.Vector2(), (Math.random() < .5 ? 1 : -1) * .9), 4 + Math.floor(Math.random() * 6), .26, d, 1);
        prev = q;
      }
      maxD = Math.max(maxD, d);
    }
    for (let i = 0; i < 30; i++) walk(new THREE.Vector2((Math.random() - .5) * rx * .6, (Math.random() - .5) * ry * .6), new THREE.Vector2(Math.random() - .5, Math.random() - .5), 6 + Math.floor(Math.random() * 8), .28, Math.random() * .5, 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(ds.map((v) => v / maxD), 1));
    mycLines = new THREE.LineSegments(g, mycMat); mycLines.frustumCulled = false; mycLines.renderOrder = 5; myc.add(mycLines);
    mycCore.position.set(O.x, O.y, .1);
  }
  function updateMycelium(progress, time) {
    const [p0, p1] = MYC_P;
    const pres = THREE.MathUtils.smoothstep(progress, p0, p0 + .025) * (1 - THREE.MathUtils.smoothstep(progress, p1 - .03, p1));
    myc.visible = pres > .002;
    if (!myc.visible) return;
    mycU.uGrow.value = THREE.MathUtils.smoothstep(progress, p0, p1 - .04);
    mycU.uAlpha.value = pres;
    mycU.uPtr.value.set(pointerActive ? pointer.x * mycHalf[0] : 99, pointerActive ? pointer.y * mycHalf[1] : 99, 0);
    mycCore.material.opacity = pres * (.7 + .3 * Math.sin(time * 3));
    mycCore.scale.setScalar(2.2 + Math.sin(time * 3) * .2);
  }

  // ---- State ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(0, 0); let pointerActive = false;
  let hovered = null;
  const camPos = new THREE.Vector3(0, 0, CAM_START);
  const look = new THREE.Vector3(0, 0, CAM_START - 10);
  const dive = { active: false, panel: null, blend: 0 };
  let warpTarget = 0, shockStrength = 0;

  function layoutPanels() {
    const narrow = window.innerWidth / window.innerHeight < 0.9;
    panels.forEach((m) => { m.userData.baseX = m.userData.side * (narrow ? 0.15 : 2.3); m.scale.setScalar(narrow ? 1.3 : 1.22); m.userData.narrow = narrow; });
    baseFov = narrow ? 70 : 62;
  }
  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    layoutPanels();
    camera.fov = baseFov; camera.updateProjectionMatrix();
    buildMycelium();
  }
  resize();

  function setPointer(nx, ny, active = true) { pointer.set(nx, ny); pointerActive = active; }
  function pick() {
    if (!pointerActive || dive.active) return null;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(panels, false)[0];
    if (hit && hit.object.material.uniforms.uReveal.value > .6) { hit.object.material.uniforms.uMouse.value.copy(hit.uv); return hit.object; }
    return null;
  }
  function diveTo(index) { dive.active = true; dive.panel = panels[index]; }
  function release() { dive.active = false; }
  function setWarp(w) { warpTarget = w; }
  const outV = new THREE.Vector3();
  function shock(strength = 1) {
    shared.uShockZ.value = camera.position.z - 5; shared.uShockT.value = 0; shockStrength = strength;
    shardData.forEach((d) => {
      const dz = d.base.z - camera.position.z;
      if (dz < 2 && dz > -30) {
        outV.set(d.base.x, d.base.y, 0).normalize().multiplyScalar(6 * strength * Math.exp(dz * .05));
        d.v.add(outV); d.v.z -= 4 * strength;
      }
    });
    panels.forEach((m) => { m.material.uniforms.uShock.value = 1; });
  }

  const tmp = new THREE.Vector3(), cv = new THREE.Vector2(), cv2 = new THREE.Vector2(), ahead = new THREE.Vector2();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e3 = new THREE.Euler();
  const rayP = new THREE.Vector3(), toP = new THREE.Vector3(), nrm = new THREE.Vector3(), front = new THREE.Vector3();

  function update(progress, vel, dt, time) {
    shared.uTime.value = time;
    shared.uVel.value += (Math.min(Math.abs(vel), 1.2) * .5 - shared.uVel.value) * Math.min(1, dt * 6);
    shared.uWarp.value += (warpTarget - shared.uWarp.value) * Math.min(1, dt * (warpTarget > shared.uWarp.value ? 2.2 : 3.5));
    shared.uTwist.value += vel * dt * 40 + shared.uWarp.value * dt * 3;
    shared.uPulse.value *= Math.exp(-dt * 3);
    shared.uShockT.value += dt;
    const W = shared.uWarp.value;

    // zone palette
    let zi = 0; while (zi < ZONE_P.length - 2 && progress >= ZONE_P[zi + 1]) zi++;
    const nz = Math.min(zi + 1, PALETTE.length - 1);
    const zt = THREE.MathUtils.smoothstep(progress, ZONE_P[zi + 1] - .04, ZONE_P[zi + 1]);
    colA.copy(PALETTE[zi][0]).lerp(PALETTE[nz][0], zt);
    colB.copy(PALETTE[zi][1]).lerp(PALETTE[nz][1], zt);

    // pointer flashlight
    shared.uPAmt.value += ((pointerActive ? Math.min(1, pointer.length() * 1.2) : .35) - shared.uPAmt.value) * Math.min(1, dt * 4);
    shared.uPAng.value = pointerActive ? Math.atan2(pointer.y, pointer.x) : time * .4;

    const z = zForProgress(progress);
    curve(z, cv);
    const sway = pointerActive ? pointer : cv2.set(Math.sin(time * .3) * .3, Math.cos(time * .25) * .2);
    const shake = W * .06 + Math.max(0, 1 - shared.uShockT.value * 3) * .08 * shockStrength;
    const target = tmp.set(cv.x + sway.x * .7 + (Math.random() - .5) * shake, cv.y + sway.y * .45 + (Math.random() - .5) * shake, z);

    dive.blend += ((dive.active ? 1 : 0) - dive.blend) * Math.min(1, dt * (dive.active ? 3.2 : 2));
    if (dive.panel) {
      const p = dive.panel;
      nrm.set(0, 0, 1).applyEuler(p.rotation);
      front.copy(p.position).addScaledVector(nrm, 2.1 * p.scale.x);
      target.lerp(front, dive.blend);
      p.material.uniforms.uFocus.value = dive.blend;
      if (!dive.active && dive.blend < .01) { p.material.uniforms.uFocus.value = 0; dive.panel = null; }
    }
    camPos.lerp(target, Math.min(1, dt * 5));
    camera.position.copy(camPos);
    curve(camPos.z - 10, ahead);
    const lookTarget = p3.set(ahead.x + sway.x * .5, ahead.y + sway.y * .3, camPos.z - 10);
    if (dive.panel) lookTarget.lerp(dive.panel.position, dive.blend);
    look.lerp(lookTarget, Math.min(1, dt * 6));
    camera.lookAt(look);
    const bank = (curve(camPos.z - 6, cv2).x - cv.x) * -.06;
    camera.rotation.z += (bank - pointer.x * .05 - vel * .4 + Math.sin(time * 20) * W * .01) * (1 - dive.blend);
    const fov = baseFov + Math.min(Math.abs(vel), 1.2) * 14 + W * 34;
    if (Math.abs(camera.fov - fov) > .05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
    shared.uCamZ.value = camera.position.z;

    // rings
    const shockZ = shared.uShockZ.value - shared.uShockT.value * 55;
    for (let i = 0; i < ringCount; i++) {
      const rz = ringZ[i]; curve(rz, cv2);
      const k = Math.exp(-Math.abs(rz - shockZ) * .3) * Math.exp(-shared.uShockT.value);
      const s = 1 + Math.sin(time * 2 + i) * .015 - k * .25 + W * .04 * Math.sin(time * 30 + i);
      m4.compose(p3.set(cv2.x, cv2.y, rz), q.setFromEuler(e3.set(0, 0, time * .1 + i)), s3.set(s, s, 1 + W * 6));
      rings.setMatrixAt(i, m4);
    }
    rings.instanceMatrix.needsUpdate = true;
    ringMat.opacity = .22 + W * .5;

    // shards: drift, spring back, cursor repulsion
    raycaster.setFromCamera(pointer, camera);
    const ray = raycaster.ray;
    for (let i = 0; i < SH; i++) {
      const d = shardData[i];
      const dz = d.base.z + d.off.z - camera.position.z;
      curve(d.base.z, cv2);
      p3.set(d.base.x + d.off.x + cv2.x, d.base.y + d.off.y + cv2.y, d.base.z + d.off.z);
      if (pointerActive && dz < 0 && dz > -20) {
        ray.closestPointToPoint(p3, rayP);
        toP.subVectors(p3, rayP); const dist = toP.length();
        if (dist < 1.6 && dist > 1e-4) d.v.addScaledVector(toP.normalize(), (1.6 - dist) * 30 * dt);
      }
      d.v.addScaledVector(d.off, -6 * dt); d.v.multiplyScalar(Math.exp(-dt * 2.5));
      d.off.addScaledVector(d.v, dt);
      // stars face the camera, turn slowly, wobble a little and twinkle
      d.rot.z += dt * d.spin * (1 + d.v.length());
      d.rot.x = 0; d.rot.y = 0; // billboards: they face the camera and only spin
      const tw = 1 + Math.sin(time * 3 + d.ph * 3) * .18;
      const s = d.s * tw * (1 + Math.min(2, d.v.length() * .3));
      m4.compose(p3, q.setFromEuler(d.rot), s3.set(s * (1 - W * .4), s * (1 + W * 3), s));
      d.mesh.setMatrixAt(d.idx, m4);
    }
    starMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });


    // gates: pass-through detection + flash
    gates.forEach((g) => {
      const u = g.userData;
      const passedNow = camera.position.z < u.z;
      if (passedNow !== u.passed) { u.passed = passedNow; if (passedNow && !dive.active) { u.flash = 1; shared.uPulse.value = 1; if (opts.onGate) opts.onGate(u.index, u.name); } }
      u.flash *= Math.exp(-dt * 2.5);
      u.mem.uniforms.uFlash.value = u.flash;
      g.children[0].rotation.z = time * .08 + u.flash * .8;
      // seen from afar, gone before the camera reaches it — it never fills the screen or sits on the text
      const dz = camera.position.z - u.z;
      const near = (1 - THREE.MathUtils.smoothstep(dz, 14, 24)) * THREE.MathUtils.smoothstep(dz, 5.5, 9.5);
      u.mem.uniforms.uNear.value = near;
      g.visible = near > .01 || u.flash > .02;
      const s = 1 + u.flash * .25; g.scale.set(s, s, 1);
    });

    // panels
    const picked = pick();
    if (picked !== hovered) hovered = picked;
    panels.forEach((m) => {
      const u = m.material.uniforms;
      curve(m.position.z, cv2);
      const dz = m.position.z - camera.position.z;
      u.uReveal.value += ((dz < 2 && dz > -38 ? 1 : 0) - u.uReveal.value) * Math.min(1, dt * 2.2);
      u.uShock.value *= Math.exp(-dt * 2);
      m.userData.hover += ((m === hovered ? 1 : 0) - m.userData.hover) * Math.min(1, dt * 7);
      u.uHover.value = m.userData.hover;
      const free = 1 - dive.blend * (m === dive.panel ? 1 : 0);
      const tiltX = pointerActive ? -pointer.y * .12 * free : 0;
      const rotY = m.userData.baseRotY * (m.userData.narrow ? .4 : 1) * (1 - m.userData.hover * .35) * free + (pointerActive ? pointer.x * .1 * free : 0);
      m.rotation.set(tiltX * (1 + m.userData.hover), rotY, 0);
      m.position.x = cv2.x + m.userData.baseX;
      m.position.y = cv2.y + ((m.userData.index % 3) - 1) * .45 * (m.userData.narrow ? .3 : 1) + Math.sin(time * .8 + m.userData.index) * .06;
    });
    portal.rotation.z = -time * (.2 + W);
    portal.children.forEach((c, k) => { if (k && c !== sparks && c !== sporeCluster && c !== veins) c.rotation.z = time * (k % 2 ? .3 : -.4) * (1 + W * 3); });
    if (camera.position.z - portal.position.z < 70) updateSparks(dt, W);
    updateSporeEnd(time, THREE.MathUtils.smoothstep(progress, .7, .9));
    if (MYC_ON) updateMycelium(progress, time); else myc.visible = false;

    // ash drifts up (and a little sideways), recycled around the camera so it is always there
    { const P = ashGeo.attributes.position.array, cz = camera.position.z, cc = curve(cz);
      for (let i = 0; i < ASH; i++) {
        const k = i * 3, sd = ashSeed[i];
        P[k + 1] += dt * (.18 + sd * .35); P[k] += Math.sin(time * .6 + sd * 30.) * dt * .05;
        if (P[k + 1] > cc.y + R - .4) P[k + 1] = cc.y - R + .4;
        if (P[k + 2] > cz + 2 || P[k + 2] < cz - 42) { P[k + 2] = cz - 2 - Math.random() * 40; P[k] = cc.x + (Math.random() - .5) * (R * 1.6); }
      }
      ashGeo.attributes.position.needsUpdate = true; }
    renderer.render(scene, camera);
    return hovered;
  }

  const sp = new THREE.Vector3(), camDir = new THREE.Vector3();
  function project(mesh) {
    sp.set(mesh.userData.side * -1.9 * mesh.scale.x, -1.38 * mesh.scale.x, 0).applyMatrix4(mesh.matrixWorld);
    camera.getWorldDirection(camDir);
    const visible = sp.clone().sub(camera.position).dot(camDir) > 0;
    sp.project(camera);
    return { x: (sp.x * .5 + .5) * window.innerWidth, y: (-sp.y * .5 + .5) * window.innerHeight, visible, reveal: mesh.material.uniforms.uReveal.value, dz: mesh.position.z - camera.position.z };
  }
  function pulse() { shared.uPulse.value = 1; }

  return { update, resize, setPointer, diveTo, release, setWarp, shock, panels, project, pulse, renderer, get warp() { return shared.uWarp.value; } };
}
