// Monde 2 (vagues 11 à 20) : la Caldeira. Carte, ennemis, mini-boss et Colosse de lave.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.VolcanArt;

  // Trois zones d'ouest en est : la Coulée, les Geysers, le Cratère. Lave : brûle au contact ; geysers : colonnes de feu cycliques.
  const level = {
    name: 'CALDEIRA', width: 2400, start: 0.06, art: A,
    pal: ['Caldeira', '#0d0408', '#341012', '#8c3a14', '#241a1d', '#ff8a3e'],
    plats: [
      [0.12, 130, 'lo'], [0.22, 120, 'hi'], [0.33, 130, 'lo'],
      [0.45, 140, 'hi'], [0.56, 120, 'lo'], [0.67, 140, 'lo'], [0.76, 120, 'hi'],
      [0.88, 130, 'lo'], [0.95, 110, 'hi'],
    ],
    blocks: [[0.17, 48, 50], [0.6, 60, 64], [0.84, 50, 70]],
    hazards: [['lava', 0.27, 80, 0, 'burn'], ['geyser', 0.405, 60, 0, 'burn'], ['lava', 0.505, 90, 0, 'burn'], ['geyser', 0.715, 60, 1.6, 'burn'], ['lava', 0.92, 70, 0, 'burn']],
    portals: [0.2, 0.47, 0.78],
  };
  // Arène du Colosse : un seul écran, deux corniches basses et une haute pour éviter ses ondes de lave.
  const bossLevel = { name: 'CŒUR DU CRATÈRE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.16, 120, 'lo'], [0.84, 120, 'lo'], [0.5, 135, 'hi']] };

  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Braisard : s'approche, s'embrase (annoncé 0,7 s), puis souffle une onde de feu autour de lui.
  W.enemy('braisard', {
    def: { name: 'Braisard', hp: 40, speed: 120, dmg: 1, cost: 2, from: 11, w: 34, h: 34, coins: 3, score: 180, desc: 'S’embrase puis brûle tout autour de lui' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      if (e.state === 'wind') {
        if (e.stT > 0.7) {
          e.state = 'blast'; e.stT = 0; E.sfx('boom'); E.emit(e.x, E.GY - e.alt - 16, 22, { c: '#ff8a3e', sp: 260, life: 0.45, size: 8 });
          const P = api.player; if (Math.hypot(P.x - e.x, P.alt - e.alt) < 78) api.hurt(1, 'burn', e);
        }
        return;
      }
      if (e.state === 'blast') { if (e.stT > 0.35) { e.state = 'move'; e.blastT = 3; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(gap(api, e)) < 95 && near(api, e, 60) && cool(e, 'blastT', dt, 0.6)) { e.state = 'wind'; e.stT = 0; E.sfx('windup'); return; }
      api.walk(e, dt, 30);
    },
    draw(g, e, clock) {
      const pose = e.state === 'wind' ? 'wind' : e.state === 'blast' ? 'blast' : walking(e) ? 'walk' + (Math.floor(e.t * 6) % 2) : 'walk0';
      if (e.state === 'wind' && !e.dead) { g.strokeStyle = B.DANGER; g.lineWidth = 2; g.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(e.stT * 14)); g.beginPath(); g.arc(e.x, E.GY - e.alt - 16, 78, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
      art(e, 'braisard', pose)(g, clock);
    },
  });

  // Salamandre : se ramasse puis file au ras du sol ; brûle seulement pendant sa course.
  W.enemy('salamandre', {
    def: { name: 'Salamandre', hp: 22, speed: 200, dmg: 1, cost: 1, from: 11, w: 52, h: 24, coins: 2, score: 140, desc: 'File au ras du sol et brûle' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const dx = gap(api, e);
      e.touchFx = e.state === 'dash' ? 'burn' : null;
      if (e.state === 'wind') { if (e.stT > 0.5) { e.state = 'dash'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'dash') {
        e.x += e.cdir * 420 * dt; e.facing = e.cdir;
        const m = api.arena(), blocked = m.blocks.some(b => Math.abs(e.x - b.x) < b.w / 2 + e.w / 2 && e.alt < b.alt);
        if (e.stT > 0.6 || blocked || e.x < 24 || e.x > m.width - 24) { if (blocked) e.x -= e.cdir * 6; e.state = 'move'; e.stT = 0; e.dashT = 2.2; }
        return;
      }
      // La recharge s'écoule toujours, et elle garde ses distances : collée au joueur, elle ne chargerait plus jamais.
      e.dashT = (e.dashT == null ? 1 : e.dashT) - dt;
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(dx) < 260 && near(api, e, 40) && e.dashT <= 0) { e.state = 'wind'; e.stT = 0; e.cdir = Math.sign(dx) || 1; return; }
      api.walk(e, dt, 110);
    },
    draw(g, e, clock) { art(e, 'salamandre', e.state === 'wind' ? 'wind' : e.state === 'dash' ? 'dash' : walking(e) ? 'run' + (Math.floor(e.t * 12) % 4) : 'run1')(g, clock); },
  });

  // Obsidien : carapace qui encaisse (dégâts réduits de 65 %) ; il s'ouvre pour frapper le sol, puis reste vulnérable 1,4 s.
  W.enemy('obsidien', {
    def: { name: 'Obsidien', hp: 90, speed: 55, dmg: 1, cost: 3, from: 12, w: 44, h: 46, coins: 6, score: 320, armor: 0.35, heavy: true, desc: 'Carapace solide : frappe-le après son coup au sol' },
    ai(e, dt, api) {
      api.physics(e, dt);
      e.guard = !(e.state === 'wind' || e.state === 'slam' || e.openT > 0);
      if (e.openT > 0) e.openT -= dt;
      if (e.state === 'wind') {
        // Onde courte (≈ 310 px) : elle punit la mêlée imprudente, pas tout l'écran. Ses dégâts lui sont attribués.
        if (e.stT > 0.8) { e.state = 'slam'; e.stT = 0; E.sfx('smash'); E.shake(6, 0.25); for (const d of [-1, 1]) { B.wave(e.x, d, 240, 26, B.DANGER, false); Object.assign(B.hz[B.hz.length - 1], { life: 1.3, source: e }); } }
        return;
      }
      if (e.state === 'slam') { if (e.stT > 0.4) { e.state = 'move'; e.openT = 1.4; e.slamT = 4.5; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && Math.abs(gap(api, e)) < 200 && near(api, e, 50) && cool(e, 'slamT', dt, 1.6)) { e.state = 'wind'; e.stT = 0; E.sfx('windup'); return; }
      api.walk(e, dt, 60);
    },
    draw(g, e, clock) {
      const pose = e.state === 'wind' ? 'wind' : e.state === 'slam' ? 'slam' : e.guard ? 'guard' : walking(e) ? 'walk' + (Math.floor(e.t * 4) % 2) : 'walk0';
      art(e, 'obsidien', pose)(g, clock);
    },
  });

  // Cendre volante : plane au-dessus du joueur et lâche une braise à la verticale (rester immobile ne protège pas).
  W.enemy('cendre', {
    def: { name: 'Cendre volante', hp: 20, speed: 150, dmg: 1, cost: 1, from: 11, w: 40, h: 26, fly: true, coins: 2, score: 150, desc: 'Lâche des braises par-dessus toi' },
    ai(e, dt, api) {
      const P = api.player, dx = gap(api, e);
      if (e.state === 'drop') { if (e.stT > 0.45) { e.state = 'low'; e.stT = 0; e.dropT = 2.6; B.orb(e.x, e.alt - 10, 0, -40, { g: 650, r: 8, life: 3, fx: 'burn', skin: 'ember', source: e }); E.sfx('shoot'); } return; }
      // Après chaque braise, elle redescend 1,6 s à portée d'épée : sinon la mêlée ne pourrait jamais l'atteindre.
      if (e.state === 'low') { api.fly(e, dt, api.inArena(P.x + e.facing * 50, e.w), P.alt + 55, e.speed); if (e.stT > 1.6) e.state = 'move'; return; }
      const tx = api.inArena(P.x + Math.sin(e.t * 0.8) * 60, e.w);
      api.fly(e, dt, tx, P.alt + 150, e.speed);
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 40 && e.alt > P.alt + 90 && cool(e, 'dropT', dt, 1.5)) { e.state = 'drop'; e.stT = 0; }
    },
    draw(g, e, clock) {
      if (e.state === 'drop' && !e.dead) { g.strokeStyle = B.DANGER; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(e.x, E.GY - e.alt + 10); g.lineTo(e.x, E.GY - 4); g.stroke(); g.setLineDash([]); }
      art(e, 'cendre', e.state === 'drop' ? 'drop' : 'fly' + (Math.floor(e.t * 10) % 2))(g, clock);
    },
  });

  Object.assign(D.MINIBOSSES, {
    braisier: { name: 'Grand Braisier', base: 'braisard', hp: 520, scale: 1.8, speed: 100, dmg: 2, coins: 90, score: 4500 },
    titan: { name: 'Titan d’obsidienne', base: 'obsidien', hp: 900, scale: 1.5, speed: 50, dmg: 2, coins: 110, score: 5500 },
  });

  // ───────────── Colosse de lave ─────────────
  function fist(x, tele) { B.strike(x, 70, tele, 0.3, B.DANGER, 150, false); const h = B.hz[B.hz.length - 1]; h.fx = 'burn'; h.art = A.fistStrike; h.sfx = 'smash'; }
  const width = () => Math.max(E.VW, B.span);
  const attacks = [
    // 1. Poing : s'abat là où se trouve le joueur, ombre annoncée.
    (b, c) => { fist(Math.max(40, Math.min(width() - 40, b.aimX)), 1 - b.phase * 0.1); E.sfx('windup'); },
    // 2. Pluie de magma : des braises tombent en colonnes, avec des passages libres qui se décalent.
    (b, c) => {
      const w = width(), shift = Math.random() * 160;
      for (let x = shift - 20; x < w - 20; x += 160) B.orb(x, E.GY - 30, 0, -20, { g: 420, r: 10, life: 4, fx: 'burn', skin: 'ember' });
      E.sfx('alarm');
    },
    // 3. (phase 2) Marée de lave : deux ondes à sauter, et une Salamandre en renfort.
    (b, c) => { B.wave(b.x, -1, 320, 30, B.DANGER, false); B.wave(b.x, 1, 320, 30, B.DANGER, false); c.summon('salamandre', b.x - 100); E.sfx('quake'); E.shake(8, 0.4); },
    // 4. (phase 3) Éruption : trois poings de suite, autour du joueur.
    (b, c) => { for (let k = 0; k < 3; k++) B.later(b, k * 0.45, () => fist(Math.max(40, Math.min(width() - 40, b.aimX + (k - 1) * 90)), 0.8)); E.sfx('alarm'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('colosse', {
    size: [120, 140], attacks, pref: ['any', 'any', 'near', 'any'], minPhase: [0, 0, 1, 2],
    track(b, c) { b.aimX = c.px; },
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'colosse', poseOf(b, clock), x, E.GY - b.alt + 8 + sink * 40, { phase: b.phase, scale: 1.75, flip: b.facing > 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - sink * 0.5 });
    },
  });

  W.add({
    id: 'volcan', name: 'Caldeira', from: 11, to: 20, level, bossLevel, boss: 'colosse',
    enemies: ['braisard', 'salamandre', 'obsidien', 'cendre'], minis: { 13: 'braisier', 18: 'titan' },
    // « Caldeira » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 112, bass: [38, 38, 41, 36], ch: [[62, 65, 69], [62, 65, 69], [65, 69, 72], [60, 63, 67]], lead: 'square',
      tune: [74, 0, 77, 0, 74, 0, 72, 0, 69, 0, 0, 72, 74, 0, 0, 0, 77, 0, 79, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0, 0, 0,
        69, 0, 72, 0, 74, 0, 77, 0, 79, 0, 0, 77, 74, 0, 72, 0, 71, 0, 0, 74, 72, 0, 69, 0, 67, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
