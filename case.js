// The project view (Feshi, 2026-12-03: "plain and empty — design it and its motion properly", with a ✕ back to the tunnel).
// It opens as an iris from the picture that was clicked; sections arrive as you scroll; the hero drifts in depth.
export function caseHTML({ p, i, total, next, ni, art, esc, pad2 }) {
  const letters = [...p.title.split(' ')].reduce((out, word) => {
    const spans = [...word].map((c) => `<span style="--i:${out.k++}">${esc(c)}</span>`).join('');
    out.words.push(`<span class="cs-word">${spans}</span>`); return out;
  }, { words: [], k: 0 }).words.join(' ');
  const band = `<span>${esc(p.title)}</span><b>✦</b><span>${esc(p.kind)}</span><b>✦</b>`.repeat(6);
  const step = (n, name, text) => `<section class="cs-step" data-in><span class="cs-num" aria-hidden="true">${n}</span><div><h2>${name}</h2><p>${text}</p></div></section>`;
  const shot = (v, cls) => `<figure class="cs-shot ${cls}" data-in data-tilt><img src="${art(i, v)}" alt="${esc(p.title)} placeholder screen ${v}" loading="lazy"></figure>`;
  return `
  <article class="cs" style="--h:${Math.round(p.hue * 360)}">
    <i class="cs-progress" aria-hidden="true"></i>
    <header class="cs-hero">
      <div class="cs-media"><img src="${art(i, 0)}" alt="${esc(p.title)} placeholder key visual"></div>
      <span class="cs-ghost" aria-hidden="true">${pad2(i + 1)}</span>
      <div class="cs-head">
        <p class="mono cs-kicker">Work ${pad2(i + 1)} / ${pad2(total)}</p>
        <h1 class="cs-title" aria-label="${esc(p.title)}"><span aria-hidden="true">${letters}</span></h1>
        <ul class="cs-chips"><li>${esc(p.kind)}</li><li>${esc(p.role)}</li><li>${esc(p.year)}</li></ul>
      </div>
      <span class="mono cs-down" aria-hidden="true">Scroll the story ↓</span>
    </header>
    <div class="cs-band" aria-hidden="true"><div>${band}</div></div>
    <div class="cs-wrap">
      <p class="cs-note mono" data-in>Placeholder project. Title, images and story will be replaced with Feshi's real case study.</p>
      ${step('01', 'Challenge', 'The problem this project solved goes here: who it was for, and what made it hard.')}
      ${shot(1, 'is-wide')}
      ${step('02', 'Approach', 'Research, key decisions, prototypes and how AI shaped the process.')}
      <div class="cs-pair">${shot(2, '')}${shot(3, 'is-low')}</div>
      ${step('03', 'Outcome', 'What changed for users and the business. Only real, verified results will appear here.')}
    </div>
    <a class="cs-next" href="#/work/${next.slug}" data-sfx data-in>
      <img src="${art(ni, 0)}" alt="" loading="lazy">
      <span class="mono">Next project — ${pad2(ni + 1)}</span><b>${esc(next.title)}</b><i aria-hidden="true">→</i>
    </a>
    <div class="cs-end"><button type="button" class="cs-back" data-close data-sfx>← Back to the tunnel</button></div>
  </article>`;
}

export function bindCase(page, inner, still) {
  const root = inner.querySelector('.cs'); if (!root) return;
  const items = root.querySelectorAll('[data-in]');
  if (still || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { root: page, threshold: .18 });
    items.forEach((el) => io.observe(el));
  }
  const media = root.querySelector('.cs-media'), head = root.querySelector('.cs-head'), bar = root.querySelector('.cs-progress');
  const scroll = () => {
    if (!root.isConnected) { page.removeEventListener('scroll', scroll); return; }
    const y = page.scrollTop, max = Math.max(1, page.scrollHeight - page.clientHeight);
    bar.style.transform = `scaleX(${y / max})`;
    if (!still && y < innerHeight * 1.2) { media.style.transform = `translate3d(0,${y * .35}px,0)`; head.style.transform = `translate3d(0,${y * -.12}px,0)`; head.style.opacity = Math.max(0, 1 - y / (innerHeight * .8)); }
  };
  page.addEventListener('scroll', scroll, { passive: true }); scroll();
  if (!still && matchMedia('(pointer: fine)').matches) root.querySelectorAll('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 6).toFixed(2) + 'deg'); el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 8).toFixed(2) + 'deg'); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}
