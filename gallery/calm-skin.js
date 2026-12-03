// Calm view, dressed like the rest of the site (Feshi, 2026-11-30: "Calm must not turn plain or change the font").
// Still a no-WebGL, no-autoplay view: only the header is swapped for the site's own glass header and a way back to
// the tunnel is added; everything else is CSS (works.css, html.accessible). Runs after accessible.js.
const site = '../';
const base = (window.PORTFOLIO_SITE && window.PORTFOLIO_SITE.basePath) || '/feshi-is-here/';
const old = document.querySelector('#__nuxt > header');
if (old) {
  const head = document.createElement('header'); head.className = 'orb-head calm-head';
  head.innerHTML = `<a class="orb-brand" href="${site}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff4fa8" d="M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z"/></svg><span>Feshi is here</span></a>
    <nav class="orb-nav" aria-label="Main"><a href="${site}">Tunnel</a><a href="${base}?motion=off" aria-current="page">Works</a><a href="${site}#/about">About</a><a href="${site}#/contact">Contact</a></nav>
    <a class="orb-talk" href="${site}#/contact">Let’s talk <span aria-hidden="true">↗</span></a>`;
  old.replaceWith(head);
}
const grid = document.querySelector('.work-grid');
if (grid) {
  const intro = document.createElement('div'); intro.className = 'calm-intro';
  intro.innerHTML = '<p class="calm-kicker">Selected works <span>/ placeholders</span></p><p class="calm-lede">The same work, <em>calm</em>: no motion, no sound.</p>';
  grid.before(intro);
}
document.documentElement.classList.add('calm-skin');
