// The Christmas journey: places made from the pictures, stars, a daily gift and a star-catching game.
// Loaded before app.js; everything here that needs app.js is only called once the app is running.

/* ---------- places ----------
   size is the picture's original size; each find is [clue, x, y, radius, effect] in those pixels. */
const PLACES = [
  { id: 'road', name: 'The ribbon road', size: [2000, 1116], pos: '55% 60%', story: 'A red ribbon runs through the snow. Where does it lead?', finds: [
    ['Light the closest little tree', 1650, 510, 95, 'glow'], ['Wake the tree across the snow', 503, 450, 75, 'glow'], ['Follow the ribbon to its far end', 1075, 305, 80, 'stars']] },
  { id: 'door', name: 'The red door', size: [1122, 1402], pos: '50% 45%', story: 'A door stands alone in the snow, and it is open.', finds: [
    ['Knock on the wreath', 420, 520, 90, 'ring'], ['Turn the golden handle', 345, 712, 60, 'stars'], ['Wish on the brightest star', 703, 432, 75, 'glow']] },
  { id: 'globe', name: 'Snow globe cloud', size: [1122, 1402], pos: '50% 35%', story: 'A whole winter, small enough to sit on a cloud.', finds: [
    ['Shake the snow globe', 690, 330, 110, 'snow'], ['Ring the little bell', 488, 1170, 65, 'ring'], ['Say goodnight to the moon', 372, 1075, 75, 'glow']] },
  { id: 'cafe', name: 'The window seat', size: [1254, 1254], pos: '50% 50%', story: 'Snow outside, something warm inside. Stay a minute.', finds: [
    ['Wind up the gramophone', 1050, 560, 140, 'ring'], ['Warm your hands on the mug', 650, 1010, 120, 'rise'], ['Light the tree outside', 835, 560, 100, 'glow']] },
  { id: 'ladder', name: 'The ladder cloud', size: [1122, 1402], pos: '50% 28%', story: 'Someone left a ladder up to a cloud.', finds: [
    ['Climb up to the bow', 562, 625, 70, 'stars'], ['Tap the big red mushroom', 707, 448, 75, 'rise'], ['Wake the hanging moon', 765, 845, 70, 'glow']] },
  { id: 'candle', name: 'Candle on the lake', size: [1122, 1402], pos: '50% 35%', story: 'One flame, with one little tree inside it.', finds: [
    ['Make the flame brighter', 557, 280, 120, 'glow'], ['Ring the candle’s bell', 565, 788, 65, 'ring'], ['Skate across the frozen lake', 580, 1190, 130, 'snow']] },
  { id: 'upside', name: 'The upside-down tree', size: [2000, 1116], pos: '50% 40%', story: 'This tree grows from the sky. Mind the baubles.', finds: [
    ['Catch the star at the bottom', 998, 868, 70, 'glow'], ['Knock at the little house', 722, 972, 65, 'ring'], ['Shake the whole tree', 1000, 330, 200, 'snow']] },
  { id: 'chandelier', name: 'Cloud chandelier', size: [1122, 1402], pos: '50% 40%', story: 'A chandelier made of cloud, candles and glass.', finds: [
    ['Light the middle candle', 570, 520, 75, 'glow'], ['Ring the golden bell', 885, 975, 75, 'ring'], ['Swing the lowest star', 573, 1110, 75, 'stars']] },
  { id: 'box', name: 'A valley in a box', size: [2000, 1116], pos: '55% 50%', story: 'Someone wrapped up an entire valley.', finds: [
    ['Visit the golden tree', 1287, 450, 105, 'glow'], ['Stir up a snowstorm', 840, 530, 150, 'snow'], ['Pull the ribbon on the lid', 955, 220, 95, 'stars']] },
  { id: 'village', name: 'Moon village', size: [2000, 1116], pos: '50% 50%', story: 'A village that sleeps in the curve of the moon.', finds: [
    ['Light the star on the tree', 1080, 515, 62, 'glow'], ['Knock on the first house', 910, 590, 60, 'ring'], ['Send smoke up the far chimney', 1190, 590, 52, 'rise']] },
  { id: 'desert', name: 'The melting tree', size: [2000, 1116], pos: '70% 50%', story: 'It is very warm here. The tree is not enjoying it.', finds: [
    ['Shake loose a golden bauble', 1655, 300, 70, 'stars'], ['Splash the green puddle', 1380, 890, 140, 'rise'], ['Visit the lonely dry tree', 285, 540, 95, 'glow']] },
  { id: 'bells', name: 'The ribbon moon', size: [2000, 1116], pos: '50% 45%', story: 'The moon dressed up for tonight. Listen to it.', finds: [
    ['Ring the bell on the left', 717, 645, 55, 'ring'], ['Ring the bell on the right', 1282, 670, 55, 'ring'], ['Untie the golden bow', 868, 475, 70, 'stars']] },
  { id: 'pixel', name: 'Pixel Paris', size: [1211, 1299], pos: '50% 40%', story: 'Paris, one pixel at a time.', finds: [
    ['Light up the Eiffel Tower', 718, 300, 110, 'glow'], ['Play the record', 1075, 770, 130, 'ring'], ['Shake the tiny snow globe', 100, 835, 100, 'snow']] },
  { id: 'saturn', name: 'The bauble planet', size: [2000, 1116], pos: '52% 35%', story: 'A bauble so big it has rings.', finds: [
    ['Look into the glowing window', 1085, 395, 100, 'glow'], ['Wave at the little train', 1255, 455, 60, 'ring'], ['Catch a loose star', 738, 350, 55, 'stars']] },
  { id: 'moon', name: 'Moon garden', size: [1122, 1402], pos: '50% 35%', story: 'One small tree on a very round moon.', finds: [
    ['Salute the nutcracker', 115, 605, 80, 'stars'], ['Rock the little horse', 997, 750, 85, 'ring'], ['Light the tree on top', 565, 300, 105, 'glow']] },
  { id: 'ornament', name: 'Inside the bauble', size: [1122, 1402], pos: '50% 45%', story: 'Look closely: someone is home in there.', finds: [
    ['Light the village windows', 575, 730, 150, 'glow'], ['Rock the horse', 200, 610, 75, 'stars'], ['Ring the bell', 193, 940, 65, 'ring']] },
  { id: 'baubles', name: 'The ornament cloud', size: [2000, 1116], pos: '50% 45%', story: 'The last stop: the cloud that looks after every ornament.', finds: [
    ['Tap the tree on the cloud', 1160, 300, 80, 'glow'], ['Spin the green bauble', 1030, 942, 65, 'stars'], ['Make the cloud snow', 900, 480, 170, 'snow']] }
];

// Places whose picture can become the window behind your tree.
const SCENES = {
  road: ['50% 100%', 'dark'], upside: ['4% 100%', 'light'], cafe: ['50% 50%', 'dark'], village: ['6% 100%', 'dark'], desert: ['10% 100%', 'dark'],
  bells: ['5% 100%', 'dark'], pixel: ['50% 50%', 'dark'], saturn: ['0% 100%', 'dark'], baubles: ['0% 100%', 'dark']
};
for (const [id, [pos, tone]] of Object.entries(SCENES)) {
  PAPERS['scene-' + id] = { name: PLACES.find(p => p.id === id).name, bg: tone === 'dark' ? '#2a2430' : '#e9dfe6', dark: tone === 'dark', img: `assets/${id}.jpg`, pos, place: id };
}

const Game = (() => {
  const q = s => document.querySelector(s);
  const COST = 4; // each next place needs this many more stars
  const TITLES = [[0, 'Little helper'], [15, 'Snow scout'], [35, 'Bell ringer'], [60, 'Star keeper'], [90, 'Heart of Christmas']];
  const STAR = '<svg class="star" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11L2.2-3.6 7.8-7.8 3.600-2.2 11 0 3.600 2.2 7.800 7.800 2.200 3.600 0 11-2.200 3.600-7.800 7.800-3.600 2.200-11 0-3.600-2.200-7.800-7.800-2.200-3.600z"/></svg>';
  const today = () => new Date().toDateString();

  // Fills in the game part of a save; ornaments hung before the game existed still earn stars.
  function ensure() {
    if (!state.game) {
      const hung = Object.entries(state.days).filter(([, d]) => d.hung).map(([n]) => n);
      state.game = { stars: hung.length * 3, paid: Object.fromEntries(hung.map(n => [n, true])) };
    }
    state.game = { stars: 0, paid: {}, found: {}, done: {}, gift: '', played: '', best: 0, all: false, ...state.game };
    return state.game;
  }
  const titleFor = n => TITLES.filter(([at]) => n >= at).at(-1)[1];
  const isOpen = i => state.game.all || state.game.stars >= i * COST;

  function add(n) {
    const before = titleFor(state.game.stars);
    state.game.stars += n;
    save(); paintStars();
    if (titleFor(state.game.stars) !== before) setTimeout(() => toast(`New title: ${titleFor(state.game.stars)}`), 900);
  }
  function paintStars() {
    for (const el of document.querySelectorAll('[data-stars]')) el.innerHTML = `${STAR}<b>${state.game.stars}</b>`;
  }
  function hung(day) {
    if (state.game.paid[day]) return;
    state.game.paid[day] = true;
    add(3);
    setTimeout(() => toast('Hung on your tree. You earned 3 stars'), 20);
  }
  function renderHud() {
    paintStars();
    q('#gift').hidden = state.game.gift === today();
  }

  /* ---------- sounds: tiny chimes, quiet when the music is switched off ---------- */
  let audio;
  function chime(notes) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || localStorage.music === 'off') return;
    audio = audio || new Ctx();
    audio.resume();
    notes.forEach((f, i) => {
      const at = audio.currentTime + i * .09, o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.12, at + .01); g.gain.exponentialRampToValueAtTime(.0005, at + 1.1);
      o.connect(g).connect(audio.destination);
      o.start(at); o.stop(at + 1.2);
    });
  }
  const SOUND = { glow: [660, 990], ring: [880, 1318, 880], snow: [1046, 1318, 1568], stars: [784, 988, 1175, 1568], rise: [523, 659, 784] };

  /* ---------- the map ---------- */
  function guideLine() {
    const g = state.game, left = PLACES.findIndex((p, i) => isOpen(i) && !g.done[p.id]);
    if (g.gift !== today()) return 'There is a gift waiting for you. I did not peek. Much.';
    if (left >= 0) return `Next stop: ${PLACES[left].name}. I will be right behind you, slowly.`;
    if (Object.keys(g.done).length === PLACES.length) return 'You found every bit of magic. I am lying down now.';
    return 'More stars open more places. Hang an ornament, or catch some falling ones.';
  }
  const GRUMBLES = ['These baubles are heavier than they look.', 'My nose is not a button. Fine, one more time.', 'Somebody put lights on me. Somebody.', 'Tell Santa I am on my break.'];
  let grumble = 0;

  function openJourney() {
    placing = null; closeOverlays(); stopGame(); show('journey'); renderMap();
    q('#journeyScroll').scrollTop = 0;
  }
  function renderMap() {
    const g = state.game, done = Object.keys(g.done).length;
    const nextTitle = TITLES.find(([at]) => at > g.stars);
    const from = TITLES.filter(([at]) => g.stars >= at).at(-1)[0];
    const part = nextTitle ? (g.stars - from) / (nextTitle[0] - from) : 1;
    paintStars();
    q('#journeyScroll').innerHTML = `
      <div class="guide">
        <button id="rudi" aria-label="Talk to the reindeer"><img src="assets/reindeer-face.jpg" alt="A very tired reindeer"></button>
        <p id="says">${esc(guideLine())}</p>
      </div>
      <div class="level">
        <div><b>${titleFor(g.stars)}</b><span>${done} of ${PLACES.length} places</span></div>
        <i><i style="width:${Math.round(part * 100)}%"></i></i>
        <small>${nextTitle ? `${nextTitle[0] - g.stars} stars to ${nextTitle[1]}` : 'You reached the highest title'}</small>
      </div>
      <div class="plays">
        <button id="playGift" class="play" style="--pic:url(assets/thumb/gifts.jpg)"><b>Daily gift</b><small>${g.gift === today() ? 'Opened. Come back tomorrow' : 'Pick one box'}</small></button>
        <button id="playCatch" class="play" style="--pic:url(assets/thumb/starrain.jpg)"><b>Catch the stars</b><small>${g.best ? `Your best: ${g.best}` : '20 seconds, tap fast'}</small></button>
      </div>
      <ol class="path">${PLACES.map((p, i) => {
        const open = isOpen(i), n = (g.found[p.id] || []).length, complete = !!g.done[p.id];
        return `<li>${i ? '<svg class="twist" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M30 -2C30 24 70 16 70 42"/></svg>' : ''}
          <button class="stop ${open ? '' : 'locked'} ${complete ? 'complete' : ''}" data-i="${i}">
            <img src="assets/thumb/${p.id}.jpg" alt="" loading="lazy" style="object-position:${p.pos}">
            <span class="info"><b>${p.name}</b><small>${!open ? `Needs ${i * COST - g.stars} more stars` : complete ? 'All magic found' : n ? `${n} of ${p.finds.length} found` : 'Open'}</small></span>
            <span class="badge">${!open ? '<svg viewBox="0 0 24 24"><rect x="5" y="10.500" width="14" height="10" rx="3"/><path d="M8 10.500V8a4 4 0 018 0v2.500"/></svg>' : complete ? STAR : i + 1}</span>
          </button></li>`;
      }).join('')}</ol>`;
    q('#rudi').onclick = () => {
      q('#says').textContent = GRUMBLES[grumble++ % GRUMBLES.length];
      q('#rudi').classList.remove('wobble'); void q('#rudi').offsetWidth; q('#rudi').classList.add('wobble');
      chime([392, 330]);
    };
    q('#playGift').onclick = openGift;
    q('#playCatch').onclick = openCatch;
    for (const b of document.querySelectorAll('.stop')) b.onclick = () => {
      const i = +b.dataset.i;
      if (isOpen(i)) return openPlace(i);
      b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble');
      toast(`Needs ${i * COST - state.game.stars} more stars`);
    };
  }

  /* ---------- effects ---------- */
  function spawn(layer, cls, style, life, html = '') {
    const el = document.createElement('span');
    el.className = cls; el.innerHTML = html;
    Object.assign(el.style, style);
    layer.append(el);
    if (life) setTimeout(() => el.remove(), life);
    return el;
  }
  function effect(layer, kind, x, y, size) {
    const at = { left: x + '%', top: y + '%' };
    if (kind === 'glow') return spawn(layer, 'fx-glow', { ...at, width: size * 2.2 + '%' }, 0);
    if (kind === 'ring') {
      for (let i = 0; i < 3; i++) spawn(layer, 'fx-ring', { ...at, width: size * 2 + '%', animationDelay: i * .22 + 's' }, 1800);
      for (let i = 0; i < 4; i++) spawn(layer, 'fx-note', { ...at, '--dx': `${(i - 1.5) * 34}px`, animationDelay: i * .12 + 's' }, 2100, i % 2 ? '♪' : '♫');
    }
    if (kind === 'stars') for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2, d = 50 + (i % 3) * 32;
      const el = spawn(layer, 'fx-star', at, 1300, STAR);
      el.style.setProperty('--dx', Math.cos(a) * d + 'px'); el.style.setProperty('--dy', Math.sin(a) * d + 'px');
    }
    if (kind === 'snow') for (let i = 0; i < 70; i++) {
      const r = 3 + Math.random() * 6;
      const el = spawn(layer, 'fx-flake', { left: x + (Math.random() - .5) * 46 + '%', top: y + (Math.random() - .6) * 30 + '%', width: r + 'px', height: r + 'px', animationDelay: Math.random() * .6 + 's' }, 3200);
      el.style.setProperty('--dx', (Math.random() - .5) * 90 + 'px'); el.style.setProperty('--dy', 70 + Math.random() * 170 + 'px');
    }
    if (kind === 'rise') for (let i = 0; i < 14; i++) {
      const el = spawn(layer, 'fx-orb', { left: x + (Math.random() - .5) * 8 + '%', top: y + '%', animationDelay: i * .09 + 's' }, 3300);
      el.style.setProperty('--dx', (Math.random() - .5) * 90 + 'px');
    }
  }
  const rain = layer => {
    for (let i = 0; i < 40; i++) {
      const el = spawn(layer, 'fx-fall', { left: Math.random() * 100 + '%', animationDelay: Math.random() * 1.4 + 's' }, 4200, STAR);
      el.style.setProperty('--s', .5 + Math.random());
    }
  };

  /* ---------- one place ---------- */
  let place = 0;
  function openPlace(i) {
    place = i;
    const p = PLACES[i], g = state.game, [w, h] = p.size;
    const found = new Set(g.found[p.id] || []);
    stopGame(); show('world');
    q('#world').style.setProperty('--pic', `url(assets/thumb/${p.id}.jpg)`);
    q('#worldName').textContent = p.name;
    q('#worldStage').innerHTML = `<div class="pic"><img src="assets/${p.id}.jpg" alt="${esc(p.name)}" draggable="false">
      <div class="fx"></div>${p.finds.map(([clue, x, y, r], n) => `<button class="spot" data-n="${n}" aria-label="${esc(clue)}" style="left:${x / w * 100}%;top:${y / h * 100}%;width:${r * 2 / w * 100}%"></button>`).join('')}</div>`;
    const pic = q('#worldStage .pic'), fx = pic.querySelector('.fx');
    fit();
    const play = n => {
      const [, x, y, r, kind] = p.finds[n];
      effect(fx, kind, x / w * 100, y / h * 100, r / w * 100);
      if (kind === 'ring' || kind === 'snow') { pic.classList.remove('shake'); void pic.offsetWidth; pic.classList.add('shake'); }
      chime(SOUND[kind]);
    };
    // Lights found earlier stay lit.
    for (const n of found) if (p.finds[n][4] === 'glow') effect(fx, 'glow', p.finds[n][1] / w * 100, p.finds[n][2] / h * 100, p.finds[n][3] / w * 100);
    pic.onclick = e => {
      const spot = e.target.closest('.spot');
      if (!spot) {
        const box = pic.getBoundingClientRect();
        return void spawn(fx, 'fx-tap', { left: (e.clientX - box.left) / box.width * 100 + '%', top: (e.clientY - box.top) / box.height * 100 + '%' }, 700);
      }
      const n = +spot.dataset.n, fresh = !found.has(n);
      if (fresh || p.finds[n][4] !== 'glow') play(n);
      else chime(SOUND.glow);
      if (!fresh) return;
      found.add(n);
      g.found[p.id] = [...found];
      spawn(fx, 'fx-plus', { left: spot.style.left, top: spot.style.top }, 1500, `+1 ${STAR}`);
      add(1);
      if (found.size === p.finds.length && !g.done[p.id]) {
        g.done[p.id] = true;
        add(2);
        rain(fx);
        chime([523, 659, 784, 1046]);
      }
      renderPanel(found, found.size === p.finds.length);
    };
    renderPanel(found);
  }
  function renderPanel(found, justDone) {
    const p = PLACES[place], complete = found.size === p.finds.length, next = place + 1;
    const scene = SCENES[p.id] && 'scene-' + p.id;
    q('#worldPanel').innerHTML = `
      <p>${complete ? (justDone ? 'You found all the magic here. 2 bonus stars!' : 'All the magic here is yours. Tap around to see it again.') : p.story}</p>
      <div class="clues">${p.finds.map(([clue], n) => `<button data-n="${n}" class="${found.has(n) ? 'got' : ''}">${found.has(n) ? STAR : '<i></i>'}<span>${clue}</span></button>`).join('')}</div>
      ${complete ? `<div class="actions">
        ${next < PLACES.length && isOpen(next) ? '<button class="pill" id="goNext">Next place</button>' : '<button class="pill" id="goMap">Back to the map</button>'}
        ${scene ? '<button class="pill line" id="useScene">Put my tree here</button>' : ''}
      </div>` : '<small>Find the three things. Stuck? Tap a clue.</small>'}`;
    for (const b of document.querySelectorAll('.clues button')) b.onclick = () => {
      const spot = document.querySelector(`.spot[data-n="${b.dataset.n}"]`);
      spot.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      spot.classList.remove('hint'); void spot.offsetWidth; spot.classList.add('hint');
    };
    if (q('#goNext')) q('#goNext').onclick = () => openPlace(next);
    if (q('#goMap')) q('#goMap').onclick = openJourney;
    if (q('#useScene')) q('#useScene').onclick = () => {
      state.look.paper = scene; save(); show('home'); renderHome(); toast('Your tree moved to a new place');
    };
    fit();
  }
  // Wide pictures on a tall screen fill the height and can be swiped sideways.
  function fit() {
    const stage = q('#worldStage'), pic = stage.querySelector('.pic');
    if (!pic || !PLACES[place]) return;
    const [w, h] = PLACES[place].size, W = stage.clientWidth, H = stage.clientHeight;
    let k = Math.min(W / w, H / h);
    const pan = w / h > 1.3 && h * k < H * .66;
    if (pan) k = Math.min(H * .96 / h, W * 2.4 / w);
    const first = !pic.style.width;
    pic.style.width = w * k + 'px';
    pic.style.height = h * k + 'px';
    q('#panHint').hidden = !pan;
    if (first) stage.scrollLeft = (w * k - W) / 2;
  }

  /* ---------- daily gift ---------- */
  const BOXES = [[860, 265], [315, 345], [605, 320], [985, 385], [1230, 350]];
  function openGift() {
    const opened = state.game.gift === today();
    openSheet(`<div class="head"><h3>Daily gift</h3><button class="round" id="xClose" aria-label="Close">✕</button></div>
      <div class="gifts ${opened ? 'opened' : ''}"><img src="assets/gifts.jpg" alt="A cloud full of wrapped gifts"><div class="fx"></div>
        ${BOXES.map(([x, y], i) => `<button class="spot show" data-i="${i}" aria-label="Gift ${i + 1}" style="left:${x / 1672 * 100}%;top:${y / 941 * 100}%;width:11%;animation-delay:${i * .25}s"></button>`).join('')}</div>
      <p class="giftLine" id="giftLine">${opened ? 'You opened today’s gift. A new one arrives tomorrow.' : 'Pick one box. Only one!'}</p>`);
    $('#sheet').classList.add('wide');
    q('#xClose').onclick = () => { closeOverlays(); if (!q('#journey').hidden) renderMap(); };
    if (opened) return;
    const fx = q('.gifts .fx');
    for (const b of document.querySelectorAll('.gifts .spot')) b.onclick = () => {
      if (state.game.gift === today()) return;
      state.game.gift = today();
      const n = 2 + Math.floor(Math.random() * 5);
      const x = parseFloat(b.style.left), y = parseFloat(b.style.top);
      effect(fx, 'stars', x, y, 6); rain(fx); chime([523, 659, 784, 1046, 1318]);
      q('.gifts').classList.add('opened');
      q('#giftLine').textContent = `${n} stars were inside!`;
      add(n);
      q('#gift').hidden = true;
      if (!q('#journey').hidden) renderMap();
    };
  }

  /* ---------- catch the stars ---------- */
  let ticking = [];
  function stopGame() { ticking.forEach(clearInterval); ticking = []; }
  function openCatch() {
    stopGame(); closeOverlays(); show('world');
    place = -1;
    q('#world').style.setProperty('--pic', 'url(assets/thumb/starrain.jpg)');
    q('#worldName').textContent = 'Catch the stars';
    q('#panHint').hidden = true;
    q('#worldStage').innerHTML = '<div class="sky-game"><img src="assets/starrain.jpg" alt="A sleeping moon on a cloud raining stars"><div class="fx"></div></div>';
    const panel = q('#worldPanel');
    const intro = line => {
      panel.innerHTML = `<p>${line}</p><div class="actions"><button class="pill" id="start">${state.game.best ? 'Play again' : 'Start'}</button><button class="pill line" id="goMap">Back to the map</button></div>`;
      q('#start').onclick = run;
      q('#goMap').onclick = openJourney;
    };
    const run = () => {
      let left = 20, score = 0;
      const box = q('.sky-game');
      panel.innerHTML = '<div class="score"><span>Caught <b id="got">0</b></span><span><b id="left">20</b> seconds</span></div>';
      const drop = () => {
        const b = document.createElement('button');
        b.className = 'drop-star'; b.innerHTML = STAR; b.setAttribute('aria-label', 'Falling star');
        b.style.left = 8 + Math.random() * 84 + '%';
        b.style.animationDuration = 2.1 + Math.random() * 1.4 + 's';
        b.onpointerdown = () => {
          score++; q('#got').textContent = score;
          const r = b.getBoundingClientRect(), a = box.getBoundingClientRect();
          effect(box.querySelector('.fx'), 'stars', (r.x + r.width / 2 - a.x) / a.width * 100, (r.y + r.height / 2 - a.y) / a.height * 100, 4);
          chime([988 + (score % 6) * 110]);
          b.remove();
        };
        b.onanimationend = () => b.remove();
        box.append(b);
      };
      drop();
      ticking = [setInterval(drop, 520), setInterval(() => {
        q('#left').textContent = --left;
        if (left > 0) return;
        stopGame();
        box.querySelectorAll('.drop-star').forEach(el => el.remove());
        const first = state.game.played !== today();
        const prize = first ? Math.min(6, Math.floor(score / 3)) : 0;
        state.game.played = today();
        state.game.best = Math.max(state.game.best, score);
        add(prize);
        intro(`You caught ${score}. ${!first ? 'Today’s prize is already yours.' : prize ? `${prize} stars for your pocket.` : 'Catch at least 3 for a prize tomorrow.'}`);
      }, 1000)];
    };
    intro('Tap the falling stars before they land. The first game each day pays up to 6 stars.');
  }

  // Refit whenever the room for the picture changes: rotation, resize or a taller panel below.
  new ResizeObserver(() => !q('#world').hidden && place >= 0 && fit()).observe(q('#worldStage'));
  return { ensure, renderHud, hung, openJourney, openGift, stopGame };
})();
