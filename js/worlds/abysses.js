// Monde 8 (vagues 71 à 80) : les Abysses. Courants froids qui ralentissent, royaume englouti ; le Léviathan monte des profondeurs.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.AbyssesArt;

  // Trois zones : le Récif, la Cité engloutie, la Fosse (arène du Léviathan).
  const level = {
    name: 'LES ABYSSES', width: 2400, start: 0.06, art: A,
    pal: ['Abysses', '#000a18', '#062848', '#0e5684', '#0a1a2a', '#3ef2ff'],
    plats: [
      [0.1, 120, 'hi'], [0.2, 130, 'lo'], [0.3, 120, 'hi'],
      [0.42, 140, 'lo'], [0.53, 130, 'hi'], [0.64, 120, 'lo'], [0.75, 140, 'hi'],
      [0.86, 120, 'lo'], [0.95, 110, 'hi'],
    ],
    blocks: [[0.15, 46, 60], [0.58, 54, 58], [0.81, 50, 70]],
    hazards: [['lava', 0.36, 90, 0, 'slow'], ['lava', 0.48, 70, 0, 'slow'], ['lava', 0.69, 80, 0, 'slow'], ['lava', 0.91, 70, 0, 'slow']],
    portals: [0.25, 0.49, 0.79],
  };
  const bossLevel = { name: 'LA FOSSE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 125, 'lo'], [0.85, 125, 'lo'], [0.5, 140, 'hi']] };

  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Méduse abyssale : dérive lentement vers toi ; ses filaments s'illuminent (0,8 s), puis une onde électrique tombe autour d'elle.
  W.enemy('meduse', {
    def: { name: 'Méduse abyssale', hp: 90, speed: 70, dmg: 1, cost: 2, from: 71, w: 30, h: 40, fly: true, coins: 5, score: 340, desc: 'Ses filaments s’illuminent, puis une onde tombe sous elle : écarte-toi' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'pulse') { if (e.stT > 1.1) { e.state = 'move'; e.pulseT = 4; } return; }
      api.fly(e, dt, api.inArena(P.x + Math.sin(e.t * 0.5) * 90, e.w), P.alt + 120 + Math.sin(e.t * 1.7) * 18, e.speed);
      if (e.inside && api.onScreen(e.x) && Math.abs(gap(api, e)) < 160 && cool(e, 'pulseT', dt, 1.5)) {
        e.state = 'pulse'; e.stT = 0; B.zone(api.inArena(e.x, 40), 120, 0.8, 0.35, '#b86aff'); E.sfx('windup');
      }
    },
    draw(g, e, clock) { art(e, 'meduse', e.state === 'pulse' ? 'pulse' : 'float' + (Math.floor(e.t * 3) % 2))(g, clock); },
  });

  // Requin des profondeurs : rapide, ses yeux rougissent (0,6 s) puis il charge au ras du sol. Saute par-dessus.
  W.enemy('requin', {
    def: { name: 'Requin des profondeurs', hp: 150, speed: 110, dmg: 1, cost: 3, from: 72, w: 56, h: 28, heavy: true, coins: 6, score: 420, desc: 'Ses yeux rougissent, puis il charge au ras du sol : saute' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'wind') { if (e.stT > 0.6) { e.state = 'dash'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'dash') {
        e.x = api.inArena(e.x + e.facing * 520 * dt, e.w);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt, w: e.w, h: e.h })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.stT > 0.5) { e.state = 'move'; e.dashT = 3.2; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      const ready = cool(e, 'dashT', dt, 1.2); // le délai décompte toujours
      if (ready && e.inside && api.onScreen(e.x) && e.alt < 4 && Math.abs(dx) < 340 && Math.abs(dx) > 70 && Math.abs(api.player.alt - e.alt) < 40) {
        e.state = 'wind'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return;
      }
      api.walk(e, dt, 80);
    },
    draw(g, e, clock) { art(e, 'requin', e.state === 'wind' ? 'wind' : e.state === 'dash' ? 'dash' : walking(e) ? 'swim' + (Math.floor(e.t * 4) % 2) : 'swim0')(g, clock); },
  });

  // Baudroie : son leurre s'allume, la ligne de visée se fige, puis elle crache un trait d'encre (obscurité).
  const BOLT = { aim: 0.9, lock: 0.55, speed: 380 };
  W.enemy('baudroie', {
    def: { name: 'Baudroie', hp: 80, speed: 70, dmg: 1, cost: 2, from: 71, w: 40, h: 36, coins: 5, score: 340, desc: 'Son leurre s’allume et vise : le tir part quand la ligne se fige' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player;
      if (e.state === 'aim') {
        if (!api.onScreen(e.x)) { e.state = 'move'; return; }
        if (e.stT < BOLT.lock) { const ax = P.x - e.x, aa = P.alt + 22 - (e.alt + 30), d = Math.hypot(ax, aa) || 1; e.ax = ax / d; e.aa = aa / d; e.facing = Math.sign(ax) || 1; }
        if (e.stT > BOLT.aim) { B.orb(e.x, e.alt + 30, e.ax * BOLT.speed, e.aa * BOLT.speed, { r: 7, life: 1.8, fx: 'dark', col: '#3ef2ff', source: e }); E.sfx('laser'); e.state = 'shot'; e.stT = 0; }
        return;
      }
      if (e.state === 'shot') { if (e.stT > 0.4) { e.state = 'move'; e.shotT = 3.4; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const far = Math.hypot(gap(api, e), P.alt - e.alt);
      if (e.inside && api.onScreen(e.x) && far > 150 && far < 480 && cool(e, 'shotT', dt, 1.8)) { e.state = 'aim'; e.stT = 0; E.sfx('windup'); return; }
      api.walk(e, dt, 220);
    },
    draw(g, e, clock) {
      if (e.state === 'aim' && !e.dead) {
        const locked = e.stT >= BOLT.lock; g.strokeStyle = B.DANGER; g.lineWidth = locked ? 2.5 : 1.5; g.globalAlpha = locked ? 0.9 : 0.5; if (!locked) g.setLineDash([6, 7]);
        g.beginPath(); g.moveTo(e.x, E.GY - e.alt - 30); g.lineTo(e.x + (e.ax || e.facing) * 140, E.GY - e.alt - 30 - (e.aa || 0) * 140); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      }
      art(e, 'baudroie', e.state === 'aim' ? 'lure' : e.state === 'shot' ? 'shoot' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock);
    },
  });

  Object.assign(D.MINIBOSSES, {
    reinemeduse: { name: 'Reine des méduses', base: 'meduse', hp: 2100, scale: 1.8, speed: 80, dmg: 2, coins: 260, score: 13000 },
    grandrequin: { name: 'Mâchoire des abysses', base: 'requin', hp: 2600, scale: 1.4, speed: 120, dmg: 2, coins: 280, score: 14000 },
  });

  // ───────────── Le Léviathan ─────────────
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Raz-de-marée : vague basse (saute), puis, en phase 2, une vague haute (reste au sol).
    (b, c) => { B.beam(0, 36, 1, 0.35, '#3ef2ff'); if (b.phase) B.later(b, 1.5, () => B.beam(90, 150, 0.9, 0.3, '#3ef2ff')); E.sfx('alarm'); },
    // 2. Bulles d'encre en éventail (obscurité).
    (b, c) => { const from = 120, n = 4 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.22; B.orb(b.x, from, Math.cos(a) * 240, Math.sin(a) * 240, { r: 10, life: 4, fx: b.phase ? 'dark' : null, col: '#0e5684' }); } E.sfx('laser'); },
    // 3. (phase 2) Tourbillon : aspiration vers le Léviathan et un requin en renfort.
    (b, c) => { B.pull(b.x, 160 + 40 * b.phase, 2.6, '#3ef2ff'); c.summon('requin', b.x - 120); LR.UI.banner('TOURBILLON', 'Nage dans l’autre sens', '#3ef2ff'); E.sfx('alarm'); },
    // 4. (phase 3) Geysers : quatre colonnes d'eau annoncées, espacées, dont une sous le joueur.
    (b, c) => { const shift = (Math.random() - 0.5) * 80; for (let k = -1; k <= 2; k++) B.later(b, (k + 1) * 0.2, () => B.strike(clampX(c.px + k * 190 + shift), 54, 0.9, 0.4, '#7df9ff')); E.sfx('windup'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('leviathan', {
    size: [140, 140], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'leviathan', poseOf(b, clock), x, E.GY - b.alt + fade * 40 + Math.sin(clock * 1.2) * 4, { phase: b.phase, scale: 1.55, flip: b.facing < 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - fade * 0.6 });
    },
  });

  W.add({
    id: 'abysses', name: 'Les Abysses', from: 71, to: 80, level, bossLevel, boss: 'leviathan',
    enemies: ['meduse', 'requin', 'baudroie'], minis: { 73: 'reinemeduse', 78: 'grandrequin' },
    // « Chant des profondeurs » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 76, bass: [33, 36, 31, 35], ch: [[57, 60, 64], [60, 64, 67], [55, 59, 62], [59, 62, 66]], lead: 'sine',
      tune: [69, 0, 0, 72, 0, 0, 76, 0, 74, 0, 72, 0, 69, 0, 0, 0, 67, 0, 0, 71, 0, 0, 74, 0, 72, 0, 71, 0, 67, 0, 0, 0,
        69, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 74, 0, 0, 0, 72, 0, 71, 0, 69, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
