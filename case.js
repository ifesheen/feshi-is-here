import { bindImageViewer } from './vendor/image-viewer.js?v=20261213-media-grid-3';
// The project view (Feshi, 2026-12-03: "plain and empty — design it and its motion properly", with a ✕ back to the tunnel).
// It opens as an iris from the picture that was clicked; sections arrive as you scroll; the hero drifts in depth.
export function caseHTML({ p, i, total, next, ni, esc, pad2 }) {
  const letters = [...p.title.split(' ')].reduce((out, word) => {
    const spans = [...word].map((c) => `<span style="--i:${out.k++}">${esc(c)}</span>`).join('');
    out.words.push(`<span class="cs-word">${spans}</span>`); return out;
  }, { words: [], k: 0 }).words.join(' ');
  const band = `<span>${esc(p.title)}</span><b>✦</b><span>${esc(p.kind)}</span><b>✦</b>`.repeat(6);
  const step = ([name, text], n) => `<section class="cs-step" data-in><h2><span class="cs-num" aria-hidden="true">${pad2(n + 1)}</span>${esc(name)}</h2><p>${esc(text)}</p></section>`;
  const hero = p.hero || p.videos[0]; // the moving background
  const mocks = p.mockups || [];
  const films = p.videos.map((v) => `<figure class="cs-film cs-media-card" data-in><video src="${esc(v.src)}" poster="${esc(v.poster)}" aria-label="${esc(v.label)}" controls playsinline preload="none"></video><figcaption class="mono" title="${esc(v.label)}">${esc(v.label)}</figcaption></figure>`).join('');
  const pics = (list, cls) => `<div class="${cls} cs-media-grid">${list.map((m) => `<figure class="cs-media-card" data-in><button type="button" class="cs-image-button" data-full-image="${esc(m.src)}" data-image-caption="${esc(m.alt)}" aria-label="View ${esc(m.alt)} full size"><img src="${esc(m.src)}" alt="${esc(m.alt)}" loading="lazy" decoding="async"><span class="cs-image-hint">View full size <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg></span></button><figcaption class="mono" title="${esc(m.alt)}">${esc(m.alt)}</figcaption></figure>`).join('')}</div>`;
  const links = p.links.map(([label, url], k) => `<a class="cs-link${k ? '' : ' is-key'}${p.slug === 'magical-keyboard' && k === 0 ? ' is-fun' : ''}" href="${url}" target="_blank" rel="noopener" data-sfx>${esc(label)} <span aria-hidden="true">↗</span></a>`).join('');
  return `
  <article class="cs${p.slug === 'visual-lab' ? ' cs-visual' : ''}" style="--h:${Math.round(p.hue * 360)}">
    <i class="cs-progress" aria-hidden="true"></i>
    <header class="cs-hero">
      <div class="cs-media">${hero
        ? `<video src="${hero.src}" poster="${hero.poster}" aria-label="${esc(p.title)}" muted loop playsinline preload="metadata"></video>`
        : `<img src="${p.art || p.cover}" alt="${esc(p.title)}">`}</div>
      <span class="cs-ghost" aria-hidden="true">${pad2(i + 1)}</span>
      <div class="cs-head">
        <p class="mono cs-kicker">Work ${pad2(i + 1)} / ${pad2(total)}</p>
        <h1 class="cs-title" aria-label="${esc(p.title)}"><span aria-hidden="true">${letters}</span></h1>
        <ul class="cs-chips">${[p.kind, p.role, p.year, 'Designer: Feshi Shahrabi'].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      </div>
      <span class="mono cs-down" aria-hidden="true">Scroll the story ↓</span>
    </header>
    <div class="cs-band" aria-hidden="true"><div>${band}</div></div>
    <div class="cs-wrap">
      <p class="cs-summary" data-in>${esc(p.summary)}</p>
      ${links ? `<div class="cs-links" data-in>${links}</div>` : ''}
      ${p.steps.length ? `<div class="cs-steps">${p.steps.map(step).join('')}</div>` : ''}
      ${films ? `<h2 class="cs-h" data-in>Motion</h2><div class="cs-films cs-media-grid">${films}</div>` : ''}
      ${mocks.length ? `<h2 class="cs-h" data-in>Mockups</h2>${pics(mocks, 'cs-slides cs-mocks')}` : ''}
      ${p.media.length ? `<h2 class="cs-h" data-in>${p.slug === 'visual-lab' ? 'Gallery' : 'Screens'}</h2>${pics(p.media, 'cs-grid')}` : ''}
      ${p.slides ? `<h2 class="cs-h" data-in>Case study</h2>${pics(p.slides, 'cs-slides')}` : ''}
    </div>
    <a class="cs-next" href="#/work/${next.slug}" data-sfx data-in>
      <img src="${next.art || next.cover}" alt="" loading="lazy">
      <span class="mono">Next project — ${pad2(ni + 1)}</span><b>${esc(next.title)}</b><i aria-hidden="true">→</i>
    </a>
    <div class="cs-end"><button type="button" class="cs-back" data-close data-sfx>← Back to the tunnel</button></div>
  </article>`;
}

export function bindCase(page, inner, still) {
  const root = inner.querySelector('.cs'); if (!root) return;
  bindImageViewer(root, page);
  const items = root.querySelectorAll('[data-in]');
  if (still || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { root: page, threshold: .06 });
    items.forEach((el) => io.observe(el));
  }
  const loop = root.querySelector('.cs-media video'); // the moving background; stays a still poster in Calm / reduced motion
  if (loop && !still) { loop.muted = true; loop.play().catch(() => { /* the poster stays */ }); }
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
