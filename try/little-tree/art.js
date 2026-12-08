// All artwork is drawn here as plain SVG strings (self-contained, so it can also be exported to PNG).
const LINE = '#2f2a24';

// Each model is its own art style; the leaf colour is chosen separately.
const TREES = {
  evergreen: { name: 'storybook', style: 'tiers', tiers: 6, w: 152, scallop: 13 },
  pixel:     { name: 'pixel art', style: 'pixel', w: 152 },
  clay:      { name: 'clay',      style: 'clay', w: 146 },
  water:     { name: 'watercolor', style: 'water', w: 150 },
  neon:      { name: 'neon',      style: 'neon', w: 142 },
  cut:       { name: 'paper cut', style: 'cut', w: 150 },
  yarn:      { name: 'knitted',   style: 'knit', w: 148 },
  glass:     { name: 'stained glass', style: 'glass', w: 146 },
  poly:      { name: 'low poly',  style: 'poly', w: 148 },
  balloon:   { name: 'balloon',   style: 'balloon', w: 146 },
  wood:      { name: 'wooden',    style: 'wood', w: 146 },
  doodle:    { name: 'doodle',    style: 'doodle', w: 148 }
};

const COLORS = {
  green: { name: 'forest',  fill: ['#5f9468', '#4c8059'] },
  deep:  { name: 'deep',    fill: ['#2f6248', '#24503a'] },
  lime:  { name: 'meadow',  fill: ['#8fb26c', '#779a57'] },
  frost: { name: 'frost',   fill: ['#8fb0bd', '#749aaa'] },
  pink:  { name: 'pink',    fill: ['#e8a9b5', '#d68d9c'] },
  berry: { name: 'berry',   fill: ['#a8374c', '#8c2a3d'] },
  white: { name: 'white',   fill: ['#fbfaf6', '#e6e6e0'] },
  gold:  { name: 'gold',    fill: ['#dcb561', '#c59c47'] },
  lilac: { name: 'lilac',   fill: ['#b3a2d0', '#9b89bc'] },
  wood:  { name: 'oak',     fill: ['#c8996a', '#b08052'] }
};

// Half-width of a model at height y, used for lights and for keeping ornaments on the tree.
function halfAt(key, y) {
  const t = TREES[key] || TREES.evergreen;
  const k = Math.max(0, Math.min(1, (y - 62) / 348));
  return 18 + (t.w - 28) * k;
}

const ink = (w = 2) => `stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round"`;
// mix a hex colour towards white (amount > 0) or black (amount < 0)
function mix(hex, amount) {
  const to = amount > 0 ? 255 : 0, a = Math.abs(amount);
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + to * a).toString(16).padStart(2, '0')).join('');
}
const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
// n overlapping tiers from the tip (y 62) to the lowest branches (y 408)
function layers(n, w) {
  return Array.from({ length: n }, (_, i) => {
    const k = (i + 1) / n, bottom = 82 + 322 * k, half = 30 + (w - 30) * Math.pow(k, .9);
    return { i, bottom, half, top: i === 0 ? 60 : bottom - 322 / n - 56 };
  });
}
// a tier outline with a scalloped (or pointed) lower edge
function skirt({ top, bottom, half }, size, depth, sharp) {
  const n = Math.max(3, Math.round(half * 2 / size)), step = half * 2 / n, side = top + (bottom - top) * .62;
  let d = `M180 ${top}Q${180 + half * .34} ${side} ${180 + half} ${bottom}`;
  for (let j = 0; j < n; j++) {
    const x = 180 + half - step * (j + 1), y = bottom + Math.sin(Math.PI * (j + 1) / n) * 7;
    d += sharp ? `L${x + step * .62} ${y - depth * .5}L${x + step * .36} ${y + depth * .45}L${x} ${y - 2}` : `Q${x + step / 2} ${y + depth} ${x} ${y - 3}`;
  }
  return d + `Q${180 - half * .34} ${side} 180 ${top}Z`;
}

const SHAPES = {
  // Layered illustration: shadow, branch, light side and hundreds of needle strokes.
  tiers(t, c) {
    let out = '';
    layers(8, t.w).reverse().forEach(l => {
      const base = c[l.i % 2];
      out += `<path d="${skirt(l, 30, 17)}" transform="translate(0 7)" fill="${mix(base, -.38)}"/><path d="${skirt(l, 30, 17)}" fill="${base}" ${ink(1.8)}/>`;
      out += `<path d="${skirt({ top: l.top + 8, bottom: l.bottom - 13, half: l.half * .7 }, 24, 12)}" fill="${mix(base, .16)}" opacity=".75"/>`;
      let needles = '', light = '';
      for (let j = 0; j < 8 + l.i * 5; j++) {
        const u = rnd(l.i * 50 + j) * 2 - 1, v = rnd(l.i * 90 + j * 3);
        const x = 180 + u * l.half * (.35 + v * .55), y = l.bottom - 30 + v * 28;
        const d = `M${(x - 5).toFixed(1)} ${(y - 3).toFixed(1)}l5 6l5-6`;
        j % 3 ? needles += d : light += d;
      }
      out += `<path d="${needles}" fill="none" stroke="${mix(base, -.35)}" stroke-width="1.3" stroke-linecap="round"/><path d="${light}" fill="none" stroke="${mix(base, .45)}" stroke-width="1.6" stroke-linecap="round"/>`;
    });
    return out;
  },
  // Fine pixels, five shades, sawtooth branches.
  pixel(t, c) {
    const P = 8, tone = [mix(c[1], -.55), mix(c[1], -.25), c[1], c[0], mix(c[0], .35)];
    const rows = [];
    for (let r = 0; r < 43; r++) {
      const k = r / 42, saw = (r % 7) / 6;
      rows.push(Math.max(1, Math.round((12 + (t.w - 14) * k) / P * (.74 + .3 * saw))));
    }
    const sq = (x, y, f) => `<rect x="${x}" y="${y}" width="${P + .5}" height="${P + .5}" fill="${f}"/>`;
    let out = '';
    for (let j = -3; j < 3; j++) for (let k = 0; k < 7; k++) out += sq(180 + j * P, 404 + k * P, j === -3 || j === 2 ? '#4a2f1d' : j < 0 ? '#a8754a' : '#7d5333');
    rows.forEach((n, r) => {
      const y = 66 + r * P;
      for (let i = -n; i < n; i++) {
        const edge = i === -n || i === n - 1 || r === rows.length - 1 || Math.min(i + n, n - 1 - i) < n - (rows[r - 1] ?? 0) || Math.min(i + n, n - 1 - i) < n - rows[r + 1];
        const under = r % 7 < 2 && r > 6;
        let s = under ? 1 : 2 + (i < -n * .1 ? 1 : 0);
        if (!under && (i * 5 + r * 3) % 13 === 0) s++;
        if ((i * 3 + r * 7) % 17 === 0) s--;
        out += sq(180 + i * P, y, tone[edge ? 0 : Math.max(1, Math.min(4, s))]);
      }
    });
    return `<g shape-rendering="crispEdges">${out}</g>`;
  },
  // Rows of hand-rolled clay leaves, each one lit from the top left.
  clay(t, c, id) {
    const shade = (n, col) => `<radialGradient id="${id}${n}" cx=".36" cy=".26" r=".9"><stop offset="0" stop-color="${mix(col, .5)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${mix(col, -.32)}"/></radialGradient>`;
    let out = `<defs>${shade('a', c[0])}${shade('b', c[1])}${shade('c', mix(c[0], .14))}</defs><rect x="157" y="388" width="46" height="88" rx="19" fill="#9a6844"/><rect x="165" y="398" width="10" height="66" rx="5" fill="#fff" opacity=".25"/>`;
    out += `<path d="M180 70L${180 + t.w - 24} 394Q180 420 ${180 - t.w + 24} 394Z" fill="${mix(c[1], -.3)}" stroke="${mix(c[1], -.3)}" stroke-width="22" stroke-linejoin="round"/>`;
    for (let row = 11; row >= 0; row--) {
      const y = 86 + row * 28, h = 10 + (t.w - 24) * row / 11, n = Math.max(1, Math.round(h / 17));
      for (let j = 0; j < n; j++) {
        const u = n === 1 ? 0 : j / (n - 1) * 2 - 1, x = 180 + u * h, a = u * 38;
        const leaf = `M0 -26C15 -14 21 4 13 15Q0 27 -13 15C-21 4 -15 -14 0 -26Z`;
        out += `<g transform="translate(${x} ${y + rnd(row * 9 + j) * 5}) rotate(${-a})"><path d="${leaf}" transform="translate(0 5)" fill="#000" opacity=".2"/><path d="${leaf}" fill="url(#${id}${'abc'[(row + j) % 3]})"/><path d="M0 -12v22" stroke="#000" stroke-opacity=".16" stroke-width="2.4" stroke-linecap="round"/></g>`;
      }
    }
    return out;
  },
  // Translucent washes with brushed branches on top.
  water(t, c, id) {
    let washes = '', brush = '';
    layers(7, t.w).reverse().forEach(l => {
      washes += `<path d="${skirt(l, 30, 20)}" fill="${c[l.i % 2]}" opacity=".7"/><path d="${skirt({ top: l.top + 12, bottom: l.bottom - 8, half: l.half * .68 }, 24, 14)}" fill="${mix(c[(l.i + 1) % 2], l.i % 2 ? .25 : -.2)}" opacity=".45" transform="translate(${l.i % 2 ? 8 : -8} 2)"/>`;
      for (let j = 0; j < 3 + l.i * 2; j++) {
        const u = rnd(l.i * 31 + j) * 2 - 1, x = 180 + u * l.half * .8, y = l.bottom - 8 - rnd(j * 7 + l.i) * 34;
        brush += `<path d="M${x} ${y - 6}q${u * 12} 4 ${u * 22} 16" stroke="${mix(c[j % 2], j % 4 ? -.3 : .4)}" stroke-width="${2 + j % 3}" opacity=".55" fill="none" stroke-linecap="round"/>`;
      }
    });
    const dots = Array.from({ length: 44 }, (_, i) => `<circle cx="${40 + rnd(i) * 280}" cy="${70 + rnd(i + 99) * 340}" r="${1 + rnd(i * 5) * 3.2}" fill="${c[i % 2]}" opacity=".45"/>`).join('');
    return `<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence baseFrequency=".045" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="10"/></filter></defs><g filter="url(#${id})">${washes}${brush}</g>${dots}`;
  },
  // Glowing tubes bent into branches on a night panel.
  neon(t, c, id) {
    const vivid = { '#5f9468': '#2dff8f', '#2f6248': '#19e3b1', '#8fb26c': '#b6ff3d', '#8fb0bd': '#35d6ff', '#e8a9b5': '#ff4fa3', '#a8374c': '#ff3355', '#fbfaf6': '#dff3ff', '#dcb561': '#ffc933', '#b3a2d0': '#b46bff', '#c8996a': '#ff9a3d' };
    const glow = vivid[c[0]] || c[0], second = mix(glow, .35);
    let panel = '', a = '', b = '';
    layers(6, t.w - 4).forEach(l => {
      panel += `<path d="${skirt(l, 36, 20)}" fill="#14122b" stroke="#14122b" stroke-width="16" stroke-linejoin="round"/>`;
      const d = skirt(l, 36, 20);
      l.i % 2 ? b += d : a += d;
      a += `M${180 - l.half * .5} ${l.bottom - 18}q${l.half * .5} 16 ${l.half} 0`;
    });
    const tube = (d, col, w, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${o}"/>`;
    const dots = Array.from({ length: 30 }, (_, i) => { const y = 110 + rnd(i) * 280; return `<circle cx="${180 + (rnd(i + 40) * 2 - 1) * halfAt('neon', y) * .7}" cy="${y}" r="${1 + rnd(i + 7) * 1.8}" fill="#fff" opacity=".8"/>`; }).join('');
    return `${panel}<defs><filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs><g filter="url(#${id})" opacity=".8">${tube(a, glow, 8)}${tube(b, second, 8)}</g>${tube(a, glow, 4.5)}${tube(b, second, 4.5)}${tube(a + b, '#fff', 1, .75)}${dots}`;
  },
  // Stacked card with punched patterns and cut-out edging.
  cut(t, c) {
    const shades = [c[0], '#f6efe2', c[1], mix(c[0], .42), c[0], '#f6efe2', c[1], mix(c[1], -.25)];
    let out = '';
    layers(8, t.w).reverse().forEach(l => {
      const d = skirt(l, 27, 20), fill = shades[l.i], deco = mix(fill, fill === '#f6efe2' ? -.16 : .55);
      out += `<path d="${d}" fill="#000" opacity=".22" transform="translate(3 8)"/><path d="${d}" fill="${fill}"/>`;
      const n = Math.max(3, Math.round(l.half * 2 / 27)), step = l.half * 2 / n;
      for (let j = 0; j < n; j++) {
        const x = 180 - l.half + step * (j + .5), y = l.bottom - 6 + Math.sin(Math.PI * (j + .5) / n) * 7;
        out += l.i % 2 ? `<circle cx="${x}" cy="${y}" r="4" fill="${deco}"/>` : `<path d="M${x} ${y - 9}l4 7-4 7-4-7z" fill="${deco}"/>`;
      }
    });
    return out;
  },
  // Knitted tiers with a Nordic band on each.
  knit(t, c, id) {
    let out = `<defs><pattern id="${id}" width="11" height="10" patternUnits="userSpaceOnUse"><path d="M1.5 1q1 5 4 8q3-3 4-8" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/><path d="M5.5 10v-1" stroke="#000" stroke-opacity=".3" stroke-width="2"/></pattern></defs>`;
    layers(7, t.w).reverse().forEach(l => {
      const d = skirt(l, 32, 19), col = c[l.i % 2];
      out += `<path d="${d}" transform="translate(0 6)" fill="${mix(col, -.4)}"/><path d="${d}" fill="${col}" stroke="${mix(col, -.4)}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" fill="url(#${id})"/>`;
      let band = `M${180 - l.half * .78} ${l.bottom - 10}`;
      const n = Math.round(l.half / 8);
      for (let j = 0; j < n; j++) band += `l${l.half * .78 / n} -8l${l.half * .78 / n} 8`;
      out += `<path d="${band}" fill="none" stroke="${l.i % 2 ? '#f6efe2' : '#e8c36a'}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 3.5"/>`;
    });
    return out;
  },
  // Leaded jewel panels fanning out inside each tier.
  glass(t, c, id) {
    const jewel = [c[0], c[1], mix(c[0], .35), c[0], '#e5b64e', c[1], mix(c[1], -.25), mix(c[0], .2), '#b5455a', c[0], '#5c8fb5', c[1]];
    let out = '', k = 0;
    layers(6, t.w).reverse().forEach(l => {
      const n = 3 + l.i;
      const pts = Array.from({ length: n + 1 }, (_, j) => [180 - l.half + j * l.half * 2 / n, l.bottom + Math.sin(Math.PI * j / n) * 14]);
      const inner = Array.from({ length: n }, (_, j) => [180 - l.half * .45 + (j + .5) * l.half * .9 / n, l.top + (l.bottom - l.top) * .58]);
      const piece = (...p) => out += `<path d="M${p.join('L')}Z" fill="${jewel[(k += 5) % jewel.length]}" stroke="#26211d" stroke-width="3.2" stroke-linejoin="round"/>`;
      const apex = [180, l.top];
      piece(apex, pts[0], inner[0]);
      piece(apex, inner[n - 1], pts[n]);
      for (let j = 0; j < n; j++) {
        piece(inner[j], pts[j], pts[j + 1]);
        if (j < n - 1) { piece(inner[j], pts[j + 1], inner[j + 1]); piece(apex, inner[j], inner[j + 1]); }
      }
    });
    return out + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M180 66L${180 + t.w - 20} 400H${180 - t.w + 20}Z" fill="url(#${id})"/>`;
  },
  // Faceted tiers, light from the left.
  poly(t, c) {
    let out = '';
    layers(7, t.w).reverse().forEach(l => {
      const n = 8, mid = l.top + (l.bottom - l.top) * .55, col = c[l.i % 2];
      const edge = Array.from({ length: n + 1 }, (_, j) => [180 - l.half + j * l.half * 2 / n, l.bottom + (j % 2 ? 16 : -6) + Math.sin(Math.PI * j / n) * 6]);
      const inner = Array.from({ length: n / 2 + 1 }, (_, j) => [180 - l.half * .46 + j * l.half * .92 / (n / 2), mid + (j % 2 ? 9 : -3)]);
      const face = (pts, light) => { const f = mix(col, light); out += `<path d="M${pts.join('L')}Z" fill="${f}" stroke="${f}" stroke-width=".8"/>`; };
      const tone = x => .34 - (x - (180 - l.half)) / (l.half * 2) * .72;
      for (let j = 0; j < n; j++) {
        const a = inner[Math.floor(j / 2)], b = inner[Math.floor(j / 2) + 1];
        face([j % 2 ? b : a, edge[j], edge[j + 1]], tone(edge[j][0]) + (j % 2 ? -.08 : .06));
        if (!(j % 2)) { face([a, edge[j + 1], b], tone(a[0]) - .02); face([[180, l.top], a, b], tone(b[0]) + .08); }
      }
      face([[180, l.top], edge[0], inner[0]], .26);
      face([[180, l.top], inner[n / 2], edge[n]], -.36);
    });
    return out;
  },
  // A dense cluster of glossy balloons.
  balloon(t, c) {
    const cols = [c[0], c[1], mix(c[0], .35), '#f2c14e', c[0], '#e8748b', c[1], '#f6efe2'];
    let out = '';
    for (let row = 13; row >= 0; row--) {
      const y = 84 + row * 24, h = 8 + (t.w - 28) * row / 13, n = Math.max(1, Math.round(h / 17) + 1);
      for (let j = 0; j < n; j++) {
        const x = (n === 1 ? 180 : 180 - h + j * h * 2 / (n - 1)) + (rnd(row * 13 + j) - .5) * 9;
        const r = 17 + rnd(row + j * 17) * 6, col = cols[Math.floor(rnd(row * 5 + j * 3 + 1) * cols.length)];
        out += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${col}" stroke="${mix(col, -.22)}" stroke-width="1.2"/><path d="M${x + r * .75} ${y}q-2 ${r * .75} -${r * .65} ${r * .9}" fill="none" stroke="${mix(col, -.18)}" stroke-width="3" stroke-linecap="round"/><ellipse cx="${x - r * .34}" cy="${y - r * .45}" rx="${r * .17}" ry="${r * .3}" transform="rotate(35 ${x - r * .34} ${y - r * .45})" fill="#fff" opacity=".8"/>`;
      }
    }
    return out;
  },
  // Overlapping shingles cut from wood.
  wood(t, c) {
    const wc = c.map(x => mix(x, -.05));
    let out = '';
    layers(9, t.w).reverse().forEach(l => {
      l.half = 15 + (t.w - 15) * l.i / 8;
      const n = Math.max(1, Math.round(l.half * 2 / 30)), w = l.half * 2 / n;
      for (let j = 0; j < n; j++) {
        const x = 180 - l.half + j * w, top = l.bottom - 44 + Math.abs(j + .5 - n / 2) * 3, y = l.bottom + rnd(l.i * 11 + j) * 8;
        const col = mix(wc[(l.i + j) % 2], (rnd(j * 3 + l.i) - .5) * .18);
        out += `<path d="M${x} ${top}h${w}V${y - 8}q-${w / 2} 20 -${w} 0Z" fill="${col}" ${ink(1.5)}/><path d="M${x + w * .3} ${top + 6}q4 ${(y - top) * .4} 0 ${y - top - 12}M${x + w * .68} ${top + 12}q-3 ${(y - top) * .3} 1 ${y - top - 20}" fill="none" stroke="${mix(col, -.35)}" stroke-width="1.1"/><circle cx="${x + w / 2}" cy="${y - 4}" r="1.8" fill="${mix(col, -.55)}"/>`;
      }
    });
    return out + `<path d="M180 54L198 88H162Z" fill="${wc[0]}" ${ink(1.5)}/>`;
  },
  // Sketchbook tree: a wash, hatching and loose pen lines.
  doodle(t, c) {
    let out = '';
    layers(7, t.w).reverse().forEach(l => {
      const d = skirt(l, 30, 18);
      out += `<path d="${d}" fill="#fffdf6"/><path d="${d}" fill="${c[l.i % 2]}" opacity=".28" transform="translate(5 3)"/>`;
      let hatch = '';
      for (let j = 0; j < 6 + l.i * 4; j++) {
        const x = 180 + (rnd(l.i * 17 + j) * 2 - 1) * l.half * .72, y = l.bottom - 6 - rnd(j * 13 + l.i) * 30;
        hatch += `M${x} ${y}l9 -12M${x + 5} ${y + 1}l9 -12`;
      }
      out += `<path d="${hatch}" stroke="${mix(c[1], -.25)}" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${LINE}" stroke-width=".8" opacity=".6" transform="translate(-3 2) rotate(.8 180 ${l.bottom})"/>`;
    });
    return out;
  }
};

const LIGHTS = {
  warm:    { name: 'warm',      colors: ['#ffe39a'] },
  white:   { name: 'ice white', colors: ['#eef8ff'] },
  rainbow: { name: 'rainbow',   colors: ['#ff5d5d', '#ffd23f', '#4fd1ff', '#7be07b', '#d58bff'] },
  candy:   { name: 'candy',     colors: ['#ff7fb0', '#fff0f5'] },
  classic: { name: 'red & gold', colors: ['#ff4d4d', '#ffd23f'] },
  strings: { name: 'on a wire', colors: ['#ffe39a'], wire: true },
  big:     { name: 'big bulbs', colors: ['#ff5d5d', '#ffd23f', '#4fd1ff', '#7be07b'], wire: true, bulb: true },
  stars:   { name: 'tiny stars', colors: ['#ffe39a', '#fff7d6'], star: true },
  candles: { name: 'candles',   colors: ['#ffb52e'], candle: true },
  off:     { name: 'no lights', colors: [] }
};
const GLOWS = { twinkle: 'twinkle', slow: 'slow breathing', chase: 'running', blink: 'blink', steady: 'steady' };

function lightArt(l, color, x, y) {
  if (l.candle) return `<rect x="${x - 2.5}" y="${y}" width="5" height="13" rx="1.5" fill="#fbf3e2" stroke="${LINE}" stroke-width=".8"/><path d="M${x} ${y - 11}q6 7 0 11q-6 -4 0 -11z" fill="${color}"/><circle cx="${x}" cy="${y - 4}" r="9" fill="${color}" opacity=".28"/>`;
  if (l.star) return `<circle cx="${x}" cy="${y}" r="8" fill="${color}" opacity=".3"/><path d="M${x} ${y - 7}L${x + 2} ${y - 2}L${x + 7} ${y}L${x + 2} ${y + 2}L${x} ${y + 7}L${x - 2} ${y + 2}L${x - 7} ${y}L${x - 2} ${y - 2}Z" fill="${color}" stroke="#c98a2b" stroke-width=".6"/>`;
  if (l.bulb) return `<circle cx="${x}" cy="${y + 7}" r="10" fill="${color}" opacity=".3"/><rect x="${x - 2.5}" y="${y - 2}" width="5" height="4" fill="${LINE}"/><ellipse cx="${x}" cy="${y + 7}" rx="4.5" ry="6.5" fill="${color}" stroke="${LINE}" stroke-width=".8"/>`;
  return `<circle cx="${x}" cy="${y}" r="7.5" fill="${color}" opacity=".4"/><circle cx="${x}" cy="${y}" r="3" fill="${color}" stroke="#7a5a2b" stroke-width=".6"/>`;
}

function lightsLayer(key, kind, glow) {
  const l = LIGHTS[kind];
  if (!l || !l.colors.length) return '';
  let out = '', i = 0;
  [130, 188, 246, 304, 362].forEach((y, row) => {
    const h = halfAt(key, y) * .78, n = row + 2;
    if (l.wire) out += `<path d="M${180 - h - 6} ${y - 4}Q180 ${y + 32} ${180 + h + 6} ${y - 4}" fill="none" stroke="${LINE}" stroke-width="1.2"/>`;
    for (let j = 0; j < n; j++, i++) {
      const u = j / (n - 1) * 2 - 1;
      const px = 180 + u * h, py = y + (l.wire ? (1 - u * u) * 15 : (1 - u * u) * 14);
      const delay = glow === 'chase' ? i * .12 : glow === 'blink' ? (i % 2) * .6 : (i * .37) % 2.2;
      out += `<g class="light ${glow || 'twinkle'}" style="animation-delay:-${delay.toFixed(2)}s">${lightArt(l, l.colors[i % l.colors.length], px, py)}</g>`;
    }
  });
  return out;
}

// Optional extras: garland, and what the tree stands in or beside.
const GARLANDS = {
  none: 'none', gold: 'gold beads', ribbon: 'red ribbon', popcorn: 'popcorn', tinsel: 'tinsel', flags: 'bunting', pearls: 'pearls',
  cranberry: 'cranberries', holly: 'holly', candystripe: 'candy ribbon', plaid: 'tartan', chain: 'paper chain', bows: 'little bows',
  stars: 'stars', flakes: 'snowflakes', hearts: 'hearts', bells: 'jingle bells', felt: 'felt balls', orange: 'orange slices',
  stockings: 'stockings', ginger: 'gingerbread', crystals: 'crystals'
};

const ginger = `<circle cy="-5" r="4" fill="#b9773c" stroke="${LINE}" stroke-width=".9"/><path d="M-3 -2H3L9 1L7.5 4L3 3L6 11L2.5 12L0 7L-2.5 12L-6 11L-3 3L-7.5 4L-9 1Z" fill="#b9773c" stroke="${LINE}" stroke-width=".9" stroke-linejoin="round"/><circle cx="0" cy="2" r="1" fill="#fff"/>`;
const GARLAND_BITS = {
  holly: [27, n => `<g stroke="${LINE}" stroke-width=".9" fill="#2f6b45"><path d="M0 0Q-3 -6 -9 -4Q-8 -1 -13 0Q-8 2 -10 6Q-4 6 0 0ZM0 0Q3 -6 9 -4Q8 -1 13 0Q8 2 10 6Q4 6 0 0Z"/></g><g fill="#c01f33" stroke="${LINE}" stroke-width=".8"><circle cx="-2.5" cy="0" r="3"/><circle cx="2.5" cy="-1" r="3"/><circle cx="0" cy="3" r="3"/></g>`],
  bows: [30, () => `<path d="M0 0C-5 -8 -14 -6 -11 0C-14 6 -5 7 0 1C5 7 14 6 11 0C14 -6 5 -8 0 0ZM-1 2L-6 12M1 2L6 12" fill="#c01f33" stroke="#7d0f1e" stroke-width="1.6" stroke-linejoin="round"/><circle r="2.6" fill="#f1c75b"/>`],
  stars: [24, n => `<g transform="translate(0 6)">${star(0, 0, 8, n % 2 ? '#fff3c4' : '#f1c75b')}</g>`],
  flakes: [26, () => `<g transform="translate(0 7)"><circle r="9.5" fill="#46679c" opacity=".55"/>${[0, 60, 120].map(a => `<path d="M0 -8V8M-3 -6L0 -3L3 -6M-3 6L0 3L3 6" transform="rotate(${a})" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>`).join('')}</g>`],
  hearts: [23, n => `<path d="M0 14C-12 6 -8 -2 0 4C8 -2 12 6 0 14Z" fill="${n % 2 ? '#c01f33' : '#f3a9b8'}" stroke="${LINE}" stroke-width="1"/>`],
  bells: [27, () => `<path d="M0 2C-7 3 -5 11 -9 14H9C5 11 7 3 0 2Z" fill="#f1c75b" stroke="${LINE}" stroke-width="1.1"/><circle cy="16" r="2.4" fill="#c98a2b" stroke="${LINE}" stroke-width=".8"/>`],
  felt: [14, n => `<circle r="6.5" fill="${['#c01f33', '#f6efe2', '#2f6b45', '#f1c75b', '#e8849a'][n % 5]}" stroke="#00000055" stroke-width="1.2" stroke-dasharray="1.5 2"/>`],
  orange: [30, () => `<g transform="translate(0 8)"><circle r="10" fill="#e98526" stroke="#a85412" stroke-width="1.4"/><circle r="7" fill="#f7b24a"/>${[0, 45, 90, 135].map(a => `<path d="M0 -7V7" transform="rotate(${a})" stroke="#fbe0a8" stroke-width="1.2"/>`).join('')}</g>`],
  stockings: [31, n => `<path d="M-5 4H4V13Q10 14 10 18Q9 22 2 21Q-5 20 -5 14Z" fill="${n % 2 ? '#c01f33' : '#2f6b45'}" stroke="${LINE}" stroke-width="1.1" stroke-linejoin="round"/><rect x="-6" y="2" width="11" height="5" rx="1.5" fill="#fff8ec" stroke="${LINE}" stroke-width=".9"/>`],
  ginger: [27, () => `<g transform="translate(0 8)">${ginger}</g>`],
  crystals: [18, n => `<path d="M0 0V${n % 2 ? 6 : 2}" stroke="#aebccc" stroke-width="1"/><path transform="translate(0 ${n % 2 ? 6 : 2})" d="M0 0L5 8L0 17L-5 8Z" fill="#e6f4ff" stroke="#5f86a8" stroke-width="1.1"/><path transform="translate(0 ${n % 2 ? 6 : 2})" d="M0 0L0 17" stroke="#9cc4e0" stroke-width="1"/>`]
};

function garlandLayer(key, kind) {
  if (!kind || kind === 'none' || !GARLANDS[kind]) return '';
  return [160, 232, 304, 368].map((y, i) => {
    const h = halfAt(key, y) * .9, dir = i % 2 ? -1 : 1;
    const x0 = 180 - h * dir, x1 = 180 + h * dir, y0 = y - 16, cy = y + 24, y1 = y + 2;
    const d = `M${x0} ${y0}Q180 ${cy} ${x1} ${y1}`;
    const path = (color, w, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
    const points = spacing => {
      const count = Math.max(2, Math.round(h * 2 / spacing));
      return Array.from({ length: count }, (_, n) => {
        const t = (n + .5) / count, u = 1 - t;
        const x = u * u * x0 + 2 * t * u * 180 + t * t * x1, py = u * u * y0 + 2 * t * u * cy + t * t * y1;
        const angle = Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (180 - x0) + 2 * t * (x1 - 180)) * 180 / Math.PI;
        return [x.toFixed(1), py.toFixed(1), n, angle];
      });
    };
    if (kind === 'gold') return path('#a87b1f', 1) + path('#f1c75b', 8, 'stroke-dasharray="0 11"');
    if (kind === 'pearls') return path('#8d857a', 8, 'stroke-dasharray="0 8"') + path('#fdfaf2', 6.4, 'stroke-dasharray="0 8"');
    if (kind === 'popcorn') return path('#8a6a3a', 11, 'stroke-dasharray="0 12"') + path('#fff3cf', 9, 'stroke-dasharray="0 12"');
    if (kind === 'ribbon') return path(LINE, 10) + path('#b5253a', 7.5);
    if (kind === 'tinsel') return path('#d9dfe6', 10, 'stroke-dasharray="1 3" opacity=".95"') + path('#f6d77a', 3);
    if (kind === 'cranberry') return path('#5d0a14', 1) + path('#5d0a14', 9, 'stroke-dasharray="0 8.5"') + path('#d12a40', 7, 'stroke-dasharray="0 8.5"');
    if (kind === 'candystripe') return path(LINE, 11) + path('#fff8ec', 9) + path('#c01f33', 9, 'stroke-dasharray="5 8" style="stroke-linecap:butt"');
    if (kind === 'plaid') return path(LINE, 14) + path('#b0182c', 12) + path('#1f5a3a', 12, 'stroke-dasharray="6 9" style="stroke-linecap:butt" opacity=".75"') + path('#f1c75b', 1.6) + path('#fff8ec', 12, 'stroke-dasharray="1.2 13.8" style="stroke-linecap:butt"');
    if (kind === 'chain') return points(10).map(([x, py, n, a]) => `<ellipse cx="${x}" cy="${py}" rx="7.5" ry="${n % 2 ? 2 : 5}" transform="rotate(${a.toFixed(0)} ${x} ${py})" fill="none" stroke="${['#c01f33', '#f1c75b', '#2f6b45', '#f1c75b'][n % 4]}" stroke-width="3.4"/>`).join('');
    if (kind === 'flags') return path(LINE, 1.2) + points(h / 4.5).map(([x, py, n]) => `<path d="M${x - 6} ${py}h12l-6 13z" fill="${['#b5253a', '#f1c75b', '#46679c', '#f6efe2'][n % 4]}" stroke="${LINE}" stroke-width=".8"/>`).join('');
    const [spacing, bit] = GARLAND_BITS[kind];
    return path('#6d4a2a', 1.3) + points(spacing).map(([x, py, n]) => `<g transform="translate(${x} ${py})">${bit(n)}</g>`).join('');
  }).join('');
}

const BASES = {
  trunk: 'just trunk', gifts: 'gifts', skirt: 'tree skirt', pot: 'red pot', basket: 'basket', bucket: 'gold bucket', crate: 'wood crate',
  drum: 'toy drum', snow: 'snow hill', train: 'toy train', sled: 'sled', snowman: 'snowman', reindeer: 'reindeer', nutcracker: 'nutcrackers',
  lanterns: 'lanterns', village: 'little village', candy: 'candy canes', teddy: 'teddy bear', cat: 'sleepy cat', stockings: 'stockings'
};
const gift = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="${LINE}" stroke-width="1.8"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * .4}h${w}" stroke="${r}" stroke-width="5"/><path d="M${x + w / 2} ${y}q-16 -16 -3 -13q5 3 3 13q-2 -10 3 -13q13 -3 -3 13" fill="${r}" stroke="${LINE}" stroke-width="1"/>`;
const O = `stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"`;
const dot = (x, y, r, fill, extra = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const box = (x, y, w, h, fill, rx = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${O}/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}" ${O}/>`;
const peppermint = (x, y, r) => dot(x, y, r, '#fff8ec') + [0, 60, 120, 180, 240, 300].map(a => `<path d="M${x} ${y}q${r * .55} -${r * .25} ${r * .35} -${r * .9}" transform="rotate(${a} ${x} ${y})" stroke="#c01f33" stroke-width="${r * .3}" fill="none" stroke-linecap="round"/>`).join('');
const cane = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M0 62V12a13 13 0 0 1 26 0v6" fill="none" stroke="${LINE}" stroke-width="12" stroke-linecap="round"/><path d="M0 62V12a13 13 0 0 1 26 0v6" fill="none" stroke="#fff8ec" stroke-width="9" stroke-linecap="round"/><path d="M0 62V12a13 13 0 0 1 26 0v6" fill="none" stroke="#c01f33" stroke-width="9" stroke-dasharray="8 9"/></g>`;
const nutcracker = x => `<g transform="translate(${x} 0)">${box(-11, 458, 8, 20, '#241f2e', 2)}${box(3, 458, 8, 20, '#241f2e', 2)}${box(-14, 428, 28, 32, '#c01f33')}${box(-14, 452, 28, 6, '#f1c75b', 1)}${dot(0, 416, 11, '#f6d3bd')}${box(-12, 386, 24, 24, '#241f2e', 5)}${box(-12, 402, 24, 6, '#f1c75b', 1)}<path d="M-7 421q7 8 14 0" fill="#fff" ${O}/><g fill="${LINE}"><circle cx="-4" cy="413" r="1.5"/><circle cx="4" cy="413" r="1.5"/></g><g fill="#f1c75b"><circle cy="436" r="2.4"/><circle cy="445" r="2.4"/></g></g>`;
const lantern = x => `<g transform="translate(${x} 0)">${dot(0, 448, 34, '#ffd36b', 'opacity=".25"')}<path d="M-9 420a9 11 0 0 1 18 0" fill="none" ${O}/>${box(-17, 418, 34, 9, '#9c1c2c')}${box(-14, 427, 28, 44, '#ffe39a', 2)}<path d="M0 427v44" stroke="#9c1c2c" stroke-width="2"/>${box(-4, 450, 8, 21, '#fff8ec', 1)}<path d="M0 436q7 9 0 13q-7 -4 0 -13z" fill="#ff9d2e"/>${box(-18, 469, 36, 9, '#9c1c2c')}</g>`;
const house = (x, w, h, wall, roof) => `${box(x, 478 - h, w, h, wall, 1)}${shape(`M${x - 6} ${478 - h}L${x + w / 2} ${478 - h - w * .6}L${x + w + 6} ${478 - h}Z`, roof)}<path d="M${x - 3} ${478 - h - 1}L${x + w / 2} ${478 - h - w * .6}L${x + w + 3} ${478 - h - 1}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${box(x + w * .18, 478 - h + 7, w * .24, 11, '#ffe39a', 1)}${box(x + w * .56, 478 - 18, w * .26, 18, '#5b3622', 2)}`;
const wheel = (x, r = 8) => dot(x, 478 - r, r, '#241f2e') + dot(x, 478 - r, r * .38, '#f1c75b', '');

const BASE_ART = {
  gifts: () => gift(62, 428, 56, 46, '#b5253a', '#f1c75b') + gift(112, 446, 36, 30, '#46679c', '#f6efe2') + gift(218, 436, 48, 40, '#3f7a55', '#f6efe2') + gift(262, 450, 34, 26, '#e9a3b0', '#a51d33'),
  skirt: () => shape('M78 472Q96 428 180 424Q264 428 282 472Q180 492 78 472Z', '#b0182c') + '<path d="M180 430L120 478M180 430v52M180 430l60 48" stroke="#7d0f1e" stroke-width="2" fill="none"/><path d="M80 471Q180 492 280 471" fill="none" stroke="#fffaf0" stroke-width="13" stroke-linecap="round" stroke-dasharray="1 9"/>',
  pot: () => shape('M138 430h84l-10 48h-64z', '#a8323f') + box(132, 422, 96, 14, '#bd4350', 4),
  basket: () => shape('M134 428h92l-9 50h-74z', '#c8996a') + '<path d="M137 442h86M140 456h80M142 468h76M158 429l3 48M180 429v48M202 429l-3 48" stroke="#8a5a3b" stroke-width="2" fill="none"/>',
  bucket: () => shape('M134 424h92l-11 54h-70z', '#e2b454') + box(130, 418, 100, 10, '#f3d27a') + '<path d="M146 434l5 38M214 434l-5 38" stroke="#fff3c4" stroke-width="4" stroke-linecap="round" fill="none"/>' + shape('M180 448C164 434 152 446 164 452C154 464 172 464 180 453C188 464 206 464 196 452C208 446 196 434 180 448Z', '#b0182c') + dot(180, 450, 4, '#d12a40'),
  crate: () => box(126, 424, 108, 54, '#c8996a', 3) + '<path d="M126 442h108M126 460h108" stroke="#7d5333" stroke-width="2"/>' + box(126, 424, 12, 54, '#a8754a', 2) + box(222, 424, 12, 54, '#a8754a', 2) + [132, 228].map(x => dot(x, 433, 2, LINE, '') + dot(x, 469, 2, LINE, '')).join(''),
  drum: () => shape('M130 430v38c0 16 100 16 100 0v-38z', '#b0182c') + '<path d="M132 438L148 474L164 442L180 478L196 442L212 474L228 438" fill="none" stroke="#f1c75b" stroke-width="3"/>' + `<ellipse cx="180" cy="430" rx="50" ry="10" fill="#fff3dd" ${O}/>`,
  snow: () => '<path d="M60 478q35 -48 75 -30q40 -30 80 -4q50 -14 85 34z" fill="#fff" stroke="#9fb3c4" stroke-width="2"/>',
  train: () => `<path d="M30 480H330" stroke="#6d4a2a" stroke-width="3"/>` + box(44, 442, 40, 26, '#b0182c') + box(80, 428, 28, 40, '#2f6b45') + box(86, 435, 16, 13, '#ffe39a', 1) + box(76, 422, 36, 8, '#b0182c') + box(52, 428, 10, 16, '#241f2e', 1) + dot(55, 416, 6, '#fff', 'opacity=".9"') + dot(44, 405, 8, '#fff', 'opacity=".7"') + wheel(56) + wheel(78) + wheel(100)
    + box(226, 446, 40, 22, '#46679c') + gift(234, 428, 24, 18, '#f1c75b', '#b0182c') + wheel(236) + wheel(256) + box(276, 446, 40, 22, '#e2b454') + gift(284, 430, 24, 16, '#b0182c', '#fff3dd') + wheel(286) + wheel(306) + `<path d="M108 464h12M220 464h6M266 464h10" stroke="${LINE}" stroke-width="3"/>`,
  sled: () => gift(236, 420, 34, 30, '#2f6b45', '#f1c75b') + gift(272, 430, 28, 20, '#46679c', '#fff3dd') + box(218, 449, 94, 10, '#b0182c') + `<path d="M232 459v14M296 459v14M214 474H306Q330 474 326 456Q324 450 318 454" fill="none" stroke="${LINE}" stroke-width="4" stroke-linecap="round"/>` + gift(70, 446, 38, 30, '#b0182c', '#fff3dd'),
  snowman: () => dot(78, 452, 26, '#fff') + dot(78, 416, 19, '#fff') + shape('M62 402h32v-6h-6v-18H68v18h-6z', '#241f2e') + box(68, 391, 20, 5, '#b0182c', 1) + '<path d="M63 429q15 10 30 0l-2 8q-13 8-26 0zM84 434l8 18-9 2-5-18z" fill="#b0182c"/>' + `<g fill="${LINE}"><circle cx="72" cy="412" r="2.2"/><circle cx="85" cy="412" r="2.2"/><circle cx="78" cy="446" r="2.4"/><circle cx="78" cy="458" r="2.4"/></g>` + shape('M78 418l17 4-17 3z', '#f08a24') + gift(244, 444, 40, 32, '#3f7a55', '#fff3dd'),
  reindeer: () => `<path d="M262 400q-10 -8 -6 -22M259 389l-10 -4M276 400q10 -8 6 -22M279 389l10 -4" fill="none" stroke="#6d4a2a" stroke-width="4" stroke-linecap="round"/>` + [248, 262, 288, 300].map(x => box(x, 452, 7, 26, '#8a5a3b', 2)).join('') + `<ellipse cx="278" cy="448" rx="32" ry="17" fill="#a8754a" ${O}/>` + shape('M252 448L258 414h20l-4 34z', '#a8754a') + `<ellipse cx="268" cy="412" rx="17" ry="14" fill="#a8754a" ${O}/>` + shape('M252 402l-12 -6 6 14zM284 402l12 -6 -6 14z', '#a8754a') + dot(268, 419, 5, '#d12a40') + `<g fill="${LINE}"><circle cx="261" cy="409" r="2"/><circle cx="276" cy="409" r="2"/></g>` + box(254, 429, 22, 7, '#b0182c', 3) + dot(265, 439, 4, '#f1c75b') + gift(62, 446, 40, 30, '#b0182c', '#f1c75b'),
  nutcracker: () => nutcracker(88) + nutcracker(272) + gift(112, 456, 28, 20, '#46679c', '#fff3dd'),
  lanterns: () => lantern(84) + lantern(276) + peppermint(128, 468, 9),
  village: () => house(34, 36, 36, '#e9b9a0', '#9c1c2c') + house(80, 32, 28, '#f6efe2', '#2f6b45') + house(122, 28, 22, '#8fb0bd', '#7d5333') + house(222, 30, 24, '#e2b454', '#46679c') + house(262, 36, 40, '#f6efe2', '#9c1c2c') + house(304, 26, 26, '#e9a3b0', '#2f6b45') + '<path d="M24 480H336" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  candy: () => cane(58, 414, 1) + cane(302, 414, -1) + peppermint(104, 464, 14) + peppermint(128, 470, 8) + peppermint(250, 465, 13) + peppermint(228, 470, 7),
  teddy: () => dot(262, 404, 8, '#b5763f') + dot(294, 404, 8, '#b5763f') + `<ellipse cx="278" cy="451" rx="23" ry="24" fill="#b5763f" ${O}/>` + dot(257, 470, 10, '#c98d55') + dot(299, 470, 10, '#c98d55') + dot(278, 419, 20, '#b5763f') + `<ellipse cx="278" cy="426" rx="10" ry="8" fill="#f3dcc0" ${O}/>` + `<g fill="${LINE}"><circle cx="270" cy="415" r="2.4"/><circle cx="286" cy="415" r="2.4"/><circle cx="278" cy="423" r="3"/></g>` + shape('M278 440C268 431 260 440 268 443C261 452 274 451 278 445C282 451 295 452 288 443C296 440 288 431 278 440Z', '#b0182c') + gift(64, 446, 38, 30, '#2f6b45', '#f1c75b'),
  cat: () => shape('M232 478Q226 440 266 438Q306 438 306 478Z', '#e0994f') + `<path d="M300 474Q332 470 318 450" fill="none" stroke="${LINE}" stroke-width="12" stroke-linecap="round"/><path d="M300 474Q332 470 318 450" fill="none" stroke="#e0994f" stroke-width="9" stroke-linecap="round"/>` + dot(244, 460, 18, '#eaaa62') + shape('M229 450l-2 -17 15 9zM250 442l14 -8 -2 18z', '#eaaa62') + `<path d="M234 461q4 3 8 0M248 461q4 3 8 0M241 468q3 3 6 0M268 446l4 10M280 444l4 11M292 448l2 9" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>` + gift(66, 448, 36, 28, '#b0182c', '#fff3dd'),
  stockings: () => '<path d="M44 424Q92 440 136 424M224 424Q268 440 316 424" fill="none" stroke="#6d4a2a" stroke-width="2.4"/>' + [[56, '#b0182c'], [102, '#2f6b45'], [236, '#2f6b45'], [282, '#b0182c']].map(([x, c]) => shape(`M${x} 434h20v22q14 1 14 11q-1 11-17 9q-17-2-17-18z`, c) + box(x - 3, 428, 26, 11, '#fffaf0', 3)).join('')
};
const baseLayer = kind => BASE_ART[kind] ? BASE_ART[kind]() : '';

let uid = 0;
function treeBody(key, color, lights, glow, garland, base) {
  const t = TREES[key] || TREES.evergreen;
  const c = (COLORS[color] || COLORS.green).fill;
  const trunk = ['pixel', 'clay'].includes(t.style) ? '' : `<path d="M165 395h30l4 78q-19 7-38 0z" fill="#8a5a3b" ${ink()}/>
  <path d="M175 420v44M186 428v26" stroke="${LINE}" stroke-width="1" opacity=".4" fill="none"/>`;
  return `<ellipse cx="180" cy="476" rx="92" ry="7" fill="#000" opacity=".09"/>` + trunk
    + SHAPES[t.style](t, c, 'g' + ++uid) + garlandLayer(key, garland) + lightsLayer(key, lights, glow) + baseLayer(base);
}

const star = (cx, cy, r, fill) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .46 : r;
    return `${(cx + Math.cos(a) * q).toFixed(1)},${(cy + Math.sin(a) * q).toFixed(1)}`;
  }).join(' ');
  return `<polygon points="${p}" fill="${fill}" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>`;
};

// Toppers are drawn around (0,0).
const TOPPERS = {
  gold:  { name: 'gold star', art: star(0, 0, 25, '#efb13e') },
  night: { name: 'night star', art: star(0, 0, 25, '#3f5287') },
  sun:   { name: 'sun', art: `<g stroke="#c98a2b" stroke-width="3" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -19v-8" transform="rotate(${i * 30})"/>`).join('')}</g><circle r="15" fill="#f8d783" stroke="${LINE}" stroke-width="2"/><path d="M-7 -3q2 -3 4 0M3 -3q2 -3 4 0M-6 5q6 5 12 0" fill="none" stroke="${LINE}" stroke-width="1.6"/>` },
  moon:  { name: 'moon', art: `<path d="M7 -23A24 24 0 1 0 22 13A19 19 0 0 1 7 -23Z" fill="#f6e6b4" stroke="${LINE}" stroke-width="2"/><path d="M-12 0q3 -3 6 0M-11 9q4 4 9 0" fill="none" stroke="${LINE}" stroke-width="1.5"/>` },
  bow:   { name: 'bow', art: `<g fill="#a51d33" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"><path d="M-3 4L-17 30L-9 27L-5 33L3 7ZM3 4L17 30L9 27L5 33L-3 7Z"/><path d="M0 0C-12 -20 -34 -16 -28 -2C-34 14 -12 15 0 3ZM0 0C12 -20 34 -16 28 -2C34 14 12 15 0 3Z"/><rect x="-6" y="-6" width="12" height="13" rx="4"/></g>` },
  heart: { name: 'heart', art: `<path d="M0 20C-34 -2 -18 -30 0 -12C18 -30 34 -2 0 20Z" fill="#d9526a" stroke="${LINE}" stroke-width="2"/>` },
  silver:  { name: 'silver star', art: star(0, 0, 25, '#d9e0e8') },
  red:     { name: 'red star', art: star(0, 0, 25, '#b5253a') },
  pinkstar:{ name: 'pink star', art: star(0, 0, 25, '#eda3b6') },
  double:  { name: 'double star', art: star(0, 0, 27, '#efb13e') + star(0, 1, 14, '#fff3c4') },
  sparkle: { name: 'sparkle', art: `<circle r="22" fill="#ffe39a" opacity=".35"/><path d="M0 -30Q4 -4 24 0Q4 4 0 28Q-4 4 -24 0Q-4 -4 0 -30Z" fill="#fff0b3" stroke="${LINE}" stroke-width="2"/>` },
  flake:   { name: 'snowflake', art: `<g stroke="#5f8fa8" stroke-width="3.4" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path d="M0 -25v50M-7 -20l7 7 7-7M-7 20l7-7 7 7" transform="rotate(${a})"/>`).join('')}</g>` },
  angel:   { name: 'angel', art: `<g stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"><path d="M-5 -2C-28 -20 -34 8 -8 12ZM5 -2C28 -20 34 8 8 12Z" fill="#fff"/><path d="M0 -6L16 28H-16Z" fill="#f3d9a8"/><circle cy="-12" r="9" fill="#f6d3bd"/><ellipse cy="-26" rx="10" ry="3" fill="none" stroke="#e0ac43" stroke-width="3"/></g>` },
  crown:   { name: 'crown', art: `<path d="M-22 16L-25 -14L-10 0L0 -22L10 0L25 -14L22 16Z" fill="#efb13e" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/><g fill="#b5253a"><circle cy="7" r="4"/><circle cx="-13" cy="8" r="2.6"/><circle cx="13" cy="8" r="2.6"/></g>` },
  santa:   { name: 'santa hat', art: `<g stroke="${LINE}" stroke-width="2" stroke-linejoin="round"><path d="M-18 14Q-8 -30 24 -16L14 -8Q14 6 18 14Z" fill="#b5253a"/><rect x="-23" y="10" width="46" height="12" rx="6" fill="#fff"/><circle cx="24" cy="-14" r="7" fill="#fff"/></g>` },
  pinkbow: { name: 'pink bow', art: `<g fill="#e990a8" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"><path d="M-3 4L-17 30L-9 27L-5 33L3 7ZM3 4L17 30L9 27L5 33L-3 7Z"/><path d="M0 0C-12 -20 -34 -16 -28 -2C-34 14 -12 15 0 3ZM0 0C12 -20 34 -16 28 -2C34 14 12 15 0 3Z"/><rect x="-6" y="-6" width="12" height="13" rx="4"/></g>` },
  none:  { name: 'none', art: '' }
};

// Ornaments are drawn in a 48x56 box, hook at the top.
const hook = `<path d="M24 2q6 1 3 6q-3 2-3 5" fill="none" stroke="#a88a3d" stroke-width="1.6"/>`;
const S = `stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"`;
const bauble = (fill, extra) => `<circle cx="24" cy="34" r="17" fill="${fill}" ${S}/><rect x="19" y="12" width="10" height="7" rx="2" fill="#d6b45a" ${S}/>${extra}<path d="M14 28q2 -6 8 -8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`;

const ORNAMENTS = {
  red:    bauble('#b5253a', '<path d="M8 31h32M8 38h32" stroke="#f6e8d8" stroke-width="3"/>'),
  green:  bauble('#3f7a55', '<path d="M9 36l7-6 8 6 8-6 7 6" stroke="#f3dc8e" stroke-width="2.5" fill="none"/>'),
  blue:   bauble('#46679c', '<g fill="#fff"><circle cx="18" cy="36" r="2"/><circle cx="28" cy="28" r="2"/><circle cx="31" cy="41" r="2"/></g>'),
  globe:  bauble('#dce9ee', `<circle cx="24" cy="31" r="5" fill="#fff" ${S}/><circle cx="24" cy="41" r="7" fill="#fff" ${S}/>`),
  heart:  `<path d="M24 51C0 34 8 12 24 23C40 12 48 34 24 51Z" fill="#8f1f31" ${S}/>`,
  star:   star(24, 33, 19, '#33447a'),
  gold:   star(24, 33, 19, '#efb13e'),
  flake:  `<g stroke="#5f8fa8" stroke-width="2.4" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<path d="M24 16v36M19 20l5 5 5-5M19 48l5-5 5 5" transform="rotate(${a} 24 34)"/>`).join('')}</g>`,
  house:  `<path d="M10 30h28v21H10z" fill="#c4713f" ${S}/><path d="M6 31L24 14l18 17z" fill="#8a3527" ${S}/><path d="M20 51V40h8v11" fill="#f6d98a" ${S}/>`,
  letter: `<path d="M7 22h34v26H7z" fill="#e9a3b0" ${S}/><path d="M7 22l17 15 17-15" fill="none" ${S}/><circle cx="24" cy="37" r="4" fill="#a51d33"/>`,
  horse:  `<path d="M10 27q0-12 9-14l3 5q3 6 3 10h11q7 2 5 11l-2 14h-4l-2-11H20l-2 11h-4l-1-17q-3-2-3-9z" fill="#b8323a" ${S}/><path d="M26 29v13M31 29v13" stroke="#f6e8d8" stroke-width="2"/>`,
  dog:    `<path d="M8 29q6-7 11 0v6h17l5-7 1 3-4 8v13h-5v-7H20v7h-5V40q-8 0-7-11z" fill="#b5763f" ${S}/><circle cx="13" cy="29" r="1.6" fill="${LINE}"/>`,
  dove:   `<path d="M6 30q10-6 15 3q4-16 18-18q-3 14-6 19l10 5-10 3q-6 12-20 6l-8 3 4-9q0-8-3-12z" fill="#e7eef2" ${S}/><circle cx="12" cy="30" r="1.5" fill="${LINE}"/>`,
  tree:   `<path d="M24 13l12 15h-6l10 13H8l10-13h-6z" fill="#4c8059" ${S}/><path d="M21 41h6v10h-6z" fill="#8a5a3b" ${S}/>`,
  candy:  `<path d="M18 52V26a9 9 0 0 1 18 0v5" fill="none" stroke="${LINE}" stroke-width="10" stroke-linecap="round"/><path d="M18 52V26a9 9 0 0 1 18 0v5" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M18 52V26a9 9 0 0 1 18 0v5" fill="none" stroke="#b5253a" stroke-width="7" stroke-dasharray="6 7"/>`,
  ginger: `<path d="M24 13a8 8 0 0 1 5 14l12 3-2 7-9-2 6 15-7 3-5-11-5 11-7-3 6-15-9 2-2-7 12-3a8 8 0 0 1 5-14z" fill="#b9773c" ${S}/><g fill="#fff"><circle cx="21" cy="20" r="1.4"/><circle cx="27" cy="20" r="1.4"/><circle cx="24" cy="33" r="1.8"/><circle cx="24" cy="39" r="1.8"/></g>`,
  bell:   `<path d="M24 14c-13 2-11 22-16 29h32c-5-7-3-27-16-29z" fill="#e0ac43" ${S}/><circle cx="24" cy="48" r="4" fill="#c98a2b" ${S}/>`,
  mitten: `<path d="M16 45V25q2-13 13-11q9 3 7 18q8-7 8 1q-1 8-9 12z" fill="#a51d33" ${S}/><path d="M13 43h24v9H13z" fill="#f6efe2" ${S}/>`
};

const PAPERS = {
  cream:    { name: 'default', bg: '#ffffff' },
  kraft:    { name: 'kraft', bg: '#d9c2a3' },
  sage:     { name: 'sage', bg: '#dbe2d3' },
  blush:    { name: 'blush', bg: '#f3dcdc' },
  sky:      { name: 'winter sky', bg: '#d6e0ee' },
  midnight: { name: 'midnight', bg: '#1d2440', dark: true },
  wine:     { name: 'wine', bg: '#471521', dark: true }
};

// ---------- ornaments restyled to match the tree ----------
// Low-resolution copies of each ornament, used for the pixel and knitted styles.
const GRID = { cols: 18, rows: 21, cell: 48 / 18 };
const PIXELS = {};
async function preparePixelOrnaments() {
  await Promise.all(Object.entries(ORNAMENTS).map(([key, art]) => new Promise(done => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = GRID.cols; c.height = GRID.rows;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, GRID.cols, GRID.rows);
      const d = x.getImageData(0, 0, GRID.cols, GRID.rows).data, cells = [];
      const solid = (i, j) => i >= 0 && j >= 0 && i < GRID.cols && j < GRID.rows && d[(j * GRID.cols + i) * 4 + 3] > 100;
      for (let j = 0; j < GRID.rows; j++) for (let i = 0; i < GRID.cols; i++) {
        const o = (j * GRID.cols + i) * 4;
        if (solid(i, j)) cells.push([i, j, '#' + [0, 1, 2].map(n => Math.min(255, Math.round(d[o + n] / 24) * 24).toString(16).padStart(2, '0')).join('')]);
        else if (solid(i - 1, j) || solid(i + 1, j) || solid(i, j - 1) || solid(i, j + 1)) cells.push([i, j, null]);
      }
      PIXELS[key] = cells; done();
    };
    img.onerror = done;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${GRID.cols * 8}" height="${GRID.rows * 8}" viewBox="0 0 48 56">${art}</svg>`);
  })));
}

const flood = (color, into, out, opacity = 1) => `<feFlood flood-color="${color}" flood-opacity="${opacity}"/><feComposite in2="${into}" operator="in" result="${out}"/>`;
const merge = (...ins) => `<feMerge>${ins.map(i => `<feMergeNode in="${i}"/>`).join('')}</feMerge>`;
const gloss = (blur, strength, exp) => `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="soft"/><feSpecularLighting in="soft" surfaceScale="5" specularConstant="${strength}" specularExponent="${exp}" lighting-color="#fff" result="spec"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in="spec" in2="SourceAlpha" operator="in" result="shine"/>`;
const wobble = (freq, scale) => `<feTurbulence baseFrequency="${freq}" numOctaves="2" seed="4" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="${scale}" result="wob"/>`;
const addShine = base => `<feComposite in="shine" in2="${base}" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="lit"/>`;

const LOOKS = {
  clay: { bare: true, fx: gloss(2.6, .75, 14) + addShine('SourceGraphic') + `<feOffset in="SourceAlpha" dy="2.4" result="off"/>` + flood('#000', 'off', 'drop', .3) + merge('drop', 'lit') },
  balloon: { bare: true, fx: `<feMorphology in="SourceGraphic" operator="dilate" radius="1.1" result="fat"/>` + gloss(3.2, 1.25, 26) + addShine('fat') + merge('lit') },
  water: { bare: true, fx: wobble('.12', 4.5) + `<feComponentTransfer in="wob" result="pale"><feFuncA type="linear" slope=".74"/></feComponentTransfer><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="big"/><feGaussianBlur in="big" stdDeviation="2.4" result="halo"/>` + flood('#ffffff', 'halo', 'paperlight', .65) + merge('paperlight', 'pale') },
  neon: { fx: `<feMorphology in="SourceAlpha" operator="erode" radius="2.4" result="in"/><feComposite in="SourceGraphic" in2="in" operator="out" result="ring"/><feColorMatrix in="ring" type="matrix" values="2 0 0 0 .4  0 2 0 0 .4  0 0 2 0 .4  0 0 0 1 0" result="bright"/><feGaussianBlur in="bright" stdDeviation="2.8" result="glow"/>` + flood('#2a2656', 'SourceAlpha', 'night', .95) + `<feComponentTransfer in="SourceGraphic" result="tint"><feFuncR type="linear" slope="1.5"/><feFuncG type="linear" slope="1.5"/><feFuncB type="linear" slope="1.5"/><feFuncA type="linear" slope=".6"/></feComponentTransfer>` + merge('glow', 'night', 'tint', 'glow', 'bright') },
  cut: { bare: true, fx: `<feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="edge"/>` + flood('#fffaf0', 'edge', 'card') + `<feOffset in="edge" dx="1.5" dy="3" result="off"/>` + flood('#000', 'off', 'drop', .28) + merge('drop', 'card', 'SourceGraphic') },
  glass: { fx: `<feMorphology in="SourceAlpha" operator="dilate" radius="2" result="edge"/>` + flood('#26211d', 'edge', 'lead') + gloss(1.8, 1.1, 18) + addShine('SourceGraphic') + merge('lead', 'lit') },
  poly: { bare: true, fx: `<feFlood x="-10" y="-10" width="34" height="80" flood-color="#fff" flood-opacity=".3" result="l"/><feComposite in="l" in2="SourceAlpha" operator="in" result="left"/><feFlood x="24" y="-10" width="40" height="80" flood-color="#000" flood-opacity=".28" result="r"/><feComposite in="r" in2="SourceAlpha" operator="in" result="right"/>` + merge('SourceGraphic', 'left', 'right') },
  wood: { fx: `<feColorMatrix type="saturate" values="0" result="grey"/><feComponentTransfer in="grey" result="oak"><feFuncR type="table" tableValues=".28 .68 .96"/><feFuncG type="table" tableValues=".16 .47 .82"/><feFuncB type="table" tableValues=".08 .28 .61"/></feComponentTransfer><feTurbulence baseFrequency=".03 .4" numOctaves="2" seed="2" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .3  0 0 0 0 .17  0 0 0 0 .08  1.4 0 0 0 -.45" result="grain"/><feComposite in="grain" in2="SourceAlpha" operator="in" result="g"/><feOffset in="SourceAlpha" dx="1.6" dy="2.6" result="off"/>` + flood('#4a2f1d', 'off', 'side') + merge('side', 'oak', 'g') },
  doodle: { fx: wobble('.09', 3) + `<feComponentTransfer in="wob" result="pale"><feFuncR type="linear" slope=".55" intercept=".45"/><feFuncG type="linear" slope=".55" intercept=".45"/><feFuncB type="linear" slope=".55" intercept=".45"/></feComponentTransfer><feMorphology in="wob" operator="dilate" radius="1.1" result="d"/><feComposite in="d" in2="wob" operator="out" result="o"/>` + flood(LINE, 'o', 'pen') + merge('pale', 'pen') }
};

// Ornament artwork (48x56 box) in the style of the chosen tree.
function ornamentArt(key, tree) {
  const style = (TREES[tree] || TREES.evergreen).style;
  const art = ORNAMENTS[key] || ORNAMENTS.red;
  const cells = PIXELS[key], u = GRID.cell;
  if (style === 'pixel' && cells) return `<g shape-rendering="crispEdges">${cells.map(([i, j, c]) => `<rect x="${(i * u).toFixed(2)}" y="${(j * u).toFixed(2)}" width="${(u + .15).toFixed(2)}" height="${(u + .15).toFixed(2)}" fill="${c || '#1c241f'}"/>`).join('')}</g>`;
  if (style === 'knit' && cells) return cells.map(([i, j, c]) => `<path d="M${(i * u + .3).toFixed(1)} ${(j * u).toFixed(1)}l${(u / 2 - .3).toFixed(1)} ${u.toFixed(1)}l${(u / 2 - .3).toFixed(1)} -${u.toFixed(1)}" fill="none" stroke="${c || '#f6efe2'}" stroke-width="2.1" stroke-linecap="round"/>`).join('');
  const look = LOOKS[style];
  if (!look) return hook + art;
  const id = 'o' + ++uid;
  const shape = look.bare ? art.split(`stroke="${LINE}"`).join('stroke="none"') : art;
  return `<filter id="${id}" x="-45%" y="-45%" width="190%" height="190%" color-interpolation-filters="sRGB">${look.fx}</filter>${hook}<g filter="url(#${id})">${shape}</g>`;
}

const ornamentSVG = (key, tree) => `<svg viewBox="0 0 48 56" aria-hidden="true">${ornamentArt(key, tree)}</svg>`;

function treeSVG(look, hung = [], extra = '') {
  const free = (look.extras || []).map((h, i) => `<g class="hung free" data-free="${i}" transform="translate(${h.x - 21} ${h.y - 8}) scale(.94)"><g class="swing">${ornamentArt(h.orn, look.tree)}</g></g>`).join('');
  const orns = hung.map(h => `<g class="hung" data-day="${h.day}" transform="translate(${h.x - 21} ${h.y - 8}) scale(.94)"><g class="swing" style="animation-delay:-${h.day % 7 * .5}s">${ornamentArt(h.orn, look.tree)}</g></g>`).join('');
  return `<svg class="tree" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 490">${treeBody(look.tree, look.color, look.lights, look.glow, look.garland, look.base)}
  <g transform="translate(180 ${/bow/.test(look.topper) ? 66 : 50})">${(TOPPERS[look.topper] || TOPPERS.gold).art}</g>${free}${orns}${extra}</svg>`;
}
