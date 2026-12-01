// Boss exclusifs de l'Aventure, chapitres 2 à 4 : l'Élagueuse (Forêt), le Compilateur (Volcan), le Fork (final).
// Jamais tirés au sort en BATTLE (poids 0 dans D.BOSSES). Mêmes outils que le Mac possédé : B.orb, B.strike, B.wave, B.beam.
(function (LR) {
  'use strict';
  const P = LR.Pixel, E = LR.E, B = LR.B, D = LR.D;
  const INK = '#07080c', RED = '#ff2e4c';
  // Ennemi du monde s'il est chargé, sinon un ennemi d'origine : le boss reste jouable partout.
  const foe = (type, fallback) => (D.ENEMIES[type] ? type : fallback);
  const aimAt = (b, c, from, n, spread, speed, o) => {
    for (let i = 0; i < n; i++) { const a = Math.atan2(c.pa - from, c.px - b.x) + (i - (n - 1) / 2) * spread; B.orb(b.x, from, Math.cos(a) * speed, Math.sin(a) * speed, Object.assign({ r: 10, life: 4 }, o)); }
  };
  const width = () => Math.max(E.VW, B.span);
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));

  // ───────────── L'Élagueuse : machine forestière sur chenilles, bras-scie ─────────────
  const EL = { body: '#e0a23a', bodyD: '#9a6a1f', bodyL: '#ffd27a', tread: '#2a2a30', treadL: '#4a4a55', saw: '#c7ccd4', sawD: '#7d838c', eye: '#8cc653', leaf: '#4f8f3a' };
  function elagueuse(pose, phase) {
    const g = P.make(120, 92, 8, 4), lift = pose === 'wind' ? -3 : 0, eye = phase === 2 ? RED : EL.eye, saw = phase >= 1 ? '#ffb1bd' : EL.saw;
    g.rect(4, 70, 84, 16, EL.tread).rect(6, 72, 80, 3, EL.treadL); // chenilles
    for (let x = 12; x < 86; x += 14) g.ellipse(x, 80, 5, 5, EL.treadL).ellipse(x, 80, 2, 2, EL.tread);
    g.rect(10, 34 + lift, 70, 38, EL.body).rect(10, 34 + lift, 70, 5, EL.bodyL).rect(10, 64 + lift, 70, 8, EL.bodyD); // châssis
    for (let x = 14; x < 76; x += 12) g.poly([[x, 64 + lift], [x + 6, 64 + lift], [x + 2, 72 + lift]], INK); // rayures de chantier
    g.rect(18, 10 + lift, 40, 28, EL.bodyD).rect(22, 14 + lift, 32, 18, '#14202a'); // cabine
    for (const x of [27, 41]) g.rect(x, 20 + lift, 8, pose === 'idle1' ? 2 : 5, eye);
    g.rect(62, 18 + lift, 6, 16, EL.saw).ellipse(65, 14 + lift, 5, 3, '#555b64'); // cheminée
    // Bras et scie circulaire (avance quand elle frappe)
    const reach = pose === 'strike' ? 10 : pose === 'wind' ? -4 : 0;
    g.line(70, 46 + lift, 92 + reach, 40, EL.bodyD, 5);
    g.ellipse(98 + reach, 40, 14, 14, saw).ellipse(98 + reach, 40, 5, 5, EL.sawD);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + (pose === 'idle1' ? 0.3 : 0); g.rect(98 + reach + Math.cos(a) * 15, 40 + Math.sin(a) * 15, 2, 2, EL.sawD); }
    g.rect(0, 30 + lift, 8, 3, EL.leaf).rect(74, 30 + lift, 6, 3, EL.leaf); // feuilles coincées
    return g.outline(INK);
  }
  B.register('elagueuse', {
    size: [150, 120], pref: ['any', 'any', 'far', 'any'], minPhase: [0, 0, 1, 2],
    attacks: [
      // 1. Onde de scie au sol vers le joueur : à sauter.
      (b, c) => { const dir = c.px < b.x ? -1 : 1; B.wave(b.x + dir * 60, dir, 330, 34, '#ffd27a'); E.sfx('smash'); },
      // 2. Bourrasque de feuilles en éventail.
      (b, c) => { aimAt(b, c, 90, 3 + b.phase, 0.22, 240, { skin: 'leaf' }); E.sfx('laser'); },
      // 3. (phase 2) Charge sur ses chenilles d'un bout à l'autre de l'arène.
      (b, c) => { b.charge = { t: 0, dir: c.px < b.x ? -1 : 1 }; LR.UI.banner('L’ÉLAGUEUSE CHARGE', 'Saute par-dessus', '#e0a23a'); E.sfx('windup'); },
      // 4. (phase 3) Branches qui tombent en colonnes et ronces appelées en renfort.
      (b, c) => { const w = width(), shift = Math.random() * 160; for (let x = shift + 40; x < w - 20; x += 160) B.strike(x, 46, 1, 0.3, B.DANGER, 160, false); c.summon(foe('ronceux', 'scarab'), b.x); E.sfx('alarm'); },
    ],
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      P.draw(g, P.image(`elag:${poseOf(b, clock)}:${b.phase}`, () => elagueuse(poseOf(b, clock), b.phase), b.hurt > 0 ? '#ffffff' : null), x, E.GY - b.alt + 6 + sink * 40, 1.35, { sy: 1 - sink * 0.6, flip: b.facing < 0 });
    },
  });

  // ───────────── Le Compilateur : fournaise à grille, cheminées, bras-pinces ─────────────
  const CO = { iron: '#3a2a2e', ironL: '#5a4448', ironD: '#22171a', hot: '#ff8a3e', core: '#ffd27a', brass: '#b8863a' };
  function compilateur(pose, phase) {
    const g = P.make(110, 110, 6, 6), lift = pose === 'wind' ? -3 : 0, hot = phase === 2 ? RED : CO.hot, open = pose === 'strike' ? 6 : 0;
    g.rect(8, 92, 84, 8, CO.ironD); // socle
    g.rect(14, 30 + lift, 72, 64, CO.iron).rect(14, 30 + lift, 72, 4, CO.ironL).rect(14, 88 + lift, 72, 6, CO.ironD);
    for (const x of [22, 70]) g.rect(x, 2 + lift, 10, 30, CO.ironL).rect(x - 2, 0 + lift, 14, 4, CO.brass); // cheminées
    // Grille : la bouche s'ouvre quand il frappe
    g.rect(28, 58 + lift - open / 2, 44, 22 + open, CO.ironD);
    for (let x = 30; x < 72; x += 6) g.rect(x, 60 + lift - open / 2, 3, 18 + open, hot);
    g.rect(30, 66 + lift, 40, 4, CO.core);
    // Yeux : deux jauges de pression
    for (const x of [34, 62]) { g.ellipse(x, 44 + lift, 7, 7, CO.brass).ellipse(x, 44 + lift, 5, 5, '#1a1214'); g.line(x, 44 + lift, x + (pose === 'idle1' ? 3 : -3), 40 + lift, hot, 2); }
    // Bras-pinces
    for (const [sx, dx] of [[14, -12], [86, 12]]) { g.line(sx, 54 + lift, sx + dx, 74, CO.ironL, 4); g.rect(sx + dx - 5, 74, 10, 4, CO.brass).rect(sx + dx - 5, 78, 3, 6, CO.brass).rect(sx + dx + 2, 78, 3, 6, CO.brass); }
    if (phase >= 1) g.line(20, 36 + lift, 40, 56 + lift, CO.hot, 1).line(80, 34 + lift, 66, 52 + lift, CO.hot, 1); // fissures
    return g.outline(INK);
  }
  B.register('compilateur', {
    size: [140, 150], pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    attacks: [
      // 1. Pluie de braises : elles tombent du ciel et laissent une flamme au sol.
      (b, c) => { for (let i = 0; i < 4 + b.phase; i++) B.orb(c.px + (i - (3 + b.phase) / 2) * 70, 330 + i * 30, 0, -200, { r: 10, life: 4, skin: 'ember', fire: 1 }); E.sfx('boom'); },
      // 2. Jet de vapeur : une bande haute ou basse, l'autre reste libre.
      (b, c) => { if (Math.random() < 0.5) B.beam(0, 44, 1, 0.5, '#ff8a3e'); else B.beam(70, 150, 1, 0.5, '#ff8a3e'); E.sfx('windup'); },
      // 3. (phase 2) Erreurs de compilation : fenêtres qui foncent vers le joueur.
      (b, c) => { aimAt(b, c, 110, 2 + b.phase, 0.28, 230, { r: 12, skin: 'popup' }); LR.UI.banner('ERREUR DE COMPILATION', 'Esquive les fenêtres', '#ff8a3e'); E.sfx('nope'); },
      // 4. (phase 3) Coulées de chaque côté et renforts de braise.
      (b, c) => { B.wave(b.x - 60, -1, 300, 40, '#ff8a3e'); B.wave(b.x + 60, 1, 300, 40, '#ff8a3e'); c.summon(foe('braisard', 'scarab'), b.x); E.sfx('alarm'); },
    ],
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      P.draw(g, P.image(`comp:${poseOf(b, clock)}:${b.phase}`, () => compilateur(poseOf(b, clock), b.phase), b.hurt > 0 ? '#ffffff' : null), x, E.GY - b.alt + 6 + sink * 40, 1.35, { sy: 1 - sink * 0.6 });
    },
  });

  // ───────────── Le Fork : silhouette encapuchonnée qui flotte, visière rouge, deux branches de code ─────────────
  const FK = { cloak: '#1a1424', cloakL: '#2b2140', code: '#ff2e4c', visor: '#ff5d7a', trim: '#4dffb8' };
  function fork(pose, phase) {
    const g = P.make(100, 110, 10, 4), lift = pose === 'wind' ? -4 : 0, spread = pose === 'strike' ? 10 : pose === 'wind' ? -4 : 0;
    g.poly([[40, 14 + lift], [60, 14 + lift], [74, 40], [82, 96], [18, 96], [26, 40]], FK.cloak); // cape
    g.poly([[30, 44], [70, 44], [76, 92], [24, 92]], FK.cloakL);
    for (let y = 50; y < 90; y += 7) g.rect(32 + ((y * 5) % 18), y, 8 + ((y * 3) % 12), 1, phase === 2 ? FK.code : '#5a2140'); // lignes de code
    g.ellipse(50, 22 + lift, 15, 15, FK.cloak).ellipse(50, 26 + lift, 10, 9, '#08050c'); // capuche
    g.rect(41, 24 + lift, 18, pose === 'idle1' ? 2 : 4, FK.visor); // visière
    // Deux bras qui se séparent comme une branche Git
    g.line(30, 50, 14 - spread, 62, FK.cloakL, 4).line(70, 50, 86 + spread, 62, FK.cloakL, 4);
    g.ellipse(14 - spread, 63, 4, 4, FK.code).ellipse(86 + spread, 63, 4, 4, FK.code);
    g.line(50, 96, 50, 104, FK.trim, 2).line(50, 104, 42, 108, FK.trim, 2).line(50, 102, 58, 108, FK.trim, 2); // symbole de fork
    if (phase >= 1) g.line(36, 12 + lift, 44, 30 + lift, FK.code, 1);
    return g.outline(INK);
  }
  B.register('fork', {
    fly: true, size: [110, 130], pref: ['any', 'any', 'far', 'any'], minPhase: [0, 0, 1, 2],
    attacks: [
      // 1. Dards en éventail, visés sur le joueur.
      (b, c) => { aimAt(b, c, b.alt, 3 + b.phase, 0.2, 260, { r: 8, skin: 'dart' }); E.sfx('laser'); },
      // 2. Deux balayages décalés : d'abord au sol (sauter), puis en hauteur (rester au sol).
      (b, c) => { B.beam(0, 36, 1, 0.4, RED); B.beam(80, 220, 1.9, 0.4, RED); E.sfx('windup'); },
      // 3. (phase 2) Plongée sur le joueur.
      (b, c) => { b.swoop = { t: 0, from: b.x, fa: b.alt, tx: c.px, ta: Math.max(40, c.pa) }; LR.UI.banner('LE FORK PLONGE', 'Écarte-toi', RED); E.sfx('windup'); },
      // 4. (phase 3) Fusion forcée : colonnes de code et serviteurs du Manoir.
      (b, c) => { const w = width(), shift = Math.random() * 140; for (let x = shift + 30; x < w - 20; x += 140) B.strike(x, 44, 1, 0.3, B.DANGER, 2000, true); c.summon(foe('valet', 'skel'), b.x - 80); c.summon(foe('valet', 'skel'), b.x + 80); LR.UI.banner('MERGE FORCÉ', 'Des copies sortent du Fork', RED); E.sfx('alarm'); },
    ],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.max(0, 1 - b.deathT / 1.6) : 1;
      g.save(); g.globalAlpha *= fade;
      E.glowAt(g, RED, x, E.GY - b.alt, 90, 0.55); // halo : la cape sombre reste lisible sur le Manoir
      P.draw(g, P.image(`fork:${poseOf(b, clock)}:${b.phase}`, () => fork(poseOf(b, clock), b.phase), b.hurt > 0 ? '#ffffff' : null), x, E.GY - b.alt + Math.sin(clock * 2) * 4, 1.3, { mid: true, flip: b.facing < 0 });
      g.restore();
    },
  });
  LR.AventureBossArt = { elagueuse, compilateur, fork };
})(window.LR = window.LR || {});
