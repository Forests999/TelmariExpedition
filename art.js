// ---------- art: pixel-art drawing (scenes, characters, icons) ----------
// Everything is drawn on a small 320x180 canvas and scaled up with crisp pixels.
const W = 320, H = 180;
const INK = '#140d20';

function hash(n) { n = Math.imul(n | 0, 374761393) + 668265263; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
function makeCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; return [cv, c]; }

// ---- Sky: the sun is low (about 12 degrees up at the edge of the Veiled Desert), so the sky is mostly blue,
// with a wide band of warm gold near the horizon. A checker dither blends the bands. ----
const SKY = ['#3f67ad', '#4b74b8', '#5a82c0', '#6c92c8', '#80a3d0', '#97b5d6', '#aec5d8', '#c6d0d2', '#dcd7c0', '#ecd6a0', '#f3cc85', '#f4be6a', '#f1ad57'];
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
// The low sun: a full disc a little above the horizon, with soft rings of warm light
function paintSun(c, cx, cy, r) {
  const disc = (rr, col, a) => { c.globalAlpha = a; c.fillStyle = col; for (let dy = -rr; dy <= rr; dy++) { const hw = Math.floor(Math.sqrt(rr * rr - dy * dy)); c.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1); } c.globalAlpha = 1; };
  disc(r + 22, '#fff0b8', 0.10); disc(r + 13, '#fff0b8', 0.16); disc(r + 6, '#fff3cf', 0.30); disc(r, '#fff6d8', 1); disc(r - 3, '#ffffff', 1);
}

// ---- Drawing a figure from rectangles: [x, y, w, h, color, flag] relative to the feet (bottom-center) ----
// flag: none = part of the outlined silhouette, 1 = detail (no outline), 2 = gets its own outline on top of earlier parts.
// k = size (1 = full size; 0.7 draws a smaller figure). Edges are scaled, not sizes, so neighbouring parts never leave gaps.
function drawParts(c, parts, x, y, face, k) {
  x = Math.round(x); y = Math.round(y); k = k || 1;
  const geo = p => {
    if (k === 1) return [p[0], p[1], p[2], p[3]];
    const x0 = Math.round(p[0] * k), x1 = Math.round((p[0] + p[2]) * k), y0 = Math.round(p[1] * k), y1 = Math.round((p[1] + p[3]) * k);
    return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
  };
  const G = parts.map(geo);
  const fx = g => face > 0 ? g[0] : -(g[0] + g[2]);
  c.fillStyle = INK;
  parts.forEach((p, i) => { const g = G[i]; if (!p[5]) c.fillRect(x + fx(g) - 1, y + g[1] - 1, g[2] + 2, g[3] + 2); });
  parts.forEach((p, i) => {
    const g = G[i];
    if (p[5] === 2) { c.fillStyle = INK; c.fillRect(x + fx(g) - 1, y + g[1] - 1, g[2] + 2, g[3] + 2); }
    c.fillStyle = p[4]; c.fillRect(x + fx(g), y + g[1], g[2], g[3]);
  });
}

// ---- Character looks. f = walk frame (0-3, 0 = standing), bl = blinking, t = time (ms) ----
// Seneo clothing: a collarless, loose, single-piece pull tunic to about the knees, tailored with personal touches,
// with flowers or greenery tucked into hair, pockets or pinned on.
const LOOKS = {
  // Johr Waanu: Dilucid human (very pale skin, blue eyes), herbalist
  johr(f, bl) {
    const s = [0, 1, 0, -1][f & 3], b = f & 1, P = [];
    const skin = '#f3dccb', skinD = '#dfc2ae', hair = '#7a5230', tun = '#5f9e8a', tunD = '#4a8472';
    P.push([-8, -11 + b, 3, 6, '#8a5a34'], [-8, -14 + b, 1, 3, '#5f9a58', 1], [-7, -14 + b, 1, 2, '#7bb86a', 1], [-9, -13 + b, 1, 1, '#e87a9a', 1]);   // satchel with herbs sticking out
    P.push([-4 + s, -12 + b, 2, 5, tunD], [-4 + s, -7 + b, 2, 1, skinD, 1]);                // back arm
    P.push([-3 - s, -5, 2, 3, skinD], [-3 - s, -2, 3, 2, '#5a3a26']);                       // back leg
    P.push([0 + s, -5, 2, 3, skin], [0 + s, -2, 3, 2, '#7a5030']);                          // front leg
    P.push([-5, -14 + b, 9, 9, tun], [-5, -14 + b, 2, 9, tunD, 1]);                          // pull tunic
    P.push([-5, -6 + b, 9, 1, '#e8a33d', 1], [-3, -6 + b, 1, 1, '#fff3cf', 1], [0, -6 + b, 1, 1, '#fff3cf', 1], [3, -6 + b, 1, 1, '#fff3cf', 1]); // patterned hem
    P.push([-1, -11 + b, 1, 1, '#8cc0ac', 1], [1, -9 + b, 1, 1, '#8cc0ac', 1]);             // pattern
    P.push([-1, -14 + b, 3, 1, skin, 1], [1, -13 + b, 1, 1, '#7fe0d0', 1]);                 // loose neckline with a gem
    P.push([2, -9 + b, 2, 2, '#4f8a4a', 1], [3, -11 + b, 1, 2, '#5f9a58', 1], [3, -12 + b, 1, 1, '#e87a9a', 1]); // sprig in the pocket
    P.push([-4, -21 + b, 8, 7, skin]);                                                      // head
    P.push([-5, -22 + b, 9, 3, hair], [-5, -20 + b, 3, 4, hair], [1, -20 + b, 3, 1, hair, 1]); // hair
    P.push([-1, -24 + b, 3, 3, '#e87a9a', 2], [0, -23 + b, 1, 1, '#fff3cf', 1]);            // flower in the hair
    P.push(bl ? [2, -17 + b, 1, 1, '#2f58c0', 1] : [2, -18 + b, 1, 2, '#2f58c0', 1]);        // blue eye
    P.push([4, -17 + b, 1, 2, skin], [4, -16 + b, 1, 1, '#e68a7a', 1], [1, -16 + b, 2, 1, '#eba292', 1]);  // nose (a little sunburnt), cheek
    P.push([-1 - s, -12 + b, 2, 5, tun, 2], [-1 - s, -7 + b, 2, 1, skin, 1]);               // front arm
    return P;
  },
  // Ashala Neemo: Solian human (darker skin, almond eyes), cartographer
  ashala(f, bl) {
    const s = [0, 1, 0, -1][f & 3], b = f & 1, P = [];
    const skin = '#a8714a', skinD = '#8a5a38', hair = '#1c1220', tun = '#6a62b8', tunD = '#524a9a';
    P.push([-9, -15 + b, 2, 10, '#d8c79a'], [-9, -15 + b, 2, 1, '#8a5a34', 1], [-9, -6 + b, 2, 1, '#8a5a34', 1]);   // map tube on her back
    P.push([-4 + s, -11 + b, 2, 5, tunD], [-4 + s, -6 + b, 2, 1, skinD, 1]);                // back arm
    P.push([-3 - s, -4, 2, 2, skinD], [-3 - s, -2, 3, 2, '#4a2c1c']);                       // back leg
    P.push([0 + s, -4, 2, 2, skin], [0 + s, -2, 3, 2, '#6a4026']);                          // front leg
    P.push([-5, -13 + b, 9, 9, tun], [-5, -13 + b, 2, 9, tunD, 1]);                          // pull tunic
    P.push([-5, -5 + b, 9, 1, '#f2d27a', 1], [-3, -5 + b, 1, 1, '#e87a9a', 1], [0, -5 + b, 1, 1, '#e87a9a', 1], [3, -5 + b, 1, 1, '#e87a9a', 1]); // patterned hem
    P.push([-1, -13 + b, 3, 1, skin, 1], [1, -12 + b, 1, 1, '#7fe0d0', 1]);                 // loose neckline with a gem
    P.push([1, -9 + b, 2, 2, '#f7f0d8', 1], [2, -8 + b, 1, 1, '#e8a33d', 1]);               // flower pinned to the tunic
    P.push([-4, -20 + b, 8, 7, skin]);                                                      // head
    P.push([-5, -21 + b, 9, 2, hair], [-5, -19 + b, 3, 6, hair]);                           // hair, long down the back
    P.push([-4, -24 + b, 4, 3, hair], [-2, -26 + b, 1, 3, '#e8a33d', 1]);                   // bun with a pencil in it
    P.push([2, -18 + b, 2, 1, '#f4ecd8', 1], bl ? [2, -17 + b, 2, 1, skinD, 1] : [2, -17 + b, 2, 1, INK, 1]);  // almond eye
    P.push([4, -16 + b, 1, 1, skin], [2, -14 + b, 2, 1, '#b24a4a', 1]);                     // nose, lips
    P.push([-1 - s, -11 + b, 2, 5, tun, 2], [-1 - s, -6 + b, 2, 1, skin, 1]);               // front arm
    return P;
  },
  // Yann: a Dwarf merchant from Rel'kalar. Short and stocky, bald on top with big bushy brows and a thick grey-streaked beard,
  // a red headband with a gold clasp, a dark vest with platinum trim and shards of obsidian grafted into both arms.
  yann(f, bl) {
    const s = [0, 1, 0, -1][f & 3], b = f & 1, P = [];
    const skin = '#c0906c', skinD = '#a4765a', beard = '#3e2e2a', obs = '#1a1626', obsHi = '#7a6aa8', vest = '#8a4a3a', vestD = '#6a3a2e', plat = '#d8dce4', pants = '#4a3a32', boots = '#3a2a22';
    P.push([-6, -12 + b, 3, 6, skinD], [-6, -10 + b, 2, 3, obs, 1], [-5, -10 + b, 1, 1, obsHi, 1]);                                        // back arm with obsidian
    P.push([-4 - s, -5, 3, 3, pants], [-4 - s, -2, 4, 2, boots]);                                                                           // back leg
    P.push([0 + s, -5, 3, 3, pants], [0 + s, -2, 4, 2, boots]);                                                                             // front leg
    P.push([-6, -13 + b, 12, 9, vest], [-6, -13 + b, 2, 9, vestD, 1], [-1, -13 + b, 2, 9, plat, 1]);                                        // vest with a platinum stripe
    P.push([-6, -6 + b, 12, 1, plat, 1], [-1, -6 + b, 2, 1, '#f2d27a', 1]);                                                                 // belt and buckle
    P.push([-4, -21 + b, 8, 9, skin]);                                                                                                      // head
    P.push([-5, -18 + b, 2, 4, '#7a7078', 1]);                                                                                              // grey hair at the side
    P.push([-4, -19 + b, 8, 2, '#c2553f', 1], [2, -19 + b, 2, 2, '#f2d27a', 1]);                                                           // headband and gold clasp
    P.push([1, -17 + b, 4, 2, beard, 1], [0, -16 + b, 1, 1, beard, 1]);                                                                     // bushy brow
    P.push(bl ? [2, -15 + b, 2, 1, skinD, 1] : [2, -15 + b, 2, 1, INK, 1]);                                                                 // eye
    P.push([4, -14 + b, 2, 2, skin], [4, -13 + b, 2, 1, skinD, 1]);                                                                         // nose
    P.push([-4, -12 + b, 9, 3, beard], [-3, -9 + b, 6, 1, beard], [0, -11 + b, 1, 2, '#9a9098', 1], [-3, -11 + b, 1, 1, '#9a9098', 1]);          // thick beard with a grey streak
    P.push([-2 - s, -8 + b, 3, 5, skin, 2], [-2 - s, -7 + b, 2, 2, obs, 1], [-1 - s, -5 + b, 2, 2, obs, 1], [-2 - s, -7 + b, 1, 1, obsHi, 1]);   // front arm with obsidian
    return P;
  },
  // The Seneo shopkeeper (PLACEHOLDER look): a cream pull tunic with an emerald hem, a leather apron, grey-streaked hair and a golden flower
  merchant(f, bl) {
    const b = f & 1, P = [];
    const skin = '#c58a5e', skinD = '#a6704a', hair = '#7a7a82', tun = '#efe0b8', tunD = '#d6c294';
    P.push([-3, -5, 2, 3, skinD], [-3, -2, 3, 2, '#4a2c1c'], [0, -5, 2, 3, skin], [0, -2, 3, 2, '#6a4026']);   // legs and shoes
    P.push([-5, -14 + b, 9, 9, tun], [-5, -14 + b, 2, 9, tunD, 1]);                          // pull tunic
    P.push([-5, -6 + b, 9, 1, '#1F5A45', 1], [-3, -6 + b, 1, 1, '#efe4c8', 1], [0, -6 + b, 1, 1, '#efe4c8', 1], [3, -6 + b, 1, 1, '#efe4c8', 1]);  // emerald hem
    P.push([-3, -11 + b, 6, 6, '#9a6a40', 1], [-3, -11 + b, 6, 1, '#7a4f30', 1]);            // apron
    P.push([-1, -14 + b, 3, 1, skin, 1], [1, -13 + b, 1, 1, '#7fe0d0', 1]);                 // neckline with a gem
    P.push([-4, -21 + b, 8, 7, skin]);                                                      // head
    P.push([-5, -22 + b, 9, 3, hair], [-5, -20 + b, 3, 5, hair], [-5, -16 + b, 2, 3, hair, 1]);  // hair, in a braid down the back
    P.push([-1, -24 + b, 3, 3, '#f2d27a', 2], [0, -23 + b, 1, 1, '#c2553f', 1]);            // flower in the hair
    P.push(bl ? [2, -17 + b, 2, 1, skinD, 1] : [2, -18 + b, 2, 2, INK, 1]);                  // eye
    P.push([4, -16 + b, 1, 1, skin], [2, -14 + b, 2, 1, '#a8463a', 1]);                      // nose, mouth
    P.push([-1, -11 + b, 2, 5, tun, 2], [-1, -6 + b, 2, 1, skin, 1]);                        // arm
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
const HITBOX = { johr: [-9, -25, 18, 26], ashala: [-10, -26, 19, 27], yann: [-8, -20, 17, 21] };
// o.k = size (the hall draws people smaller than the desert does)
function drawChar(c, id, x, y, o) { o = o || {}; drawParts(c, LOOKS[id](o.frame || 0, o.blink, o.t), x, y, o.face || 1, o.k); }

// A small portrait canvas for the UI cards
function portrait(id, scale) {
  const [cv, c] = makeCanvas(30, 30);
  R(c, 0, 0, 30, 30, '#3a2a56'); R(c, 0, 22, 30, 8, '#4a3666');
  drawChar(c, id, 15, 28, { frame: 0 });
  cv.className = 'portrait'; cv.style.width = (30 * (scale || 2)) + 'px'; cv.style.height = (30 * (scale || 2)) + 'px';
  return cv;
}

// ---- Tiny UI icons (drawn once, used as images) ----
const ICON_PARTS = {
  satchel: [[1, 3, 6, 5, '#8a5a34'], [1, 3, 6, 2, '#a8744a'], [3, 5, 2, 2, '#e8c36a'], [2, 1, 1, 2, '#5a3a22'], [5, 1, 1, 2, '#5a3a22'], [2, 1, 4, 1, '#5a3a22']],
  // a reef: a round piece of coral with pale polyp spots
  reefs: [[2, 0, 3, 7, '#e8806a'], [1, 1, 5, 5, '#e8806a'], [0, 2, 7, 3, '#e8806a'],
    [2, 1, 2, 1, '#f7b3a0', 1], [1, 2, 1, 2, '#f7b3a0', 1],
    [3, 3, 1, 1, '#a8463a', 1], [2, 2, 1, 1, '#c45a48', 1], [4, 4, 1, 1, '#c45a48', 1], [5, 3, 1, 1, '#a8463a', 1], [3, 5, 1, 1, '#a8463a', 1]],
  rest: [[0, 4, 7, 3, '#6a4f8e'], [0, 2, 2, 2, '#efe3c6'], [3, 0, 3, 1, '#b9ae98', 1], [5, 1, 1, 1, '#b9ae98', 1], [3, 2, 3, 1, '#b9ae98', 1]],
  // items (keyed by the item's name): a torn scrap of map, and a violet crystal
  'Crude Map': [[0, 0, 7, 6, '#e6d6ae'], [3, 0, 1, 6, '#c9b78a', 1], [1, 2, 2, 1, '#6aa8d2', 1], [4, 3, 2, 1, '#8aa462', 1], [5, 1, 1, 1, '#c2553f', 1], [1, 4, 1, 1, '#8aa462', 1]],
  'Lore Fragment': [[1, 0, 6, 7, '#b8b0a0'], [0, 1, 1, 5, '#b8b0a0'], [7, 2, 1, 4, '#9a9284'], [2, 2, 4, 1, '#5a4a3a', 1], [2, 4, 3, 1, '#5a4a3a', 1], [3, 6, 3, 1, '#7a6a58', 1]],
  'Rare Mineral': [[2, 1, 3, 6, '#b98aff'], [1, 3, 5, 3, '#b98aff'], [3, 0, 1, 2, '#efe0ff', 1], [2, 2, 1, 4, '#efe0ff', 1], [4, 4, 1, 2, '#8b6bb8', 1]],
  'Rabbit\'s Foot': [[1, 3, 6, 4, '#cdbd9a'], [0, 2, 2, 2, '#cdbd9a'], [2, 1, 2, 2, '#cdbd9a'], [5, 1, 2, 2, '#cdbd9a'], [3, 4, 3, 2, '#e8a0a0', 1], [0, 2, 1, 1, '#e8a0a0', 1], [2, 1, 1, 1, '#e8a0a0', 1], [5, 1, 1, 1, '#e8a0a0', 1], [3, 6, 1, 1, '#a8956e', 1]],
  'Mutated Desert Rose': [[1, 0, 5, 4, '#d9608a'], [2, 1, 3, 2, '#f09ab8', 1], [3, 2, 1, 1, '#b0386a', 1], [2, 4, 3, 3, '#b98aff'], [3, 4, 1, 3, '#efe0ff', 1], [0, 5, 2, 1, '#6aa84a'], [5, 5, 2, 1, '#6aa84a']],
  // a spear: a small leaf-shaped head on a long shaft
  'Spear': [[3, 0, 1, 1, '#cfd6dc'], [2, 1, 3, 2, '#cfd6dc'], [3, 1, 1, 1, '#ffffff', 1], [3, 3, 1, 4, '#8a5a34'], [2, 3, 3, 1, '#c2553f', 1], [3, 6, 1, 1, '#6a4226', 1]],
  // a fishing net: the rod runs across the top and the net hangs from it, sagging in the middle
  'Fishing Net': [[0, 0, 7, 1, '#7a5a3a'], [1, 1, 5, 3, '#c9b88a'], [2, 4, 3, 2, '#c9b88a'], [4, 5, 1, 1, '#c9b88a'], [3, 6, 1, 1, '#c2553f'],
    [2, 2, 1, 1, '#5a4a32', 1], [4, 2, 1, 1, '#5a4a32', 1], [3, 3, 1, 1, '#5a4a32', 1], [2, 4, 1, 1, '#5a4a32', 1], [4, 4, 1, 1, '#5a4a32', 1], [3, 5, 1, 1, '#5a4a32', 1], [1, 1, 1, 1, '#a8956e', 1], [5, 1, 1, 1, '#a8956e', 1]],
  'Arthropod Carapace': [[2, 0, 3, 1, '#cdbf96'], [1, 1, 5, 1, '#cdbf96'], [0, 2, 7, 4, '#cdbf96'], [1, 6, 5, 1, '#b3a47e'], [1, 3, 5, 1, '#a8996c', 1], [1, 5, 5, 1, '#a8996c', 1], [2, 1, 2, 1, '#f2ecd2', 1], [1, 2, 1, 1, '#f2ecd2', 1]],
  'Herbal Remedy': [[2, 0, 3, 1, '#8a5a34'], [2, 1, 3, 1, '#d6e4e0'], [1, 2, 5, 5, '#d6e4e0'], [2, 3, 3, 3, '#5fbf6a', 1], [2, 3, 1, 2, '#a8e8a8', 1], [3, 4, 1, 1, '#2f7a44', 1], [4, 5, 1, 1, '#2f7a44', 1]],
  'Acidic Concoction': [[2, 0, 3, 1, '#8a5a34'], [2, 1, 3, 2, '#c8d8e0'], [1, 3, 5, 1, '#c8d8e0'], [0, 4, 7, 2, '#c8d8e0'], [1, 6, 5, 1, '#c8d8e0'], [1, 4, 5, 2, '#b8f040', 1], [2, 6, 3, 1, '#b8f040', 1], [2, 4, 1, 1, '#f4ffc0', 1], [4, 5, 1, 1, '#ffffff', 1], [3, 2, 1, 1, '#b8f040', 1]],
  'Trophy': [[1, 0, 5, 1, '#e8b84a'], [1, 1, 5, 3, '#d9a830'], [2, 4, 3, 1, '#d9a830'], [3, 5, 1, 1, '#b88a22'], [2, 6, 3, 1, '#9a7420'], [0, 1, 1, 2, '#e8b84a'], [6, 1, 1, 2, '#e8b84a'], [2, 1, 1, 2, '#fff3b0', 1], [4, 3, 1, 1, '#b88a22', 1]],
  'Fish': [[1, 2, 5, 4, '#aab4ba'], [0, 3, 2, 2, '#aab4ba'], [6, 1, 2, 2, '#8d98a0'], [6, 4, 2, 2, '#8d98a0'], [6, 3, 1, 1, '#8d98a0'], [1, 4, 5, 2, '#d6dcd6', 1], [1, 3, 1, 1, '#1c1c1c', 1], [3, 2, 1, 1, '#ffffff', 1], [5, 3, 1, 1, '#ffffff', 1], [2, 5, 1, 1, '#ffffff', 1], [4, 4, 1, 1, '#ffffff', 1], [3, 3, 2, 1, '#7a858c', 1]],
  'Cactus Fruit': [[1, 1, 5, 6, '#d6417a'], [2, 0, 3, 1, '#6aa84a'], [1, 2, 1, 1, '#f08ab0', 1], [4, 4, 1, 1, '#8a2050', 1], [3, 3, 1, 1, '#8a2050', 1], [2, 5, 1, 1, '#8a2050', 1]]
};
const ICONS = {};
function buildIcons() {
  for (const k in ICON_PARTS) { const [cv, c] = makeCanvas(9, 9); drawParts(c, ICON_PARTS[k], 1, 1, 1); ICONS[k] = cv.toDataURL(); }
}
function icon(k) { return `<img class="ico" src="${ICONS[k]}" alt="">`; }

// =====================================================================
// THE WAYFARERS' HALL (Tiny Tower-style cutaway)
// =====================================================================
// feet = the floor level, min/max = how far people walk. beds: x of each bed on the upper floor.
// k = how big people are drawn in the hall (smaller than in the desert, so the rooms feel roomy).
// screen = the small window in the upper room. slots = where the 5 stored items sit on the shelf.
const HALL = { horizon: 150, x0: 84, x1: 236, k: 0.85, floors: [{ feet: 166, min: 112, max: 190 }, { feet: 106, min: 98, max: 170 }], bed: 178,
  screen: { x: 149, y: 82, w: 22, h: 14 }, slots: [[199, 135], [209, 135], [219, 135], [199, 149], [209, 149], [219, 149]] };
// The Umaer map on the wall of the ground floor, simplified to pixels (56x24).
// 0 = deep water, 1 = shallow water, 3 = lowland, 4 = hills, 5 = mountains
const MAP_ROWS = [
  '00000011111111551141145555435544114100000000000000000000',
  '00000000113111141145555544114331413110000000000000000000',
  '00000000011111111113311344115411111110000000000000000000',
  '00000000000000000014111111011111111100000000000000000000',
  '00000000000000100014100000000111111100000000000000000000',
  '00000000000001410000000000000011111110000000000000000001',
  '00000000000011441000011111110114411111110000000000000034',
  '00000000000014554111114111111144444111100000000000000141',
  '00000000000114553431114443111114444441100000000000001110',
  '00000000000111411533413445434111444444111000000000011100',
  '00000000000000111555553335534411144444110000000000011400',
  '00000000000000011455554343435443334411100000111111114410',
  '00000000000000011145555334444333333441000001143133113310',
  '00000000000000001131455543333344444441001111131144111110',
  '00000000000000001111145555554333434411001114411111144310',
  '00000000000000000011135555444444433341014114411001113441',
  '00000000000000000001111135534335445341145144411000114410',
  '00000000000000000000011113333443355441111155410000134410',
  '00000000000000000000001111311443145333411131100001114100',
  '00000000000000000000001111111141145553431111100001144100',
  '00000000000000000000001100001111111455531111111001144100',
  '00000000000000000000000000011111111145554434111101441100',
  '00000000000000000000000000011001001111113333411111110000',
  '00000000000000000000000000000000000111111111111111100000'
];
// The Ithos Sea map (the owner's second map), 20x30 pixels. Same codes as above. The faded, unsurveyed land on the left is drawn as 4.
const ITHOS_ROWS = [
  '44444444414133433311',
  '44444444444311333311',
  '44444141113333113111',
  '41431411413133111110',
  '43411411111111111110',
  '43411411111111110001',
  '41111410111000000011',
  '44414110000000000011',
  '44141110000000000011',
  '44441100000000001113',
  '41111100000000011111',
  '44111110000000011111',
  '44411110000000111111',
  '44411111110001113111',
  '44441111111111311100',
  '44444411111111331000',
  '44444111111111111000',
  '44444411111111111000',
  '44444414131113311000',
  '44411414331131411000',
  '44444414313111110000',
  '44444411113313110000',
  '44441441333333111000',
  '44441441333311111110',
  '44414444333333111110',
  '44444443333333311110',
  '11144443333333333110',
  '14444443333333333111',
  '44414133333333333311',
  '14414444343333333331'
];
const ITHOS_SENEO = [11, 21];   // where Seneo is on that map
function paintWallMap(c, x, y, rows, mark) {
  rows = rows || MAP_ROWS;
  const sea = { 0: '#6aa8d2', 1: '#9ccfe6' }, land = { 3: '#8aa462', 4: '#b3ae70', 5: '#d7c892' }, coast = '#5d7a4a';
  const gw = rows[0].length, gh = rows.length, isLand = (i, j) => i >= 0 && j >= 0 && i < gw && j < gh && rows[j][i] >= '3';
  R(c, x, y, gw + 4, gh + 4, '#5a3a22'); R(c, x + 1, y + 1, gw + 2, gh + 2, '#e6d6ae');
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const k = rows[j][i];
    let col = sea[k] || land[k];
    if (isLand(i, j) && (!isLand(i - 1, j) || !isLand(i + 1, j) || !isLand(i, j - 1) || !isLand(i, j + 1))) col = coast;
    R(c, x + 2 + i, y + 2 + j, 1, 1, col);
  }
  R(c, x + 1, y + 1, gw + 2, 1, '#f4ecd8');
  if (mark) { R(c, x + 2 + mark[0] - 1, y + 2 + mark[1], 3, 1, '#c2553f'); R(c, x + 2 + mark[0], y + 2 + mark[1] - 1, 1, 3, '#c2553f'); R(c, x + 2 + mark[0], y + 2 + mark[1], 1, 1, '#fff3cf'); return; }
  // compass mark in the corner
  R(c, x + gw - 5, y + 4, 1, 5, '#5a3a22'); R(c, x + gw - 7, y + 6, 5, 1, '#5a3a22'); R(c, x + gw - 5, y + 3, 1, 1, '#c2553f');
}
let HALL_BG = null;
function paintHallBG() {
  const [cv, c] = makeCanvas(W, H);
  const hz = HALL.horizon;
  paintSky(c, hz);
  paintSun(c, 42, hz - 22, 13);
  // distant haze land behind the bay and city
  R(c, 0, hz, W, 20, '#d9c29a');
  // Uwaji Bay on the left, with a gold road of light under the sun
  R(c, 0, hz, 96, 20, '#3f78ae'); R(c, 0, hz, 96, 1, '#8cc0de');
  for (let y = hz + 2; y < hz + 20; y += 3) { const w = 10 + (y - hz); R(c, 42 - w / 2, y, w, 1, '#d9b070'); R(c, 42 - w / 4, y, w / 2, 1, '#fff0b8'); }
  // The city on the right: low sunlit buildings, and the Lumino Palace dome
  for (let i = 0; i < 9; i++) { const bx = 236 + i * 10, bh = 8 + Math.floor(hash(i + 40) * 14); R(c, bx, hz + 20 - bh - 8, 10, bh + 8, i % 2 ? '#d9bd98' : '#cfae88'); R(c, bx + 7, hz + 20 - bh - 8, 3, bh + 8, '#b8987a'); if (hash(i + 70) > 0.4) R(c, bx + 3, hz + 14 - bh, 2, 2, '#8a6a52'); }
  const dx = 292; R(c, dx - 12, hz - 14, 24, 34, '#ece0c4'); R(c, dx + 6, hz - 14, 6, 34, '#cdbd9c');
  for (let dy = -10; dy <= 0; dy++) { const hw = Math.floor(Math.sqrt(100 - dy * dy)); R(c, dx - hw, hz - 14 + dy, hw * 2 + 1, 1, '#f3e9cf'); R(c, dx + Math.floor(hw * 0.5), hz - 14 + dy, Math.ceil(hw * 0.5) + 1, 1, '#d8c9a6'); }
  R(c, dx - 1, hz - 30, 2, 6, '#ece0c4'); R(c, dx, hz - 32, 1, 2, '#f1b83e');
  R(c, dx - 12, hz - 14, 24, 2, '#1F5A45');
  for (let i = 0; i < 4; i++) R(c, dx - 9 + i * 6, hz - 8, 2, 4, '#1F5A45');
  // Street
  R(c, 0, 170, W, 10, '#c9b791'); R(c, 0, 170, W, 1, '#e0d0a8');
  for (let x = 0; x < W; x += 12) R(c, x + ((x / 12) % 2) * 6, 174, 1, 6, '#ab9a78');
  R(c, 0, 176, W, 1, '#ab9a78');

  const x0 = HALL.x0, x1 = HALL.x1, w = x1 - x0;
  // Roof parapet with the emerald band of Syana
  R(c, x0 - 2, 46, w + 4, 9, '#efe4c8'); R(c, x0 - 2, 50, w + 4, 2, '#1F5A45'); R(c, x0 - 2, 46, w + 4, 1, '#fff6df');
  R(c, 226, 12, 1, 35, '#8a7a6a');   // flagpole (flag is animated)

  // Outer walls
  R(c, x0, 55, 4, 115, '#efe4c8'); R(c, x1 - 4, 55, 4, 115, '#d8ccae'); R(c, x0, 55, 1, 115, '#fff6df');
  // Upper floor: plum wallpaper
  R(c, x0 + 4, 55, w - 8, 51, '#5d3f52');
  for (let x = x0 + 8; x < x1 - 4; x += 8) R(c, x, 58, 1, 48, '#664760');
  R(c, x0 + 4, 55, w - 8, 3, '#3b2a2a');
  // A window with the afternoon sky, low enough that people standing upstairs can look out of it
  const sc = HALL.screen;
  R(c, sc.x - 3, sc.y - 3, sc.w + 6, sc.h + 6, '#efe4c8'); R(c, sc.x - 4, sc.y + sc.h + 3, sc.w + 8, 2, '#cbbd9c');
  const sk = Math.round(sc.h * 0.4); R(c, sc.x, sc.y, sc.w, sk, '#86a8d6'); R(c, sc.x, sc.y + sk, sc.w, 3, '#d4cdb8'); R(c, sc.x, sc.y + sk + 3, sc.w, sc.h - sk - 3, '#f0c878');
  for (let i = 0; i < 4; i++) { const bx = sc.x + 1 + i * 5, bh = 2 + Math.floor(hash(i + 90) * 3); R(c, bx, sc.y + sc.h - bh, 4, bh, i % 2 ? '#d9bd98' : '#cfae88'); }   // the roofs of the city below
  R(c, sc.x + sc.w / 2 - 1, sc.y, 2, sc.h, '#efe4c8'); R(c, sc.x, sc.y + sk + 1, sc.w, 1, '#efe4c8');  // Shelf with books, and the herb and alchemy bench
  R(c, 92, 70, 38, 2, '#7a4f30');
  const books = ['#c2553f', '#2d7a5c', '#e8a33d', '#8b6bb8', '#efe3c6', '#c2553f', '#1F5A45'];
  for (let i = 0; i < 7; i++) R(c, 94 + i * 4 + (i > 3 ? 3 : 0), 62 + (i % 3 === 1 ? 1 : 0), 3, 8 - (i % 3 === 1 ? 1 : 0), books[i]);
  R(c, 92, 92, 38, 3, '#8a5a34'); R(c, 92, 92, 38, 1, '#a8744a'); R(c, 94, 95, 2, 11, '#6a4226'); R(c, 126, 95, 2, 11, '#6a4226');
  R(c, 96, 104, 30, 1, '#6a4226');
  const flask = (parts) => drawParts(c, parts, 0, 0, 1);
  flask([[97, 85, 4, 7, '#b98aff'], [98, 82, 2, 3, '#d8ccae'], [98, 86, 1, 3, '#efe0ff', 1]]);
  flask([[105, 86, 7, 6, '#6fd8c4'], [107, 83, 3, 3, '#d8ccae'], [106, 87, 2, 2, '#c8fff4', 1]]);
  flask([[116, 80, 3, 12, '#e8a33d'], [116, 78, 3, 2, '#d8ccae'], [116, 82, 1, 5, '#f7d27a', 1]]);
  flask([[121, 88, 5, 4, '#c2553f'], [122, 86, 3, 2, '#d8ccae']]);
  // hanging bundles of dried herbs over the bench
  for (const hx of [100, 108, 117]) { R(c, hx, 74, 1, 3, '#6a4226'); R(c, hx - 1, 77, 3, 5, '#7a8a4a'); R(c, hx, 77, 1, 4, '#a0b060'); }
  // Beds
  for (const [id, bx, col] of [['bed', HALL.bed, '#5f9e8a']]) {
    drawParts(c, [[bx, 96, 2, 10, '#5a3a22'], [bx + 22, 99, 2, 7, '#5a3a22'], [bx, 100, 24, 4, '#7a4f30'], [bx + 2, 97, 6, 3, '#efe4c8'], [bx + 7, 98, 15, 3, col], [bx + 7, 98, 15, 1, '#ffffff22', 1]], 0, 0, 1);
  }
  // Floor between the two stories
  R(c, x0 + 4, 106, w - 8, 6, '#7a4f30'); R(c, x0 + 4, 106, w - 8, 1, '#9a6a40'); R(c, x0 + 4, 111, w - 8, 1, '#3b2a2a');
  // Ground floor: wood panelling
  R(c, x0 + 4, 112, w - 8, 54, '#5a4338'); R(c, x0 + 4, 146, w - 8, 20, '#6e4b33'); R(c, x0 + 4, 146, w - 8, 1, '#8a6040');
  for (let x = x0 + 10; x < x1 - 4; x += 12) R(c, x, 147, 1, 19, '#5d3e2a');
  // Back door (a bit smaller than before, so it fits the people)
  R(c, 92, 136, 14, 30, '#efe4c8'); R(c, 94, 138, 10, 28, '#4a2c1c'); R(c, 99, 138, 1, 28, '#3a2214'); R(c, 102, 151, 2, 2, '#e8a33d');
  // Notice board
  R(c, 110, 126, 16, 13, '#5a3a22'); R(c, 111, 127, 14, 11, '#a87a4a');
  R(c, 113, 129, 4, 4, '#efe3c6'); R(c, 118, 128, 4, 5, '#e6d6ae'); R(c, 113, 134, 5, 3, '#e6d6ae'); R(c, 119, 134, 4, 3, '#efe3c6');
  R(c, 114, 129, 1, 1, '#c2553f'); R(c, 119, 128, 1, 1, '#c2553f'); R(c, 121, 135, 1, 1, '#2d7a5c');
  // The map of Umaer on the wall
  paintWallMap(c, 130, 114);
  // The Ithos Sea map, on the upper floor wall, with Seneo marked
  paintWallMap(c, 206, 58, ITHOS_ROWS, ITHOS_SENEO);
  // Map table (smaller)
  drawParts(c, [[138, 152, 44, 3, '#8a5a34'], [140, 155, 3, 11, '#6a4226'], [177, 155, 3, 11, '#6a4226'], [146, 149, 8, 3, '#e6d6ae'], [163, 148, 3, 4, '#b98aff'], [172, 147, 2, 5, '#efe3c6']], 0, 0, 1);
  // Storage: a shelf with five spots (items drawn on it in drawHallLive), and a crate underneath
  drawParts(c, [[196, 128, 2, 38, '#5a3a22'], [226, 128, 2, 38, '#5a3a22'], [196, 142, 32, 2, '#8a5a34'], [196, 156, 32, 2, '#8a5a34'], [196, 128, 32, 2, '#7a4f30'],
    [199, 159, 12, 7, '#9a6a40'], [201, 161, 8, 1, '#7a4f30', 1], [214, 160, 9, 6, '#a8784a'], [216, 162, 5, 1, '#7a4f30', 1]], 0, 0, 1);
  // Ground floor bottom and foundation
  R(c, x0 + 4, 166, w - 8, 4, '#7a4f30'); R(c, x0 + 4, 166, w - 8, 1, '#9a6a40');
  HALL_BG = cv;
}
// Lamp glow, the waving flag, sparkles on the bay
function drawHallLive(c, t) {
  for (let i = 0; i < 14; i++) { const wv = Math.round(Math.sin(t * 0.004 + i * 0.6) * 1.2); R(c, 227 + i, 13 + wv, 1, 4, '#1F5A45'); R(c, 227 + i, 17 + wv, 1, 4, '#efe4c8'); }
  for (let k = 0; k < 6; k++) { if (Math.sin(t * 0.003 + k * 1.7) > 0.6) R(c, 20 + Math.floor(hash(k + 5) * 50), 153 + Math.floor(hash(k + 9) * 14), 2, 1, '#ffffff'); }
  // hanging lamps (one per floor), kept clear of the wall decorations
  for (const [lx, top, y] of [[200, 58, 63], [214, 112, 118]]) {
    R(c, lx, top, 1, y - top, '#3b2a2a');
    const fl = 0.85 + Math.sin(t * 0.01 + lx) * 0.08 + Math.sin(t * 0.023) * 0.05;
    c.globalAlpha = 0.10 * fl; c.fillStyle = '#f7c35e';
    for (let r = 14; r > 3; r -= 4) { c.fillRect(lx - r, y - r / 2, r * 2 + 1, r + 4); }
    c.globalAlpha = 1;
    drawParts(c, [[lx - 3, y, 7, 5, '#e8a33d'], [lx - 2, y + 1, 5, 3, '#fff3cf', 1], [lx - 2, y - 1, 5, 1, '#5a3a22']], 0, 0, 1);
  }
  // now and then a tiny silhouette crosses the city street in the background (each lane has its own rhythm)
  for (let k = 0; k < 4; k++) {
    const P = [21000, 29000, 25000, 34000][k], T0 = t + k * 9000, ph = T0 % P, D = 15000;
    if (ph > D) continue;
    const cyc = Math.floor(T0 / P), dir = cyc % 2 ? 1 : -1, u = ph / D, x = Math.round(dir > 0 ? 240 + u * 78 : 318 - u * 78), step = Math.floor(ph / 260) % 2;
    const EDG = [246, 256, 266, 280, 290, 304, 314];   // building corners: some walkers step out from behind one, or vanish behind one
    let lo = hash(cyc * 7 + k) < 0.4 ? EDG[Math.floor(hash(cyc * 11 + k + 1) * EDG.length)] : -999, hi = hash(cyc * 5 + k + 2) < 0.5 ? EDG[Math.floor(hash(cyc * 13 + k + 3) * EDG.length)] : 999;
    if (hi - lo < 14) { lo = -999; hi = 999; }
    if (x < lo || x > hi) continue;
    const y = 170, col = k % 2 ? '#6e5a50' : '#5a4650';   // their feet stand on the ground at the foot of the background buildings
    R(c, x, y - 7, 2, 2, col); R(c, x - 1, y - 5, 4, 3, col); R(c, x, y - 2 + step, 1, 2 - step, col); R(c, x + 2 - 1, y - 2, 1, 2 - (1 - step) * 1, col);
  }
  // bubbles from the teal flask
  for (let k = 0; k < 3; k++) { const ph = ((t / 900) + k / 3) % 1; R(c, 108 + Math.round(Math.sin(ph * 9 + k) * 1), 83 - ph * 10, 1, 1, '#c8fff4'); }
  // stored items sit on the storage shelf
  (S.store || []).forEach((name, i) => { const s = HALL.slots[i]; if (s && ICON_PARTS[name]) drawParts(c, ICON_PARTS[name], s[0], s[1], 1); });
}
// Someone resting in bed: head on the pillow, a lump under the blanket, and z's floating up
function drawSleeper(c, id, t) {
  const bx = HALL.bed, col = { johr: '#5f9e8a', ashala: '#6a62b8', yann: '#8a4a3a' }[id];
  const hair = { johr: '#7a5230', ashala: '#1c1220', yann: '#c2553f' }[id], skin = { johr: '#f3dccb', ashala: '#a8714a', yann: '#c0906c' }[id];
  drawParts(c, [[bx + 2, 92, 6, 5, skin], [bx + 2, 92, 6, 2, hair], [bx + 7, 95, 15, 4, col]], 0, 0, 1);
  if (id === 'johr') R(c, bx + 3, 90, 2, 2, '#e87a9a');
  const ph = (t / 1600) % 1;
  c.globalAlpha = 1 - ph; R(c, bx + 6 + ph * 6, 88 - ph * 12, 3, 1, '#f4ecd8'); R(c, bx + 7 + ph * 6, 89 - ph * 12, 1, 1, '#f4ecd8'); R(c, bx + 6 + ph * 6, 90 - ph * 12, 3, 1, '#f4ecd8'); c.globalAlpha = 1;
}

// =====================================================================
// DESERT (Edge of the Veiled Desert): rust-colored hard stone and soil, side-scrolling, walking toward the sun
// =====================================================================
const DES = { horizon: 118, ground: 144, feet: 163, speed: 0.018 };   // speed = pixels of ground per ms of walking
const ROCK = { dark: '#7a3b2b', crack: '#7a3a2a', base: '#b5593a', mid: '#a44e34', light: '#c9704a', hi: '#d98a5c' };
let DESERT_BG = null;
function paintDesertBG() {
  const [cv, c] = makeCanvas(W, H);
  paintSky(c, DES.horizon);
  paintSun(c, 262, DES.horizon - 24, 14);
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
function ridgeH(wx) { return 8 + 5 * Math.sin(wx / 37) + 3 * Math.sin(wx / 13 + 1.3); }
function drawRock(c, x, y) { drawParts(c, [[x, y - 4, 8, 4, '#8a5548'], [x + 1, y - 5, 5, 1, '#a8705f'], [x + 5, y - 3, 3, 3, '#6e3f36', 1]], 0, 0, 1); }
// short barrel cactus and short saguaro-style cactus
function drawCactus(c, x, y, kind) {
  const G = '#6f8f58', D = '#4f6e42', L = '#8fb070';
  if (kind === 0) drawParts(c, [[x, y - 6, 6, 6, G], [x + 1, y - 7, 4, 1, G], [x + 2, y - 6, 1, 6, D, 1], [x + 4, y - 6, 1, 6, D, 1], [x + 1, y - 6, 1, 1, L, 1], [x + 2, y - 9, 2, 2, '#e87a9a', 1]], 0, 0, 1);
  else drawParts(c, [[x + 2, y - 11, 3, 11, G], [x - 1, y - 8, 3, 2, G], [x - 1, y - 10, 2, 3, G], [x + 5, y - 6, 3, 2, G], [x + 6, y - 8, 2, 3, G], [x + 3, y - 11, 1, 10, D, 1], [x + 2, y - 10, 1, 1, L, 1]], 0, 0, 1);
}
// short woody bush with sparse leaves
function drawBush(c, x, y, big) {
  const P = [[x + 3, y - 5, 2, 5, '#6a4630'], [x + 1, y - 7, 2, 2, '#6a4630'], [x + 5, y - 8, 2, 2, '#6a4630'],
    [x - 1, y - 10, 4, 3, '#8a9a52'], [x + 4, y - 12, 5, 3, '#8a9a52'], [x + 5, y - 8, 4, 2, '#8a9a52'],
    [x, y - 10, 2, 1, '#a8b868', 1], [x + 5, y - 12, 2, 1, '#a8b868', 1]];
  if (big) P.push([x + 7, y - 4, 2, 4, '#6a4630'], [x + 8, y - 7, 5, 3, '#8a9a52'], [x + 9, y - 7, 2, 1, '#a8b868', 1]);
  drawParts(c, P, 0, 0, 1);
}
function drawWagon(c, x, y, k) {
  drawParts(c, [[0, -14, 26, 7, '#7a5030'], [1, -23, 24, 9, '#efe3c6'], [4, -25, 18, 2, '#efe3c6'], [-6, -10, 6, 1, '#5a3a22'],
    [2, -7, 6, 6, '#3a2418'], [18, -7, 6, 6, '#3a2418'], [4, -5, 2, 2, '#8a5a34', 1], [20, -5, 2, 2, '#8a5a34', 1],
    [8, -22, 1, 8, '#cbbd9c', 1], [17, -22, 1, 8, '#cbbd9c', 1], [1, -13, 24, 1, '#5a3a22', 1]], x, y, 1, k || 1);
}
// a caravan far off: two small wagons and a donkey on the flat ground by the ridges
function drawFarCaravan(c, x, y) {
  drawWagon(c, x, y, 0.5); drawWagon(c, x + 20, y - 1, 0.5);
  drawParts(c, [[0, -5, 5, 3, '#8a7a6a'], [4, -7, 2, 3, '#8a7a6a'], [0, -2, 1, 2, '#5a4a3a', 1], [4, -2, 1, 2, '#5a4a3a', 1]], x - 9, y, 1);
  c.globalAlpha = 0.25; R(c, x - 12, y - 3, 44, 3, '#e6b08a'); c.globalAlpha = 1;   // a little dust
}
// the reed boat with a canvas draped over it for shade, and a few crates of goods in it
function drawAbandonedBoat(c, x, y, t) {
  drawReedBoat(c, x, y, t);
  const b = Math.round(Math.sin(t / 500));
  drawParts(c, [[0, 0, 7, 6, '#8a5a34'], [0, 0, 7, 1, '#a8744a', 1], [3, 0, 1, 6, '#5a3a22', 1]], x + 2, y - 11 + b, 1);
  drawParts(c, [[0, 0, 6, 5, '#7a4f30'], [0, 0, 6, 1, '#a8744a', 1], [2, 0, 1, 5, '#5a3a22', 1]], x + 12, y - 10 + b, 1);
  drawParts(c, [[0, 4, 24, 2, '#efe3c6'], [3, 2, 18, 2, '#efe3c6'], [7, 0, 10, 2, '#efe3c6'], [0, 5, 24, 1, '#cbbd9c', 1], [11, 0, 2, 2, '#cbbd9c', 1]], x - 1, y - 19 + b, 1);
}
// a small farming village: mud-brick houses with flat roofs, and green rows of crops
function drawVillage(c, x, y) {
  for (let i = 0; i < 7; i++) { R(c, x - 6 + i * 14, y + 2, 11, 3, i % 2 ? '#6a9a4a' : '#5a8a3c'); R(c, x - 6 + i * 14, y + 2, 11, 1, '#8aba66'); }
  const house = (hx, hy, w, h, door) => drawParts(c, [[0, -h, w, h, '#c9a27a'], [w - 4, -h, 4, h, '#a9845e', 1], [-1, -h - 2, w + 2, 3, '#8a6a4a'], [Math.floor(w / 2) - 2, -door, 4, door, '#5a3a22', 1], [2, -h + 3, 3, 3, '#4a3a2a', 1]], hx, hy, 1);
  house(x, y, 18, 14, 8); house(x + 26, y + 1, 22, 17, 9); house(x + 58, y, 16, 12, 7);
  R(c, x + 51, y - 10, 1, 10, '#6a4630'); R(c, x + 50, y - 12, 3, 3, '#6a9a4a');   // a small tree beside the road
}
function drawWaystone(c, x, y) {
  R(c, x - 6, y - 2, 22, 3, '#9c5538');
  drawParts(c, [[x, y - 16, 10, 15, '#a89aa0'], [x + 1, y - 18, 8, 2, '#a89aa0'], [x + 7, y - 16, 3, 15, '#85767e', 1],
    [x + 2, y - 14, 4, 1, '#5a4a58', 1], [x + 2, y - 11, 5, 1, '#5a4a58', 1], [x + 2, y - 8, 3, 1, '#5a4a58', 1], [x + 1, y - 17, 3, 1, '#c8bac0', 1]], 0, 0, 1);
  R(c, x - 3, y - 3, 16, 3, '#c9704a'); R(c, x - 3, y - 3, 16, 1, '#d98a5c');
}
// The Haven River (Difficulty 1): a green bank, a band of water with moving ripples, and a near bank
function drawRiver(c, t, scroll) {
  const gy = DES.ground;
  R(c, 0, gy + 1, W, 3, '#6f9a52');
  for (let x = -(Math.floor(scroll) % 9); x < W; x += 9) { const hh = 2 + Math.floor(hash(Math.floor((x + scroll) / 9) + 321) * 3); R(c, x, gy + 1 - hh, 1, hh, '#4f7a3c'); R(c, x + 3, gy - hh, 1, hh + 1, '#7fae5c'); }
  R(c, 0, gy + 4, W, 9, '#4f93b0'); R(c, 0, gy + 4, W, 1, '#7fbfd4'); R(c, 0, gy + 12, W, 1, '#3d7a96');
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(((hash(i + 900) * W * 2 - scroll * 0.6 - t * 0.012 * (0.5 + hash(i + 950))) % W + W) % W), y = gy + 6 + Math.floor(hash(i + 990) * 6);
    R(c, x, y, 5, 1, '#7fbfd4');
  }
  R(c, 0, gy + 13, W, 3, '#6f9a52'); R(c, 0, gy + 13, W, 1, '#8fb870');
}
// a small reed boat; the rower bobs a little
function drawReedBoat(c, x, y, t) {
  const b = Math.round(Math.sin(t / 500));
  drawParts(c, [[x, y - 4 + b, 22, 4, '#c9a860'], [x - 3, y - 6 + b, 4, 3, '#c9a860'], [x + 21, y - 6 + b, 4, 3, '#c9a860'], [x + 3, y - 3 + b, 16, 1, '#a88848', 1],
    [x + 9, y - 10 + b, 4, 6, '#e9d9b0'], [x + 8, y - 12 + b, 6, 2, '#8a5a34']], 0, 0, 1);
}
// world x of the scroll (ground pixels walked). Props are placed in world coordinates.
function drawDesert(c, t, scroll, fx, chars) {
  c.drawImage(DESERT_BG, 0, 0);
  const hz = DES.horizon, gy = DES.ground;
  // far mesas (slow parallax), hazy
  const off1 = scroll * 0.08;
  for (let sx = 0; sx < W; sx++) { const h = farH(Math.floor(sx + off1)); R(c, sx, hz - h, 1, h + 1, '#a2625e'); R(c, sx, hz - h, 1, 1, '#bd7e72'); }
  // distant flat stone, then low terraced ridges of rock
  R(c, 0, hz, W, gy - hz, '#b0654a'); R(c, 0, hz, W, 1, '#c98462');
  c.globalAlpha = 0.20; R(c, 0, hz - 16, W, 20, '#f7e6c0'); c.globalAlpha = 1;   // warm haze on the horizon
  const off2 = scroll * 0.35;
  for (let sx = 0; sx < W; sx++) {
    const wx = sx + off2, h = Math.round(ridgeH(wx) / 3) * 3, top = Math.round(gy - 4 - h);
    const lit = Math.round(ridgeH(wx + 2) / 3) * 3 >= h;
    R(c, sx, top, 1, gy - top, lit ? '#a9573b' : '#8e4630');
    R(c, sx, top, 1, 1, lit ? '#c98462' : '#a9573b');
  }
  // near ground: hard rust-red stone with cracked slabs
  R(c, 0, gy, W, H - gy, ROCK.base); R(c, 0, gy, W, 2, ROCK.light);
  const off3 = scroll;
  for (let row = 0; row < 6; row++) {
    const y = gy + 5 + row * 6;
    for (let gx = Math.floor(off3 / 14) - 1; gx < (off3 + W) / 14 + 1; gx++) {
      const hs = hash(gx * 13 + row * 977), x = gx * 14 - off3;
      if (hs < 0.38) { const len = 5 + Math.floor(hash(gx + row * 31) * 8); R(c, x + Math.floor(hs * 20), y, len, 1, ROCK.crack); if (hs < 0.14) R(c, x + Math.floor(hs * 20) + len - 1, y + 1, 1, 3, ROCK.crack); }
      else if (hs > 0.9) R(c, x + 3, y + 2, 2, 1, ROCK.hi);
      else if (hs > 0.8) R(c, x + 6, y + 1, 2, 1, ROCK.dark);
    }
    if (row % 2 === 0) { c.globalAlpha = 0.18; R(c, 0, y + 3, W, 2, ROCK.dark); c.globalAlpha = 1; }
  }
  const river = !!(fx && fx.river);
  if (river) drawRiver(c, t, scroll);
  // Everything that stands on the ground (rocks, plants, event props, and the walkers) is sorted by its base line,
  // so whatever is nearer the bottom of the picture is drawn in front.
  const items = [];
  const add = (y, fn) => items.push({ y, fn });
  for (let seg = Math.floor(off3 / 30) - 1; seg < (off3 + W) / 30 + 1; seg++) {
    const hs = hash(seg + 5000), x = seg * 30 - off3 + Math.floor(hash(seg + 6000) * 18), y = (river ? gy + 19 : gy + 6) + Math.floor(hash(seg + 7000) * (river ? 8 : 12));
    if (hs < 0.16) add(y, () => drawRock(c, x, y)); else if (hs < 0.23) add(y, () => drawCactus(c, x, y, hs < 0.19 ? 0 : 1)); else if (hs < 0.28) add(y, () => drawBush(c, x, y, false));
  }
  // props from events (in world coordinates)
  if (fx) for (const p of fx.props) {
    const x = Math.round(p.x - off3);
    if (x < -80 || x > W + 80) continue;
    if (p.kind === 'waystone') add(gy + 14, () => drawWaystone(c, x, gy + 14));
    else if (p.kind === 'caravan') {
      add(gy + 10, () => drawWagon(c, x, gy + 10)); add(gy + 8, () => drawWagon(c, x + 34, gy + 8));
      add(gy + 12, () => { drawParts(c, LOOKS.caravaner(0, (t % 3000) < 150), x + 70, gy + 12, -1); R(c, x + 62, gy + 9, 4, 3, '#3a2418'); for (let k = 0; k < 3; k++) { const ph = ((t / 1400) + k / 3) % 1; c.globalAlpha = 0.6 * (1 - ph); R(c, x + 63 + Math.sin(ph * 6) * 2, gy + 6 - ph * 14, 2, 2, '#f4ecd8'); } c.globalAlpha = 1; });
    }
    else if (p.kind === 'cacti') { add(gy + 10, () => drawBush(c, x, gy + 10, true)); add(gy + 12, () => drawCactus(c, x + 18, gy + 12, 0)); add(gy + 11, () => drawCactus(c, x + 28, gy + 11, 1)); add(gy + 13, () => drawCactus(c, x + 40, gy + 13, 0)); add(gy + 10, () => drawCactus(c, x + 48, gy + 10, 0)); }
    else if (p.kind === 'boat') add(gy + 12, () => drawReedBoat(c, x, gy + 12, t));
    else if (p.kind === 'abandoned boat') add(gy + 12, () => drawAbandonedBoat(c, x, gy + 12, t));
    else if (p.kind === 'distant caravan') add(gy + 3, () => drawFarCaravan(c, x, gy + 3));
    else if (p.kind === 'small farm village') { add(gy + 9, () => drawVillage(c, x, gy + 9)); }
    else if (p.kind === 'flowery meadow') add(gy + 10, () => drawMeadow(c, x, gy + 10, t));
    else if (p.kind === 'crystal desert rose') add(gy + 11, () => drawCrystalRose(c, x, gy + 11, t));
    else if (p.kind === 'giant arthropod') add(gy + 12, () => drawArthropod(c, x, gy + 12, t));
    else if (p.kind === 'channel') { R(c, x - 4, gy + 14, 70, 4, '#3d7a96'); R(c, x - 4, gy + 14, 70, 1, '#7fbfd4'); for (let k = 0; k < 6; k++) drawParts(c, [[x + 8 + k * 9, gy + 8, 1, 7, '#4f7a3c'], [x + 10 + k * 9, gy + 10, 1, 5, '#7fae5c']], 0, 0, 1); R(c, x + 26, gy + 15, 14, 3, '#6a4630'); }
    else if (p.kind === 'glitter') { for (let i = 0; i < 140; i += 2) { const gx = x - 40 + i, gyy = gy + 22 - Math.floor(i / 14); const tw = Math.sin(t * 0.008 + i * 1.3); R(c, gx, gyy, 2, 1, tw > 0.6 ? '#ffffff' : (i % 6 ? '#c9b6ff' : '#8b6bb8')); } }
  }
  // the walkers join the sorting (a walker is drawn before scenery with the same base line)
  for (const w of chars || []) items.push({ y: w.y + 0.5, fn: w.fn });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.fn();
}
// weather overlays drawn over everything (veil dust or rain), strength 0..1
function drawWeather(c, t, kind, k) {
  if (k <= 0) return;
  if (kind === 'veil') {
    c.globalAlpha = 0.55 * k; R(c, 0, 0, W, H, '#c98a60');
    for (let i = 0; i < 6; i++) { const y = 40 + i * 22, x = ((t * 0.02 * (1 + i * 0.2)) % (W + 120)) - 120; c.globalAlpha = 0.25 * k; R(c, W - x - 120, y, 160, 8, '#e6b08a'); }
    c.globalAlpha = 1;
  } else if (kind === 'fog') {
    c.globalAlpha = 0.42 * k; R(c, 0, 0, W, H, '#cdd8e2');
    for (let i = 0; i < 7; i++) { const y = 60 + i * 15, x = ((t * 0.008 * (1 + i * 0.15)) % (W + 200)) - 200; c.globalAlpha = 0.28 * k; R(c, x, y, 220, 9, '#eef3f7'); R(c, W - x - 220, y + 6, 180, 7, '#e2eaf0'); }
    c.globalAlpha = 1;
  } else if (kind === 'rain') {
    c.globalAlpha = 0.25 * k; R(c, 0, 0, W, H, '#2a3a60'); c.globalAlpha = 0.7 * k;
    for (let i = 0; i < 70; i++) { const x = Math.floor((hash(i) * W * 1.3 - t * 0.06 + W * 4) % W), y = Math.floor((hash(i + 50) * H + t * 0.22) % H); R(c, x, y, 1, 3, '#d0e0ff'); R(c, x - 1, y + 3, 1, 2, '#d0e0ff'); }
    c.globalAlpha = 1;
  }
}
// red dust blowing past, always
function drawDust(c, t) {
  c.globalAlpha = 0.5;
  for (let k = 0; k < 24; k++) { const x = Math.floor((hash(k) * W * 2 - t * 0.03 * (1 + hash(k + 1))) % W + W) % W, y = 100 + Math.floor(hash(k + 2) * 75); R(c, x, y, 1, 1, '#e8b890'); }
  c.globalAlpha = 1;
}

// =====================================================================
// THE SHOP: a close-up of a market stall counter in Seneo, run by a Seneo trader (PLACEHOLDER).
// The view is just the counter and the trader behind it. Goods will go on the counter later.
// =====================================================================
// x = where the trader stands, counter = y of the counter top. slots = where goods will sit on the counter (top-left of a 14x14 spot).
// slots = the centre of each showcased good: a spiky golden burst with the item floating in it, above the counter.
const SHOP = { x: 160, counter: 125, slots: [[44, 92], [104, 92], [216, 92]], burst: 26 };
// the golden burst behind a showcased item, drawn once in two phases (turned by half a point) so it can shimmer
const STARS = [];
function paintStars() {
  const R0 = SHOP.burst, n = 12, size = R0 * 2 + 3;
  for (let ph = 0; ph < 2; ph++) {
    const [cv, c] = makeCanvas(size, size), m = R0 + 1;
    const rad = (ang, inner, outer) => { const f = (((ang / (Math.PI * 2)) * n + ph * 0.5) % 1 + 1) % 1; return inner + (outer - inner) * Math.abs(f - 0.5) * 2; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = x - m, dy = y - m, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      const edge = rad(ang, R0 * 0.62, R0);
      if (d <= edge + 1) { c.fillStyle = INK; c.fillRect(x, y, 1, 1); }
      if (d <= edge) { c.fillStyle = d < edge * 0.55 ? '#fff0b8' : '#f5d46e'; c.fillRect(x, y, 1, 1); }
    }
    STARS.push(cv);
  }
}
let SHOP_BG = null;
function paintShopBG() {
  const [cv, c] = makeCanvas(W, H);
  const cy = SHOP.counter;
  // back wall of the stall: cloth hangings and wooden seams
  R(c, 0, 0, W, cy, '#7a5a46');
  for (let x = 0; x < W; x += 16) { R(c, x, 40, 1, cy - 40, '#6a4a38'); R(c, x + 8, 40, 1, cy - 40, '#86664f'); }
  // two shelves of jars across the whole stall
  for (const sy of [70, 104]) {
    R(c, 0, sy, W, 4, '#8a5a34'); R(c, 0, sy, W, 1, '#a8744a'); R(c, 0, sy + 4, W, 1, '#4a2c1c');
    const jars = ['#b98aff', '#6fd8c4', '#e8a33d', '#c2553f', '#efe3c6', '#6fd8c4', '#b98aff', '#e8a33d', '#c2553f'];
    for (let i = 0, x = 4; x < W; i++, x += 20) {
      const col = jars[(i + (sy > 80 ? 4 : 0)) % jars.length], h = 14 + ((i * 7 + sy) % 3) * 2;
      drawParts(c, [[x, sy - h, 11, h, col], [x + 2, sy - h - 3, 7, 3, '#d8ccae'], [x + 2, sy - h + 3, 2, h - 8, '#ffffff55', 1]], 0, 0, 1);
    }
  }
  // hanging bundles of dried herbs and a lantern
  for (const hx of [40, 120, 200, 280]) { R(c, hx, 40, 1, 12, '#6a4226'); R(c, hx - 2, 52, 6, 12, '#7a8a4a'); R(c, hx, 52, 2, 10, '#a0b060'); R(c, hx - 1, 62, 4, 2, '#5a6a32'); }
  R(c, 80, 40, 1, 10, '#3b2a2a'); drawParts(c, [[76, 50, 9, 10, '#e8a33d'], [78, 52, 5, 6, '#fff3cf', 1], [77, 48, 7, 2, '#5a3a22']], 0, 0, 1);
  c.globalAlpha = 0.10; c.fillStyle = '#f7c35e'; for (let r = 46; r > 8; r -= 9) c.fillRect(80 - r, 56 - r / 2, r * 2, r); c.globalAlpha = 1;
  // striped awning across the top (emerald and cream, the colours of Syana), with a scalloped edge
  for (let x = 0, i = 0; x < W; x += 16, i++) {
    const col = i % 2 ? '#efe4c8' : '#1F5A45';
    R(c, x, 0, 16, 32, col); R(c, x + 1, 32, 14, 4, col); R(c, x + 3, 36, 10, 3, col); R(c, x + 5, 39, 6, 2, col);
    R(c, x, 0, 16, 2, i % 2 ? '#fff6df' : '#2d7a5c');
  }
  c.globalAlpha = 0.18; R(c, 0, 24, W, 8, '#000'); c.globalAlpha = 1;
  SHOP_BG = cv;
}
// The trader seen from the front (PLACEHOLDER look): the same style as the others but with grown-up proportions: a smaller head,
// small eyes, a long brown bob, a golden flower, a cream pull tunic and a leather apron. y = 0 is the counter top. The head does not bob.
function merchantFront(b, blink) {
  const skin = '#d49a6c', skinD = '#b07650', hair = '#7a4a3a', hairL = '#a8705a', tun = '#efe0b8', tunD = '#d6c294', ap = '#9a6a40';
  const P = [];
  P.push([-13, -14, 4, 12, tun], [9, -14, 4, 12, tun], [-13, -3, 4, 3, skin, 1], [9, -3, 4, 3, skin, 1]);   // arms on the counter, with hands
  P.push([-10, -18, 20, 18, tun], [-10, -18, 3, 18, tunD, 1], [7, -18, 3, 18, tunD, 1]);                   // pull tunic
  P.push([-5, -13, 10, 13, ap, 1], [-5, -13, 10, 1, '#7a4f30', 1]);                                          // apron
  P.push([-3, -20, 6, 3, skinD], [-1, -19, 2, 2, '#7fe0d0', 1]);                                           // neck and gem
  P.push([-6, -38, 12, 2, hair], [-8, -36, 16, 4, hair], [-9, -32, 18, 7, hair], [-9, -26, 4, 9, hair], [5, -26, 4, 9, hair]);                          // long bob, framing the face (open at the neck)
  P.push([-6, -32, 12, 14, skin]);                                                                          // head
  P.push([-7, -35, 14, 6, hair, 1], [-6, -31, 3, 3, hair, 1], [3, -31, 3, 3, hair, 1], [-4, -36, 4, 1, hairL, 1], [-8, -28, 1, 10, hairL, 1], [7, -27, 1, 9, hairL, 1]);   // fringe
  P.push([4, -37, 5, 5, '#f2d27a', 2], [5, -36, 2, 2, '#c2553f', 1]);                                      // flower
  if (blink) P.push([-4, -26, 3, 1, '#4a2c1c', 1], [1, -26, 3, 1, '#4a2c1c', 1]);
  else P.push([-4, -27, 2, 3, '#4a2c1c', 1], [2, -27, 2, 3, '#4a2c1c', 1]);                                 // small eyes
  P.push([-5, -29, 3, 1, hair, 1], [2, -29, 3, 1, hair, 1]);                                               // brows
  P.push([0, -24, 1, 2, skinD, 1], [-1, -21, 3, 1, '#8a3a32', 1]);                                         // nose and mouth
  return P;
}function paintShopCounter(c) {
  const cy = SHOP.counter;
  // counter top (seen a little from above), then the front in emerald cloth with a cream band
  R(c, 0, cy, W, 10, '#b8844f'); R(c, 0, cy, W, 1, '#d9a56e'); R(c, 0, cy + 9, W, 1, '#5a3a22');
  for (let x = 6; x < W; x += 23) R(c, x, cy + 3 + (x % 3), 9, 1, '#a8744a');
  R(c, 0, cy + 10, W, H - cy - 10, '#1F5A45'); R(c, 0, cy + 10, W, 4, '#efe4c8'); R(c, 0, cy + 14, W, 1, '#17493a');
  for (let x = 8; x < W; x += 24) { R(c, x, cy + 24, 12, 2, '#efe4c8'); R(c, x + 4, cy + 26, 4, 2, '#efe4c8'); R(c, x + 4, cy + 22, 4, 2, '#efe4c8'); }
  R(c, 0, H - 8, W, 8, '#17493a');
}
function drawShop(c, t) {
  c.drawImage(SHOP_BG, 0, 0);
  drawParts(c, merchantFront(0, (t % 3400) < 140), SHOP.x, SHOP.counter, 1, 2);
  paintShopCounter(c);
  // the goods: each floats in its golden burst (the burst shimmers); sold goods leave an empty spot
  const sh = ensureShop(), ph = Math.floor(t / 450) % 2;
  sh.stock.forEach((n, i) => {
    const s = SHOP.slots[i]; if (!s || sh.sold.includes(n) || !ICON_PARTS[n]) return;
    const m = SHOP.burst + 1, bob = Math.round(Math.sin(t / 700 + i * 2));
    c.drawImage(STARS[ph], s[0] - m, s[1] - m);
    drawParts(c, ICON_PARTS[n], s[0] - 14, s[1] - 14 + bob, 1, 4);
  });
}

// =====================================================================
// MORE EVENT PROPS (Haven River): the flowery meadow and the crystal desert rose
// =====================================================================
// a small meadow: a green patch with wildflowers, two blooming cacti, a stalky tree, and a jackalope (a rabbit with antlers) by the trunk
function drawMeadow(c, x, y, t) {
  R(c, x - 8, y - 1, 84, 5, '#6f9a52'); R(c, x - 8, y - 1, 84, 1, '#8fb870');
  for (let i = 0; i < 26; i++) {
    const fx = x - 6 + Math.floor(hash(i + 1200) * 78), fy = y - 1 + Math.floor(hash(i + 1300) * 4), col = ['#f2d27a', '#e8806a', '#c9a2ff', '#f4ecd8', '#f09ab8'][i % 5];
    R(c, fx, fy - 3, 1, 3, '#4f7a3c'); R(c, fx - 1, fy - 4, 3, 2, col); R(c, fx, fy - 4, 1, 1, '#fff3cf');
  }
  const cactus = (cx0, h) => {
    drawParts(c, [[cx0, y - h, 5, h, '#5fa05a'], [cx0 - 3, y - h + 4, 3, 2, '#5fa05a'], [cx0 - 3, y - h + 2, 2, 3, '#5fa05a'], [cx0 + 5, y - h + 6, 3, 2, '#5fa05a'], [cx0 + 6, y - h + 4, 2, 3, '#5fa05a'], [cx0 + 3, y - h, 1, h, '#3f7a44', 1]], 0, 0, 1);
    R(c, cx0 + 1, y - h - 2, 3, 2, '#e8806a'); R(c, cx0 + 2, y - h - 3, 1, 1, '#f2d27a'); R(c, cx0 - 3, y - h + 1, 2, 1, '#f09ab8'); R(c, cx0 + 6, y - h + 3, 2, 1, '#f2d27a');
  };
  cactus(x + 6, 13); cactus(x + 24, 10);
  // the stalky tree
  drawParts(c, [[x + 56, y - 26, 3, 26, '#7a5a3a'], [x + 57, y - 26, 1, 26, '#9a7a52', 1], [x + 49, y - 36, 17, 8, '#5a9a44'], [x + 52, y - 40, 11, 5, '#7fba5c'], [x + 46, y - 33, 5, 4, '#4f8a3c']], 0, 0, 1);
  // the jackalope: it sits by the trunk and its ears twitch now and then
  const tw = (t % 2600) < 160 ? 1 : 0, hop = (t % 5200) < 260 ? 2 : 0;
  drawParts(c, [[0, -6, 8, 5, '#b08a5c'], [6, -9, 5, 5, '#b08a5c'], [8, -8, 1, 1, '#140d20', 1], [0, -1, 3, 1, '#8a6a42'], [5, -1, 3, 1, '#8a6a42'], [-2, -6, 2, 2, '#f4ecd8'],
    [6, -13 + tw, 2, 4, '#b08a5c'], [9, -13 + tw, 2, 4, '#b08a5c'], [7, -16, 1, 3, '#e8dcc0', 1], [5, -17, 1, 1, '#e8dcc0', 1], [10, -16, 1, 3, '#e8dcc0', 1], [12, -17, 1, 1, '#e8dcc0', 1]], x + 40, y + 1 - hop, 1);
}
// a giant arthropod (PLACEHOLDER look) the size of a person, leaping out of a small cavernous opening in a rocky mound; it faces the team, mandibles snapping and legs skittering
function drawArthropod(c, x, y, t) {
  const sn = (t % 500) < 250 ? 1 : 0, lg = Math.floor(t / 140) % 2;
  // the rocky mound with the dark opening it leapt from, behind the creature
  drawParts(c, [[0, -13, 28, 13, '#7a3a28'], [3, -16, 20, 4, '#8e4630'], [8, -10, 12, 10, '#140a18'], [9, -16, 8, 2, '#c98462', 1]], x + 34, y, 1);
  const body = '#5a3a52', dark = '#2e1c2c', ridge = '#b080a0', pale = '#e8dcc0';
  const P = [];
  for (let i = 0; i < 3; i++) { const lx = 16 + i * 8, sw = lg ? 1 : 0; P.push([lx + sw, -12, 2, 12, dark], [lx - 2 + sw, -14, 4, 2, dark], [lx - 2 + sw, -2, 4, 2, dark]); }   // jointed legs
  P.push([18, -27, 17, 15, body], [35, -25, 15, 13, '#4a2e44'], [20, -28, 13, 2, ridge, 1], [20, -23, 13, 1, ridge, 1], [20, -18, 13, 1, ridge, 1], [37, -22, 11, 1, ridge, 1], [37, -17, 11, 1, ridge, 1]);   // thorax and abdomen with pale ridges
  P.push([7, -27, 12, 13, body], [9, -24, 3, 3, '#ffd45a', 1], [15, -24, 3, 3, '#ffd45a', 1], [10, -25, 1, 1, '#140a18', 1], [16, -25, 1, 1, '#140a18', 1]);   // head with glowing eyes
  P.push([2 - sn, -19, 6, 2, pale], [2 - sn, -14, 6, 2, pale], [5, -33 - sn, 1, 6, dark, 1], [12, -35 - sn, 1, 8, dark, 1]);   // mandibles and feelers
  P.push([-4, -25 + sn, 13, 2, dark], [-6, -23 + sn, 3, 2, dark, 1], [-3, -17, 11, 2, dark], [-5, -15, 3, 2, dark, 1]);       // serrated front limbs
  drawParts(c, P, x + 6, y, 1);
}
// a desert rose with a crystal base: fat pale leaves on the ground, violet crystals rising from the middle, and a pink flower on top
function drawCrystalRose(c, x, y, t) {
  const sp = Math.sin(t / 260);
  drawParts(c, [[0, -4, 7, 4, '#86a864'], [14, -5, 8, 5, '#86a864'], [4, -7, 8, 6, '#9ab874'], [10, -7, 8, 6, '#9ab874'], [2, -3, 18, 3, '#6f9a52', 1]], x, y, 1);
  drawParts(c, [[6, -16, 3, 14, '#b98aff'], [10, -22, 4, 20, '#d0aaff'], [15, -13, 3, 11, '#b98aff'], [3, -9, 3, 7, '#8b6bb8'], [11, -21, 1, 18, '#efe0ff', 1], [7, -15, 1, 11, '#efe0ff', 1]], x, y, 1);
  drawParts(c, [[7, -25, 12, 5, '#e07aa0'], [9, -28, 8, 4, '#f09ab8'], [11, -27, 4, 1, '#fff0f5', 1], [12, -24, 2, 2, '#f2d27a', 1]], x, y, 1);
  if (sp > 0.4) { R(c, x + 4, y - 18, 1, 1, '#ffffff'); R(c, x + 16, y - 20, 1, 1, '#ffffff'); }
  if (sp < -0.4) { R(c, x + 12, y - 30, 1, 1, '#ffffff'); R(c, x + 18, y - 10, 1, 1, '#ffffff'); }
}

// =====================================================================
// THE BATH HOUSE: a calm courtyard of warm stone and teal tile, a still pool, and a great deal of greenery
// =====================================================================
const BATH = { pool: [26, 100, 268, 66] };   // x, y, width, height of the water
let BATH_BG = null;
function paintBathBG() {
  const [cv, c] = makeCanvas(W, H);
  // back wall: warm plaster with a teal tile band along the bottom
  R(c, 0, 0, W, 92, '#d8c4a0');
  for (let y = 0; y < 60; y += 6) R(c, 0, y + 5, W, 1, '#cbb690');
  R(c, 0, 62, W, 30, '#2f7a73');
  for (let x = 0; x < W; x += 10) for (let y = 62; y < 92; y += 10) { const alt = ((x / 10 + y / 10) % 2) === 0; R(c, x, y, 10, 10, alt ? '#2f7a73' : '#3b9088'); R(c, x + 4, y + 4, 2, 2, alt ? '#7fd0c4' : '#efe4c8'); }
  R(c, 0, 60, W, 2, '#efe4c8'); R(c, 0, 92, W, 2, '#1f5a52');
  // three arched openings with the golden evening sky and distant foliage
  for (const ax of [28, 134, 240]) {
    const aw = 52, top = 8;
    for (let y = top; y < 60; y++) {
      const g = Math.min(SKY.length - 1, Math.floor((y - top) / 52 * SKY.length));
      let inset = 0; if (y < top + 14) inset = Math.round(14 - Math.sqrt(Math.max(0, 14 * 14 - (14 - (y - top)) * (14 - (y - top)))));
      R(c, ax + inset, y, aw - inset * 2, 1, SKY[g]);
    }
    for (let i = 0; i < 9; i++) { const lx = ax + 4 + Math.floor(hash(ax + i) * 44); R(c, lx, 44 + Math.floor(hash(ax + i + 50) * 8), 7, 9, '#3f7a44'); R(c, lx + 1, 43 + Math.floor(hash(ax + i + 50) * 8), 4, 3, '#5fa05a'); }
    R(c, ax - 3, 18, 3, 42, '#c0a878'); R(c, ax + aw, 18, 3, 42, '#c0a878'); R(c, ax - 3, 56, aw + 6, 4, '#b89c68');
    for (let y = 0; y < 8; y++) R(c, ax - 3 + y, top + 2 + (7 - y), 1, 1, '#c0a878');
  }
  // a wooden beam across the top, with hanging vines and flowers
  R(c, 0, 0, W, 5, '#7a5230'); R(c, 0, 0, W, 1, '#a8744a'); R(c, 0, 5, W, 1, '#4a2c1c');
  for (let x = 2; x < W; x += 5) {
    const len = 8 + Math.floor(hash(x + 77) * 34), col = ['#4f8a3c', '#5fa05a', '#3f7a44', '#7fba5c'][x % 4];
    R(c, x, 5, 1, len, col);
    for (let k = 6; k < len; k += 5) { R(c, x + (k % 2 ? 1 : -2), 5 + k, 2, 2, col); }
    if (hash(x + 33) < 0.18) { R(c, x - 1, 5 + len, 3, 3, ['#f09ab8', '#f2d27a', '#c9a2ff'][x % 3]); R(c, x, 6 + len, 1, 1, '#fff3cf'); }
  }
  // two hanging lanterns
  for (const lx of [92, 214]) { R(c, lx, 5, 1, 14, '#3b2a2a'); drawParts(c, [[lx - 4, 19, 9, 11, '#e8a33d'], [lx - 2, 21, 5, 7, '#fff3cf', 1], [lx - 3, 17, 7, 2, '#5a3a22']], 0, 0, 1); }
  c.globalAlpha = 0.10; c.fillStyle = '#f7c35e'; for (const lx of [92, 214]) for (let r = 34; r > 6; r -= 7) c.fillRect(lx - r, 24 - r / 2, r * 2, r); c.globalAlpha = 1;
  // plants in clay pots along the wall: ferns and broad leaves
  const fern = (fx, fy, n) => { for (let i = -n; i <= n; i++) { const h = 14 - Math.abs(i) * 2 + (i % 2 ? 1 : 0); for (let s = 0; s < h; s++) { R(c, fx + i * 2 + Math.round(i * s / 6), fy - s, 2, 1, s % 3 ? '#4f8a3c' : '#6fb04c'); } } };
  for (const px of [8, 70, 184, 296]) { drawParts(c, [[px - 6, 82, 13, 10, '#b5593a'], [px - 7, 80, 15, 3, '#c9704a'], [px - 5, 91, 11, 1, '#7a3a2a', 1]], 0, 0, 1); fern(px, 80, 5); }
  // courtyard floor of warm stone all around the pool
  R(c, 0, 94, W, 86, '#c4ae80');
  for (let y = 100; y < 168; y += 12) R(c, 0, y, W, 1, '#b39a6a');
  for (let y = 100, r = 0; y < 168; y += 12, r++) for (let x = (r % 2) * 14; x < W; x += 28) R(c, x, y, 1, 12, '#b39a6a');
  // the pool: a stone rim around still water
  const [px, py, pw, ph] = BATH.pool;
  R(c, px - 10, py - 8, pw + 20, ph + 20, '#b89c68'); R(c, px - 10, py - 8, pw + 20, 3, '#e0c898'); R(c, px - 10, py - 5, pw + 20, 2, '#c8ae78');
  R(c, px - 6, py - 4, pw + 12, ph + 12, '#8a7048');
  R(c, px - 2, py - 2, pw + 4, ph + 4, '#c8ae78');
  for (let y = 0; y < ph; y++) { const k = y / ph; R(c, px, py + y, pw, 1, k < 0.2 ? '#7fd8cc' : k < 0.5 ? '#5cc2bc' : k < 0.8 ? '#3fa5a8' : '#2f8c98'); }
  // checker dither between the water bands
  for (let y = 0; y < ph; y += 1) for (let x = (y % 2); x < pw; x += 2) if (Math.abs(y - ph * 0.2) < 2 || Math.abs(y - ph * 0.5) < 2 || Math.abs(y - ph * 0.8) < 2) R(c, px + x, py + y, 1, 1, '#9fe6dc');
  // stone floor in front of the pool
  R(c, 0, 168, W, 12, '#c4ae80'); R(c, 0, 168, W, 2, '#e0c898');
  for (let x = 0; x < W; x += 20) R(c, x, 170, 1, 10, '#a88c5c'); R(c, 0, 174, W, 1, '#a88c5c'); R(c, 0, 178, W, 1, '#a88c5c');
  // big leaves in the corners of the picture
  // big fronds curling in from the bottom corners of the picture
  const frond = (x0, y0, ang, len) => { for (let s = 0; s < len; s++) { const x = x0 + Math.cos(ang) * s, y = y0 - Math.sin(ang) * s + (s * s) / (len * 3), w = Math.max(1, Math.round(4 * (1 - s / len)) + 1); R(c, x, y, w, w, s % 5 === 0 ? '#6fb04c' : (s % 2 ? '#3f7a44' : '#4f8a3c')); } };
  for (const [bx, dir] of [[6, 1], [314, -1]]) for (const [a, l] of [[0.5, 34], [0.9, 40], [1.3, 36], [0.2, 28], [1.7, 26]]) frond(bx, 176, dir > 0 ? a : Math.PI - a, l);
  BATH_BG = cv;
}
function drawBath(c, t) {
  c.drawImage(BATH_BG, 0, 0);
  const [px, py, pw, ph] = BATH.pool;
  // slow ripples
  for (let i = 0; i < 18; i++) {
    const rx = px + 4 + Math.floor(hash(i + 400) * (pw - 24)), ry = py + 4 + Math.floor(hash(i + 450) * (ph - 8)), ph2 = (t / 1800 + hash(i + 500)) % 1;
    c.globalAlpha = 0.5 * (1 - ph2); const w = 4 + Math.floor(ph2 * 12); R(c, rx - Math.floor(w / 2), ry, w, 1, '#d8fff4'); c.globalAlpha = 1;
  }
  // floating flowers and lily pads, bobbing a little
  const FL = [[60, 118, '#f09ab8'], [110, 140, '#f2d27a'], [168, 112, '#f4ecd8'], [214, 136, '#f09ab8'], [262, 120, '#c9a2ff'], [88, 152, '#f4ecd8'], [236, 154, '#f2d27a']];
  FL.forEach(([fx, fy, col], i) => {
    const bx = Math.round(Math.sin(t / 1700 + i) * 2), by = Math.round(Math.sin(t / 1300 + i * 2) * 1);
    R(c, fx - 5 + bx, fy + 1 + by, 11, 3, '#3f7a44'); R(c, fx - 4 + bx, fy + by, 9, 1, '#5fa05a'); R(c, fx + bx, fy + by, 1, 4, '#2f5a38');
    R(c, fx - 1 + bx, fy - 2 + by, 3, 3, col); R(c, fx + bx, fy - 1 + by, 1, 1, '#fff3cf');
  });
  // steam rising off the water
  for (let i = 0; i < 14; i++) {
    const ph2 = (t / 5200 + hash(i + 600)) % 1, sx = px + 8 + Math.floor(hash(i + 650) * (pw - 20)) + Math.round(Math.sin(t / 900 + i) * 3), sy = py + 6 - ph2 * 60;
    c.globalAlpha = 0.28 * Math.sin(ph2 * Math.PI); R(c, sx, sy, 8, 2, '#ffffff'); R(c, sx + 2, sy - 2, 5, 2, '#ffffff'); c.globalAlpha = 1;
  }
  // golden light drifting across the water
  c.globalAlpha = 0.10; R(c, px, py, pw, 5, '#fff3cf'); c.globalAlpha = 1;
}

// =====================================================================
// THE ALCHEMY LAB: a stone workshop further toward the terminator, where the sun hangs on the horizon and the sky is golden twilight.
// Shelves of bottles and ingredients (herbs, sulfur, ashes, powders, candles), a long work table with glass beakers, a copper Bunsen burner and dishes of powder. (PLACEHOLDER look.)
// =====================================================================
const LAB_SKY = ['#1f1a4a', '#2e2460', '#43307a', '#5e3a88', '#80468c', '#a85690', '#c9688a', '#e47f78', '#f2a066', '#f8c26a', '#fbd98a'];
const LAB = { table: [86, 232], ty: 146, candles: [] };
let LAB_BG = null;
function paintLabBG() {
  const [cv, c] = makeCanvas(W, H);
  LAB.candles = [];
  // back wall: dark violet-brown stone blocks
  R(c, 0, 0, W, 132, '#4a3a58');
  for (let y = 0; y < 132; y += 12) { R(c, 0, y + 11, W, 1, '#3b2d48'); for (let x = (y / 12 % 2) * 14; x < W; x += 28) R(c, x, y, 1, 12, '#3b2d48'); }
  for (let i = 0; i < 70; i++) R(c, Math.floor(hash(i + 800) * W), Math.floor(hash(i + 900) * 128), 3, 1, '#5a4868');
  // three tall arched windows full of twilight: violet overhead, melting into gold at the horizon, with dark ridges and a half-set sun
  for (const ax of [22, 134, 246]) {
    const aw = 52, top = 8, bot = 74;
    for (let y = top; y < bot; y++) {
      const g = Math.min(LAB_SKY.length - 1, Math.floor((y - top) / (bot - top) * LAB_SKY.length));
      let inset = 0; if (y < top + 14) inset = Math.round(14 - Math.sqrt(Math.max(0, 14 * 14 - (14 - (y - top)) * (14 - (y - top)))));
      R(c, ax + inset, y, aw - inset * 2, 1, LAB_SKY[g]);
    }
    if (ax === 134) { c.save(); c.beginPath(); c.rect(ax, 44, aw, 20); c.clip(); R(c, ax + 14, 50, 24, 20, '#fde7a0'); R(c, ax + 17, 47, 18, 4, '#fde7a0'); R(c, ax + 20, 55, 12, 10, '#fff6d8'); c.restore(); }
    // far dark ridges
    for (let x = 0; x < aw; x++) { const h = 5 + Math.floor(hash(ax + x * 3) * 3) + Math.round(Math.sin((x + ax) / 7) * 3); R(c, ax + x, bot - h, 1, h, '#3a2a58'); R(c, ax + x, bot - h, 1, 1, '#5a3a70'); }
    R(c, ax - 3, 18, 3, bot - 14, '#6a5878'); R(c, ax + aw, 18, 3, bot - 14, '#6a5878'); R(c, ax - 4, bot - 2, aw + 8, 4, '#5a4868');
    for (let y = 0; y < 8; y++) R(c, ax - 3 + y, top + 2 + (7 - y), 1, 1, '#6a5878');
    R(c, ax + aw / 2 - 1, top + 10, 2, bot - top - 10, '#6a5878'); R(c, ax, 42, aw, 2, '#6a5878');
  }
  // twilight light spilling across the wall
  c.globalAlpha = 0.07; R(c, 0, 0, W, 132, '#ff9a5a'); c.globalAlpha = 1;
  // wooden beam with hanging bundles of herbs
  R(c, 0, 0, W, 5, '#5a3a28'); R(c, 0, 0, W, 1, '#7a5238'); R(c, 0, 5, W, 1, '#2e1c14');
  for (const hx of [60, 112, 200, 300]) { R(c, hx, 5, 1, 12, '#3b2a2a'); R(c, hx - 3, 17, 7, 11, '#6a8a4a'); R(c, hx - 1, 17, 3, 9, '#8aaa5a'); R(c, hx - 2, 27, 5, 2, '#4a6a32'); }
  // two shelves of glowing bottles across the wall
  for (const sy of [96, 120]) {
    R(c, 0, sy, W, 3, '#7a5230'); R(c, 0, sy, W, 1, '#a8744a'); R(c, 0, sy + 3, W, 1, '#2e1c14');
    const cols = ['#6fe0c8', '#b98aff', '#f2d27a', '#e8806a', '#8fd86a', '#7ab8ff'];
    for (let i = 0, x = 6; x < W - 8; i++, x += 17) {
      const col = cols[(i + (sy > 100 ? 3 : 0)) % cols.length], h = 9 + (i * 5 + sy) % 4 * 2;
      const kind = (i + (sy > 100 ? 2 : 0)) % 7;   // a mix of bottles and ingredients
      const jar = (fill, parts) => drawParts(c, [[x, sy - 12, 10, 12, '#cfe0dc'], [x + 1, sy - 11, 8, 10, '#1f2c34', 1], [x + 1, sy - 11, 8, 3, fill, 1], [x + 1, sy - 8, 8, 7, fill, 1], [x + 2, sy - 14, 6, 2, '#8a5a34'], [x + 1, sy - 10, 1, 8, '#ffffff66', 1]].concat(parts || []), 0, 0, 1);
      if (kind === 0 || kind === 3 || kind === 6) drawParts(c, [[x, sy - h, 8, h, col], [x + 2, sy - h - 3, 4, 3, '#cdbfa0'], [x + 1, sy - h + 2, 2, h - 6, '#ffffff66', 1]], 0, 0, 1);
      else if (kind === 1) jar('#6a8a3a', [[x + 3, sy - 14, 1, 8, '#9ac05a', 1], [x + 6, sy - 13, 1, 7, '#9ac05a', 1], [x + 4, sy - 12, 2, 2, '#b8d86a', 1]]);   // dried herbs
      else if (kind === 2) jar('#e6c23a', [[x + 2, sy - 6, 3, 2, '#fbe58a', 1], [x + 6, sy - 4, 2, 2, '#c29a22', 1]]);                             // sulfur
      else if (kind === 4 && !(x > 140 && x < 200)) { drawParts(c, [[x, sy - 9, 4, 9, '#efe4c8'], [x + 6, sy - 6, 4, 6, '#e0d2b0']], 0, 0, 1); LAB.candles.push([x + 2, sy - 10], [x + 8, sy - 7]); }   // candles (flames drawn live)
      else jar(kind === 5 ? '#6e6a78' : '#e8e0f0', [[x + 3, sy - 7, 4, 1, '#ffffff55', 1]]);                                                       // ashes, powder
    }
  }
  // stone floor in planks, darker toward the back
  R(c, 0, 132, W, 48, '#5a4a5e'); R(c, 0, 132, W, 2, '#7a6a7c');
  for (let y = 138; y < H; y += 9) R(c, 0, y, W, 1, '#4a3a4e');
  for (let y = 138, r = 0; y < H; y += 9, r++) for (let x = (r % 2) * 20; x < W; x += 40) R(c, x, y, 1, 9, '#4a3a4e');
  // a chalk circle with runes on the floor, in front of the table
  c.globalAlpha = 0.5;
  for (let a = 0; a < 64; a++) { const th = a / 64 * Math.PI * 2; R(c, 160 + Math.cos(th) * 52, 166 + Math.sin(th) * 9, 1, 1, '#e8e0f0'); R(c, 160 + Math.cos(th) * 44, 166 + Math.sin(th) * 7, 1, 1, '#e8e0f0'); }
  for (let a = 0; a < 8; a++) { const th = a / 8 * Math.PI * 2 + 0.2; R(c, 160 + Math.cos(th) * 48, 166 + Math.sin(th) * 8 - 1, 2, 2, '#cfc0ff'); }
  c.globalAlpha = 1;
  // the long work table
  const [tx0, tx1] = LAB.table;
  R(c, tx0, LAB.ty, tx1 - tx0, 6, '#8a5a34'); R(c, tx0, LAB.ty, tx1 - tx0, 1, '#b8844f'); R(c, tx0, LAB.ty + 6, tx1 - tx0, 1, '#3a2418');
  R(c, tx0 + 4, LAB.ty + 6, 5, 20, '#6a4226'); R(c, tx1 - 9, LAB.ty + 6, 5, 20, '#6a4226'); R(c, tx0 + 4, LAB.ty + 16, tx1 - tx0 - 8, 3, '#5a3a22');
  LAB_BG = cv;
}
// the lab, alive: beakers and dishes on the table, a Bunsen burner flame under a bubbling beaker, candle flames and drifting motes
function drawLab(c, t) {
  c.drawImage(LAB_BG, 0, 0);
  const [tx0] = LAB.table, ty = LAB.ty;
  const glass = '#d6e4e0', pot = '#c9a47a';
  const beaker = (x, col, h) => drawParts(c, [[0, -h, 9, h, glass], [-1, -h - 1, 11, 1, '#eef6f2'], [1, -h + 3, 7, h - 4, col, 1], [1, -h + 2, 1, h - 4, '#ffffff', 1]], x, ty, 1);
  const dish = (x, col) => drawParts(c, [[0, -4, 12, 4, pot], [1, -5, 10, 1, '#e3c8a0'], [2, -6, 8, 2, col, 1], [3, -7, 3, 1, col, 1], [1, -3, 10, 1, '#a8845a', 1]], x, ty, 1);
  const glow = 0.5 + 0.5 * Math.sin(t / 500);
  glowAt(c, tx0 + 14, ty - 10, 14, 10, '#6fe0c8', 0.08 + glow * 0.08);
  // glass beakers, flasks and small ceramic dishes of powder across the table
  beaker(tx0 + 6, '#6fe0c8', 13);
  dish(tx0 + 20, '#c2553f');
  dish(tx0 + 35, '#f2d27a');
  drawParts(c, [[0, -9, 3, 9, glass], [-3, -3, 9, 3, glass], [0, -6, 3, 6, '#b98aff', 1], [-2, -2, 5, 2, '#b98aff', 1]], tx0 + 56, ty, 1);   // a flask
  // a copper Bunsen burner under a glass beaker on a little wire stand
  const bx = tx0 + 70;
  R(c, bx - 5, ty - 21, 21, 3, '#8a7a84'); R(c, bx - 5, ty - 21, 21, 1, '#b0a0aa'); R(c, bx - 5, ty - 21, 2, 21, '#7a6a74'); R(c, bx + 14, ty - 21, 2, 21, '#7a6a74');
  drawParts(c, [[0, -2, 11, 2, '#b8683a'], [3, -12, 5, 10, '#c97a44'], [2, -14, 7, 2, '#d98a54'], [4, -7, 2, 2, '#7a3a22', 1], [4, -11, 1, 8, '#f0b080', 1]], bx, ty, 1);
  const fl = Math.floor(t / 110) % 3, fh = 4 + fl;
  glowAt(c, bx + 6, ty - 18, 16, 10, '#ff9a4a', 0.10);
  R(c, bx + 4, ty - 14 - fh, 3, fh, '#f08a3c'); R(c, bx + 5, ty - 14 - fh + 1, 1, fh - 1, '#ffd45a'); R(c, bx + 4, ty - 16, 3, 2, '#6aa8ff');
  drawParts(c, [[0, -11, 10, 11, glass], [-1, -12, 12, 1, '#eef6f2'], [1, -7, 8, 6, '#e8806a', 1], [1, -10, 1, 8, '#ffffff', 1]], bx + 1, ty - 20, 1);
  for (let i = 0; i < 3; i++) { const ph = (t / 800 + i / 3) % 1; c.globalAlpha = 1 - ph; R(c, bx + 4 + i * 2, ty - 28 - ph * 8, 1, 1, '#ffd9c8'); } c.globalAlpha = 1;
  dish(tx0 + 94, '#f4efe8');
  drawParts(c, [[0, -7, 12, 7, glass], [4, -10, 4, 3, glass], [1, -5, 10, 4, '#8fd86a', 1], [2, -5, 2, 2, '#ffffff', 1]], tx0 + 111, ty, 1);   // a flask
  dish(tx0 + 128, '#6e6a78');
  // candle flames on the shelves
  for (const [cx2, cy2] of LAB.candles) { const f = Math.floor(t / 150 + cx2) % 2; R(c, cx2, cy2 - 2 - f, 1, 2 + f, '#ffd45a'); R(c, cx2, cy2 - 1, 1, 1, '#fff3c0'); glowAt(c, cx2, cy2 - 2, 6, 5, '#ffcf6a', 0.07); }
  // drifting motes of glowing dust
  for (let i = 0; i < 16; i++) { const ph = (t / 7000 + hash(i + 70)) % 1; c.globalAlpha = Math.sin(ph * Math.PI) * 0.9; R(c, 20 + hash(i + 80) * 280 + Math.sin(t / 900 + i) * 4, 130 - ph * 90, 1, 1, i % 3 ? '#f8e8a0' : '#b8a0ff'); }
  c.globalAlpha = 1;
}
// a soft glow: a few stacked ellipses, each a little fainter, so the light has no hard edge
function glowAt(c, x, y, rx, ry, col, a) {
  c.fillStyle = col;
  for (let s = 1; s >= 0.4; s -= 0.2) { c.globalAlpha = a * 0.6; for (let dy = -Math.round(ry * s); dy <= Math.round(ry * s); dy++) { const hw = Math.round(rx * s * Math.sqrt(1 - (dy / (ry * s)) ** 2)); c.fillRect(Math.round(x) - hw, Math.round(y) + dy, hw * 2 + 1, 1); } }
  c.globalAlpha = 1;
}

// =====================================================================
// THE GREAT HALL LIBRARY: a very old, well kept hall in the center of Seneo. Tall wooden shelves on two levels (a gallery with a rail),
// beams of low golden sun, long reading tables with green lamps, and a dark arch to the archive underground. (PLACEHOLDER look.)
// =====================================================================
let LIB_BG = null;
function paintLibBG() {
  const [cv, c] = makeCanvas(W, H);
  const BK = ['#c2553f', '#2d7a5c', '#e8a33d', '#8b6bb8', '#d8c79a', '#4a7ab8', '#a8463a', '#1F5A45', '#efe3c6'];
  // back wall: dark wood behind the shelves
  R(c, 0, 0, W, 140, '#6a5040');
  // one bay of shelves: x, y, width, height, number of rows
  const bay = (bx, by, bw, bh, rows) => {
    R(c, bx, by, bw, bh, '#4a3226');
    const rh = Math.floor(bh / rows);
    for (let r = 0; r < rows; r++) {
      const sy = by + r * rh + rh - 2;
      for (let x = bx + 2, i = 0; x < bx + bw - 3; i++) {
        const w = 2 + Math.floor(hash(bx * 7 + r * 31 + i) * 3), h = rh - 5 - Math.floor(hash(bx + r * 13 + i * 5) * 5);
        if (hash(bx + r * 3 + i * 11) < 0.07) { x += 3; continue; }   // a gap
        R(c, x, sy - h, w, h, BK[Math.floor(hash(bx * 3 + r * 17 + i * 7) * BK.length)]); R(c, x, sy - h, 1, h, '#ffffff22');
        x += w;
      }
      R(c, bx, sy, bw, 2, '#7a5230'); R(c, bx, sy, bw, 1, '#a8744a');
    }
    R(c, bx, by, 2, bh, '#7a5230'); R(c, bx + bw - 2, by, 2, bh, '#7a5230'); R(c, bx, by, bw, 2, '#8a5a34');
  };
  // upper gallery, then the ground level (with a gap on the right for the arch to the archive)
  for (let bx = 4; bx < 316; bx += 50) bay(bx, 14, 44, 50, 4);
  for (let bx = 4; bx < 316; bx += 50) if (bx < 230 || bx > 290) bay(bx, 76, 44, 58, 4);
  // pillars of pale stone between the bays
  for (let px = 0; px < W; px += 50) { R(c, px - 2, 8, 5, 128, '#e6d8b8'); R(c, px + 1, 8, 2, 128, '#cbbd9c'); R(c, px - 4, 8, 9, 4, '#efe4c8'); R(c, px - 4, 132, 9, 4, '#efe4c8'); }
  // the gallery: a floor beam and a railing with posts
  R(c, 0, 64, W, 10, '#7a5230'); R(c, 0, 64, W, 1, '#a8744a'); R(c, 0, 73, W, 1, '#2e1c14');
  for (let x = 2; x < W; x += 6) R(c, x, 58, 1, 6, '#5a3a22');
  R(c, 0, 57, W, 2, '#8a5a34');
  R(c, 0, 8, W, 6, '#5a3a28'); R(c, 0, 8, W, 1, '#8a5a34');
  // the arch down to the archive, on the right
  R(c, 230, 76, 54, 58, '#2e2430'); R(c, 228, 74, 58, 4, '#efe4c8');
  for (let y = 0; y < 22; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 22 * 22 - (22 - y) * (22 - y)))); R(c, 257 - hw, 78 + y, hw * 2, 1, '#0e0a14'); }
  R(c, 235, 100, 44, 34, '#0e0a14');
  for (let i = 0; i < 5; i++) R(c, 239 + i * 2, 118 + i * 3, 36 - i * 4, 3, ['#4a3a4e', '#3a2c3e', '#2c2030', '#22182a', '#18101e'][i]);   // steps going down
  R(c, 228, 130, 58, 6, '#efe4c8'); R(c, 228, 130, 58, 1, '#fff6df');
  // floor: pale stone tiles and a long red rug
  R(c, 0, 136, W, 44, '#b8a688'); R(c, 0, 136, W, 2, '#d8c8a8');
  for (let y = 138, r = 0; y < H; y += 8, r++) for (let x = (r % 2) * 12; x < W; x += 24) { R(c, x, y, 12, 8, '#a89678'); }
  R(c, 36, 150, 248, 22, '#7a2f3a'); R(c, 36, 150, 248, 2, '#a8505a'); R(c, 36, 170, 248, 2, '#5a1f2a');
  for (let x = 40; x < 280; x += 12) R(c, x, 158, 4, 4, '#e8a33d');
  // two long reading tables with open books, a scroll and a green-shaded lamp
  for (const tx of [52, 176]) {
    R(c, tx, 146, 92, 6, '#8a5a34'); R(c, tx, 146, 92, 1, '#b8844f'); R(c, tx, 152, 92, 1, '#3a2418');
    R(c, tx + 4, 152, 5, 14, '#6a4226'); R(c, tx + 83, 152, 5, 14, '#6a4226');
    for (let i = 0; i < 3; i++) { const bx = tx + 8 + i * 28; drawParts(c, [[0, -3, 9, 3, '#efe3c6'], [4, -3, 1, 3, '#cdbfa0', 1], [1, -4, 7, 1, '#fff6df', 1]], bx, 146, 1); }
    drawParts(c, [[0, -3, 8, 2, '#d8c79a'], [-1, -4, 2, 4, '#c2a96a'], [7, -4, 2, 4, '#c2a96a']], tx + 62, 146, 1);   // a scroll
    drawParts(c, [[0, -3, 5, 3, '#4a3a2a'], [1, -10, 3, 7, '#8a6a3a'], [-1, -15, 7, 5, '#1F5A45'], [0, -14, 5, 1, '#7fe0b0', 1]], tx + 40, 146, 1);   // a lamp
  }
  // a ladder against the shelves on the left
  R(c, 8, 82, 2, 54, '#9a6a40'); R(c, 18, 82, 2, 54, '#9a6a40'); for (let y = 86; y < 134; y += 8) R(c, 8, y, 12, 2, '#9a6a40');
  LIB_BG = cv;
}
function drawLib(c, t) {
  c.drawImage(LIB_BG, 0, 0);
  // fade the books back so the research nodes stand out, then draw the paths between the nodes
  c.globalAlpha = 0.68; R(c, 0, 0, W, H, '#1d1610'); c.globalAlpha = 1;
  for (const n of TECH) {
    const par = n.needs && TECH.find(x => x.id === n.needs); if (!par) continue;
    const lit = !!(S.tech && S.tech[par.id]);
    c.strokeStyle = lit ? '#e8a33d' : '#6a5a48'; c.lineWidth = 2; c.setLineDash(lit ? [] : [3, 3]);
    c.beginPath(); c.moveTo(par.x, par.y); c.lineTo(n.x, n.y); c.stroke();
  }
  c.setLineDash([]);
  // beams of low golden sun, drifting a little
  c.save();
  for (const [bx, w] of [[70, 20], [150, 26], [225, 18]]) {
    const sway = Math.sin(t / 3000 + bx) * 3;
    c.globalAlpha = 0.10; c.fillStyle = '#ffe49a';
    c.beginPath(); c.moveTo(bx + sway, 12); c.lineTo(bx + w + sway, 12); c.lineTo(bx + w + 40 + sway, 150); c.lineTo(bx + 30 + sway, 150); c.closePath(); c.fill();
  }
  c.restore(); c.globalAlpha = 1;
  // lamp glows
  for (const tx of [52, 176]) glowAt(c, tx + 43, 134, 16, 12, '#8fe8b8', 0.07 + 0.03 * Math.sin(t / 700 + tx));
  // dust motes in the light
  for (let i = 0; i < 26; i++) { const ph = (t / 9000 + hash(i + 400)) % 1; c.globalAlpha = Math.sin(ph * Math.PI) * 0.8; R(c, 20 + hash(i + 410) * 280 + Math.sin(t / 1100 + i) * 5, 30 + ph * 110, 1, 1, '#fff3c0'); }
  c.globalAlpha = 1;
}

// =====================================================================
// THE CINNABAR MINE: deep underground in Rel'kalar. Dark volcanic rock, veins of red cinnabar, lava tubes used as tunnels (glowing orange),
// a rail with a cart and small Dwarf miners swinging picks. (PLACEHOLDER look.)
// =====================================================================
let MINE_BG = null;
function paintMineBG() {
  const [cv, c] = makeCanvas(W, H);
  R(c, 0, 0, W, H, '#241c26');
  // rough rock texture: patches of lighter and darker stone
  for (let i = 0; i < 260; i++) { const x = Math.floor(hash(i + 900) * W), y = Math.floor(hash(i + 1300) * 140), w = 3 + Math.floor(hash(i + 1700) * 9), h = 2 + Math.floor(hash(i + 2100) * 5); R(c, x, y, w, h, hash(i + 2500) < 0.5 ? '#2e2431' : '#1b151d'); }
  // lava tubes: round tunnels into the wall with an orange glow inside
  for (const [tx, ty, r] of [[58, 70, 22], [172, 60, 18], [268, 76, 24]]) {
    for (let y = -r; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y)); R(c, tx - hw - 2, ty + y, hw * 2 + 4, 1, '#14101a'); }
    for (let y = -r + 3; y <= r - 3; y++) { const hw = Math.round(Math.sqrt((r - 3) * (r - 3) - y * y)); R(c, tx - hw, ty + y, hw * 2, 1, y > r * 0.45 ? '#e8742a' : y > r * 0.2 ? '#b3401f' : '#1c1420'); }
    R(c, tx - r + 8, ty + r - 5, (r - 8) * 2, 2, '#ffd27a');
  }
  // veins of cinnabar crystal in the rock
  const vein = (x, y, n, s) => { for (let i = 0; i < n; i++) { const vx = x + i * s + Math.floor(hash(x + i) * 3), vy = y + Math.floor(Math.sin(i * 1.3) * 5); R(c, vx, vy, 4, 3, '#b8321f'); R(c, vx + 1, vy, 2, 1, '#e8573f'); R(c, vx, vy + 2, 4, 1, '#7a1f16'); } };
  vein(6, 26, 8, 5); vein(100, 24, 9, 5); vein(210, 34, 7, 5); vein(120, 108, 8, 4); vein(14, 112, 6, 5);
  // ground: dark basalt with a rail track
  R(c, 0, 138, W, 42, '#1b151d'); R(c, 0, 138, W, 2, '#3a2c3e');
  R(c, 0, 158, W, 2, '#6a5a48'); for (let x = 0; x < W; x += 10) R(c, x, 159, 4, 4, '#4a3426');
  R(c, 0, 156, W, 1, '#a89a84');
  // a cart full of red ore
  drawParts(c, [[0, -12, 22, 9, '#5a4a52'], [0, -12, 22, 2, '#8a7a82', 1], [2, -15, 5, 4, '#b8321f'], [8, -16, 6, 5, '#e8573f'], [15, -14, 4, 3, '#b8321f'], [3, -3, 5, 4, '#2a2030'], [14, -3, 5, 4, '#2a2030']], 218, 158, 1);
  // stalactite-like points at the top
  for (let x = 4; x < W; x += 14) { const h = 4 + Math.floor(hash(x + 77) * 8); for (let y = 0; y < h; y++) R(c, x + Math.floor(y / 3), y, Math.max(1, 5 - y), 1, '#14101a'); }
  MINE_BG = cv;
}
function drawMine(c, t) {
  c.drawImage(MINE_BG, 0, 0);
  // lava glow flickering from the tubes
  for (const [tx, ty] of [[58, 70], [172, 60], [268, 76]]) glowAt(c, tx, ty + 6, 34, 28, '#ff9a4a', 0.10 + 0.04 * Math.sin(t / 400 + tx));
  // hanging lanterns
  for (const lx of [110, 224]) { R(c, lx, 0, 1, 20, '#5a4a40'); drawParts(c, [[-2, 0, 5, 6, '#c9a050'], [-1, 1, 3, 4, '#ffe49a']], lx, 20, 1); glowAt(c, lx, 23, 18, 14, '#ffe49a', 0.07 + 0.02 * Math.sin(t / 300 + lx)); }
  // Dwarf miners swinging picks at the wall
  for (const [mx, ph] of [[96, 0], [146, 1.6], [200, 3.1]]) {
    const sw = Math.sin(t / 260 + ph), arm = sw > 0 ? -1 : 1;
    drawParts(c, [[-4, -14, 8, 8, '#6a4a3a'], [-3, -19, 6, 5, '#c0906c'], [-3, -17, 6, 4, '#4a3a3a', 1], [-4, -20, 8, 2, '#8a8a92'], [-3, -6, 3, 6, '#3a2a22'], [1, -6, 3, 6, '#3a2a22']], mx, 158, 1);
    const px = mx + 4 + arm * 3, py = 158 - 16 - sw * 4;
    R(c, mx + 3, 158 - 12, 4, 2, '#c0906c'); R(c, px, py, 1, 14, '#7a5230'); R(c, px - 3, py, 7, 2, '#a8aab4');
  }
  // drifting dust and sparks
  for (let i = 0; i < 18; i++) { const ph = (t / 7000 + hash(i + 600)) % 1; c.globalAlpha = Math.sin(ph * Math.PI) * 0.7; R(c, 10 + hash(i + 610) * 300 + Math.sin(t / 900 + i) * 4, 130 - ph * 110, 1, 1, i % 3 ? '#ffb070' : '#d8c8c0'); }
  c.globalAlpha = 1;
}
