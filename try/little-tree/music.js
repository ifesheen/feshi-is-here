// Soft music-box carols made in the browser, so there is no audio file to load.
// The melodies are traditional, public-domain carols.
const Music = (() => {
  const SONGS = [
    { // Silent Night
      beat: .74, bar: 3, pickup: 0,
      tune: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:3 R:3',
      chords: 'C C C C G G C C F F C C F F C C G G C C C G C C'
    },
    { // O Christmas Tree
      beat: .66, bar: 3, pickup: 1,
      tune: 'D4 G4:.75 G4:.25 G4 A4 B4:.75 B4:.25 B4:1.5 B4:.5 A4:.5 B4:.5 C5 F#4 A4 G4 D5:.5 D5:.5 E5:1.5 D5:.5 D5:.5 C5:.5 C5 C5:.5 C5:.5 D5:1.5 C5:.5 C5:.5 B4:.5 B4 D4:.75 D4:.25 G4:.75 G4:.25 G4 A4 B4:.75 B4:.25 B4:1.5 B4:.5 A4:.5 B4:.5 C5 F#4 A4 G4:2 R:2',
      chords: 'G G D G C D G G G G D G G'
    },
    { // Jingle Bells, slowed to a lullaby pace
      beat: .56, bar: 4, pickup: 0,
      tune: 'E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4 R:4',
      chords: 'C C C C F C D G C C C C F C G C C'
    }
  ];
  const CHORDS = { C: [48, 55, 64], F: [41, 57, 60], G: [43, 59, 62], D: [38, 57, 66] };
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = name => {
    const [, letter, sharp, octave] = name.match(/^([A-G])(#?)(\d)$/);
    return 12 * (+octave + 1) + STEP[letter] + (sharp ? 1 : 0);
  };

  // One long list of timed events, looped.
  const events = [];
  let length = 0;
  for (const song of SONGS) {
    let t = 0;
    for (const token of song.tune.split(' ')) {
      const [name, beats = 1] = token.split(':');
      if (name !== 'R') events.push({ t: length + t * song.beat, note: midi(name), dur: beats * song.beat, kind: 'bell' });
      t += +beats;
    }
    song.chords.split(' ').forEach((chord, i) => {
      const at = (song.pickup + i * song.bar) * song.beat;
      if (at < t * song.beat) CHORDS[chord].forEach(note => events.push({ t: length + at, note, dur: song.bar * song.beat, kind: 'pad' }));
    });
    length += t * song.beat + 2;
  }
  events.sort((a, b) => a.t - b.t);

  const hz = note => 440 * 2 ** ((note - 69) / 12);
  function tone(ctx, out, frequency, at, peak, attack, end) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(.0004, at + end);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + end + .05);
  }
  function play(ctx, out, e, at) {
    if (e.kind === 'pad') return tone(ctx, out, hz(e.note), at, .05, .5, e.dur + .6);
    const ring = Math.max(1.5, e.dur * 1.5);
    tone(ctx, out, hz(e.note), at, .2, .012, ring);
    tone(ctx, out, hz(e.note) * 2, at, .045, .008, ring * .5);
    tone(ctx, out, hz(e.note) * 4.02, at, .02, .004, .3);
  }
  // A short echo gives the music box some room.
  function room(ctx) {
    const input = ctx.createGain(), master = ctx.createGain(), delay = ctx.createDelay(), back = ctx.createGain(), wet = ctx.createGain();
    master.gain.value = .6; delay.delayTime.value = .37; back.gain.value = .3; wet.gain.value = .25;
    input.connect(master);
    input.connect(delay).connect(wet).connect(master);
    delay.connect(back).connect(delay);
    master.connect(ctx.destination);
    return input;
  }

  let ctx = null, bus = null, timer = null, next = 0, origin = 0, playing = false;
  function schedule() {
    while (events[next].t + origin < ctx.currentTime + 1.6) {
      play(ctx, bus, events[next], Math.max(ctx.currentTime, events[next].t + origin));
      if (++next === events.length) { next = 0; origin += length; }
    }
  }
  function start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (playing || !Audio) return;
    ctx = ctx || new Audio();
    ctx.resume();
    bus = room(ctx);
    origin = ctx.currentTime + .15 - events[next].t;
    playing = true;
    schedule();
    timer = setInterval(schedule, 250);
  }
  function stop() {
    if (!playing) return;
    clearInterval(timer);
    bus.disconnect();
    ctx.suspend();
    playing = false;
  }
  document.addEventListener('visibilitychange', () => {
    if (playing) document.hidden ? ctx.suspend() : ctx.resume();
  });

  // Silent render, used to check the sound without playing it.
  async function measure(seconds) {
    const off = new OfflineAudioContext(1, 22050 * seconds, 22050), out = room(off);
    events.filter(e => e.t < seconds).forEach(e => play(off, out, e, e.t));
    const data = (await off.startRendering()).getChannelData(0);
    let peak = 0, sum = 0;
    for (const v of data) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    return { peak, rms: Math.sqrt(sum / data.length), notes: events.length, minutes: length / 60 };
  }

  return { start, stop, measure, get playing() { return playing; } };
})();
