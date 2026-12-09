// Monde 9 (vagues 81 à 90) : la Forêt maudite. Marais empoisonné, racines vivantes ; l'Arbre-mère corrompu règne sur la clairière.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.MauditeArt;

  // Trois zones : les Ronciers, le Marais, la Clairière noire (arène de l'Arbre-mère).
  const level = {
    name: 'FORÊT MAUDITE', width: 2400, start: 0.06, art: A,
    pal: ['Maudite', '#050a06', '#162a18', '#34482e', '#141c10', '#8cd25a'],
    plats: [
      [0.12, 130, 'lo'], [0.22, 120, 'hi'], [0.33, 130, 'lo'],
      [0.45, 140, 'hi'], [0.56, 120, 'lo'], [0.67, 140, 'lo'], [0.78, 120, 'hi'],
      [0.89, 130, 'lo'], [0.97, 110, 'hi'],
    ],
    blocks: [[0.17, 46, 56], [0.62, 58, 62], [0.84, 50, 66]],
    hazards: [['lava', 0.39, 80, 0, 'poison'], ['lava', 0.505, 70, 0, 'poison'], ['lava', 0.73, 80, 0, 'poison'], ['lava', 0.93, 70, 0, 'poison']],
    portals: [0.24, 0.51, 0.8],
  };
  const bossLevel = { name: 'LA CLAIRIÈRE NOIRE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 135, 'hi']] };

  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Ronce vivante : rampe lentement ; elle s'enfonce, sa sortie est marquée sous tes pieds (0,8 s), puis des épines jaillissent (enraciné).
  W.enemy('ronce', {
    def: { name: 'Ronce vivante', hp: 150, speed: 50, dmg: 1, cost: 3, from: 81, w: 38, h: 30, heavy: true, coins: 6, score: 400, desc: 'Des épines jaillissent sous tes pieds : la zone est marquée avant' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'burrow') {
        if (e.stT > 0.3 && !e.cast) { e.cast = true; B.strike(api.inArena(api.player.x, 30), 50, 0.8, 0.4, '#8cd25a', 90); const h = B.hz[B.hz.length - 1]; if (h) h.fx = 'root'; E.sfx('windup'); }
        if (e.stT > 1.4) { e.state = 'move'; e.rootT = 4.2; e.cast = false; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 420 && api.player.onGround && cool(e, 'rootT', dt, 1.6)) { e.state = 'burrow'; e.stT = 0; E.sfx('growl'); return; }
      api.walk(e, dt, 120);
    },
    draw(g, e, clock) { art(e, 'ronce', e.state === 'burrow' ? 'burrow' : 'idle' + (Math.floor(e.t * 2) % 2))(g, clock); },
  });

  // Sylvain maudit : souche sur pattes ; il s'accroupit (0,5 s) puis bondit là où tu te tiens.
  W.enemy('sylvain', {
    def: { name: 'Sylvain maudit', hp: 110, speed: 90, dmg: 1, cost: 2, from: 82, w: 32, h: 44, coins: 5, score: 360, desc: 'S’accroupit puis bondit sur toi : esquive au dernier moment' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player;
      // « squat » et non « crouch » : « crouch » appartient au saut vers une plateforme du moteur (perch), sans cible propre.
      if (e.state === 'squat') { if (e.stT > 0.5) { e.state = 'move'; e.pounceT = 2.6; api.leap(e, e.aimX, e.aimAlt, Math.max(e.alt, e.aimAlt) + 80); E.sfx('jump'); } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      const ready = cool(e, 'pounceT', dt, 1.2); // le délai décompte toujours, même collé au joueur
      if (ready && e.inside && api.onScreen(e.x) && Math.abs(dx) < 300) { e.state = 'squat'; e.stT = 0; e.aimX = api.inArena(P.x, e.w); e.aimAlt = P.alt; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return; }
      api.walk(e, dt, 110);
    },
    draw(g, e, clock) { art(e, 'sylvain', e.leap || e.state === 'squat' ? 'leap' : walking(e) ? 'walk' + (Math.floor(e.t * 4) % 2) : 'walk0')(g, clock); },
  });

  // Spore errante : flotte au-dessus de toi et relâche un nuage de poison au sol (annoncé 0,7 s).
  W.enemy('spore', {
    def: { name: 'Spore errante', hp: 70, speed: 120, dmg: 1, cost: 2, from: 81, w: 28, h: 28, fly: true, coins: 4, score: 300, desc: 'Relâche un nuage de poison au sol : ne reste pas dessous' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'drop') { if (e.stT > 1) { e.state = 'move'; e.dropT = 3.8; } return; }
      api.fly(e, dt, api.inArena(P.x + Math.cos(e.t * 0.7) * 140, e.w), P.alt + 140 + Math.sin(e.t * 1.2) * 25, e.speed);
      if (e.inside && api.onScreen(e.x) && Math.abs(gap(api, e)) < 110 && cool(e, 'dropT', dt, 1.4)) { e.state = 'drop'; e.stT = 0; B.zone(api.inArena(e.x, 40), 100, 0.7, 2.2, '#6dff8a', 'poison'); E.sfx('dart'); }
    },
    draw(g, e, clock) { art(e, 'spore', e.state === 'drop' ? 'drop' : 'float' + (Math.floor(e.t * 3) % 2))(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    grandronce: { name: 'Roncier ancestral', base: 'ronce', hp: 2600, scale: 1.6, speed: 50, dmg: 2, coins: 290, score: 14500 },
    grandsylvain: { name: 'Sylvain hurleur', base: 'sylvain', hp: 2400, scale: 1.6, speed: 100, dmg: 2, coins: 300, score: 15000 },
  });

  // ───────────── L'Arbre-mère corrompu ─────────────
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const root = (x, tele) => { B.strike(clampX(x), 48, tele, 0.4, '#8cd25a', 110); const h = B.hz[B.hz.length - 1]; if (h) h.fx = 'root'; };
  const attacks = [
    // 1. Ligne de racines : du tronc vers le joueur, une racine après l'autre (cours en sens inverse ou saute entre deux).
    (b, c) => { const dir = Math.sign(c.px - b.x) || 1; for (let i = 1; i <= 5 + b.phase; i++) B.later(b, i * 0.18, () => root(b.x + dir * i * 90, 0.6)); E.sfx('windup'); },
    // 2. Spores empoisonnées en pluie, larges et lentes.
    (b, c) => { for (let i = 0; i < 4 + b.phase * 2; i++) B.orb(clampX(c.px + (i - 2) * 110 + (Math.random() - 0.5) * 40), 360, 0, -150, { r: 11, life: 4, fx: 'poison', col: '#6dff8a' }); E.sfx('dart'); },
    // 3. (phase 2) Mur d'épines : rayon à mi-hauteur (reste au sol) puis deux ronces en renfort.
    (b, c) => { B.beam(70, 130, 1, 0.4, '#8cd25a'); c.summon('ronce', b.x - 100); c.summon('ronce', b.x + 100); LR.UI.banner('MUR D’ÉPINES', 'Reste au sol', '#8cd25a'); E.sfx('alarm'); },
    // 4. (phase 3) Malédiction de la forêt : zones de poison sur la moitié de l'arène, un côté puis l'autre.
    (b, c) => { const half = width() / 2, left = c.px < half; B.zone(left ? half / 2 : half * 1.5, half, 1, 1.4, '#ff5df0', 'poison'); B.later(b, 2, () => B.zone(left ? half * 1.5 : half / 2, half, 1, 1.4, '#ff5df0', 'poison')); LR.UI.banner('LA FORÊT SE VENGE', 'Change de côté', '#ff5df0'); E.sfx('alarm'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('arbremere', {
    size: [130, 170], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'arbremere', poseOf(b, clock), x, E.GY - b.alt + fade * 30, { phase: b.phase, scale: 1.6, flip: b.facing < 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - fade * 0.6 });
    },
  });

  W.add({
    id: 'maudite', name: 'Forêt maudite', from: 81, to: 90, level, bossLevel, boss: 'arbremere',
    enemies: ['ronce', 'sylvain', 'spore'], minis: { 83: 'grandronce', 88: 'grandsylvain' },
    // « Sève noire » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 92, bass: [38, 41, 36, 40], ch: [[62, 65, 69], [65, 68, 72], [60, 63, 67], [64, 67, 70]], lead: 'triangle',
      tune: [74, 0, 73, 0, 74, 0, 77, 0, 0, 0, 74, 0, 70, 0, 0, 0, 72, 0, 70, 0, 69, 0, 65, 0, 0, 0, 0, 0, 69, 0, 0, 0,
        74, 0, 77, 0, 81, 0, 80, 0, 77, 0, 74, 0, 73, 0, 0, 0, 74, 0, 70, 0, 69, 0, 65, 0, 62, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
