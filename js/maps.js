// Maps du BATTLE : une nouvelle disposition toutes les 10 vagues (10, 20, 30, 40, puis le cycle repart en miroir).
// Module pur : aucune dépendance au navigateur, la géométrie de chaque map se vérifie sur toutes les tailles d'écran.
// x : fraction de la largeur jouable. Plateformes (traversables par-dessous) : 'lo' ou 'hi'. Blocs (solides) : hauteur ≤ 80.
(function (root) {
  'use strict';
  // pal : [nom, ciel haut, ciel milieu, ciel bas, sol, accent], même format que les zones des thèmes.
  const MAPS = [
    { name: 'PLACE NÉON', sky: null, amb: null, pal: null, start: 0.5,
      plats: [[0.2, 150, 'lo'], [0.8, 150, 'lo'], [0.5, 130, 'hi']], blocks: [], hazards: [], portals: [], turrets: [] },
    { name: 'PASSERELLES SUSPENDUES', sky: 'future', amb: null, start: 0.25,
      pal: ['Passerelles', '#04121f', '#0b4a63', '#4fc4c9', '#062030', '#7dfff0'],
      plats: [[0.12, 120, 'lo'], [0.36, 120, 'hi'], [0.64, 120, 'lo'], [0.88, 120, 'hi']],
      blocks: [[0.5, 46, 56]], hazards: [], portals: [0.12, 0.76], turrets: [0.2, 0.74] },
    { name: 'FONDERIE', sky: 'volcano', amb: 'embers', start: 0.39,
      pal: ['Fonderie', '#100302', '#4a0d06', '#d1491a', '#1c0502', '#ffb13e'],
      plats: [[0.5, 190, 'lo'], [0.15, 120, 'hi'], [0.85, 120, 'hi']],
      blocks: [[0.26, 42, 48], [0.74, 42, 48]], hazards: [['lava', 0.5, 105]], portals: [0.1, 0.9], turrets: [0.16, 0.84] },
    { name: 'RÉACTEUR', sky: 'galaxy', amb: null, start: 0.5,
      pal: ['Réacteur', '#05010f', '#200a4d', '#5b1f9e', '#0b0420', '#b48cff'],
      plats: [[0.29, 110, 'hi'], [0.5, 150, 'lo'], [0.71, 110, 'hi']],
      blocks: [[0.11, 44, 72], [0.89, 44, 72]], hazards: [['arc', 0.31, 24, 0], ['arc', 0.69, 24, 2]], portals: [0.2, 0.8], turrets: [0.22, 0.78] },
    { name: 'CITADELLE', sky: 'ice', amb: 'snow', start: 0.21,
      pal: ['Citadelle', '#020a1a', '#14305c', '#7fa8d9', '#0a1830', '#e6f3ff'],
      plats: [[0.1, 128, 'hi'], [0.28, 110, 'lo'], [0.72, 110, 'lo'], [0.9, 128, 'hi']],
      blocks: [[0.5, 110, 78]], hazards: [['lava', 0.355, 62], ['lava', 0.645, 62]], portals: [0.1, 0.9], turrets: [0.14, 0.86] },
  ];
  const indexFor = wave => Math.floor(Math.max(0, wave) / 10);
  const def = index => (index <= 0 ? MAPS[0] : MAPS[1 + ((index - 1) % (MAPS.length - 1))]);
  const mirrored = index => index > 0 && Math.floor((index - 1) / (MAPS.length - 1)) % 2 === 1;

  function layout(index, VW, GY, safeL = 0, safeR = 0) {
    const m = def(index), flip = mirrored(index), width = VW - safeL - safeR;
    const at = f => safeL + width * (flip ? 1 - f : f), k = Math.min(1, Math.max(0.65, width / 720));
    // Mêmes hauteurs que depuis la 3.0 : tout reste atteignable du sol avec un double saut (environ 260).
    const H = { lo: Math.min(118, GY * 0.38), hi: Math.min(228, GY * 0.68) };
    const platforms = m.plats.map(([f, w, h]) => ({ x: at(f), w: w * k, alt: H[h] }));
    const blocks = m.blocks.map(([f, w, h]) => ({ x: at(f), w: w * k, alt: Math.min(h, GY * 0.22) }));
    // Surfaces sur lesquelles on se pose ; le dessus d'un bloc dépasse de la demi-largeur du personnage.
    const surfaces = platforms.concat(blocks.map(b => ({ x: b.x, w: b.w + 26, alt: b.alt, solid: true })));
    return {
      index, name: m.name, sky: m.sky, amb: m.amb, pal: m.pal, start: at(m.start), platforms, blocks, surfaces,
      hazards: m.hazards.map(([kind, f, w, phase]) => ({ kind, x: at(f), w: w * k, phase: phase || 0 })),
      portals: m.portals.map(at), turrets: m.turrets.map(at),
    };
  }
  // Arc électrique : 2,2 s éteint, 0,8 s d'avertissement, 1 s actif.
  const arcState = (hz, t) => { const u = (t + hz.phase) % 4; return u < 2.2 ? 'off' : u < 3 ? 'warn' : 'on'; };

  const api = { MAPS, indexFor, def, mirrored, layout, arcState };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Maps = api;
})(typeof window !== 'undefined' ? window : globalThis);
