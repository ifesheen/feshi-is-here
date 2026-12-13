import { bindImageViewer } from './vendor/image-viewer.js?v=20261213-media-grid-3';
// No animation or autoplay in this semantic alternative.
document.documentElement.classList.add('accessible');
const {projects,featured} = window.REFERENCE_DATA;
const profile = window.PORTFOLIO_PROFILE;
const site = window.PORTFOLIO_SITE;
const localLink = route => site.basePath+route.replace(/^\//,'')+'?motion=off';
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = p => localLink('/projects/'+encodeURIComponent(p.slug));
const route = (location.pathname.startsWith(site.basePath)
  ? '/'+location.pathname.slice(site.basePath.length) : location.pathname).replace(/(.)\/+$/,'$1'); // GitHub Pages adds a closing slash
const current = projects.find(p=>route==='/projects/'+p.slug);
document.title = (current ? current.title+' — ' : route==='/profile' ? 'Profile — ' : route==='/full' ? 'Full index — ' : route==='/newsletter' ? 'Newsletter — ' : '')+site.name;
let content;
if(current){
  content=`<h1>${esc(current.title)}</h1><p>${esc(current.description)}</p><div class="tags">${current.tags.map(t=>`<span>${esc(t.title)}</span>`).join('')}${current.tryUrl?`<a class="${current.tryLabel ? 'is-fun' : ''}" href="${esc(window.PORTFOLIO_GO(current.tryUrl))}" target="_blank" rel="noopener">${esc(current.tryLabel || 'Try it')} ↗</a>`:''}${current.caseUrl?`<a href="${esc(window.PORTFOLIO_GO(current.caseUrl))}" target="_blank" rel="noopener">View case study ↗</a>`:''}</div><div class="project-media">${current.images.map((m,i)=>{const label=m.title||m.alt||current.title+' — project view '+(i+1), description=m.desc?label+' — '+m.desc:label;const pic=m.video&&m.title?`<video src="${esc(m.video)}" poster="${esc(m.src)}" aria-label="${esc(label)}" controls ${m.sound?'':'muted '}playsinline preload="none"></video>`:`<a class="gallery-image-button" href="${esc(m.src)}" data-full-image="${esc(m.src)}" data-image-caption="${esc(description)}" aria-label="View ${esc(label)} full size"><img src="${esc(m.src)}" alt="${esc(label)}" loading="${i?'lazy':'eager'}" decoding="async"><span>View full size ↗</span></a>`;return `<figure>${pic}<figcaption title="${esc(description)}">${esc(label)}</figcaption></figure>`;}).join('')}</div><a href="${link(featured[(featured.findIndex(p=>p.slug===current.slug)+1)%featured.length])}">Next project →</a>`;
}else if(route==='/full'){
  content='<h1>Full index</h1><div class="index-links">'+projects.map(p=>`<a href="${link(p)}">${esc(p.title)}</a>`).join('')+'</div>';
}else if(route==='/profile'){
  content=`<h1>${esc(profile.name)}</h1><p>${esc(profile.about)}</p><nav class="tags" aria-label="Contact">${profile.links.map(l=>`<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}<a href="mailto:${esc(profile.email)}">Email</a></nav>`;
}else if(route==='/newsletter'){
  content='<h1>Newsletter</h1><p>An occasional newsletter with insights and thoughts from a design engineer, drawn from over a decade of freelancing.</p><p role="status">This local reference does not collect email addresses. Newsletter signup is not connected.</p>';
}else if(route!=='/'&&route!=='/index.html'){
  content=`<h1>Page not found</h1><a href="${localLink('/')}">Return to featured work</a>`;
}else{
  content='<h1 class="sr-only">Featured work</h1><div class="work-grid">'+featured.map((p,i)=>`<a href="${link(p)}"><img src="${esc(p.src)}" width="${p.width}" height="${p.height}" alt="${esc(p.title)} project preview" loading="${i<2?'eager':'lazy'}"><span>${esc(p.title)} ↗</span></a>`).join('')+'</div>';
}
document.getElementById('__nuxt').innerHTML=`<header><a href="${localLink('/')}">${esc(site.name)}</a><a href="${localLink('/profile')}">PROFILE</a></header><main id="content">${content}</main><footer><nav aria-label="Project views"><a href="${localLink('/')}">FEATURED</a><a href="${localLink('/full')}">FULL</a></nav><a href="${localLink('/newsletter')}">NEWSLETTER</a></footer>`;
document.querySelector('.local-skip').href='#content';
document.querySelector('.local-skip').textContent='Skip to content';

bindImageViewer(document.getElementById('content'), document.documentElement);
