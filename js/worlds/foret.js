// Monde 1 (vagues 1 à 10) : la Forêt des Murmures. Carte, ennemis, mini-boss et Gardien des Racines.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.ForetArt;

  // Trois zones d'ouest en est : la Clairière, le Pont des Branches, le Vieux Chêne.
  const level = {
    name: 'FORÊT DES MURMURES', width: 2300, start: 0.06, art: A,
    pal: ['Forêt', '#06101c', '#0b2630', '#235a44', '#142015', '#8cc653'],
    plats: [
      [0.10, 130, 'lo'], [0.215, 120, 'lo'], [0.295, 120, 'hi'],
      [0.435, 150, 'hi'], [0.525, 120, 'lo'], [0.665, 150, 'lo'], [0.735, 120, 'hi'],
      [0.895, 130, 'lo'], [0.955, 110, 'hi'],
    ],
    blocks: [[0.165, 46, 46], [0.575, 66, 62], [0.835, 54, 72]],
    bounce: [[0.37, 56, 34], [0.795, 50, 30]],
    hazards: [['bramble', 0.255, 80, 0, 'slow'], ['spore', 0.475, 78, 0, 'poison'], ['bramble', 0.625, 88, 0, 'slow'], ['spore', 0.718, 78, 2, 'poison'], ['bramble', 0.925, 66, 0, 'slow']],
    portals: [0.2, 0.46, 0.76],
  };
  // Arène du Gardien : un seul écran, deux branches basses, une haute et un champignon pour fuir ses racines.
  const bossLevel = {
    name: 'CLAIRIÈRE DU GARDIEN', width: 0, start: 0.22, art: A, pal: level.pal,
    plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 130, 'hi']], bounce: [[0.36, 52, 30]],
  };

  // ───────────── Ennemis ─────────────
  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  // Dessin commun : éclair blanc quand il est touché, affaissement à la mort.
  const art = (e, id, pose, o = {}) => (g, clock) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  W.enemy('ronceux', {
    def: { name: 'Ronceux', hp: 34, speed: 105, dmg: 1, cost: 2, from: 1, w: 40, h: 34, coins: 3, score: 160, desc: 'Roule en boule et t’enracine' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const dx = gap(api, e);
      e.touchFx = e.state === 'charge' ? 'root' : null; // seul le roulé-boulé enracine
      if (e.state === 'wind') { if (e.stT > 0.65) { e.state = 'charge'; e.stT = 0; E.sfx('rustle'); } return; }
      if (e.state === 'charge') {
        e.x += e.cdir * 340 * dt; e.facing = e.cdir;
        const m = api.arena(), blocked = m.blocks.some(b => Math.abs(e.x - b.x) < b.w / 2 + e.w / 2 && e.alt < b.alt);
        if (e.stT > 0.75 || blocked || e.x < 24 || e.x > m.width - 24) { if (blocked) e.x -= e.cdir * 6; e.state = 'move'; e.stT = 0; e.rollT = 2.6; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(dx) < 230 && Math.abs(dx) > 60 && near(api, e, 40) && cool(e, 'rollT', dt, 1.2)) { e.state = 'wind'; e.stT = 0; e.cdir = Math.sign(dx) || 1; E.sfx('rustle'); return; }
      api.walk(e, dt, 10);
    },
    draw(g, e, clock) {
      const pose = e.state === 'wind' ? 'wind' : e.state === 'charge' ? 'roll' : walking(e) ? 'walk' + (Math.floor(e.t * 7) % 2) : 'walk0';
      if (e.state === 'charge' && !e.dead) A.draw(g, 'ronceux', 'roll', e.x, E.GY - e.alt - 18, { mid: true, rot: e.stT * 17 * e.cdir, scale: A.S * e.sc, flash: e.hitT > 0 ? '#ffffff' : null });
      else art(e, 'ronceux', pose)(g, clock);
    },
  });

  W.enemy('loupmousse', {
    def: { name: 'Loup-mousse', hp: 24, speed: 190, dmg: 1, cost: 1, from: 1, w: 50, h: 34, coins: 2, score: 120, desc: 'Rapide, bondit sur toi' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const dx = gap(api, e), P = api.player;
      if (e.state === 'pounce') { // ramassé avant de bondir : le moment de s'écarter
        if (e.stT > 0.5) { e.state = 'move'; e.pounceT = 2.4; E.sfx('growl'); api.leap(e, e.aimX, e.aimAlt, Math.max(e.alt, e.aimAlt) + 62); }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(dx) < 190 && Math.abs(dx) > 70 && near(api, e, 50) && P.onGround && cool(e, 'pounceT', dt, 0.9)) {
        e.state = 'pounce'; e.stT = 0; e.aimX = api.inArena(P.x + Math.sign(dx) * 24, e.w / 2); e.aimAlt = e.alt; return;
      }
      api.walk(e, dt, 14);
    },
    draw(g, e, clock) {
      const pose = e.state === 'pounce' || e.state === 'crouch' ? 'crouch' : e.leap ? 'leap' : walking(e) ? 'run' + (Math.floor(e.t * 11) % 4) : 'run1';
      art(e, 'loupmousse', pose)(g, clock);
    },
  });

  W.enemy('sporeur', {
    def: { name: 'Sporeur', hp: 42, speed: 62, dmg: 1, cost: 2, from: 3, w: 34, h: 42, coins: 4, score: 230, desc: 'Lance des spores empoisonnées' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player;
      if (e.state === 'wind') {
        if (e.stT > 0.75) {
          e.state = 'spit'; e.stT = 0;
          const T = 1, from = e.alt + 34;
          B.orb(e.x, from, (P.x - e.x) / T, (P.alt + 20 - from) / T + 450 * T, { g: 900, r: 10, life: 2.4, fx: 'poison', skin: 'spore' });
          E.sfx('spore');
        }
        return;
      }
      if (e.state === 'spit') { if (e.stT > 0.3) { e.state = 'move'; e.shotT = 2.8; } return; }
      api.dropDown(e);
      // Il tire en cloche : une plateforme n'est pas un abri contre lui.
      if (e.inside && Math.abs(gap(api, e)) < 360 && cool(e, 'shotT', dt, 1.4)) { e.state = 'wind'; e.stT = 0; return; }
      api.walk(e, dt, 200);
    },
    draw(g, e, clock) { art(e, 'sporeur', e.state === 'wind' ? 'wind' : e.state === 'spit' ? 'spit' : walking(e) ? 'walk' + (Math.floor(e.t * 5) % 2) : 'walk0')(g, clock); },
  });

  // Dard lancé : visée annoncée puis figée, portée et vitesse limitées. Un seul à la fois pour tout l'essaim.
  const DART = (W.DART = { aim: 0.7, lock: 0.4, speed: 330, life: 1.15, min: 120, max: 340, first: 2.4, every: 3.8 });
  const dartBusy = api => B.hz.some(h => h.skin === 'dart') || api.world.enemies.some(o => !o.dead && o.state === 'aimdart');
  const tail = e => ({ x: e.x + e.facing * 16, alt: e.alt - 4 });

  W.enemy('guepe', {
    def: { name: 'Guêpe-épine', hp: 18, speed: 165, dmg: 1, cost: 1, from: 2, w: 40, h: 28, fly: true, coins: 2, score: 140, desc: 'Pique en piqué, ralentit et lance son dard' },
    ai(e, dt, api) {
      const P = api.player, dx = gap(api, e), side = Math.sign(dx) || 1;
      e.touchFx = e.state === 'charge' ? 'slow' : null;
      if (e.state === 'atk') { // immobile, dard sorti : le piqué arrive
        if (e.stT > 0.6) { e.state = 'charge'; e.stT = 0; const ax = P.x - e.x, aa = P.alt + 22 - e.alt, d = Math.hypot(ax, aa) || 1; e.dvx = (ax / d) * 430; e.dva = (aa / d) * 430; E.sfx('buzz'); }
        return;
      }
      if (e.state === 'charge') {
        e.x += e.dvx * dt; e.alt = Math.max(18, Math.min(E.GY - 20, e.alt + e.dva * dt));
        if (e.stT > 0.55) { e.state = 'move'; e.diveT = 2.6; }
        return;
      }
      if (e.state === 'aimdart') {
        if (!api.onScreen(e.x)) { e.state = 'move'; return; } // sortie de l'écran : le tir est annulé
        if (e.stT < DART.lock) { // la visée suit le joueur, puis se fige : il reste le temps de s'écarter
          const from = tail(e), ax = P.x - from.x, aa = P.alt + 22 - from.alt, d = Math.hypot(ax, aa) || 1;
          e.aimX = ax / d; e.aimA = aa / d;
        }
        if (e.stT > DART.aim) {
          const from = tail(e);
          B.orb(from.x, from.alt, e.aimX * DART.speed, e.aimA * DART.speed, { r: 6, life: DART.life, skin: 'dart' });
          E.sfx('dart'); e.state = 'thrown'; e.stT = 0;
        }
        return;
      }
      if (e.state === 'thrown') { if (e.stT > 0.4) { e.state = 'move'; e.dartT = DART.every; e.diveT = Math.max(e.diveT || 0, 1.4); } return; }
      let tx = P.x - side * 140;
      if (tx !== api.inArena(tx, e.w)) tx = P.x + side * 140;
      api.fly(e, dt, tx, P.alt + 105, e.speed);
      const far = Math.hypot(dx, P.alt + 22 - e.alt);
      // Jamais depuis hors champ, à bout portant, sur un joueur immobilisé, ni pendant qu'un autre dard est en route.
      if (e.inside && api.onScreen(e.x) && far > DART.min && far < DART.max && cool(e, 'dartT', dt, DART.first) && !api.pinned() && !dartBusy(api)) {
        e.state = 'aimdart'; e.stT = 0; e.facing = side; E.sfx('buzz'); return;
      }
      if (e.inside && Math.abs(dx) < 260 && cool(e, 'diveT', dt, 1.6)) { e.state = 'atk'; e.stT = 0; }
    },
    draw(g, e, clock) {
      const pose = e.state === 'atk' ? 'aim' : e.state === 'charge' ? 'dive' : e.state === 'aimdart' ? 'throw0' : e.state === 'thrown' ? 'throw1' : 'fly' + (Math.floor(e.t * 16) % 2);
      if (e.state === 'aimdart' && !e.dead) { // ligne de visée : pointillés qui suivent, trait plein une fois figée
        const from = tail(e), locked = e.stT >= DART.lock, len = 120;
        g.strokeStyle = B.DANGER; g.lineWidth = locked ? 2.5 : 1.5; g.globalAlpha = locked ? 0.9 : 0.5; if (!locked) g.setLineDash([6, 7]);
        g.beginPath(); g.moveTo(from.x, E.GY - from.alt); g.lineTo(from.x + e.aimX * len, E.GY - from.alt - e.aimA * len); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      art(e, 'guepe', pose, { rot: e.state === 'charge' ? e.facing * 0.35 : e.state === 'aimdart' ? -e.facing * 0.22 : e.state === 'thrown' ? e.facing * 0.2 : 0 })(g, clock);
    },
  });

  // Mini-boss des vagues 3 et 8 : versions géantes des ennemis de la forêt.
  Object.assign(D.MINIBOSSES, {
    roncier: { name: 'Roncier ancien', base: 'ronceux', hp: 380, scale: 1.8, speed: 90, dmg: 2, coins: 60, score: 3000 },
    meneur: { name: 'Meneur de la meute', base: 'loupmousse', hp: 560, scale: 1.6, speed: 175, dmg: 2, coins: 80, score: 4000 },
  });

  // ───────────── Gardien des Racines ─────────────
  // Racines qui jaillissent sous le joueur : le sol se fissure avant (une seconde pour s'écarter ou sauter haut).
  function root(x, tele) { B.strike(x, 46, tele, 0.35, B.DANGER, 140, false); const h = B.hz[B.hz.length - 1]; h.fx = 'root'; h.art = A.rootStrike; h.sfx = 'creak'; }
  const width = () => Math.max(E.VW, B.span);
  const attacks = [
    // 1. Racines : en chaîne, là où se trouve le joueur au moment de chacune.
    (b, c) => { for (let k = 0; k < 2 + b.phase; k++) B.later(b, 0.05 + k * 0.55, () => root(Math.max(30, Math.min(width() - 30, b.aimX)), 0.9 - b.phase * 0.08)); E.sfx('creak'); },
    // 2. Rafale de feuilles tranchantes en éventail.
    (b, c) => {
      const from = 78, n = 3 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x);
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.2; B.orb(b.x, from, Math.cos(a) * 270, Math.sin(a) * 270, { r: 8, life: 4, skin: 'leaf' }); }
      E.sfx('rustle');
    },
    // 3. (phase 2) Appel de la forêt : onde de racines à sauter, et un Ronceux en renfort.
    (b, c) => { B.wave(b.x, -1, 300, 30, B.DANGER, false); B.wave(b.x, 1, 300, 30, B.DANGER, false); c.summon('ronceux', b.x - 90); E.sfx('growl'); E.shake(8, 0.35); },
    // 4. (phase 3) Pluie de spores : des colonnes libres restent entre elles.
    (b, c) => {
      const w = width(), shift = Math.random() * 150; // décalage complet : aucun endroit n'est sûr à chaque salve
      for (let x = shift - 10; x < w - 30; x += 150) B.orb(x, E.GY - 40, 0, -170, { r: 11, life: 5, fx: 'poison', skin: 'spore' });
      E.sfx('spore');
    },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('racines', {
    size: [108, 126], attacks, pref: ['any', 'far', 'near', 'any'], minPhase: [0, 0, 1, 2],
    track(b, c) { b.aimX = c.px; },
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'gardien', poseOf(b, clock), x, E.GY - b.alt + 8 + sink * 40, { phase: b.phase, scale: 1.75, flip: b.facing > 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - sink * 0.5 });
    },
  });

  W.add({
    id: 'foret', name: 'Forêt des Murmures', from: 1, to: 10, level, bossLevel, boss: 'racines',
    enemies: ['ronceux', 'loupmousse', 'sporeur', 'guepe'], minis: { 3: 'roncier', 8: 'meneur' },
    // « Murmures » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 98, bass: [40, 36, 43, 38], ch: [[64, 67, 71], [60, 64, 67], [67, 71, 74], [62, 66, 69]], lead: 'sine',
      tune: [76, 0, 0, 79, 0, 0, 81, 0, 83, 0, 81, 0, 79, 0, 0, 0, 72, 0, 0, 76, 0, 0, 79, 0, 76, 0, 0, 0, 74, 0, 0, 0,
        79, 0, 0, 83, 0, 0, 86, 0, 83, 0, 81, 0, 79, 0, 81, 0, 78, 0, 0, 81, 0, 0, 74, 0, 76, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
