// ---------- art: pixel-art drawing (scenes, characters, icons) ----------
// Everything is drawn on a small 320x180 canvas and scaled up with crisp pixels.
const W = 320, H = 180;
const INK = '#140d20';

function hash(n) { n = Math.imul(n | 0, 374761393) + 668265263; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
function makeCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; return [cv, c]; }

// ---- Sky: twilight bands from deep purple to gold, with a checker dither between bands ----
const SKY = ['#1E1530', '#251a3b', '#2f2048', '#3d2756', '#512f63', '#6a376a', '#87406c', '#a44d68', '#c0605e', '#d67952', '#e49447', '#eeae4e', '#f5c869'];
function paintSky(c, horizon) {
  const n = SKY.length;
  for (let y = 0; y < horizon; y++) {
    const f = y / horizon * (n - 1), i = Math.min(n - 2, Math.floor(f)), fr = f - i;
    R(c, 0, y, W, 1, SKY[i]);
    c.fillStyle = SKY[i + 1];
    if (fr > 0.66) { for (let x = (y & 1); x < W; x += 2) c.fillRect(x, y, 1, 1); }
    else if (fr > 0.4) { for (let x = (y & 1) * 2; x < W; x += 4) c.fillRect(x, y, 1, 1); }
  }
}
// The low sun: a half disc sitting on the horizon with soft rings of light around it
function paintSun(c, cx, cy, r) {
  const disc = (rr, col, a) => { c.globalAlpha = a; c.fillStyle = col; for (let dy = -rr; dy <= 0; dy++) { const hw = Math.floor(Math.sqrt(rr * rr - dy * dy)); c.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); } c.globalAlpha = 1; };
  disc(r + 18, '#f7c35e', 0.08); disc(r + 10, '#f7c35e', 0.14); disc(r + 5, '#fbd88a', 0.28); disc(r, '#fde3a0', 1); disc(r - 3, '#fff3cf', 1);
}
// Stars twinkle in the purple part of the sky
function drawStars(c, t, maxY, count) {
  for (let k = 0; k < count; k++) {
    const x = Math.floor(hash(k) * W), y = Math.floor(hash(k + 99) * hash(k + 7) * maxY);
    const tw = 0.5 + 0.5 * Math.sin(t * 0.0015 * (1 + hash(k + 3)) + k * 2.1);
    if (tw < 0.25) continue;
    c.globalAlpha = 0.35 + tw * 0.65;
    R(c, x, y, 1, 1, '#f4ecd8');
    if (k % 11 === 0 && tw > 0.7) { R(c, x - 1, y, 1, 1, '#b9ae98'); R(c, x + 1, y, 1, 1, '#b9ae98'); R(c, x, y - 1, 1, 1, '#b9ae98'); R(c, x, y + 1, 1, 1, '#b9ae98'); }
  }
  c.globalAlpha = 1;
}

// ---- Drawing a figure from rectangles: [x, y, w, h, color, flag] relative to the feet (bottom-center) ----
// flag: none = part of the outlined silhouette, 1 = detail (no outline), 2 = gets its own outline on top of earlier parts.
function drawParts(c, parts, x, y, face) {
  x = Math.round(x); y = Math.round(y);
  const fx = p => face > 0 ? p[0] : -(p[0] + p[2]);
  c.fillStyle = INK;
  for (const p of parts) if (!p[5]) c.fillRect(x + fx(p) - 1, y + p[1] - 1, p[2] + 2, p[3] + 2);
  for (const p of parts) {
    if (p[5] === 2) { c.fillStyle = INK; c.fillRect(x + fx(p) - 1, y + p[1] - 1, p[2] + 2, p[3] + 2); }
    c.fillStyle = p[4]; c.fillRect(x + fx(p), y + p[1], p[2], p[3]);
  }
}

// Character looks. f = walk frame (0-3, 0 = standing), bl = blinking, t = time (ms)
const LOOKS = {
  ilo(f, bl) {
    const s = [0, 1, 0, -1][f & 3], b = f & 1, P = [];
    P.push([-4 + s, -12 + b, 2, 6, '#cbbd9c'], [-4 + s, -7 + b, 2, 1, '#a86e48', 1]);          // back arm
    P.push([-7, -13 + b, 3, 2, '#24664c'], [-7, -11 + b, 2, 2, '#24664c']);                   // scarf tail
    P.push([-3 - s, -6 + b, 2, 6 - b, '#2f4d5a'], [-3 - s, -2, 3, 2, '#4a2c1c']);             // back leg
    P.push([0 + s, -6 + b, 2, 6 - b, '#3b6070'], [0 + s, -2, 3, 2, '#5a3826']);               // front leg
    P.push([-4, -13 + b, 7, 7, '#efe3c6'], [-4, -13 + b, 2, 7, '#d6c8a6', 1], [-4, -8 + b, 7, 1, '#6b3f24', 1], [2, -8 + b, 1, 1, '#e8a33d', 1]); // tunic + belt
    P.push([-4, -14 + b, 7, 2, '#2d7a5c']);                                                    // scarf
    P.push([-4, -21 + b, 8, 7, '#c98a5a']);                                                    // head
    P.push([-5, -22 + b, 8, 3, '#2a1a22'], [-5, -20 + b, 3, 4, '#2a1a22'], [-7, -20 + b, 2, 3, '#2a1a22']); // hair + tail
    P.push(bl ? [2, -17 + b, 1, 1, INK, 1] : [2, -18 + b, 1, 2, INK, 1]);                      // eye
    P.push([4, -17 + b, 1, 2, '#c98a5a'], [1, -15 + b, 1, 1, '#d9826a', 1]);                  // nose, cheek
    P.push([-1 - s, -12 + b, 2, 6, '#efe3c6', 2], [-1 - s, -7 + b, 2, 1, '#c98a5a', 1]);      // front arm
    return P;
  },
  brask(f, bl, t) {
    const s = [0, 1, 0, -1][f & 3], b = f & 1, P = [];
    const glow = (Math.sin((t || 0) * 0.004) > 0) ? '#c9a2ff' : '#a77ff0';
    P.push([-8, -11 + b, 3, 5, '#7a5030'], [-8, -14 + b, 2, 3, glow]);                         // satchel + glowing vial
    P.push([-6 + s, -10 + b, 3, 6, '#54406f'], [-6 + s, -5 + b, 3, 1, '#c48a68', 1]);          // back arm
    P.push([-4 - s, -4 + b, 3, 4 - b, '#4a3a5a'], [-4 - s, -2, 4, 2, '#2e1e18']);             // back leg
    P.push([1 + s, -4 + b, 3, 4 - b, '#5a4a6e'], [1 + s, -2, 4, 2, '#3e2a20']);               // front leg
    P.push([-5, -11 + b, 10, 8, '#6a4f8e'], [-5, -11 + b, 2, 8, '#584078', 1], [-1, -10 + b, 6, 7, '#8a5a34', 1], [-5, -5 + b, 10, 1, '#3a2418', 1]); // shirt, apron, belt
    P.push([-4, -17 + b, 9, 6, '#e0a882']);                                                    // head
    P.push([-5, -18 + b, 7, 2, '#8a3a22'], [-6, -17 + b, 3, 7, '#8a3a22']);                   // hair + braid
    P.push([-4, -16 + b, 9, 1, '#3a2a20', 1], [2, -17 + b, 3, 2, '#7fe0d0', 2]);              // goggles
    P.push([2, -15 + b, 2, 1, '#8a3a22', 1], bl ? [3, -14 + b, 1, 1, '#c48a68', 1] : [3, -14 + b, 1, 1, INK, 1]); // brow, eye
    P.push([5, -14 + b, 1, 2, '#e0a882']);                                                     // nose
    P.push([-1, -11 + b, 7, 6, '#b5512f', 2], [-1, -11 + b, 7, 1, '#cf7448', 1], [1, -7 + b, 3, 2, '#93401f', 1]); // beard
    P.push([0 - s, -10 + b, 3, 6, '#6a4f8e', 2], [0 - s, -5 + b, 3, 1, '#e0a882', 1]);       // front arm
    return P;
  },
  // a caravaner (background extra)
  caravaner(f, bl) {
    const P = [];
    P.push([-3, -6, 2, 6, '#5a4a3a'], [0, -6, 2, 6, '#6a5a48']);
    P.push([-4, -14, 7, 8, '#c9a16a'], [-4, -14, 2, 8, '#ad8656', 1]);
    P.push([-4, -21, 8, 7, '#9a6a48']);
    P.push([-6, -23, 12, 2, '#efe3c6'], [-4, -25, 8, 2, '#efe3c6']);                          // wide hat
    P.push(bl ? [2, -18, 1, 1, INK, 1] : [2, -19, 1, 2, INK, 1]);
    P.push([-1, -13, 2, 6, '#c9a16a', 2]);
    return P;
  }
};
const HITBOX = { ilo: [-7, -23, 13, 24], brask: [-8, -19, 15, 20] };
function drawChar(c, id, x, y, o) { o = o || {}; drawParts(c, LOOKS[id](o.frame || 0, o.blink, o.t), x, y, o.face || 1); }

// A small portrait canvas for the UI cards
function portrait(id, scale) {
  const [cv, c] = makeCanvas(30, 28);
  R(c, 0, 0, 30, 28, '#3a2a56'); R(c, 0, 20, 30, 8, '#4a3666');
  drawChar(c, id, 15, 26, { frame: 0 });
  cv.className = 'portrait'; cv.style.width = (30 * (scale || 2)) + 'px'; cv.style.height = (28 * (scale || 2)) + 'px';
  return cv;
}

// ---- Tiny UI icons (drawn once, used as images) ----
const ICON_PARTS = {
  reefs: [[1, 0, 5, 7, '#e8a33d'], [0, 1, 7, 5, '#e8a33d'], [2, 2, 3, 3, '#f7d27a', 1], [3, 1, 1, 1, '#fff3cf', 1]],
  vein_glass: [[2, 0, 3, 7, '#b98aff'], [0, 3, 2, 4, '#8b6bb8'], [5, 2, 2, 5, '#9c7ae0'], [3, 1, 1, 3, '#efe0ff', 1]],
  cup_leaf: [[3, 3, 1, 4, '#5f7a4c'], [0, 1, 3, 2, '#8fa876'], [4, 0, 3, 2, '#8fa876'], [1, 1, 1, 1, '#bfe6ff', 1], [5, 0, 1, 1, '#bfe6ff', 1]],
  map_fragment: [[0, 1, 7, 6, '#e6d6ae'], [1, 2, 3, 1, '#8b6bb8', 1], [3, 3, 2, 1, '#8b6bb8', 1], [5, 4, 1, 1, '#c2553f', 1], [0, 1, 2, 1, '#c9b78c', 1]],
  rainwater: [[2, 0, 3, 2, '#8a5a34'], [1, 2, 5, 5, '#7fb4e8'], [2, 3, 1, 2, '#d8ecff', 1]],
  codex: [[0, 0, 7, 7, '#1F5A45'], [1, 1, 5, 5, '#2d7a5c', 1], [6, 0, 1, 7, '#efe3c6', 1], [2, 3, 3, 1, '#e8a33d', 1]],
  rest: [[0, 4, 7, 3, '#6a4f8e'], [0, 2, 2, 2, '#efe3c6'], [3, 0, 3, 1, '#b9ae98', 1], [5, 1, 1, 1, '#b9ae98', 1], [3, 2, 3, 1, '#b9ae98', 1]]
};
const ICONS = {};
function buildIcons() {
  for (const k in ICON_PARTS) { const [cv, c] = makeCanvas(9, 9); drawParts(c, ICON_PARTS[k], 1, 1, 1); ICONS[k] = cv.toDataURL(); }
}
function icon(k) { return `<img class="ico" src="${ICONS[k]}" alt="">`; }

// =====================================================================
// GUILD HALL (Tiny Tower-style cutaway of the Seneo Expedition Society)
// =====================================================================
const HALL = { horizon: 150, x0: 84, x1: 236, floors: [{ feet: 166, min: 116, max: 198 }, { feet: 106, min: 98, max: 168 }], beds: { ilo: 178, brask: 204 } };
let HALL_BG = null;
function paintHallBG() {
  const [cv, c] = makeCanvas(W, H);
  const hz = HALL.horizon;
  paintSky(c, hz);
  paintSun(c, 42, hz, 14);
  // Uwaji Bay on the left, with a gold road of light under the sun
  R(c, 0, hz, 96, 20, '#3b3060'); R(c, 0, hz, 96, 1, '#5a4680');
  for (let y = hz + 2; y < hz + 20; y += 3) { const w = 10 + (y - hz); R(c, 42 - w / 2, y, w, 1, '#c9874a'); R(c, 42 - w / 4, y, w / 2, 1, '#f2c065'); }
  // The city on the right: low buildings, and the Lumino Palace dome
  for (let i = 0; i < 9; i++) { const bx = 236 + i * 10, bh = 8 + Math.floor(hash(i + 40) * 14); R(c, bx, hz + 20 - bh - 8, 10, bh + 8, i % 2 ? '#3a2851' : '#33244a'); if (hash(i + 70) > 0.4) R(c, bx + 3, hz + 14 - bh, 2, 2, '#e8a33d'); }
  const dx = 292; R(c, dx - 12, hz - 14, 24, 34, '#45325e');
  for (let dy = -10; dy <= 0; dy++) { const hw = Math.floor(Math.sqrt(100 - dy * dy)); R(c, dx - hw, hz - 14 + dy, hw * 2 + 1, 1, '#4f3a6a'); }
  R(c, dx - 1, hz - 30, 2, 6, '#4f3a6a'); R(c, dx, hz - 32, 1, 2, '#f7c35e');
  for (let dy = -10; dy <= -2; dy++) { const hw = Math.floor(Math.sqrt(100 - dy * dy)); R(c, dx + hw, hz - 14 + dy, 1, 1, '#e8a33d'); }
  for (let i = 0; i < 4; i++) R(c, dx - 9 + i * 6, hz - 8, 2, 3, '#f2c065');
  // Street
  R(c, 0, 170, W, 10, '#c9b791'); R(c, 0, 170, W, 1, '#e0d0a8');
  for (let x = 0; x < W; x += 12) R(c, x + ((x / 12) % 2) * 6, 174, 1, 6, '#ab9a78');
  R(c, 0, 176, W, 1, '#ab9a78');

  const x0 = HALL.x0, x1 = HALL.x1, w = x1 - x0;
  // Roof parapet with the emerald band of Syana, and the Society's sign
  R(c, x0 - 2, 46, w + 4, 9, '#efe4c8'); R(c, x0 - 2, 50, w + 4, 2, '#1F5A45'); R(c, x0 - 2, 46, w + 4, 1, '#fff6df');
  R(c, 134, 44, 2, 3, '#3b2a2a'); R(c, 184, 44, 2, 3, '#3b2a2a');
  R(c, 126, 26, 68, 19, INK); R(c, 127, 27, 66, 17, '#efe4c8'); R(c, 129, 29, 62, 13, '#1F5A45');
  for (let dy = -6; dy <= 0; dy++) { const hw = Math.floor(Math.sqrt(36 - dy * dy)); R(c, 160 - hw, 39 + dy, hw * 2 + 1, 1, '#e8a33d'); }
  R(c, 160 - 3, 36, 7, 1, '#f7d27a'); R(c, 131, 39, 58, 1, '#efe4c8');
  for (let i = 0; i < 5; i++) R(c, 136 + i * 2, 35 - i, 1, 1, '#efe4c8'), R(c, 184 - i * 2, 35 - i, 1, 1, '#efe4c8');
  R(c, 226, 12, 1, 35, '#8a7a6a');   // flagpole (flag is animated)

  // Outer walls
  R(c, x0, 55, 4, 115, '#efe4c8'); R(c, x1 - 4, 55, 4, 115, '#d8ccae'); R(c, x0, 55, 1, 115, '#fff6df');
  // Upper floor: plum wallpaper
  R(c, x0 + 4, 55, w - 8, 51, '#5d3f52');
  for (let x = x0 + 8; x < x1 - 4; x += 8) R(c, x, 58, 1, 48, '#664760');
  R(c, x0 + 4, 55, w - 8, 3, '#3b2a2a');
  // Window with the evening sky
  R(c, 140, 64, 26, 22, '#efe4c8'); R(c, 142, 66, 22, 18, '#e49447'); R(c, 142, 66, 22, 6, '#87406c'); R(c, 142, 72, 22, 5, '#c0605e');
  R(c, 152, 66, 2, 18, '#efe4c8'); R(c, 142, 74, 22, 1, '#efe4c8'); R(c, 140, 86, 26, 2, '#cbbd9c');
  // Shelf with books, and the alchemy bench
  R(c, 92, 70, 38, 2, '#7a4f30');
  const books = ['#c2553f', '#2d7a5c', '#e8a33d', '#8b6bb8', '#efe3c6', '#c2553f', '#1F5A45'];
  for (let i = 0; i < 7; i++) R(c, 94 + i * 4 + (i > 3 ? 3 : 0), 62 + (i % 3 === 1 ? 1 : 0), 3, 8 - (i % 3 === 1 ? 1 : 0), books[i]);
  R(c, 92, 92, 38, 3, '#8a5a34'); R(c, 92, 92, 38, 1, '#a8744a'); R(c, 94, 95, 2, 11, '#6a4226'); R(c, 126, 95, 2, 11, '#6a4226');
  R(c, 96, 104, 30, 1, '#6a4226');
  // flasks (outlined)
  const flask = (parts) => drawParts(c, parts, 0, 0, 1);
  flask([[97, 85, 4, 7, '#b98aff'], [98, 82, 2, 3, '#d8ccae'], [98, 86, 1, 3, '#efe0ff', 1]]);
  flask([[105, 86, 7, 6, '#6fd8c4'], [107, 83, 3, 3, '#d8ccae'], [106, 87, 2, 2, '#c8fff4', 1]]);
  flask([[116, 80, 3, 12, '#e8a33d'], [116, 78, 3, 2, '#d8ccae'], [116, 82, 1, 5, '#f7d27a', 1]]);
  flask([[121, 88, 5, 4, '#c2553f'], [122, 86, 3, 2, '#d8ccae']]);
  // Beds
  for (const [id, bx, col] of [['ilo', HALL.beds.ilo, '#2d7a5c'], ['brask', HALL.beds.brask, '#6a4f8e']]) {
    drawParts(c, [[bx, 96, 2, 10, '#5a3a22'], [bx + 22, 99, 2, 7, '#5a3a22'], [bx, 100, 24, 4, '#7a4f30'], [bx + 2, 97, 6, 3, '#efe4c8'], [bx + 7, 98, 15, 3, col], [bx + 7, 98, 15, 1, '#ffffff22', 1]], 0, 0, 1);
  }
  // Floor between the two stories
  R(c, x0 + 4, 106, w - 8, 6, '#7a4f30'); R(c, x0 + 4, 106, w - 8, 1, '#9a6a40'); R(c, x0 + 4, 111, w - 8, 1, '#3b2a2a');
  // Ground floor: wood panelling
  R(c, x0 + 4, 112, w - 8, 54, '#5a4338'); R(c, x0 + 4, 146, w - 8, 20, '#6e4b33'); R(c, x0 + 4, 146, w - 8, 1, '#8a6040');
  for (let x = x0 + 10; x < x1 - 4; x += 12) R(c, x, 147, 1, 19, '#5d3e2a');
  // Back door
  R(c, 94, 132, 16, 34, '#efe4c8'); R(c, 96, 134, 12, 32, '#4a2c1c'); R(c, 101, 134, 1, 32, '#3a2214'); R(c, 105, 150, 2, 2, '#e8a33d');
  // Notice board
  R(c, 116, 120, 26, 18, '#5a3a22'); R(c, 117, 121, 24, 16, '#a87a4a');
  R(c, 119, 123, 7, 6, '#efe3c6'); R(c, 128, 122, 6, 8, '#e6d6ae'); R(c, 135, 124, 5, 5, '#efe3c6'); R(c, 120, 130, 9, 5, '#e6d6ae'); R(c, 131, 131, 7, 4, '#efe3c6');
  R(c, 122, 123, 1, 1, '#c2553f'); R(c, 130, 122, 1, 1, '#c2553f'); R(c, 137, 124, 1, 1, '#2d7a5c'); R(c, 124, 130, 1, 1, '#c2553f');
  // Wall map of the known world (mostly blank)
  R(c, 150, 117, 46, 25, '#5a3a22'); R(c, 151, 118, 44, 23, '#e6d6ae');
  const coast = [[152, 134, 6], [156, 131, 5], [160, 129, 4], [163, 127, 3], [165, 124, 2]];
  for (const [mx, my, mw] of coast) R(c, mx, my, mw, 1, '#8b6bb8');
  R(c, 158, 132, 1, 6, '#5f7a4c'); R(c, 159, 136, 8, 1, '#5f7a4c');
  R(c, 160, 134, 2, 2, '#c2553f');
  for (let i = 0; i < 6; i++) R(c, 172 + i * 3, 124 + (i % 2) * 2, 1, 1, '#b9ae98');
  R(c, 151, 118, 44, 1, '#f4ecd8');
  // Map table
  drawParts(c, [[150, 150, 46, 3, '#8a5a34'], [152, 153, 3, 13, '#6a4226'], [191, 153, 3, 13, '#6a4226'], [160, 147, 10, 3, '#e6d6ae'], [176, 146, 4, 4, '#b98aff'], [184, 145, 2, 5, '#efe3c6']], 0, 0, 1);
  // Crates
  drawParts(c, [[206, 154, 14, 12, '#9a6a40'], [208, 156, 10, 1, '#7a4f30', 1], [208, 161, 10, 1, '#7a4f30', 1], [216, 144, 12, 10, '#a8784a'], [218, 148, 8, 1, '#7a4f30', 1]], 0, 0, 1);
  // Ground floor bottom and foundation
  R(c, x0 + 4, 166, w - 8, 4, '#7a4f30'); R(c, x0 + 4, 166, w - 8, 1, '#9a6a40');
  HALL_BG = cv;
}
// Lamp glow, bubbles, the waving flag, sparkles on the bay
function drawHallLive(c, t) {
  drawStars(c, t, 60, 26);
  // flag
  for (let i = 0; i < 14; i++) { const wv = Math.round(Math.sin(t * 0.004 + i * 0.6) * 1.2); R(c, 227 + i, 13 + wv, 1, 4, '#1F5A45'); R(c, 227 + i, 17 + wv, 1, 4, '#efe4c8'); }
  // sea sparkle
  for (let k = 0; k < 6; k++) { if (Math.sin(t * 0.003 + k * 1.7) > 0.6) R(c, 20 + Math.floor(hash(k + 5) * 50), 153 + Math.floor(hash(k + 9) * 14), 2, 1, '#fff3cf'); }
  // hanging lamps (one per floor)
  for (const [lx, top, y] of [[170, 58, 63], [172, 112, 119]]) {
    R(c, lx, top, 1, y - top, '#3b2a2a');
    const fl = 0.85 + Math.sin(t * 0.01 + lx) * 0.08 + Math.sin(t * 0.023) * 0.05;
    c.globalAlpha = 0.10 * fl; c.fillStyle = '#f7c35e';
    for (let r = 18; r > 4; r -= 5) { c.fillRect(lx - r, y - r / 2, r * 2 + 1, r + 4); }
    c.globalAlpha = 1;
    drawParts(c, [[lx - 3, y, 7, 5, '#e8a33d'], [lx - 2, y + 1, 5, 3, '#fff3cf', 1], [lx - 2, y - 1, 5, 1, '#5a3a22']], 0, 0, 1);
  }
  // bubbles from the teal flask
  for (let k = 0; k < 3; k++) { const ph = ((t / 900) + k / 3) % 1; R(c, 108 + Math.round(Math.sin(ph * 9 + k) * 1), 83 - ph * 10, 1, 1, '#c8fff4'); }
}
// Someone resting in bed: head on the pillow, a lump under the blanket, and z's floating up
function drawSleeper(c, id, t) {
  const bx = HALL.beds[id], col = id === 'ilo' ? '#2d7a5c' : '#6a4f8e';
  const hair = id === 'ilo' ? '#2a1a22' : '#8a3a22', skin = id === 'ilo' ? '#c98a5a' : '#e0a882';
  drawParts(c, [[bx + 2, 92, 6, 5, skin], [bx + 2, 92, 6, 2, hair], [bx + 7, 95, 15, 4, col]], 0, 0, 1);
  if (id === 'brask') R(c, bx + 6, 95, 2, 2, '#b5512f');
  const ph = (t / 1600) % 1;
  c.globalAlpha = 1 - ph; R(c, bx + 6 + ph * 6, 88 - ph * 12, 3, 1, '#f4ecd8'); R(c, bx + 7 + ph * 6, 89 - ph * 12, 1, 1, '#f4ecd8'); R(c, bx + 6 + ph * 6, 90 - ph * 12, 3, 1, '#f4ecd8'); c.globalAlpha = 1;
}

// =====================================================================
// DESERT (Edge of the Veiled Desert): side-scrolling, the team walks toward the sun
// =====================================================================
const DES = { horizon: 118, ground: 144, feet: 163, speed: 0.018 };   // speed = pixels of ground per ms of walking
let DESERT_BG = null;
function paintDesertBG() {
  const [cv, c] = makeCanvas(W, H);
  paintSky(c, DES.horizon);
  paintSun(c, 262, DES.horizon, 17);
  DESERT_BG = cv;
}
function farH(wx) {
  const seg = Math.floor(wx / 56), l = wx - seg * 56, h1 = hash(seg * 3 + 1);
  if (h1 < 0.4) return 2 + Math.floor(hash(seg * 3 + 2) * 3);
  const w = 14 + Math.floor(hash(seg * 3 + 2) * 22), s = Math.floor((56 - w) / 2), top = 9 + Math.floor(hash(seg * 3 + 3) * 15);
  if (l < s - 4 || l > s + w + 4) return 2;
  const d = Math.min(l - (s - 4), (s + w + 4) - l);
  return d >= 4 ? top : Math.max(2, Math.floor(top * d / 5));
}
function duneH(wx) { return 9 + 5 * Math.sin(wx / 31) + 3 * Math.sin(wx / 11 + 1.3); }
function drawRock(c, x, y) { drawParts(c, [[x, y - 4, 8, 4, '#8a6a78'], [x + 1, y - 5, 5, 1, '#a5859a'], [x + 5, y - 3, 3, 3, '#6f5262', 1]], 0, 0, 1); R(c, x - 1, y, 10, 1, '#b9824a'); }
function drawCupLeaf(c, x, y, big) {
  const P = [[x + 3, y - 7, 1, 7, '#5f7a4c'], [x, y - 8, 3, 2, '#8fa876'], [x + 4, y - 10, 3, 2, '#8fa876'], [x + 4, y - 5, 3, 2, '#8fa876']];
  if (big) P.push([x - 4, y - 5, 3, 2, '#8fa876'], [x - 2, y - 4, 1, 4, '#5f7a4c']);
  P.push([x + 1, y - 8, 1, 1, '#bfe6ff', 1], [x + 5, y - 10, 1, 1, '#bfe6ff', 1]);
  drawParts(c, P, 0, 0, 1);
}
function drawWagon(c, x, y) {
  drawParts(c, [[x, y - 14, 26, 7, '#7a5030'], [x + 1, y - 23, 24, 9, '#efe3c6'], [x + 4, y - 25, 18, 2, '#efe3c6'], [x - 6, y - 10, 6, 1, '#5a3a22'],
    [x + 2, y - 7, 6, 6, '#3a2418'], [x + 18, y - 7, 6, 6, '#3a2418'], [x + 4, y - 5, 2, 2, '#8a5a34', 1], [x + 20, y - 5, 2, 2, '#8a5a34', 1],
    [x + 8, y - 22, 1, 8, '#cbbd9c', 1], [x + 17, y - 22, 1, 8, '#cbbd9c', 1], [x + 1, y - 13, 24, 1, '#5a3a22', 1]], 0, 0, 1);
}
function drawWaystone(c, x, y) {
  R(c, x - 6, y - 2, 22, 3, '#c98f52');
  drawParts(c, [[x, y - 16, 10, 15, '#9a8a90'], [x + 1, y - 18, 8, 2, '#9a8a90'], [x + 7, y - 16, 3, 15, '#7c6c76', 1],
    [x + 2, y - 14, 4, 1, '#5a4a58', 1], [x + 2, y - 11, 5, 1, '#5a4a58', 1], [x + 2, y - 8, 3, 1, '#5a4a58', 1], [x + 1, y - 17, 3, 1, '#b8a8b0', 1]], 0, 0, 1);
  R(c, x - 3, y - 3, 16, 3, '#dba65e'); R(c, x - 3, y - 3, 16, 1, '#e9bb70');
}
// world x of the scroll (ground pixels walked). Props are placed in world coordinates.
function drawDesert(c, t, scroll, fx) {
  c.drawImage(DESERT_BG, 0, 0);
  drawStars(c, t, 50, 30);
  const hz = DES.horizon, gy = DES.ground;
  // far mesas (slow parallax)
  const off1 = scroll * 0.08;
  for (let sx = 0; sx < W; sx++) { const h = farH(Math.floor(sx + off1)); R(c, sx, hz - h, 1, h + 1, '#4b2f5d'); R(c, sx, hz - h, 1, 1, '#6c4470'); }
  // distant flat sand, then rolling dunes
  R(c, 0, hz, W, gy - hz, '#a86d4a'); R(c, 0, hz, W, 1, '#c98a5a');
  c.globalAlpha = 0.18; R(c, 0, hz - 16, W, 20, '#f4ecd8'); c.globalAlpha = 1;   // the veil: a faint haze on the horizon
  const off2 = scroll * 0.35;
  for (let sx = 0; sx < W; sx++) {
    const wx = sx + off2, h = duneH(wx), top = Math.round(gy - 4 - h);
    const lit = duneH(wx + 1) < h;
    R(c, sx, top, 1, gy - top, lit ? '#d6954f' : '#b0703f');
    R(c, sx, top, 1, 1, lit ? '#efb766' : '#c98a52');
  }
  // near ground
  R(c, 0, gy, W, H - gy, '#dba65e'); R(c, 0, gy, W, 2, '#e9bb70');
  const off3 = scroll;
  for (let row = 0; row < 6; row++) {
    const y = gy + 5 + row * 6;
    for (let gx = Math.floor(off3 / 4) - 1; gx < (off3 + W) / 4 + 1; gx++) {
      const hsh = hash(gx * 7 + row * 1013);
      if (hsh < 0.1) R(c, gx * 4 - off3, y + Math.floor(hash(gx + row) * 4), hsh < 0.04 ? 2 : 1, 1, '#c08848');
      else if (hsh > 0.96) R(c, gx * 4 - off3, y, 1, 1, '#f2cf86');
    }
  }
  // scattered rocks and cup-leaf (behind the team)
  for (let seg = Math.floor(off3 / 30) - 1; seg < (off3 + W) / 30 + 1; seg++) {
    const hs = hash(seg + 5000), x = seg * 30 - off3 + Math.floor(hash(seg + 6000) * 18), y = gy + 6 + Math.floor(hash(seg + 7000) * 12);
    if (hs < 0.16) drawRock(c, x, y); else if (hs < 0.28) drawCupLeaf(c, x, y, false);
  }
  // props from events (in world coordinates)
  if (fx) for (const p of fx.props) {
    const x = Math.round(p.x - off3);
    if (x < -80 || x > W + 80) continue;
    if (p.kind === 'waystone') drawWaystone(c, x, gy + 14);
    else if (p.kind === 'caravan') { drawWagon(c, x, gy + 10); drawWagon(c, x + 34, gy + 8); drawParts(c, LOOKS.caravaner(0, (t % 3000) < 150), x + 70, gy + 12, -1); R(c, x + 62, gy + 9, 4, 3, '#3a2418'); for (let k = 0; k < 3; k++) { const ph = ((t / 1400) + k / 3) % 1; c.globalAlpha = 0.6 * (1 - ph); R(c, x + 63 + Math.sin(ph * 6) * 2, gy + 6 - ph * 14, 2, 2, '#f4ecd8'); } c.globalAlpha = 1; }
    else if (p.kind === 'hollow') { R(c, x - 10, gy + 10, 60, 2, '#c99252'); drawCupLeaf(c, x, gy + 12, true); drawCupLeaf(c, x + 14, gy + 10, false); drawCupLeaf(c, x + 26, gy + 13, true); drawCupLeaf(c, x + 38, gy + 11, false); }
    else if (p.kind === 'glitter') { for (let i = 0; i < 140; i += 2) { const gx = x - 40 + i, gyy = gy + 22 - Math.floor(i / 14); const tw = Math.sin(t * 0.008 + i * 1.3); R(c, gx, gyy, 2, 1, tw > 0.6 ? '#ffffff' : (i % 6 ? '#c9b6ff' : '#8b6bb8')); } }
  }
}
// weather overlays drawn over everything (veil dust or rain), strength 0..1
function drawWeather(c, t, kind, k) {
  if (k <= 0) return;
  if (kind === 'veil') {
    c.globalAlpha = 0.55 * k; R(c, 0, 0, W, H, '#d8b88a');
    for (let i = 0; i < 6; i++) { const y = 40 + i * 22, x = ((t * 0.02 * (1 + i * 0.2)) % (W + 120)) - 120; c.globalAlpha = 0.25 * k; R(c, W - x - 120, y, 160, 8, '#efd9b0'); }
    c.globalAlpha = 1;
  } else if (kind === 'rain') {
    c.globalAlpha = 0.25 * k; R(c, 0, 0, W, H, '#2a2050'); c.globalAlpha = 0.7 * k;
    for (let i = 0; i < 70; i++) { const x = Math.floor((hash(i) * W * 1.3 - t * 0.06 + W * 4) % W), y = Math.floor((hash(i + 50) * H + t * 0.22) % H); R(c, x, y, 1, 3, '#bcd0ff'); R(c, x - 1, y + 3, 1, 2, '#bcd0ff'); }
    c.globalAlpha = 1;
  }
}
// dust blowing past, always
function drawDust(c, t) {
  c.globalAlpha = 0.5;
  for (let k = 0; k < 24; k++) { const x = Math.floor((hash(k) * W * 2 - t * 0.03 * (1 + hash(k + 1))) % W + W) % W, y = 100 + Math.floor(hash(k + 2) * 75); R(c, x, y, 1, 1, '#f4ecd8'); }
  c.globalAlpha = 1;
}
