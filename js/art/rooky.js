// ROOKY, le chat du joueur, en pixel art. Dessiné d'après l'analyse de quatre photos de référence (elles ne font pas
// partie du projet) : roux tigré à poil court, « M » sur le front, tête très ronde et joues larges, corps trapu,
// yeux ambre-or mi-clos au regard boudeur, truffe rose brique, longues moustaches blanches, intérieur d'oreilles rose
// avec une pointe de poils, menton et bout des pattes plus clairs, queue épaisse et touffue à anneaux.
// APERÇU À VALIDER : pas chargé par le jeu, pas intégré comme personnage ni comme boss tant que le joueur n'a pas validé.
(function (root) {
  'use strict';
  const P = typeof module !== 'undefined' && module.exports ? require('../pixel.js') : root.LR.Pixel;
  const C = {
    ink: '#1a0e08', fur: '#e8893a', furD: '#b85e22', furL: '#f6b36a', stripe: '#a24d1a', cream: '#fbe3c0', creamD: '#e9c79a',
    eye: '#e8b028', eyeD: '#b07a10', pupil: '#1a0e08', lid: '#c7702c', nose: '#c4605a', noseD: '#8e3d3a', pink: '#f2a7a0', pad: '#e88a8a', whisker: '#ffffff',
  };

  // Tête vue de face : base commune à toutes les poses. lid : 0 ouverts, 1 mi-clos (boudeur), 2 presque fermés.
  function head(g, cx, cy, lid = 1) {
    for (const d of [-1, 1]) { // oreilles, intérieur rose, petite pointe de poils
      g.poly([[cx + d * 7, cy - 9], [cx + d * 15, cy - 19], [cx + d * 17, cy - 6]], C.fur);
      g.poly([[cx + d * 9, cy - 9], [cx + d * 14, cy - 16], [cx + d * 15, cy - 8]], C.pink);
      g.set(cx + d * 15, cy - 20, C.furL).set(cx + d * 14, cy - 15, C.cream);
    }
    g.ellipse(cx, cy, 17, 14, C.fur); // tête très ronde
    g.ellipse(cx - 11, cy + 5, 8, 6, C.fur).ellipse(cx + 11, cy + 5, 8, 6, C.fur); // joues larges
    g.ellipse(cx, cy + 8, 9, 5, C.cream); // museau et menton clairs
    // « M » sur le front et rayures des joues
    g.line(cx - 5, cy - 7, cx - 3, cy - 12, C.stripe).line(cx - 3, cy - 12, cx, cy - 8, C.stripe).line(cx, cy - 8, cx + 3, cy - 12, C.stripe).line(cx + 3, cy - 12, cx + 5, cy - 7, C.stripe);
    for (const d of [-1, 1]) { g.line(cx + d * 13, cy - 2, cx + d * 17, cy - 1, C.stripe); g.line(cx + d * 13, cy + 2, cx + d * 18, cy + 3, C.stripe); }
    // Yeux ambre, grandes pupilles, paupière lourde
    for (const d of [-1, 1]) {
      const ex = cx + d * 7, ey = cy;
      g.ellipse(ex, ey, 4, 3, C.eye).rect(ex - 1, ey - 2, 2, 5, C.pupil).set(ex + d, ey - 1, C.whisker);
      if (lid >= 1) g.rect(ex - 4, ey - 3, 9, 2 + (lid - 1) * 2, C.lid).line(ex - 4, ey - 1 + (lid - 1) * 2, ex + 4, ey - 1 + (lid - 1) * 2, C.ink);
    }
    g.poly([[cx - 2, cy + 5], [cx + 2, cy + 5], [cx, cy + 7]], C.nose).set(cx, cy + 6, C.noseD); // truffe rose brique
    g.line(cx, cy + 7, cx, cy + 9, C.noseD).line(cx, cy + 9, cx - 2, cy + 10, C.noseD).line(cx, cy + 9, cx + 2, cy + 10, C.noseD);
    for (const d of [-1, 1]) for (const k of [-1, 1, 3]) g.line(cx + d * 6, cy + 7 + k * 0.6, cx + d * 22, cy + 5 + k * 1.6, C.whisker); // longues moustaches
  }
  function tail(g, pts) { // queue épaisse, touffue, à anneaux
    for (let i = 0; i < pts.length - 1; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], i % 2 ? C.stripe : C.fur, 6, 6);
    const e = pts[pts.length - 1]; g.ellipse(e[0], e[1], 4, 4, C.furD);
  }
  function paw(g, x, y) { g.ellipse(x, y, 4, 3, C.cream).set(x - 2, y + 2, C.pad).set(x, y + 2, C.pad).set(x + 2, y + 2, C.pad); }

  // pose : 'assis' (boudeur), 'patte' (patte tendue vers l'objectif), 'bouche' (patte devant la bouche), 'boule' (couché en boule).
  function body(pose) {
    const g = P.make(82, 76, 1, 0);
    if (pose === 'boule') {
      tail(g, [[60, 60], [66, 50], [60, 40], [46, 38]]);
      g.ellipse(40, 56, 26, 13, C.fur).paint(C.fur, C.furD, (x, y) => y > 62);
      for (const x of [26, 34, 44, 52]) g.line(x, 46, x + 3, 64, C.stripe);
      paw(g, 26, 64);
      head(g, 26, 46, 2);
      return g.outline(C.ink);
    }
    tail(g, [[52, 64], [64, 62], [70, 52], [68, 42]]);
    g.ellipse(40, 54, 18, 15, C.fur).paint(C.fur, C.furD, (x, y) => x > 50); // corps massif et trapu
    g.ellipse(40, 56, 9, 11, C.cream); // poitrail clair
    for (const y of [46, 52, 58]) { g.line(24, y, 30, y + 2, C.stripe); g.line(50, y, 56, y + 2, C.stripe); }
    paw(g, 32, 68); paw(g, 48, 68);
    if (pose === 'patte') { g.line(28, 56, 10, 44, C.fur, 7, 6); for (const k of [0, 1]) g.line(9 + k * 3, 42, 14 + k * 3, 48, C.stripe); paw(g, 8, 42); }
    head(g, 40, 32, pose === 'patte' ? 0 : 1);
    if (pose === 'bouche') { g.line(30, 60, 36, 46, C.fur, 7, 6); paw(g, 37, 42); }
    return g.outline(C.ink);
  }
  // Portrait (boîtes de dialogue) : lid 1 = boudeur habituel, 0 = attentif.
  function portrait(mood = 'boudeur') {
    const g = P.make(64, 64);
    g.ellipse(32, 62, 26, 14, C.fur).ellipse(32, 62, 12, 10, C.cream);
    head(g, 32, 34, mood === 'attentif' ? 0 : mood === 'endormi' ? 2 : 1);
    return g.outline(C.ink);
  }
  const api = { body, portrait, colors: C, POSES: ['assis', 'patte', 'bouche', 'boule'], MOODS: ['boudeur', 'attentif', 'endormi'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LR = Object.assign(root.LR || {}, { Rooky: api });
})(typeof window !== 'undefined' ? window : globalThis);
