// A project card plays that project's short silent loop under its title while the mouse is on it (touch: while the
// tunnel rests on it) (Feshi, 2026-12-07). One video element, painted into the card's own canvas texture at the
// film's own 24 frames a second, not on every screen refresh; the still comes back on leaving.
import { titleOver } from './art.js?v=20261217-yalda';

export function cardMotion(projects, canvases, scene) {
  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' });
  video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none'; // iOS only plays what is in the page
  document.body.appendChild(video);
  const stills = new Map();
  let on = -1, shown = 0, since = 0;
  const refresh = (i) => { scene.panels[i].material.uniforms.uTex.value.needsUpdate = true; };

  return function update(i, dt) {
    if (i !== on) {
      if (on >= 0 && stills.has(on)) { canvases[on].getContext('2d').drawImage(stills.get(on), 0, 0); refresh(on); }
      video.pause(); on = i; shown = 0; since = 1;
      if (i < 0 || !projects[i].loop) return;
      if (!stills.has(i)) { const c = document.createElement('canvas'); c.width = canvases[i].width; c.height = canvases[i].height; c.getContext('2d').drawImage(canvases[i], 0, 0); stills.set(i, c); }
      video.src = projects[i].loop;
      video.play().catch(() => { /* the still stays */ });
    }
    if (on < 0 || video.readyState < 2 || video.paused || !video.videoWidth) return;
    since += dt;
    if (since < 1 / 25) return;
    shown = Math.min(1, shown + Math.min(since, .06) * 3.5); // cross-fade from the still
    since = 0;
    const c = canvases[on], g = c.getContext('2d'), w = c.width, h = c.height;
    const k = Math.max(w / video.videoWidth, h / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k;
    g.drawImage(stills.get(on), 0, 0);
    g.globalAlpha = shown; g.drawImage(video, (w - vw) / 2, (h - vh) / 2, vw, vh); g.globalAlpha = 1;
    titleOver(g, w, h, projects[on]);
    refresh(on);
  };
}
