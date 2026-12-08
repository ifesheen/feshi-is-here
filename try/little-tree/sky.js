// Delicate clouds and mist for the white style, drawn once so there are no image files.
const Sky = (() => {
  const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const ease = t => t * t * (3 - 2 * t);
  const smooth = (a, b, v) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));
  // Value noise that repeats every `px` cells across, so each picture tiles sideways.
  function noise(x, y, px, s) {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = ease(x - x0), fy = ease(y - y0);
    const a = ((x0 % px) + px) % px, b = (a + 1) % px;
    const p = hash(a, y0, s), q = hash(a, y0 + 1, s);
    const top = p + (hash(b, y0, s) - p) * fx, low = q + (hash(b, y0 + 1, s) - q) * fx;
    return top + (low - top) * fy;
  }
  function fbm(u, v, px, py, s, octaves) {
    let sum = 0, total = 0;
    for (let o = 0, f = 1, amp = 1; o < octaves; o++, f *= 2, amp *= .55) {
      sum += amp * noise(u * px * f, v * py * f, px * f, s + o);
      total += amp;
    }
    return sum / total;
  }
  function layer({ seed, px, py, from, to, alpha, color, envelope }) {
    const w = 480, h = 270, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    for (let j = 0, i = 0; j < h; j++) {
      const v = j / h, e = envelope(v) * alpha * 255;
      for (let k = 0; k < w; k++, i += 4) {
        const u = k / w;
        const warp = e ? fbm(u, v, 4, 3, seed + 9, 3) - .5 : 0; // curls the edges
        d[i] = color[0]; d[i + 1] = color[1]; d[i + 2] = color[2];
        d[i + 3] = e ? e * smooth(from, to, fbm(u + warp * .14, v + warp * .4, px, py, seed, 5)) : 0;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  let layers;
  const get = () => layers || (layers = {
    clouds: layer({ seed: 11, px: 4, py: 5, from: .47, to: .75, alpha: .72, color: [188, 204, 229],
      envelope: v => smooth(0, .12, v) * (1 - smooth(.62, 1, v)) }),
    mist: layer({ seed: 37, px: 3, py: 6, from: .3, to: .72, alpha: .78, color: [196, 208, 227],
      envelope: v => smooth(0, .7, v) * (1 - .35 * smooth(.85, 1, v)) })
  });

  // Fill the two drifting strips behind the app.
  function mount(root) {
    for (const [name, canvas] of Object.entries(get())) root.querySelector('.' + name).style.backgroundImage = `url(${canvas.toDataURL()})`;
  }
  // The same sky on a saved picture.
  function paint(x, W, H) {
    const { clouds, mist } = get();
    for (const [img, top, height] of [[clouds, 0, H * .68], [mist, H * .52, H * .48]]) {
      const width = img.width * height / img.height * (img === mist ? 1.5 : 1);
      for (let left = 0; left < W; left += width) x.drawImage(img, left, top, width + 1, height);
    }
  }
  return { mount, paint };
})();
