// Luckenson (nom provisoire), héros de l'Aventure, en pixel art. Dessiné d'après deux photos de référence,
// qui ne font pas partie du projet : locks courtes, lunettes à monture transparente, deux clous d'oreille,
// col montant noir, veste à capuche zippée courte, ceinture noire à double rangée d'œillets, pantalon blanc.
// Pas encore chargé par le jeu : aperçu à valider avant l'Aventure (lot 5).
(function (root) {
  'use strict';
  const P = typeof module !== 'undefined' && module.exports ? require('../pixel.js') : root.LR.Pixel;
  const C = {
    ink: '#0a0708', skin: '#6a4030', skinD: '#4c2c21', skinL: '#84543d', lip: '#8a4a45', lipD: '#5e302d',
    hair: '#17110f', hairL: '#3a2a23', eye: '#f2ece4', iris: '#1c0f0a', frame: '#d5e8ee', lens: '#f4feff', stud: '#ffffff', studD: '#9fb6c8',
    coat: '#1b1b21', coatD: '#101014', coatL: '#32323d', neck: '#232329', zip: '#aab3bd', zipD: '#6a727c',
    belt: '#121214', eyelet: '#c9d0d6', pant: '#e9e5da', pantD: '#c3beb0', pantL: '#faf7ef', shoe: '#d9d9de', shoeD: '#8d8d97',
  };

  // Locks : mèches torsadées qui retombent autour du crâne.
  // Chaque mèche est cernée avant d'être remplie : elles restent séparées au lieu de former une masse.
  function lock(g, x0, y0, x1, y1, t) {
    const mx = (x0 + x1) / 2 + (x1 > x0 ? 1 : -1), my = (y0 + y1) / 2 - 0.5;
    for (const [col, extra] of [[C.ink, 1.7], [C.hair, 0]]) { g.line(x0, y0, mx, my, col, t + extra, t - 0.2 + extra); g.line(mx, my, x1, y1, col, t - 0.2 + extra, Math.max(1.2, t - 1) + extra); }
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.7));
    for (let k = 1; k < n; k += 2) { const u = k / n, a = u < 0.5 ? [x0, y0, mx, my, u * 2] : [mx, my, x1, y1, u * 2 - 1]; g.set(a[0] + (a[2] - a[0]) * a[4], a[1] + (a[3] - a[1]) * a[4], C.hairL); }
  }

  // ───────────── Personnage de jeu, de profil (tourné vers la droite) ─────────────
  // pose : 'idle0', 'idle1', 'walk0'…'walk3', 'surprise', 'back' (assis de dos, au bureau) — dessins validés, inchangés.
  // 4.6 : poses animées (RIG) construites avec exactement le même buste, la même tête et les mêmes jambes,
  // seulement articulés autrement : saut en 6 temps, glissade, canette de Vody, malaise.
  const CAN = { body: '#4a1fb8', bodyL: '#7b4dff', top: '#d9dde3', stripe: '#b6ff3b', ink: '#0a0708' };
  // Correction 4.6 : la Vody change de parfum à chaque canette (couleur du corps, reflet, bande). Index 0 = la violette d'origine.
  const FLAVORS = [['#4a1fb8', '#7b4dff', '#b6ff3b'], ['#0e8fb3', '#3ef2ff', '#ffe14d'], ['#d9621f', '#ffb14d', '#ff4f9a'], ['#c2185b', '#ff5d8a', '#7df9ff'], ['#2e9e3e', '#7dff8a', '#fff6b0']];
  const SICK = '#5f5a36', SICKD = '#454127'; // teint verdâtre du malaise

  function leg(g, hx, hy, kx, ky, fx, fy, col) {
    g.line(hx, hy, kx, ky, col, 5, 4.5).line(kx, ky, fx, fy, col, 4.5, 4);
    g.line(hx - 1, hy + 2, kx - 1, ky, col === C.pant ? C.pantL : C.pant); // reflet le long de la cuisse
    g.rect(fx - 2, fy, 6, 3, C.shoe).rect(fx - 2, fy + 2, 7, 1, C.shoeD);
  }
  // Canette de Vody : violet profond, bande vert acide, couvercle argent (design original).
  function can(g, x, y, tilt, f = 0) {
    const [body, bodyL, stripe] = FLAVORS[f % FLAVORS.length], CAN = { body, bodyL, stripe, top: '#d9dde3' };
    if (tilt) { g.line(x - 2, y + 2, x + 2, y - 2, CAN.body, 3.2, 3.2).line(x - 1, y + 1, x + 1, y - 1, CAN.stripe).set(x + 3, y - 3, CAN.top).set(x + 2, y - 3, CAN.top); return; }
    g.rect(x - 1, y - 3, 3, 6, CAN.body).rect(x - 1, y - 4, 3, 1, CAN.top).set(x - 1, y - 2, CAN.bodyL).set(x, y, CAN.stripe).set(x + 1, y, CAN.stripe);
  }
  // Buste, bras et tête (commun à toutes les poses). o : { y, b (respiration), arm, shock, mouth, ill }.
  function upper(g, o) {
    const y = o.y, breath = o.b || 0, shock = !!o.shock, arm = o.arm;
    g.rect(10, 31, 11, 5, C.pant).line(19, 33, 18, 38, C.pantD);
    // Ceinture à double rangée d'œillets
    g.rect(10, 30, 11, 4, C.belt); for (let x = 11; x < 19; x += 2) g.set(x, 31, C.eyelet).set(x, 33, C.eyelet); g.rect(19, 30, 2, 4, C.zip);
    // Buste : col montant, veste courte ouverte, capuche dans le dos
    g.poly([[11, y + 1], [19, y], [21, y + 6], [21, 30], [10, 30], [9, y + 5]], C.coat);
    g.poly([[17, y + 1], [20, y + 2], [21, y + 8], [20, 29], [17, 29]], C.neck);
    g.line(17, y + 2, 16, 28, C.zip).line(21, y + 4, 21, 27, C.zipD);
    g.ellipse(9, y + 3, 4, 4, C.coat).line(7, y + 2, 10, y + 7, C.coatL).line(10, y + 8, 11, 29, C.coatD, 2);
    g.rect(10, 29, 8, 2, C.coatD);
    // Bras
    g.line(arm[0][0], arm[0][1], arm[1][0], arm[1][1], C.coatL, 4.5, 4).line(arm[1][0], arm[1][1], arm[2][0], arm[2][1], C.coatL, 4, 3.5);
    g.ellipse(arm[2][0], arm[2][1] + (shock ? -1 : 1), 1.8, 1.8, C.skin);
    // Cou et tête de profil
    g.rect(14, y - 3, 5, 5, C.neck);
    g.ellipse(17, 8 + breath, 5.5, 6, C.skin).poly([[19, 5 + breath], [23, 10 + breath], [21, 11 + breath], [22, 13 + breath], [18, 15 + breath], [14, 13 + breath]], C.skin);
    g.paint(C.skin, C.skinD, (px, py) => py > 12 + breath && px < 17);
    g.set(23, 10 + breath, C.skinL).rect(20, 12 + breath, 2, 1, C.lip);
    if (shock || o.mouth === 'open') g.rect(20, 12 + breath, 2, 2, C.ink);
    if (o.mouth === 'wide') g.rect(19, 12 + breath, 4, 3, C.ink).set(22, 12 + breath, C.lip); // haut-le-cœur : bouche grande ouverte
    // Lunettes transparentes
    g.rect(18, 6 + breath, 5, 1, C.frame).rect(18, 9 + breath, 5, 1, C.frame).rect(18, 6 + breath, 1, 4, C.frame).rect(22, 6 + breath, 1, 4, C.frame);
    g.line(14, 8 + breath, 18, 7 + breath, C.frame);
    g.set(20, 7 + breath, C.eye).set(21, 7 + breath, C.iris).set(21, 8 + breath, shock ? C.eye : C.skinD);
    if (o.ill) g.rect(20, 7 + breath, 2, 1, C.skinD); // paupière lourde
    if (shock) g.rect(19, 4 + breath, 4, 1, C.ink); else g.rect(19, 5 + breath, 4, 1, C.hair);
    // Oreille et clous
    g.ellipse(13, 10 + breath, 1.4, 2, C.skinL).set(13, 12 + breath, C.stud).set(14, 12 + breath, C.studD);
    // Locks courtes
    g.ellipse(15, 3 + breath, 7, 4, C.hair).ellipse(11, 6 + breath, 4, 4, C.hair);
    for (const [x0, y0, x1, y1] of [[17, 1, 25, 5], [15, 0, 21, -2], [12, 0, 10, -2], [11, 2, 4, 3], [11, 3, 4, 9], [11, 5, 6, 14], [12, 6, 9, 17], [13, 7, 12, 16], [19, 2, 22, 7], [10, 1, 5, -1]]) lock(g, x0, y0 + breath, x1, y1 + breath, 1.9);
    for (const [px, py] of [[13, 1], [16, 3], [11, 4], [18, 1], [9, 8]]) g.set(px, py + breath, C.hairL);
    if (o.ill) { g.paint(C.skin, SICK, (px, py) => py < 16 + breath); g.paint(C.skinD, SICKD, (px, py) => py < 16 + breath); } // visage seulement
    if (o.can) can(g, o.can[0], o.can[1], o.can[2], o.flavor);
  }

  function body(pose) {
    const [base, fl] = pose.split('~'); // « drink2~3 » : pose drink2 avec la canette du parfum 3
    if (RIG[base]) return rigged(base, +fl || 0);
    const g = P.make(36, 58, 2, 3);
    const walk = pose.startsWith('walk') ? +pose.slice(4) : -1, breath = pose === 'idle1' ? 1 : 0, shock = pose === 'surprise';
    const stride = [[6, -5], [2, -1], [-5, 6], [-1, 2]][walk] || (shock ? [-4, 4] : [-1, 2]);
    // Jambes : pantalon blanc, jambe arrière d'abord
    [[stride[0], C.pantD, 13], [stride[1], C.pant, 17]].forEach(([dx, col, x]) => {
      g.line(x, 34, x + dx * 0.55, 42, col, 5, 4.5).line(x + dx * 0.55, 42, x + dx, 50, col, 4.5, 4);
      g.line(x - 1, 36, x - 1 + dx * 0.9, 49, col === C.pant ? C.pantL : C.pant);
      g.rect(x + dx - 2, 50, 6, 3, C.shoe).rect(x + dx - 2, 52, 7, 1, C.shoeD);
    });
    const y = 15 + breath;
    const arm = shock ? [[14, y + 4], [21, y + 9], [24, y + 1]] : walk >= 0 ? [[13, y + 3], [13 - stride[1] * 0.45, y + 9], [13 - stride[1] * 0.8, y + 13]] : [[13, y + 3], [11, y + 9], [12, y + 13 + breath]];
    upper(g, { y, b: breath, arm, shock });
    return g.outline(C.ink);
  }

  // Poses articulées. d : abaissement du buste (px), x : décalage du buste ; legs : [genou x, y, pied x, y] pour la jambe
  // arrière (hanche 13) puis avant (hanche 17), hanches abaissées de d ; arm : épaule, coude, main (repère du buste).
  const Y = 15;
  const RIG = {
    crouch: { d: 4, legs: [[16, 43, 11, 50], [23, 42, 19, 50]], arm: [[13, Y + 3], [17, Y + 8], [20, Y + 11]] }, // préparation, relevé de glissade
    takeoff: { d: -1, legs: [[11, 41, 6, 48], [23, 38, 21, 45]], arm: [[13, Y + 3], [18, Y - 1], [21, Y - 5]] }, // impulsion
    rise: { d: 0, legs: [[19, 38, 14, 44], [24, 37, 20, 44]], arm: [[13, Y + 3], [17, Y + 7], [21, Y + 5]] }, // décollage, genoux repliés
    apex: { d: 0, legs: [[17, 40, 13, 47], [22, 40, 20, 48]], arm: [[13, Y + 3], [9, Y + 7], [6, Y + 4]] }, // phase aérienne
    fall: { d: 0, legs: [[12, 42, 9, 50], [19, 42, 21, 50]], arm: [[13, Y + 3], [9, Y + 1], [8, Y - 4]] }, // chute, jambes tendues vers le sol
    // Glissade : buste bas et un peu en arrière, jambe avant allongée au ras du sol, jambe arrière repliée dessous, main d'appui.
    slide: { d: 14, x: -3, legs: [[9, 50, 15, 50], [23, 50, 30, 50]], arm: [[13, Y + 3], [8, Y + 10], [5, Y + 17]] },
    slideIn: { d: 9, x: -1, legs: [[13, 48, 12, 50], [24, 47, 28, 50]], arm: [[13, Y + 3], [10, Y + 9], [7, Y + 14]] },
    // Canette de Vody : sortie, vers la bouche, bue tête en arrière, fin.
    drink0: { d: 0, legs: [[13, 42, 12, 50], [18, 42, 19, 50]], arm: [[13, Y + 3], [15, Y + 9], [17, Y + 13]], can: [18, Y + 10] },
    drink1: { d: 0, legs: [[13, 42, 12, 50], [18, 42, 19, 50]], arm: [[13, Y + 3], [20, Y + 8], [21, Y + 2]], can: [22, Y - 1] },
    drink2: { d: -1, legs: [[12, 42, 11, 50], [18, 42, 20, 50]], arm: [[13, Y + 3], [20, Y + 3], [22, Y - 4]], can: [23, Y - 6, 1], mouth: 'open' },
    drink3: { d: 0, legs: [[13, 42, 12, 50], [18, 42, 19, 50]], arm: [[13, Y + 3], [18, Y + 9], [20, Y + 7]], can: [21, Y + 6] },
    // Malaise : main sur le ventre, puis plié en deux (vomissement), puis récupération en s'essuyant la bouche.
    sick0: { d: 2, legs: [[15, 43, 11, 50], [20, 43, 20, 50]], arm: [[13, Y + 3], [17, Y + 8], [20, Y + 12]], ill: true },
    sick1: { d: 6, x: 2, legs: [[17, 44, 11, 50], [23, 44, 21, 50]], arm: [[13, Y + 3], [17, Y + 10], [19, Y + 15]], ill: true, mouth: 'open' },
    // 4.7 : haut-le-cœur, plié plus bas et projeté vers l'avant, main sur le genou, bouche grande ouverte.
    sick3: { d: 9, x: 3, legs: [[18, 45, 11, 50], [25, 45, 22, 50]], arm: [[13, Y + 3], [18, Y + 11], [21, Y + 17]], ill: true, mouth: 'wide' },
    sick2: { d: 2, legs: [[14, 43, 11, 50], [20, 43, 20, 50]], arm: [[13, Y + 3], [19, Y + 7], [21, Y - 1]], ill: true },
  };
  // Grille un peu plus large (jambe tendue en glissade), centrée au même endroit que les poses validées.
  function rigged(pose, flavor = 0) {
    const r = RIG[pose], g = P.make(42, 58, 5, 3), U = P.make(42, 58, 5, 3), d = r.d, ux = r.x || 0;
    leg(g, 13 + ux, 34 + d, r.legs[0][0], r.legs[0][1], r.legs[0][2], r.legs[0][3], C.pantD);
    leg(g, 17 + ux, 34 + d, r.legs[1][0], r.legs[1][1], r.legs[1][2], r.legs[1][3], C.pant);
    upper(U, { y: Y, arm: r.arm, mouth: r.mouth, ill: r.ill, can: r.can, flavor });
    g.blit(U, ux - 5, d - 3);
    return g.outline(C.ink);
  }
  const RIG_POSES = Object.keys(RIG);

  // Assis, vu de dos : premier plan de la cinématique du bureau.
  function seated() {
    const g = P.make(64, 62);
    g.poly([[10, 62], [12, 38], [20, 30], [44, 30], [52, 38], [54, 62]], C.coat);
    g.ellipse(32, 35, 15, 8, C.coat).ellipse(32, 37, 11, 6, C.coatD).line(19, 34, 32, 44, C.coatL).line(45, 34, 32, 44, C.coatL);
    g.line(14, 42, 5, 58, C.coat, 9, 6).line(50, 42, 59, 56, C.coat, 9, 6).ellipse(5, 59, 3, 2.5, C.skin).ellipse(60, 57, 3, 2.5, C.skin);
    g.line(32, 46, 32, 62, C.coatD);
    g.rect(27, 24, 10, 8, C.neck);
    g.ellipse(21, 18, 2, 3, C.skin).ellipse(43, 18, 2, 3, C.skin).set(20, 21, C.stud).set(44, 21, C.stud);
    g.ellipse(32, 15, 11, 11, C.hair);
    for (let i = 0; i < 17; i++) { const a = Math.PI * (1.02 + (i / 16) * 0.96) - Math.PI; const x = 32 + Math.cos(Math.PI + (i / 16) * Math.PI) * 11, y = 13 + Math.sin(Math.PI + (i / 16) * Math.PI) * 9; lock(g, x, y, x + (x - 32) * 0.35, y + 8 + (i % 3) * 2 + Math.sin(a), 3); }
    for (let i = 0; i < 7; i++) lock(g, 24 + i * 2.7, 9 + (i % 2) * 3, 23 + i * 3, 23 + (i % 3) * 2, 2.6);
    // Branches des lunettes qui dépassent
    g.line(19, 16, 22, 15, C.frame).line(42, 15, 45, 16, C.frame);
    return g.outline(C.ink);
  }

  // ───────────── Portrait de dialogue, de face ─────────────
  // expression : 'neutre', 'surpris', 'determine', 'blase'.
  function portrait(expression) {
    const g = P.make(64, 72), cx = 32;
    // Épaules, veste ouverte, col montant
    g.poly([[4, 72], [8, 60], [20, 53], [44, 53], [56, 60], [60, 72]], C.coat);
    g.ellipse(cx, 56, 18, 6, C.coatD);
    g.poly([[23, 55], [41, 55], [39, 72], [25, 72]], C.neck);
    g.line(22, 56, 25, 72, C.zip).line(42, 56, 39, 72, C.zip).line(12, 62, 18, 72, C.coatL).line(52, 62, 46, 72, C.coatL);
    g.rect(26, 46, 12, 10, C.neck).line(26, 49, 37, 49, C.coatL).line(26, 52, 37, 52, C.coatL);
    // Oreilles et clous
    for (const [x, d] of [[18, -1], [46, 1]]) { g.ellipse(x, 31, 2.6, 4.2, C.skin).ellipse(x, 31, 1, 2, C.skinD); g.set(x + d, 36, C.stud).set(x + d, 37, C.studD); }
    // Visage allongé, menton fin
    g.ellipse(cx, 26, 13.5, 15, C.skin).poly([[19, 30], [45, 30], [41, 42], [35, 47], [29, 47], [23, 42]], C.skin);
    g.paint(C.skin, C.skinD, (x, y) => x < 22 || x > 43 || (y > 43 && (x < 28 || x > 36)));
    g.line(30, 44, 34, 44, C.skinL).line(31, 29, 31, 34, C.skinL, 2);
    g.ellipse(32, 35, 3.4, 1.8, C.skin).set(29, 36, C.skinD).set(35, 36, C.skinD).line(30, 36.5, 34, 36.5, C.skinD);
    // Yeux et sourcils
    const wide = expression === 'surpris', low = expression === 'blase', firm = expression === 'determine';
    for (const [x, d] of [[25, -1], [39, 1]]) {
      const brow = wide ? 22 : 24;
      g.line(x - 3, brow + (firm ? (d < 0 ? 0 : 1) : 0), x + 3, brow + (firm ? (d < 0 ? 1 : 0) : 0), C.hair, 1.6);
      g.rect(x - 2, wide ? 26 : low ? 29 : 27, 5, wide ? 4 : low ? 1 : 2, C.eye);
      g.rect(x - 0.5, wide ? 27 : low ? 29 : 27, 2, wide ? 2 : low ? 1 : 2, C.iris);
      g.line(x - 3, wide ? 25 : low ? 28 : 26, x + 3, wide ? 25 : low ? 28 : 26, C.skinD);
    }
    // Bouche
    if (wide) g.ellipse(32, 41.5, 3, 2.6, C.ink).line(30, 39, 34, 39, C.lip).line(30, 44, 34, 44, C.lip);
    else if (firm) g.line(28, 40, 36, 40, C.lipD).line(29, 41, 35, 41, C.lip).set(36, 39, C.lipD);
    else g.line(29, 39.5, 35, 39.5, C.lip, 1.5).line(28, 41, 36, 41, C.lipD).line(29, 42, 35, 42, C.lip);
    // Lunettes à monture transparente : cadre clair, reflets, verres traversants
    for (const x of [19, 34]) {
      for (let i = x + 1; i < x + 11; i++) g.set(i, 24, C.frame).set(i, 32, C.frame);
      for (let j = 25; j < 32; j++) g.set(x, j, C.frame).set(x + 11, j, C.frame);
      g.set(x + 2, 25, C.lens).set(x + 3, 25, C.lens).set(x + 2, 26, C.lens);
    }
    g.line(30, 25, 34, 25, C.frame).line(19, 26, 17, 28, C.frame).line(45, 26, 47, 28, C.frame);
    // Locks courtes : calotte, puis mèches qui retombent sur le front et les tempes
    g.ellipse(cx, 13, 15, 9, C.hair);
    const fringe = [[23, 9, 19, 20], [27, 8, 25, 18], [31, 7, 30, 17], [35, 8, 37, 17], [39, 9, 42, 19]];
    const sides = [[22, 11, 12, 33], [19, 15, 14, 42], [18, 20, 17, 31], [21, 9, 8, 24], [42, 11, 52, 33], [45, 15, 50, 42], [46, 20, 47, 31], [43, 9, 56, 24],
      [24, 7, 14, 12], [40, 7, 50, 12], [28, 6, 22, 1], [36, 6, 42, 1], [32, 5, 31, 0], [22, 8, 11, 17], [42, 8, 53, 17]];
    for (const l of sides) lock(g, ...l, 3);
    for (const l of fringe) lock(g, ...l, 2.6);
    for (const [x, y] of [[25, 9], [31, 7], [38, 8], [21, 12], [43, 13], [34, 11], [28, 13]]) g.set(x, y, C.hairL);
    return g.outline(C.ink);
  }

  // 4.9 : tenue aux couleurs d'un skin. Seules les couleurs des vêtements changent (veste, col, fermeture, pantalon, chaussures) :
  // même silhouette, mêmes proportions, aucun membre ajouté. pal = { body, body2, glow } (palette du skin).
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), out = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shade = (c, k) => out(hex(c).map(v => (k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  function outfit(grid, pal) {
    const ok = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
    if (!pal || !ok(pal.body) || !ok(pal.body2)) return grid;
    const glow = ok(pal.glow) ? pal.glow : pal.body;
    const map = { [C.coat]: pal.body2, [C.coatD]: shade(pal.body2, -0.35), [C.coatL]: shade(pal.body2, 0.22), [C.neck]: shade(pal.body2, 0.1), [C.zip]: glow, [C.zipD]: shade(glow, -0.4),
      [C.pant]: pal.body, [C.pantD]: shade(pal.body, -0.18), [C.pantL]: shade(pal.body, 0.35), [C.shoe]: shade(glow, 0.55), [C.shoeD]: shade(glow, -0.2) };
    const g = P.make(grid.w, grid.h);
    for (let i = 0; i < grid.d.length; i++) g.d[i] = map[grid.d[i]] || grid.d[i];
    return g;
  }

  const api = { body, seated, outfit, portrait, colors: C, CAN, FLAVORS, RIG_POSES, BODY: ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'surprise'], FACES: ['neutre', 'surpris', 'determine', 'blase'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Hero = api;
})(typeof window !== 'undefined' ? window : globalThis);
