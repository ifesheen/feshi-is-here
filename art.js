// Generated placeholder artwork (no external images). Clearly labelled PLACEHOLDER.

function hsl(h, s, l, a = 1) { return `hsla(${(h * 360) % 360}, ${s}%, ${l}%, ${a})`; }
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// the title along the bottom of a card (also drawn over the card's moving loop)
export function titleOver(g, w, h, project) {
  const fade = g.createLinearGradient(0, h * .6, 0, h); fade.addColorStop(0, 'rgba(6,4,8,0)'); fade.addColorStop(1, 'rgba(6,4,8,.88)'); g.fillStyle = fade; g.fillRect(0, h * .6, w, h * .4);
  g.fillStyle = '#fff'; g.font = `800 ${Math.round(h * .085)}px Unbounded, Arial Black, sans-serif`; g.fillText((project.cardTitle || project.title).split(' · ')[0].toUpperCase(), w * .05, h * .92);
}
export function drawProjectArt(project, index, variant = 0, w = 1024, h = 640, clean = false) {
  if (project.image) { // Feshi's own cover, with the title set along the bottom
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), m = project.image;
    const k = Math.max(w / m.width, h / m.height); g.drawImage(m, (w - m.width * k) / 2, (h - m.height * k) / 2, m.width * k, m.height * k);
    titleOver(g, w, h, project);
    return c;
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const r = rng(index * 31 + variant * 7 + 3);
  const hue = project.hue + variant * 0.04;

  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, hsl(hue, 70, 6));
  bg.addColorStop(1, hsl(hue + 0.12, 60, 12));
  g.fillStyle = bg; g.fillRect(0, 0, w, h);

  // perspective floor grid
  g.save();
  g.strokeStyle = hsl(hue, 100, 65, 0.35); g.lineWidth = 1;
  const hz = h * (0.55 + r() * 0.1);
  for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(w / 2 + i * 12, hz); g.lineTo(w / 2 + i * 120, h); g.stroke(); }
  for (let j = 0; j < 14; j++) { const y = hz + Math.pow(j / 14, 2) * (h - hz); g.globalAlpha = j / 14; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();

  // glowing orbs / rings
  const kind = (index + variant) % 3;
  const cx = w * (0.35 + r() * 0.3), cy = hz - h * 0.12;
  const orb = g.createRadialGradient(cx, cy, 0, cx, cy, h * 0.45);
  orb.addColorStop(0, hsl(hue + 0.05, 100, 75, 0.95));
  orb.addColorStop(0.25, hsl(hue, 100, 55, 0.5));
  orb.addColorStop(1, 'transparent');
  g.fillStyle = orb; g.fillRect(0, 0, w, h);
  g.lineWidth = 2;
  if (kind === 0) {
    for (let k = 0; k < 6; k++) { g.strokeStyle = hsl(hue + k * 0.03, 100, 70, 0.6 - k * 0.08); g.beginPath(); g.ellipse(cx, cy, 60 + k * 34, 18 + k * 10, -0.2, 0, Math.PI * 2); g.stroke(); }
  } else if (kind === 1) {
    for (let k = 0; k < 9; k++) { g.fillStyle = hsl(hue + 0.1, 100, 70, 0.08 + k * 0.03); const s = 40 + k * 26; g.fillRect(cx - s / 2 + k * 10, cy - s / 2, s, s * 0.6); }
  } else {
    g.strokeStyle = hsl(hue + 0.15, 100, 70, 0.7);
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (80 + r() * 160), cy + Math.sin(a) * (40 + r() * 80)); g.stroke(); }
  }

  // UI frame mock (product-design flavour)
  g.strokeStyle = 'rgba(232,244,255,.5)'; g.lineWidth = 1.5;
  const fx = w * 0.62, fy = h * 0.16, fw = w * 0.26, fh = h * 0.58;
  g.fillStyle = 'rgba(5,8,20,.6)'; g.fillRect(fx, fy, fw, fh); g.strokeRect(fx, fy, fw, fh);
  g.fillStyle = hsl(hue, 100, 65, 0.85); g.fillRect(fx + 14, fy + 16, fw * 0.4, 6);
  g.fillStyle = 'rgba(232,244,255,.25)';
  for (let k = 0; k < 6; k++) g.fillRect(fx + 14, fy + 44 + k * 26, fw - 28 - r() * 60, 8);
  g.fillStyle = hsl(hue + 0.1, 100, 60, 0.9); g.fillRect(fx + 14, fy + fh - 44, fw - 28, 28);

  // title + tag (left out on the project view, which sets its own type)
  if (!clean) {
  g.fillStyle = '#e8f4ff';
  g.font = `800 ${Math.round(h * 0.11)}px Unbounded, Arial Black, sans-serif`;
  g.textBaseline = 'alphabetic';
  g.fillText(project.title.toUpperCase(), w * 0.05, h * 0.88);
  g.font = `400 ${Math.round(h * 0.028)}px Unbounded, Arial, sans-serif`;
  g.fillStyle = hsl(hue, 100, 70);
  g.fillText(`PLACEHOLDER · ${String(index + 1).padStart(2, '0')} · ${project.kind.toUpperCase()}`, w * 0.05, h * 0.1);
  }

  // grain
  const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  return c;
}
