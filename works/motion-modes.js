// A single controller shares the existing renderer's clock: no second render loop.
// Sparkle Tunnel works gallery: Orb first; Bulge, Drum and Shatter removed (2026-11-28); Waves merged into Orb
// as its surface motion (2026-11-29), so a saved 'waves' choice falls back to Orb.
export const MOTION_MODES = [
  {id:'orb', label:'Orb', shader:0, description:'Every project on a glass sphere you can turn'},
  {id:'stretch', label:'Stretch', shader:1, description:'Elastic cards that stretch with your movement'},
  {id:'dust', label:'Dust', shader:5, description:'Images dissolve into a fine field of particles'},
  {id:'calm', label:'Calm', shader:0, description:'A simple project grid without zoom or spatial motion'}
];
const STORAGE_KEY = 'feshi.works-motion.v2';
const valid = id => MOTION_MODES.some(mode=>mode.id===id);

export function resolveMotionMode({requested, saved, reduced=false, motionOff=false}={}) {
  if (reduced || motionOff) return 'calm';
  return valid(requested) ? requested : valid(saved) ? saved : 'orb';
}

// The original backdrop is one opaque colour and the floor carries a checker grid. For the Sparkle Tunnel
// the backdrop becomes the tunnel's silver light streaks (a little pink) and the floor keeps only its dark wet sheen.
const BACKDROP_FRAG=`
uniform vec3 u_c0; uniform float u_t; uniform float u_aspect;
varying vec2 vUv;
float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  vec2 p = (vUv - vec2(.5, .58)) * vec2(u_aspect, 1.);
  float r = length(p), a = atan(p.y, p.x);
  float n = 240., u = (a / 6.28318 + .5) * n, id = floor(u), fa = fract(u) - .5;
  float ph = fract(h(id + 7.) - u_t * (.08 + h(id) * .22));
  float pos = .08 + ph * 1.3, len = .025 + h(id + 3.) * .06;
  float streak = smoothstep(len, 0., abs(r - pos)) * smoothstep(.22, 0., abs(fa)) * step(.55, h(id + 11.));
  vec3 tint = mix(vec3(.83, .84, .9), vec3(1., .31, .66), step(.86, h(id + 5.))); // mostly silver, a little pink
  vec3 col = u_c0 + tint * streak * (.1 + r * .5);
  col += vec3(.035, .03, .045) * exp(-r * r * 2.5);
  gl_FragColor = vec4(col, 1.);
}`;
function tunnelBackdrop(renderer) {
  const sky=renderer.sky?.material, ground=renderer.ground?.material;
  if(sky && !sky.userData.tunnel) {
    sky.userData.tunnel=true;
    sky.uniforms.u_t={value:0}; sky.uniforms.u_aspect={value:1};
    sky.fragmentShader=BACKDROP_FRAG; sky.needsUpdate=true;
  }
  if(sky?.uniforms.u_t) { sky.uniforms.u_t.value=performance.now()/1000; sky.uniforms.u_aspect.value=innerWidth/Math.max(1,innerHeight); }
  if(ground?.uniforms?.u_grid) { ground.uniforms.u_grid.value=0; if(ground.uniforms.u_reflA) ground.uniforms.u_reflA.value=0; }
}

export function initMotionModes() {
  const bar=document.getElementById('motion-switcher');
  const status=document.getElementById('motion-status');
  const buttons=[...bar.querySelectorAll('button[data-motion-mode]')];
  const query=new URLSearchParams(location.search);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Feshi (2026-12-02): the gallery always opens on Orb; a view chosen earlier is no longer restored (?style=… still works)
  const saved=undefined;
  let mode=resolveMotionMode({requested:query.get('style'),saved,reduced:reduced.matches,motionOff:query.get('motion')==='off'});
  const accessibleAtBoot=mode==='calm';
  const pointer={x:-1,y:-1,speed:0,controls:false};
  let pointerTime=0;

  function updateControls(announce=false) {
    const selected=MOTION_MODES.find(item=>item.id===mode);
    document.documentElement.dataset.galleryMotion=mode;
    bar.dataset.active=mode;
    for(const button of buttons) {
      const active=button.dataset.motionMode===mode;
      button.setAttribute('aria-pressed',String(active));
      button.tabIndex=active?0:-1;
      button.disabled=reduced.matches && button.dataset.motionMode!=='calm';
    }
    if(announce) status.textContent=selected.label+': '+selected.description;
  }

  function choose(next, keyboard=false) {
    if(!valid(next) || (reduced.matches && next!=='calm')) return;
    const previous=mode;
    mode=next;
    try {localStorage.setItem(STORAGE_KEY,mode);} catch {}
    updateControls(true);
    const url=new URL(location.href);
    url.searchParams.delete('motion');
    url.searchParams.set('style',mode);
    if((mode==='calm')!==accessibleAtBoot) {
      // The calm view does not mount WebGL, videos, or a continuous render loop.
      location.replace(url.href);
      return;
    }
    history.replaceState(null,'',url);
    if(previous!==mode && !keyboard) buttons.find(button=>button.dataset.motionMode===mode)?.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  bar.addEventListener('click',event=>{
    const button=event.target.closest('button[data-motion-mode]');
    if(button && !button.disabled) choose(button.dataset.motionMode);
  });
  bar.addEventListener('keydown',event=>{
    const enabled=buttons.filter(button=>!button.disabled);
    const index=enabled.indexOf(document.activeElement);
    if(index<0 || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?enabled.length-1:(index+(event.key==='ArrowRight'?1:-1)+enabled.length)%enabled.length;
    enabled[next].focus();
    choose(enabled[next].dataset.motionMode,true);
  });
  // Do not let a click or wheel inside the chooser start a gallery drag/scroll.
  for(const eventName of ['pointerdown','wheel']) bar.addEventListener(eventName,event=>event.stopPropagation());
  window.addEventListener('pointermove',event=>{
    const now=performance.now();
    const dt=Math.max(16,now-pointerTime);
    pointer.speed=Math.min(1,Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)/dt/2);
    pointer.x=event.clientX;
    pointer.y=event.clientY;
    pointer.controls=!!event.target.closest?.('#motion-switcher');
    pointerTime=now;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer.x=-1;pointer.y=-1;pointer.speed=0;});

  // Keep the selector out of the Profile/Newsletter overlays and input focus.
  const overlayObserver=new MutationObserver(()=>{
    bar.hidden=!!document.querySelector('#__nuxt button[aria-expanded="true"]');
  });
  overlayObserver.observe(document.getElementById('__nuxt'),{subtree:true,attributes:true,attributeFilter:['aria-expanded']});
  updateControls();

  const controller={
    get mode(){return mode;},
    get accessible(){return accessibleAtBoot;},
    frame(renderer,delta) {
      tunnelBackdrop(renderer);
      const index=MOTION_MODES.find(item=>item.id===mode).shader;
      const dt=Math.min(Math.max(delta||1/60,0),0.1);
      const post=renderer.core.post?.u;
      if((index>0 || pointer.controls) && post?.u_ballA) post.u_ballA.value=0;
      const meshes=renderer.cards.map(card=>({mesh:card.mesh,el:card.el}));
      if(renderer.rail?.mesh) meshes.push({mesh:renderer.rail.mesh,el:null});
      for(const {mesh,el} of meshes) {
        const uniforms=mesh?.material?.uniforms;
        if(!uniforms?.u_galleryMode) continue;
        uniforms.u_galleryMode.value=index;
        if(!index) {uniforms.u_galleryEnergy.value=0;continue;}
        const rect=el?.isConnected?(el._vrect || el.getBoundingClientRect()):null;
        const inside=rect && !pointer.controls && pointer.x>=rect.left && pointer.x<=rect.left+rect.width && pointer.y>=rect.top && pointer.y<=rect.top+rect.height;
        const target=Math.min(1,0.14+(inside?0.68:0)+Math.abs(renderer.vel||0)*0.35+pointer.speed*0.12);
        const current=uniforms.u_galleryEnergy.value;
        uniforms.u_galleryEnergy.value=current+(target-current)*(1-Math.exp(-10*dt));
        uniforms.u_galleryTime.value=renderer.clock;
        uniforms.u_galleryPointer.value.set(inside?(pointer.x-rect.left)/rect.width:0.5,inside?1-(pointer.y-rect.top)/rect.height:0.5);
        // Alternate modes replace the original hover dent / water magnifier.
        uniforms.u_hover.value=0;
      }
      pointer.speed*=Math.exp(-8*dt);
    }
  };
  window.PORTFOLIO_MOTION=controller;
  return controller;
}
