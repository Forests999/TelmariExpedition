// ---------- art: pixel-art drawing (scenes, characters, icons) ----------
// Everything is drawn on a small 320x180 canvas and scaled up with crisp pixels.
const W = 320, H = 180;
const INK = '#140d20';

function hash(n) { n = Math.imul(n | 0, 374761393) + 668265263; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
function makeCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; return [cv, c]; }

// Skies, the sun, palettes and the other painting helpers are in paint.js (see ART_STYLE.md).

// ---- Drawing a figure from rectangles: [x, y, w, h, color, flag] relative to the feet (bottom-center) ----
// flag: none = part of the outlined silhouette, 1 = detail (no outline), 2 = gets its own outline on top of earlier parts.
// k = size (1 = full size; 0.7 draws a smaller figure). Edges are scaled, not sizes, so neighbouring parts never leave gaps.
// o (optional): { ink: outline color (scenery props use a soft dark brown instead of the character INK), flat: true = no shading }
// Every outlined part is shaded automatically (ART_STYLE.md): a warm lit edge on the side the light comes from (LIGHT_X),
// a cool shaded edge on the other side and along the bottom, and a little light on top.
// People (drawChar, the trader, extras) always pass { ink: INK } so they stand out; everything else gets the softer PROP_INK.
const PROP_INK = '#2e1a24';
function drawParts(c, parts, x, y, face, k, o) {
  x = Math.round(x); y = Math.round(y); k = k || 1;
  const ink = (o && o.ink) || PROP_INK, flat = o && o.flat;
  const geo = p => {
    if (k === 1) return [p[0], p[1], p[2], p[3]];
    const x0 = Math.round(p[0] * k), x1 = Math.round((p[0] + p[2]) * k), y0 = Math.round(p[1] * k), y1 = Math.round((p[1] + p[3]) * k);
    return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
  };
  const G = parts.map(geo);
  const fx = g => face > 0 ? g[0] : -(g[0] + g[2]);
  c.fillStyle = ink;
  parts.forEach((p, i) => { const g = G[i]; if (!p[5]) c.fillRect(x + fx(g) - 1, y + g[1] - 1, g[2] + 2, g[3] + 2); });
  parts.forEach((p, i) => {
    const g = G[i], px = x + fx(g), py = y + g[1];
    if (p[5] === 2) { c.fillStyle = ink; c.fillRect(px - 1, py - 1, g[2] + 2, g[3] + 2); }
    c.fillStyle = p[4]; c.fillRect(px, py, g[2], g[3]);
    if (flat || p[5] === 1 || p[4].length !== 7 || g[2] < 3 || g[3] < 3) return;
    const [dk, lt, dk2] = shadesOf(p[4]), litX = LIGHT_X > 0 ? px + g[2] - 1 : px, shX = LIGHT_X > 0 ? px : px + g[2] - 1;
    c.fillStyle = lt; c.fillRect(px, py, g[2], 1); c.fillRect(litX, py, 1, g[3] - 1);
    c.fillStyle = dk; c.fillRect(shX, py + 1, 1, g[3] - 1); c.fillRect(px, py + g[3] - 1, g[2], 1);
    if (g[2] >= 6 && g[3] >= 6) { c.fillStyle = dk2; c.fillRect(shX, py + g[3] - 1, 1, 1); }
  });
}

// ---- Rectangle-built background extras (the party itself is drawn from PIX below) ----
// Seneo clothing: a collarless, loose, single-piece pull tunic to about the knees, tailored with personal touches,
// with flowers or greenery tucked into hair, pockets or pinned on.
const LOOKS = {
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
// ---- Hand-drawn character sprites in the new style (ART_STYLE.md) ----
// Each layer is a small grid of letters (x, y = its top-left corner relative to the feet; '.' = empty), and `pal` says
// which color each letter is. Layers are stacked in order; a layer with `sep` darkens the pixel just left of it (to separate
// an arm from the body). The dark outline is added automatically. Shading is baked in: light from the front and above,
// shadows cool, highlights warm. Characters with a PIX entry are drawn from it instead of LOOKS.
// Shared poses for every PIX character: frame 0 = standing (both feet down, legs together). Walking uses frames 1 to 4:
// 1 back leg lifted, 2 legs apart, 3 front leg lifted, 4 legs apart (callers pass 1 + step % 4).
// The body is a pixel lower when the legs are apart, and the arm opposite the lifted leg swings up.
function pixWalk(f) { if (!f) return { b: 0, liftA: 0, liftB: 0, apart: 0 }; const fr = (f - 1) & 3, b = fr & 1; return { b, liftA: fr === 0 ? 2 : 0, liftB: fr === 2 ? 2 : 0, apart: b }; }
// a leg starting at row y (under the body) whose shoe sits on the ground, or `lift` pixels higher (the leg gets shorter)
function pixLeg(x, y, pants, shoes, lift) { return { x, y, rows: pants.slice(lift).concat(shoes) }; }
function pixArm(x, y, sleeve, n, hand, up) { return { x, y, rows: Array(n - up).fill(sleeve).concat([hand]) }; }
const PIX = {
  johr: {
    pal: {
      S: '#f6e0d0', s: '#e0bfae', k: '#b88e8c', e: '#d8ac9c', m: '#b06460', E: '#2a1e30', w: '#f4f0ec',
      H: '#a2723f', h: '#7a5230', j: '#4e3224', P: '#f6a6c2', p: '#c85a80', C: '#fff3cf', F: '#5a4cb8', f: '#2e2878', y: '#f2c84a',
      T: '#86c8b0', t: '#5f9e8a', u: '#467c72', v: '#2e525a', c: '#9ff0e0', d: '#a8dcc8', L: '#9ad870', l: '#4f8a4a',
      G: '#f4c058', g: '#b8762a', A: '#b07c50', a: '#7a5030', z: '#4e2e1e', X: '#86583a', x: '#4a2c1c', N: '#7a5a48', n: '#54403a',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      // Chunky front view after the owner's later references (char-ref5, char-ref6): a big square head (10 of 23 rows),
      // simple flat shapes, dark eyes two pixels tall. The face sits a little toward the way he walks (right; mirrored for left).
      const eye = bl ? 'k' : 'E';
      const arm = (c, up) => Array(5 - up).fill(c).concat(['sS']);
      return [
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),                                    // legs (trousers, shoes): they lift and spread as he steps
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: [                                                                          // pull tunic to the knee: a collarless neckline,
          'utSSTT',                                                                                            // the satchel strap across the chest,
          'uttTaT',                                                                                            // a belt with a gold buckle, a gold hem
          'uttaTT',
          'utaTTT',
          'aaAGAa',
          'utTTTT',
          'uttTuT',
          'gGCGCg'] },
        { x: -5, y: -13 + b, rows: arm('ut', liftB ? 1 : 0) },                                                // arms, swinging opposite the legs
        { x: 3, y: -13 + b, rows: arm('tT', liftA ? 1 : 0) },
        { x: -6 - apart, y: -9 + b, rows: ['.L.', 'lLP', 'AGa', 'aaz'] },                                     // satchel with herbs at the hip, bouncing along
        { x: -5, y: -23 + b, rows: [                                                                          // a big square head: hair on top and at the back,
          '..jhhhhj..',                                                                                        // bangs, the ear on the back side, two dark eyes
          '.jhHHHHHj.',
          'jhHHHHHHHh',
          'jhHhHHHhHh',
          'jhhShhhShh',
          'jhsSSSSSSS',
          'jesS' + eye + 'SS' + eye + 'S',
          'jesS' + eye + 'SS' + eye + 'S',
          '.ksSSSSSSs',
          '..kssssss.'] },
        { x: -6, y: -20 + b, rows: ['Ff', 'fy'] },                                                             // a small dark purple-blue flower in the hair
      ];
    },
  },
  // Ashala: Solian human woman (darker skin), cartographer. Black hair in a bun with a pencil stuck in it, falling over
  // the back shoulder; a purple pull tunic with a pink-dotted gold hem, a flower pinned on, a map tube on her back.
  ashala: {
    pal: {
      S: '#b47c52', s: '#98643e', k: '#74482e', E: '#1a1018',
      H: '#4a3448', h: '#2a1a28', j: '#160c16', y: '#f2c84a', Y: '#c08a2a',
      T: '#8e86d6', t: '#6a62b8', u: '#524a9a', W: '#f7f0d8', w: '#e8a33d',
      a: '#3a3270', A: '#5a4e9a', G: '#f2d27a', g: '#c89a3a', C: '#e87a9a',
      M: '#e8d8a8', o: '#b8a070', B: '#8a5a34',
      N: '#5a4a68', n: '#3e3250', X: '#7a4a2a', x: '#4a2c1c', z: '#2e1a12',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      const eye = bl ? 'k' : 'E';
      return [
        { x: -7, y: -18 + b, rows: ['BB', 'Mo', 'Mo', 'Mo', 'Mo', 'Mo', 'Mo', 'BB'] },                        // map tube on her back
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),                                    // leggings and shoes
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: [                                                                          // pull tunic: neckline, a pinned flower,
          'utSSTT',                                                                                            // a dark sash and a gold hem with pink dots
          'uttTTT',
          'uttTWT',
          'uttWwW',
          'aaAAAa',
          'utTTTT',
          'uttTuT',
          'gGCGCg'] },
        pixArm(-5, -13 + b, 'ut', 5, 'sS', liftB ? 1 : 0),
        pixArm(3, -13 + b, 'tT', 5, 'sS', liftA ? 1 : 0),
        { x: -5, y: -14 + b, rows: ['jh', 'jh', 'jh', '.j'] },                                                 // long hair falling over the back shoulder
        { x: -5, y: -23 + b, rows: [                                                                          // head: side-swept bangs, two dark eyes
          '..jhhhhj..',
          '.jhHHHHHj.',
          'jhHHHHHHHh',
          'jhHHHhHHHh',
          'jhhhSShhSh',
          'jhsSSSSSSS',
          'jhsS' + eye + 'SS' + eye + 'S',
          'jhsS' + eye + 'SS' + eye + 'S',
          'jhsSSSSSSs',
          '.jkssssss.'] },
        { x: -6, y: -26 + b, rows: ['..y', '.jHy', 'jhHh', 'jhh.'] },                                         // bun at the back of the head, with a pencil
      ];
    },
  },
  // Yann: Dwarf merchant from Rel'kalar. Short and stocky: bald with a thin red headband and gold clasp, bushy brows,
  // a big chestnut beard with a grey streak, a cream shirt under a blue vest with platinum edges, obsidian shards in both arms.
  yann: {
    pal: {
      S: '#e4b48c', s: '#c89670', k: '#9e6e50', E: '#1e1418',
      R: '#e0503e', r: '#a02e2a', G: '#f2d27a',
      B: '#a8603a', b: '#864628', o: '#5e3220', W: '#d8d2ca',
      V: '#5a86bc', v: '#3f6a9a', q: '#2c4c74', P: '#e4e8f0', C: '#efe4c8', c: '#cfc0a0',
      O: '#1e1a2c', i: '#9a7ae0', a: '#3a2a22',
      N: '#5a5468', n: '#43404f', X: '#7a4e2e', x: '#5a3a22', z: '#3a2414',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      const eye = bl ? 'k' : 'E';
      return [
        pixLeg(-4 - apart, -4, ['nnn', 'nnn'], ['XXx', 'xxz'], liftA),                                       // short legs and boots
        pixLeg(1 + apart, -4, ['NNN', 'NNN'], ['XXX', 'xxz'], liftB),
        { x: -4, y: -11 + b, rows: [                                                                          // a wide body: blue vest with platinum
          'qvPCcPVv',                                                                                          // edges open over a cream shirt, a belt
          'qvPCcPVv',                                                                                          // with a gold buckle
          'qvPCcPVv',
          'qvPCcPVv',
          'qvPCcPVv',
          'aaaGGaaa',
          'qvvVVVVv'] },
        pixArm(-6, -11 + b, 'sS', 4, 'sS', liftB ? 1 : 0),                                                     // bare, strong arms
        pixArm(4, -11 + b, 'Ss', 4, 'Ss', liftA ? 1 : 0),
        { x: -6, y: -9 + b, rows: ['O.', 'Oi'] },                                                             // obsidian shards in both arms
        { x: 5, y: -9 + b, rows: ['iO', '.O'] },
        { x: -5, y: -20 + b, rows: [                                                                          // bald head: thin red headband with a gold clasp,
          '..ksSSSs..',                                                                                        // bushy brows, two dark eyes, a big nose
          '.ksSSSSSS.',
          'rrRRRRRGRr',
          'ksSbbSbbbS',
          'ksSS' + eye + 'SS' + eye + 'S',
          'ksSS' + eye + 'SS' + eye + 'S',
          '.ksSSSkkSs',
          '.ksSSSSSs.'] },
        { x: -4, y: -13 + b, rows: [                                                                        // big beard over the chest with a grey streak
          '.bBBBBBBb',
          'bBBBWBBBb',
          'bBBBWBBBb',
          '.bBBWBBb.',
          '.obBWBbo.',
          '..obBbo..'] },
      ];
    },
  },
  // Ronan: Dilucid human from Rasmali, an alchemist and monster hunter turned farmer. Pale, shaggy dark hair, stubble and a
  // smudge of dirt; brown clothes under a ragged brown cloak (hood down), a strap with a small vial and a pouch.
  ronan: {
    pal: {
      S: '#eed8c8', s: '#d4b2a4', k: '#a88284', e: '#c89c92', E: '#1e1620', d: '#a08470', q: '#b4948c',
      H: '#6a4e3a', h: '#4a3428', j: '#2c1e1a',
      C: '#7a5636', c: '#5c3e2a', o: '#3e281e',
      T: '#a88458', t: '#8a6844', u: '#664a34', a: '#33221a', G: '#c8a050', V: '#7ad0b0', W: '#e8e0cc',
      N: '#5e4a3a', n: '#46362c', X: '#5a4030', x: '#38261c', z: '#241812',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      const eye = bl ? 'k' : 'E';
      return [
        { x: -6 - apart, y: -14 + b, rows: [                                                                   // the cloak hanging behind, with a ragged hem
          '.occCCCCCco.',
          '.occCCCCCco.',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'oocCCCCCCCco',
          'o.co.CC.oc.o'] },
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),                                    // trousers and worn boots
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: [                                                                          // a work shirt, a strap across the chest
          'utsSTa',                                                                                            // with a vial on it, a belt
          'uttTaT',
          'utWaTT',
          'utVaTT',
          'aaaGaa',
          'utTTtT',
          'uttTtu'] },
        { x: -5, y: -13 + b, rows: Array(5 - (liftB ? 1 : 0)).fill('oC').concat(['sS']) },                      // arms in cloak sleeves
        { x: 3, y: -13 + b, rows: Array(5 - (liftA ? 1 : 0)).fill('cC').concat(['sS']) },
        { x: 1, y: -8 + b, rows: ['tu', 'ao'] },                                                              // a pouch on the belt
        { x: -5, y: -14 + b, rows: ['.cCCCCCCc.', '..occcco..'] },                                            // the hood, down around the shoulders
        { x: -5, y: -23 + b, rows: [                                                                          // head: shaggy hair, stubble, a dirt smudge
          '.j.hhjhh..',
          '.jhHHHHHhj',
          'jhHhHHHhHh',
          'jhHHHhHHHh',
          'jhhShhhShh',
          'jhsSSSSShS',
          'jesS' + eye + 'SS' + eye + 'S',
          'jesS' + eye + 'SS' + eye + 'd',
          'jhqqSSSSqs',
          '..kqqqqqq.'] },
      ];
    },
  },
  // Lukas: Anphian traveler from Drinn (PLACEHOLDER colors). Hairless, very pale, almost translucent skin, feathery pink gills like an
  // axolotl's at the neck, long catfish whiskers from the corners of his mouth, watercolor tattoos on his arms and head,
  // a dark wine tunic, pouches all round, and a huge pack with a bedroll and a hanging pot, taller than his shoulders.
  lukas: {
    pal: {
      S: '#f1e3e3', s: '#d6c4d0', k: '#a998b2', E: '#182028', w: '#8c7486', M: '#b4707c',
      R: '#e47c7c', r: '#b04e5c',
      '1': '#3f7fd0', '2': '#8e52b8', '3': '#2a9c94',
      T: '#8e3f56', t: '#722f46', u: '#521f34', a: '#4a2e22', G: '#f2d27a',
      B: '#7a9a5a', b: '#5c7c48', q: '#40583a', O: '#d8704a', o: '#a84a34', Y: '#e8d8a8', y: '#b8a070',
      P: '#b07c50', p: '#7a5030', Z: '#7a7a8a', z: '#2e1a12', X: '#7a4e2e', x: '#5a3a22', N: '#5a6a78', n: '#43505e',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      const eye = bl ? 'k' : 'E';
      return [
        { x: -9, y: -22 + b, rows: [                                                                          // the huge pack behind him: a bedroll on top,
          '.oOOOOo...',                                                                                        // then canvas with straps and a pocket
          'oOOOOOOo..',
          'qbBBBBBBb.',
          'qbBBBBBBBb',
          'qbppppppBb',
          'qbBBBBBBBb',
          'qbBYYyBBBb',
          'qbByyyBBBb',
          'qbBBBBBBBb',
          'qbppppppBb',
          'qbBBBBBBBb',
          'qbBBBBBBBb',
          '.qbbbbbbb.'] },
        { x: -9, y: -9 + b, rows: ['p.', 'ZZ', 'ZZ'] },                                                        // a little pot swinging from the pack
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),                                    // legs and boots
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: [                                                                          // tunic with crossed pack straps and a belt
          'upSSpT',
          'utpTpT',
          'uttpTT',
          'utpTpT',
          'aaaGaa',
          'utTTTT',
          'uttTuT',
          'uutttu'] },
        { x: -5, y: -13 + b, rows: ['ut', 'sS', '1S', '12', 's3'].slice(0, 5 - (liftB ? 1 : 0)).concat(['sS']) },   // arms with watercolor tattoos
        { x: 3, y: -13 + b, rows: ['tT', 'S3', '32', '2S', 'S1'].slice(0, 5 - (liftA ? 1 : 0)).concat(['sS']) },
        { x: -4 - apart, y: -9 + b, rows: ['pp', 'PP', 'pz'] },                                                // pouches at the belt
        { x: 1 + apart, y: -9 + b, rows: ['qq.', 'BGB', 'bbq'] },
        { x: -5, y: -23 + b, rows: [                                                                          // a smooth, hairless head with a tattoo bloom,
          '..ksSSSs..',                                                                                        // wide-set dark eyes and a wide mouth
          '.ksSSSSSS.',
          'ks12SSSSSS',
          'ks132SSSSS',
          'ksS2SSSSSS',
          'ksSSSSSSSS',
          'ksS' + eye + 'SSS' + eye + 'S',
          'ksS' + eye + 'SSS' + eye + 'S',
          '.ksSSMMMSs',
          '..kssssss.'] },
        { x: -7, y: -17 + b, rows: ['r..', '.Rr', 'rRR', '.Rr', 'r..'] },                                      // feathery gills at both sides of the neck
        { x: 5, y: -16 + b, rows: ['.r', 'R.', 'Rr', '.r'] },
        { x: -4, y: -15 + b, rows: ['.www', 'w', 'w', 'w', '.w'] },                                            // long whiskers drooping from the corners of the mouth
        { x: 3, y: -15 + b, rows: ['www.', '...w', '...w', '...w', '..w.'] },
      ];
    },
  },
  // Coreek: Umbral human (very pale, pale irises over pinhole pupils, a sensing gland under each eye), head shaven short,
  // rusty orange and brown clothes, and a wooden staff taller than her shoulder.
  coreek: {
    pal: {
      S: '#f0eaee', s: '#d8ccd6', k: '#aa9aac', E: '#241e2c', I: '#bcd0e4', g: '#c892a6', h: '#b2a6ae', e: '#d4bac4',
      T: '#d0702e', t: '#aa5624', u: '#7c3e22', B: '#7e5636', b: '#5c3e28', o: '#3e2a1c', G: '#e0b060',
      W: '#b4845a', w: '#7a5232', N: '#6a5040', n: '#523c30', X: '#6a4830', x: '#43301f', z: '#2a1c14',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      return [
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: ['ubSSbT', 'utbbTT', 'uttTBT', 'uttTTT', 'bbBGBb', 'utTTTT', 'utTTtT', 'obBBBb'] },   // rusty tunic, brown wrap and belt
        pixArm(-5, -13 + b, 'ob', 5, 'sS', liftB ? 1 : 0),
        pixArm(3, -13 + b, 'bB', 5, 'sS', liftA ? 1 : 0),
        { x: -5, y: -23 + b, rows: [                                                                          // shaven head
          '..khhhhk..',
          '.khhhhhhh.',
          'khhhhhhhhh',
          'khhhShhhSh',
          'khhSSSSSSS',
          'khsSSSSSSS',
          'kssS' + (bl ? 'S' : 'I') + 'SS' + (bl ? 'S' : 'I') + 'SS',
          'kesS' + (bl ? 'k' : 'E') + 'SS' + (bl ? 'k' : 'E') + 'SS',
          '.ksSgSSgSs',
          '..kssssss.'] },
        { x: 5, y: -26 + b, rows: ['WW.', 'WWw', '.w.'].concat(Array(21).fill('.w.'), ['.w.'].slice(0, 1 - b)) },   // the staff
        { x: 5, y: -9 + b, rows: ['sS'] },                                                                      // her hand around it
      ];
    },
  },
  // Ulnora: Solian human alchemist from the Kingdom of Chol. Dark hair tied back under a headband set with amber spheres,
  // navy blue clothes with brown accents, and a belt with more small amber spheres.
  ulnora: {
    pal: {
      S: '#b88056', s: '#9c6842', k: '#764c30', E: '#1a1018',
      H: '#4a3040', h: '#2e1a28', j: '#180c16',
      T: '#41549a', t: '#2e3c76', u: '#202a56', B: '#8a5a34', b: '#643e24',
      A: '#f6ae2c', a: '#fff0b4', y: '#c4761c',
      N: '#3a3e5a', n: '#2c3048', X: '#7a4a2a', x: '#4a2c1c', z: '#2e1a12',
    },
    layers(f, bl) {
      const { b, liftA, liftB, apart } = pixWalk(f);
      const eye = bl ? 'k' : 'E';
      return [
        { x: -7, y: -19 + b, rows: ['.hh', 'hHh', 'hHh', 'jh.', '.j.'] },                                       // hair tied back
        pixLeg(-3 - apart, -5, ['nn', 'nn', 'nn'], ['XXx', 'xxz'], liftA),
        pixLeg(1 + apart, -5, ['NN', 'NN', 'NN'], ['XXX', 'xxz'], liftB),
        { x: -3, y: -13 + b, rows: ['ubSSBT', 'utbBTT', 'uttTTT', 'uttTTT', 'bAbaAb', 'utTBTT', 'uttBtT', 'bbBBBb'] },   // navy tunic, amber spheres on the belt
        pixArm(-5, -13 + b, 'ut', 5, 'sS', liftB ? 1 : 0),
        pixArm(3, -13 + b, 'tT', 5, 'sS', liftA ? 1 : 0),
        { x: -5, y: -9 + b, rows: ['bB'] }, { x: 3, y: -9 + b, rows: ['bB'] },                                  // brown cuffs
        { x: -5, y: -23 + b, rows: [                                                                          // head: the headband with its amber spheres
          '..jhhhhj..',
          '.jhHHHHHj.',
          'bBaBBaBBaB',
          'bAyBAyBAyB',
          'jhhSSShhSh',
          'jhsSSSSSSS',
          'jhsS' + eye + 'SS' + eye + 'S',
          'jhsS' + eye + 'SS' + eye + 'S',
          '.jsSSSSSSs',
          '..kssssss.'] },
      ];
    },
  },
  // The shop's trader (PLACEHOLDER look), seen straight from the front behind the counter: only the upper body, y = 0 is
  // the counter top. A long brown bob, a golden flower, a cream pull tunic with a gem at the neckline and a leather apron,
  // hands resting on the counter. Drawn at triple size since the shop is a close-up (drawShop). Does not walk or bob.
  merchant: {
    pal: {
      S: '#dca274', s: '#be8258', k: '#9a6040', m: '#9a4038', E: '#2a1a1c',
      H: '#a06a50', h: '#7a4a3a', j: '#52302a', y: '#f2d27a', Y: '#c8962e', r: '#c2553f',
      T: '#f6ecd0', t: '#dccaa0', u: '#b8a27a', g: '#7fe0d0', A: '#a8744a', a: '#7a4f30',
    },
    layers(f, bl) {
      const eye = bl ? 'k' : 'E';
      return [
        { x: -7, y: -9, rows: [                                                                                // cream tunic, apron, sleeves
          '..utTSgSTTtu..',
          '.uttTTTTTTTtu.',
          'uutTaAAAAaTtuu',
          'uutTaAAAAaTtuu',
          'uutTaAaaAaTtuu',
          'uutTaAAAAaTtuu',
          'uutTaAAAAaTtuu',
          'uutTaAAAAaTtuu',
          'uutTaAAAAaTtuu'] },
        { x: -6, y: -2, rows: ['sSS', 'sSS'] },                                                               // hands on the counter
        { x: 3, y: -2, rows: ['SSs', 'SSs'] },
        { x: -6, y: -21, rows: [                                                                              // head with a long bob framing the face
          '...jhhhhj...',
          '..jhHHHHhj..',
          '.jhHHHHHHhj.',
          '.jhHhHHhHhj.',
          '.jhhSShSShj.',
          '.jhSSSSSShj.',
          '.jhS' + eye + 'SS' + eye + 'Shj.',
          '.jhS' + eye + 'SS' + eye + 'Shj.',
          '.jhsSmmSshj.',
          '.jhksssskhj.',
          '.jh.kSSk.hj.',
          '.j.......j..'] },
        { x: 2, y: -23, rows: ['.y.', 'yrY', '.Y.'] },                                                         // a golden flower in the hair
      ];
    },
  },
};
// Dwarf miners for the Cinnabar Mine (PLACEHOLDER look), in the same chunky style as Yann: an iron helmet, a beard over the
// chest, a work tunic with a belt, boots. Frame 0 = pick raised over the head, frame 1 = pick striking the ground beside
// the feet. Each miner has its own beard color (miner0 to miner2).
function minerPix(B, b) {
  return {
    pal: {
      S: '#e0b088', s: '#c09068', k: '#9a6a4c', E: '#1e1418', m: '#5a5a66', M: '#a8aab4',
      B, b, T: '#8a6a4a', t: '#6a4e36', u: '#4e3828', a: '#2e2018', G: '#f2d27a',
      n: '#4a4040', N: '#5e5454', x: '#3a2a1e', X: '#5a3a24', w: '#9a6a40', p: '#6a6c78', P: '#d0d4e0',
    },
    layers(f, bl) {
      const eye = bl ? 'k' : 'E', up = !f;
      return [
        { x: -3, y: -3, rows: ['nn.NN', 'xx.XX', 'xx.XX'] },                                                  // short legs and boots
        { x: -4, y: -10, rows: ['utTTTTtu', 'utTTTTtu', 'utTTTTtu', 'aaaGGaaa', 'utTTTTtu', 'utTTTTtu', 'uttttttu'] },   // work tunic and belt
        { x: -6, y: -10, rows: ['uu', 'uu', 'uu', 'sS'] },                                                     // the free arm
        up ? { x: 4, y: -14, rows: ['sS', 'tT', 'tT', 'tT', 'tT'] } : { x: 4, y: -10, rows: ['tT', 'tT', 'tT', 'sS'] },   // the pick arm
        up ? { x: 2, y: -21, rows: ['pPPPPp.', 'p....Pp', '...w...', '...w...', '...w...', '...w...', '...w...'] }   // pick raised: head on top, handle down to the hand
           : { x: 6, y: -7, rows: ['w....', '.w...', '..w..', 'pPPPP', 'p...p'] },                          // pick down: handle from the hand to the head at the ground
        { x: -4, y: -18, rows: [                                                                              // helmet, two dark eyes
          '..mMMm..',
          '.mMMMMm.',
          'mmmmmmmm',
          'ksSSSSSs',
          'ksESSESs',
          'ksESSESs',
          '.ksSkSs.'] },
        { x: -3, y: -12, rows: ['bBBBBBb', 'bBBBBBb', '.bBBBb.', '..bBb..'] },                                // beard over the chest
      ];
    },
  };
}
PIX.miner0 = minerPix('#a8603a', '#864628');   // chestnut
PIX.miner1 = minerPix('#4e3426', '#34221a');   // dark brown
PIX.miner2 = minerPix('#d8d2ca', '#a8a29a');   // grey
function pixSprite(id, f, bl) {
  return sprite('pix' + id + (f || 0) + (bl ? 'b' : ''), () => {
    const def = PIX[id], Wd = 28, Hd = 38, ox = 14, oy = 35, grid = new Array(Wd * Hd).fill(null);
    for (const L of def.layers(f, bl)) L.rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue;
        const gx = L.x + i + ox, gy = L.y + j + oy;
        if (L.sep && (i === 0 || row[i - 1] === '.') && grid[gy * Wd + gx - 1]) grid[gy * Wd + gx - 1] = L.sep;
        grid[gy * Wd + gx] = row[i];
      }
    });
    const p = painter(Wd, Hd), at = (x, y) => x >= 0 && y >= 0 && x < Wd && y < Hd && grid[y * Wd + x];
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
      if (at(x, y)) p.set(x, y, def.pal[grid[y * Wd + x]]);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) p.set(x, y, INK);
    }
    return { cv: p.done(), ox, oy };
  });
}
// draws a PIX character with its feet at (x, y); face -1 = mirrored (walking left)
function drawPix(c, id, x, y, f, bl, face) {
  const sp = pixSprite(id, f || 0, bl);
  x = Math.round(x); y = Math.round(y);
  if (face < 0) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(sp.cv, -sp.ox, y - sp.oy); c.restore(); }
  else c.drawImage(sp.cv, x - sp.ox, y - sp.oy);
}
const HITBOX = { johr: [-7, -24, 13, 24], ashala: [-8, -27, 15, 27], yann: [-7, -21, 14, 21], ronan: [-7, -24, 14, 24], lukas: [-9, -23, 16, 23], coreek: [-6, -26, 15, 26], ulnora: [-7, -23, 14, 23] };
// o.k = size (the hall draws people smaller than the desert does)
const CHAR_INK = { ink: INK };
function drawChar(c, id, x, y, o) {
  o = o || {};
  if (PIX[id]) return drawPix(c, id, x, y, o.frame, o.blink, o.face || 1);   // new-style sprites are drawn at their true size
  drawParts(c, LOOKS[id](o.frame || 0, o.blink, o.t), x, y, o.face || 1, o.k, CHAR_INK); }

// A small portrait canvas for the UI cards
function portrait(id, scale) {
  const [cv, c] = makeCanvas(30, 30);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {   // a soft vignette backdrop with a pool of warm light under the feet
    const d = Math.hypot(x - 15, (y - 14) * 0.9) / 21;
    R(c, x, y, 1, 1, y >= 24 ? gradPick([[0, '#5a4272'], [1, '#3a2a52']], Math.abs(x - 15) / 15 + (y - 24) / 12, x, y) : gradPick([[0, '#4e3c70'], [0.6, '#3a2a56'], [1, '#261a3a']], d, x, y));
  }
  LIGHT_X = 1;
  drawChar(c, id, 15, 28, { frame: 0 });
  cv.className = 'portrait'; cv.style.width = (30 * (scale || 2)) + 'px'; cv.style.height = (30 * (scale || 2)) + 'px';
  return cv;
}

// ---- Icons: UI icons and items (keyed by the item's name), hand-pixeled on a 7x7 grid like the characters ----
// Each has its own small palette with shading baked in (light from the top left, hue-shifted shadows), and the soft
// PROP_INK outline is added around it, making a 9x9 picture. Avoid holes inside a shape: they fill with outline and can read as eyes.
// Built once (buildIcons): ICONS = image URLs for the HTML, ICON_CV = canvases for the scenes (storage shelf, shop).
const ICON_PIX = {
  reefs: { pal: { H: '#ffd6c6', L: '#f7a08a', M: '#e8806a', D: '#c45a48', d: '#8a3a3a' },   // a round piece of coral with polyp spots
    rows: ['..LLM..', '.LHLMM.', 'LHLMDMD', 'LLMMMMd', 'MDMMDMd', '.MMMDd.', '..Ddd..'] },
  ingredients: { pal: { W: '#fbf4ff', H: '#e2ccf2', L: '#c4a4de', M: '#a383c4', D: '#7e60a0', d: '#5c447c' },   // a heap of powder with a few loose grains
    rows: ['.......', '...H...', '..HWL..', '..HLLM.', '.HLWMMD', 'HLLLMDd', 'MLMDDdd'] },
  'Hardiness': { aura: '#ffffff', pal: { K: '#c08a5a', k: '#7a5030', g: '#f0fbff', G: '#a8c8d8', W: '#ffffff', A: '#d4f4ff', a: '#8ed4f6', b: '#58a8dc' },   // a pale blue potion with a soft white glow
    rows: ['.......', '..Kk...', '..gG...', '.gAaG..', '.WAab..', '.Aaab..', '.GGGG..'] },
  satchel: { pal:{ S: '#5a3a22', A: '#c8925e', B: '#a8744a', b: '#8a5a34', c: '#5e3a22', G: '#f2c84a' },
    rows: ['..SSS..', '.S...S.', 'AAAAAAB', 'AAAGABb', 'bbbbbbc', 'BBBBBbc', 'bbbbbcc'] },
  rest: { pal: { z: '#cfc4e8', P: '#f4ecd8', p: '#cfc0a0', V: '#8a6ab0', v: '#6a4f8e', w: '#4a3468' },   // a pillow and blanket, and a "z"
    rows: ['...zzz.', '....z..', '...zzz.', 'PPp....', 'VVVVVVV', 'vvvvvvv', 'wwwwwww'] },
  'Crude Map': { pal: { P: '#f4e6c0', p: '#dcc694', q: '#b89a68', B: '#5a9ad2', G: '#7aa452', X: '#c2553f' },   // a torn, folded scrap with a river, land and a red mark
    rows: ['PPPpP.P', 'PBBpPGP', 'PPBpGGp', 'PPBpPXp', 'PGPpBPp', 'PPPpBBq', '.PqpqPq'] },
  'Lore Fragment': { pal: { L: '#e0d8c8', M: '#b8b0a0', D: '#8a8274', d: '#6a6258', c: '#7a6e5e' },   // a broken stone tablet carved with short rune strokes
    rows: ['LLLLM..', 'LcMcMcM', 'LcMcMcD', 'LMMMMMD', 'McMcMcD', 'McMcDD.', 'MDDd...'] },
  'Rare Mineral': { pal: { W: '#f4eaff', H: '#d8b8ff', M: '#b98aff', D: '#8b6bb8', d: '#5a4088', r: '#6a5a58' },   // violet crystals on a bit of rock
    rows: ['..H....', '.WHM.H.', '.WHMHMD', 'HWHMHMD', 'HWHMDMD', 'rMHMDdr', '.rrrrr.'] },
  'Rabbit\'s Foot': { pal: { G: '#f2c84a', g: '#b8862a', F: '#f4e8cc', f: '#cdbd9a', o: '#a8956e', c: '#5a4a3a' },   // a long furry foot on a gold cap, claws at the tip
    rows: ['Gg.....', 'gFf....', 'FFFf...', 'fFFFf..', '.fFFFf.', '..fFFFo', '...ocoo'] },
  'Mutated Desert Rose': { pal: { H: '#f8b8d0', P: '#e070a0', p: '#b0386a', c: '#efe0ff', C: '#b98aff', G: '#6aa84a', g: '#3a7a3a' },   // pink petals over a crystal stem
    rows: ['..PHP..', '.PHpHP.', 'PHpPpHP', '.PpPpp.', '..cCc..', 'gGcCcGg', '..cCC..'] },
  'Spear': { pal: { S: '#eef4f6', s: '#a8b4bc', R: '#c2553f', W: '#b07c50', w: '#7a5030' },   // a leaf-shaped head on a long shaft, bound in red
    rows: ['.....SS', '....SSs', '...Rss.', '..WR...', '.Ww....', 'Ww.....', 'w......'] },
  'Fishing Net': { pal: { W: '#b07c50', w: '#7a5030', N: '#e0d0a0', n: '#a8956e', R: '#e05a4a' },   // the rod across the top, a checkered mesh sagging below, a red float
    rows: ['wWWWWWW', '.nNnNn.', '.NnNnN.', '.nNnNn.', '..NnN..', '..nNn..', '...R...'] },
  'Arthropod Carapace': { pal: { H: '#f6f0da', L: '#ddd0a6', M: '#c4b386', D: '#9a8a62', d: '#6e6248' },   // a domed shell plate in segments
    rows: ['..LLL..', '.LHLLM.', 'LHLLLMD', 'DDDDDDd', 'LLLLMMD', 'DDDDDdd', '.MMMDd.'] },
  'Herbal Remedy': { pal: { K: '#c08a5a', k: '#7a5030', g: '#e4f2f0', G: '#9ab8bc', L: '#7ad87a', l: '#3f9a50', C: '#f4ecd0', c: '#d8c8a0' },   // a corked bottle with a leaf label
    rows: ['..KKk..', '..gGG..', 'gLLLLlG', 'gCClCcG', 'gCllCcG', 'gLLLllG', '.GGGGG.'] },
  'Acidic Concoction': { pal: { K: '#c08a5a', k: '#7a5030', g: '#e4f2f0', G: '#9ab8bc', W: '#ffffff', A: '#e4ff8a', a: '#b8f040', b: '#7ab020' },   // a round flask of glowing lime acid
    rows: ['..KKk..', '..gGG..', '.gAaaG.', 'gWAaabG', 'gAaWabG', 'gaaabbG', '.GGGGG.'] },
  'Blasting Brew': { pal: { K: '#c08a5a', k: '#7a5030', g: '#e4f2f0', G: '#9ab8bc', Y: '#ffe27a', A: '#ff9a3c', a: '#e0542c', b: '#9a2a24', s: '#4a3038' },   // a squat flask of fiery liquid over dark sediment
    rows: ['..KKk..', '..gGG..', '.gYAaG.', 'gYAAaaG', 'gAaYaaG', 'gsbsbsG', '.GGGGG.'] },
  'Trophy': { pal: { W: '#fff6c0', Y: '#f2d060', y: '#d9a830', o: '#a87a20', d: '#7a5418' },   // a golden cup with handles
    rows: ['yWWYYyo', 'yYWYYyo', '.yYYyo.', '..yYo..', '...y...', '..yYo..', '.ooood.'] },
  'Pillow': { pal: { W: '#fffaf0', P: '#e8dcc0', p: '#c4ae8c', q: '#9a8468' },   // a plump square pillow with pointed corners
    rows: ['.......', 'W.....P', 'PWWWWPp', '.WWWPp.', '.WPPPp.', 'PPpppPp', 'p.....q'] },
  'Lute': { pal: { H: '#f2c890', W: '#cf9456', w: '#9a6434', k: '#2e1c14', N: '#7a5030', P: '#e8dcc0' },   // a round-bellied lute with its neck up to the right
    rows: ['.....PN', '....NN.', '.HHNN..', 'HWWNww.', 'HWkWww.', 'WWWwww.', '.wwww..'] },
  'Fish': { pal: { W: '#eef2f2', S: '#c4ccd0', s: '#9aa6ae', d: '#6e7a84', e: '#1c1c1c' },   // a salted, dried seabass
    rows: ['.......', 'd..sss.', 'dssSSSs', '.sSSSeS', 'dsWWWSs', 'd..sss.', '.......'] },
  'Cactus Fruit': { pal: { G: '#7ac04a', g: '#4a8a3a', H: '#f48ab8', P: '#d6417a', p: '#a0285a', d: '#6a1a40', y: '#f2d27a' },   // a prickly magenta fruit with a green top
    rows: ['..gGg..', '.HPPPp.', 'HPyPPpp', 'PPPPyPp', 'PyPPPpd', '.PPpyp.', '..ppd..'] },
  'Bottle of Red Wine': { pal: { K: '#c08a5a', g: '#8a3a4a', G: '#6a2438', d: '#481426', H: '#d8788a', P: '#f4e8cc', R: '#a8304a' },   // a tall dark red bottle with a cream label
    rows: ['...K...', '...g...', '..gGd..', '.gHGGd.', '.PPPPP.', '.PPRPP.', '.gGGGd.'] },
  'Blue Pear': { pal: { s: '#7a5030', G: '#6aa84a', W: '#e4f4ff', L: '#9ccdf4', B: '#5a98d8', b: '#3a6cb0', d: '#264880' },   // a plump blue pear with a stalk and leaf
    rows: ['...sGG.', '...s...', '..LBb..', '..LBb..', '.LWBBb.', 'LLBBBbd', '.bbbdd.'] },
  'Olives': { pal: { G: '#7aa452', g: '#4a7a3a', H: '#d8e078', O: '#a8b840', o: '#6e8028', V: '#a87ab0', P: '#684070', p: '#442850' },   // a green and a black olive on a leafy sprig
    rows: ['....GGg', '...gg..', '.HHg...', 'HOOOg..', 'OOOoVV.', '.ooVPPp', '...PPp.'] },
  'Fermented Fungi': { pal: { K: '#c08a5a', k: '#7a5030', g: '#e4f2f0', G: '#9ab8bc', M: '#e0b878', m: '#a87c48', c: '#f4ecd0', Y: '#b8b060' },   // mushrooms in a corked jar of brine
    rows: ['.KKKKk.', '.gGGGG.', 'gMMmMMg', 'gYcYYcg', 'gMMYMmg', 'gYcYYcg', '.GGGGG.'] },
  'Vigor': { pal: { K: '#c08a5a', k: '#7a5030', g: '#fff4e0', G: '#c8a888', W: '#ffffff', Y: '#ffe27a', O: '#ffac38', o: '#d8701c' },   // a tall vial of fizzing orange with a spark
    rows: ['..KKk..', '..gYG..', '..gOG..', '.gYWOG.', '.gOYoG.', '.gYOoG.', '..GGG..'] },
  'Fin Transmutation': { pal: { K: '#c08a5a', k: '#7a5030', g: '#e4f2f0', G: '#9ab8bc', W: '#e8fffa', A: '#7ae0cc', a: '#38aca8', b: '#1e6c80' },   // a bottle of sea green with a pale fin in it
    rows: ['..KKk..', '..gGG..', '.gAAaG.', 'gAAWaaG', 'gAWWaaG', 'gaWWWbG', '.GGGGG.'] },
  'Scholar\'s Journal': { pal: { C: '#4a8a6a', c: '#2d6a50', d: '#1a4434', G: '#f2c84a', P: '#f4ecd8', p: '#cfc0a0', R: '#c2553f' },   // a green bound book with a clasp and a ribbon
    rows: ['CCCCCc.', 'cCGGCcP', 'cCCCCcP', 'cCGGCGG', 'cCCCCcP', 'dccccdp', '.PPRPp.'] },
  'Transmuted Lore Fragment': { pal: { L: '#ecdcff', M: '#c4a8e8', D: '#9478c0', d: '#6a5092', c: '#fbf4ff' },   // the same tablet, glowing violet
    rows: ['LLLLM..', 'LcMcMcM', 'LcMcMcD', 'LMMMMMD', 'McMcMcD', 'McMcDD.', 'MDDd...'] },
  'Mystic Charm': { pal: { c: '#c08a5a', H: '#fff0b0', Y: '#ffc850', O: '#f08a3c', R: '#c8503c', V: '#8a6ab0', v: '#5a4088' },   // a low sun over the horizon, hung on a cord
    rows: ['..ccc..', '...c...', '..HYY..', '.HYYOO.', 'HYYOORR', 'VVVVVVv', '.vvvvv.'] },
  'Sun Compass': { pal: { Y: '#ffd860', G: '#e0a83c', g: '#a87428', F: '#fbf4dc', R: '#d0443c', B: '#4a5a8a' },   // a brass dial with sun rays and a two-colored needle
    rows: ['Y..Y..Y', '.GGGGg.', '.GFRFg.', 'YGFRFgY', '.GFBFg.', '.ggggg.', 'Y..Y..Y'] },
  'Trader\'s Bag': { pal: { H: '#d8b078', L: '#b8864e', M: '#966636', D: '#6e4624', S: '#4a2e18', G: '#f2c84a' },   // a tied leather pouch with a coin clasp
    rows: ['..H.L..', '...S...', '..HLM..', '.HLLLM.', 'HLLGLMD', 'LLLLMMD', '.MMMDD.'] },
  'Padded Armor': { pal: { H: '#e8d4a8', L: '#c8ac78', M: '#a48654', s: '#6e5430', B: '#6a3e24', G: '#f2c84a' },   // a quilted vest with a belt
    rows: ['HL...LM', 'HLL.LLM', 'HsLsLsM', 'LLsLsLM', '.sLsLs.', '.BBGBB.', '.LMsMM.'] },
  // trail finds (not items): what sparkles in the expedition picture
  'find herb': { pal: { L: '#b8e078', G: '#7ac04a', g: '#4a8a3a', d: '#2e5a30', F: '#f4ecd8' },
    rows: ['...F...', '.L.G.L.', '.GLgLG.', '..GgG..', 'LG.g.GL', '.GGgGG.', '..ddd..'] },
  'find mineral': { pal: { W: '#f0fbff', H: '#b8e4f4', M: '#78bcd8', D: '#4a88b0', r: '#6a5a58' },
    rows: ['...H...', '..WHM..', '..HHMH.', '.WHMMHM', '.HMDMMD', 'rrMDMDr', '.rrrrr.'] },
  'find glint': { pal: { W: '#ffffff', Y: '#fff0a0', O: '#f2c84a' },
    rows: ['...O...', '...Y...', '..YWY..', 'OYWWWYO', '..YWY..', '...Y...', '...O...'] },
  'find page': { pal: { P: '#f8efd4', p: '#dcc694', q: '#b89a68', k: '#6a5a4a' },
    rows: ['PPPPP..', 'PkkkPp.', 'PPPPPPp', 'PkkkkPp', 'PPPPPPp', 'PkkPPPq', '.PpqPq.'] },
  // foods, from the owner's sketch
  'Highland Berries': { pal: { s: '#7a5030', S: '#5a3822', H: '#ff9a8a', R: '#dc3a3a', r: '#a81e34', d: '#6e1230' },   // a bunch of crimson berries on a brown stem
    rows: ['...s...', '..sSs..', '.HRsHR.', 'RRrsRrr', 'HRHRrHR', 'RrRrdRr', '.d.Rr..'] },
  'Ghost Pepper': { pal: { G: '#4a7a48', g: '#2e5236', H: '#eef4fa', L: '#c4d0e0', M: '#9aaac4', D: '#7484a4', W: '#ffffff' },   // pale blue-grey, a big bulb over a small one, with two slit eyes
    rows: ['...Gg..', '.HHLLM.', 'HLWLWMD', 'LLWLWMD', '.LLMMD.', '..HMD..', '..LMD..'] },
  'Banjo Squash': { pal: { H: '#ffe890', Y: '#f0c440', y: '#c8922a', B: '#8a5a28', d: '#4a2e18' },   // striped, a fat bulb on the left and a long neck with a dark tip
    rows: ['.......', '.HY....', 'HBYB...', 'YBYBHHd', 'YBYByyd', 'yByB...', '.yy....'] },
  'Pico Berry': { pal: { s: '#7a5030', G: '#6aa84a', W: '#ffd8c8', H: '#ff7a60', R: '#e03830', r: '#a82028', d: '#701028' },   // one small round red fruit with a little stem
    rows: ['....G..', '...sG..', '..HsR..', '.HWRRr.', '.HRRRr.', '.RRRrd.', '..rdd..'] },
  'Potato': { pal: { H: '#e8c490', L: '#c89a62', M: '#a87844', D: '#7e542e', s: '#56361e' },   // a lumpy brown potato with dark eyes
    rows: ['.......', '..HHL..', '.HLsLLM', 'HLLLLsM', 'LsLLMMD', '.MMsMD.', '..DD...'] },
  'Speckled Fish': { pal: { W: '#fff8e8', F: '#e8d8b8', f: '#bca888', O: '#4a2a4a', o: '#7a9a3a', P: '#b4c4d0', p: '#7e8ea0' },   // salted cod with olives and clumps of cheese, on a plate
    rows: ['.......', '...WW..', 'F.WOFWo', 'FFFWoFF', 'f.fFOWf', 'PPPPPPp', '.ppppp.'] },
};
const ICONS = {}, ICON_CV = {};
function buildIcons() {
  for (const k in ICON_PIX) {
    const { pal, rows } = ICON_PIX[k], at = (x, y) => y >= 0 && y < 7 && x >= 0 && x < 7 && rows[y][x] !== '.';
    const p = painter(9, 9), aura = ICON_PIX[k].aura;
    const ink = (x, y) => !at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1));
    for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) {
      if (at(x, y)) p.set(x + 1, y + 1, pal[rows[y][x]]);
      else if (ink(x, y)) p.set(x + 1, y + 1, PROP_INK);
      // a soft glow just outside the outline (the shape has to leave an empty column and row for it)
      else if (aura && (ink(x - 1, y) || ink(x + 1, y) || ink(x, y - 1) || ink(x, y + 1))) p.setA(x + 1, y + 1, aura, 0.4);
    }
    ICON_CV[k] = p.done(); ICONS[k] = ICON_CV[k].toDataURL();
  }
}
function icon(k) { return `<img class="ico" src="${ICONS[k]}" alt="">`; }

// =====================================================================
// THE WAYFARERS' HALL (Tiny Tower-style cutaway)
// =====================================================================
// feet = the floor level, min/max = how far people walk. bed: x of the one bed on the upper floor.
// k = how big people are drawn in the hall (smaller than in the desert, so the rooms feel roomy).
// screen = the small window in the upper room. slots = where the 5 stored items sit on the shelf.
const HALL = { horizon: 150, x0: 84, x1: 236, k: 1, floors: [{ feet: 166, min: 112, max: 190 }, { feet: 106, min: 98, max: 170 }], bed: 178,
  screen: { x: 149, y: 82, w: 22, h: 14 }, door: { x: 245, feet: 170 }, slots: [[199, 135], [209, 135], [219, 135], [199, 149], [209, 149], [219, 149], [199, 121]] };   // the 7th sits on top of the shelf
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
// Painterly version (ART_STYLE.md). The sun is low over Uwaji Bay on the LEFT here, so light comes from the left (LIGHT_X = -1).
function paintHallBG() {
  LIGHT_X = -1;
  const [cv, c] = makeCanvas(W, H), hz = HALL.horizon, sun = { x: 42, y: hz - 22, r: 12 };
  // sky and clouds (the desert cloud picture, mirrored so its sunlit side faces the sun on the left)
  paintSkyRect(c, 0, 0, W, hz + 1, PAL.sky, sun);
  c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(paintClouds(), 200, 0, W, 70, 0, 4, W, 70); c.restore();
  // low hazy hills along the far shore, then the sun's glow over everything far away
  const hills = paintMesas({ P: 960, h: 12, seg: 70, chance: 0.8, min: 3, max: 8, ramp: PAL.mesaFar.map(col => mix(col, '#d8c8c8', 0.35)), seed: 606, base: 2, round: true, grain: 0.1 });
  c.drawImage(hills, 120, 0, W, 12, 0, hz - 10, W, 12);
  fillTex(c, 0, hz + 1, W, 19, '#d6bc96', 'plaster', { light: 'top', grain: 0.6 });
  c.drawImage(hazeBand(hz, 16, 8, '#f8dcb4', 0.4), 0, hz - 16);
  // Uwaji Bay: water that mirrors the sky, with a shimmering road of gold under the sun
  const bay = painter(96, 20);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 96; x++) bay.set(x, y, rampPick(PAL.water, 0.15 + y / 19 * 0.8 + (vnoise(x / 8, y, 31, 0) - 0.5) * 0.15, x, y));
  c.drawImage(bay.done(), 0, hz);
  for (let y = 1; y < 20; y++) { const half = 3 + y * 0.9; for (let x = Math.round(sun.x - half); x <= sun.x + half; x++) { const hv = hash(x * 7 + y * 53); if (hv > 0.62 - y * 0.008) R(c, x, hz + y, hv > 0.85 ? 2 : 1, 1, hv > 0.82 ? '#fff4d0' : '#f0c878'); } }
  R(c, 0, hz, 96, 1, '#f8e4b8');
  c.drawImage(sunBloom(sun.x, sun.y, sun.r, 0.9), 0, 0);
  // the city on the right: low buildings of yellow and brown stone, sunlit on their left faces, moss and greenery on the roofs
  for (let i = 0; i < 9; i++) {
    const bx = 236 + i * 10, bh = 8 + Math.floor(hash(i + 40) * 14), top = hz + 12 - bh, col = i % 2 ? '#d9bd98' : '#cfae88';
    fillTex(c, bx, top, 10, bh + 8, col, 'stone', { bw: 5, bh: 3, grain: 0.5, seed: 50 + i });
    R(c, bx, top, 2, bh + 8, mix(col, '#fff0cc', 0.3)); R(c, bx + 8, top, 2, bh + 8, mix(col, '#5a3a50', 0.25));
    R(c, bx, top, 10, 1, '#f4e4c4');
    if (hash(i + 70) > 0.4) { R(c, bx + 3, top + 6, 2, 3, '#4a3a42'); R(c, bx + 3, top + 6, 2, 1, '#2e2230'); }
    if (hash(i + 90) > 0.35) for (let k = 0; k < 10; k++) if (hash(i * 10 + k) > 0.4) R(c, bx + k, top - (hash(i * 7 + k) > 0.7 ? 2 : 1), 1, hash(i * 7 + k) > 0.7 ? 2 : 1, rampPick(PAL.grass, 0.4 + hash(k + i) * 0.5, bx + k, top));
  }
  // the Lumino Palace with its dome (lit from the left)
  const dx = 292, pal = rampOf('#e6dabc', 7);
  for (let y = hz - 14; y < hz + 20; y++) for (let x = dx - 12; x < dx + 12; x++) R(c, x, y, 1, 1, rampPick(pal, 0.78 - (x - dx + 12) / 24 * 0.5 + (y > hz + 14 ? -0.1 : 0), x, y));
  for (let dy = -10; dy <= 0; dy++) { const hw = Math.floor(Math.sqrt(100 - dy * dy)); for (let x = -hw; x <= hw; x++) R(c, dx + x, hz - 14 + dy, 1, 1, rampPick(pal, 0.95 - (x + hw) / (2 * hw + 1) * 0.65 - (dy < -8 ? 0 : 0.05), dx + x, dy)); }
  R(c, dx - 1, hz - 30, 2, 6, pal[5]); R(c, dx, hz - 32, 1, 2, '#f1b83e'); R(c, dx - 1, hz - 31, 1, 1, '#ffe08a');
  R(c, dx - 12, hz - 14, 24, 2, '#1F5A45'); R(c, dx - 12, hz - 14, 24, 1, '#2d7a5c');
  for (let i = 0; i < 4; i++) { R(c, dx - 9 + i * 6, hz - 8, 2, 4, '#1a2a30'); R(c, dx - 9 + i * 6, hz - 8, 2, 1, '#1F5A45'); }
  // the street: pale cobbles
  fillTex(c, 0, 170, W, 10, '#c9b791', 'stone', { bw: 6, bh: 3, light: 'top', seed: 71 });
  R(c, 0, 170, W, 1, '#e8d8b0');

  const x0 = HALL.x0, x1 = HALL.x1, w = x1 - x0;
  // roof parapet with the emerald band of Syana
  fillTex(c, x0 - 2, 46, w + 4, 9, '#ece0c4', 'plaster', { seed: 81 });
  R(c, x0 - 2, 46, w + 4, 1, '#fff6df'); R(c, x0 - 2, 54, w + 4, 1, '#b8a888');
  R(c, x0 - 2, 50, w + 4, 2, '#1F5A45'); R(c, x0 - 2, 50, w + 4, 1, '#2d7a5c');
  for (let k = 0; k < 26; k++) if (hash(k + 400) > 0.45) R(c, x0 + Math.floor(hash(k + 401) * w), 45 - (hash(k + 402) > 0.6 ? 1 : 0), 2, hash(k + 402) > 0.6 ? 2 : 1, rampPick(PAL.grass, 0.4 + hash(k) * 0.5, k, 45));   // moss and little plants on the roof
  R(c, 226, 12, 1, 35, '#8a7a6a'); R(c, 225, 12, 1, 35, '#b0a090');   // flagpole (the flag is animated)
  // outer walls (the left one catches the sun)
  fillTex(c, x0, 55, 4, 115, '#efe4c8', 'plaster', { seed: 82 }); R(c, x0, 55, 1, 115, '#fff8e4');
  fillTex(c, x1 - 4, 55, 4, 115, '#cfc2a4', 'plaster', { seed: 83 }); R(c, x1 - 1, 55, 1, 115, '#a89a80');
  // the front door, in the wall that faces the city: a dark wooden door, a small emerald awning and a step
  R(c, x1 - 5, 139, 6, 31, '#5a3a22'); R(c, x1 - 4, 140, 4, 30, '#4a2c1c'); R(c, x1 - 4, 140, 1, 30, '#6e4a2c'); R(c, x1 - 1, 155, 1, 2, '#e8a33d');
  R(c, x1 - 1, 135, 9, 2, '#2d7a5c'); R(c, x1 - 1, 137, 11, 2, '#1F5A45'); R(c, x1 + 8, 139, 2, 1, '#e8c36a');
  R(c, x1, 168, 7, 2, '#a89a80'); R(c, x1, 168, 7, 1, '#e8d8b0');
  // upper floor: plum wallpaper with a faint stripe and a little pattern, a dark crown at the top
  fillTex(c, x0 + 4, 55, w - 8, 51, '#5d3f52', 'plaster', { light: 'bottom', grain: 0.5, seed: 84 });
  for (let x = x0 + 8; x < x1 - 4; x += 8) { R(c, x, 58, 1, 48, '#694a5e'); for (let y = 62; y < 104; y += 8) R(c, x + 4, y + ((x >> 3) & 1) * 4, 1, 1, '#7a5870'); }
  R(c, x0 + 4, 55, w - 8, 3, '#3b2a2a'); R(c, x0 + 4, 58, w - 8, 1, '#4e3640');
  // a window with the afternoon sky, low enough that people standing upstairs can look out of it
  const sc = HALL.screen;
  fillTex(c, sc.x - 3, sc.y - 3, sc.w + 6, sc.h + 6, '#efe4c8', 'plaster', { seed: 85 });
  R(c, sc.x - 4, sc.y + sc.h + 3, sc.w + 8, 2, '#cbbd9c'); R(c, sc.x - 4, sc.y + sc.h + 3, sc.w + 8, 1, '#efe4c8');
  paintSkyRect(c, sc.x, sc.y, sc.w, sc.h, [[0, '#6c96cc'], [0.45, '#b4c8d6'], [0.75, '#f0d4a0'], [1, '#f6c27a']]);
  for (let i = 0; i < 4; i++) { const bx = sc.x + 1 + i * 5, bh = 2 + Math.floor(hash(i + 90) * 3); R(c, bx, sc.y + sc.h - bh, 4, bh, i % 2 ? '#d9bd98' : '#cfae88'); R(c, bx, sc.y + sc.h - bh, 1, bh, '#ecd8b4'); }   // the roofs of the city below
  R(c, sc.x + sc.w / 2 - 1, sc.y, 2, sc.h, '#efe4c8'); R(c, sc.x, sc.y + Math.round(sc.h * 0.4) + 1, sc.w, 1, '#efe4c8');
  // shelf with books
  drawParts(c, [[92, 70, 38, 2, '#7a4f30']], 0, 0, 1);
  const books = ['#c2553f', '#2d7a5c', '#e8a33d', '#8b6bb8', '#efe3c6', '#c2553f', '#1F5A45'];
  for (let i = 0; i < 7; i++) { const bx = 94 + i * 4 + (i > 3 ? 3 : 0), by = 62 + (i % 3 === 1 ? 1 : 0), bh = 8 - (i % 3 === 1 ? 1 : 0); R(c, bx, by, 3, bh, books[i]); R(c, bx, by, 1, bh, shadesOf(books[i])[1]); R(c, bx + 2, by, 1, bh, shadesOf(books[i])[0]); R(c, bx, by + 2, 3, 1, '#e8c36a'); }
  // the herb and alchemy bench
  drawParts(c, [[92, 92, 38, 3, '#8a5a34'], [94, 95, 2, 11, '#6a4226'], [126, 95, 2, 11, '#6a4226'], [96, 104, 30, 1, '#6a4226']], 0, 0, 1);
  const flask = (parts) => drawParts(c, parts, 0, 0, 1);
  flask([[97, 85, 4, 7, '#b98aff'], [98, 82, 2, 3, '#d8ccae'], [98, 86, 1, 3, '#efe0ff', 1]]);
  flask([[105, 86, 7, 6, '#6fd8c4'], [107, 83, 3, 3, '#d8ccae'], [106, 87, 2, 2, '#c8fff4', 1]]);
  flask([[116, 80, 3, 12, '#e8a33d'], [116, 78, 3, 2, '#d8ccae'], [116, 82, 1, 5, '#f7d27a', 1]]);
  flask([[121, 88, 5, 4, '#c2553f'], [122, 86, 3, 2, '#d8ccae']]);
  // the bed
  { const bx = HALL.bed, col = '#5f9e8a';
    drawParts(c, [[bx, 96, 2, 10, '#5a3a22'], [bx + 22, 99, 2, 7, '#5a3a22'], [bx, 100, 24, 4, '#7a4f30'], [bx + 2, 97, 6, 3, '#efe4c8'], [bx + 7, 98, 15, 3, col], [bx + 7, 98, 15, 1, '#8cc0ac', 1]], 0, 0, 1); }
  // the floor between the two stories: wooden boards
  fillTex(c, x0 + 4, 106, w - 8, 6, '#7a4f30', 'wood', { plank: 3, seed: 86 });
  R(c, x0 + 4, 106, w - 8, 1, '#a87a4a'); R(c, x0 + 4, 111, w - 8, 1, '#2e1e1e');
  // ground floor: plaster above, wooden wainscot below
  fillTex(c, x0 + 4, 112, w - 8, 34, '#5e4840', 'plaster', { light: 'bottom', grain: 0.6, seed: 87 });
  fillTex(c, x0 + 4, 146, w - 8, 20, '#6e4b33', 'woodV', { plank: 12, seed: 88 });
  R(c, x0 + 4, 146, w - 8, 1, '#9a6a44'); R(c, x0 + 4, 147, w - 8, 1, '#4a3022');
  // back door
  fillTex(c, 92, 136, 14, 30, '#efe4c8', 'plaster', { seed: 89 });
  fillTex(c, 94, 138, 10, 28, '#4a2c1c', 'woodV', { plank: 5, seed: 90 });
  R(c, 102, 151, 2, 2, '#e8a33d'); R(c, 102, 151, 1, 1, '#fff0b0');
  // notice board
  drawParts(c, [[110, 126, 16, 13, '#8a5a34'], [111, 127, 14, 11, '#a87a4a', 1]], 0, 0, 1);
  drawParts(c, [[113, 129, 4, 4, '#efe3c6'], [118, 128, 4, 5, '#e6d6ae'], [113, 134, 5, 3, '#e6d6ae'], [119, 134, 4, 3, '#efe3c6']], 0, 0, 1, 1, { flat: true, ink: '#6a4a30' });
  R(c, 114, 129, 1, 1, '#c2553f'); R(c, 119, 128, 1, 1, '#c2553f'); R(c, 121, 135, 1, 1, '#2d7a5c');
  // the two wall maps (the owner's maps of Umaer and of the Ithos Sea, with Seneo marked)
  paintWallMap(c, 130, 114);
  paintWallMap(c, 206, 58, ITHOS_ROWS, ITHOS_SENEO);
  // map table
  drawParts(c, [[138, 152, 44, 3, '#8a5a34'], [140, 155, 3, 11, '#6a4226'], [177, 155, 3, 11, '#6a4226'], [146, 149, 8, 3, '#e6d6ae'], [163, 148, 3, 4, '#b98aff'], [172, 147, 2, 5, '#efe3c6']], 0, 0, 1);
  // storage: a shelf with spots for the stored items (drawn in drawHallLive), and crates underneath
  drawParts(c, [[196, 128, 2, 38, '#5a3a22'], [226, 128, 2, 38, '#5a3a22'], [196, 142, 32, 2, '#8a5a34'], [196, 156, 32, 2, '#8a5a34'], [196, 128, 32, 2, '#7a4f30'],
    [199, 159, 12, 7, '#9a6a40'], [201, 161, 8, 1, '#7a4f30', 1], [214, 160, 9, 6, '#a8784a'], [216, 162, 5, 1, '#7a4f30', 1]], 0, 0, 1);
  // ground floor bottom
  fillTex(c, x0 + 4, 166, w - 8, 4, '#7a4f30', 'wood', { plank: 4, seed: 91 }); R(c, x0 + 4, 166, w - 8, 1, '#a87a4a');
  // lighting inside the building: two warm lamps and the window, soft shadow in the corners
  relight(cv, [{ x: 200, y: 66, r: 70, i: 0.45, col: WARM }, { x: 214, y: 121, r: 80, i: 0.45, col: WARM }, { x: 160, y: 89, r: 46, i: 0.3, col: WARM }, { x: 99, y: 150, r: 30, i: 0.12, col: WARM }],
    { amb: 0.82, ambCol: [0.95, 0.92, 1], rect: [x0 + 4, 55, w - 8, 115] });
  HALL_BG = cv;
}
// Lamp glow, the waving flag, sparkles on the bay
function drawHallLive(c, t) {
  LIGHT_X = -1;
  for (let i = 0; i < 14; i++) {   // the flag: each column waves, and its light changes with the ripple
    const wv = Math.sin(t * 0.004 + i * 0.6), o = Math.round(wv * 1.2), lit = Math.cos(t * 0.004 + i * 0.6) > 0.3;
    R(c, 227 + i, 13 + o, 1, 4, lit ? '#2d7a5c' : '#1F5A45'); R(c, 227 + i, 17 + o, 1, 4, lit ? '#fff6df' : '#e0d2b2');
  }
  for (let k = 0; k < 6; k++) { if (Math.sin(t * 0.003 + k * 1.7) > 0.6) R(c, 20 + Math.floor(hash(k + 5) * 50), 153 + Math.floor(hash(k + 9) * 14), 2, 1, '#ffffff'); }
  // hanging lamps (one per floor), kept clear of the wall decorations
  for (const [lx, top, y] of [[200, 58, 63], [214, 112, 118]]) {
    R(c, lx, top, 1, y - top, '#3b2a2a');
    const fl = 0.85 + Math.sin(t * 0.01 + lx) * 0.08 + Math.sin(t * 0.023) * 0.05;
    glowAt(c, lx, y + 3, 18, 12, '#ffcf6a', 0.16 * fl);
    drawParts(c, [[lx - 3, y, 7, 5, '#e8a33d'], [lx - 2, y + 1, 5, 3, '#fff3cf', 1], [lx - 2, y - 1, 5, 1, '#5a3a22']], 0, 0, 1);
    glowAt(c, lx, y + 3, 5, 3, '#fff3cf', 0.3 * fl);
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
  mainSpots().map(i => S.store[i]).forEach((name, i) => { const s = HALL.slots[i]; if (s && ICON_CV[name]) c.drawImage(ICON_CV[name], s[0] - 1, s[1] - 1); });
}
// a bobbing "!" over someone waiting at the front door
function drawVisitorMark(c, x, y, t) {
  const o = Math.round(Math.sin(t * 0.005));
  R(c, x - 2, y - 8 + o, 5, 10, INK);
  R(c, x - 1, y - 7 + o, 3, 5, '#ffd86b'); R(c, x - 1, y - 1 + o, 3, 2, '#ffd86b');
}
// Someone resting in bed: head on the pillow, a lump under the blanket, and z's floating up
function drawSleeper(c, id, t) {
  const bx = HALL.bed, col = { johr: '#5f9e8a', ashala: '#6a62b8', yann: '#8a4a3a', ronan: '#6a4a30', lukas: '#c8823a', coreek: '#aa5624', ulnora: '#2e3c76' }[id];
  const hair = { johr: '#7a5230', ashala: '#1c1220', yann: '#c2553f', ronan: '#4a3428', lukas: '#d6c4d0', coreek: '#b2a6ae', ulnora: '#2e1a28' }[id], skin = { johr: '#f3dccb', ashala: '#a8714a', yann: '#c0906c', ronan: '#eed8c8', lukas: '#f1e3e3', coreek: '#f0eaee', ulnora: '#b88056' }[id];   // Lukas has no hair
  drawParts(c, [[bx + 2, 92, 6, 5, skin], [bx + 2, 92, 6, 2, hair], [bx + 7, 95, 15, 4, col]], 0, 0, 1);
  if (id === 'lukas') { R(c, bx + 1, 95, 2, 2, '#e86a8a'); R(c, bx + 8, 94, 2, 2, '#e86a8a'); }   // his gills
  if (id === 'johr') { R(c, bx + 3, 90, 2, 2, '#5a4cb8'); R(c, bx + 4, 91, 1, 1, '#f2c84a'); }
  const ph = (t / 1600) % 1;
  c.globalAlpha = 1 - ph; R(c, bx + 6 + ph * 6, 88 - ph * 12, 3, 1, '#f4ecd8'); R(c, bx + 7 + ph * 6, 89 - ph * 12, 1, 1, '#f4ecd8'); R(c, bx + 6 + ph * 6, 90 - ph * 12, 3, 1, '#f4ecd8'); c.globalAlpha = 1;
}

// =====================================================================
// DESERT (Edge of the Veiled Desert): rust-colored hard stone and soil, side-scrolling, walking toward the sun
// =====================================================================
// Painted in the painterly style (ART_STYLE.md): every layer is built once as a picture that repeats sideways,
// then scrolled at its own speed. Far layers fade toward the sky; the low sun on the right lights right-facing sides.
const DES = { horizon: 118, ground: 144, feet: 163, speed: 0.018 };   // speed = pixels of ground per ms of walking
let DESERT_BG = null, DES_L = null;
function paintDesertBG() {
  LIGHT_X = 1;
  const hz = DES.horizon, p = painter(W, hz + 2), sky = PAL.smooth(PAL.sky, 2);
  for (let y = 0; y < hz + 2; y++) for (let x = 0; x < W; x++) p.set(x, y, gradPick(sky, y / hz, x, y));
  for (let y = -SUN.r - 1; y <= SUN.r + 1; y++) for (let x = -SUN.r - 1; x <= SUN.r + 1; x++) {   // the sun disc
    const d = Math.hypot(x, y);
    if (d <= SUN.r - 2) p.set(SUN.x + x, SUN.y + y, '#fffcf0');
    else if (d <= SUN.r || (d <= SUN.r + 0.8 && bayer(x, y) < 0.5)) p.set(SUN.x + x, SUN.y + y, '#ffefbe');
  }
  DESERT_BG = p.done();
  DES_L = {
    clouds: paintClouds(),
    far: paintMesas({ P: 960, h: 30, seg: 64, chance: 0.75, min: 7, max: 18, ramp: PAL.mesaFar, seed: 101, base: 2.5, grain: 0.15 }),
    plain: paintPlain(),
    mid: paintMesas({ P: 960, h: 40, seg: 96, chance: 0.7, min: 12, max: 30, ramp: PAL.mesaMid.map(col => mix(col, '#d8a894', 0.16)), seed: 202, base: 1, grain: 0.3, strata: true }),
    ledge: paintMesas({ P: 960, h: 14, seg: 96, chance: 0.5, min: 4, max: 10, ramp: PAL.rust.slice(1), seed: 303, base: 0, grain: 0.45, strata: true, round: true }),
    ground: paintGround(),
    fore: paintFore(),
    water: paintWater(),
    bankFar: paintBank(6, 1, 404), bankNear: paintBank(6, 0, 505),
  };
}
// Clouds: big cumulus lower down and small flat ones higher up. Cool lavender shade, a sunlit rim on the right,
// golden undersides from the low sun, and the lower (further) ones fade into the sky.
function paintClouds() {
  const P = 640, Hh = 84, p = painter(P, Hh), clouds = [];
  for (let i = 0; i < 8; i++) {
    const big = i % 3 !== 0, hh = k => hash(i * 11 + k);
    const cx = Math.floor((i + hh(2) * 0.6) * P / 8), base = big ? 50 + Math.floor(hh(4) * 26) : 14 + Math.floor(hh(4) * 18);
    const wc = big ? 46 + hh(5) * 56 : 24 + hh(5) * 28, hc = big ? 12 + hh(6) * 12 : 4 + hh(6) * 4, n = big ? 7 : 4, puffs = [];
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n, r = hc * (0.45 + 0.55 * Math.sin(f * Math.PI)) * (0.75 + hash(i * 31 + k) * 0.45);
      puffs.push([cx - wc / 2 + f * wc + (hash(i * 97 + k) - 0.5) * 8, base - r * 0.55, r]);
    }
    clouds.push({ base, puffs, sy: big ? 1.1 : 2.2 });
  }
  const M = new Int8Array(P * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < P; x++) {
    const nn = (vnoise(x / 5, y / 4, 7, P / 5) - 0.5) * 0.55;
    clouds.forEach((cl, i) => {
      if (y > cl.base || M[y * P + x]) return;
      for (const [px, py, r] of cl.puffs) {
        const ex = ((x - px) % P + P * 1.5) % P - P / 2, ey = (y - py) * cl.sy;
        if (ex * ex + ey * ey < r * r * (1 + nn)) { M[y * P + x] = i + 1; break; }
      }
    });
  }
  const m = (x, y) => y < 0 || y >= Hh ? 0 : M[y * P + ((x % P) + P) % P];
  for (let y = 0; y < Hh; y++) for (let x = 0; x < P; x++) {
    const id = m(x, y);
    if (!id) continue;
    const cl = clouds[id - 1];
    let l = x, r = x;
    while (m(l - 1, y) && x - l < 90) l--;
    while (m(r + 1, y) && r - x < 90) r++;
    const u = (x - l) / Math.max(1, r - l);
    let s = 0.2 + 0.55 * u + (fbm(x / 8, y / 5, 11, P / 8) - 0.5) * 0.4;
    if (!m(x, y - 1) || !m(x, y - 2)) s += 0.15;
    if (!m(x - 1, y) && !m(x, y - 1)) s -= 0.2;
    if (!m(x + 1, y) || !m(x + 2, y + 1)) s = 0.97;
    let col = rampPick(PAL.cloud, s, x, y);
    if (y >= cl.base - 1 || (y === cl.base - 2 && bayer(x, y) < 0.5)) col = mix(col, '#f6c48a', 0.5);
    p.set(x, y, mix(col, gradPick(PAL.sky, (y + 4) / DES.horizon, x, y), 0.12 + 0.4 * (y / Hh)));
  }
  return p.done();
}
// Mesas and ledges: flat tops, steep cliffs and spreading slopes of rubble. o = { P, h, seg, chance, min, max, ramp, seed,
// base (height of the low ground between them), grain, strata (rock layers), round (softer corners) }
function paintMesas(o) {
  const P = o.P, hts = new Float32Array(P);
  for (let x = 0; x < P; x++) hts[x] = o.base ? o.base * (0.5 + vnoise(x / 24, 0, o.seed + 9, P / 24)) : 0;
  for (let s = 0; s < P / o.seg; s++) {
    const hh = k => hash(o.seed + s * 7 + k);
    if (hh(0) > o.chance) continue;
    const top = o.min + hh(1) * (o.max - o.min), w = o.seg * (0.2 + hh(2) * 0.4), cx = s * o.seg + o.seg / 2 + (hh(3) - 0.5) * o.seg * 0.3;
    const talus = top * 1.2 + 4;
    for (let x = Math.floor(cx - w / 2 - talus); x <= cx + w / 2 + talus; x++) {
      const d = Math.max(0, Math.abs(x - cx) - w / 2);
      let v = d <= 0 ? top : o.round ? top * Math.pow(Math.max(0, 1 - d / talus), 1.3) : d <= 2 ? top - d * top * 0.18 : top * 0.62 * Math.pow(Math.max(0, 1 - (d - 2) / talus), 1.6);
      if (d <= 0) v -= (vnoise(x / 3, 0, o.seed + 4, P / 3) < 0.3 ? 1 : 0);
      const wx = ((x % P) + P) % P;
      hts[wx] = Math.max(hts[wx], v);
    }
  }
  const H2 = (x) => hts[((x % P) + P) % P], p = painter(P, o.h);
  for (let x = 0; x < P; x++) {
    const top = Math.round(H2(x));
    if (top <= 0) continue;
    const slope = (H2(x - 1) - H2(x + 1)) / 2;   // positive = this side faces right, toward the sun
    for (let k = 0; k < top; k++) {
      const hh = top - k, y = o.h - hh;
      let s = 0.45 + Math.max(-0.33, Math.min(0.38, slope * 0.3));
      if (H2(x + 3) < H2(x) - 3) s += 0.25;        // the sunlit end of a cliff
      if (H2(x - 3) < H2(x) - 3) s -= 0.18;        // the shaded end
      if (o.strata && Math.abs(slope) < 0.4) s += (Math.floor((y + (x >> 5)) / 3) % 2 ? -0.07 : 0.05);
      if (k === 0) s += 0.28;                      // the top edge catches the light
      s += (fbm(x / 4, y / 3, o.seed, P / 4) - 0.5) * (o.grain || 0);
      s -= Math.max(0, 3 - hh) * 0.04;             // a little darker where it meets the ground
      p.set(x, y, rampPick(o.ramp, s, x, y));
    }
  }
  return p.done();
}
// The flat plain between the mesas and the near ground: hazy and pale far away, deeper rust up close, with dots of scrub.
function paintPlain() {
  const P = 960, Hh = DES.ground - DES.horizon, p = painter(P, Hh), ramp = PAL.plain.slice().reverse();
  for (let y = 0; y < Hh; y++) for (let x = 0; x < P; x++) {
    const d = y / (Hh - 1);
    const s = 0.95 - d * 0.7 + (fbm(x / 16, y / (1 + 2 * d), 21, P / 16) - 0.5) * 0.5 + (vnoise(x / 6, y, 23, P / 6) - 0.5) * 0.15;
    p.set(x, y, rampPick(ramp, s, x, y));
    const sc = hash(x * 31 + y * 977 + 5);
    if (sc < 0.01 + 0.03 * d) { p.set(x, y, PAL.sage[d > 0.4 ? 1 : 2]); if (d > 0.55) p.set(x + 1, y, PAL.sage[4]); }
  }
  return p.done();
}
// The near ground: hard, cracked slabs of rust-red stone. A crack's lower-right lip catches the light. Pebbles cast tiny shadows left.
function paintGround(ramp) {
  ramp = ramp || PAL.rust;
  const P = 960, Hh = H - DES.ground, p = painter(P, Hh), cw = 24, ch = 8, nx = P / cw;
  const pt = (i, j) => { const ii = ((i % nx) + nx) % nx; return [i * cw + hash(ii * 17 + j * 131 + 5) * cw, j * ch + hash(ii * 29 + j * 71 + 9) * ch, hash(ii * 13 + j * 37 + 3)]; };
  const E = new Float32Array(P * Hh), T = new Float32Array(P * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < P; x++) {
    const ci = Math.floor(x / cw), cj = Math.floor(y / ch);
    let d1 = 1e9, d2 = 1e9, tone = 0;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const [px, py, tn] = pt(i, j), d = Math.hypot((x - px) / 3, y - py);
      if (d < d1) { d2 = d1; d1 = d; tone = tn; } else if (d < d2) d2 = d;
    }
    E[y * P + x] = d2 - d1; T[y * P + x] = tone;
  }
  const crack = (x, y) => y >= 0 && y < Hh && E[y * P + ((x % P) + P) % P] < 0.45;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < P; x++) {
    const d = y / (Hh - 1);
    let s = 0.66 - d * 0.3 + (T[y * P + x] - 0.5) * 0.2 + (fbm(x / 5, y / 3, 41, P / 5) - 0.5) * 0.3;
    if (y === 0) s += 0.15;
    if (crack(x, y)) s = 0.12 + (y > 0 && crack(x, y - 1) ? 0 : 0.05);
    else if (crack(x - 1, y - 1) || crack(x, y - 1)) s += 0.22;
    p.set(x, y, rampPick(ramp, s, x, y));
  }
  for (let i = 0; i < 260; i++) {   // pebbles
    const x = Math.floor(hash(i * 7 + 900) * P), y = 3 + Math.floor(hash(i * 7 + 901) * (Hh - 4)), big = hash(i * 7 + 902) < 0.3;
    p.set(x - 1, y, ramp[1]); p.set(x, y, ramp[6]); if (big) { p.set(x + 1, y, ramp[7]); p.set(x, y - 1, ramp[6]); p.set(x - 2, y, ramp[2]); }
  }
  return p.done();
}
// Dark scrub very close to the viewer, at the bottom edge (scrolls faster than the ground). Kept low so it never hides anyone.
function paintFore() {
  const P = 1280, Hh = 16, p = painter(P, Hh);
  for (let k = 0; k < 6; k++) {
    const cx = Math.floor((k + 0.2 + hash(k + 70) * 0.6) * P / 6), wd = 18 + hash(k + 71) * 26;
    for (let x = Math.floor(cx - wd / 2); x < cx + wd / 2; x++) {
      const f = 1 - Math.abs(x - cx) / (wd / 2), ht = Math.round(f * (5 + hash(k + 72) * 8) * (0.6 + 0.8 * vnoise(x / 2, k, 73, 0)));
      for (let y = Hh - ht; y < Hh; y++) p.set(((x % P) + P) % P, y, y === Hh - ht && (x & 1) ? '#5a3430' : y < Hh - ht + 2 ? '#3e2228' : '#2a1620');
    }
  }
  return p.done();
}
// The Haven River's water reflects the sky: golden where it mirrors the horizon (far side), bluer up close.
function paintWater() {
  const p = painter(W, 9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < W; x++) p.set(x, y, rampPick(PAL.water, y / 8 + (vnoise(x / 10, y, 61, 0) - 0.5) * 0.2, x, y));
  return p.done();
}
// a river bank of lush grass with sunlit tips. up = 1 for the far bank (grass stands up from the bottom edge)
function paintBank(Hh, up, seed) {
  const P = 960, p = painter(P, Hh);
  for (let x = 0; x < P; x++) {
    const ht = Math.max(1, Math.round(1 + vnoise(x / 4, 0, seed, P / 4) * 3 + (hash(x + seed) < 0.15 ? 2 : 0)));
    const g = up ? Hh - 1 : 1;   // ground line
    for (let k = 0; k < ht; k++) p.set(x, g - k, k === ht - 1 ? PAL.grass[(x & 3) === 1 ? 6 : 5] : rampPick(PAL.grass, 0.25 + k * 0.15, x, g - k));
    if (!up) { p.set(x, 0, PAL.wood[1 + (x & 1)]); for (let y = 2; y < Hh; y++) p.set(x, y, rampPick(PAL.grass, 0.35 + (vnoise(x / 3, y, seed + 1, P / 3) - 0.5) * 0.4, x, y)); }
    else p.set(x, Hh - 1, PAL.grass[2]);
  }
  return p.done();
}
// ---- things that stand on the ground: shaded sprites, each with a long shadow to the left ----
const BOULDER = ['#2e1a22', '#4e2c2e', '#6e4038', '#8e5644', '#ac7058', '#c88c6c'];
function drawRock(c, x, y, v) {
  v = v || 0;
  const w = 8 + v * 3, h = 5 + v * 2;
  const cv = sprite('rock' + v, () => litSprite(w, h, (px, py) => {
    const ex = (px + 0.5 - w / 2) / (w / 2), ey = (py + 0.5 - h) / h;
    return ex * ex + ey * ey * 1.1 < 1 + (vnoise(px / 2, py / 2, 81 + v, 0) - 0.5) * 0.5;
  }, BOULDER, { grain: 0.35, seed: 82 + v, top: 0.22 }));
  blitFoot(c, cv, x + 4, y);
}
// short barrel cactus (kind 0, with a pink flower) and short saguaro-style cactus (kind 1)
function drawCactus(c, x, y, kind) {
  const cv = kind === 0 ? sprite('cactus0', () => {
    const cv = litSprite(7, 8, (px, py) => { const ex = (px + 0.5 - 3.5) / 3.5, ey = (py + 0.5 - 4.5) / 4.5; return ex * ex + ey * ey < 1; },
      PAL.cactus, { shadeFn: (px, py, s) => s - (px % 2 ? 0 : 0.1), top: 0.2 });
    const k = cv.getContext('2d'); R(k, 3, 0, 2, 1, '#e87a9a'); R(k, 3, 1, 2, 1, '#f4a8bc'); R(k, 4, 0, 1, 1, '#ffd2dc');
    return cv;
  }) : sprite('cactus1', () => litSprite(11, 14, (px, py) =>
    (px >= 4 && px <= 6 && py >= 0 && !(py === 0 && (px === 4 || px === 6))) ||          // trunk with a rounded top
    (px >= 1 && px <= 2 && py >= 3 && py <= 8 && !(py === 3 && px === 1)) || (px >= 1 && px <= 4 && py >= 7 && py <= 8) ||   // left arm
    (px >= 8 && px <= 9 && py >= 5 && py <= 10 && !(py === 5 && px === 9)) || (px >= 6 && px <= 9 && py >= 9 && py <= 10),   // right arm
  PAL.cactus, { shadeFn: (px, py, s) => s - (px === 5 && py > 1 ? 0.12 : 0), top: 0.2 }));
  blitFoot(c, cv, x + (kind === 0 ? 3 : 5), y);
}
// short woody desert scrub: bare twisty stems under clumps of dusty sage leaves
function drawBush(c, x, y, big) {
  const cv = sprite('bush' + (big ? 1 : 0), () => {
    const w = big ? 17 : 12, h = 12, [cv, k] = makeCanvas(w + 2, h + 2);
    const clumps = big ? [[3, 4, 2.8], [8, 2.5, 3.2], [12, 5, 2.6], [6, 6, 2.2], [14, 7, 2]] : [[3, 4, 2.6], [7, 2.5, 3], [9, 6, 2.2]];
    k.fillStyle = PAL.wood[2];
    for (const [cx, cy] of clumps) { const sx = Math.round(w / 2); for (let t = 0; t <= 1; t += 0.1) k.fillRect(Math.round(sx + (cx - sx) * t), Math.round(h + 1 - (h + 1 - cy - 2) * t), 1, 1); }
    k.fillStyle = PAL.wood[3]; k.fillRect(Math.round(w / 2) + 1, h - 3, 1, 3);
    k.drawImage(litSprite(w, h - 3, (px, py) => clumps.some(([cx, cy, r]) => Math.hypot(px + 0.5 - cx, (py + 0.5 - cy) * 1.2) < r * (0.85 + vnoise(px, py, 91, 0) * 0.35)),
      PAL.sage, { grain: 0.5, seed: 92, top: 0.2 }), 0, 0);
    return cv;
  });
  blitFoot(c, cv, x + 5, y + 1);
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
// a patch of lush grass (dithered, sunlit tips on top), drawn pixel by pixel
function grassPatch(c, x, y, w, h, seed) {
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const edge = Math.min(i, w - 1 - i);
    if (edge < 2 && hash(i * 7 + j * 31 + seed) < 0.5) continue;   // ragged ends
    c.fillStyle = rampPick(PAL.grass, 0.75 - j / h * 0.5 + (vnoise(i / 3, j, seed, 0) - 0.5) * 0.4, x + i, y + j);
    c.fillRect(x + i, y + j, 1, 1);
  }
}
function drawVillage(c, x, y) {
  for (let i = 0; i < 7; i++) grassPatch(c, x - 6 + i * 14, y + 2, 11, 3, 300 + i);
  const house = (hx, hy, w, h, door) => drawParts(c, [[0, -h, w, h, '#c9a27a'], [0, -h, 4, h, '#a9845e', 1], [-1, -h - 2, w + 2, 3, '#8a6a4a'], [Math.floor(w / 2) - 2, -door, 4, door, '#5a3a22', 1], [2, -h + 3, 3, 3, '#4a3a2a', 1]], hx, hy, 1);
  house(x, y, 18, 14, 8); house(x + 26, y + 1, 22, 17, 9); house(x + 58, y, 16, 12, 7);
  R(c, x + 51, y - 10, 1, 10, '#6a4630'); R(c, x + 50, y - 12, 3, 3, '#6a9a4a');   // a small tree beside the road
}
function drawWaystone(c, x, y) {
  // an old weathered standing stone, slightly leaning, with faded carved lines, sitting in a little skirt of rubble
  const cv = sprite('waystone', () => {
    const w = 12, h = 19, cv = litSprite(w, h, (px, py) => {
      const lean = Math.round((h - py) * 0.08), l = 1 + lean - (py < 3 ? 1 - Math.floor(py / 2) : 0) + (py < 1 ? 1 : 0), r = 10 + lean - (py < 2 ? 1 : 0);
      return px >= l && px <= r && !(py === 0 && (px === l || px === r)) && vnoise(px / 2, py / 2, 111, 0) > 0.08;
    }, PAL.stone, { grain: 0.4, seed: 112, top: 0.2 });
    const k = cv.getContext('2d');
    k.fillStyle = PAL.stone[1];
    for (const [rx, ry, rw] of [[4, 5, 4], [3, 8, 5], [4, 11, 3], [6, 14, 2]]) k.fillRect(rx, ry, rw, 1);   // carved lines
    k.fillStyle = PAL.stone[4]; for (const [rx, ry, rw] of [[4, 6, 4], [3, 9, 5], [4, 12, 3]]) k.fillRect(rx, ry, rw, 1);
    k.fillStyle = '#7c955c'; k.fillRect(2, 15, 2, 1); k.fillRect(2, 16, 1, 3); k.fillRect(10, 17, 2, 2);   // lichen at the foot
    return cv;
  });
  castShadow(c, x + 5, y - 1, 12, 26);
  blitFoot(c, cv, x + 5, y);
  drawRock(c, x - 6, y + 1, 0); drawRock(c, x + 9, y + 2, 0);
}
// The Haven River (Difficulty 1): a green bank, a band of water with moving ripples, and a near bank
function drawRiver(c, t, scroll) {
  const gy = DES.ground, L = DES_L, wy = gy + 4;
  c.drawImage(L.water, 0, wy);
  // the sun's shimmering golden streak on the water, right under the sun
  const fr = Math.floor(t / 160);
  for (let r = 0; r < 9; r++) {
    const half = 2 + Math.round(r * 1.4);
    for (let x = SUN.x - half; x <= SUN.x + half; x += 2) {
      const hv = hash(x * 13 + r * 71 + fr * 7);
      if (hv > 0.42) R(c, x, wy + r, hv > 0.8 ? 2 : 1, 1, hv > 0.7 ? '#fff6d8' : '#ffd98a');
    }
  }
  // ripples drifting downstream: light on the far (golden) part, pale blue up close
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(((hash(i + 900) * W * 2 - scroll * 0.6 - t * 0.012 * (0.5 + hash(i + 950))) % W + W) % W), r = 1 + Math.floor(hash(i + 990) * 7);
    R(c, x, wy + r, 3 + (i % 3), 1, r < 3 ? '#fbe6bc' : '#a9c8da');
    R(c, x + 1, wy + r + 1, 2, 1, PAL.water[Math.min(7, r + 2)]);
  }
  drawStrip(c, L.bankFar, scroll, gy - 1);
  drawStrip(c, L.bankNear, scroll, gy + 12);
}
// a small reed boat; the rower bobs a little
function drawReedBoat(c, x, y, t) {
  const b = Math.round(Math.sin(t / 500));
  drawParts(c, [[x, y - 4 + b, 22, 4, '#c9a860'], [x - 3, y - 6 + b, 4, 3, '#c9a860'], [x + 21, y - 6 + b, 4, 3, '#c9a860'], [x + 3, y - 3 + b, 16, 1, '#a88848', 1],
    [x + 9, y - 10 + b, 4, 6, '#e9d9b0'], [x + 8, y - 12 + b, 6, 2, '#8a5a34']], 0, 0, 1);
}
// world x of the scroll (ground pixels walked). Props are placed in world coordinates.
function drawDesert(c, t, scroll, fx, chars) {
  if (fx && fx.scene === 'narrows') { drawNarrows(c, t, scroll, chars); return; }
  if (!DES_L) paintDesertBG();
  LIGHT_X = 1;
  const L = DES_L, hz = DES.horizon, gy = DES.ground;
  // back to front: sky, clouds, far mesas, the plain (each row scrolls faster the nearer it is), middle buttes,
  // horizon haze and the sun's glow (which wash out everything far away), low ledges, then the near ground
  c.drawImage(DESERT_BG, 0, 0);
  drawStrip(c, L.clouds, t * 0.0012 + scroll * 0.03, 2);
  drawStrip(c, L.far, scroll * 0.05, hz + 2 - L.far.height);
  const ph = gy - hz;
  for (let r = 0; r < ph; r++) { const d = r / (ph - 1); drawStripRow(c, L.plain, r, scroll * (0.1 + 0.4 * d * d), hz + r); }
  drawStrip(c, L.mid, scroll * 0.13, hz + 7 - L.mid.height);
  c.drawImage(hazeBand(hz, 20, 10, '#f8d6ac', 0.36), 0, hz - 20);
  c.drawImage(sunBloom(), 0, 0);
  drawStrip(c, L.ledge, scroll * 0.5, gy + 2 - L.ledge.height);
  const off3 = scroll;
  drawStrip(c, L.ground, off3, gy);
  const river = !!(fx && fx.river);
  if (river) drawRiver(c, t, scroll);
  // Everything that stands on the ground (rocks, plants, event props, and the walkers) is sorted by its base line,
  // so whatever is nearer the bottom of the picture is drawn in front. Shadows (sh) are all drawn first, under everything.
  const items = [];
  const add = (y, fn, sh) => items.push({ y, fn, sh });
  for (let seg = Math.floor(off3 / 30) - 1; seg < (off3 + W) / 30 + 1; seg++) {
    const hs = hash(seg + 5000), x = seg * 30 - off3 + Math.floor(hash(seg + 6000) * 18), y = (river ? gy + 19 : gy + 6) + Math.floor(hash(seg + 7000) * (river ? 8 : 12));
    if (hs < 0.16) { const v = hs < 0.05 ? 1 : 0; add(y, () => drawRock(c, x, y, v), () => castShadow(c, x + 4, y, 8 + v * 3, 10 + v * 5)); }
    else if (hs < 0.23) { const k = hs < 0.19 ? 0 : 1; add(y, () => drawCactus(c, x, y, k), () => castShadow(c, x + 3 + k * 2, y, 6 + k * 2, 12 + k * 8)); }
    else if (hs < 0.28) add(y, () => drawBush(c, x, y, false), () => castShadow(c, x + 5, y, 10, 16));
  }
  // props from events (in world coordinates)
  if (fx) for (const p of fx.props) {
    const x = Math.round(p.x - off3);
    if (x < -80 || x > W + 80) continue;
    if (p.kind === 'waystone') add(gy + 14, () => drawWaystone(c, x, gy + 14));
    else if (p.kind === 'caravan') {
      add(gy + 10, () => drawWagon(c, x, gy + 10), () => castShadow(c, x + 13, gy + 10, 26, 30)); add(gy + 8, () => drawWagon(c, x + 34, gy + 8), () => castShadow(c, x + 47, gy + 8, 26, 30));
      add(gy + 12, () => { drawParts(c, LOOKS.caravaner(0, (t % 3000) < 150), x + 70, gy + 12, -1, 1, CHAR_INK); R(c, x + 62, gy + 9, 4, 3, '#3a2418'); for (let k = 0; k < 3; k++) { const ph = ((t / 1400) + k / 3) % 1; c.globalAlpha = 0.6 * (1 - ph); R(c, x + 63 + Math.sin(ph * 6) * 2, gy + 6 - ph * 14, 2, 2, '#f4ecd8'); } c.globalAlpha = 1; });
    }
    else if (p.kind === 'cacti') { add(gy + 10, () => drawBush(c, x, gy + 10, true)); add(gy + 12, () => drawCactus(c, x + 18, gy + 12, 0)); add(gy + 11, () => drawCactus(c, x + 28, gy + 11, 1)); add(gy + 13, () => drawCactus(c, x + 40, gy + 13, 0)); add(gy + 10, () => drawCactus(c, x + 48, gy + 10, 0)); }
    else if (p.kind === 'boat') add(gy + 12, () => drawReedBoat(c, x, gy + 12, t));
    else if (p.kind === 'abandoned boat') add(gy + 12, () => drawAbandonedBoat(c, x, gy + 12, t));
    else if (p.kind === 'distant caravan') add(gy + 3, () => drawFarCaravan(c, x, gy + 3));
    else if (p.kind === 'small farm village') add(gy + 9, () => drawVillage(c, x, gy + 9), () => { castShadow(c, x + 9, gy + 9, 18, 22); castShadow(c, x + 37, gy + 10, 22, 26); castShadow(c, x + 66, gy + 9, 16, 20); });
    else if (p.kind === 'flowery meadow') add(gy + 10, () => drawMeadow(c, x, gy + 10, t), () => castShadow(c, x + 57, gy + 10, 4, 40));
    else if (p.kind === 'crystal desert rose') add(gy + 11, () => drawCrystalRose(c, x, gy + 11, t), () => castShadow(c, x + 11, gy + 11, 20, 30));
    else if (p.kind === 'giant arthropod') add(gy + 12, () => drawArthropod(c, x, gy + 12, t), () => castShadow(c, x + 30, gy + 12, 50, 34));
    else if (p.kind === 'channel') { R(c, x - 4, gy + 14, 70, 4, '#3d7a96'); R(c, x - 4, gy + 14, 70, 1, '#7fbfd4'); for (let k = 0; k < 6; k++) drawParts(c, [[x + 8 + k * 9, gy + 8, 1, 7, '#4f7a3c'], [x + 10 + k * 9, gy + 10, 1, 5, '#7fae5c']], 0, 0, 1); R(c, x + 26, gy + 15, 14, 3, '#6a4630'); }
    else if (p.kind === 'glitter') { for (let i = 0; i < 140; i += 2) { const gx = x - 40 + i, gyy = gy + 22 - Math.floor(i / 14); const tw = Math.sin(t * 0.008 + i * 1.3); R(c, gx, gyy, 2, 1, tw > 0.6 ? '#ffffff' : (i % 6 ? '#c9b6ff' : '#8b6bb8')); } }
  }
  // the walkers join the sorting (a walker is drawn before scenery with the same base line)
  for (const w of chars || []) items.push({ y: w.y + 0.5, fn: w.fn, sh: w.x === undefined ? null : () => castShadow(c, w.x, w.y, 10, 22) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) if (it.sh) it.sh();
  for (const it of items) it.fn();
  drawStrip(c, L.fore, scroll * 1.35, H - L.fore.height);   // dark scrub right in front of the viewer
}
// =====================================================================
// THE NARROWS (second Region): a maze of canyons in the western desert. Shadowed cliffs whose tops alone catch the low sun,
// side passages where eyes watch from the dark, a bare stony floor. Same layer idea as the desert above.
// =====================================================================
const NAR = {
  far: ['#5a4670', '#6a5278', '#7c5e80', '#907086', '#a6828a', '#bc968e', '#d4ac92'],
  mid: ['#1e1230', '#2c1a3a', '#3e2442', '#563046', '#704048', '#8e544a', '#ac6c50', '#c88a5c'],
  near: ['#0e0818', '#180e24', '#24142e', '#321c36', '#46283c', '#60383e', '#8a5444'],
  ground: ['#241624', '#38202e', '#4e2c36', '#66383c', '#7e4842', '#945a4c', '#aa705a', '#c08a6e'],
};
let NAR_L = null;
// A canyon wall: blocky tops cut by deep slots, vertical ribs, rock layers. Only the upper part catches the sun.
// o = { P, h, lo, hi (range of the top edge, in picture rows), slot (rows the slots drop to), ramp, seed, glow, haze, hazeK }
function paintWall(o) {
  const P = o.P, top = new Int16Array(P), p = painter(P, o.h);
  for (let x = 0, s = 0; x < P; s++) {
    const hh = k => hash(o.seed + s * 11 + k), slot = s % 3 === 2, w = Math.min(P - x, Math.round(slot ? 5 + hh(1) * 9 : 26 + hh(1) * 52));
    const t = slot ? o.slot - hh(2) * 14 : o.lo + hh(2) * (o.hi - o.lo);
    for (let i = 0; i < w; i++, x++) top[x] = Math.round(t + (vnoise(x / 4, 0, o.seed + 3, P / 4) - 0.5) * 6 + (i < 2 || i > w - 3 ? 3 : 0));
  }
  const T = x => top[((x % P) + P) % P];
  const rib = (x, y) => fbm(x / 8, y / 40, o.seed + 5, P / 8);
  for (let x = 0; x < P; x++) for (let y = Math.max(0, T(x)); y < o.h; y++) {
    const d = y - T(x), band = Math.floor((y + vnoise(x / 16, 0, o.seed + 7, P / 16) * 6) / 7), next = Math.floor((y + 1 + vnoise(x / 16, 0, o.seed + 7, P / 16) * 6) / 7);
    let s = 0.46 + (rib(x, y) - rib(x + 2, y)) * 2.4 + (hash(band * 13 + o.seed) - 0.5) * 0.2;
    if (next !== band) s -= 0.16;
    s += Math.max(0, 1 - d / 30) * 0.24 - (y / o.h) * 0.2;
    if (d === 0) s += 0.34;
    if (T(x + 4) > T(x) + 12) s += 0.24;          // a face turned to the sun
    if (T(x - 4) > T(x) + 12) s -= 0.2;           // and one turned away
    s += (fbm(x / 4, y / 3, o.seed, P / 4) - 0.5) * 0.18;
    let col = rampPick(o.ramp, s, x, y);
    if (o.glow && d < 18 && bayer(x, y) < (1 - d / 18) * o.glow) col = mix(col, '#f29a58', 0.4);
    const hz = Math.max(0, (y - (o.h - 56)) / 56);
    if (o.hazeK) col = mix(col, o.haze, o.hazeK * Math.floor(hz * 5 + bayer(x, y)) / 5);
    p.set(x, y, col);
  }
  return p;
}
// the middle wall with side passages cut into its foot; remembers where they are, so eyes can watch from them
function paintPassages() {
  const o = { P: 960, h: 146, lo: 34, hi: 80, slot: 112, ramp: NAR.mid, seed: 611, glow: 0.8, haze: '#7a5a80', hazeK: 0.4 };
  const p = paintWall(o), holes = [];
  for (let k = 0; k < 6; k++) {
    const cx = Math.floor((k + 0.25 + hash(k + 640) * 0.5) * o.P / 6), w = 14 + Math.floor(hash(k + 641) * 12), h = 28 + Math.floor(hash(k + 642) * 20);
    for (let y = o.h - h - 3; y < o.h; y++) for (let x = cx - w; x <= cx + w; x++) {
      const up = (o.h - y) / h, half = w / 2 * Math.sqrt(Math.max(0, 1 - up * up * up)) + (vnoise(x / 3, y / 4, 650 + k, 0) - 0.5) * 4, dx = x - cx;
      if (Math.abs(dx) > half) continue;
      const wx = ((x % o.P) + o.P) % o.P;
      p.set(wx, y, dx < -half + 2 ? '#563046' : dx > half - 2 ? '#0e0818' : bayer(x, y) < up * 0.6 ? '#1e1230' : '#140a1e');
    }
    holes.push({ x: cx, y: o.h - Math.round(h * 0.45), k });
  }
  return { cv: p.done(), holes };
}
// tall spurs of rock close by, that the team has to walk around
function paintSpurs() {
  const P = 1280, h = 146, p = painter(P, h);
  for (let k = 0; k < 3; k++) {
    const cx = Math.floor((k + 0.3 + hash(k + 700) * 0.4) * P / 3), base = 34 + hash(k + 701) * 24, peak = 34 + Math.floor(hash(k + 704) * 40);
    for (let y = peak; y < h; y++) {
      // a broad leaning buttress: narrow broken crown, wide foot
      const f = (y - peak) / (h - peak), half = base / 2 * (0.3 + 0.45 * Math.sqrt(f) + 0.35 * f * f * f) + (vnoise(y / 18, k, 702, 0) - 0.5) * 6 + (vnoise(y / 3, k, 705, 0) - 0.5) * 2;
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        const u = (x - cx + half) / (2 * half);
        let s = 0.12 + u * u * 0.55 + (fbm(x / 4, y / 9, 703) - 0.5) * 0.4 + (Math.floor((y + (x >> 3)) / 9) % 2 ? -0.05 : 0.04);
        if (x + 1 > cx + half) s = 0.95;
        p.set(((x % P) + P) % P, y, rampPick(NAR.near, s, x, y));
      }
    }
  }
  return p.done();
}
// jagged dark rock right in front of the viewer, low enough never to hide anyone
function paintCrags() {
  const P = 1280, h = 18, p = painter(P, h);
  for (let k = 0; k < 9; k++) {
    const cx = Math.floor((k + 0.2 + hash(k + 720) * 0.6) * P / 9), wd = 14 + hash(k + 721) * 30, ht = 5 + hash(k + 722) * 11;
    for (let x = Math.floor(cx - wd / 2); x < cx + wd / 2; x++) {
      const top = h - Math.max(1, Math.round(ht * (1 - Math.abs(x - cx) / (wd / 2)) + (vnoise(x / 2, k, 723, 0) - 0.5) * 3));
      for (let y = top; y < h; y++) p.set(((x % P) + P) % P, y, y === top && x > cx ? '#4a2c40' : y < top + 2 ? '#24142a' : '#140a1a');
    }
  }
  return p.done();
}
function paintNarrows() {
  LIGHT_X = 1;
  const sky = painter(W, DES.ground + 2), stops = PAL.smooth([[0, '#1c2250'], [0.2, '#2e3c74'], [0.38, '#5a6296'], [0.5, '#a2869a'], [0.62, '#dc9e74'], [1, '#f0b872']], 2);
  for (let y = 0; y < DES.ground + 2; y++) for (let x = 0; x < W; x++) sky.set(x, y, gradPick(stops, y / (DES.ground + 2), x, y));
  NAR_L = {
    sky: sky.done(),
    far: paintWall({ P: 960, h: 146, lo: 14, hi: 58, slot: 92, ramp: NAR.far, seed: 601, glow: 0.7, haze: '#b49aae', hazeK: 0.6 }).done(),
    mid: paintPassages(),
    spurs: paintSpurs(),
    ground: paintGround(NAR.ground),
    crags: paintCrags(),
  };
}
// the lone evergreen of the highlands, with its red berries at the branch tips
function drawEvergreen(c, x, y) {
  const cv = sprite('evergreen', () => {
    const w = 15, h = 20, cv = litSprite(w, h, (px, py) => {
      if (py >= h - 3) return px >= 6 && px <= 8;
      const half = 1 + (py % 5) * 0.9 + py * 0.22;
      return Math.abs(px - 7) <= half;
    }, ['#101e24', '#1a3034', '#244440', '#305a4a', '#427054', '#5c885e'], { grain: 0.6, seed: 781, top: 0.2 });
    const k = cv.getContext('2d');
    for (const [bx, by] of [[5, 6], [11, 9], [4, 12], [9, 14], [13, 15], [2, 16]]) { R(k, bx, by, 2, 1, '#dc3a3a'); R(k, bx, by + 1, 1, 1, '#a81e34'); }
    return cv;
  });
  blitFoot(c, cv, x + 8, y);
}
function drawBones(c, x, y) {
  drawParts(c, [[0, -1, 9, 1, '#d8ccb4'], [-1, -2, 2, 3, '#e8dcc4'], [9, -2, 2, 3, '#e8dcc4'], [12, -4, 5, 4, '#e8dcc4'], [13, -2, 1, 1, '#3a2430', 1], [15, -2, 1, 1, '#3a2430', 1]], x, y, 1);
}
// a warped growth that glows faintly (the Chaos of the place)
function drawGrowth(c, x, y, t, k) {
  const glow = 0.18 + 0.1 * Math.sin(t / 700 + k);
  c.globalAlpha = glow; R(c, x - 2, y - 9, 11, 9, '#8ef0d8'); R(c, x, y - 11, 7, 13, '#8ef0d8'); c.globalAlpha = 1;
  drawParts(c, [[1, -7, 1, 7, '#3a6a64'], [4, -5, 1, 5, '#3a6a64'], [6, -9, 1, 9, '#3a6a64'], [0, -9, 3, 3, '#8ef0d8'], [3, -7, 3, 2, '#5cc8bc'], [5, -11, 3, 3, '#b8ffe8']], x, y, 1);
}
function drawNarrows(c, t, scroll, chars) {
  if (!NAR_L) paintNarrows();
  LIGHT_X = 1;
  const L = NAR_L, gy = DES.ground;
  c.drawImage(L.sky, 0, 0);
  // bats far overhead, now and then
  for (let i = 0; i < 4; i++) {
    const x = Math.round(W + 40 - ((t * (0.012 + i * 0.002) + i * 131) % (W + 160))), y = Math.round(10 + i * 7 + Math.sin(t / 400 + i * 2) * 4), up = Math.floor(t / 180 + i) % 2;
    R(c, x, y, 2, 1, '#241436'); R(c, x - 2, y + (up ? -1 : 1), 2, 1, '#241436'); R(c, x + 2, y + (up ? -1 : 1), 2, 1, '#241436');
  }
  drawStrip(c, L.far, scroll * 0.06, 0);
  const midOff = Math.floor(scroll * 0.2), P = L.mid.cv.width;
  drawStrip(c, L.mid.cv, midOff, 0);
  // eyes open in the dark of the passages, blink, and close again
  for (const h of L.mid.holes) {
    const x = ((h.x - midOff) % P + P) % P;
    if (x < -10 || x > W + 10 || h.k % 3 === 1) continue;
    const ph = (t + h.k * 2300) % 9000;
    if (ph > 4200 || (ph > 2000 && ph < 2160)) continue;
    const col = h.k % 2 ? '#ffd86b' : '#c8ff9a';
    R(c, x - 3, h.y, 2, 1, col); R(c, x + 2, h.y, 2, 1, col);
    if (h.k === 3) { R(c, x - 1, h.y - 4, 1, 1, col); R(c, x + 1, h.y - 4, 1, 1, col); }   // one of them has four
  }
  c.drawImage(hazeBand(gy - 4, 22, 8, '#b494a8', 0.42), 0, gy - 26);   // a pale mist at the foot of the walls, behind the walkers
  drawStrip(c, L.spurs, scroll * 0.55, 0);
  drawStrip(c, L.ground, scroll, gy);
  const items = [];
  const add = (y, fn, sh) => items.push({ y, fn, sh });
  for (let seg = Math.floor(scroll / 34) - 1; seg < (scroll + W) / 34 + 1; seg++) {
    const hs = hash(seg + 8000), x = seg * 34 - Math.floor(scroll) + Math.floor(hash(seg + 8100) * 18), y = gy + 6 + Math.floor(hash(seg + 8200) * 21);
    if (hs < 0.22) { const v = hs < 0.08 ? 1 : 0; add(y, () => drawRock(c, x, y, v), () => castShadow(c, x + 4, y, 8 + v * 3, 8 + v * 4)); }
    else if (hs < 0.28) add(y, () => drawEvergreen(c, x, y), () => castShadow(c, x + 8, y, 10, 20));
    else if (hs < 0.33) add(y, () => drawBones(c, x, y));
    else if (hs < 0.39) add(y, () => drawGrowth(c, x, y, t, seg));
  }
  for (const w of chars || []) items.push({ y: w.y + 0.5, fn: w.fn, sh: w.x === undefined ? null : () => castShadow(c, w.x, w.y, 10, 14) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) if (it.sh) it.sh();
  for (const it of items) it.fn();
  drawStrip(c, L.crags, scroll * 1.35, H - L.crags.height);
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
const SHOP = { x: 160, counter: 125, slots: [[44, 92], [104, 92], [216, 92], [276, 92]], burst: 26 };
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
      if (d <= edge + 1) { c.fillStyle = '#8a4a1a'; c.fillRect(x, y, 1, 1); }
      if (d <= edge) { c.fillStyle = gradPick([[0, '#fff8dc'], [0.4, '#fff0b8'], [0.7, '#f5d46e'], [1, '#e8a83a']], d / edge, x, y); c.fillRect(x, y, 1, 1); }
    }
    STARS.push(cv);
  }
}
let SHOP_BG = null;
// Painterly version (ART_STYLE.md): a warm, shaded stall. Light from the left (the low Seneo sun); no hanging lights.
function paintShopBG() {
  LIGHT_X = -1;
  const [cv, c] = makeCanvas(W, H), cy = SHOP.counter;
  // back wall of the stall: wooden boards with cloth hanging between them
  fillTex(c, 0, 0, W, cy, '#7a5a46', 'woodV', { plank: 16, seed: 120, light: 'top' });
  for (let x = 4; x < W; x += 64) fillTex(c, x, 40, 22, cy - 40, x % 128 ? '#a85a48' : '#3f6a6a', 'cloth', { fold: 3, seed: 121 + x, light: 'top' });
  // two shelves of jars across the whole stall
  for (const sy of [70, 104]) {
    const jars = ['#b98aff', '#6fd8c4', '#e8a33d', '#c2553f', '#efe3c6', '#6fd8c4', '#b98aff', '#e8a33d', '#c2553f'];
    for (let i = 0, x = 4; x < W; i++, x += 20) {
      const col = jars[(i + (sy > 80 ? 4 : 0)) % jars.length], h = 14 + ((i * 7 + sy) % 3) * 2;
      drawParts(c, [[x, sy - h, 11, h, col], [x + 2, sy - h - 3, 7, 3, '#d8ccae'], [x + 3, sy - h + 6, 5, 4, '#efe4c8', 1], [x + 4, sy - h + 7, 3, 1, '#a89a80', 1], [x + 2, sy - h + 2, 1, h - 5, mix(col, '#ffffff', 0.55), 1]], 0, 0, 1);
    }
    fillTex(c, 0, sy, W, 4, '#8a5a34', 'wood', { plank: 4, seed: 122 });
    R(c, 0, sy, W, 1, '#c08a58'); R(c, 0, sy + 4, W, 1, '#3a2418');
    c.globalAlpha = 0.3; R(c, 0, sy + 5, W, 2, '#2a1620'); c.globalAlpha = 1;   // shadow under the shelf
  }
  // hanging bundles of dried herbs (no lantern: the owner asked for no hanging lights in the market)
  for (const hx of [40, 120, 200, 280]) {
    R(c, hx, 40, 1, 12, '#6a4226');
    drawParts(c, [[hx - 2, 52, 6, 12, '#7a8a4a'], [hx - 1, 62, 4, 2, '#5a6a32'], [hx, 52, 1, 10, '#a8b868', 1], [hx + 2, 54, 1, 8, '#5a6a32', 1], [hx - 1, 51, 4, 1, '#c2553f', 1]], 0, 0, 1);
  }
  // striped awning across the top (emerald and cream, the colours of Syana), with a scalloped edge and soft folds
  for (let x = 0, i = 0; x < W; x += 16, i++) {
    const col = i % 2 ? '#efe4c8' : '#1F5A45';
    fillTex(c, x, 0, 16, 32, col, 'cloth', { fold: 8, seed: 123 + i, light: 'top', grain: 0.5 });
    const sc = (yy, xx, ww, hh) => fillTex(c, x + xx, yy, ww, hh, col, 'cloth', { fold: 8, seed: 124 + i, grain: 0.5 });
    sc(32, 1, 14, 4); sc(36, 3, 10, 3); sc(39, 5, 6, 2);
    R(c, x + 5, 40, 6, 1, mix(col, '#2a1630', 0.35));
  }
  c.globalAlpha = 0.25; for (let x = 0; x < W; x += 16) { R(c, x + 1, 41, 14, 2, '#2a1620'); R(c, x + 4, 43, 8, 2, '#2a1620'); } c.globalAlpha = 1;   // the awning's shadow on the back wall
  relight(cv, [{ x: 0, y: 30, r: 200, i: 0.35, col: WARM }], { amb: 0.82, ambCol: [0.95, 0.9, 1], vig: 0.35 });   // only the low sun from the left
  SHOP_BG = cv;
}
let SHOP_FRONT = null;
function paintShopCounter(c) {
  if (!SHOP_FRONT) {   // built once: the counter top with wood grain, and the emerald cloth front with folds and a cream band
    const [cv, k] = makeCanvas(W, H), cy = SHOP.counter;
    fillTex(k, 0, cy, W, 10, '#b8844f', 'wood', { plank: 5, seed: 130 });
    R(k, 0, cy, W, 1, '#e8b880'); R(k, 0, cy + 9, W, 1, '#4a2c1c');
    fillTex(k, 0, cy + 10, W, H - cy - 10, '#1F5A45', 'cloth', { fold: 6, seed: 131, light: 'top' });
    fillTex(k, 0, cy + 10, W, 4, '#efe4c8', 'cloth', { fold: 6, seed: 132 });
    R(k, 0, cy + 14, W, 1, '#123a2e'); c.globalAlpha = 1;
    for (let x = 8; x < W; x += 24) drawParts(k, [[x, cy + 24, 12, 2, '#efe4c8'], [x + 4, cy + 26, 4, 2, '#efe4c8'], [x + 4, cy + 22, 4, 2, '#efe4c8']], 0, 0, 1, 1, { flat: true, ink: '#17493a' });
    fillTex(k, 0, H - 8, W, 8, '#17493a', 'cloth', { fold: 6, seed: 133 });
    relight(cv, [{ x: 80, y: 120, r: 140, i: 0.35, col: WARM }], { amb: 0.85, vig: 0.35, rect: [0, cy, W, H - cy] });
    SHOP_FRONT = cv;
  }
  c.drawImage(SHOP_FRONT, 0, 0);
}
function drawShop(c, t) {
  LIGHT_X = -1;
  c.drawImage(SHOP_BG, 0, 0);
  const mer = pixSprite('merchant', 0, (t % 3400) < 140), mk = 3;   // the trader, at triple size (the shop is a close-up)
  c.drawImage(mer.cv, SHOP.x - mer.ox * mk, SHOP.counter - mer.oy * mk, mer.cv.width * mk, mer.cv.height * mk);
  paintShopCounter(c);
  // the goods: each floats in its golden burst (the burst shimmers); sold goods leave an empty spot
  const sh = ensureShop(), ph = Math.floor(t / 450) % 2;
  sh.stock.forEach((n, i) => {
    const s = shopSpot(i, sh.stock.length); if (!s || sh.sold.includes(n) || !ICON_CV[n]) return;
    const m = SHOP.burst + 1, bob = Math.round(Math.sin(t / 700 + i * 2));
    c.drawImage(STARS[ph], s[0] - m, s[1] - m);
    c.drawImage(ICON_CV[n], s[0] - 18, s[1] - 18 + bob, 36, 36);   // at 4x, outline included
  });
}

// =====================================================================
// MORE EVENT PROPS (Haven River): the flowery meadow and the crystal desert rose
// =====================================================================
// a small meadow: a green patch with wildflowers, two blooming cacti, a stalky tree, and a jackalope (a rabbit with antlers) by the trunk
function drawMeadow(c, x, y, t) {
  grassPatch(c, x - 8, y - 1, 84, 5, 77);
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
// Painterly version (ART_STYLE.md): warm plaster and teal tile, golden sky through the arches, lantern light, a still pool.
function paintBathBG() {
  LIGHT_X = -1;
  const [cv, c] = makeCanvas(W, H);
  // back wall: warm plaster, with a band of glazed teal tile along the bottom
  fillTex(c, 0, 0, W, 62, '#d8c4a0', 'plaster', { seed: 140, light: 'bottom' });
  fillTex(c, 0, 62, W, 30, '#2f7a73', 'tile', { size: 10, seed: 141 });
  for (let x = 0; x < W; x += 10) for (let y = 62; y < 92; y += 10) if (((x / 10 + y / 10) % 2) === 0) { R(c, x + 4, y + 4, 2, 2, '#7fd0c4'); R(c, x + 4, y + 4, 1, 1, '#c8fff0'); }
  R(c, 0, 60, W, 2, '#efe4c8'); R(c, 0, 60, W, 1, '#fff8e4'); R(c, 0, 92, W, 2, '#1f5a52');
  // three arched openings onto a golden evening sky, with layers of hazy foliage outside
  for (const ax of [28, 134, 240]) {
    const aw = 52, top = 8, inArch = (x, y) => { const yy = y - top; if (yy < 0 || x < 0 || x >= aw) return false; if (yy >= 14) return true; const d = 14 - yy; return x >= 14 - Math.sqrt(Math.max(0, 196 - d * d)) && x < aw - 14 + Math.sqrt(Math.max(0, 196 - d * d)); };
    const p = painter(aw, 52), st = PAL.smooth(PAL.sky.slice(2), 2);
    for (let y = 0; y < 52; y++) for (let x = 0; x < aw; x++) {
      if (!inArch(x, y + top)) continue;
      let col = gradPick(st, y / 51, ax + x, y);
      const far = 38 + Math.round(Math.sin((ax + x) / 6) * 2 + vnoise((ax + x) / 4, 0, 142, 0) * 3), near = 44 + Math.round(vnoise((ax + x) / 3, 1, 143, 0) * 5);
      if (y >= near) col = rampPick(PAL.grass, 0.25 + (vnoise((ax + x) / 2, y / 2, 144, 0) - 0.5) * 0.5 + (y === near ? 0.4 : 0), ax + x, y);
      else if (y >= far) col = mix(rampPick(PAL.grass, 0.45 + (y === far ? 0.3 : 0), ax + x, y), '#e8d4b0', 0.5);
      p.set(x, y, col);
    }
    c.drawImage(p.done(), ax, top);
    drawParts(c, [[ax - 3, 18, 3, 42, '#c0a878'], [ax + aw, 18, 3, 42, '#c0a878'], [ax - 4, 56, aw + 8, 4, '#b89c68']], 0, 0, 1);
    for (let y = 0; y < 8; y++) R(c, ax - 3 + y, top + 2 + (7 - y), 1, 1, '#c0a878');
  }
  // a wooden beam across the top, with hanging vines and flowers
  fillTex(c, 0, 0, W, 5, '#7a5230', 'wood', { plank: 5, seed: 145 }); R(c, 0, 0, W, 1, '#a8744a'); R(c, 0, 5, W, 1, '#3a2418');
  for (let x = 2; x < W; x += 5) {
    const len = 8 + Math.floor(hash(x + 77) * 34);
    for (let k = 0; k < len; k++) R(c, x + Math.round(Math.sin(k / 5 + x) * 0.6), 5 + k, 1, 1, rampPick(PAL.grass, 0.35 + (k % 4 === 0 ? 0.3 : 0), x, k));
    for (let k = 6; k < len; k += 5) { const lx = x + (k % 2 ? 1 : -2); R(c, lx, 5 + k, 2, 2, PAL.grass[4]); R(c, lx + (k % 2 ? 0 : 1), 5 + k, 1, 1, PAL.grass[6]); }
    if (hash(x + 33) < 0.18) { const fc = ['#f09ab8', '#f2d27a', '#c9a2ff'][x % 3]; R(c, x - 1, 5 + len, 3, 3, fc); R(c, x - 1, 5 + len, 1, 1, mix(fc, '#ffffff', 0.5)); R(c, x, 6 + len, 1, 1, '#fff3cf'); }
  }
  // two hanging lanterns
  for (const lx of [92, 214]) { R(c, lx, 5, 1, 14, '#3b2a2a'); drawParts(c, [[lx - 4, 19, 9, 11, '#e8a33d'], [lx - 2, 21, 5, 7, '#fff3cf', 1], [lx - 3, 17, 7, 2, '#5a3a22']], 0, 0, 1); }
  // ferns in clay pots along the wall
  const fern = (fx, fy, n) => { for (let i = -n; i <= n; i++) { const h = 14 - Math.abs(i) * 2 + (i % 2 ? 1 : 0); for (let s = 0; s < h; s++) R(c, fx + i * 2 + Math.round(i * s / 6), fy - s, 2, 1, rampPick(PAL.grass, 0.3 + s / h * 0.55 + (i < 0 ? 0.1 : -0.05), fx + i, fy - s)); } };
  for (const px of [8, 70, 184, 296]) { drawParts(c, [[px - 6, 82, 13, 10, '#b5593a'], [px - 7, 80, 15, 3, '#c9704a'], [px - 5, 91, 11, 1, '#7a3a2a', 1]], 0, 0, 1); fern(px, 80, 5); }
  // courtyard floor of warm stone slabs
  fillTex(c, 0, 94, W, 86, '#c4ae80', 'stone', { bw: 28, bh: 12, seed: 146, light: 'bottom' });
  // the pool: a stone rim around still water that mirrors the warm sky above
  const [px, py, pw, ph] = BATH.pool;
  fillTex(c, px - 10, py - 8, pw + 20, ph + 20, '#b89c68', 'stone', { bw: 20, bh: 5, seed: 147 });
  R(c, px - 10, py - 8, pw + 20, 2, '#e8d0a0');
  fillTex(c, px - 6, py - 4, pw + 12, ph + 12, '#8a7048', 'stone', { bw: 14, bh: 4, seed: 148 });
  R(c, px - 2, py - 2, pw + 4, ph + 4, '#c8ae78'); R(c, px - 2, py - 2, pw + 4, 1, '#e8d0a0');
  const wp = painter(pw, ph), wr = ['#c8f0e4', '#9fe0d6', '#7fd0c8', '#5cbcb8', '#45a4a8', '#348c98', '#2a7488'];
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    let s = 0.95 - y / ph * 0.85 + (vnoise(x / 18, y / 3, 149, 0) - 0.5) * 0.18;
    if (y < 3) s -= 0.25;   // the rim's shadow on the water
    wp.set(x, y, rampPick(wr, s, x, y));
  }
  c.drawImage(wp.done(), px, py);
  for (const ax of [28, 134, 240]) { c.globalAlpha = 0.16; for (let y = 0; y < 26; y += 2) R(c, ax + 8 - y * 0.3, py + 6 + y, 36, 1, '#fff0c0'); c.globalAlpha = 1; }   // the arches reflected in the water
  // stone floor in front of the pool
  fillTex(c, 0, 168, W, 12, '#c4ae80', 'stone', { bw: 20, bh: 4, seed: 150 }); R(c, 0, 168, W, 1, '#e8d0a0');
  // big fronds curling in from the bottom corners of the picture (dark, close to the viewer)
  const frond = (x0, y0, ang, len) => { for (let s = 0; s < len; s++) { const x = x0 + Math.cos(ang) * s, y = y0 - Math.sin(ang) * s + (s * s) / (len * 3), w = Math.max(1, Math.round(4 * (1 - s / len)) + 1); R(c, x, y, w, w, rampPick(PAL.grass, 0.15 + (s / len) * 0.35 + (s % 5 === 0 ? 0.2 : 0), Math.round(x), Math.round(y))); } };
  for (const [bx, dir] of [[6, 1], [314, -1]]) for (const [a, l] of [[0.5, 34], [0.9, 40], [1.3, 36], [0.2, 28], [1.7, 26]]) frond(bx, 176, dir > 0 ? a : Math.PI - a, l);
  relight(cv, [{ x: 92, y: 26, r: 80, i: 0.4, col: WARM }, { x: 214, y: 26, r: 80, i: 0.4, col: WARM }, { x: 54, y: 40, r: 60, i: 0.2, col: WARM }, { x: 160, y: 40, r: 60, i: 0.2, col: WARM }, { x: 266, y: 40, r: 60, i: 0.2, col: WARM }],
    { amb: 0.86, vig: 0.4 });
  BATH_BG = cv;
}
function drawBath(c, t) {
  LIGHT_X = -1;
  c.drawImage(BATH_BG, 0, 0);
  for (const lx of [92, 214]) glowAt(c, lx, 25, 22, 16, '#ffcf6a', 0.1 + 0.02 * Math.sin(t / 340 + lx));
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
const LAB = { table: [86, 232], ty: 146, candles: [] };
let LAB_BG = null;
// Painterly version (ART_STYLE.md): cool violet stone lit by golden twilight through the windows and the warm burner and candles.
const LAB_STOPS = [[0, '#1f1a4a'], [0.2, '#3a2a6e'], [0.4, '#6a3c88'], [0.58, '#a85690'], [0.72, '#e47f78'], [0.86, '#f6b068'], [1, '#fcd88c']];
function paintLabBG() {
  LIGHT_X = 1;
  const [cv, c] = makeCanvas(W, H);
  LAB.candles = [];
  // back wall: dark violet-brown stone blocks
  fillTex(c, 0, 0, W, 132, '#4a3a58', 'stone', { bw: 28, bh: 12, seed: 160, light: 'bottom' });
  // three tall arched windows full of twilight, with layered dark ridges and a half-set sun in the middle one
  for (const ax of [22, 134, 246]) {
    const aw = 52, top = 8, bot = 74, hh = bot - top;
    const p = painter(aw, hh), st = PAL.smooth(LAB_STOPS, 2);
    for (let y = 0; y < hh; y++) for (let x = 0; x < aw; x++) {
      if (y < 14) { const d = 14 - y, e = Math.sqrt(Math.max(0, 196 - d * d)); if (x < 14 - e || x >= aw - 14 + e) continue; }
      let col = gradPick(st, y / (hh - 1), ax + x, y);
      if (ax === 134) { const d = Math.hypot(x - 26, (y - 54) * 1.1); if (y < 54) { if (d < 9) col = d < 7 ? '#fff6d8' : '#fde7a0'; else if (d < 16 && bayer(x, y) < (16 - d) / 10) col = '#fbd98a'; } }
      const far = hh - 8 - Math.round(vnoise((ax + x) / 7, 0, 161, 0) * 6), near = hh - 4 - Math.round(vnoise((ax + x) / 4, 0, 162, 0) * 4);
      if (y >= near) col = y === near ? '#4a2a5e' : '#2a1a3e';
      else if (y >= far) col = y === far ? '#7a4a7a' : '#5a3a6a';
      p.set(x, y, col);
    }
    c.drawImage(p.done(), ax, top);
    // a stone frame that follows the whole outline of the glass, round corners included: a dark recess next to the
    // glass, then the stone, lit on the right (the sun side) and along the top, with a keystone at the top
    const glassAt = (x, y) => { if (x < 0 || x >= aw || y < 0 || y >= hh) return false; if (y < 14) { const d = 14 - y, e = Math.sqrt(Math.max(0, 196 - d * d)); if (x < 14 - e || x >= aw - 14 + e) return false; } return true; };
    for (let y = -4; y < hh; y++) for (let x = -4; x < aw + 4; x++) {
      if (glassAt(x, y)) continue;
      let d = 9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (glassAt(x + dx, y + dy)) d = Math.min(d, Math.max(Math.abs(dx), Math.abs(dy)));
      if (d > 3) continue;
      const lit = x >= aw / 2 ? (x > aw - 4 || y < 6 ? 1 : 0) : 0;
      R(c, ax + x, top + y, 1, 1, d === 1 ? '#3e304e' : d === 3 ? (lit ? '#9a88a8' : '#5a4868') : (lit ? '#86749a' : '#6a5878'));
    }
    drawParts(c, [[ax + aw / 2 - 3, top - 5, 6, 6, '#7e6c8c'], [ax - 4, bot - 2, aw + 8, 4, '#5a4868'], [ax + aw / 2 - 1, top, 2, bot - top, '#6a5878'], [ax, 42, aw, 2, '#6a5878']], 0, 0, 1);
    // the window's warm light falling on the sill and wall below
    for (let y = 0; y < 40; y++) for (let x = 0; x < aw; x++) if (bayer(x, y) < 0.22 * (1 - y / 40)) R(c, ax - 2 + Math.round(y * 0.6) + x, bot + 2 + y, 1, 1, '#a87a8a');
  }
  // wooden beam with hanging bundles of herbs
  fillTex(c, 0, 0, W, 5, '#5a3a28', 'wood', { plank: 5, seed: 163 }); R(c, 0, 0, W, 1, '#7a5238'); R(c, 0, 5, W, 1, '#2e1c14');
  for (const hx of [60, 112, 200, 300]) { R(c, hx, 5, 1, 12, '#3b2a2a'); drawParts(c, [[hx - 3, 17, 7, 11, '#6a8a4a'], [hx - 1, 17, 1, 9, '#9aba6a', 1], [hx + 1, 19, 1, 8, '#4a6a32', 1], [hx - 2, 27, 5, 2, '#4a6a32'], [hx - 2, 16, 5, 1, '#c2553f', 1]], 0, 0, 1); }
  // one shelf of bottles and ingredients across the wall (the space behind the burner is left empty)
  const sy = 120, cols = ['#6fe0c8', '#b98aff', '#f2d27a', '#e8806a', '#8fd86a', '#7ab8ff'];
  for (let i = 0, x = 6; x < W - 8; i++, x += 17) {
    if (x > 146 && x < 176) continue;
    const col = cols[(i + 3) % cols.length], h = 9 + (i * 5 + sy) % 4 * 2, kind = (i + 2) % 7;
    const jar = (fill, parts) => drawParts(c, [[x, sy - 12, 10, 12, '#cfe0dc'], [x + 1, sy - 11, 8, 10, '#1f2c34', 1], [x + 1, sy - 8, 8, 7, fill, 1], [x + 1, sy - 8, 8, 1, mix(fill, '#ffffff', 0.4), 1], [x + 2, sy - 14, 6, 2, '#8a5a34'], [x + 8, sy - 10, 1, 8, '#ffffff', 1]].concat(parts || []), 0, 0, 1);
    if (kind === 0 || kind === 3 || kind === 6) drawParts(c, [[x, sy - h, 8, h, col], [x + 2, sy - h - 3, 4, 3, '#cdbfa0'], [x + 6, sy - h + 2, 1, h - 5, mix(col, '#ffffff', 0.6), 1], [x + 2, sy - h + 4, 4, 3, '#efe4c8', 1]], 0, 0, 1);
    else if (kind === 1) jar('#6a8a3a', [[x + 3, sy - 14, 1, 8, '#9ac05a', 1], [x + 6, sy - 13, 1, 7, '#9ac05a', 1], [x + 4, sy - 12, 2, 2, '#b8d86a', 1]]);   // dried herbs
    else if (kind === 2) jar('#e6c23a', [[x + 2, sy - 6, 3, 2, '#fbe58a', 1], [x + 6, sy - 4, 2, 2, '#c29a22', 1]]);                             // sulfur
    else if (kind === 4 && !(x > 140 && x < 200)) { drawParts(c, [[x, sy - 9, 4, 9, '#efe4c8'], [x + 6, sy - 6, 4, 6, '#e0d2b0']], 0, 0, 1); LAB.candles.push([x + 2, sy - 10], [x + 8, sy - 7]); }   // candles (flames drawn live)
    else jar(kind === 5 ? '#6e6a78' : '#e8e0f0', [[x + 3, sy - 7, 4, 1, '#ffffff', 1]]);                                                         // ashes, powder
  }
  fillTex(c, 0, sy, W, 3, '#7a5230', 'wood', { plank: 3, seed: 164 }); R(c, 0, sy, W, 1, '#b08050'); R(c, 0, sy + 3, W, 1, '#2e1c14');
  c.globalAlpha = 0.35; R(c, 0, sy + 4, W, 3, '#140c1c'); c.globalAlpha = 1;
  // stone floor slabs
  fillTex(c, 0, 132, W, 48, '#5a4a5e', 'stone', { bw: 40, bh: 9, seed: 165, light: 'top' }); R(c, 0, 132, W, 1, '#8a7a8c');
  // a chalk circle with runes on the floor, in front of the table
  c.globalAlpha = 0.55;
  for (let a = 0; a < 96; a++) { const th = a / 96 * Math.PI * 2; R(c, 160 + Math.cos(th) * 52, 166 + Math.sin(th) * 9, 1, 1, '#e8e0f0'); if (a % 3) R(c, 160 + Math.cos(th) * 44, 166 + Math.sin(th) * 7, 1, 1, '#d8d0f0'); }
  for (let a = 0; a < 8; a++) { const th = a / 8 * Math.PI * 2 + 0.2; R(c, 160 + Math.cos(th) * 48, 166 + Math.sin(th) * 8 - 1, 2, 2, '#cfc0ff'); }
  c.globalAlpha = 1;
  // the long work table
  const [tx0, tx1] = LAB.table;
  c.globalAlpha = 0.35; R(c, tx0 - 2, LAB.ty + 26, tx1 - tx0 + 4, 3, '#140c1c'); c.globalAlpha = 1;
  drawParts(c, [[tx0 + 4, LAB.ty + 6, 5, 20, '#6a4226'], [tx1 - 9, LAB.ty + 6, 5, 20, '#6a4226'], [tx0 + 4, LAB.ty + 16, tx1 - tx0 - 8, 3, '#5a3a22']], 0, 0, 1);
  fillTex(c, tx0, LAB.ty, tx1 - tx0, 6, '#8a5a34', 'wood', { plank: 3, seed: 166 }); R(c, tx0, LAB.ty, tx1 - tx0, 1, '#c89060'); R(c, tx0, LAB.ty + 6, tx1 - tx0, 1, '#3a2418');
  relight(cv, [{ x: 160, y: 40, r: 120, i: 0.35, col: [1.3, 0.95, 0.75] }, { x: 48, y: 40, r: 70, i: 0.25, col: [1.2, 0.9, 0.85] }, { x: 272, y: 40, r: 70, i: 0.25, col: [1.2, 0.9, 0.85] }, { x: tx0 + 76, y: LAB.ty - 16, r: 70, i: 0.45, col: FIRE }],
    { amb: 0.72, ambCol: [0.85, 0.82, 1.05], vig: 0.6 });
  LAB_BG = cv;
}
// the lab, alive: beakers and dishes on the table, a Bunsen burner flame under a bubbling beaker, candle flames and drifting motes
function drawLab(c, t) {
  LIGHT_X = 1;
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
  const bs = labBurner(), bx = tx0 + 70 - 4, by = ty - 31;   // sprite's top-left; its bottom row stands on the table
  glowAt(c, bx + 10, by + 16, 16, 10, '#ff9a4a', 0.10);
  c.drawImage(bs, bx, by);
  const fl = Math.floor(t / 110) % 3;   // the flame between the burner's mouth and the gauze: a blue core under a flickering orange tip
  R(c, bx + 9, by + 16, 3, 1, '#6aa8ff'); R(c, bx + 10, by + 15, 1, 1, '#b8d8ff');
  if (fl > 0) R(c, bx + 9, by + 15, 1, 1, '#f08a3c');
  if (fl < 2) R(c, bx + 11, by + 15, 1, 1, '#f08a3c');
  R(c, bx + 10, by + 14, 1, 1, fl === 1 ? '#ffd45a' : '#f08a3c');
  for (let i = 0; i < 3; i++) {   // bubbles rising through the liquid, and steam above the beaker
    const ph = (t / 700 + i / 3) % 1; R(c, bx + 7 + i * 2, by + 10 - Math.floor(ph * 4), 1, 1, '#fcd0c0');
    const sp = (t / 900 + i / 3) % 1; c.globalAlpha = 0.8 * (1 - sp); R(c, bx + 7 + i * 3 + Math.round(Math.sin(sp * 6 + i)), by - 1 - sp * 9, 1, 1, '#f4eef8');
  }
  c.globalAlpha = 1;
  dish(tx0 + 94, '#f4efe8');
  drawParts(c, [[0, -7, 12, 7, glass], [4, -10, 4, 3, glass], [1, -5, 10, 4, '#8fd86a', 1], [2, -5, 2, 2, '#ffffff', 1]], tx0 + 111, ty, 1);   // a flask
  dish(tx0 + 128, '#6e6a78');
  // candle flames on the shelves
  for (const [cx2, cy2] of LAB.candles) { const f = Math.floor(t / 150 + cx2) % 2; R(c, cx2, cy2 - 2 - f, 1, 2 + f, '#ffd45a'); R(c, cx2, cy2 - 1, 1, 1, '#fff3c0'); glowAt(c, cx2, cy2 - 2, 6, 5, '#ffcf6a', 0.07); }
  // drifting motes of glowing dust
  for (let i = 0; i < 16; i++) { const ph = (t / 7000 + hash(i + 70)) % 1; c.globalAlpha = Math.sin(ph * Math.PI) * 0.9; R(c, 20 + hash(i + 80) * 280 + Math.sin(t / 900 + i) * 4, 130 - ph * 90, 1, 1, i % 3 ? '#f8e8a0' : '#b8a0ff'); }
  // fade the room back so the recipe buttons laid over it stand out
  c.globalAlpha = 0.48; R(c, 0, 0, W, H, '#1a1224');
  c.globalAlpha = 1;
}
// The Bunsen burner set, hand-pixeled (built once): a glass beaker of red liquid on wire gauze over an iron tripod, and a
// copper burner underneath. Lit from the right like the rest of the lab. 21 x 32 with a 1-pixel margin for the outline.
function labBurner() {
  return sprite('labBurner', () => {
    const Wd = 21, Hd = 32, g = [], o = 1;
    const pal = { g: '#8fb0bc', G: '#d8f0f0', q: '#6e6a8a', t: '#a8c8cc', P: '#f6a890', L: '#e8806a', l: '#c4584a',
      w: '#8a8294', W: '#c8c0d0', I: '#6a6074', i: '#4a4054', J: '#9a90a6', c: '#b8683a', C: '#e0985a', H: '#f8c890', d: '#7a3a22' };
    const row = (x, y, s) => { for (let k = 0; k < s.length; k++) if (s[k] !== '.') g[(o + y) * Wd + o + x + k] = s[k]; };
    row(3, 0, 'gGGGGGGGGGGg');                                                                  // the beaker's rim
    for (let y = 1; y <= 9; y++) row(4, y, 'gG' + (y < 5 ? 'qqqq' + (y % 2 ? 'q' : 't') + 'qq' : y === 5 ? 'PPPPPPP' : y < 8 ? 'LLLLLLl' : 'LLLLLll') + 'g');
    row(4, 10, 'gggggggggg');
    row(1, 11, 'i' + 'wWwWwWwWwWwWwWw' + 'J');                                                   // wire gauze on the ring
    row(1, 12, 'i' + 'IIIIIIIIIIIIIII' + 'J');
    for (let y = 13; y < 30; y++) { const d = y < 19 ? 0 : y < 25 ? 1 : 2; row(2 - d, y, 'i'); row(16 + d, y, 'J'); }   // tripod legs
    row(7, 16, 'cCCHc');                                                                         // the burner's mouth, tube with an air collar, wide base
    for (const y of [17, 18, 19, 21, 22, 23, 24, 25, 26]) row(8, y, 'dCH');
    row(7, 20, 'cdCHc');
    row(5, 27, 'dcccCCCHc');
    row(4, 28, 'dccccCCCCHc');
    row(4, 29, 'ddccccccccd');
    const p = painter(Wd, Hd), at = (x, y) => x >= 0 && y >= 0 && x < Wd && y < Hd && g[y * Wd + x];
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
      if (at(x, y)) p.set(x, y, pal[g[y * Wd + x]]);
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) p.set(x, y, PROP_INK);
    }
    return p.done();
  });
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
// Painterly version (ART_STYLE.md): old wood and pale stone, shaded book spines, beams of low sun from the upper left, green lamps.
function paintLibBG() {
  LIGHT_X = -1;
  const [cv, c] = makeCanvas(W, H);
  const BK = ['#c2553f', '#2d7a5c', '#e8a33d', '#8b6bb8', '#d8c79a', '#4a7ab8', '#a8463a', '#1F5A45', '#efe3c6'];
  fillTex(c, 0, 0, W, 140, '#6a5040', 'woodV', { plank: 10, seed: 170 });
  // one bay of shelves: x, y, width, height, number of rows
  const bay = (bx, by, bw, bh, rows) => {
    fillTex(c, bx, by, bw, bh, '#3e2a20', 'woodV', { plank: 6, seed: 171 + bx, grain: 0.5 });
    const rh = Math.floor(bh / rows);
    for (let r = 0; r < rows; r++) {
      const sy = by + r * rh + rh - 2;
      for (let x = bx + 2, i = 0; x < bx + bw - 3; i++) {
        const w = 2 + Math.floor(hash(bx * 7 + r * 31 + i) * 3), h = rh - 5 - Math.floor(hash(bx + r * 13 + i * 5) * 5);
        if (hash(bx + r * 3 + i * 11) < 0.07) { x += 3; continue; }   // a gap
        const col = BK[Math.floor(hash(bx * 3 + r * 17 + i * 7) * BK.length)], [dk, lt] = shadesOf(col);
        const lean = hash(bx + r * 7 + i * 3) < 0.06 && w === 2;
        R(c, x, sy - h, w, h, col); R(c, x, sy - h, 1, h, lt); if (w > 2) R(c, x + w - 1, sy - h, 1, h, dk);
        R(c, x, sy - h + 2, w, 1, hash(i + r) < 0.5 ? '#e8c36a' : dk);   // a band on the spine
        if (lean) R(c, x + w, sy - h + 2, 1, h - 2, dk);
        x += w;
      }
      c.globalAlpha = 0.35; R(c, bx, by + r * rh, bw, 3, '#140c10'); c.globalAlpha = 1;   // shadow under the shelf above
      R(c, bx, sy, bw, 2, '#7a5230'); R(c, bx, sy, bw, 1, '#b08050');
    }
    drawParts(c, [[bx, by, 2, bh, '#7a5230'], [bx + bw - 2, by, 2, bh, '#7a5230'], [bx, by, bw, 2, '#8a5a34']], 0, 0, 1, 1, { flat: true, ink: '#2a1a14' });
  };
  for (let bx = 4; bx < 316; bx += 50) bay(bx, 14, 44, 50, 4);
  for (let bx = 4; bx < 316; bx += 50) if (bx < 230 || bx > 290) bay(bx, 76, 44, 58, 4);
  // pillars of pale stone between the bays, rounded by shading
  const pr = rampOf('#e6d8b8', 7);
  for (let px = 0; px < W; px += 50) {
    for (let x = 0; x < 5; x++) for (let y = 8; y < 136; y++) R(c, px - 2 + x, y, 1, 1, rampPick(pr, 0.85 - x * 0.16 + (vnoise(x, y / 6, 172, 0) - 0.5) * 0.15, px + x, y));
    drawParts(c, [[px - 4, 8, 9, 4, '#efe4c8'], [px - 4, 132, 9, 4, '#efe4c8']], 0, 0, 1);
  }
  // the gallery: a floor beam and a railing with turned posts
  fillTex(c, 0, 64, W, 10, '#7a5230', 'wood', { plank: 5, seed: 173 }); R(c, 0, 64, W, 1, '#b08050'); R(c, 0, 73, W, 1, '#2e1c14');
  for (let x = 2; x < W; x += 6) { R(c, x, 58, 1, 6, '#5a3a22'); R(c, x, 60, 1, 1, '#8a5a34'); }
  R(c, 0, 57, W, 2, '#8a5a34'); R(c, 0, 57, W, 1, '#b08050');
  fillTex(c, 0, 8, W, 6, '#5a3a28', 'wood', { plank: 6, seed: 174 }); R(c, 0, 8, W, 1, '#8a5a34');
  // the arch down to the archive, on the right
  fillTex(c, 230, 76, 54, 58, '#2e2430', 'stone', { bw: 9, bh: 5, seed: 175 });
  const ar = rampOf('#efe4c8', 7);
  for (let y = 0; y < 22; y++) { const hw = Math.round(Math.sqrt(Math.max(0, 22 * 22 - (22 - y) * (22 - y)))); for (let x = -hw; x < hw; x++) R(c, 257 + x, 78 + y, 1, 1, gradPick([[0, '#2a1e2a'], [0.5, '#14101a'], [1, '#08060c']], (y + 4) / 30, x, y)); }
  for (let y = 100; y < 134; y++) for (let x = 235; x < 279; x++) R(c, x, y, 1, 1, gradPick([[0, '#08060c'], [1, '#1a1220']], (y - 100) / 34, x, y));
  for (let x = 228; x < 286; x++) for (let y = 74; y < 78; y++) R(c, x, y, 1, 1, rampPick(ar, 0.75 - (y - 74) * 0.12, x, y));
  fillTex(c, 228, 130, 58, 6, '#efe4c8', 'stone', { bw: 10, bh: 3, seed: 176 }); R(c, 228, 130, 58, 1, '#fff6df');
  // floor: pale stone tiles and a long red rug with a golden pattern
  fillTex(c, 0, 136, W, 44, '#b0a080', 'tile', { size: 12, seed: 177, light: 'top' });
  fillTex(c, 36, 150, 248, 22, '#7a2f3a', 'cloth', { fold: 20, seed: 178, grain: 0.6 });
  R(c, 36, 150, 248, 2, '#a8505a'); R(c, 36, 170, 248, 2, '#4a1a24'); R(c, 36, 152, 248, 1, '#e8a33d'); R(c, 36, 168, 248, 1, '#e8a33d');
  for (let x = 40; x < 280; x += 12) { R(c, x, 159, 4, 2, '#e8a33d'); R(c, x + 1, 158, 2, 4, '#e8a33d'); R(c, x + 1, 159, 1, 1, '#fff0b0'); }
  // two long reading tables with open books, a scroll and a green-shaded lamp
  for (const tx of [52, 176]) {
    c.globalAlpha = 0.35; R(c, tx - 6, 165, 96, 3, '#140c10'); c.globalAlpha = 1;
    drawParts(c, [[tx + 4, 152, 5, 14, '#6a4226'], [tx + 83, 152, 5, 14, '#6a4226']], 0, 0, 1);
    fillTex(c, tx, 146, 92, 6, '#8a5a34', 'wood', { plank: 3, seed: 179 }); R(c, tx, 146, 92, 1, '#c89060'); R(c, tx, 152, 92, 1, '#3a2418');
    for (let i = 0; i < 3; i++) { const bx = tx + 8 + i * 28; drawParts(c, [[0, -3, 9, 3, '#efe3c6'], [4, -3, 1, 3, '#cdbfa0', 1], [1, -4, 7, 1, '#fff6df', 1], [1, -2, 2, 1, '#9a8a70', 1], [6, -2, 2, 1, '#9a8a70', 1]], bx, 146, 1); }
    drawParts(c, [[0, -3, 8, 2, '#d8c79a'], [-1, -4, 2, 4, '#c2a96a'], [7, -4, 2, 4, '#c2a96a']], tx + 62, 146, 1);   // a scroll
    drawParts(c, [[0, -3, 5, 3, '#4a3a2a'], [1, -10, 3, 7, '#c8a050'], [-1, -15, 7, 5, '#1F5A45'], [0, -11, 5, 1, '#7fe0b0', 1]], tx + 40, 146, 1);   // a lamp
  }
  // a ladder against the shelves on the left
  drawParts(c, [[8, 82, 2, 54, '#9a6a40'], [18, 82, 2, 54, '#9a6a40']].concat([86, 94, 102, 110, 118, 126].map(y => [8, y, 12, 2, '#9a6a40'])), 0, 0, 1);
  relight(cv, [{ x: 95, y: 134, r: 50, i: 0.4, col: MINT }, { x: 219, y: 134, r: 50, i: 0.4, col: MINT }, { x: 80, y: 30, r: 120, i: 0.3, col: WARM }, { x: 180, y: 30, r: 110, i: 0.25, col: WARM }],
    { amb: 0.78, ambCol: [0.95, 0.9, 0.95], vig: 0.5 });
  LIB_BG = cv;
}
function drawLib(c, t) {
  LIGHT_X = -1;
  c.drawImage(LIB_BG, 0, 0);
  // fade the books back so the research nodes stand out (the nodes and their paths are HTML over the picture, see sceneUI)
  c.globalAlpha = 0.62; R(c, 0, 0, W, H, '#1d1610'); c.globalAlpha = 1;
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
  c.globalAlpha = 1;
}

// =====================================================================
// THE CINNABAR MINE: deep underground in Rel'kalar. Dark volcanic rock, veins of red cinnabar, lava tubes used as tunnels (glowing orange),
// a rail with a cart and small Dwarf miners swinging picks. (PLACEHOLDER look.)
// =====================================================================
let MINE_BG = null;
// Painterly version (ART_STYLE.md): rough dark basalt lit only by glowing lava tubes and lanterns, with sparkling cinnabar veins.
function paintMineBG() {
  LIGHT_X = 1;
  const [cv, c] = makeCanvas(W, H);
  fillTex(c, 0, 0, W, 140, '#2e2632', 'rock', { seed: 180 });
  // lava tubes: round tunnels into the wall; dark rim, then a glow that grows hotter toward the bottom
  for (const [tx, ty, r] of [[58, 70, 22], [172, 60, 18], [268, 76, 24]]) {
    for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 3; x <= r + 3; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 2) continue;
      let col;
      if (d > r - 2) col = rampPick(['#0c080e', '#1a1220', '#2a1e2a'], 0.5 - (x + y) / (r * 3), tx + x, ty + y);   // the rim of the tube
      else { const f = (y + r) / (2 * r), deep = 1 - d / r; col = gradPick([[0, '#120c16'], [0.35, '#2a1418'], [0.6, '#7a2818'], [0.78, '#c84a1e'], [0.9, '#f08a3a'], [1, '#ffd27a']], f * 0.85 + deep * 0.25, tx + x, ty + y); }
      R(c, tx + x, ty + y, 1, 1, col);
    }
    for (let x = -r + 6; x < r - 6; x++) if (hash(x + tx) > 0.3) R(c, tx + x, ty + r - 4 - (hash(x * 3 + tx) > 0.7 ? 1 : 0), 1, 1, '#fff0a0');   // molten rock flowing at the bottom
  }
  // veins of cinnabar crystal in the rock, with glints
  const vein = (x, y, n, s) => { for (let i = 0; i < n; i++) { const vx = x + i * s + Math.floor(hash(x + i) * 3), vy = y + Math.floor(Math.sin(i * 1.3) * 5); drawParts(c, [[vx, vy, 4, 3, '#b8321f'], [vx + 1, vy, 2, 1, '#ff7a5a', 1]], 0, 0, 1, 1, { ink: '#140a10' }); if (hash(i + x) > 0.6) R(c, vx + 2, vy, 1, 1, '#ffe0d0'); } };
  vein(6, 26, 8, 5); vein(100, 24, 9, 5); vein(210, 34, 7, 5); vein(120, 108, 8, 4); vein(14, 112, 6, 5);
  // ground: dark basalt with a rail track
  fillTex(c, 0, 138, W, 42, '#241c26', 'rock', { seed: 181, light: 'top' }); R(c, 0, 138, W, 1, '#4a3a4e');
  for (let x = 0; x < W; x += 10) drawParts(c, [[x, 159, 4, 4, '#4a3426']], 0, 0, 1);
  R(c, 0, 156, W, 3, '#6a5a48'); R(c, 0, 156, W, 1, '#c8b8a0'); R(c, 0, 158, W, 1, '#3a2a24');
  // a cart full of red ore
  drawParts(c, [[0, -12, 22, 9, '#5a4a52'], [0, -12, 22, 2, '#8a7a82', 1], [2, -15, 5, 4, '#b8321f'], [8, -16, 6, 5, '#e8573f'], [15, -14, 4, 3, '#b8321f'], [3, -3, 5, 4, '#2a2030'], [14, -3, 5, 4, '#2a2030'], [9, -15, 2, 1, '#ffb0a0', 1]], 218, 158, 1);
  // stalactites hanging from the ceiling
  for (let x = 4; x < W; x += 14) { const h = 4 + Math.floor(hash(x + 77) * 8); for (let y = 0; y < h; y++) { const w2 = Math.max(1, 5 - y); R(c, x + Math.floor(y / 3), y, w2, 1, '#14101a'); if (w2 > 1) R(c, x + Math.floor(y / 3) + w2 - 1, y, 1, 1, '#3a2e3e'); } }
  relight(cv, [{ x: 58, y: 80, r: 90, i: 0.7, col: FIRE }, { x: 172, y: 68, r: 75, i: 0.6, col: FIRE }, { x: 268, y: 86, r: 95, i: 0.7, col: FIRE },
    { x: 34, y: 122, r: 40, i: 0.4, col: WARM }, { x: 122, y: 122, r: 40, i: 0.4, col: WARM }, { x: 196, y: 122, r: 40, i: 0.4, col: WARM }, { x: 296, y: 122, r: 40, i: 0.4, col: WARM }],
    { amb: 0.6, ambCol: [0.85, 0.8, 1], vig: 0.7 });
  MINE_BG = cv;
}
function drawMine(c, t) {
  LIGHT_X = 1;
  c.drawImage(MINE_BG, 0, 0);
  // lava glow flickering from the tubes
  for (const [tx, ty] of [[58, 70], [172, 60], [268, 76]]) glowAt(c, tx, ty + 6, 34, 28, '#ff9a4a', 0.10 + 0.04 * Math.sin(t / 400 + tx));
  // lanterns with a flame inside, hung on the wall close to the ground
  for (const lx of [34, 122, 196, 296]) {
    R(c, lx, 112, 1, 4, '#5a4a40'); R(c, lx - 3, 116, 7, 1, '#8a7a60');
    drawParts(c, [[-3, 0, 7, 10, '#6a5a48'], [-2, 1, 5, 8, '#2a1c10', 1], [-3, 0, 7, 1, '#8a7a60', 1], [-3, 9, 7, 1, '#8a7a60', 1]], lx, 117, 1);
    const f = Math.floor(t / 130 + lx) % 3; R(c, lx - 1, 121 - f, 3, 4 + f, '#f08a3c'); R(c, lx, 122 - f, 1, 3 + f, '#ffe08a');
    glowAt(c, lx, 122, 22, 18, '#ffb050', 0.10 + 0.03 * Math.sin(t / 200 + lx));
  }
  // Dwarf miners (PIX.miner0-2) swinging picks, each on its own beat; a puff of rock dust when a pick strikes
  for (const [i, mx, ph, face] of [[0, 96, 0, 1], [1, 146, 0.4, -1], [2, 200, 0.75, 1]]) {
    const beat = (t / 700 + ph) % 1, down = beat > 0.55;
    drawPix(c, 'miner' + i, mx, 158, down ? 1 : 0, (t + i * 900) % 3600 < 140, face);
    if (down && beat < 0.75) { const dx = mx + face * 9; c.globalAlpha = 0.8 * (0.75 - beat) / 0.2; R(c, dx - 1, 155, 1, 1, '#d8c8c0'); R(c, dx + 1, 154, 1, 1, '#ffb070'); R(c, dx, 153, 1, 1, '#d8c8c0'); c.globalAlpha = 1; }
  }
  // drifting dust and sparks
  for (let i = 0; i < 18; i++) { const ph = (t / 7000 + hash(i + 600)) % 1; c.globalAlpha = Math.sin(ph * Math.PI) * 0.7; R(c, 10 + hash(i + 610) * 300 + Math.sin(t / 900 + i) * 4, 130 - ph * 110, 1, 1, i % 3 ? '#ffb070' : '#d8c8c0'); }
  c.globalAlpha = 1;
}
