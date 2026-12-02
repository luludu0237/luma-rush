// ROOKY, le chat du joueur, en pixel art. Dessiné d'après l'analyse de quatre photos de référence (elles ne font pas
// partie du projet) : roux tigré à poil court, « M » sur le front, tête très ronde et joues larges, corps trapu,
// yeux ambre-or mi-clos au regard boudeur, truffe rose brique, longues moustaches blanches, intérieur d'oreilles rose
// avec une pointe de poils, menton et bout des pattes plus clairs, queue épaisse et touffue à anneaux.
// 4.6 : ROOKY devient le compagnon légendaire (débloqué en finissant l'Aventure). Vue de profil animée pour le jeu
// (marche, assis, onde de choc) en 4 stades qui changent sa silhouette et ses détails selon ses améliorations.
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
  // ───────────── Compagnon de jeu, de profil (tourné vers la droite) ─────────────
  // pose : 'walk0'…'walk3', 'sit', 'cast' (onde de choc). stage : 0 chaton, 1 collier, 2 armure, 3 légende.
  const N = { neon: '#7df9ff', neonD: '#2fb8d0', gold: '#ffd34d', goldD: '#b8862a', steel: '#3a4560', steelL: '#6c7a9c', red: '#e0344f', wing: '#bff9ff' };
  function side(pose, stage = 0) {
    const g = P.make(66, 48, 2, 3), walk = pose.startsWith('walk') ? +pose.slice(4) : -1, sit = pose === 'sit', cast = pose === 'cast';
    const big = stage >= 3 ? 2 : stage >= 2 ? 1 : 0, rx = 12 + big * 1.5, low = cast ? 3 : 0;
    const stripe = stage >= 3 ? N.neon : C.stripe;
    if (stage >= 3) { // ailes de lumière (derrière le corps)
      g.poly([[24, 20 + low], [10, 4], [16, 16], [6, 12], [20, 24 + low]], N.wing).poly([[26, 20 + low], [18, 6], [22, 16]], N.neon);
    }
    // Queue épaisse à anneaux : dressée en marche, droite pendant l'onde, enroulée au sol assis
    const tailPts = sit ? [[22, 38], [14, 40], [10, 36], [14, 33]] : cast ? [[16, 26 + low], [12, 16], [12, 6]] : [[16, 26], [9, 20], [8, 11], [12, 6 + (walk % 2)]];
    for (let i = 0; i < tailPts.length - 1; i++) g.line(tailPts[i][0], tailPts[i][1], tailPts[i + 1][0], tailPts[i + 1][1], i % 2 ? stripe : C.fur, 5, 5);
    const te = tailPts[tailPts.length - 1]; g.ellipse(te[0], te[1], 2.5, 2.5, stage >= 2 ? N.neon : C.furD);
    if (sit) {
      g.ellipse(24, 34, 9, 8, C.fur).ellipse(31, 28, 8, 11, C.fur).ellipse(33, 31, 4, 7, C.cream); // hanche, buste, poitrail
      for (const y of [24, 29]) g.line(26, y, 30, y + 1, stripe);
      g.line(34, 34, 34, 41, C.fur, 4, 3.5).line(30, 35, 30, 41, C.furD, 4, 3.5); paw(g, 35, 41); paw(g, 22, 41);
    } else {
      // Pattes : arrière (hanche 19) et avant (épaule 37), la paire du fond plus sombre
      const sw = walk >= 0 ? [[3, -2], [1, 2], [-3, 2], [-1, -2]][walk] : cast ? [-3, 4] : [0, 0];
      for (const [hx, d, col] of [[19, -sw[1], C.furD], [37, -sw[0], C.furD], [21, sw[0], C.fur], [39, sw[1], C.fur]]) {
        g.line(hx, 30 + low, hx + d * 0.5, 36, col, 4.5, 4).line(hx + d * 0.5, 36, hx + d + (cast && hx > 30 ? 4 : 0), 41, col, 4, 3.5);
        g.ellipse(hx + d + (cast && hx > 30 ? 4 : 0), 41, 2.5, 1.6, C.cream);
      }
      g.ellipse(29, 27 + low, rx, 8, C.fur).paint(C.fur, C.furD, (x, y) => y > 31 + low); // corps trapu
      g.ellipse(31, 32 + low, 9, 3.5, C.cream);
      for (const x of [22, 27, 32]) g.line(x, 20 + low, x + 1, 26 + low, stripe, stage >= 3 ? 2 : 1);
      if (cast) for (const x of [20, 25, 30]) g.line(x, 19 + low, x - 1, 16 + low, C.furL); // poils hérissés
    }
    // Armure (stade 2+) : plaque d'épaule et dossière à liseré lumineux
    if (stage >= 2 && !sit) { g.poly([[20, 19 + low], [36, 19 + low], [38, 23 + low], [19, 23 + low]], N.steel).line(20, 22 + low, 37, 22 + low, N.neon).rect(33, 20 + low, 4, 2, N.steelL); }
    if (stage >= 2 && sit) g.poly([[26, 19], [36, 19], [37, 23], [26, 23]], N.steel).line(27, 22, 36, 22, N.neon);
    // Tête de profil : ronde, joue large, museau clair, oreilles avec pointe de poils
    const hx = sit ? 39 : 45, hy = (sit ? 15 : 18) + low;
    g.poly([[hx - 5, hy - 6], [hx - 3, hy - 15], [hx + 1, hy - 7]], C.fur).poly([[hx - 4, hy - 7], [hx - 3, hy - 12], [hx - 1, hy - 7]], C.pink);
    g.poly([[hx + 1, hy - 7], [hx + 5, hy - 14], [hx + 7, hy - 5]], C.fur).poly([[hx + 2, hy - 7], [hx + 5, hy - 11], [hx + 6, hy - 6]], C.pink);
    if (stage >= 2) g.set(hx - 3, hy - 16, N.neon).set(hx + 5, hy - 15, N.neon); // pointes d'oreilles lumineuses
    g.ellipse(hx, hy, 9, 8, C.fur).ellipse(hx - 2, hy + 4, 7, 4, C.fur);
    g.ellipse(hx + 6, hy + 4, 4, 3, C.cream);
    g.line(hx - 4, hy - 5, hx - 2, hy - 8, stripe).line(hx, hy - 5, hx + 1, hy - 8, stripe).line(hx - 7, hy + 1, hx - 3, hy + 1, stripe);
    const eye = stage >= 2 ? N.neon : C.eye;
    g.ellipse(hx + 3, hy - 1, 2.4, 2, eye).rect(hx + 3, hy - 2, 1, 3, C.pupil);
    if (!cast) g.rect(hx + 1, hy - 3, 5, 1, C.lid); // paupière boudeuse
    g.poly([[hx + 9, hy + 2], [hx + 10, hy + 3], [hx + 8, hy + 4]], C.nose);
    if (cast) g.ellipse(hx + 7, hy + 6, 2, 1.6, C.ink).set(hx + 6, hy + 5, C.whisker); // gueule ouverte, croc
    for (const k of [0, 2]) g.line(hx + 7, hy + 4 + k * 0.5, hx + 14, hy + 2 + k * 1.5, C.whisker);
    // Collier (stade 1+) : bande et médaille dorée ; cyan au stade 2+
    if (stage >= 1) { g.line(hx - 6, hy + 5, hx - 2, hy + 8, stage >= 2 ? N.neonD : N.red, 2).ellipse(hx - 3, hy + 10, 1.6, 1.6, N.gold); }
    if (stage >= 3) { g.ellipse(hx, hy - 17, 6, 1.6, N.gold); g.ellipse(hx, hy - 17, 4, 0.6, null); } // auréole
    return g.outline(C.ink);
  }
  const STAGES = [{ id: 0, name: 'Chaton', scale: 0.78 }, { id: 1, name: 'Rôdeur', scale: 0.86 }, { id: 2, name: 'Gardien', scale: 0.94 }, { id: 3, name: 'Légende', scale: 1.02 }];
  const api = { body, portrait, side, STAGES, colors: C, POSES: ['assis', 'patte', 'bouche', 'boule'], SIDE: ['walk0', 'walk1', 'walk2', 'walk3', 'sit', 'cast'], MOODS: ['boudeur', 'attentif', 'endormi'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LR = Object.assign(root.LR || {}, { Rooky: api });
})(typeof window !== 'undefined' ? window : globalThis);
