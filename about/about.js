// About — Feshi's studio, in the Sparkle Tunnel world.
// • A story player: tapping a shelf zooms into it and plays a short story (Feshi narrates, the lines arrive word by
//   word, the items pop in, and each shelf has its own little animation). "Play my story" plays all six, then the
//   finale; closing a story turns the chair so Feshi can say hi.
// • The words are Feshi's own (from the handoff's interests.js) — nothing is invented about her.
// • Site look: one font (Unbounded), the moon dot over the i, sparkles, the site cursor, and links back to the site.
import { SITE, SERVICES } from '../data.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const embedded = window.top !== window;
if (embedded) document.documentElement.classList.add('is-embedded');
const pad = (n) => String(n).padStart(2, '0');

// ---------------------------------------------------------------- links back into the site
function siteUrls() {
  // (when the site is shown inside another page — e.g. claude.ai — reading window.top.location throws: that used to stop this whole script)
  let topPath = location.pathname; try { topPath = window.top.location.pathname; } catch (e) { /* not same-origin: use our own location */ }
  const oneAddress = topPath.startsWith('/tunnel/') || location.pathname.startsWith('/tunnel/');
  const works = oneAddress ? '/feshi-is-here/' : /80$/.test(location.port) ? `http://${location.hostname}:${+location.port - 3}/feshi-is-here/` : '../gallery/';
  const site = oneAddress ? '/tunnel/' : '../';
  return { works, contact: site + '#/contact', home: site };
}
const URLS = siteUrls();
const cue = (name) => { try { const S = window.parent && window.parent.feshiSound; if (S && S !== undefined) S.story(name); } catch (e) { /* standalone: no sound */ } };
function navigateParent(hash) {
  if (embedded) { window.parent.postMessage({ type: 'feshi:navigate', hash }, location.origin); return true; }
  return false;
}

// ---------------------------------------------------------------- the stories (Feshi's own words)
const STORIES = {
  lego: { title: 'LEGO builds & bamboo', beats: ['I love building things.', 'Did you know building LEGO can calm you down, and make you more creative too?'], items: ['Black & white roses', 'LEGO Mario', 'Bamboo builds'] },
  photography: { title: 'Photography', beats: ['Photography is one of my favorite ways to look at the world.', 'If you’d like to see the photos I take, come here:'], link: { label: 'See my photos on Instagram', url: 'https://www.instagram.com/designing_experience/' } },
  games: { title: 'My favorite games', beats: ['A few of the worlds I love spending time in.', 'Mario has a special place on this shelf.'], items: ['Mario', 'Crash Bandicoot', 'Cyberpunk'] },
  series: { title: 'Series I love', beats: ['A few familiar faces and wonderfully strange stories.', 'These are some of the series I love.'] },
  skycoffee: { title: 'Moon, clouds & coffee', beats: ['A little corner for three things I love:', 'the moon, clouds, and a good cup of coffee.'], items: ['The moon', 'Clouds', 'Coffee'] },
  music: { title: 'Music & driving', beats: ['A place for my love of music and driving.', 'Come over to my Spotify and explore my little corner of it.'], link: { label: 'Listen on Spotify', url: 'https://open.spotify.com/user/31zlpo27rqubal6z7sokv7sfmqs4?si=7f9561efccf74555' } },
};
const SERIES = ['Dexter', 'Friends', 'Gilmore Girls', 'Modern Family', 'Wednesday Addams'];
const GAMES = [['assets/fav-mario.jpg', 'Super Mario'], ['assets/fav-crash.jpg', 'Crash Bandicoot']];

// what a shelf shows besides its words: the series list and recommendation box, or the two game pictures
function fillExtra(box, key) {
  box.replaceChildren(); box.hidden = key !== 'series' && key !== 'games';
  if (key === 'games') box.innerHTML = `<div class="game-pics">${GAMES.map(([src, name]) => `<figure><img src="${src}" alt="${name}"><figcaption>${name}</figcaption></figure>`).join('')}</div>`;
  if (key !== 'series') return;
  const id = `${box.id}Rec`;
  box.innerHTML = `<ul class="series-list">${SERIES.map((n) => `<li><a href="https://www.google.com/search?q=${encodeURIComponent(n + ' TV series')}" target="_blank" rel="noopener noreferrer">${n}<span aria-hidden="true">↗</span></a></li>`).join('')}</ul>
    <form class="rec"><label for="${id}">Which series would you recommend to me?</label>
      <textarea id="${id}" name="rec" rows="2" maxlength="600" required placeholder="Type a series…"></textarea>
      <button type="submit">Email it to Feshi</button>
      <p class="rec__note" role="status"></p></form>`;
  const form = box.querySelector('form');
  form.addEventListener('submit', (e) => { // the site has no server: this opens the visitor's own mail app, ready to send
    e.preventDefault();
    const text = form.elements.rec.value.trim(); if (!text) return;
    location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('A series recommendation for you')}&body=${encodeURIComponent(text)}`;
    form.querySelector('.rec__note').textContent = `Your email app is opening — press send there. Or write to ${SITE.email}.`;
  });
}
const ORDER = ['lego', 'photography', 'games', 'series', 'skycoffee', 'music'];

const dialog = $('#interestDialog'), art = $('#storyArt'), fx = $('#storyFx');
const eyebrow = $('#storyEyebrow'), title = $('#storyTitle'), text = $('#storyText'), items = $('#storyItems'), link = $('#storyLink');
const extra = $('#storyExtra');
// someone reading or typing there: the story waits
['pointerdown', 'focusin'].forEach((type) => extra.addEventListener(type, () => { paused = true; syncPause(); }));
const progress = $('#storyProgress'), finale = $('#storyFinale'), copy = $('.story__copy');
const btnPrev = $('#storyPrev'), btnNext = $('#storyNext'), btnPause = $('#storyPause');
const shelfImg = $('.stage--shelf img'), shelfSrc = shelfImg.getAttribute('src');
const shelfAR = +shelfImg.getAttribute('width') / +shelfImg.getAttribute('height');
const buttons = Object.fromEntries([...document.querySelectorAll('.stage--shelf [data-topic]')].map((b) => [b.dataset.topic, b]));
progress.innerHTML = ORDER.map(() => '<i><b></b></i>').join('');
const segs = [...progress.querySelectorAll('b')];

// a tiny pausable timeline (events fire at times; the progress bar follows it)
let tl = null, paused = false, last = performance.now();
function run(events, dur, onEnd) { tl = { events: events.map((e) => ({ ...e, done: false })), t: 0, dur, onEnd, ended: false }; if (reduce) skipToEnd(); }
function skipToEnd() { if (!tl) return; tl.t = tl.dur; tl.events.forEach((e) => { if (!e.done) { e.done = true; e.fn(); } }); }
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (tl && !paused && dialog.open) {
    tl.t += dt;
    for (const e of tl.events) if (!e.done && tl.t >= e.at) { e.done = true; e.fn(); }
    if (idx >= 0) segs.forEach((b, i) => { b.style.transform = `scaleX(${i < idx ? 1 : i > idx ? 0 : Math.min(1, tl.t / tl.dur)})`; });
    if (!tl.ended && tl.t >= tl.dur) { tl.ended = true; tl.onEnd && tl.onEnd(); }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

let idx = -1, tour = false;
function setArt(key) {
  const [x, y, w, h] = buttons[key].dataset.crop.split(',').map(Number);
  art.style.backgroundImage = `url("${shelfSrc}")`;
  art.style.backgroundSize = `${10000 / w}% ${10000 / h}%`;
  art.style.backgroundPosition = `${x / (100 - w) * 100}% ${y / (100 - h) * 100}%`;
  art.style.aspectRatio = String(shelfAR * w / h); art.style.setProperty('--ar', shelfAR * w / h);
}
function words(str, cls) {
  const p = document.createElement('p'); p.className = cls;
  p.innerHTML = str.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join(' ');
  return p;
}
function show(i, from) {
  idx = (i + ORDER.length) % ORDER.length;
  const key = ORDER[idx], s = STORIES[key];
  finale.hidden = true; copy.hidden = false; dialog.classList.remove('is-finale');
  dialog.dataset.topic = key;
  eyebrow.textContent = `${pad(idx + 1)} / ${pad(ORDER.length)} · ${tour ? 'My story' : 'A little more about me'}`;
  title.replaceChildren(...words(s.title, 'story__title-words').childNodes);
  text.replaceChildren(); items.replaceChildren(); link.hidden = true; extra.replaceChildren(); extra.hidden = true;
  setArt(key); buildFx(key); cue(key);
  // the camera moves from the shelf into the story
  art.getAnimations().forEach((a) => a.cancel());
  if (from && !reduce) {
    const to = art.getBoundingClientRect();
    if (to.width) art.animate([
      { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: .4 },
      { transform: 'none', opacity: 1 }], { duration: 800, easing: 'cubic-bezier(.16,1,.3,1)', transformOrigin: '0 0' });
  } else if (!reduce) art.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
  const ev = []; let t = .75;
  s.beats.forEach((b) => { ev.push({ at: t, fn: () => text.appendChild(words(b, 'beat')) }); t += Math.max(2.1, b.split(' ').length * .24 + 1); });
  if (s.items) { ev.push({ at: t, fn: () => s.items.forEach((it, k) => { const li = document.createElement('li'); li.textContent = it; li.style.setProperty('--k', k); items.appendChild(li); }) }); t += .9 + s.items.length * .18; }
  if (s.link) { ev.push({ at: t, fn: () => { link.href = s.link.url; link.textContent = s.link.label + ' ↗'; link.setAttribute('aria-label', `${s.link.label} (opens in a new tab)`); link.hidden = false; } }); t += .9; }
  if (key === 'series' || key === 'games') { ev.push({ at: t, fn: () => fillExtra(extra, key) }); t += key === 'series' ? 5 : 3; }
  run(ev, t + 2.4, () => { if (tour) { if (idx < ORDER.length - 1) show(idx + 1); else showFinale(); } else btnNext.classList.add('is-nudge'); });
  btnNext.classList.remove('is-nudge');
  segs.forEach((b, k) => { b.style.transform = `scaleX(${k < idx ? 1 : 0})`; });
}
function showFinale() {
  idx = -1; copy.hidden = true; finale.hidden = false; dialog.classList.add('is-finale'); dialog.dataset.topic = 'finale';
  art.style.backgroundImage = `url("${shelfSrc}")`; art.style.backgroundSize = '100% 100%'; art.style.backgroundPosition = '0 0'; art.style.aspectRatio = String(shelfAR); art.style.setProperty('--ar', shelfAR);
  buildFx('finale'); cue('finale'); segs.forEach((b) => { b.style.transform = 'scaleX(1)'; }); tl = null;
  $('#finaleWork').focus({ preventScroll: true });
}
function open(key, { fromTour = false } = {}) {
  tour = fromTour; paused = false; syncPause();
  if (!dialog.open) { dialog.showModal(); dialog.appendChild($('#cursor')); } // the open dialog is drawn on top of everything: carry the cursor in
  document.body.classList.add('has-story');
  show(ORDER.indexOf(key), fromTour ? null : buttons[key].getBoundingClientRect());
}
Object.entries(buttons).forEach(([key, b]) => b.addEventListener('click', () => open(key)));
$('#playStory').addEventListener('click', () => open('lego', { fromTour: true }));
btnPrev.addEventListener('click', () => show(idx < 0 ? ORDER.length - 1 : idx - 1));
btnNext.addEventListener('click', () => { if (idx === ORDER.length - 1 && tour) showFinale(); else show(idx < 0 ? 0 : idx + 1); });
function syncPause() {
  btnPause.setAttribute('aria-pressed', String(paused)); btnPause.setAttribute('aria-label', paused ? 'Play the story' : 'Pause the story');
  dialog.classList.toggle('is-paused', paused);
}
btnPause.addEventListener('click', () => { paused = !paused; syncPause(); });
$('#storyClose').addEventListener('click', () => dialog.close());
$('#finaleReplay').addEventListener('click', () => { tour = true; show(0); });
dialog.addEventListener('keydown', (e) => {
  if (e.target.closest('textarea, input')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); btnNext.click(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); btnPrev.click(); }
});
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  const wasTour = tour; tl = null; idx = -1; fx.replaceChildren(); document.body.classList.remove('has-story');
  document.body.appendChild($('#cursor'));
  // after a story, Feshi turns round to say hi
  setTimeout(() => {
    if (window.feshiChair) window.feshiChair.face(true, !reduce);
    sayHi(wasTour ? 'Thanks for visiting my world!' : 'Hi, I’m Feshi!');
  }, 250);
});

// ---------------------------------------------------------------- one small animation per shelf
function buildFx(key) {
  fx.className = 'story__fx fx--' + key; fx.replaceChildren();
  const add = (cls, style = {}, html = '') => { // custom properties need setProperty (Object.assign ignores them)
    const n = document.createElement('i'); n.className = cls;
    for (const [k, v] of Object.entries(style)) n.style.setProperty(k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), String(v));
    if (html) n.innerHTML = html; fx.appendChild(n); return n;
  };
  const R = (a, b) => a + Math.random() * (b - a);
  if (key === 'lego') {
    const cols = ['#ff4fa8', '#f6f4f6', '#d4d6de', '#ff8cc6', '#2a2a30', '#ffd1e6', '#ff4fa8'];
    const stack = [[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2], [3, 0]];
    stack.forEach(([x, y], k) => add('brick', { '--c': cols[k], '--x': x, '--y': y, '--d': `${.25 + k * .32}s` }));
  } else if (key === 'photography') {
    add('flash'); add('shutter');
    [-9, 4, 13].forEach((r, k) => add('polaroid', { '--r': `${r}deg`, '--d': `${1.2 + k * .35}s`, '--o': `${k * 26 - 26}%` }));
  } else if (key === 'games') {
    for (let k = 0; k < 9; k++) add('coin', { '--x': `${R(6, 94)}%`, '--d': `${R(.2, 3.2)}s`, '--s': R(.7, 1.2) }, '<b>+1</b>');
    for (let k = 0; k < 14; k++) add('pixel-star', { left: `${R(0, 100)}%`, top: `${R(0, 100)}%`, '--d': `${R(0, 2.5)}s` });
    add('hud', {}, 'PLAYER 1 · FESHI');
  } else if (key === 'series') {
    const tv = add('static'); tv.innerHTML = '<canvas width="96" height="54"></canvas>'; noise(tv.firstChild, 1.4);
    add('now', {}, `<small>Now watching</small><span>${SERIES.map((t) => `<b>${t}</b>`).join('')}</span>`);
  } else if (key === 'skycoffee') {
    add('sky-moon');
    for (let k = 0; k < 4; k++) add('cloud', { '--y': `${12 + k * 18}%`, '--d': `${-k * 4.5}s`, '--s': R(.7, 1.3), '--t': `${R(14, 22)}s` });
    for (let k = 0; k < 3; k++) add('steam', { '--x': `${44 + k * 6}%`, '--d': `${k * .7}s` });
  } else if (key === 'music') {
    const eq = add('eq'); eq.innerHTML = Array.from({ length: 16 }, (_, k) => `<b style="--d:${(Math.random() * -1.2).toFixed(2)}s;--h:${(.3 + Math.random() * .7).toFixed(2)}"></b>`).join('');
    add('road'); add('vinyl');
  } else if (key === 'finale') {
    for (let k = 0; k < 26; k++) add('spark', { left: `${R(0, 100)}%`, top: `${R(0, 100)}%`, '--d': `${R(0, 3)}s`, '--s': R(.5, 1.4) });
  }
}
function noise(cv, seconds) { // a moment of TV static, then the channel settles
  const g = cv.getContext('2d'), img = g.createImageData(cv.width, cv.height); const t0 = performance.now();
  const step = (now) => {
    if (!cv.isConnected) return;
    for (let k = 0; k < img.data.length; k += 4) { const v = Math.random() * 255; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    if ((now - t0) / 1000 < seconds && !reduce) requestAnimationFrame(step); else cv.parentElement.classList.add('is-off');
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- narrator blink (while a story is open)
setInterval(() => {
  if (!dialog.open || reduce || paused) return;
  dialog.classList.add('is-blink'); setTimeout(() => dialog.classList.remove('is-blink'), 140);
}, 3600);

// ---------------------------------------------------------------- the pixel roadmap video
// Tapping Feshi at her desk (she turns round) brings up "Watch my roadmap"; it plays only after that tap. The site music
// steps aside while it is open. If the video cannot play (slow link, blocked media), the same animation runs as a
// self-contained page (roadmap/index.html) with its own Play button.
const road = $('#roadmapDialog'), roadVideo = $('#roadmapVideo'), roadFrame = $('#roadmapFrame'), roadBtn = $('#watchRoad');
let roadMusic = false, roadTimer = 0;
const showFallback = () => { if (!road.open || !roadFrame.hidden) return; roadVideo.pause(); roadVideo.hidden = true; roadFrame.src = roadFrame.dataset.src; roadFrame.hidden = false; };
roadBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  let S = null; try { S = window.parent !== window ? window.parent.feshiSound : null; } catch (err) { /* standalone */ }
  roadMusic = !!(S && S.on); if (roadMusic) S.disable(.4);
  roadVideo.hidden = false; roadFrame.hidden = true;
  if (!roadVideo.getAttribute('src')) roadVideo.src = roadVideo.dataset.src;
  road.showModal();
  roadVideo.play().catch(() => { /* the visitor presses play on the video */ });
  clearTimeout(roadTimer); roadTimer = setTimeout(() => { if (roadVideo.readyState < 3 || roadVideo.error) showFallback(); }, 9000);
});
roadVideo.addEventListener('error', showFallback);
road.addEventListener('close', () => {
  clearTimeout(roadTimer); roadVideo.pause(); roadFrame.src = 'about:blank'; roadFrame.hidden = true;
  if (roadMusic) { try { window.parent.feshiSound.enable(); } catch (e) { /* ignore */ } roadMusic = false; }
});
$('#roadmapClose').addEventListener('click', () => road.close());
road.addEventListener('click', (e) => { if (e.target === road || e.target.classList.contains('roadmap__box')) road.close(); });
addEventListener('pagehide', () => roadVideo.pause());

// ---------------------------------------------------------------- every object on the shelf opens up (Feshi, 2026-11-30)
// The lines reuse Feshi's own shelf stories (nothing new is claimed about her); "Hear the whole shelf" plays that story.
const ITEMS = {
  bamboo: 'I love building. Did you know building LEGO can calm you down, and make you more creative too?',
  bricks: 'I love building. Did you know building LEGO can calm you down, and make you more creative too?',
  bricks2: 'I love building. Did you know building LEGO can calm you down, and make you more creative too?',
  camera: 'If you’d like to see the photos I take, come here:',
  prints: 'If you’d like to see the photos I take, come here:',
  controller: 'A few of the worlds I love spending time in.',
  cases: 'Mario, Crash Bandicoot, Cyberpunk: a few of the worlds I love spending time in.',
  mushroom: 'Mario has a special place on this shelf.',
  tv: 'These are the series I love.',
  box: 'Wonderfully strange stories. Here are the series I love.',
  moon: 'The moon. One of three things I love.',
  clouds: 'Clouds. One of three things I love.',
  clouds2: 'Clouds. One of three things I love.',
  clouds3: 'Clouds. One of three things I love.',
  coffee: 'And a good cup of coffee.',
  headphones: 'A place for my love of music.',
  wheel: 'A place for my love of music and driving.',
};
const peek = $('#peek'), peekArt = $('#peekArt'), peekLink = $('#peekLink');
let peekTopic = null, peekFrom = null;
function cropTo(el, crop, pad = 2) {
  let [x, y, w, h] = crop.split(',').map(Number);
  x = Math.max(0, x - pad); y = Math.max(0, y - pad * shelfAR); w = Math.min(100 - x, w + pad * 2); h = Math.min(100 - y, h + pad * 2 * shelfAR);
  el.style.backgroundImage = `url("${shelfSrc}")`;
  el.style.backgroundSize = `${10000 / w}% ${10000 / h}%`;
  el.style.backgroundPosition = `${w >= 100 ? 0 : x / (100 - w) * 100}% ${h >= 100 ? 0 : y / (100 - h) * 100}%`;
  el.style.aspectRatio = String(shelfAR * w / h); el.style.setProperty('--ar', shelfAR * w / h);
}
function openItem(b) {
  peekTopic = b.dataset.of; peekFrom = b;
  cropTo(peekArt, b.dataset.crop);
  $('#peekEyebrow').textContent = STORIES[peekTopic].title;
  $('#peekTitle').textContent = b.dataset.label;
  $('#peekText').textContent = ITEMS[b.dataset.item] || '';
  fillExtra($('#peekExtra'), peekTopic);
  const l = STORIES[peekTopic].link;
  if (l) { peekLink.href = l.url; peekLink.textContent = l.label + ' ↗'; peekLink.hidden = false; } else peekLink.hidden = true;
  // the card opens next to the object (and over the middle on phones)
  const r = b.getBoundingClientRect(), wide = innerWidth > 720;
  peek.style.setProperty('--ox', `${((r.left + r.width / 2) / innerWidth * 100).toFixed(1)}%`);
  peek.style.setProperty('--oy', `${((r.top + r.height / 2) / innerHeight * 100).toFixed(1)}%`);
  peek.classList.toggle('is-side', wide);
  peek.hidden = false; requestAnimationFrame(() => peek.classList.add('is-open'));
  cue(peekTopic);
  $('#peekClose').focus({ preventScroll: true });
}
function closeItem(back = true) {
  if (peek.hidden) return;
  peek.classList.remove('is-open'); setTimeout(() => { if (!peek.classList.contains('is-open')) peek.hidden = true; }, 380);
  if (back && peekFrom) peekFrom.focus({ preventScroll: true });
}
document.querySelectorAll('.stage--shelf .item').forEach((b) => {
  b.addEventListener('click', (e) => { e.stopPropagation(); hideItemTag(); openItem(b); });
  b.addEventListener('pointerenter', () => showItemTag(b)); b.addEventListener('focus', () => showItemTag(b));
  b.addEventListener('pointerleave', hideItemTag); b.addEventListener('blur', hideItemTag);
});
const tagEl = $('#tag');
function showItemTag(b) {
  const sr = $('#scene').getBoundingClientRect(), br = b.getBoundingClientRect();
  tagEl.textContent = b.dataset.label; tagEl.classList.add('is-on');
  tagEl.style.left = `${Math.max(0, Math.min(br.left - sr.left, sr.width - tagEl.offsetWidth))}px`;
  tagEl.style.top = `${br.bottom - sr.top - 30}px`;
}
function hideItemTag() { tagEl.classList.remove('is-on'); }
$('#peekClose').addEventListener('click', () => closeItem());
$('#peekPlay').addEventListener('click', () => { const t = peekTopic; closeItem(false); open(t); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !peek.hidden) { e.stopImmediatePropagation(); closeItem(); } }, true);
document.addEventListener('pointerdown', (e) => { if (!peek.hidden && !peek.contains(e.target) && !e.target.closest('.item')) closeItem(false); });

// ---------------------------------------------------------------- "Hi" bubble when the chair turns round
const hi = $('#sayHi'); let hiTimer;
function sayHi(msg) { cue('hi'); hi.textContent = msg; hi.classList.add('is-on'); clearTimeout(hiTimer); hiTimer = setTimeout(() => hi.classList.remove('is-on'), 2800); }
// When she turns to face you she introduces herself in a bubble above her head (Feshi's bio); it goes when she turns back.
{
  const ch = $('#chairTurn');
  ch.addEventListener('click', () => { setTimeout(() => { if (ch.dataset.facing === 'front') { cue('hi'); clearTimeout(hiTimer); hi.textContent = SITE.about; hi.classList.add('is-bio', 'is-on'); } }, 350); });
  new MutationObserver(() => { if (ch.dataset.facing !== 'front') { hi.classList.remove('is-on'); setTimeout(() => hi.classList.remove('is-bio'), 400); } }).observe(ch, { attributes: true, attributeFilter: ['data-facing'] });
}
// A hint that she can be met (Feshi, 2026-11-30): while she still faces the desk, she now and then looks back over her
// shoulder at the visitor, with a little "psst"; the first time anyone turns the chair, the hints stop.
{
  const chair = $('#chairTurn'); let met = false, backTimer = 0;
  const swivel = () => { chair.classList.remove('is-swivel'); void chair.offsetWidth; chair.classList.add('is-swivel'); };
  const busy = () => document.hidden || dialog.open || $('#roadmapDialog').open;
  new MutationObserver(() => { // every real turn (tap, story): a soft swivel; facing us, the roadmap option appears beside her
    swivel(); const front = chair.dataset.facing === 'front';
  }).observe(chair, { attributes: true, attributeFilter: ['data-facing'] });
  chair.addEventListener('click', () => { met = true; chair.classList.remove('is-peek'); chair.classList.add('is-met'); hi.classList.remove('is-on'); });
  const peekOnce = () => { // while she faces the desk she keeps looking round now and then
    if (reduce || busy() || chair.dataset.facing === 'front') return;
    chair.classList.add('is-peek'); swivel();
    setTimeout(() => { if (!met && chair.classList.contains('is-peek')) { hi.textContent = 'Hi, I’m Feshi! Want to get to know me? Tap me'; hi.classList.add('is-on'); } }, 450);
    setTimeout(() => { if (!chair.classList.contains('is-peek')) return; chair.classList.remove('is-peek'); swivel(); if (!met) hi.classList.remove('is-on'); }, 3000);
  };
  setTimeout(peekOnce, 2200);
  setInterval(peekOnce, 6500); // every few seconds, so it is clear she moves
}

// ---------------------------------------------------------------- the moon dot over the i in "Feshi"
const accent = $('.hero__title .accent');
const iCh = null; // the i keeps its normal dot (Feshi)
if (iCh) {
  iCh.textContent = 'ı'; iCh.classList.add('ch-i');
  const dot = document.createElement('span'); dot.className = 'tittle'; dot.setAttribute('aria-hidden', 'true'); iCh.appendChild(dot);
  const measure = () => {
    const F = 200, X = 40, B = 260, c = document.createElement('canvas'); c.width = 320; c.height = 340;
    const g = c.getContext('2d', { willReadFrequently: true }), cs = getComputedStyle(accent);
    g.font = `${cs.fontWeight} ${F}px ${cs.fontFamily}`; g.fillText('i', X, B);
    const d = g.getImageData(0, 0, c.width, c.height).data; let y0 = -1, y1 = -1, x0 = 1e9, x1 = -1;
    for (let y = 0; y < c.height; y++) {
      let any = false;
      for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { any = true; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      if (any) { if (y0 < 0) y0 = y; y1 = y; } else if (y0 >= 0) break;
    }
    if (y0 < 0) return;
    const m = g.measureText('i'), asc = m.fontBoundingBoxAscent || F * .97, desc = m.fontBoundingBoxDescent || F * .24;
    const lh = parseFloat(getComputedStyle(iCh).lineHeight) / parseFloat(cs.fontSize) || 1.15;
    const baseline = (lh + (asc - desc) / F) / 2;
    dot.style.setProperty('--tx', (((x0 + x1) / 2 - X) / F).toFixed(4));
    dot.style.setProperty('--ty', (baseline - (B - (y0 + y1) / 2) / F).toFixed(4));
    dot.style.setProperty('--td', (Math.max(x1 - x0, y1 - y0) / F * 1.22).toFixed(4));
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(measure);
}

// ---------------------------------------------------------------- who is Feshi (real identity from the site data)
$('#whoText').textContent = SITE.about;
$('#whoCaps').innerHTML = SERVICES.map((s) => `<li>${s}</li>`).join('');
$('#whoLinks').innerHTML = `
  <a class="who__btn who__btn--main" href="${URLS.contact}" target="_top" data-nav="#/contact">Let’s talk</a>`;
$('#finaleWork').href = URLS.works;
$('#finaleTalk').href = URLS.contact; $('#finaleTalk').dataset.nav = '#/contact';
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-nav]');
  if (a && navigateParent(a.dataset.nav)) e.preventDefault();
});
// Esc on the studio (no story open) goes back to the tunnel
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !dialog.open && !$('#roadmapDialog').open && embedded) window.parent.postMessage({ type: 'feshi:close' }, location.origin); });

// ---------------------------------------------------------------- sparkles behind the room (the site's glitter)
{
  const cv = $('#sparkles'), g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [];
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = Math.max(innerHeight, document.documentElement.scrollHeight);
    cv.width = W * dpr; cv.height = innerHeight * dpr; cv.style.height = innerHeight + 'px';
    parts = Array.from({ length: Math.round(W * innerHeight / 14000) }, () => ({ x: Math.random() * W, y: Math.random() * innerHeight, s: .6 + Math.random() * 1.8, p: Math.random() * 6.28, v: .04 + Math.random() * .12, pink: Math.random() < .3 }));
  };
  resize(); addEventListener('resize', resize);
  const draw = (now) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, innerHeight);
    for (const p of parts) {
      const tw = .35 + .65 * Math.abs(Math.sin(now / 900 + p.p)), r = p.s * (1 + tw);
      g.globalAlpha = tw * .75; g.fillStyle = p.pink ? '#ff8cc6' : '#f6f4f6';
      g.beginPath(); g.moveTo(p.x, p.y - r * 2); g.quadraticCurveTo(p.x, p.y, p.x + r * 2, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 2);
      g.quadraticCurveTo(p.x, p.y, p.x - r * 2, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 2); g.fill();
      if (!reduce) { p.y -= p.v; if (p.y < -6) { p.y = innerHeight + 6; p.x = Math.random() * W; } }
    }
    if (!reduce && !document.hidden) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce) requestAnimationFrame(draw); });
}

// ---------------------------------------------------------------- the site's cursor (dot + soft ring)
if (fine) {
  document.documentElement.classList.add('has-cursor');
  const cur = $('#cursor'), label = $('#cursorLabel'); const m = { x: -99, y: -99, cx: -99, cy: -99 };
  addEventListener('pointermove', (e) => {
    m.x = e.clientX; m.y = e.clientY; cur.classList.add('is-on');
    const spot = e.target.closest && e.target.closest('.spot[data-topic]');
    const chair = e.target.closest && e.target.closest('#chairTurn');
    const lnk = e.target.closest && e.target.closest('a, button');
    const item = e.target.closest && e.target.closest('.item');
    const txt = item ? 'Open' : spot ? 'Play' : chair ? 'Say hi' : '';
    cur.classList.toggle('is-hover', !!txt); if (txt && label.textContent !== txt) label.textContent = txt;
    cur.classList.toggle('is-link', !!lnk && !txt);
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
  addEventListener('pointerdown', () => cur.classList.add('is-down')); addEventListener('pointerup', () => cur.classList.remove('is-down'));
  const loop = () => { m.cx += (m.x - m.cx) * .22; m.cy += (m.y - m.cy) * .22; cur.style.transform = `translate3d(${m.cx}px,${m.cy}px,0)`; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
