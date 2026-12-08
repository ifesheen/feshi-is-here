// Clickable prototype of the design screens: window.PROTO = { w, h, start, screens }.
// screen = { img, h?, nav?, auto?: [ms, to], spots: [[x, y, w, h, to, label]], navSpots: [[...]] } in screen pixels.
// A tall screen scrolls; its bottom `nav` pixels stay pinned. navSpots are measured from the top of the nav.
const P = window.PROTO, screen = document.getElementById('screen'), body = document.getElementById('body'), navEl = document.getElementById('nav');
const back = document.getElementById('back');
let current = null, timer = 0;
const trail = [];
screen.style.setProperty('--ratio', P.w / P.h);

const spot = ([x, y, w, h, to, label], height) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'spot'; b.setAttribute('aria-label', label);
  b.style.cssText = `left:${x / P.w * 100}%;top:${y / height * 100}%;width:${w / P.w * 100}%;height:${h / height * 100}%`;
  b.addEventListener('click', (e) => { e.stopPropagation(); go(to); });
  return b;
};

function go(id, remember = true) {
  clearTimeout(timer);
  const s = P.screens[id], full = s.h || P.h, nav = s.nav || 0, inner = full - nav;
  if (remember && current && !P.screens[current].auto) trail.push(current);
  current = id;
  const img = new Image(); img.src = s.img; img.alt = '';
  const page = document.createElement('div'); page.className = 'page'; page.style.aspectRatio = `${P.w} / ${inner}`;
  page.append(img, ...(s.spots || []).map((p) => spot(p, inner)));
  body.replaceChildren(page); body.scrollTop = 0;
  body.classList.toggle('scrolls', inner > P.h - nav + 1);
  body.style.height = `${(P.h - nav) / P.h * 100}%`;
  navEl.hidden = !nav;
  if (nav) {
    const strip = document.createElement('div'); strip.className = 'strip'; strip.style.aspectRatio = `${P.w} / ${nav}`;
    const part = new Image(); part.src = s.img; part.alt = '';
    strip.append(part, ...(s.navSpots || []).map((p) => spot(p, nav)));
    navEl.replaceChildren(strip);
  }
  back.disabled = !trail.length;
  if (s.auto) timer = setTimeout(() => go(s.auto[1]), s.auto[0]);
}

// a tap outside the buttons shows where they are
screen.addEventListener('click', () => {
  screen.classList.remove('hint'); void screen.offsetWidth; screen.classList.add('hint');
});
back.addEventListener('click', () => { if (trail.length) go(trail.pop(), false); });
document.getElementById('restart').addEventListener('click', () => { trail.length = 0; current = null; go(P.start); });
Object.values(P.screens).forEach((s) => { new Image().src = s.img; }); // the next screen is there when tapped
go(P.start);
