// Local integration. The exact public WebGL renderer is preserved in _nuxt/.
const loadingNote = document.getElementById('loading-note');
const loadingObserver = new MutationObserver(() => {
  if (document.querySelector('#__nuxt main') && !document.querySelector('#__nuxt .z-40.inset-0.items-center.justify-center, #__nuxt .z-99.inset-0.bg-black')) {
    loadingNote?.remove();
    loadingObserver.disconnect();
  }
});
loadingObserver.observe(document.getElementById('__nuxt'), {childList:true, subtree:true});
const loadJSON = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Portfolio content could not be loaded: '+path);
  return response.json();
};
[window.REFERENCE_DATA,window.PORTFOLIO_PROFILE,window.PORTFOLIO_SITE] = await Promise.all([
  loadJSON('content.json'),loadJSON('profile.json'),loadJSON('site.json')
]);
const site = window.PORTFOLIO_SITE;
site.basePath = (location.pathname.match(/^(.*\/gallery\/)/) || [0, location.pathname.replace(/[^/]*$/, '')])[1]; // the gallery's own folder, under any address
// "Try it" / "View case study" pages that live in the tunnel site are written relative to it (Feshi, 2026-12-08)
const home = '../';
window.PORTFOLIO_GO = (url) => new URL(url, new URL(home, document.baseURI)).href;
// full addresses from the start; every project is featured (it has its own page), so `link` (the bundle's
// unlabelled arrow pill) is dropped and the two named buttons below take its place
for (const p of [...window.REFERENCE_DATA.projects, ...window.REFERENCE_DATA.featured]) {
  for (const k of ['link', 'tryUrl', 'caseUrl']) if (p[k]) p[k] = window.PORTFOLIO_GO(p[k]);
  if (p.featured) p.link = null;
}
// "Try it" / "View case study" under the text of a Dust / Stretch project page
const projectActions = () => {
  if (document.documentElement.dataset.galleryMotion === 'calm') return; // Calm prints its own two links
  const slug = location.pathname.match(/\/projects\/([\w-]+)/)?.[1];
  const project = window.REFERENCE_DATA.projects.find(p => p.slug === slug);
  const title = project && [...document.querySelectorAll('#__nuxt h1')].find(h => h.textContent.trim() === project.title);
  for (const old of document.querySelectorAll('.work-actions')) if (!title || old.dataset.slug !== slug || old.parentElement !== title.parentElement) old.remove();
  if (!title || title.parentElement.querySelector(':scope > .work-actions')) return;
  const links = [[project.tryLabel || 'Try it', project.tryUrl], ['View case study', project.caseUrl]].filter(([, url]) => url);
  if (!links.length) return;
  const row = document.createElement('div'); row.className = 'work-actions'; row.dataset.slug = slug;
  for (const [text, url] of links) {
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = text; if (project.tryLabel && url === project.tryUrl) a.classList.add('is-fun'); row.append(a);
  }
  title.nextElementSibling ? title.nextElementSibling.after(row) : title.after(row);
};
new MutationObserver(projectActions).observe(document.getElementById('__nuxt'), {childList:true, subtree:true});
// the Dust / Orb / Stretch / Calm chooser belongs to the gallery itself, not on top of an opened project,
// the index or the profile (Feshi, 2026-12-08)
const trim = (path) => path.replace(/\/+$/, '');
const placeChooser = () => document.documentElement.classList.toggle('off-gallery', trim(location.pathname) !== trim(site.basePath));
new MutationObserver(placeChooser).observe(document.body, {childList:true, subtree:true});
addEventListener('popstate', placeChooser);
placeChooser();
Object.assign(window.REFERENCE_DATA.site.seo, {
  siteName: site.name,
  titleSuffix: ' — '+site.name,
  fallbackSeo: {title: site.name, description: site.description, twitterCard: 'summary', image: null}
});
document.title = site.name;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const {initMotionModes} = await import('./motion-modes.js');
const motion=initMotionModes();
const onHome = location.pathname.replace(/\/$/, '') === site.basePath.replace(/\/$/, '');
const query = new URLSearchParams(location.search);
if (false) { // works gallery: no intro or story here (the Sparkle Tunnel has its own opening)
  let how = query.get('story') === '1' ? 'story' : 'skip';
  if (how !== 'story') {
    try {
      const {runIntro} = await import('/intro.js');
      fetch('/_nuxt/DZyj3ghP.js').catch(() => {}); // warm the gallery runtime while the intro plays
      how = await runIntro();
    } catch (error) { console.warn('Intro skipped.', error); }
  }
  if (how === 'story') {
    try {
      const {runStory} = await import('/story.js');
      fetch('/_nuxt/DZyj3ghP.js').catch(() => {});
      await runStory();
    } catch (error) { console.warn('Story skipped.', error); }
  }
}
if (!motion.accessible) {
  const { initSphereView } = await import('./sphere-view.js?v=20261213-media-grid-3');
  initSphereView({ projects: window.REFERENCE_DATA.projects, basePath: site.basePath });
  // a way back into the tunnel
  const back = document.createElement('a'); back.className = 'works-back'; back.href = '../'; // local two ports, or one public address
  back.textContent = '← Back to the tunnel';
  document.body.appendChild(back);
}
if (motion.accessible) {
  await import('./accessible.js?v=20261213-media-grid-3');
  await import('./calm-skin.js'); // the Calm view keeps the site's look (header, font, colours)
} else {
  window.__NUXT__ = {config: {
    public: {siteUrl: location.origin+site.basePath.replace(/\/$/, '')},
    app: {baseURL:site.basePath, buildId:'dae78082-791f-45e5-83d8-7af79c012859', buildAssetsDir:'/_nuxt/', cdnURL:''}
  }};
  try { await import('./_nuxt/DZyj3ghP.js'); }
  catch (error) {
    console.error('WebGL view unavailable; showing the accessible portfolio.',error);
    await import('./accessible.js?v=20261213-media-grid-3');
  }
}
reduced.addEventListener('change',()=>location.reload());
