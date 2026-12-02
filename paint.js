// ---------- paint: shared helpers for painterly pixel art (rules in ART_STYLE.md) ----------
// Light always comes from the low sun on the RIGHT: right-facing sides are lit and warm, left sides cool and shaded.

// Color ramps, dark to light. Shadows lean plum/purple, lights lean gold (hue shifting). The first color is the outline.
const PAL = {
  sky: [[0, '#2f5296'], [0.22, '#4570b0'], [0.42, '#6390c6'], [0.58, '#86abd2'], [0.7, '#abc2d6'], [0.79, '#cfd2cc'], [0.86, '#e8d5b0'], [0.93, '#f4c88a'], [1, '#f6b46c']],
  cloud: ['#7f7fae', '#9b9ac2', '#bab5d2', '#d6cdda', '#eddfd8', '#fbedd6'],
  mesaFar: ['#9a7f94', '#ae8b9c', '#c49ba0', '#d6aba2', '#e6bca4', '#f2cfb0'],
  mesaMid: ['#4a2a42', '#62344a', '#7e3f48', '#9c4f44', '#b8623f', '#d27c4c', '#e89a62'],
  plain: ['#e0b090', '#d29c7e', '#c4886a', '#b47458', '#a36249', '#93543f'],
  rust: ['#3e1f2b', '#5c2a2c', '#7d3a30', '#9c4a34', '#b45a3a', '#c86c44', '#dc8a58', '#eeac78'],
  sage: ['#2a2f2a', '#3d4a3a', '#55654a', '#6f8152', '#8d9c60', '#adb672', '#cfcf8c'],
  cactus: ['#22302c', '#33463a', '#476048', '#5f7a52', '#7c955c', '#9cb06a', '#c2c886'],
  wood: ['#2a1a1e', '#46282a', '#64382e', '#82503a', '#a06a48'],
  stone: ['#3a2a36', '#5a4652', '#7a6670', '#9c8a8e', '#bcaca8', '#dccbc0'],
  grass: ['#1f3328', '#2f4c30', '#426836', '#5a843e', '#77a04a', '#9cbc5e', '#c8d47a'],
  water: ['#f2d6a2', '#dcd4bc', '#b4c6cc', '#8eb0c8', '#7096be', '#5c82b0', '#4e72a4', '#45669a'],
  shade: '#3a1c2a',      // cast shadows on warm ground
  smooth(stops, n) {     // a gradient with n extra in-between colors per step, for big soft areas like the sky (less visible dither)
    const out = [];
    for (let i = 0; i < stops.length - 1; i++) for (let k = 0; k <= n; k++) { const f = k / (n + 1); out.push([stops[i][0] + (stops[i + 1][0] - stops[i][0]) * f, mix(stops[i][1], stops[i + 1][1], f)]); }
    out.push(stops[stops.length - 1]);
    return out;
  },
  glow: '#fff0c8',       // sunlight
};
const SUN = { x: 262, y: 88, r: 11 };   // where the sun sits in outdoor scenes

// ---- colors ----
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function hexOf(r, g, b) { return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1); }
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hexOf(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

// ---- ordered dithering: blends two colors with a fixed 4x4 pattern, the classic pixel-art way ----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function bayer(x, y) { return BAYER[(y & 3) * 4 + (x & 3)]; }
// a ramp color for brightness f (0 = darkest, 1 = lightest), dithered between neighbouring steps
function rampPick(ramp, f, x, y) {
  f = clamp01(f) * (ramp.length - 1);
  const i = Math.floor(f);
  return ramp[Math.min(ramp.length - 1, (f - i) > bayer(x, y) ? i + 1 : i)];
}
// the same with uneven stops: [[0, col], [0.3, col], ..., [1, col]]
function gradPick(stops, f, x, y) {
  f = clamp01(f);
  let i = 0;
  while (i < stops.length - 2 && f > stops[i + 1][0]) i++;
  const a = stops[i], b = stops[i + 1], fr = (f - a[0]) / (b[0] - a[0]);
  return fr > bayer(x, y) ? b[1] : a[1];
}

// ---- smooth noise. per = repeat every `per` lattice cells sideways (0 = never), so strips can tile ----
function vnoise(x, y, seed, per) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const wrap = i => per ? ((i % per) + per) % per : i;
  const h = (i, j) => hash(wrap(i) * 7919 + j * 104729 + seed * 1013);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, seed, per, oct) {
  oct = oct || 3;
  let s = 0, amp = 0.5, f = 1, tot = 0;
  for (let o = 0; o < oct; o++) { s += amp * vnoise(x * f, y * f, seed + o * 31, per ? per * f : 0); tot += amp; amp *= 0.5; f *= 2; }
  return s / tot;
}

// ---- a fast pixel canvas ----
const PACKED = {};
function pack(col, a) {
  const k = a === undefined ? col : col + a;
  if (PACKED[k] === undefined) { const [r, g, b] = rgb(col); PACKED[k] = ((Math.round((a === undefined ? 1 : a) * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0; }
  return PACKED[k];
}
function painter(w, h) {
  const [cv, c] = makeCanvas(w, h);
  const img = c.createImageData(w, h), d = new Uint32Array(img.data.buffer);
  return {
    w, h, cv,
    set(x, y, col) { if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = pack(col); },
    setA(x, y, col, a) { if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = pack(col, Math.round(a * 20) / 20); },
    done() { c.putImageData(img, 0, 0); return cv; },
  };
}

// ---- which side the light comes from: 1 = right (the desert), -1 = left (the home base, where the sun is over the bay) ----
let LIGHT_X = 1;
// A hue-shifted ramp around one base color: darker steps lean plum, lighter steps lean warm cream. The middle step is `col`.
function rampOf(col, n) {
  n = n || 7;
  const out = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1) * 2 - 1; out.push(f < 0 ? mix(col, '#24142a', -f * 0.6) : mix(col, '#fff2d2', f * 0.45)); }
  return out;
}
// the shade (cool, darker) and light (warm, lighter) versions of a color, for automatic shading of rectangle parts
const SHADES = {};
function shadesOf(col) { return SHADES[col] || (SHADES[col] = [mix(col, '#2a1630', 0.3), mix(col, '#fff0cc', 0.22), mix(col, '#2a1630', 0.55)]); }

// A textured surface filling a rectangle, built from one base color. kind:
//   'plaster' soft blotches; 'wood' horizontal planks (opt.plank = height); 'woodV' vertical boards (opt.plank = width);
//   'stone' blocks (opt.bw, opt.bh); 'tile' square tiles (opt.size); 'rock' rough cave rock; 'cloth' hanging folds (opt.fold)
// opt.light: 'top' | 'bottom' (brighter toward that side), opt.edge: darken near the edges (ambient shadow in corners), opt.seed, opt.grain
function fillTex(c, x, y, w, h, col, kind, opt) {
  opt = opt || {};
  const ramp = rampOf(col, 9), p = painter(w, h), sd = opt.seed || 7, gr = opt.grain === undefined ? 1 : opt.grain;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = i + x, Y = j + y;   // texture follows world position, so neighbouring fills line up
    let s = 0.5;
    if (opt.light === 'top') s += 0.16 - 0.32 * j / Math.max(1, h - 1);
    if (opt.light === 'bottom') s -= 0.16 - 0.32 * j / Math.max(1, h - 1);
    if (kind === 'plaster') s += (fbm(X / 7, Y / 7, sd) - 0.5) * 0.4 * gr + (hash(X * 7 + Y * 131 + sd) < 0.04 ? -0.08 : 0);
    else if (kind === 'wood') {
      const ph = opt.plank || 6, row = Math.floor(Y / ph), ry = Y - row * ph;
      s += (hash(row * 17 + sd) - 0.5) * 0.14 + (fbm(X / 16, Y * 1.3, sd + row, 0, 2) - 0.5) * 0.4 * gr;
      if (ry === 0) s = 0.1; else if (ry === 1) s += 0.14;
      if (hash(row * 31 + Math.floor((X + row * 23) / 48) + sd) < 0.5 && (X + row * 23) % 48 === 0) s = 0.12;
    } else if (kind === 'woodV') {
      const pw = opt.plank || 8, col2 = Math.floor(X / pw), rx = X - col2 * pw;
      s += (hash(col2 * 13 + sd) - 0.5) * 0.14 + (fbm(X * 1.3, Y / 16, sd + col2, 0, 2) - 0.5) * 0.4 * gr;
      if (rx === 0) s = 0.12; else if (rx === 1) s += 0.12;
    } else if (kind === 'stone') {
      const bw = opt.bw || 14, bh = opt.bh || 7, row = Math.floor(Y / bh), ox = (row % 2) * Math.floor(bw / 2), bx = Math.floor((X + ox) / bw);
      const ry = Y - row * bh, rx = X + ox - bx * bw;
      s += (hash(row * 97 + bx * 13 + sd) - 0.5) * 0.22 + (fbm(X / 4, Y / 4, sd) - 0.5) * 0.3 * gr;
      if (ry === bh - 1 || rx === bw - 1) s = 0.12;
      else if (ry === 0 || rx === 0) s += 0.16;
      else if (ry === bh - 2) s -= 0.08;
    } else if (kind === 'tile') {
      const sz = opt.size || 10, tx = Math.floor(X / sz), ty = Math.floor(Y / sz), rx = X - tx * sz, ry = Y - ty * sz;
      s += ((tx + ty) % 2 ? 0.08 : -0.06) + (fbm(X / 5, Y / 5, sd) - 0.5) * 0.18 * gr;
      if (rx === sz - 1 || ry === sz - 1) s = 0.2; else if (rx === 0 || ry === 0) s += 0.18;
      if (rx === 2 && ry === 2) s += 0.3;
    } else if (kind === 'rock') {
      const n = fbm(X / 9, Y / 7, sd, 0, 4);
      s += (n - 0.5) * 0.5 * gr;
      const n2 = fbm((X + 2) / 9, (Y + 2) / 7, sd, 0, 4);   // light from above-left of a bump
      s += (n - n2) * 1.3 * gr;
    } else if (kind === 'cloth') {
      const fold = opt.fold || 6;
      s += Math.sin(X / fold * Math.PI) * 0.16 + (fbm(X / 4, Y / 8, sd) - 0.5) * 0.15 * gr;
    }
    if (opt.edge) { const d = Math.min(i, j, w - 1 - i, h - 1 - j); if (d < opt.edge) s -= (1 - d / opt.edge) * 0.18; }
    p.set(i, j, rampPick(ramp, s, X, Y));
  }
  c.drawImage(p.done(), Math.round(x), Math.round(y));
}

// The lighting pass for a finished background: darkens it to an ambient level, then adds pools of colored light
// (lamps, windows, lava) and darkens the corners. Light levels are dithered so it still looks like pixel art.
// lights: [{ x, y, r, i, col: [r, g, b] multipliers }]; opt: { amb: ambient level, ambCol: [r, g, b], vig: corner darkening, rect: [x, y, w, h] only }
function relight(cv, lights, opt) {
  const c = cv.getContext('2d'), [rx, ry, rw, rh] = opt.rect || [0, 0, cv.width, cv.height];
  const img = c.getImageData(rx, ry, rw, rh), d = img.data, amb = opt.amb === undefined ? 0.8 : opt.amb, ac = opt.ambCol || [1, 1, 1], vig = opt.vig || 0;
  for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) {
    const X = rx + i, Y = ry + j, b = bayer(X, Y);
    let lr = amb * ac[0], lg = amb * ac[1], lb = amb * ac[2];
    for (const L of lights) {
      const dd = Math.hypot(X - L.x, (Y - L.y) * (L.sy || 1)) / L.r;
      if (dd >= 1) continue;
      const f = Math.floor((1 - dd) * (1 - dd) * 6 + b) / 6 * L.i;
      lr += f * L.col[0]; lg += f * L.col[1]; lb += f * L.col[2];
    }
    if (vig) { const ex = (X - W / 2) / (W / 2), ey = (Y - H / 2) / (H / 2), v = Math.floor(Math.max(0, ex * ex * 0.6 + ey * ey * 0.8 - 0.25) * vig * 6 + b) / 6; lr -= v; lg -= v; lb -= v * 0.8; }
    const k = (j * rw + i) * 4;
    d[k] = Math.min(255, d[k] * lr); d[k + 1] = Math.min(255, d[k + 1] * lg); d[k + 2] = Math.min(255, d[k + 2] * lb);
  }
  c.putImageData(img, rx, ry);
}
const WARM = [1.25, 1.02, 0.7], FIRE = [1.35, 0.85, 0.45], COOLDIM = [0.78, 0.8, 1], MINT = [0.85, 1.2, 1.0];

// ---- sprites built once and kept ----
const SPRITES = {};
function sprite(key, make) { return SPRITES[key] || (SPRITES[key] = make()); }

// A shaded sprite from a shape. inside(x, y) says whether a pixel is part of the shape.
// Each row is shaded across its width like a cylinder (dark left, lit right), plus a little grain.
// opt: { grain: 0..1, seed, top: extra light on top edges, rim: true for a 1px sunlit rim, flat: 0..1 less roundness,
//        shadeFn(x, y, s) to adjust brightness, noOutline }
// The outline is the ramp's first color, softened to its second color on the sunny (right) side.
function litSprite(w, h, inside, ramp, opt) {
  opt = opt || {};
  const p = painter(w + 2, h + 2), body = ramp.slice(1), seed = opt.seed || 1;
  const IN = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!IN(x, y)) continue;
    let l = x, r = x;
    while (IN(l - 1, y)) l--;
    while (IN(r + 1, y)) r++;
    let u = r > l ? (x - l) / (r - l) : 0.6;
    if (LIGHT_X < 0) u = 1 - u;
    let s = 0.18 + 0.7 * Math.pow(u, 0.9) * (1 - (opt.flat || 0)) + (opt.flat || 0) * 0.45;
    if (!IN(x, y - 1)) s += opt.top === undefined ? 0.12 : opt.top;
    if (!IN(x, y + 1)) s -= 0.1;
    if (opt.grain) s += (fbm(x / 3, y / 3, seed) - 0.5) * opt.grain;
    if (opt.shadeFn) s = opt.shadeFn(x, y, s);
    if (opt.rim !== false && (LIGHT_X > 0 ? !IN(x + 1, y) && x > l : !IN(x - 1, y) && x < r)) s = Math.max(s, 0.92);
    p.set(x + 1, y + 1, rampPick(body, s, x, y));
  }
  if (!opt.noOutline) for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (IN(x, y)) continue;
    const left = IN(x - 1, y), right = IN(x + 1, y), up = IN(x, y - 1), down = IN(x, y + 1);
    const sunny = LIGHT_X > 0 ? left && !right : right && !left;
    if (left || right || up || down) p.set(x + 1, y + 1, sunny ? ramp[1] : ramp[0]);
  }
  return p.done();
}
// draw a sprite so that its bottom-centre sits at (x, y)
function blitFoot(c, cv, x, y) { c.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height + 1)); }

// ---- parallax strips: a picture `w` wide that repeats sideways ----
function drawStrip(c, cv, off, y) {
  const w = cv.width;
  for (let x = -(((Math.floor(off) % w) + w) % w); x < W; x += w) c.drawImage(cv, x, y);
}
// one row of a strip, scrolled on its own (for ground that scrolls faster the nearer it is)
function drawStripRow(c, cv, row, off, y) {
  const w = cv.width;
  for (let x = -(((Math.floor(off) % w) + w) % w); x < W; x += w) c.drawImage(cv, 0, row, w, 1, x, y, w, 1);
}

// ---- light and shadow ----
// a soft shadow lying on the ground, stretching left (away from the sun) from a foot at (x, y)
function castShadow(c, x, y, w, len) {
  c.fillStyle = PAL.shade;
  c.globalAlpha = 0.42;
  x = Math.round(x); y = Math.round(y);
  const x0 = x - len, x1 = x + Math.ceil(w / 2);
  for (let px = x0; px < x1; px++) {
    const f = (px - x0) / (x1 - x0);   // 0 at the far tip, 1 at the foot
    c.fillRect(px, y, 1, 1);
    if (f > 0.35 && ((px + y) & 1 || f > 0.7)) c.fillRect(px, y - 1, 1, 1);
  }
  c.globalAlpha = 1;
}
// rings of sunlight around the sun, drawn over far scenery so it is washed out near the sun
// (sx, sy, sr, strength) default to the desert sun
function sunBloom(sx, sy, sr, k, col) {
  sx = sx === undefined ? SUN.x : sx; sy = sy === undefined ? SUN.y : sy; sr = sr || SUN.r; k = k || 1; col = col || PAL.glow;
  return sprite('bloom' + sx + ',' + sy + ',' + sr + ',' + k + col, () => {
    const p = painter(W, H), rings = [[sr + 4, 0.38], [sr + 9, 0.26], [sr + 17, 0.17], [sr + 29, 0.1], [sr + 48, 0.05]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - sx, (y - sy) * 1.15);
      let a = 0;
      for (const [r, ra] of rings) if (d <= r) a += ra * (d > r - 1 && bayer(x, y) < 0.5 ? 0.5 : 1);
      if (a > 0) p.setA(x, y, col, Math.min(0.85, a * k));
    }
    return p.done();
  });
}
// a sky gradient inside a rectangle (stops as in PAL.sky), with an optional sun disc
function paintSkyRect(c, x, y, w, h, stops, sun) {
  const p = painter(w, h), st = PAL.smooth(stops, 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.set(i, j, gradPick(st, j / Math.max(1, h - 1), i + x, j + y));
  if (sun) for (let j = -sun.r - 1; j <= sun.r + 1; j++) for (let i = -sun.r - 1; i <= sun.r + 1; i++) {
    const d = Math.hypot(i, j), px = sun.x - x + i, py = sun.y - y + j;
    if (d <= sun.r - 2) p.set(px, py, '#fffcf0'); else if (d <= sun.r || (d <= sun.r + 0.8 && bayer(i, j) < 0.5)) p.set(px, py, '#ffefbe');
  }
  c.drawImage(p.done(), x, y);
}
// a warm dithered haze lying on the horizon line, from `up` pixels above it to `down` below
function hazeBand(hz, up, down, col, peak) {
  return sprite('haze' + hz + up + down + col + peak, () => {
    const p = painter(W, up + down);
    for (let y = 0; y < up + down; y++) {
      const dy = y - up, f = dy < 0 ? 1 + dy / up : 1 - dy / down;
      for (let x = 0; x < W; x++) if (f * f > bayer(x, y) * 0.9) p.setA(x, y, col, peak * (0.45 + 0.55 * f));
    }
    return p.done();
  });
}
