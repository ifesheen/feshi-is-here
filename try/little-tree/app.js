const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- season & questions ---------- */
const now = new Date();
const SEASON = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
const YEAR = SEASON + 1;
// Before December only day 1 is open (a head start); during December one new day opens daily.
const OPEN = now.getMonth() === 0 ? 31 : now.getMonth() === 11 ? now.getDate() : 1;

const QUESTIONS = [
  `How do you want to feel in ${YEAR}?`, `What place do you want to visit?`, `What do you want to learn?`,
  `Who do you want more time with?`, `What habit will you start?`, `What will you let go of?`,
  `What does your dream morning look like?`, `What do you want to create?`, `How will you take care of your body?`,
  `What would make you proud?`, `What song is your ${YEAR} theme?`, `What does your dream home look like?`,
  `What is one brave thing you will do?`, `What do you want to earn or save for?`, `What book or film do you want to meet?`,
  `What are you grateful for right now?`, `What career moment are you hoping for?`, `How do you want to rest?`,
  `What food do you want to master?`, `What will you say yes to?`, `What will you say no to?`,
  `Who do you want to become?`, `What tradition do you want to keep?`, `What is your wish for tonight?`,
  `What made this year beautiful?`, `What adventure are you planning?`, `How will you be kinder to yourself?`,
  `What do you want your style to say?`, `What friendship will you nurture?`, `What is your word for ${YEAR}?`,
  `Write a note to future you.`
];

/* ---------- state (IndexedDB, so photos fit) ---------- */
const state = {
  theme: 'snow',
  rev: 3,
  font: 'modern',
  name: '',
  look: { tree: 'evergreen', color: 'green', topper: 'gold', paper: 'cream', lights: 'warm', glow: 'twinkle', garland: 'none', base: 'trunk', extras: [] },
  days: {},
  game: null,
  board: { format: 'phone', tiles: 8, gap: 8, slots: [], texts: [{ text: String(YEAR), x: .5, y: .5, font: 1, bg: '#fffdf8', size: 9 }] }
};
let db = null;
const KEY = 'season-' + SEASON;
const openDB = () => new Promise(res => {
  const r = indexedDB.open('my-little-tree', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('s');
  r.onsuccess = () => res(r.result);
  r.onerror = () => res(null);
});
function save() {
  const fail = () => toast('Could not save on this device');
  if (!db) return fail();
  const tx = db.transaction('s', 'readwrite');
  tx.objectStore('s').put(state, KEY);
  tx.onerror = tx.onabort = fail;
}
const load = () => new Promise(res => {
  if (!db) return res();
  const r = db.transaction('s').objectStore('s').get(KEY);
  r.onsuccess = () => {
    if (r.result) {
      // Saves that were on an earlier default move to the white sky once.
      const rev = r.result.rev || 0;
      if (rev < 3 && (!rev || r.result.theme === 'christmas')) {
        r.result.theme = 'snow';
        r.result.look.paper = 'cream'; // so the new background is visible
      }
      Object.assign(state, r.result, { rev: 3 });
    }
    // Older saves stored lights as on/off.
    const l = state.look;
    if (typeof l.lights === 'boolean') l.lights = l.lights ? 'warm' : 'off';
    state.look = { color: 'green', glow: 'twinkle', garland: 'none', base: 'trunk', extras: [], ...l };
    if (!TREES[state.look.tree]) state.look.tree = 'evergreen';
    Game.ensure();
    res(); };
  r.onerror = () => res();
});

/* ---------- helpers ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.hidden = true, 2600);
}
function show(id) {
  if (id !== 'world') Game.stopGame();
  ['home', 'decor', 'board', 'journey', 'world'].forEach(s => $('#' + s).hidden = s !== id);
}
// The default window follows the app style; any other choice paints the scene itself.
function applyPaper(el, key) {
  const paper = key !== 'cream' && PAPERS[key];
  el.classList.toggle('painted', !!paper);
  el.classList.toggle('scene', !!paper?.img);
  el.classList.toggle('pale', !!paper?.img && !paper.dark);
  if (paper?.img) {
    const veil = paper.dark ? 'linear-gradient(#0000008c,#0000 26%,#0000 58%,#000000a6)' : 'linear-gradient(#ffffffa6,#fff0 24%,#fff0 60%,#ffffffc7)';
    Object.assign(el.style, { backgroundImage: `${veil},url(${paper.img})`, backgroundSize: 'cover', backgroundPosition: `0 0,${paper.pos}` });
  } else el.style.backgroundImage = el.style.backgroundSize = el.style.backgroundPosition = '';
  for (const [name, value] of [['--bg1', paper && paper.bg], ['--bg2', paper && paper.bg], ['--scene-ink', paper && (paper.dark ? '#f6efe6' : '#241a1c')]]) {
    value ? el.style.setProperty(name, value) : el.style.removeProperty(name);
  }
}
const FONT_SETS = {
  modern:  { name: 'Modern',  display: 'Outfit',           body: 'Outfit', weight: 600 },
  elegant: { name: 'Elegant', display: 'Fraunces',         body: 'Outfit', weight: 600 },
  round:   { name: 'Round',   display: 'Nunito',           body: 'Nunito', weight: 800 },
  script:  { name: 'Script',  display: '"Dancing Script"', body: 'Nunito', weight: 700 }
};
function applyFont() {
  if (!FONT_SETS[state.font]) state.font = 'modern';
  const set = FONT_SETS[state.font], style = $('#app').style;
  style.setProperty('--display', `${set.display}, Vazirmatn, sans-serif`);
  style.setProperty('--body', `${set.body}, Vazirmatn, system-ui, sans-serif`);
  style.setProperty('--title-weight', set.weight);
}
const renderTitle = () => {
  const name = state.name.trim();
  // Persian and Arabic names stand alone; others read "Name’s tree".
  $('#title').textContent = !name ? 'My little tree' : /[\u0600-\u06ff]/.test(name) ? name : `${name}’s tree`;
};
const THEMES = {
  snow:    { name: 'Snow',    dot: '#ffffff', top: '#ffffff', bottom: '#fafbfd', ink: '#3b1218' },
  christmas: { name: 'Christmas', dot: '#a3182b', top: '#8f1d2c', bottom: '#45070f', ink: '#fff3e2' },
  night:   { name: 'Night',   dot: '#1b2740', top: '#26364f', bottom: '#0d1220', ink: '#f3ecdd' },
  blush:   { name: 'Blush',   dot: '#f2b8c6', top: '#f8dbe2', bottom: '#fdf6f3', ink: '#5b2438' },
  classic: { name: 'Classic', dot: '#e8ddd0', top: '#f4efe9', bottom: '#f4efe9', ink: '#241a1c' }
};
function applyTheme() {
  if (!THEMES[state.theme]) state.theme = 'snow';
  $('#app').dataset.theme = state.theme;
  $('meta[name="theme-color"]').content = THEMES[state.theme].top;
  $('#themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button data-th="${k}" aria-label="${t.name} style" aria-pressed="${k === state.theme}" style="--dot:${t.dot}"></button>`).join('');
  $$('#themes button').forEach(btn => btn.onclick = () => {
    state.theme = btn.dataset.th; state.look.paper = 'cream'; save(); applyTheme(); renderHome(); toast(`${THEMES[state.theme].name} style`);
  });
}
function openSheet(html) {
  closeOverlays();
  $('#sheet').innerHTML = html;
  $('#sheet').classList.remove('wide');
  $('#sheet').scrollTop = 0;
  $('#sheet').hidden = $('#scrim').hidden = false;
}
function closeOverlays() {
  $('#sheet').hidden = $('#card').hidden = $('#scrim').hidden = true;
}
$('#scrim').onclick = closeOverlays;
addEventListener('keydown', e => e.key === 'Escape' && closeOverlays());

let fileDone;
function pickPhoto(cb) { fileDone = cb; $('#file').value = ''; $('#file').click(); }
$('#file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1100 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    fileDone(c.toDataURL('image/jpeg', .85));
  };
  img.onerror = () => toast('This image could not be opened');
  img.src = url;
};

// Converts a pointer position into the tree's viewBox coordinates.
function treePoint(svg, e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: Math.round(p.x), y: Math.round(p.y) };
}
// Keeps ornaments on the foliage.
function onFoliage({ x, y }, tree = state.look.tree) {
  y = Math.max(95, Math.min(390, y));
  const half = halfAt(tree, y) - 8;
  return { x: Math.round(Math.max(180 - half, Math.min(180 + half, x))), y: Math.round(y) };
}

/* ---------- home ---------- */
let placing = null; // day waiting to be hung
const SPOTS = [[180,215],[145,300],[220,285],[185,360],[160,150],[205,165],[110,365],[250,360],[180,270],[125,330],[238,318],[160,240],[210,235],[145,385],[220,388],[180,120]];
const freeSpot = () => {
  const used = Object.values(state.days);
  const s = SPOTS.find(([x, y]) => used.every(u => Math.hypot(u.x - x, u.y - y) > 30)) || SPOTS[used.length % SPOTS.length];
  return onFoliage({ x: s[0], y: s[1] });
};
const hungList = () => Object.entries(state.days).filter(([, d]) => d.hung).map(([day, d]) => ({ day: +day, ...d, ...onFoliage(d) }));

function renderHome() {
  applyPaper($('#home'), state.look.paper);
  renderTitle();
  $('#calMonth').textContent = now.toLocaleString('en', { month: 'long' });
  $('#calDay').textContent = now.getDate();
  Game.renderHud();
  const done = hungList().length;
  $('#countText').textContent = `${done}/31`;

  let plus = '';
  if (placing) {
    const s = freeSpot();
    plus = `<g class="plus" transform="translate(${s.x} ${s.y})"><circle r="17" fill="#fff" opacity=".9"/><path d="M-8 0h16M0 -8v16" stroke="#5c0f1d" stroke-width="2.5"/></g>`;
  }
  $('#homeStage').innerHTML = treeSVG(state.look, hungList(), plus);

  const next = Array.from({ length: OPEN }, (_, i) => i + 1).find(d => !state.days[d]);
  const t = $('#today');
  if (placing) {
    t.innerHTML = `<p class="big">Tap the tree to hang it</p><small>You can drag it later</small>`;
  } else if (next) {
    t.innerHTML = `<small>Day ${next}</small><p class="q">${esc(QUESTIONS[next - 1])}</p>
      <button class="pill" id="answer">${done ? 'Hang an ornament' : 'Hang your first ornament'}</button>`;
    $('#answer').onclick = () => openQuestion(next);
  } else if (OPEN < 31) {
    const nextDate = new Date(SEASON, 11, OPEN + 1);
    const left = Math.max(1, Math.ceil((nextDate - now) / 864e5));
    t.innerHTML = `<p class="big">See you on December ${OPEN + 1}</p><small><em>${left}</em> ${left === 1 ? 'day' : 'days'} to go</small>`;
  } else {
    t.innerHTML = `<p class="big">Your tree is complete</p><button class="pill" id="seeBoard">See your vision board</button>`;
    $('#seeBoard').onclick = () => openBoard('vision');
  }
}

// Tap to hang / view, drag to move.
let drag = null;
$('#homeStage').addEventListener('pointerdown', e => {
  const svg = $('#homeStage svg');
  if (placing) {
    const p = e.target.closest('.plus') ? freeSpot() : onFoliage(treePoint(svg, e));
    Object.assign(state.days[placing], p, { hung: true });
    const day = placing;
    placing = null; save(); renderHome(); toast('Hung on your tree'); Game.hung(day);
    return;
  }
  const g = e.target.closest('.hung:not(.free)');
  if (!g) return;
  drag = { g, svg, day: +g.dataset.day, x: e.clientX, y: e.clientY, moved: false };
  svg.setPointerCapture(e.pointerId);
});
$('#homeStage').addEventListener('pointermove', e => {
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true;
  if (!drag.moved) return;
  drag.p = onFoliage(treePoint(drag.svg, e));
  drag.g.setAttribute('transform', `translate(${drag.p.x - 21} ${drag.p.y - 8}) scale(.94)`);
});
$('#homeStage').addEventListener('pointerup', () => {
  if (!drag) return;
  if (drag.moved) { Object.assign(state.days[drag.day], drag.p); save(); renderHome(); }
  else openCard(drag.day);
  drag = null;
});
$('#homeStage').addEventListener('pointercancel', () => { drag = null; renderHome(); });

/* ---------- question sheet ---------- */
function openQuestion(day) {
  const old = state.days[day];
  const d = { q: old?.q || QUESTIONS[day - 1], a: old?.a || '', photo: old?.photo || null, orn: old?.orn || 'red' };
  openSheet(`
    <div class="head"><span>Day ${day}</span><button class="pill" id="hang">${old?.hung ? 'Save' : 'Hang it'}</button></div>
    <div class="head"><span></span><button id="own">Write my own question</button></div>
    <h3 id="qText">${esc(d.q)}</h3>
    <input type="text" id="qEdit" maxlength="90" aria-label="Your question" hidden>
    <input type="text" id="ans" maxlength="120" placeholder="Your answer (optional)" aria-label="Your answer" value="${esc(d.a)}">
    <div class="choose"><div class="photoBox" id="photoBox"></div>
      <div class="orns" role="radiogroup" aria-label="Ornament">${Object.keys(ORNAMENTS).map(k => `<button data-o="${k}" aria-label="${k}" class="${k === d.orn ? 'on' : ''}">${ornamentSVG(k, state.look.tree)}</button>`).join('')}</div>
    </div>`);
  const photo = () => {
    $('#photoBox').innerHTML = `<button class="photo" id="addPhoto" aria-label="Add a photo">${d.photo ? `<img src="${d.photo}" alt="your photo">` : '＋'}</button>${d.photo ? '<button class="drop" aria-label="Remove photo">✕</button>' : ''}`;
    $('#addPhoto').onclick = () => pickPhoto(src => { d.photo = src; photo(); });
    const x = $('#photoBox .drop');
    if (x) x.onclick = () => { d.photo = null; photo(); };
  };
  photo();
  $('#own').onclick = () => {
    $('#qEdit').hidden = false; $('#qText').hidden = true;
    $('#qEdit').value = d.q; $('#qEdit').focus();
  };
  $$('#sheet .orns button').forEach(b => b.onclick = () => {
    d.orn = b.dataset.o;
    $$('#sheet .orns button').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#hang').onclick = () => {
    d.a = $('#ans').value.trim();
    if (!$('#qEdit').hidden) d.q = $('#qEdit').value.trim() || d.q;
    state.days[day] = { ...old, ...d, x: old?.x ?? freeSpot().x, y: old?.y ?? freeSpot().y, hung: !!old?.hung };
    if (!old?.hung) placing = day;
    save(); closeOverlays(); show('home'); renderHome();
  };
}

function openCard(day) {
  const d = state.days[day];
  closeOverlays();
  $('#card').innerHTML = `<div class="head"><button id="edit" aria-label="Edit">✎</button>${ornamentSVG(d.orn, state.look.tree)}<button id="x" aria-label="Close">✕</button></div>
    <small>Day ${day}</small><small>${esc(d.q)}</small>
    ${d.photo ? `<img src="${d.photo}" alt="your photo">` : ''}${d.a ? `<p class="a">${esc(d.a)}</p>` : ''}
    <button id="takeDown">Take it off the tree</button>`;
  $('#card').hidden = $('#scrim').hidden = false;
  $('#x').onclick = closeOverlays;
  $('#edit').onclick = () => openQuestion(day);
  $('#takeDown').onclick = () => {
    if ((d.a || d.photo) && !confirm('Remove this ornament with its answer and photo?')) return;
    delete state.days[day]; save(); closeOverlays();
    if ($('#board').hidden) renderHome(); else renderDays();
  };
}

/* ---------- decorate ---------- */
let draft, tab = 'tree';
const cap = s => s[0].toUpperCase() + s.slice(1);
const named = o => Object.fromEntries(Object.entries(o).map(([k, name]) => [k, { name }]));
const SETS = { tree: TREES, color: COLORS, lights: LIGHTS, topper: TOPPERS, garland: named(GARLANDS), base: named(BASES), ornaments: ORNAMENTS, paper: PAPERS };
function thumb(k, v) {
  if (tab === 'tree') return `<svg viewBox="20 40 320 440">${treeBody(k, draft.color)}</svg>`;
  if (tab === 'garland' || tab === 'base') return `<svg class="crop ${tab}" preserveAspectRatio="xMidYMid slice" viewBox="${tab === 'base' ? '30 300 300 190' : '95 150 170 150'}">${treeBody('evergreen', draft.color, 'off', '', tab === 'garland' ? k : '', tab === 'base' ? k : '')}</svg>`;
  if (tab === 'lights') return `<svg viewBox="0 0 48 56"><rect x="2" y="6" width="44" height="44" rx="22" fill="#24503a"/>${v.colors.length ? [[16, 22], [32, 28], [20, 38]].map(([x, y], i) => lightArt(v, v.colors[i % v.colors.length], x, y)).join('') : '<path d="M14 18l20 20M34 18l-20 20" stroke="#fff8" stroke-width="3"/>'}</svg>`;
  if (tab === 'topper') return `<svg viewBox="-36 -36 72 72">${v.art || '<path d="M-14 -14L14 14M14 -14L-14 14" stroke="#999" stroke-width="3"/>'}</svg>`;
  if (tab === 'ornaments') return ornamentSVG(k, draft.tree);
  if (v.img) return `<span class="swatch photo-swatch" style="background:url(assets/thumb/${v.place}.jpg) ${v.pos}/cover"></span>`;
  return `<span class="swatch" style="background:${v.bg || v.fill[0]}"></span>`;
}
function renderStage() {
  $('#decorStage').innerHTML = treeSVG(draft, hungList());
}
function renderDecor() {
  applyPaper($('#decor'), draft.paper);
  renderStage();
  $$('#decorTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#glows').hidden = tab !== 'lights' || draft.lights === 'off';
  $('#glows').innerHTML = Object.entries(GLOWS).map(([k, n]) => `<button data-g="${k}" class="${draft.glow === k ? 'on' : ''}">${cap(n)}</button>`).join('');
  $$('#glows button').forEach(b => b.onclick = () => { draft.glow = b.dataset.g; renderDecor(); });
  $('#decorHint').hidden = tab !== 'ornaments';
  const scroll = $('#picker').scrollLeft;
  $('#picker').innerHTML = Object.entries(SETS[tab]).map(([k, v]) => {
    const on = draft[tab] === k;
    const shut = v.place && !state.game.done[v.place] && !state.game.all;
    return `<button data-k="${k}" class="${on ? 'on' : ''} ${shut ? 'shut' : ''}" aria-label="${v.name || k}${shut ? ', locked' : ''}">${thumb(k, v)}${cap(tab === 'ornaments' ? k : v.name)}</button>`;
  }).join('');
  $('#picker').scrollLeft = scroll;
  $$('#picker button').forEach(b => b.onclick = () => {
    if (tab === 'ornaments') {
      if (draft.extras.length >= 40) return toast('The tree is full');
      const n = draft.extras.length, y = 120 + (n * 97) % 260;
      const x = 180 + (((n * 61) % 100) / 50 - 1) * (halfAt(draft.tree, y) - 16);
      draft.extras.push({ orn: b.dataset.k, x: Math.round(x), y });
      return renderStage();
    }
    if (b.classList.contains('shut')) return toast(`Finish “${PAPERS[b.dataset.k].name}” on the journey first`);
    draft[tab] = b.dataset.k; renderDecor();
  });
}
// Free ornaments: drag to move, tap to remove.
let held = null;
const stage = $('#decorStage');
stage.addEventListener('pointerdown', e => {
  const g = e.target.closest('.free');
  if (!g) return;
  held = { g, i: +g.dataset.free, svg: $('#decorStage svg'), x: e.clientX, y: e.clientY, moved: false };
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (!held) return;
  if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 7) held.moved = true;
  if (!held.moved) return;
  held.p = onFoliage(treePoint(held.svg, e), draft.tree);
  held.g.setAttribute('transform', `translate(${held.p.x - 21} ${held.p.y - 8}) scale(.94)`);
});
stage.addEventListener('pointerup', () => {
  if (!held) return;
  if (held.moved) Object.assign(draft.extras[held.i], held.p);
  else draft.extras.splice(held.i, 1);
  held = null; renderStage();
});
stage.addEventListener('pointercancel', () => { held = null; renderStage(); });
$('#openDecor').onclick = () => { placing = null; draft = structuredClone(state.look); tab = 'tree'; show('decor'); renderDecor(); };
$$('#decorTabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; $('#picker').scrollLeft = 0; renderDecor(); });
$('#decorCancel').onclick = () => { show('home'); renderHome(); };
$('#decorSave').onclick = () => { state.look = draft; save(); show('home'); renderHome(); toast('Tree saved ♡'); };

/* ---------- days + vision board ---------- */
const FONTS = ['"Playfair Display", Georgia, serif', 'Outfit, Vazirmatn, sans-serif', '"DM Serif Display", Georgia, serif', 'Fraunces, Georgia, serif', 'Pacifico, cursive'];
const BGS = ['#fffdf8', '#d9c2a3', '#241a1c', '#7a1426', '#6f8368', 'none'];
const inkFor = bg => ['#241a1c', '#7a1426', '#6f8368'].includes(bg) ? '#fff' : '#241a1c';

function openBoard(view) {
  placing = null; closeOverlays(); show('board');
  $$('#boardTabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  $('#daysView').hidden = view !== 'days';
  $('#visionView').hidden = view !== 'vision';
  view === 'days' ? renderDays() : renderCollage();
}
function renderDays() {
  $('#myYear').textContent = `My ${YEAR}`;
  $('#onBoard').textContent = `${Object.keys(state.days).length} of 31 doors opened`;
  $('#daysGrid').innerHTML = Array.from({ length: 31 }, (_, i) => {
    const n = i + 1, d = state.days[n];
    const inner = !d ? n : d.photo ? `<img src="${d.photo}" alt=""><span>${esc(d.a || 'day ' + n)}</span>` : `${ornamentSVG(d.orn, state.look.tree)}${d.a ? `<span>${esc(d.a)}</span>` : ''}`;
    return `<button class="day ${d ? 'done' : ''}" data-d="${n}" aria-label="Day ${n}" ${!d && n > OPEN ? 'disabled' : ''}>${inner}</button>`;
  }).join('');
  $$('.day').forEach(b => b.onclick = () => {
    const n = +b.dataset.d;
    state.days[n]?.hung ? openCard(n) : openQuestion(n);
  });
}

// What each tile shows: a manual pick wins, otherwise the day answers fill in order.
function tileContents() {
  const fill = Object.values(state.days).filter(d => d.photo || d.a).map(d => d.photo ? { photo: d.photo } : { words: d.a });
  return Array.from({ length: state.board.tiles }, (_, i) => state.board.slots[i] || fill[i] || null);
}
// Shared by the on-screen preview and the PNG export.
function layout(W, H) {
  const { tiles, gap, format } = state.board;
  const cols = format === 'phone' ? (tiles < 4 ? 1 : tiles > 10 ? 3 : 2) : (tiles < 5 ? 2 : tiles > 8 ? 4 : 3);
  const rows = Math.ceil(tiles / cols), g = gap * W / 600;
  const h = (H - g * (rows + 1)) / rows;
  return Array.from({ length: tiles }, (_, i) => {
    const r = Math.floor(i / cols), inRow = r === rows - 1 ? tiles - r * cols : cols;
    const w = (W - g * (inRow + 1)) / inRow;
    return { x: g + (i % cols) * (w + g), y: g + r * (h + g), w, h };
  });
}
const boardSize = () => state.board.format === 'phone' ? [1170, 2532] : [2560, 1600];

function renderCollage() {
  const b = state.board, box = $('#canvasWrap'), el = $('#collage');
  $$('#formatSeg button').forEach(x => x.classList.toggle('on', x.dataset.f === b.format));
  $('#tiles').textContent = b.tiles; $('#gap').value = b.gap;
  const [bw, bh] = boardSize();
  const k = Math.min(box.clientWidth / bw, box.clientHeight / bh);
  const W = bw * k, H = bh * k;
  el.style.width = W + 'px'; el.style.height = H + 'px';
  const items = tileContents();
  el.innerHTML = layout(W, H).map((r, i) => {
    const c = items[i];
    return `<div class="tile ${c?.words ? 'words' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="Tile ${i + 1}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px">${c?.photo ? `<img src="${c.photo}" alt="">` : c?.words ? esc(c.words) : '★'}</div>`;
  }).join('') + b.texts.map((t, i) => `<div class="label" data-t="${i}" role="button" tabindex="0" style="left:${t.x * 100}%;top:${t.y * 100}%;font-family:${esc(FONTS[t.font])};font-size:${t.size * W / 100}px;background:${t.bg === 'none' ? 'transparent' : t.bg};color:${inkFor(t.bg)}">${esc(t.text)}</div>`).join('');
}
function changeTile(i) {
  pickPhoto(src => { state.board.slots[i] = { photo: src }; save(); renderCollage(); });
}
let move = null;
const collage = $('#collage');
collage.addEventListener('pointerdown', e => {
  const el = e.target.closest('.tile,.label');
  if (!el) return;
  move = { el, x: e.clientX, y: e.clientY, moved: false };
  collage.setPointerCapture(e.pointerId);
});
collage.addEventListener('pointermove', e => {
  if (!move) return;
  if (Math.hypot(e.clientX - move.x, e.clientY - move.y) > 7) move.moved = true;
  if (!move.moved) return;
  const r = collage.getBoundingClientRect();
  if (move.el.dataset.t !== undefined) {
    const t = state.board.texts[move.el.dataset.t];
    t.x = Math.max(.05, Math.min(.95, (e.clientX - r.left) / r.width));
    t.y = Math.max(.03, Math.min(.97, (e.clientY - r.top) / r.height));
    move.el.style.left = t.x * 100 + '%'; move.el.style.top = t.y * 100 + '%';
  } else {
    move.over = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList.contains('tile'));
    $$('.tile').forEach(x => x.classList.toggle('over', x === move.over && x !== move.el));
  }
});
collage.addEventListener('pointerup', () => {
  if (!move) return;
  const { el, moved, over } = move; move = null;
  if (el.dataset.t !== undefined) return moved ? save() : editText(+el.dataset.t);
  if (!moved) return changeTile(+el.dataset.i);
  if (over && over !== el) {
    const items = tileContents(), a = +el.dataset.i, b = +over.dataset.i;
    [items[a], items[b]] = [items[b], items[a]];
    // Freeze the arrangement so empty tiles stay empty after a swap.
    state.board.slots = items.map(x => x || { empty: true });
    save();
  }
  renderCollage();
});
collage.addEventListener('pointercancel', () => { move = null; renderCollage(); });
collage.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const d = e.target.dataset;
  d.t !== undefined ? editText(+d.t) : changeTile(+d.i);
});

function editText(i) {
  const isNew = i === null;
  const t = isNew ? { text: '', x: .5, y: .3, font: 1, bg: '#fffdf8', size: 7 } : { ...state.board.texts[i] };
  openSheet(`<div class="head"><button id="del">${isNew ? 'Cancel' : 'Delete'}</button><h3 style="margin:0">Your text</h3><button class="pill" id="ok">Done</button></div>
    <input type="text" id="tText" maxlength="28" placeholder="Type here" aria-label="Text" value="${esc(t.text)}">
    <p class="label-row">Font</p><div class="chips" id="fonts">${FONTS.map((f, n) => `<button data-v="${n}" style="font-family:${esc(f)}">Aa</button>`).join('')}</div>
    <p class="label-row">Background</p><div class="chips dots" id="bgs">${BGS.map(c => `<button data-v="${c}" aria-label="${c}" style="background:${c === 'none' ? 'transparent' : c}">${c === 'none' ? '⊘' : ''}</button>`).join('')}</div>
    <p class="label-row">Size</p><input type="range" id="tSize" min="4" max="20" value="${t.size}" aria-label="Size">`);
  const chips = (id, key, parse) => {
    const mark = () => $$(`#${id} button`).forEach(b => b.classList.toggle('on', parse(b.dataset.v) === t[key]));
    $$(`#${id} button`).forEach(b => b.onclick = () => { t[key] = parse(b.dataset.v); mark(); });
    mark();
  };
  chips('fonts', 'font', Number); chips('bgs', 'bg', String);
  $('#del').onclick = () => { if (!isNew) state.board.texts.splice(i, 1); save(); closeOverlays(); renderCollage(); };
  $('#ok').onclick = () => {
    t.text = $('#tText').value.trim(); t.size = +$('#tSize').value;
    if (!t.text) return toast('Type something first');
    isNew ? state.board.texts.push(t) : state.board.texts[i] = t;
    save(); closeOverlays(); renderCollage();
  };
}

/* ---------- export ---------- */
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function wrap(ctx, text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (ctx.measureText(next).width > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}
async function boardCanvas() {
  const [W, H] = boardSize(), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  await Promise.all([...FONTS, '600 40px Outfit'].map(f => document.fonts.load(f.startsWith('600') ? f : '40px ' + f).catch(() => {})));
  x.fillStyle = '#fbf8f3'; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const items = tileContents(), rects = layout(W, H);
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i], it = items[i];
    x.fillStyle = it?.words ? '#f1e0dc' : '#ebe5dc'; x.fillRect(r.x, r.y, r.w, r.h);
    if (it?.photo) {
      const img = await loadImg(it.photo), s = Math.max(r.w / img.width, r.h / img.height);
      const sw = r.w / s, sh = r.h / s;
      x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
    } else if (it?.words) {
      const size = W * .045;
      x.fillStyle = '#241a1c'; x.font = `600 ${size}px ${FONTS[1]}`;
      const lines = wrap(x, it.words, r.w * .85);
      lines.forEach((l, n) => x.fillText(l, r.x + r.w / 2, r.y + r.h / 2 + (n - (lines.length - 1) / 2) * size, r.w * .9));
    } else {
      x.fillStyle = '#c9a652'; x.font = `${W * .05}px serif`; x.fillText('★', r.x + r.w / 2, r.y + r.h / 2);
    }
  }
  for (const t of state.board.texts) {
    const size = t.size * W / 100;
    x.font = `${size}px ${FONTS[t.font]}`;
    const w = x.measureText(t.text).width + size * 1.1, cx = t.x * W, cy = t.y * H;
    if (t.bg !== 'none') { x.fillStyle = t.bg; x.fillRect(cx - w / 2, cy - size * .8, w, size * 1.6); }
    x.fillStyle = inkFor(t.bg); x.fillText(t.text, cx, cy);
  }
  return c;
}
async function exportImage(make, name, share) {
  try {
    const canvas = await make();
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    const file = new File([blob], name, { type: 'image/png' });
    const touch = matchMedia('(pointer: coarse)').matches;
    // On phones the share sheet is how an image reaches Photos.
    if ((share || touch) && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Image downloaded');
  } catch (err) {
    if (err.name !== 'AbortError') toast('Could not create the image');
  }
}

/* ---------- picture of the tree, with the owner's name on top ---------- */
const SIZES = { story: ['Story', 1080, 1920], post: ['Post', 1080, 1350], square: ['Square', 1080, 1080] };
async function treeCanvas(size = 'story', name = state.name) {
  const [, W, H] = SIZES[size];
  const theme = THEMES[state.theme], paper = state.look.paper !== 'cream' && PAPERS[state.look.paper];
  const ink = paper ? (paper.dark ? '#f6efe6' : '#241a1c') : theme.ink;
  const set = FONT_SETS[state.font], family = `${set.display}, Vazirmatn, sans-serif`;
  const title = name.trim() || `My ${YEAR} tree`;
  await Promise.all([`${set.weight} 100px ${set.display}`, `700 100px Vazirmatn`, `500 40px Outfit`].map(f => document.fonts.load(f, title).catch(() => {})));

  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, paper ? paper.bg : theme.top); sky.addColorStop(1, paper ? paper.bg : theme.bottom);
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const white = state.theme === 'snow' && !paper;
  if (white) Sky.paint(x, W, H);
  if (paper?.img) {
    const img = await loadImg(paper.img), k = Math.max(W / img.width, H / img.height);
    const [fx, fy] = paper.pos.split(' ').map(v => parseFloat(v) / 100);
    x.drawImage(img, (W - img.width * k) * fx, (H - img.height * k) * fy, img.width * k, img.height * k);
    const veil = x.createLinearGradient(0, 0, 0, H * .34), tone = paper.dark ? '0,0,0' : '255,255,255';
    veil.addColorStop(0, `rgba(${tone},.62)`); veil.addColorStop(1, `rgba(${tone},0)`);
    x.fillStyle = veil; x.fillRect(0, 0, W, H * .34);
  }
  x.save();
  x.fillStyle = white ? '#d3deee' : '#fff'; x.shadowColor = '#8aa0b8'; x.shadowBlur = 8;
  for (let i = 0; i < 90; i++) {
    x.beginPath(); x.arc(rnd(i + 3) * W, rnd(i + 211) * H, 2 + rnd(i + 57) * 5, 0, 7); x.fill();
  }
  x.restore();

  // The name shrinks to fit one line.
  const top = size === 'story' ? 190 : 135;
  let px = size === 'square' ? 94 : 118;
  x.textAlign = 'center'; x.fillStyle = ink;
  do { x.font = `${set.weight} ${px}px ${family}`; px -= 4; } while (x.measureText(title).width > W - 140 && px > 40);
  x.fillText(title, W / 2, top);
  let below = top + 34;
  if (name.trim()) {
    x.globalAlpha = .7; x.font = `500 38px Outfit, sans-serif`;
    x.fillText(`My ${YEAR} Christmas tree`, W / 2, top + 66); x.globalAlpha = 1;
    below = top + 90;
  }

  const bottom = H - (size === 'story' ? 120 : 40);
  const scale = Math.min((bottom - below) / 490, (W - 60) / 360);
  const tw = Math.round(360 * scale), th = Math.round(490 * scale);
  const svg = treeSVG(state.look, hungList()).replace('<svg class="tree"', `<svg width="${tw}" height="${th}"`);
  x.drawImage(await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), (W - tw) / 2, below + (bottom - below - th) / 2);
  return c;
}

let shot = null, shotRun = 0, shotTimer, shotSize = 'story';
async function refreshShot() {
  const run = ++shotRun;
  try {
    const canvas = await treeCanvas(shotSize);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    if (run !== shotRun || !$('#shot')) return;
    if (shot) URL.revokeObjectURL(shot.url);
    const who = state.name.trim().replace(/[^\p{L}\p{N}]+/gu, '-') || 'my';
    shot = { url: URL.createObjectURL(blob), file: new File([blob], `${who}-tree-${YEAR}.png`, { type: 'image/png' }) };
    $('#shot').src = shot.url;
    $('#dl').disabled = $('#sh').disabled = false;
    $('#sh').hidden = !navigator.canShare?.({ files: [shot.file] });
  } catch {
    toast('Could not create the picture');
  }
}
function openExport() {
  placing = null;
  openSheet(`<div class="head"><h3>Save my tree</h3><button class="round" id="xClose" aria-label="Close">✕</button></div>
    <div class="export">
      <div class="shot"><img id="shot" alt="Preview of your tree picture"></div>
      <div>
        <label class="label-row" for="who">Your name</label>
        <input type="text" id="who" dir="auto" maxlength="24" autocomplete="given-name" placeholder="Write your name (optional)" value="${esc(state.name)}">
        <p class="label-row">Size</p>
        <div class="chips words" id="sizes">${Object.entries(SIZES).map(([k, [n]]) => `<button data-s="${k}" class="${k === shotSize ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="actions"><button class="pill" id="dl" disabled>Download picture</button><button class="pill line" id="sh" disabled hidden>Share</button></div>
        <p class="tip">On a phone you can also press and hold the picture to save it.</p>
      </div>
    </div>`);
  $('#sheet').classList.add('wide');
  $('#xClose').onclick = closeOverlays;
  $('#who').oninput = e => {
    state.name = e.target.value;
    $('#dl').disabled = $('#sh').disabled = true;
    renderTitle();
    clearTimeout(shotTimer);
    shotTimer = setTimeout(() => { save(); refreshShot(); }, 300);
  };
  $$('#sizes button').forEach(b => b.onclick = () => {
    shotSize = b.dataset.s;
    $$('#sizes button').forEach(o => o.classList.toggle('on', o === b));
    $('#dl').disabled = $('#sh').disabled = true;
    refreshShot();
  });
  $('#dl').onclick = () => {
    const a = document.createElement('a');
    a.href = shot.url; a.download = shot.file.name; a.click();
    toast('Picture downloaded');
  };
  $('#sh').onclick = () => navigator.share({ files: [shot.file] }).catch(err => err.name !== 'AbortError' && toast('Sharing did not work'));
  refreshShot();
}
$('#openExport').onclick = openExport;

/* ---------- music: starts on the first touch unless it was switched off ---------- */
const syncMusic = () => {
  $('#music').setAttribute('aria-pressed', Music.playing);
  $('#music').setAttribute('aria-label', Music.playing ? 'Turn music off' : 'Turn music on');
};
function toggleMusic() {
  const on = !Music.playing;
  on ? Music.start() : Music.stop();
  localStorage.music = on ? 'on' : 'off';
  syncMusic();
  toast(on ? 'Music on' : 'Music off');
}
$('#music').onclick = toggleMusic;
const wake = e => {
  if (e.target.closest?.('#music, #mMusic') || localStorage.music === 'off') return;
  Music.start();
  syncMusic();
};
for (const type of ['pointerup', 'touchend', 'keydown']) addEventListener(type, wake, true);

$('#openBoard').onclick = () => openBoard('days');
$('#openJourney').onclick = $('#homeStars').onclick = () => Game.openJourney();
$('#gift').onclick = () => Game.openGift();
$('#journeyClose').onclick = () => { show('home'); renderHome(); };
$('#worldClose').onclick = () => Game.openJourney();
$('#boardClose').onclick = () => { show('home'); renderHome(); };
$$('#boardTabs button').forEach(b => b.onclick = () => openBoard(b.dataset.view));
$$('#formatSeg button').forEach(b => b.onclick = () => { state.board.format = b.dataset.f; save(); renderCollage(); });
const setTiles = n => { state.board.tiles = Math.max(2, Math.min(16, n)); save(); renderCollage(); };
$('#less').onclick = () => setTiles(state.board.tiles - 1);
$('#more').onclick = () => setTiles(state.board.tiles + 1);
$('#gap').oninput = e => { state.board.gap = +e.target.value; renderCollage(); };
$('#gap').onchange = save;
$('#addText').onclick = () => editText(null);
$('#saveBoard').onclick = () => exportImage(boardCanvas, `vision-board-${YEAR}.png`);
$('#shareBoard').onclick = () => exportImage(boardCanvas, `vision-board-${YEAR}.png`, true);
addEventListener('resize', () => !$('#visionView').hidden && !$('#board').hidden && renderCollage());

$('#openMenu').onclick = () => {
  openSheet(`<p class="label-row">Font</p>
    <div class="chips words" id="fontSets">${Object.entries(FONT_SETS).map(([k, f]) => `<button data-f="${k}" class="${k === state.font ? 'on' : ''}" style="font-family:${esc(f.display)};font-weight:${f.weight}">${f.name}</button>`).join('')}</div>
    <div class="menu"><button id="mImg">Save a picture of my tree</button><button id="mMusic">${Music.playing ? 'Turn music off' : 'Turn music on'}</button><button id="mSnow">${localStorage.snow === 'off' ? 'Turn snow on' : 'Turn snow off'}</button><button id="mAll">${state.game.all ? 'Lock the places again' : 'Open all places (preview)'}</button><button id="mReset">Start over…</button></div>`);
  $('#mAll').onclick = () => { state.game.all = !state.game.all; save(); closeOverlays(); toast(state.game.all ? 'Every place is open' : 'Places open with stars again'); };
  $$('#fontSets button').forEach(b => b.onclick = () => {
    state.font = b.dataset.f; save(); applyFont();
    $$('#fontSets button').forEach(o => o.classList.toggle('on', o === b));
  });
  $('#mImg').onclick = openExport;
  $('#mMusic').onclick = () => { toggleMusic(); closeOverlays(); };
  $('#mSnow').onclick = () => { localStorage.snow = localStorage.snow === 'off' ? 'on' : 'off'; closeOverlays(); };
  $('#mReset').onclick = () => {
    if (!confirm('Erase your tree, answers and vision board on this device?')) return;
    const tx = db?.transaction('s', 'readwrite');
    if (!tx) return location.reload();
    tx.objectStore('s').delete(KEY);
    tx.oncomplete = () => location.reload();
  };
};

/* ---------- snow ---------- */
(() => {
  const c = $('#snow'), x = c.getContext('2d');
  const flakes = Array.from({ length: innerWidth > 900 ? 110 : 45 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: .0004 + Math.random() * .0009 }));
  (function frame(t) {
    if (c.width !== c.clientWidth) c.width = c.clientWidth;
    if (c.height !== c.clientHeight) c.height = c.clientHeight;
    x.clearRect(0, 0, c.width, c.height);
    if (localStorage.snow !== 'off' && (!$('#home').hidden || !$('#decor').hidden)) {
      x.fillStyle = state.theme === 'snow' && !PAPERS[state.look.paper]?.img ? '#c8d5eacc' : '#ffffffd9';
      x.shadowColor = '#8aa0b8'; x.shadowBlur = 3;
      for (const f of flakes) {
        f.y = (f.y + f.v) % 1;
        x.beginPath(); x.arc((f.x + Math.sin((t || 0) / 1800 + f.r * 9) * .012) * c.width, f.y * c.height, f.r, 0, 7); x.fill();
      }
    }
    requestAnimationFrame(frame);
  })();
})();

/* ---------- start ---------- */
openDB().then(d => { db = d; return Promise.all([load(), preparePixelOrnaments()]); }).then(() => { Game.ensure(); applyTheme(); applyFont(); renderHome(); setTimeout(() => Sky.mount($('#sky')), 30); });

// A mouse wheel scrolls the horizontal rows on desktop.
for (const id of ['#picker', '#glows', '#decorTabs']) $(id).addEventListener('wheel', e => {
  const row = e.currentTarget;
  if (row.scrollWidth > row.clientWidth + 1 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.currentTarget.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
