// Le bureau, reconstitué en pixel art d'après quatre photos de référence (elles ne font pas partie du projet).
// Fidèle aux photos : ordinateur portable au clavier gris et pavé tactile (aucune souris), câble blanc à gauche,
// grand tapis à hexagones, boîte-échiquier, gourde noire à bouchon bois, lunettes, gant, bouteille d'eau, radiateur,
// bac gris sous le bureau, chaise et parquet. Retiré : la cigarette électronique. Marques remplacées par des marques
// fictives. L'écran montre un code de Luma Rush stylisé, jamais de vrais documents.
// Pas encore chargé par le jeu : aperçu à valider avant l'Aventure (lot 5).
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const P = node ? require('../pixel.js') : root.LR.Pixel, Hero = node ? require('./hero.js') : null;
  const W = 320, H = 240;

  // Petite police 3×5 pour les marques inventées et la barre de l'écran.
  const FONT = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', I: '111010010010111', E: '111100110100111', H: '101101111101101', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', Y: '101101010010010', Z: '111001010100111', '-': '000000111000000', '.': '000000000000010', ' ': '000000000000000' };
  function text(g, s, x, y, c) { [...s].forEach((ch, i) => { const f = FONT[ch] || FONT[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') g.set(x + i * 4 + (k % 3), y + Math.floor(k / 3), c); }); }

  function room(g) {
    g.rect(0, 0, W, H, '#bdb8ae');
    for (let y = 0; y < 190; y++) for (let x = 0; x < W; x++) if (y < 70 - x * 0.08 && (x + y) % 2) g.set(x, y, '#c4bfb5');
    const r = P.rng(11);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * 110; g.set(x, y, '#a39d92'); if (r() < 0.35) g.set(x + 1, y, '#d3cec4').set(x, y + 1, '#a39d92'); }
    // Plinthe et parquet
    g.rect(0, 188, W, 16, '#d9d5cc').rect(0, 188, W, 2, '#ebe8e0').rect(0, 202, W, 2, '#9d978c');
    g.rect(0, 204, W, 36, '#5a3a22');
    for (let y = 204; y < H; y += 7) { g.rect(0, y, W, 1, '#3f2816'); for (let x = (y * 13) % 41; x < W; x += 47) g.rect(x, y, 1, 7, '#3f2816'); }
    for (let i = 0; i < 160; i++) g.rect(r() * W, 204 + r() * 36, 3 + r() * 6, 1, r() < 0.5 ? '#6a4529' : '#4c3019');
    // Radiateur à gauche
    g.rect(0, 108, 20, 56, '#dedbd3').rect(0, 108, 20, 2, '#f1efe9').rect(18, 108, 2, 56, '#b3aea4');
    for (let y = 113; y < 136; y += 3) g.rect(2, y, 14, 1, '#a9a49a');
    g.rect(3, 164, 3, 24, '#c9c5bc');
  }

  function desk(g) {
    // Pieds
    g.line(30, 176, 36, 228, '#17171a', 5).line(96, 178, 102, 214, '#141417', 4).line(292, 178, 292, 232, '#17171a', 5);
    // Plateau noir en perspective et chant en bois sombre
    g.poly([[22, 128], [320, 128], [320, 180], [0, 168]], '#1e1c1d');
    g.poly([[0, 168], [320, 180], [320, 189], [0, 176]], '#100f10');
    g.line(0, 168, 320, 180, '#38322e');
    for (const [x, y, w] of [[40, 172, 9], [88, 173, 4], [210, 177, 6]]) g.rect(x, y, w, 1, '#8a6f45');
    const r = P.rng(3);
    for (let i = 0; i < 90; i++) { const x = 6 + r() * 310, y = 130 + r() * 38; g.set(x, y, r() < 0.8 ? '#33302f' : '#6d675f'); }
    // Grand tapis, hexagones à gauche, marque inventée à droite
    g.poly([[40, 134], [262, 134], [270, 170], [18, 163]], '#131315');
    g.line(18, 163, 270, 170, '#2c2b30').line(40, 134, 262, 134, '#222126');
    const hex = (cx, cy, rr, c) => { const pts = [0, 1, 2, 3, 4, 5, 6].map(i => [cx + Math.cos((i * Math.PI) / 3) * rr, cy + Math.sin((i * Math.PI) / 3) * rr * 0.62]); for (let i = 0; i < 6; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c); };
    for (const [x, y, rr, c] of [[46, 142, 5, '#45444c'], [55, 145, 5, '#3a3940'], [64, 142, 5, '#4d4c55'], [55, 139, 4, '#34333a'], [73, 145, 4, '#3a3940'], [37, 146, 5, '#2f2e35'], [46, 149, 4, '#3a3940'], [81, 142, 3, '#2f2e35']]) hex(x, y, rr, c);
    for (const [x, y] of [[88, 146], [92, 143], [96, 148], [78, 150]]) g.set(x, y, '#6a6974');
    text(g, 'LUMA-LAB', 224, 160, '#d9d6e0');
    g.rect(24, 158, 13, 7, '#131315'); for (let x = 24; x < 37; x++) g.set(x, 158, '#8d8a93').set(x, 164, '#8d8a93'); for (let y = 158; y < 165; y++) g.set(24, y, '#8d8a93').set(36, y, '#8d8a93'); text(g, 'LU', 27, 159, '#d9d6e0');
  }

  function chessBox(g) {
    g.poly([[40, 121], [92, 121], [94, 126], [42, 126]], '#8a6a52');
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.rect(43 + i * 4 + j, 121 + j * 2.5, 4, 3, (i + j) % 2 ? '#cfc6bb' : '#6a4c3c');
    g.rect(40, 126, 54, 15, '#4a2c1d').rect(40, 126, 54, 2, '#6b432d').rect(40, 139, 54, 2, '#321d12');
    for (let x = 43; x < 92; x += 3) g.set(x, 137, '#a8886a');
    g.rect(92, 127, 2, 13, '#2c190f');
  }

  // Écran : menus, arborescence et code stylisés. cursor : ligne en surbrillance (la touche Entrée de la cinématique).
  function screen(g, x, y, w, h, o) {
    g.rect(x, y, w, h, o.glitch ? '#1c0b2e' : '#14161d');
    g.rect(x, y, w, 5, '#22252f'); text(g, 'LUMA RUSH - CODE', x + 14, y, '#aeb6c8');
    for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) g.rect(x + 2 + i * 3, y + 2, 2, 2, c);
    g.rect(x, y + 5, 6, h - 5, '#1c1f28'); for (let j = 0; j < 5; j++) g.rect(x + 2, y + 8 + j * 5, 2, 2, '#7d879c');
    g.rect(x + 6, y + 5, 24, h - 5, '#191c24');
    for (let j = 0; j < 14; j++) { const yy = y + 8 + j * 3; if (yy > y + h - 3) break; g.rect(x + 9 + (j % 3 ? 2 : 0), yy, 2, 2, '#e8c34a').rect(x + 13 + (j % 3 ? 2 : 0), yy, 6 + ((j * 7) % 9), 1, '#8f99ad'); }
    const colors = ['#ff7ab6', '#7de3ff', '#c8e86a', '#ffd27a', '#c8a6ff', '#e6e9f2'], r = P.rng(o.seed || 21);
    let line = 0;
    for (let yy = y + 8; yy < y + h - 3; yy += 3, line++) {
      let xx = x + 38 + [0, 3, 6, 6, 3, 0, 3, 3, 6, 0][line % 10];
      g.rect(x + 32, yy, 3, 1, '#565e70');
      if (line === 4 || line === 9) continue;
      for (let k = 0; k < 4 && xx < x + w - 22; k++) { const len = 3 + Math.floor(r() * 12); g.rect(xx, yy, Math.min(len, x + w - 20 - xx), 1, colors[Math.floor(r() * colors.length)]); xx += len + 2; }
    }
    g.rect(x + w - 16, y + 7, 14, h - 12, '#1b1e27'); for (let j = 0; j < 20; j++) g.rect(x + w - 14, y + 9 + j * 2, 3 + ((j * 5) % 8), 1, '#4a5266');
    g.rect(x + 36, y + 30, w - 56, 7, '#2d3550'); text(g, 'LUMA.RUN', x + 39, y + 31, '#e6e9f2'); g.rect(x + 73, y + 31, 1, 5, '#ffffff');
    g.rect(x, y + h - 3, w, 3, '#1f6feb');
    if (o.glitch) for (let i = 0; i < 40; i++) { const yy = y + 6 + r() * (h - 10); g.rect(x + r() * (w - 20), yy, 4 + r() * 18, 1, i % 2 ? '#ff5df0' : '#3ef2ff'); }
  }

  function laptop(g, o) {
    // Câble blanc branché à gauche
    g.line(113, 153, 98, 150, '#e9e7e2', 1.6).line(98, 150, 91, 143, '#e9e7e2').line(91, 143, 97, 138, '#e9e7e2').line(97, 138, 119, 135, '#e9e7e2'); g.rect(111, 152, 6, 3, '#f4f2ee');
    // Capot et écran
    g.poly([[117, 75], [205, 75], [207, 139], [115, 139]], '#0b0b0e');
    screen(g, 120, 78, 82, 57, o);
    g.rect(155, 75, 12, 2, '#0b0b0e');
    // Base : clavier à couvre-touches gris clair, grand pavé tactile
    g.poly([[115, 139], [207, 139], [219, 165], [103, 165]], '#272a35');
    g.poly([[103, 165], [219, 165], [218, 168], [104, 168]], '#15171f');
    g.rect(154, 165, 15, 1, '#565b6d');
    for (let row = 0; row < 5; row++) {
      const y = 140 + row * 3, left = 117 - row * 1.7, right = 205 + row * 1.7, n = row === 4 ? 0 : 13, step = (right - left) / 13;
      for (let k = 0; k < n; k++) g.rect(left + k * step, y, step - 1.2, 2, '#9aa1b0').rect(left + k * step, y, step - 1.2, 1, '#b9bfcc');
      if (row === 4) for (const [a, b] of [[0, 0.09], [0.1, 0.19], [0.2, 0.29], [0.3, 0.7], [0.71, 0.8], [0.81, 0.89], [0.9, 0.99]]) g.rect(left + a * (right - left), y, (b - a) * (right - left), 2, '#9aa1b0');
    }
    g.poly([[139, 156], [184, 156], [187, 163], [136, 163]], '#2f3341'); g.line(139, 156, 184, 156, '#454a5c');
  }

  function bottle(g) { // gourde noire, bouchon en bois et anse métal
    g.line(224, 80, 229, 75, '#c7cbd1').line(229, 75, 235, 80, '#c7cbd1').line(224, 80, 225, 85, '#c7cbd1').line(235, 80, 234, 85, '#c7cbd1');
    g.rect(223, 85, 13, 4, '#c99a62').rect(223, 85, 13, 1, '#e3bb85').rect(224, 89, 11, 5, '#b9bec6').rect(224, 91, 11, 1, '#7d838d');
    g.poly([[224, 94], [235, 94], [240, 101], [240, 139], [219, 139], [219, 101]], '#17171a');
    g.rect(221, 100, 2, 37, '#34343c').rect(237, 100, 1, 37, '#0c0c0f');
    text(g, 'NEON', 222, 111, '#cdd3dc'); text(g, 'RUN', 226, 117, '#ff7a3e'); g.rect(223, 133, 13, 1, '#8b929d');
  }
  function bits(g) {
    // Petit adaptateur, lunettes noires posées, gant, bouteille d'eau
    g.rect(243, 134, 8, 6, '#141416').rect(243, 134, 8, 1, '#55555e').rect(248, 136, 2, 2, '#d8d8de');
    for (const x of [258, 272]) { for (let i = x; i < x + 10; i++) g.set(i, 135, '#0a0a0c').set(i, 141, '#0a0a0c'); for (let j = 135; j < 142; j++) g.set(x, j, '#0a0a0c').set(x + 9, j, '#0a0a0c'); g.set(x + 2, 136, '#7b8290'); }
    g.line(268, 137, 272, 137, '#0a0a0c').line(282, 136, 290, 133, '#0a0a0c');
    g.ellipse(281, 163, 12, 6, '#0b0b0e'); for (const [x1, y1] of [[262, 158], [263, 163], [266, 168], [272, 171]]) g.line(279, 163, x1, y1, '#0b0b0e', 4, 3); g.line(284, 159, 296, 156, '#0b0b0e', 6, 5);
    g.line(270, 160, 284, 158, '#2a2a31');
    g.rect(300, 92, 16, 48, '#a9c4cf').rect(302, 94, 3, 44, '#e3f1f5').rect(300, 112, 16, 13, '#2f78b8').rect(300, 115, 16, 2, '#5fae5a'); text(g, 'EAU', 302, 119, '#ffffff');
    g.rect(304, 86, 8, 6, '#c4d9e0').rect(304, 83, 8, 3, '#c7382f');
    for (let y = 129; y < 139; y += 3) g.rect(300, y, 16, 1, '#7fa0ad');
  }
  function bin(g) { // bac gris à poignée, sous le bureau
    g.poly([[246, 196], [306, 196], [312, 240], [240, 240]], '#6f747b');
    g.poly([[248, 190], [304, 190], [308, 200], [244, 200]], '#8b9097'); g.rect(248, 190, 56, 2, '#a7acb3');
    for (let x = 262; x < 292; x += 5) g.line(x, 193, x + 4, 197, '#5a5f66');
    g.rect(264, 206, 24, 4, '#33363b').rect(266, 207, 20, 1, '#15171a');
    g.rect(252, 220, 48, 20, '#2c2f34');
  }
  function chair(g) { // fauteuil noir au premier plan, à gauche
    g.poly([[0, 186], [10, 188], [24, 232], [22, 240], [0, 240]], '#0e0e11'); g.line(9, 192, 21, 232, '#232329', 2);
    g.poly([[14, 214], [96, 212], [112, 226], [92, 240], [18, 240]], '#14182a'); g.line(18, 215, 94, 213, '#262c44', 2);
    g.line(52, 222, 104, 200, '#17171b', 7, 6).line(56, 218, 102, 199, '#34343c', 2);
    g.line(104, 202, 98, 232, '#121215', 3).line(98, 232, 80, 240, '#121215', 3);
  }

  // o.seated : le héros de dos au premier plan (plan d'ouverture). o.glitch : l'écran se dérègle.
  function scene(o = {}) {
    const g = P.make(W, H);
    room(g); desk(g); bin(g); chessBox(g); laptop(g, o); bottle(g); bits(g);
    if (o.seated) {
      const H0 = Hero || root.LR.Hero, back = H0.seated();
      // Dossier du fauteuil derrière lequel on voit le héros.
      g.poly([[70, 212], [152, 212], [160, 240], [62, 240]], '#101014');
      g.blit(back, 80, 166);
      g.poly([[84, 214], [140, 214], [146, 240], [78, 240]], '#14182a').line(84, 214, 140, 214, '#2b3150', 2).line(112, 216, 112, 238, '#0e1120', 2);
      g.rect(66, 218, 8, 22, '#17171b').rect(150, 218, 8, 22, '#17171b');
    } else chair(g);
    return g;
  }

  const api = { scene, WIDTH: W, HEIGHT: H };
  if (node) module.exports = api;
  else (root.LR = root.LR || {}).Bureau = api;
})(typeof window !== 'undefined' ? window : globalThis);
