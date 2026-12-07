// Real download progress for the opening (Feshi, 2026-12-03): the heavy files of the site are fetched here (the browser
// keeps them cached for the imports that follow) and the push animation follows how much has actually arrived.
const FILES = { 'vendor/three.module.js': 1270000, 'scene.js': 40000, 'moonscape.js': 9000, 'art.js': 4000 };
const VIDEO = 560000; // img/feshi-push.mp4 is NOT fetched here (it then downloaded twice): push-video.js reports how much has arrived
const got = {}; let failed = false;
const total = Object.values(FILES).reduce((a, b) => a + b, 0) + VIDEO;
const state = { p: 0, ms: 0 };
const t0 = performance.now();
const update = () => { state.p = Math.min(1, Object.entries(FILES).reduce((a, [f, n]) => a + Math.min(n, got[f] || 0), got.video || 0) / total); if (state.p >= .999 && !state.ms) { state.p = 1; state.ms = performance.now() - t0; } };
Promise.all(Object.entries(FILES).map(async ([file, size]) => {
  try {
    const res = await fetch(file);
    if (res.body && res.body.getReader) {
      const r = res.body.getReader(); let n = 0;
      for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; got[file] = n; update(); }
    } else await res.arrayBuffer();
  } catch (e) { failed = true; } // never hold the visitor back because of a failed prefetch
  got[file] = size; update();
}));
state.video = (fraction) => { got.video = Math.max(got.video || 0, Math.min(1, fraction) * VIDEO); update(); };
export default state;
