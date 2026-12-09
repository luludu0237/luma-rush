// Monde 4 (vagues 31 à 40) : le Manoir des Ombres. Planchers maudits, lustres qui tombent ; Roi des ombres.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.ManoirArt;

  // Trois zones : le Grand Hall, la Bibliothèque, la Salle du trône.
  const level = {
    name: 'MANOIR DES OMBRES', width: 2400, start: 0.06, art: A,
    pal: ['Manoir', '#06020c', '#1f1030', '#422454', '#160c1e', '#b44dff'],
    plats: [
      [0.11, 125, 'lo'], [0.21, 120, 'hi'], [0.31, 130, 'lo'],
      [0.43, 140, 'hi'], [0.54, 120, 'lo'], [0.65, 140, 'lo'], [0.75, 120, 'hi'],
      [0.87, 130, 'lo'], [0.95, 110, 'hi'],
    ],
    blocks: [[0.16, 46, 44], [0.6, 56, 54], [0.82, 50, 60]],
    hazards: [['lava', 0.26, 80, 0, 'curse'], ['chandelier', 0.37, 80, 0, null], ['lava', 0.495, 80, 0, 'curse'], ['chandelier', 0.705, 80, 2, null], ['lava', 0.915, 70, 0, 'curse']],
    portals: [0.2, 0.48, 0.78],
  };
  const bossLevel = { name: 'SALLE DU TRÔNE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 135, 'hi']] };

  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Spectre-valet : s'efface (0,6 s), réapparaît derrière le joueur, puis gifle (annoncée 0,35 s) : commandes perturbées.
  W.enemy('valet', {
    def: { name: 'Spectre-valet', hp: 36, speed: 150, dmg: 1, cost: 2, from: 31, w: 30, h: 38, fly: true, coins: 3, score: 220, desc: 'Réapparaît derrière toi et te perturbe' },
    ai(e, dt, api) {
      const P = api.player, dx = gap(api, e);
      e.touchFx = e.state === 'slapwind' || e.state === 'slap' ? 'disturb' : null;
      if (e.state === 'fade') { // traverse le décor jusqu'à son point d'arrivée
        const dx2 = e.tx - e.x, da = e.ta - e.alt, d = Math.hypot(dx2, da) || 1, step = Math.min(d, 520 * dt);
        e.x += (dx2 / d) * step; e.alt += (da / d) * step;
        if (e.stT > 0.6) { e.state = 'slapwind'; e.stT = 0; e.facing = Math.sign(P.x - e.x) || 1; E.sfx('windup'); }
        return;
      }
      if (e.state === 'slapwind') { if (e.stT > 0.35) { e.state = 'slap'; e.stT = 0; if (api.strike({ x: e.facing > 0 ? e.x : e.x - 70, y: e.alt - 20, w: 70, h: 60 })) api.hurt(1, 'disturb', e); E.sfx('slash'); } return; }
      if (e.state === 'slap') { if (e.stT > 0.35) { e.state = 'move'; e.blinkT = 3.4; } return; }
      api.fly(e, dt, api.inArena(P.x - Math.sign(dx || 1) * 160, e.w), P.alt + 110, e.speed); // hors de portée de contact entre deux gifles
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 320 && cool(e, 'blinkT', dt, 1.5)) {
        e.state = 'fade'; e.stT = 0; e.tx = api.inArena(P.x - (P.facing || 1) * 50, e.w); e.ta = P.alt + 24; E.sfx('dash');
      }
    },
    draw(g, e, clock) {
      if (e.state === 'fade' && !e.dead) g.globalAlpha = 0.35;
      art(e, 'valet', e.state === 'fade' ? 'fade' : e.state === 'slapwind' || e.state === 'slap' ? 'slap' : 'float' + (Math.floor(e.t * 3) % 2))(g, clock);
      g.globalAlpha = 1;
    },
  });

  // Armure hantée : son bouclier encaisse les coups de face (−70 %) ; elle charge à la lance. Il faut la prendre à revers.
  W.enemy('armure', {
    def: { name: 'Armure hantée', hp: 110, speed: 70, dmg: 1, cost: 3, from: 32, w: 40, h: 46, coins: 6, score: 360, heavy: true, front: 0.4, ownFacing: true, desc: 'Bouclier devant : frappe-la dans le dos' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const dx = gap(api, e);
      if (e.state === 'lunge') { if (e.stT > 0.6) { e.state = 'thrust'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'thrust') {
        e.x += e.cdir * 380 * dt; e.facing = e.cdir;
        const m = api.arena(), blocked = m.blocks.some(b => Math.abs(e.x - b.x) < b.w / 2 + e.w / 2 && e.alt < b.alt);
        if (e.stT > 0.8 || blocked || e.x < 24 || e.x > m.width - 24) { if (blocked) e.x -= e.cdir * 6; e.state = 'recover'; e.stT = 0; e.lungeT = 3.2; }
        return;
      }
      if (e.state === 'recover') { if (e.stT > 1.2) e.state = 'move'; return; } // après la charge : dos exposé
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      // Elle se retourne lentement (0,9 s) : passer derrière elle laisse le temps de frapper son dos.
      if (Math.abs(dx) > 4 && Math.sign(dx) !== e.facing) { e.turnT = (e.turnT || 0) + dt; if (e.turnT > 0.9) { e.facing = Math.sign(dx); e.turnT = 0; } } else e.turnT = 0;
      if (e.inside && Math.abs(dx) < 280 && Math.abs(dx) > 80 && near(api, e, 40) && cool(e, 'lungeT', dt, 1.4)) { e.state = 'lunge'; e.stT = 0; e.cdir = Math.sign(dx) || 1; E.sfx('windup'); return; }
      if (Math.sign(dx) === e.facing || Math.abs(dx) < 4) api.walk(e, dt, 40);
    },
    draw(g, e, clock) { art(e, 'armure', e.state === 'lunge' ? 'wind' : e.state === 'thrust' ? 'charge' : walking(e) ? 'walk' + (Math.floor(e.t * 4) % 2) : 'walk0')(g, clock); },
  });

  // Gargouille : pierre en hauteur (presque invulnérable), puis piqué sur le joueur ; vulnérable en remontant.
  W.enemy('gargouille', {
    def: { name: 'Gargouille', hp: 40, speed: 160, dmg: 1, cost: 2, from: 31, w: 38, h: 30, fly: true, coins: 3, score: 230, armor: 0.25, desc: 'Pierre en hauteur, puis piqué : frappe-la quand elle remonte' },
    ai(e, dt, api) {
      const P = api.player;
      e.guard = e.state === 'stone';
      if (e.state === 'stone') { if (e.stT > 2.2) { e.state = 'aim'; e.stT = 0; E.sfx('growl'); } return; }
      if (e.state === 'aim') { if (e.stT > 0.5) { e.state = 'dive'; e.stT = 0; const ax = P.x - e.x, aa = P.alt + 20 - e.alt, d = Math.hypot(ax, aa) || 1; e.dvx = (ax / d) * 470; e.dva = (aa / d) * 470; E.sfx('buzz'); } return; }
      if (e.state === 'dive') { e.x += e.dvx * dt; e.alt = Math.max(16, e.alt + e.dva * dt); if (e.stT > 0.7) { e.state = 'move'; e.stT = 0; } return; }
      // Remonte se poser au-dessus du joueur, puis se pétrifie.
      api.fly(e, dt, api.inArena(P.x + Math.sin(e.t) * 80, e.w), P.alt + 210, e.speed);
      if (e.inside && api.onScreen(e.x) && e.alt > P.alt + 170 && e.stT > 1.2) { e.state = 'stone'; e.stT = 0; }
    },
    draw(g, e, clock) {
      if (e.state === 'aim' && !e.dead) { g.strokeStyle = B.DANGER; g.lineWidth = 2; g.globalAlpha = 0.6; g.beginPath(); g.arc(e.x, E.GY - e.alt, 26, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      art(e, 'gargouille', e.state === 'stone' ? 'stone' : e.state === 'dive' ? 'dive' : 'fly' + (Math.floor(e.t * 8) % 2))(g, clock);
    },
  });

  // Chandelier vivant : garde ses distances et lance, tour à tour, une flamme maudite et une bouffée d'ombre.
  W.enemy('chandelier', {
    def: { name: 'Chandelier vivant', hp: 46, speed: 60, dmg: 1, cost: 2, from: 33, w: 30, h: 44, coins: 4, score: 260, desc: 'Flamme maudite (pas de soin) et bouffée d’ombre' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player;
      if (e.state === 'cast') {
        if (e.stT > 0.7) {
          const T = 1, from = e.alt + 40, dark = (e.casts = (e.casts || 0) + 1) % 2 === 0;
          B.orb(e.x, from, (P.x - e.x) / T, (P.alt + 20 - from) / T + 450 * T, { g: 900, r: 10, life: 2.4, fx: dark ? 'dark' : 'curse', skin: dark ? 'smoke' : 'wisp', source: e });
          E.sfx('spore'); e.state = 'move'; e.castT = 3.2;
        }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(gap(api, e)) < 380 && cool(e, 'castT', dt, 1.4)) { e.state = 'cast'; e.stT = 0; E.sfx('windup'); return; }
      api.walk(e, dt, 200);
    },
    draw(g, e, clock) { art(e, 'chandelier', e.state === 'cast' ? 'cast' : walking(e) ? 'walk' + (Math.floor(e.t * 4) % 2) : 'walk0')(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    majordome: { name: 'Grand Majordome', base: 'valet', hp: 950, scale: 1.7, speed: 130, dmg: 2, coins: 150, score: 7500 },
    chevalier: { name: 'Chevalier sans tête', base: 'armure', hp: 1100, scale: 1.4, speed: 64, dmg: 2, coins: 170, score: 8500 },
  });

  // ───────────── Roi des ombres ─────────────
  function pillar(x, tele) { B.strike(x, 60, tele, 0.3, B.DANGER, 170, false); const h = B.hz[B.hz.length - 1]; h.art = A.shadowStrike; h.sfx = 'smash'; }
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Lames d'ombre en éventail ; maudites à partir de la phase 2.
    (b, c) => { const from = 110, n = 4 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.18; B.orb(b.x, from, Math.cos(a) * 270, Math.sin(a) * 270, { r: 8, life: 4, fx: b.phase ? 'curse' : null, skin: 'wisp' }); } E.sfx('rustle'); },
    // 2. Piliers d'ombre : sur le joueur, puis à côté de là où il fuit.
    (b, c) => { pillar(clampX(b.aimX), 0.9); B.later(b, 0.6, () => pillar(clampX(b.aimX + (Math.random() < 0.5 ? -110 : 110)), 0.8)); E.sfx('windup'); },
    // 3. (phase 2) Extinction : la salle plonge dans le noir 6 s, un Spectre-valet arrive.
    (b, c) => { b.dark = true; B.later(b, 6, () => { b.dark = false; }); c.summon('valet', b.x - 120); LR.UI.banner('EXTINCTION', 'Les lumières s’éteignent', '#b44dff'); E.sfx('alarm'); },
    // 4. (phase 3) Trône brisé : piliers sur toute la salle, avec des trous qui se décalent.
    (b, c) => { const w = width(), shift = Math.random() * 170; for (let x = shift + 20; x < w - 20; x += 170) pillar(x, 1.05); E.sfx('quake'); E.shake(8, 0.4); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('roiombres', {
    size: [110, 150], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    track(b, c) { b.aimX = c.px; },
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'roi', poseOf(b, clock), x, E.GY - b.alt + 8 + sink * 40, { phase: b.phase, scale: 1.7, flip: b.facing > 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - sink * 0.5 });
    },
  });

  W.add({
    id: 'manoir', name: 'Manoir des Ombres', from: 31, to: 40, level, bossLevel, boss: 'roiombres',
    enemies: ['valet', 'armure', 'gargouille', 'chandelier'], minis: { 33: 'majordome', 38: 'chevalier' },
    // « Bal des ombres » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 96, bass: [41, 40, 38, 36], ch: [[65, 68, 72], [64, 67, 71], [62, 65, 69], [60, 64, 67]], lead: 'sine',
      tune: [77, 0, 76, 0, 77, 0, 80, 0, 79, 0, 0, 0, 77, 0, 0, 0, 76, 0, 74, 0, 76, 0, 79, 0, 77, 0, 0, 0, 0, 0, 0, 0,
        72, 0, 74, 0, 76, 0, 77, 0, 79, 0, 80, 0, 82, 0, 0, 0, 80, 0, 79, 0, 77, 0, 76, 0, 77, 0, 0, 0, 0, 0, 0, 0] },
  });
  W.loop(); // après le dernier monde enregistré (Abîme du Néant, vague 60 depuis le Lot 6), les mondes reviennent en cycles renforcés
})(window.LR = window.LR || {});
