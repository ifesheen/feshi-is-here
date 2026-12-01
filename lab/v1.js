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
    const pad = ctx.createGain(); pad.gain.value = .045;
    this.padFilter = ctx.createBiquadFilter(); this.padFilter.type = 'lowpass'; this.padFilter.frequency.value = 520; this.padFilter.Q.value = 4;
    pad.connect(this.padFilter); this.padFilter.connect(this.master); this.padFilter.connect(this.verb);
    [110, 164.81, 246.94, 329.63, 493.88].forEach((f, i) => {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle';
        o.frequency.value = f; o.detune.value = det + (Math.random() - .5) * 4;
        o.connect(pad); o.start();
      }
    });
    const lfo = ctx.createOscillator(); lfo.frequency.value = .06;
    const lfoG = ctx.createGain(); lfoG.gain.value = 260; lfo.connect(lfoG).connect(this.padFilter.frequency); lfo.start();
    const sub = ctx.createOscillator(); sub.frequency.value = 55; const subG = ctx.createGain(); subG.gain.value = .08; sub.connect(subG).connect(this.master); sub.start();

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
    this.master.gain.setTargetAtTime(.9, this.ctx.currentTime, .8);
  }
  disable() {
    if (!this.ctx) return; this.on = false;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .25);
  }
  toggle() { return this.on ? (this.disable(), false) : (this.enable(), true); }

  setVelocity(v) {
    if (!this.on) return;
    const t = this.ctx.currentTime, a = Math.min(1, Math.abs(v) * 1.6);
    this.windGain.gain.setTargetAtTime(a * .22, t, .1);
    this.wind.frequency.setTargetAtTime(300 + a * 2600, t, .1);
    this.padFilter.Q.setTargetAtTime(4 + a * 8, t, .2);
  }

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
    n.connect(nf).connect(ng).connect(f); n.start(t);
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
}
