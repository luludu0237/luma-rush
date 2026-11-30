// Maps du BATTLE : une nouvelle disposition toutes les 10 vagues (10, 20, 30, 40, puis le cycle repart en miroir).
// Module pur : aucune dépendance au navigateur, la géométrie de chaque map se vérifie sur toutes les tailles d'écran.
//
// FORMAT DE NIVEAU (commun au BATTLE et à l'AVENTURE)
//   width     largeur en unités ; 0 ou absente : un seul écran. Plus large : la caméra suit le joueur.
//   x         toujours une fraction de la largeur du niveau (0 à 1).
//   plats     [x, largeur, hauteur] : traversables par-dessous ; hauteur 'lo', 'hi' ou nombre.
//   blocks    [x, largeur, hauteur ≤ 80] : solides.
//   hazards   ['lava', x, largeur, 0, effet?] ou ['arc', x, largeur, phase, effet?] ; effet : voir js/status.js.
//   slick     [x, largeur] : sol glissant.
//   bounce    [x, largeur, hauteur] : champignons (ou ressorts) qui font rebondir le joueur.
//   art       dessins propres au monde ; sans eux, le décor néon d'origine.
//   triggers  [id, x, largeur] : zones signalées une seule fois (dialogue, point de contrôle, sortie).
//   portals, turrets  [x] ; start x ; sky, amb, pal : décor.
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

  // source : numéro d'une arène d'origine, ou un niveau au format ci-dessus.
  function layout(source, VW, GY, safeL = 0, safeR = 0) {
    const numbered = typeof source === 'number', m = numbered ? def(source) : source, flip = numbered && mirrored(source);
    const total = Math.max(VW, m.width || 0), width = total - safeL - safeR;
    const at = f => safeL + width * (flip ? 1 - f : f), k = Math.min(1, Math.max(0.65, width / 720));
    // Mêmes hauteurs que depuis la 3.0 : tout reste atteignable du sol avec un double saut (environ 260).
    const H = { lo: Math.min(118, GY * 0.38), hi: Math.min(228, GY * 0.68) };
    const up = h => (typeof h === 'number' ? Math.min(h, H.hi) : H[h]);
    const platforms = (m.plats || []).map(([f, w, h]) => ({ x: at(f), w: w * k, alt: up(h) }));
    const blocks = (m.blocks || []).map(([f, w, h]) => ({ x: at(f), w: w * k, alt: Math.min(h, GY * 0.22) }));
    // Surfaces sur lesquelles on se pose ; le dessus d'un bloc dépasse de la demi-largeur du personnage.
    const bounce = (m.bounce || []).map(([f, w, h]) => ({ x: at(f), w: w * k, alt: Math.min(h, GY * 0.18) }));
    const surfaces = platforms.concat(blocks.map(b => ({ x: b.x, w: b.w + 26, alt: b.alt, solid: true })), bounce.map((b, i) => ({ x: b.x, w: b.w, alt: b.alt, bounce: true, i })));
    return {
      index: numbered ? source : -1, name: m.name, sky: m.sky || null, amb: m.amb || null, pal: m.pal || null,
      width: total, start: at(m.start == null ? 0.5 : m.start), platforms, blocks, bounce, surfaces, art: m.art || null, music: m.music || null,
      hazards: (m.hazards || []).map(([kind, f, w, phase, fx]) => ({ kind, x: at(f), w: w * k, phase: phase || 0, fx: fx || null })),
      slick: (m.slick || []).map(([f, w]) => ({ x: at(f), w: w * k })),
      triggers: (m.triggers || []).map(([id, f, w]) => ({ id, x: at(f), w })),
      portals: (m.portals || []).map(at), turrets: (m.turrets || []).map(at),
    };
  }
  // Règles de jouabilité d'un niveau sur un écran donné. Renvoie la liste des problèmes (vide : jouable).
  function validate(m, VW, GY) {
    const out = [], bad = text => out.push(text), r = Math.round;
    for (const p of m.platforms) {
      if (p.x - p.w / 2 < -1 || p.x + p.w / 2 > m.width + 1) bad('plateforme hors du niveau à ' + r(p.x));
      if (!(p.alt <= 230)) bad('plateforme inaccessible à ' + r(p.x));
      for (const b of m.blocks) if (Math.abs(p.x - b.x) < (p.w + b.w) / 2 && p.alt - b.alt < 45) bad('pas de place entre bloc et plateforme à ' + r(p.x));
      for (const q of m.platforms) if (q !== p && q.alt === p.alt && Math.abs(p.x - q.x) < (p.w + q.w) / 2) bad('plateformes superposées à ' + r(p.x));
    }
    for (const b of m.blocks) {
      if (b.alt > 80 || b.x - b.w / 2 <= 20 || b.x + b.w / 2 >= m.width - 20) bad('bloc infranchissable ou collé au bord à ' + r(b.x));
      for (const o of m.blocks) if (o !== b && Math.abs(b.x - o.x) <= (b.w + o.w) / 2 + 30) bad('blocs trop serrés à ' + r(b.x));
    }
    for (const hz of m.hazards) {
      if (hz.w > 106) bad('danger trop large pour être sauté à ' + r(hz.x));
      for (const b of m.blocks) if (Math.abs(hz.x - b.x) <= (hz.w + b.w) / 2) bad('danger dans un bloc à ' + r(hz.x));
      if (hz.kind === 'arc' || hz.kind === 'spore' || hz.kind === 'geyser') for (const p of m.platforms) if (p.alt < 125 && Math.abs(hz.x - p.x) <= (hz.w + p.w) / 2) bad('arc sur une plateforme basse à ' + r(hz.x));
    }
    for (const s of m.bounce) {
      if (s.x - s.w / 2 < 0 || s.x + s.w / 2 > m.width) bad('rebond hors du niveau à ' + r(s.x));
      for (const b of m.blocks) if (Math.abs(s.x - b.x) <= (s.w + b.w) / 2 + 20) bad('rebond contre un bloc à ' + r(s.x));
      for (const hz of m.hazards) if (Math.abs(s.x - hz.x) <= (s.w + hz.w) / 2) bad('rebond sur un danger à ' + r(s.x));
      for (const p of m.platforms) if (Math.abs(p.x - s.x) < (p.w + s.w) / 2 && p.alt - s.alt < 45) bad('rebond sans place sous une plateforme à ' + r(s.x));
    }
    for (const x of [m.start, ...m.portals, ...m.turrets]) {
      if (x < 0 || x > m.width) bad('point hors du niveau à ' + r(x));
      for (const b of m.blocks) if (Math.abs(x - b.x) <= b.w / 2 + 13) bad('point dans un bloc à ' + r(x));
    }
    for (const hz of m.hazards) for (const x of [m.start, ...m.turrets]) if (Math.abs(x - hz.x) <= hz.w / 2 + 10) bad('départ ou pylône dans un danger à ' + r(x));
    return out;
  }
  // Arc électrique : 2,2 s éteint, 0,8 s d'avertissement, 1 s actif.
  const arcState = (hz, t) => { const u = (t + hz.phase) % 4; return u < 2.2 ? 'off' : u < 3 ? 'warn' : 'on'; };

  const api = { MAPS, indexFor, def, mirrored, layout, validate, arcState };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Maps = api;
})(typeof window !== 'undefined' ? window : globalThis);
