// Original synthesized soundscape (Web Audio, no audio files).

export class Sound {
  constructor() { this.ctx = null; this.on = false; this.vel = 0; }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);

    // reverb
    this.verb = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.verb.buffer = ir;
    const verbGain = ctx.createGain(); verbGain.gain.value = .5;
    this.verb.connect(verbGain).connect(this.master);
    this.fx = ctx.createGain(); this.fx.gain.value = .8;
    this.fx.connect(this.master); this.fx.connect(this.verb);

    // ambient pad (A minor add9-ish)
    // (Feshi, 2026-12-01: the old droning pad — "sound 5" — is removed from the site; the music lives in music())
    // (the always-on 55 Hz sub was removed: Feshi found the constant tone tiring)

    // wind / velocity noise
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    this.wind = ctx.createBiquadFilter(); this.wind.type = 'bandpass'; this.wind.frequency.value = 400; this.wind.Q.value = .8;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    noise.connect(this.wind).connect(this.windGain).connect(this.master); noise.start();
  }

  async enable() {
    this.init(); if (!this.ctx) return;
    await this.ctx.resume();
    this.on = true;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(.6, this.ctx.currentTime, .8);
  }
  disable(tc = .25) {
    if (!this.ctx) return; this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, tc);
  }
  toggle() { const on = this.on ? (this.disable(), false) : (this.enable(), true); this.userOff = !on; try { localStorage.setItem('fih.sound.v2', on ? '1' : '0'); } catch (e) { /* ignore */ } return on; }

  // The crossing into the upside down: an original dark-synth cue (drone, minor arpeggio opening up, noise riser to
  // the edge-on moment, an impact when the world lands, a reverse whoosh into the dive). Plays once, after the
  // visitor's own click/scroll; skipped if they turned the sound off. Times match app.js crossAt() (seconds).
  upsideTheme() {
    if (this.userOff) return;
    try { this.init(); } catch (e) { return; }
    const ctx = this.ctx; if (!ctx) return;
    ctx.resume().catch(() => {});
    const t0 = ctx.currentTime + .05, out = ctx.createGain(), comp = ctx.createDynamicsCompressor();
    out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(.22, t0 + .6); out.gain.setValueAtTime(.22, t0 + 6.2); out.gain.setTargetAtTime(0, t0 + 6.2, 1.7); // a long, natural tail into the tunnel (Feshi)
    out.connect(comp).connect(ctx.destination);
    const delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    delay.delayTime.value = .32; fb.gain.value = .38; wet.gain.value = .35; delay.connect(fb).connect(delay); delay.connect(wet).connect(out);
    const stop = t0 + 15;
    // drone (A1 + a fifth), detuned saws under a slow filter swell
    const dF = ctx.createBiquadFilter(); dF.type = 'lowpass'; dF.Q.value = 6; dF.frequency.setValueAtTime(140, t0); dF.frequency.exponentialRampToValueAtTime(900, t0 + 3.1); dF.frequency.exponentialRampToValueAtTime(260, t0 + 4.8); dF.frequency.exponentialRampToValueAtTime(1800, t0 + 6.3); dF.frequency.exponentialRampToValueAtTime(300, t0 + 12);
    const dG = ctx.createGain(); dG.gain.value = .28; dF.connect(dG).connect(out);
    [[55, -8], [55, 8], [82.4, 0], [27.5, 0]].forEach(([f, det]) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(dF); o.start(t0); o.stop(stop); });
    // arpeggio (A minor, original pattern), 16ths, filter opening as the world turns
    const notes = [220, 261.63, 329.63, 440, 392, 329.63, 261.63, 329.63, 220, 261.63, 349.23, 440, 392, 349.23, 261.63, 196];
    const aF = ctx.createBiquadFilter(); aF.type = 'lowpass'; aF.Q.value = 9; aF.frequency.setValueAtTime(500, t0); aF.frequency.exponentialRampToValueAtTime(3400, t0 + 3.1); aF.frequency.exponentialRampToValueAtTime(1200, t0 + 4.9); aF.frequency.exponentialRampToValueAtTime(5200, t0 + 6.2);
    aF.connect(out); aF.connect(delay);
    const step = .125;
    for (let k = 0, t = t0 + .5; t < t0 + 6.2; k++, t += step) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = notes[k % notes.length] * (t > t0 + 3.15 ? .5 : 1);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + step * .95);
      o.connect(g).connect(aF); o.start(t); o.stop(t + step);
    }
    // noise: riser into the edge-on moment, impact at the landing, reverse whoosh into the dive
    const noise = () => { const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; return n; };
    const r = noise(), rF = ctx.createBiquadFilter(), rG = ctx.createGain(); rF.type = 'bandpass'; rF.Q.value = 3;
    rF.frequency.setValueAtTime(300, t0 + .7); rF.frequency.exponentialRampToValueAtTime(5000, t0 + 1.95); rF.frequency.exponentialRampToValueAtTime(400, t0 + 3.1);
    rG.gain.setValueAtTime(0, t0 + .7); rG.gain.linearRampToValueAtTime(.14, t0 + 1.95); rG.gain.linearRampToValueAtTime(0, t0 + 3.1);
    r.connect(rF).connect(rG).connect(out); r.start(t0 + .7); r.stop(t0 + 3.2);
    const ti = t0 + 3.15, boom = ctx.createOscillator(), bG = ctx.createGain();
    boom.frequency.setValueAtTime(130, ti); boom.frequency.exponentialRampToValueAtTime(32, ti + .9);
    bG.gain.setValueAtTime(.9, ti); bG.gain.exponentialRampToValueAtTime(.001, ti + 1.4); boom.connect(bG).connect(out); boom.start(ti); boom.stop(ti + 1.5);
    const crack = noise(), cG = ctx.createGain(), cF = ctx.createBiquadFilter(); cF.type = 'highpass'; cF.frequency.value = 900;
    cG.gain.setValueAtTime(.2, ti); cG.gain.exponentialRampToValueAtTime(.001, ti + .5); crack.connect(cF).connect(cG).connect(out); crack.start(ti); crack.stop(ti + .6);
    const w = noise(), wF = ctx.createBiquadFilter(), wG = ctx.createGain(); wF.type = 'highpass';
    wF.frequency.setValueAtTime(200, t0 + 4.9); wF.frequency.exponentialRampToValueAtTime(7000, t0 + 6.3);
    wG.gain.setValueAtTime(0, t0 + 4.9); wG.gain.linearRampToValueAtTime(.14, t0 + 6.2); wG.gain.linearRampToValueAtTime(0, t0 + 6.5);
    w.connect(wF).connect(wG).connect(out); w.start(t0 + 4.9); w.stop(t0 + 6.6);
  }

  // ===================================================================================== the opening push
  // Feshi (2026-11-30): the scrape/thud version sounded bad. Now it is music, not effects: a soft warm chord that
  // swells and opens as she pushes the wall across (follows her progress), a gentle airy breath when the wall gives
  // way, and a little chime as the name appears. No noise, no hits.
  pushStart() {
    if (this.userOff || !this.ctx || this.pushN) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + 1.6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = .7;
    f.connect(g); g.connect(this.fx);
    const oscs = [110, 164.81, 220, 277.18].map((fr, i) => { const o = ctx.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = fr; o.detune.value = (i % 2 ? 5 : -5); o.connect(f); o.start(t); return o; });
    this.pushN = { g, f, oscs };
  }
  pushMove(p) { // p: 0 → 1, how far she has pushed the wall across
    const n = this.pushN; if (!n || !this.on) return;
    const t = this.ctx.currentTime, k = Math.max(0, Math.min(1, p));
    n.f.frequency.setTargetAtTime(380 + k * k * 1900, t, .4);
    n.g.gain.setTargetAtTime(.05 + k * .05, t, .5);
  }
  pushBreak() {
    if (!this.pushN || !this.on) return;
    const ctx = this.ctx, t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1600, t + 2.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 2.8);
    s.connect(f).connect(g).connect(this.fx); s.start(t); s.stop(t + 3);
  }
  pushEnd() {
    const n = this.pushN; if (!n) return; this.pushN = null;
    const t = this.ctx.currentTime;
    n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 1.4); n.oscs.forEach((o) => o.stop(t + 7));
    if (this.on) [659.25, 880, 1318.5].forEach((fr, k) => setTimeout(() => this.ping(fr, 0, 2.2, .022, 'triangle', 2400), 250 + k * 160)); // the name shines
  }

  setVelocity() { /* Feshi: no wind noise or whistling filter while moving */ }

  blip(freq = 1400, dur = .07, vol = .06, type = 'sine') {
    if (!this.on) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur + .02);
  }
  hover() { this.blip(1800, .05, .035); }
  tick() { this.blip(900, .04, .03, 'square'); }

  whoosh(up = true) {
    if (!this.on) return;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(up ? 200 : 3000, t); f.frequency.exponentialRampToValueAtTime(up ? 4000 : 180, t + .8);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + .95);
    s.connect(f).connect(g).connect(this.fx); s.start(t); s.stop(t + 1);
    const o = this.ctx.createOscillator(), og = this.ctx.createGain();
    o.frequency.setValueAtTime(up ? 80 : 220, t); o.frequency.exponentialRampToValueAtTime(up ? 320 : 60, t + .7);
    og.gain.setValueAtTime(.12, t); og.gain.exponentialRampToValueAtTime(.0001, t + .8);
    o.connect(og).connect(this.fx); o.start(t); o.stop(t + .85);
  }
  chime() { [880, 1318.5, 1760].forEach((f, i) => setTimeout(() => this.blip(f, .6, .04, 'triangle'), i * 90)); }
  // Hyperspace riser that holds while warping
  warpStart() {
    if (!this.on || this.warpNodes) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 9;
    f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(3800, t + 1.6);
    const oscs = [55, 55.4, 110.3].map((fr) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 2.4, t + 1.8); o.connect(f); o.start(t); return o; });
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 1800; const ng = ctx.createGain(); ng.gain.value = .25;
    n.connect(nf).connect(ng); n.start(t); // (the hiss is no longer heard)
    f.connect(g).connect(this.fx);
    this.warpNodes = { g, oscs: [...oscs, n] };
  }
  warpEnd() {
    if (!this.warpNodes) return;
    const t = this.ctx.currentTime, { g, oscs } = this.warpNodes; this.warpNodes = null;
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.0001, t, .12);
    oscs.forEach((o) => o.stop(t + .8));
    this.thump(1.4);
  }
  // Low impact for the shockwave pulse
  thump(k = 1) {
    if (!this.on) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(38, t + .45);
    g.gain.setValueAtTime(.32 * k, t); g.gain.exponentialRampToValueAtTime(.0001, t + .6);
    o.connect(g).connect(this.fx); o.start(t); o.stop(t + .65);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), ng = this.ctx.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(300, t + .5);
    ng.gain.setValueAtTime(.12 * k, t); ng.gain.exponentialRampToValueAtTime(.0001, t + .5);
    s.connect(f).connect(ng).connect(this.fx); s.start(t); s.stop(t + .55);
  }
  // Passing through a chapter gate
  gate() {
    if (!this.on) return;
    this.whoosh(true);
    [659.25, 987.77, 1318.5, 1975.5].forEach((f, i) => setTimeout(() => this.blip(f, .35, .035, 'triangle'), 120 + i * 55));
  }

  // ===================================================================================== spaces
  // Every space has its own bed; moving between them crossfades. path = the intro road, works / caps / exit = tunnel
  // chapters, about = Feshi's studio. Event cues below give each motion its own sound.
  bed(name) {
    if (!this.beds) this.beds = {};
    if (this.beds[name]) return this.beds[name];
    const ctx = this.ctx, g = ctx.createGain(); g.gain.value = 0; g.connect(this.master); g.connect(this.verb);
    const b = { g, timers: [] }; this.beds[name] = b;
    const osc = (type, f, vol, dest = g, det = 0) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; og.gain.value = vol; o.connect(og).connect(dest); o.start(); return o; };
    const noise = (type, f, q, vol) => { const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const ng = ctx.createGain(); ng.gain.value = vol; n.connect(fl).connect(ng).connect(g); n.start(); return fl; };
    if (name === 'path') { // only the rare distant ping of the road; the music itself is the site's pad (setZone)
      b.timers.push(setInterval(() => { if (this.zone === 'path' && Math.random() < .5) this.ping(1400 + Math.random() * 1400, -500, 1.1, .01); }, 3200));
    }
    // the tunnel and everything after it use the site's original pad again (Feshi: the previous sound was better)
    // 'about' and 'case' use the site's original calm pad (padGain), see setZone
    return b;
  }
  setZone(z) {
    if (!this.ctx || z === this.zone) return;
    this.zone = z; const t = this.ctx.currentTime;
    // Feshi (2026-12-01): one family of sound. Intro: the opening's warm chord with soft high bells, looping until the
    // visitor clicks into the Upside Down. Tunnel: the same chord returns with the bright arpeggio that closed the
    // tunnel before (no low saw drone — "the start of the tunnel sounded bad"). About has its own warm loop.
    const tunnel = z === 'works' || z === 'caps' || z === 'exit', about = z === 'about' || z === 'case';
    this.music();
    this.chordBus.gain.setTargetAtTime(about ? 0 : tunnel ? .7 : 1, t, 1.5);
    this.introBus.gain.setTargetAtTime(tunnel || about ? 0 : 1, t, 1.2);
    this.tunnelBus.gain.setTargetAtTime(tunnel ? 1 : 0, t, tunnel ? 1.8 : 1);
    this.aboutBus.gain.setTargetAtTime(about ? 1 : 0, t, 1.4);
    this.tunnelFilter.frequency.setTargetAtTime({ works: 1900, caps: 2100, exit: 2300 }[z] || 1900, t, 2);
  }
  // the looping pieces, scheduled a little ahead of time
  music() {
    if (this.tunnelBus) return;
    const ctx = this.ctx, bus = () => { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.master); return g; };
    this.chordBus = bus(); this.introBus = bus(); this.tunnelBus = bus(); this.aboutBus = bus();
    this.chordBus.connect(this.verb); this.introBus.connect(this.verb); this.aboutBus.connect(this.verb);
    // the warm chord of the opening push
    const cf = ctx.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 900; cf.Q.value = .6; cf.connect(this.chordBus);
    [[110, 'triangle', .05], [164.81, 'sine', .04], [220, 'sine', .035], [277.18, 'sine', .028], [329.63, 'sine', .016]].forEach(([fr, type, v], i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = fr; o.detune.value = i % 2 ? 4 : -4; g.gain.value = v; o.connect(g).connect(cf); o.start(); });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = 260; lfo.connect(lg).connect(cf.frequency); lfo.start();
    // tunnel: the bright, soft arpeggio with an echo
    const f = this.tunnelFilter = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900; f.Q.value = .8; f.connect(this.tunnelBus);
    const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = .42; fb.gain.value = .34; wet.gain.value = .35;
    f.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(this.tunnelBus);
    const notes = [440, 523.25, 659.25, 880, 783.99, 659.25, 523.25, 659.25, 440, 523.25, 698.46, 880, 783.99, 698.46, 523.25, 392];
    const intro = [880, 1108.73, 1318.51, 987.77, 1108.73, 880];
    const chords = [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 329.63], [164.81, 220, 246.94, 329.63]];
    const bells = [659.25, 783.99, 880, 783.99, 587.33, 659.25, 523.25, 659.25];
    const voice = (type, fr, t, attack, dur, vol, dest) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = fr;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05); };
    let nT = 0, k = 0, aT = 0, j = 0, iT = 0, m = 0;
    this.timers = [setInterval(() => {
      const now = ctx.currentTime, z = this.zone;
      if (z === 'works' || z === 'caps' || z === 'exit') {
        if (nT < now) nT = now + .05;
        while (nT < now + .35) { voice('sawtooth', notes[k % 16], nT, .025, .26, .032, f); k++; nT += .19; }
      } else if (z === 'about' || z === 'case') {
        if (aT < now) aT = now + .05;
        while (aT < now + .35) {
          if (j % 8 === 0) chords[(j / 8) % 4].forEach((fr) => voice('sine', fr, aT, 1.4, 6.4, .022, this.aboutBus));
          if (j % 2 === 0) voice('triangle', bells[(j / 2) % 8], aT, .01, 1.6, .012, this.aboutBus);
          j++; aT += .72;
        }
      } else {
        if (iT < now) iT = now + .4;
        while (iT < now + .5) { voice('sine', intro[m % intro.length], iT, .03, 2.6, .014, this.introBus); m++; iT += 1.5; }
      }
    }, 100)];
  }
  // a short "you arrived somewhere" swell when a space begins
  enter(z) {
    const f = { path: 220, works: 220, caps: 330, exit: 440 }[z] || 220;
    this.ping(f, 0, 2.4, .02, 'triangle', 1200);
  }

  // ===================================================================================== cues
  ping(f, glide = 0, dur = .4, vol = .05, type = 'sine', lp = 0) {
    if (!this.on) return;
    const ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + glide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    let node = o.connect(g);
    if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; node = g.connect(fl); fl.connect(this.fx); } else g.connect(this.fx);
    o.start(t); o.stop(t + dur + .05);
  }
  burst(type, f, dur, vol, q = 1) {
    if (!this.on) return;
    const ctx = this.ctx, t = ctx.currentTime, n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = this.noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    n.connect(fl).connect(g).connect(this.fx); n.start(t, Math.random()); n.stop(t + dur + .05);
  }
  kick(v = 1) { this.ping(100, -60, .3, .16 * v); }
  hat(v = .05) { this.burst('highpass', 7000, .05, v); }
  panel(i) { const scale = [523.25, 587.3, 659.25, 783.99, 880, 987.77]; const f = scale[i % scale.length]; this.ping(f, 0, .5, .05, 'triangle'); this.ping(f * 2, 0, .3, .02); }
  dive() { this.burst('bandpass', 900, .7, .25, .6); this.ping(300, -240, .9, .16, 'sawtooth', 1200); }
  page(kind) {
    if (kind === 'about') [392, 493.9, 587.3].forEach((f, k) => setTimeout(() => this.ping(f, 0, 1.2, .045, 'triangle'), k * 110));
    else if (kind === 'contact') [1046.5, 1568].forEach((f, k) => setTimeout(() => this.ping(f, 0, 1, .04), k * 120));
    else this.burst('bandpass', 1400, .5, .15, .8);
  }
  gateCue(i) { this.burst('bandpass', 500 + i * 300, 1.4, .06, 1.2); this.ping([440, 523.25, 659.25][i % 3], 0, 2.2, .025, 'triangle', 1400); } // soft, with the pad
  // About stories (called from the studio frame)
  story(topic) {
    if (!this.on) return;
    const at = (ms, fn) => setTimeout(fn, ms);
    if (topic === 'lego') [0, 160, 300, 520].forEach((ms) => at(ms, () => { this.burst('bandpass', 2400, .06, .25, 4); this.ping(1800, -600, .08, .04, 'square'); }));
    else if (topic === 'photography') { this.burst('highpass', 3000, .05, .3); at(90, () => this.burst('highpass', 2000, .08, .25)); at(160, () => this.ping(800, 1200, .5, .03, 'sawtooth', 2000)); }
    else if (topic === 'games') [987.77, 1318.5].forEach((f, k) => at(k * 90, () => this.ping(f, 0, .3, .05, 'square', 3000)));
    else if (topic === 'series') { this.burst('bandpass', 2500, 1.2, .18, .4); at(1300, () => this.ping(1200, 0, .12, .04, 'square')); }
    else if (topic === 'skycoffee') { [523.25, 659.25, 784].forEach((f, k) => at(k * 160, () => this.ping(f, 0, 1.6, .035))); at(700, () => this.ping(400, 300, .25, .03)); }
    else if (topic === 'music') for (let k = 0; k < 8; k++) at(k * 240, () => { if (k % 2 === 0) this.kick(.8); else this.hat(.08); });
    else if (topic === 'hi') { this.ping(880, 0, .15, .05, 'triangle'); at(130, () => this.ping(1318.5, 0, .25, .05, 'triangle')); }
    else if (topic === 'finale') [523.25, 659.25, 784, 1046.5, 1318.5].forEach((f, k) => at(k * 90, () => this.ping(f, 0, .9, .04, 'triangle')));
  }
}
