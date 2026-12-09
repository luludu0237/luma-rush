// Dessins des mondes 7 à 11 (4.9) : l'Enfer ardent, les Abysses, la Forêt maudite, les Cieux brisés, la Dimension oubliée.
// Pixel art écrit dans le code, même gabarit que les autres mondes (backdrop, front, platform, block, hazard, draw) ; un thème par monde.
// Aucun bras ajouté aux créatures humanoïdes (règle du jeu) : les créatures portent bouclier, ailes, nageoires ou racines.
(function (LR) {
  'use strict';
  const P = LR.Pixel, K = 3, S = 1.6, SPAN = 320;
  const RED = '#ff2e4c', WHITE = '#ffffff';
  const THEMES = {
    enfer: {
      ink: '#1a0500', sky: ['#120200', '#2a0600', '#4a0c02', '#6e1604', '#93260a', '#b8400e', '#d86014'], stars: ['#ffb13e', '#ff6a1f'],
      far: '#2a0804', farHi: '#ff6a1f', mid: '#3e0e06', midHi: '#ffb13e', soil: '#2a0a04', top: '#5a1a08', topHi: '#ff8a3e', speck: ['#3a1206', '#1a0602'],
      pool: '#7a1a02', poolHi: '#ffd34d', glow: ['#ff6a1f', '#ffb13e', '#ffd34d'], ledge: '#3a1408', ledgeTop: '#7a2a10', below: '#160400',
      front: ['rgba(255,177,62,0.85)', 'rgba(255,106,31,0.8)'], up: true,
    },
    abysses: {
      ink: '#020814', sky: ['#000a18', '#021226', '#041c36', '#062848', '#08365c', '#0a4470', '#0e5684'], stars: ['#7df9ff', '#4dffb8'],
      far: '#05203a', farHi: '#3ef2ff', mid: '#072a48', midHi: '#4dffb8', soil: '#0a1a2a', top: '#16405a', topHi: '#7df9ff', speck: ['#0e2a3e', '#05121e'],
      pool: '#04304a', poolHi: '#7df9ff', glow: ['#3ef2ff', '#4dffb8', '#b8f4ff'], ledge: '#123048', ledgeTop: '#2a6a80', below: '#010610',
      front: ['rgba(184,244,255,0.7)', 'rgba(125,249,255,0.55)'], up: true,
    },
    maudite: {
      ink: '#06100a', sky: ['#050a06', '#0a140c', '#101f12', '#162a18', '#1e3420', '#283e26', '#34482e'], stars: ['#c8ff6a', '#ff5df0'],
      far: '#0e1a10', farHi: '#8cd25a', mid: '#14241a', midHi: '#c8ff6a', soil: '#141c10', top: '#2a3a1e', topHi: '#8cd25a', speck: ['#1e2a16', '#0a1006'],
      pool: '#1a3a12', poolHi: '#6dff8a', glow: ['#6dff8a', '#c8ff6a', '#ff5df0'], ledge: '#2a2016', ledgeTop: '#4a3a22', below: '#040804',
      front: ['rgba(200,255,106,0.7)', 'rgba(255,93,240,0.55)'], up: false,
    },
    cieux: {
      ink: '#0a1020', sky: ['#3a6ab8', '#5a86cc', '#7aa2dc', '#9abce8', '#b8d2f0', '#d2e4f6', '#eaf2fc'], stars: ['#ffffff', '#ffd34d'],
      far: '#c8d8ee', farHi: '#ffffff', mid: '#8aa6cc', midHi: '#ffd34d', soil: '#6a7a96', top: '#a8b8d0', topHi: '#ffffff', speck: ['#7a8aa6', '#56647e'],
      pool: '#2a4a8a', poolHi: '#ffd34d', glow: ['#ffd34d', '#ffffff', '#7df9ff'], ledge: '#8a9ab6', ledgeTop: '#d8e4f4', below: '#4a5a76',
      front: ['rgba(255,255,255,0.85)', 'rgba(255,211,77,0.6)'], up: false,
    },
    oubliee: {
      ink: '#05000a', sky: ['#000000', '#05000c', '#0c0218', '#140426', '#1e0636', '#2a0848', '#380a5c'], stars: ['#ffffff', '#ff5df0'],
      far: '#12021e', farHi: '#ff5df0', mid: '#1a0430', midHi: '#7df9ff', soil: '#0c0214', top: '#2a0a46', topHi: '#ff5df0', speck: ['#1a0628', '#06000c'],
      pool: '#000000', poolHi: '#ff5df0', glow: ['#ff5df0', '#7df9ff', '#ffd34d'], ledge: '#1e0832', ledgeTop: '#4a1a72', below: '#020004',
      front: ['rgba(255,93,240,0.75)', 'rgba(125,249,255,0.6)'], up: true,
    },
  };
  const wrap = (g, x, draw) => { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); };
  const tile = (g, img, offset, y, viewW) => { const w = img.width * K; for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K); };

  // ───────────── Créatures (tournées vers la droite) ─────────────
  const C = {
    // Enfer
    imp: '#c8281e', impD: '#7a1410', horn: '#ffd9a0', ember: '#ffb13e', lava: '#ff6a1f', obs: '#2a1a22', obsL: '#4a3440', ash: '#5a4a48',
    // Abysses
    jelly: '#b86aff', jellyD: '#6a2aa8', fin: '#3a6a8a', finD: '#1e3a52', belly: '#b8d8e8', deep: '#0a2a3e', lure: '#ffe86a', teeth: '#f4f4f4',
    // Forêt maudite
    bark: '#4a3420', barkD: '#2a1c10', thorn: '#8a5a3a', moss: '#4a7a2a', mossL: '#8cd25a', sporeC: '#c88aff', sporeD: '#6a3a8a', sick: '#c8ff6a',
    // Cieux
    feather: '#f4f4ff', featherD: '#a8b8d8', gold: '#ffd34d', goldD: '#c89a1a', stone: '#c8ccd8', stoneD: '#7a8296', sky: '#7df9ff',
    // Dimension oubliée
    voidC: '#1a0430', voidL: '#4a1a72', mag: '#ff5df0', cyan: '#7df9ff', blk: '#05000a', star: '#ffffff',
  };
  const INK = { enfer: '#1a0500', abysses: '#020814', maudite: '#06100a', cieux: '#0a1020', oubliee: '#05000a' };
  const S_ = {};

  // ── Enfer ardent ──
  // Diablotin de braise : petit démon volant à ailes de chauve-souris. Poses : fly0, fly1, dive (il pique, ailes repliées).
  S_.diablotin = pose => {
    const g = P.make(34, 30, 2, 2), up = pose === 'fly1', dive = pose === 'dive';
    if (!dive) for (const d of [-1, 1]) g.poly([[15, 12], [15 + d * 14, up ? 2 : 8], [15 + d * 12, up ? 10 : 16], [15 + d * 6, 15]], C.impD);
    g.ellipse(15, 15, 7, 8, C.imp).ellipse(15, 18, 4, 4, C.impD);
    g.poly([[10, 8], [8, 2], [12, 7]], C.horn).poly([[20, 8], [22, 2], [18, 7]], C.horn);
    g.rect(16, 12, 3, 2, dive ? WHITE : C.ember).rect(11, 12, 3, 2, dive ? WHITE : C.ember);
    g.line(15, 22, dive ? 13 : 19, 26, C.impD, 2, 1).set(dive ? 12 : 20, 26, C.lava);
    return g.outline(INK.enfer);
  };
  // Cracheur de magma : crapaud de lave, sa gorge s'illumine avant de cracher. Poses : walk0, walk1, spit.
  S_.cracheur = pose => {
    const g = P.make(46, 34, 2, 3), w = pose === 'walk1' ? 2 : 0, spit = pose === 'spit';
    g.ellipse(18, 18, 16, 10, C.obs).ellipse(18, 21, 13, 6, C.obsL);
    for (let i = 0; i < 5; i++) g.line(8 + i * 5, 12 + (i % 2) * 2, 10 + i * 5, 20, C.lava);
    g.ellipse(33, spit ? 12 : 14, 8, 7, C.obs).ellipse(36, spit ? 16 : 17, 5, spit ? 4 : 2, spit ? C.ember : C.impD);
    g.rect(32, spit ? 8 : 10, 3, 2, C.ember);
    g.rect(6 - w, 26, 6, 3, C.obs).rect(26 + w, 26, 6, 3, C.obs);
    return g.outline(INK.enfer);
  };
  // Garde de la forteresse : chevalier d'obsidienne derrière un grand bouclier. Poses : walk0, walk1, bash (bouclier en avant).
  S_.garde = pose => {
    const g = P.make(40, 52, 2, 2), st = pose === 'walk1' ? 2 : 0, bash = pose === 'bash' ? 4 : 0;
    g.line(13, 34, 13 - st, 46, C.obs, 5, 5).line(21, 34, 21 + st, 46, C.obs, 5, 5);
    g.rect(8, 16, 18, 20, C.obs).rect(8, 16, 18, 3, C.obsL);
    g.ellipse(17, 10, 7, 7, C.obs).rect(13, 8, 9, 2, C.lava).poly([[11, 4], [13, 0], [15, 4]], C.ash);
    g.rect(24 + bash, 12, 8, 28, C.obsL).rect(25 + bash, 14, 6, 24, C.obs).rect(27 + bash, 20, 2, 10, C.lava);
    return g.outline(INK.enfer);
  };
  // Le Seigneur des cendres : démon cornu de lave et d'obsidienne, fissures plus vives à chaque phase. Poses : idle0, idle1, wind, strike.
  S_.seigneur = (pose, phase) => {
    const g = P.make(92, 104, 4, 4), b = pose === 'idle1' ? 2 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const crack = [C.lava, C.ember, '#fff0a0'][phase] || C.lava;
    g.line(30, 70, 26, 92, C.obs, 10, 10).line(54, 70, 58, 92, C.obs, 10, 10);
    g.ellipse(42, 54 + b, 26, 24, C.obs).ellipse(42, 60 + b, 18, 14, C.obsL);
    for (let i = 0; i < 6; i++) g.line(24 + i * 7, 40 + b + (i % 2) * 4, 28 + i * 6, 70 + b, crack);
    g.ellipse(42, 24 + b, 15, 14, C.obs);
    g.poly([[30, 16 + b], [16, 0 + b], [34, 12 + b]], C.horn).poly([[54, 16 + b], [68, 0 + b], [50, 12 + b]], C.horn);
    for (const d of [-1, 1]) g.rect(42 + d * 7 - 2, 22 + b, 5, wind ? 5 : 3, wind || hit ? WHITE : crack);
    g.rect(34, 32 + b, 16, hit ? 6 : 2, hit ? C.ember : C.impD);
    if (phase > 0) for (const x of [14, 70]) g.ellipse(x, 40 + b, 4, 6, crack);
    return g.outline(INK.enfer);
  };

  // ── Abysses ──
  // Méduse abyssale : cloche translucide, ses filaments s'illuminent avant l'onde. Poses : float0, float1, pulse.
  S_.meduse = pose => {
    const g = P.make(34, 44, 2, 2), k = pose === 'float1' ? 2 : 0, pulse = pose === 'pulse';
    g.ellipse(15, 12, 12, 10, C.jelly).paint(C.jelly, C.jellyD, (x, y) => y > 14).rect(3, 18, 25, 3, C.jellyD);
    g.ellipse(11, 9, 3, 2, pulse ? WHITE : '#e8c8ff');
    for (let i = 0; i < 5; i++) g.line(6 + i * 5, 20, 5 + i * 5 + (i % 2 ? k : -k), 36 + (i % 2) * 2, pulse ? C.cyan : C.jelly, 2, 1);
    return g.outline(INK.abysses);
  };
  // Requin des profondeurs : nage au ras du sol, ses yeux rougissent puis il charge. Poses : swim0, swim1, wind, dash.
  S_.requin = pose => {
    const g = P.make(62, 32, 2, 2), t = pose === 'swim1' ? 3 : 0, wind = pose === 'wind', dash = pose === 'dash';
    g.poly([[4, 8 + t], [14, 16], [4, 24 - t]], C.finD);
    g.ellipse(32, 16, 22, 9, C.fin).paint(C.fin, C.belly, (x, y) => y > 18);
    g.poly([[26, 8], [32, 0], [36, 8]], C.finD);
    g.rect(44, 12, 3, 3, wind || dash ? RED : C.deep);
    for (let i = 0; i < 4; i++) g.rect(46 + i * 2, 20, 1, 2, C.teeth);
    if (dash) for (let i = 0; i < 3; i++) g.rect(0, 10 + i * 6, 3, 1, C.belly);
    return g.outline(INK.abysses);
  };
  // Baudroie : son leurre s'allume, la ligne de visée se fige, puis elle crache un trait d'eau sombre. Poses : walk0, walk1, lure, shoot.
  S_.baudroie = pose => {
    const g = P.make(44, 40, 2, 3), w = pose === 'walk1' ? 2 : 0, lit = pose === 'lure' || pose === 'shoot';
    g.ellipse(18, 22, 15, 12, C.deep).ellipse(20, 26, 11, 6, C.finD);
    g.line(22, 12, 30, 2, C.fin, 2, 1).ellipse(32, 3, 3, 3, lit ? WHITE : C.lure);
    g.rect(26, 18, 3, 3, C.lure);
    for (let i = 0; i < 5; i++) g.poly([[22 + i * 3, 28], [23 + i * 3, 32], [24 + i * 3, 28]], C.teeth);
    g.rect(6 - w, 32, 6, 3, C.finD).rect(22 + w, 32, 6, 3, C.finD);
    if (pose === 'shoot') g.ellipse(36, 27, 3, 3, C.cyan);
    return g.outline(INK.abysses);
  };
  // Le Léviathan : serpent des abysses, anneaux et tête cornue ; ses branchies brillent plus fort à chaque phase.
  S_.leviathan = (pose, phase) => {
    const g = P.make(100, 96, 4, 4), b = pose === 'idle1' ? 2 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const gill = [C.cyan, '#4dffb8', WHITE][phase] || C.cyan;
    for (let i = 0; i < 4; i++) g.ellipse(14 + i * 14, 78 - (i % 2) * 6, 13, 10, i % 2 ? C.fin : C.finD);
    g.line(56, 70, 64, 30 + b, C.fin, 18, 14);
    g.ellipse(70, 24 + b, 20, 15, C.fin).paint(C.fin, C.belly, (x, y) => y > 30 + b);
    g.poly([[60, 12 + b], [52, 0 + b], [66, 10 + b]], C.finD).poly([[76, 10 + b], [84, 0 + b], [80, 14 + b]], C.finD);
    g.rect(74, 18 + b, 5, wind ? 5 : 3, wind || hit ? RED : gill);
    for (let i = 0; i < 6; i++) g.poly([[74 + i * 3, 34 + b], [75 + i * 3, hit ? 42 + b : 38 + b], [76 + i * 3, 34 + b]], C.teeth);
    for (let i = 0; i < 3; i++) g.rect(58, 22 + b + i * 4, 4, 2, gill);
    return g.outline(INK.abysses);
  };

  // ── Forêt maudite ──
  // Ronce vivante : buisson d'épines à un œil ; il s'enfonce avant de jaillir sous tes pieds. Poses : idle0, idle1, burrow.
  S_.ronce = pose => {
    const g = P.make(42, 40, 2, 2), k = pose === 'idle1' ? 1 : 0, down = pose === 'burrow';
    const top = down ? 18 : 6;
    g.ellipse(18, top + 12, 16, down ? 6 : 12, C.barkD).ellipse(18, top + 14, 12, down ? 4 : 8, C.moss);
    for (let i = 0; i < 7; i++) g.line(6 + i * 4, top + 10, 4 + i * 4 + (i % 2 ? 3 : -3) + k, top - 2 + (i % 3), C.thorn, 2, 1);
    if (!down) g.ellipse(20, top + 12, 4, 3, C.sick).rect(20, top + 11, 2, 2, C.barkD);
    return g.outline(INK.maudite);
  };
  // Sylvain maudit : souche sur pattes, sans bras, qui bondit. Poses : walk0, walk1, leap.
  S_.sylvain = pose => {
    const g = P.make(36, 50, 2, 2), st = pose === 'walk1' ? 2 : 0, leap = pose === 'leap';
    g.line(11, 32, 11 - st - (leap ? 3 : 0), leap ? 40 : 44, C.barkD, 4, 3).line(19, 32, 19 + st + (leap ? 3 : 0), leap ? 40 : 44, C.barkD, 4, 3);
    g.rect(6, 10, 18, 24, C.bark).rect(6, 10, 18, 3, C.moss);
    for (let i = 0; i < 3; i++) g.line(8 + i * 6, 14, 9 + i * 6, 32, C.barkD);
    g.rect(16, 16, 4, 3, C.sick).rect(10, 16, 3, 3, C.sick);
    g.line(8, 10, 4, 2, C.barkD, 2, 1).line(22, 10, 26, 3, C.barkD, 2, 1);
    return g.outline(INK.maudite);
  };
  // Spore errante : vesse-de-loup volante, elle relâche un nuage de poison. Poses : float0, float1, drop.
  S_.spore = pose => {
    const g = P.make(30, 30, 2, 2), k = pose === 'float1' ? 1 : 0, drop = pose === 'drop';
    g.ellipse(13, 12, 11, 10, C.sporeC).paint(C.sporeC, C.sporeD, (x, y) => y > 15);
    for (const [x, y] of [[6, 6], [18, 5], [12, 3], [20, 12], [5, 13]]) g.rect(x, y + k, 2, 2, C.sick);
    g.ellipse(14, 13, 3, 3, drop ? WHITE : C.sick).set(15, 13, C.barkD);
    if (drop) for (let i = 0; i < 4; i++) g.rect(6 + i * 5, 24, 2, 2, C.sick);
    return g.outline(INK.maudite);
  };
  // L'Arbre-mère corrompu : tronc tordu au visage creusé, racines au sol ; ses yeux virent du vert au rose avec les phases.
  S_.arbremere = (pose, phase) => {
    const g = P.make(100, 110, 4, 4), b = pose === 'idle1' ? 1 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const eye = [C.sick, '#6dff8a', '#ff5df0'][phase] || C.sick;
    for (let i = 0; i < 6; i++) g.line(44, 84, 6 + i * 15, 100, C.barkD, 6, 2);
    g.poly([[30, 90], [34, 40], [26, 24 + b], [44, 30], [62, 22 + b], [56, 42], [60, 90]], C.bark);
    for (let i = 0; i < 4; i++) g.line(36 + i * 6, 40, 38 + i * 5, 88, C.barkD);
    g.ellipse(46, 14 + b, 34, 14, C.moss).ellipse(30, 10 + b, 12, 8, C.mossL).ellipse(64, 12 + b, 10, 7, '#2a4a18');
    for (const x of [36, 54]) g.ellipse(x, 50, 4, wind ? 5 : 3, wind || hit ? WHITE : eye);
    g.ellipse(45, 66, 8, hit ? 7 : 3, C.barkD);
    if (phase > 0) for (let i = 0; i < 5; i++) g.rect(20 + i * 14, 30 + (i % 2) * 6, 3, 3, C.sporeC);
    return g.outline(INK.maudite);
  };

  // ── Cieux brisés ──
  // Harpie des vents : oiseau de tempête, elle pique sur toi. Poses : fly0, fly1, dive.
  S_.harpie = pose => {
    const g = P.make(40, 30, 2, 2), up = pose === 'fly1', dive = pose === 'dive';
    if (!dive) for (const d of [-1, 1]) g.poly([[18, 13], [18 + d * 16, up ? 2 : 10], [18 + d * 10, up ? 12 : 18]], C.featherD);
    g.ellipse(18, 15, 9, 6, C.feather).poly([[26, 13], [33, 15], [26, 17]], C.gold);
    g.rect(22, 12, 2, 2, dive ? RED : INK.cieux);
    g.poly([[9, 14], [2, 10], [3, 18]], C.featherD);
    if (dive) g.poly([[14, 9], [22, 4], [24, 10]], C.featherD);
    return g.outline(INK.cieux);
  };
  // Sentinelle céleste : totem de pierre flottant à œil runique ; il appelle la foudre sur toi. Poses : idle0, idle1, cast.
  S_.sentinelle = pose => {
    const g = P.make(32, 50, 2, 2), k = pose === 'idle1' ? 1 : 0, cast = pose === 'cast';
    g.rect(8, 36, 14, 6, C.stoneD).rect(6, 40, 18, 3, C.stoneD);
    g.rect(9, 6 - k, 12, 28, C.stone).rect(9, 6 - k, 12, 3, C.featherD).rect(9, 20 - k, 12, 2, C.stoneD);
    g.ellipse(15, 14 - k, 4, 4, cast ? WHITE : C.sky).set(15, 14 - k, INK.cieux);
    for (let i = 0; i < 3; i++) g.rect(11 + i * 3, 26 - k, 2, 4, C.gold);
    if (cast) g.line(15, 4, 15, 0, C.gold, 2, 1).rect(13, 1, 5, 1, WHITE);
    return g.outline(INK.cieux);
  };
  // Gardien ailé : griffon de pierre doré, il cabre puis fonce. Poses : walk0, walk1, wind, dash.
  S_.griffon = pose => {
    const g = P.make(62, 42, 2, 2), st = pose === 'walk1' ? 2 : 0, wind = pose === 'wind', dash = pose === 'dash';
    for (const x of [12, 20, 34, 42]) g.line(x, 26, x + (x % 2 ? st : -st), 36, C.stoneD, 4, 3);
    g.ellipse(27, 22, 18, 8, C.stone).paint(C.stone, C.featherD, (x, y) => y > 25);
    g.poly([[18, 16], [10, wind ? 0 : 4], [32, 14]], C.gold).poly([[20, 16], [14, wind ? 4 : 8], [30, 15]], C.goldD);
    g.ellipse(46, wind ? 10 : 14, 7, 6, C.stone).poly([[52, wind ? 10 : 14], [56, wind ? 13 : 17], [51, wind ? 15 : 19]], C.gold);
    g.rect(47, wind ? 8 : 12, 2, 2, wind || dash ? RED : INK.cieux);
    if (dash) for (let i = 0; i < 3; i++) g.rect(0, 16 + i * 6, 4, 1, C.feather);
    return g.outline(INK.cieux);
  };
  // L'Archonte des cieux : gardien ailé sans bras, auréole d'or ; ses ailes se fendent de lumière avec les phases.
  S_.archonte = (pose, phase) => {
    const g = P.make(100, 100, 4, 4), b = pose === 'idle1' ? 2 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const light = [C.gold, C.sky, WHITE][phase] || C.gold;
    for (const d of [-1, 1]) {
      g.poly([[46, 40 + b], [46 + d * 44, 8 + b], [46 + d * 40, 40 + b], [46 + d * 30, 58 + b]], C.feather);
      for (let i = 0; i < 3; i++) g.line(46 + d * (12 + i * 9), 40 + b, 46 + d * (28 + i * 5), 16 + b + i * 9, phase ? light : C.featherD);
    }
    g.poly([[36, 40 + b], [56, 40 + b], [60, 88], [32, 88]], C.stone).poly([[40, 44 + b], [52, 44 + b], [54, 84], [38, 84]], C.featherD);
    g.ellipse(46, 28 + b, 10, 11, C.stone);
    g.ellipse(46, 12 + b, 14, 4, light).ellipse(46, 12 + b, 10, 2, C.stone); // auréole
    g.rect(41, 26 + b, 10, wind ? 4 : 2, wind || hit ? WHITE : C.sky);
    if (hit) g.ellipse(46, 60, 5, 5, light);
    return g.outline(INK.cieux);
  };

  // ── Dimension oubliée ──
  // Fragment dimensionnel : éclat de cristal qui se découpe puis réapparaît. Poses : spin0, spin1, blink.
  S_.fragment = pose => {
    const g = P.make(30, 36, 2, 2), t = pose === 'spin1' ? 3 : 0, blink = pose === 'blink';
    g.poly([[13, 0], [23 - t, 15], [13, 31], [3 + t, 15]], C.voidL).poly([[13, 4], [19 - t, 15], [13, 27], [7 + t, 15]], C.mag);
    g.line(13, 2, 13, 29, C.cyan);
    if (blink) for (const y of [8, 15, 22]) g.rect(0, y, 26, 1, null).rect(1, y, 4, 1, C.cyan).rect(21, y + 1, 4, 1, C.mag);
    return g.outline(INK.oubliee);
  };
  // Rôdeur du néant : bête à la gueule-trou noir ; il ouvre un petit vortex qui t'attire. Poses : walk0, walk1, pull.
  S_.rodeur = pose => {
    const g = P.make(50, 40, 2, 3), w = pose === 'walk1' ? 2 : 0, pull = pose === 'pull';
    for (const x of [8, 16, 28, 36]) g.line(x, 24, x + (x % 16 ? w : -w), 32, C.voidC, 4, 3);
    g.ellipse(22, 18, 18, 9, C.voidC).paint(C.voidC, C.voidL, (x, y) => y < 13);
    g.ellipse(38, 16, 8, 8, C.voidC).ellipse(41, 17, pull ? 5 : 3, pull ? 5 : 3, C.blk).ellipse(41, 17, pull ? 2 : 1, pull ? 2 : 1, C.mag);
    for (let i = 0; i < 5; i++) g.set(8 + i * 6, 12 + (i % 2), C.cyan);
    g.rect(36, 10, 2, 2, C.mag);
    return g.outline(INK.oubliee);
  };
  // Prisme oublié : cube à un œil qui tourne ; il charge puis tire en éventail. Poses : float0, float1, charge.
  S_.prisme = pose => {
    const g = P.make(34, 34, 2, 2), k = pose === 'float1' ? 2 : 0, ch = pose === 'charge';
    g.poly([[15, 1 + k], [28, 14], [15, 27 - k], [2, 14]], C.voidL).poly([[15, 5 + k], [24, 14], [15, 23 - k], [6, 14]], C.voidC);
    g.ellipse(15, 14, 5, 5, ch ? RED : C.cyan).ellipse(15, 14, 2, 2, C.blk).set(14, 12, C.star);
    for (const [x, y] of [[1, 2], [27, 3], [2, 26], [27, 25]]) g.rect(x, y, 2, 2, k ? C.mag : C.cyan);
    return g.outline(INK.oubliee);
  };
  // L'Oublié : entité cosmique, anneau brisé autour d'un œil unique ; l'anneau se fragmente à chaque phase.
  S_.oublie = (pose, phase) => {
    const g = P.make(110, 110, 4, 4), b = pose === 'idle1' ? 2 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const core = [C.mag, C.cyan, '#ffd34d'][phase] || C.mag;
    for (let i = 0; i < 24; i++) {
      if (phase && i % (phase === 2 ? 3 : 5) === 0) continue; // l'anneau se brise
      const a = (i / 24) * Math.PI * 2, x = 51 + Math.cos(a) * 44, y = 51 + Math.sin(a) * 44 + b;
      g.rect(x - 3, y - 3, 6, 6, i % 2 ? C.voidL : C.voidC);
    }
    g.ellipse(51, 51 + b, 30, 30, C.voidC).ellipse(51, 51 + b, 24, 24, C.blk);
    g.ellipse(51, 51 + b, 14, wind ? 14 : 10, C.star).ellipse(51, 51 + b, 8, wind ? 9 : 7, wind || hit ? RED : core).ellipse(51, 51 + b, 3, 4, C.blk);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + (hit ? 0.3 : 0); g.line(51 + Math.cos(a) * 26, 51 + b + Math.sin(a) * 26, 51 + Math.cos(a) * 34, 51 + b + Math.sin(a) * 34, core); }
    return g.outline(INK.oubliee);
  };

  // ───────────── Décors ─────────────
  function make(id) {
    const T = THEMES[id], A = {};
    const layer = (k, build) => P.image('confins:' + id + ':' + k, build);
    const seed = { enfer: 61, abysses: 71, maudite: 81, cieux: 91, oubliee: 101 }[id];
    function sky(w, h) {
      const g = P.make(w, h), bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], n = T.sky.length - 1;
      for (let y = 0; y < h; y++) {
        const u = (y / h) * n, i = Math.floor(u), mix = Math.max(0, (u - i - 0.7) / 0.3);
        for (let x = 0; x < w; x++) g.set(x, y, T.sky[Math.min(n, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
      }
      const r = P.rng(seed);
      for (let i = 0; i < (w * h) / (id === 'cieux' ? 900 : 500); i++) g.set(r() * w, r() * h * 0.6, T.stars[i % 2]);
      if (id === 'abysses') for (let i = 0; i < 5; i++) { const x = r() * w; g.line(x, 0, x - 20, h * 0.7, 'rgba(125,249,255,0.12)', 6, 14); } // rayons de lumière
      return g;
    }
    // Silhouettes du fond, propres à chaque monde.
    function far(h) {
      const g = P.make(SPAN, h), r = P.rng(seed + 7);
      if (id === 'enfer') { // volcans qui rougeoient et tours de forteresse
        for (const [x, s] of [[60, 70], [210, 90]]) wrap(g, x, px => { g.poly([[px - s, h], [px - 10, h - s], [px + 10, h - s], [px + s, h]], T.far); g.rect(px - 9, h - s, 18, 3, T.farHi).line(px, h - s, px + 4, h - s + 30, T.farHi); });
        for (const x of [130, 290]) wrap(g, x, px => { g.rect(px - 7, h * 0.35, 14, h, T.far); for (let k = 0; k < 3; k++) g.rect(px - 7 + k * 5, h * 0.35 - 4, 3, 4, T.far); g.rect(px - 2, h * 0.45, 3, 4, T.farHi); });
        return g;
      }
      if (id === 'abysses') { // colonnes d'un royaume englouti
        for (let x = 20; x < SPAN; x += 70 + Math.floor(r() * 30)) wrap(g, x, px => { const tall = h * (0.4 + r() * 0.4); g.rect(px - 8, h - tall, 16, tall, T.far).rect(px - 11, h - tall, 22, 4, T.far); if (r() < 0.5) g.poly([[px + 8, h - tall + 4], [px + 20, h - tall + 20], [px + 8, h - tall + 30]], T.far); g.rect(px - 6, h - tall + 8, 2, tall - 10, T.farHi); });
        return g;
      }
      if (id === 'maudite') { // arbres tordus aux yeux qui luisent
        for (let x = 10; x < SPAN; x += 30 + Math.floor(r() * 26)) wrap(g, x, px => { const tall = h * (0.5 + r() * 0.45), lean = (r() - 0.5) * 20; g.line(px, h, px + lean, h - tall, T.far, 8, 3); g.line(px + lean, h - tall + 10, px + lean + 16, h - tall - 4, T.far, 3, 1).line(px + lean, h - tall + 16, px + lean - 14, h - tall + 4, T.far, 3, 1); if (r() < 0.4) g.rect(px + lean / 2 - 2, h - tall * 0.6, 2, 1, T.farHi).rect(px + lean / 2 + 2, h - tall * 0.6, 2, 1, T.farHi); });
        return g;
      }
      if (id === 'cieux') { // îles flottantes et ruines célestes
        for (const [x, y, s] of [[50, 0.4, 28], [170, 0.22, 36], [270, 0.5, 24]]) wrap(g, x, px => { const top = h * y; g.poly([[px - s, top], [px + s, top], [px + s * 0.3, top + s * 1.1], [px - s * 0.4, top + s * 0.8]], T.mid); g.rect(px - s, top - 2, s * 2, 3, T.farHi); g.rect(px - 4, top - 14, 3, 12, T.far).rect(px + 3, top - 10, 3, 8, T.far); });
        return g;
      }
      for (let i = 0; i < 6; i++) { const x = 20 + i * 52, y = h * (0.25 + (i % 3) * 0.15), s = 8 + (i % 3) * 5; wrap(g, x, px => { g.poly([[px, y - s], [px + s, y], [px, y + s], [px - s, y]], T.far); g.line(px, y - s, px, y + s, T.farHi); }); } // polyèdres qui flottent
      return g;
    }
    function mid(h) {
      const g = P.make(SPAN, h), r = P.rng(seed + 13);
      for (let x = 0; x < SPAN; x += 18 + Math.floor(r() * 26)) {
        const tall = 14 + r() * (h - 18), half = 3 + r() * 4;
        wrap(g, x, px => {
          if (id === 'abysses') { g.line(px, h, px + Math.sin(px) * 6, h - tall, T.mid, 3, 2); if (r() < 0.5) g.rect(px - 1, h - tall, 2, 2, T.midHi); return; } // algues
          if (id === 'cieux') { g.ellipse(px, h - tall * 0.3, half * 3, half, T.far); return; } // nuages bas
          g.poly([[px - half, h], [px - half * 0.3, h - tall], [px + half, h]], T.mid); if (r() < 0.6) g.rect(px - 1, h - tall * 0.7, 2, 2, T.midHi);
        });
      }
      return g;
    }
    function soil() {
      const w = 160, h = 90, g = P.make(w, h), r = P.rng(seed + 17);
      g.rect(0, 0, w, h, T.soil).rect(0, 0, w, 6, T.top).rect(0, 5, w, 1, T.speck[0]);
      for (let i = 0; i < 60; i++) g.rect(r() * w, 9 + r() * (h - 11), 1 + Math.floor(r() * 3), 1, T.speck[i % 2]);
      for (let x = 0; x < w; x++) if (r() < 0.08) g.set(x, 0, T.topHi);
      for (let i = 0; i < 4; i++) g.rect(r() * w, 12 + r() * (h - 20), 5, 1, T.glow[i % 3]);
      return g;
    }
    A.backdrop = function (g, cam, drift, clock, view) {
      const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
      g.imageSmoothingEnabled = false;
      g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
      const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
      place(layer(`loin:${h}`, () => far(Math.min(h, 140))), 0.12);
      place(layer(`pres:${h}`, () => mid(Math.min(h, 60))), 0.4);
      const ground = layer('sol', soil);
      tile(g, ground, cam, GY, VW);
      if (VH + 20 > GY + ground.height * K) { g.fillStyle = T.below; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    };
    // Devant le jeu : braises, bulles, spores, plumes ou éclats du vide. Rien en mode économie.
    A.front = function (g, cam, clock, view) {
      if (view.low) return;
      const { VW, GY } = view;
      for (let i = 0; i < 20; i++) {
        const u = (clock * (0.05 + (i % 4) * 0.015) + i * 0.173) % 1, x = (((i * 89 - cam * 0.6 + Math.sin(u * 6 + i) * 20) % (VW + 40)) + VW + 40) % (VW + 40) - 20;
        g.fillStyle = T.front[i % 2]; g.fillRect(Math.round(x), Math.round((T.up ? 1 - u : u) * GY), i % 3 ? 2 : 3, id === 'cieux' && i % 4 === 0 ? 5 : 2);
      }
    };
    function ledge(w) {
      const g = P.make(w + 8, 14), r = P.rng(w + seed);
      g.rect(4, 4, w, 6, T.ledge).rect(4, 3, w, 2, T.ledgeTop);
      for (let x = 6; x < w; x += 6 + Math.floor(r() * 8)) g.rect(x, 3, 2 + Math.floor(r() * 3), 1, T.glow[x % 3]);
      return g.outline(T.ink);
    }
    function block(w, h) {
      const g = P.make(w + 6, h + 4), r = P.rng(w + h * 7 + seed);
      g.rect(3, 3, w, h - 1, T.ledge).rect(3, 3, w, 2, T.ledgeTop);
      for (let k = 0; k < 3; k++) g.rect(5 + r() * (w - 10), 7 + r() * (h - 10), 4 + r() * 6, 1, T.glow[k]);
      return g.outline(T.ink);
    }
    const put = (g, img, x, y) => P.draw(g, img, x, y, K);
    A.platform = function (g, p, GY) {
      const w = Math.round(p.w / K), img = layer('corniche:' + w, () => ledge(w));
      g.imageSmoothingEnabled = false;
      g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
    };
    A.block = function (g, b, GY) { const w = Math.round(b.w / K), h = Math.round(b.alt / K); put(g, layer(`bloc:${w}x${h}`, () => block(w, h)), b.x, GY + K); };
    A.bounce = A.block;
    // Danger au sol : lave (brûle), courant froid (ralentit), marais (poison), faille du ciel (gel), fissure du vide (obscurité).
    function pool(w, k) {
      const g = P.make(w + 4, 8), r = P.rng(w + k + seed);
      g.rect(2, 2, w, 6, T.pool).rect(2, 2, w, 1, T.poolHi);
      for (let i = 0; i < w / 7; i++) g.rect(3 + r() * (w - 5), 3 + ((i + k) % 3), 2, 1, T.glow[(i + k) % 3]);
      return g;
    }
    A.hazard = function (g, hz, GY, clock) {
      g.imageSmoothingEnabled = false;
      const w = Math.round(hz.w / K), k = Math.floor(clock * 3) % 3;
      put(g, layer(`flaque:${w}:${k}`, () => pool(w, k)), hz.x, GY + 2 * K);
    };
    A.K = K; A.S = S; A.sprites = S_; A.theme = T; A.ink = INK[id];
    A.draw = (g, sid, pose, x, y, o = {}) => P.draw(g, P.image(`confins:${sid}:${pose}:${o.phase || 0}`, () => S_[sid](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
    return A;
  }
  LR.EnferArt = make('enfer'); LR.AbyssesArt = make('abysses'); LR.MauditeArt = make('maudite'); LR.CieuxArt = make('cieux'); LR.OublieeArt = make('oubliee');
  LR.ConfinsArt = { sprites: S_, INK };
})(window.LR = window.LR || {});
