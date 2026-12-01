'use strict';
// A local displacement map refracts the complete DOM surface, including text.
(() => {
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const finePointer=matchMedia('(hover: hover) and (pointer: fine)');
 const surface=document.createElement('div');
 surface.className='water-surface';
 [...document.body.children].filter(node=>node.tagName!=='SCRIPT').forEach(node=>surface.append(node));
 document.body.append(surface);
 const namespace='http://www.w3.org/2000/svg';
 const definitions=document.createElementNS(namespace,'svg');
 definitions.setAttribute('aria-hidden','true');
 definitions.setAttribute('width','0');definitions.setAttribute('height','0');
 definitions.style.position='absolute';
 definitions.innerHTML='<defs><filter id="water-refraction" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage id="wave-mask" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="displacement"/><feDisplacementMap in="SourceGraphic" in2="displacement" scale="36" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
 document.body.append(definitions);
 const mask=definitions.querySelector('#wave-mask');
 const mapCanvas=document.createElement('canvas');
 const context=mapCanvas.getContext('2d');
 if(!context)return;
 let pixels;
 function resizeMap(){
  mapCanvas.width=192;
  mapCanvas.height=Math.max(1,Math.round(192*innerHeight/innerWidth));
  pixels=context.createImageData(mapCanvas.width,mapCanvas.height);
 }
 resizeMap();
 let waves=[],frame=0,lastSpawn=0,lastPaint=0,lastX=-999,lastY=-999;
 const enabled=()=>finePointer.matches&&!reduceMotion.matches&&!document.hidden;
 function stop(){
  waves=[];cancelAnimationFrame(frame);frame=0;surface.classList.remove('water-active');
 }
 function render(time){
  if(!enabled()){stop();return;}
  waves=waves.filter(wave=>time-wave.time<1500);
  if(!waves.length){stop();return;}
  if(time-lastPaint>40){
   const waveState=waves.map(wave=>({...wave,age:(time-wave.time)/1500}));
   for(let y=0;y<mapCanvas.height;y++){
    for(let x=0;x<mapCanvas.width;x++){
     const px=(x+.5)*innerWidth/mapCanvas.width,py=(y+.5)*innerHeight/mapCanvas.height;
     let offsetX=0,offsetY=0;
     for(const wave of waveState){
      const dx=px-wave.x,dy=py-wave.y,distance=Math.hypot(dx,dy);
      const front=distance-wave.age*280;
      if(distance<1||Math.abs(front)>95)continue;
      const envelope=Math.exp(-front*front/2200)*(1-wave.age)*(1-wave.age);
      const strength=Math.sin(front*.105)*envelope*62;
      offsetX+=dx/distance*strength;offsetY+=dy/distance*strength;
     }
     const index=(y*mapCanvas.width+x)*4;
     pixels.data[index]=Math.max(0,Math.min(255,127.5+offsetX));
     pixels.data[index+1]=Math.max(0,Math.min(255,127.5+offsetY));
     pixels.data[index+2]=128;pixels.data[index+3]=255;
    }
   }
   context.putImageData(pixels,0,0);
   mask.setAttribute('href',mapCanvas.toDataURL('image/png'));
   surface.classList.add('water-active');lastPaint=time;
  }
  frame=requestAnimationFrame(render);
 }
 window.addEventListener('pointermove',event=>{
  if(!enabled()||event.pointerType==='touch')return;
  const time=performance.now(),distance=Math.hypot(event.clientX-lastX,event.clientY-lastY);
  if(time-lastSpawn<85||distance<7)return;
  lastSpawn=time;lastX=event.clientX;lastY=event.clientY;
  waves.push({x:lastX,y:lastY,time});
  if(waves.length>7)waves.shift();
  if(!frame)frame=requestAnimationFrame(render);
 },{passive:true});
 document.addEventListener('visibilitychange',stop);
 window.addEventListener('resize',()=>{stop();resizeMap();});
 reduceMotion.addEventListener('change',stop);
 finePointer.addEventListener('change',stop);
})();
