// Monde 6 (vagues 51 à 60) : l'Abîme du Néant. Fissures d'obscurité, ton propre reflet ; la Trame du vide garde la sortie.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.NeantArt;

  // Trois zones : les Îlots suspendus, la Galerie des reflets, le Métier (arène de la Trame).
  const level = {
    name: 'ABÎME DU NÉANT', width: 2400, start: 0.06, art: A,
    pal: ['Abîme', '#000000', '#0a0a1a', '#222244', '#08080f', '#7df9ff'],
    plats: [
      [0.1, 120, 'hi'], [0.2, 130, 'lo'], [0.31, 120, 'hi'],
      [0.43, 140, 'lo'], [0.54, 130, 'hi'], [0.65, 120, 'lo'], [0.76, 140, 'hi'],
      [0.87, 120, 'lo'], [0.96, 110, 'hi'],
    ],
    blocks: [[0.15, 46, 60], [0.59, 52, 56], [0.82, 50, 70]],
    hazards: [['lava', 0.37, 80, 0, 'dark'], ['lava', 0.49, 70, 0, 'dark'], ['lava', 0.705, 80, 0, 'dark'], ['lava', 0.92, 70, 0, 'dark']],
    portals: [0.25, 0.48, 0.78],
  };
  const bossLevel = { name: 'LE MÉTIER', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 135, 'hi']] };

  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };
  const aimLine = (g, e, locked, ax, aa, from) => {
    g.strokeStyle = B.DANGER; g.lineWidth = locked ? 2.5 : 1.5; g.globalAlpha = locked ? 0.9 : 0.5; if (!locked) g.setLineDash([6, 7]);
    g.beginPath(); g.moveTo(e.x, E.GY - from); g.lineTo(e.x + ax * 140, E.GY - from - aa * 140); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  };

  // Fragment d'ombre : tourne au-dessus de toi et lâche une goutte d'obscurité (vision réduite), annoncée par un éclat blanc.
  W.enemy('ombre', {
    def: { name: 'Fragment d’ombre', hp: 44, speed: 150, dmg: 1, cost: 2, from: 51, w: 30, h: 32, fly: true, coins: 4, score: 300, desc: 'Lâche une goutte d’obscurité : écarte-toi' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'drop') {
        if (e.stT > 0.6 && !e.shot) { e.shot = true; B.orb(e.x, e.alt, 0, -220, { r: 8, life: 3, fx: 'dark', skin: 'shard', source: e }); E.sfx('dart'); }
        if (e.stT > 0.9) { e.state = 'move'; e.dropT = 3.4; e.shot = false; }
        return;
      }
      api.fly(e, dt, api.inArena(P.x + Math.sin(e.t * 0.9) * 120, e.w), P.alt + 150 + Math.cos(e.t * 1.4) * 25, e.speed);
      if (e.inside && api.onScreen(e.x) && Math.abs(gap(api, e)) < 90 && cool(e, 'dropT', dt, 1.6)) { e.state = 'drop'; e.stT = 0; E.sfx('windup'); }
    },
    draw(g, e, clock) { art(e, 'ombre', e.state === 'drop' ? 'drop' : 'spin' + (Math.floor(e.t * 6) % 2))(g, clock); },
  });

  // Marcheur du vide : lourd ; ses yeux rougissent (0,7 s), puis il charge en ligne droite. Saute par-dessus.
  W.enemy('marcheur', {
    def: { name: 'Marcheur du vide', hp: 150, speed: 66, dmg: 1, cost: 3, from: 52, w: 40, h: 46, coins: 7, score: 420, heavy: true, desc: 'Ses yeux rougissent, puis il charge : saute par-dessus' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'wind') { if (e.stT > 0.7) { e.state = 'dash'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'dash') {
        e.x = api.inArena(e.x + e.facing * 420 * dt, e.w);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt, w: e.w, h: e.h })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.stT > 0.55) { e.state = 'move'; e.dashT = 3.6; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && api.onScreen(e.x) && e.alt < 4 && Math.abs(dx) < 300 && Math.abs(dx) > 60 && Math.abs(api.player.alt - e.alt) < 40 && cool(e, 'dashT', dt, 1.4)) {
        e.state = 'wind'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return;
      }
      api.walk(e, dt, 70);
    },
    draw(g, e, clock) { art(e, 'marcheur', e.state === 'wind' ? 'wind' : e.state === 'dash' ? 'dash' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  // Reflet : se place en miroir de toi, vise (la ligne se fige) puis tire un trait de vide.
  const BOLT = { aim: 0.8, lock: 0.5, speed: 400 };
  W.enemy('reflet', {
    def: { name: 'Reflet', hp: 56, speed: 110, dmg: 1, cost: 2, from: 51, w: 30, h: 44, coins: 5, score: 330, desc: 'Se place en miroir de toi et tire : la ligne se fige avant le tir' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player;
      if (e.state === 'aim') {
        if (!api.onScreen(e.x)) { e.state = 'move'; return; }
        if (e.stT < BOLT.lock) { const ax = P.x - e.x, aa = P.alt + 22 - (e.alt + 26), d = Math.hypot(ax, aa) || 1; e.ax = ax / d; e.aa = aa / d; e.facing = Math.sign(ax) || 1; }
        if (e.stT > BOLT.aim) { B.orb(e.x, e.alt + 26, e.ax * BOLT.speed, e.aa * BOLT.speed, { r: 7, life: 1.8, skin: 'shard', source: e }); E.sfx('laser'); e.state = 'shot'; e.stT = 0; }
        return;
      }
      if (e.state === 'shot') { if (e.stT > 0.4) { e.state = 'move'; e.shotT = 3.2; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const far = Math.hypot(gap(api, e), P.alt - e.alt);
      if (e.inside && api.onScreen(e.x) && far > 140 && far < 460 && cool(e, 'shotT', dt, 1.8)) { e.state = 'aim'; e.stT = 0; E.sfx('windup'); return; }
      // Le miroir : symétrique du joueur autour d'un point entre eux (recalé si le joueur s'éloigne trop).
      if (e.anchor == null || Math.abs(P.x - e.anchor) > 320) e.anchor = P.x + (Math.sign(e.x - P.x) || 1) * 130;
      e.mirrorX = api.inArena(2 * e.anchor - P.x, e.w);
      api.walk(e, dt, 0, e.mirrorX - e.x);
    },
    draw(g, e, clock) {
      if (e.state === 'aim' && !e.dead) aimLine(g, e, e.stT >= BOLT.lock, e.ax || e.facing, e.aa || 0, e.alt + 26);
      art(e, 'reflet', e.state === 'aim' ? 'aim' : e.state === 'shot' ? 'shoot' : walking(e) ? 'walk' + (Math.floor(e.t * 5) % 2) : 'walk0')(g, clock);
    },
  });

  Object.assign(D.MINIBOSSES, {
    grandreflet: { name: 'Reflet parfait', base: 'reflet', hp: 1350, scale: 1.6, speed: 120, dmg: 2, coins: 200, score: 10000 },
    colossevide: { name: 'Colosse du vide', base: 'marcheur', hp: 1800, scale: 1.4, speed: 62, dmg: 2, coins: 220, score: 11000 },
  });

  // ───────────── La Trame du vide ─────────────
  function thread(x, tele) { B.strike(x, 50, tele, 0.3, B.DANGER, 200, false); const h = B.hz[B.hz.length - 1]; h.art = A.threadStrike; h.sfx = 'laser'; }
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Éventail de vide ; obscurcit à partir de la phase 2.
    (b, c) => { const from = 120, n = 4 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.18; B.orb(b.x, from, Math.cos(a) * 270, Math.sin(a) * 270, { r: 8, life: 4, fx: b.phase ? 'dark' : null, skin: 'shard' }); } E.sfx('laser'); },
    // 2. Fils : un sur le joueur, puis une rangée avec des trous qui se décalent.
    (b, c) => { thread(clampX(b.aimX), 0.9); const shift = Math.random() * 160; B.later(b, 0.7, () => { for (let x = shift + 30; x < width() - 20; x += 160) if (Math.abs(x - b.aimX) > 70) thread(x, 0.9); }); E.sfx('windup'); },
    // 3. (phase 2) Aspiration vers la Trame pendant 2,6 s et un Fragment d'ombre en renfort.
    (b, c) => { B.pull(b.x, 150 + 30 * b.phase, 2.6, b.def.col); c.summon('ombre', b.x - 100); LR.UI.banner('LE VIDE ASPIRE', 'Cours dans l’autre sens', '#7df9ff'); E.sfx('alarm'); },
    // 4. (phase 3) Deux rayons : au sol (saute), puis en hauteur (reste au sol).
    (b, c) => { B.beam(0, 34, 1, 0.3, B.DANGER); B.later(b, 1.5, () => B.beam(90, 150, 0.9, 0.3, B.DANGER)); E.sfx('alarm'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('trame', {
    size: [110, 150], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    track(b, c) { b.aimX = c.px; },
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'trame', poseOf(b, clock), x, E.GY - b.alt - 10 - Math.sin(clock * 1.5) * 6 + fade * 30, { phase: b.phase, scale: 1.7, flip: b.facing > 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - fade * 0.6 });
    },
  });

  W.add({
    id: 'neant', name: 'Abîme du Néant', from: 51, to: 60, level, bossLevel, boss: 'trame',
    enemies: ['ombre', 'marcheur', 'reflet'], minis: { 53: 'grandreflet', 58: 'colossevide' },
    // « Fil du vide » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 80, bass: [40, 36, 38, 35], ch: [[64, 67, 71], [60, 64, 67], [62, 66, 69], [59, 62, 66]], lead: 'sine',
      tune: [83, 0, 0, 0, 79, 0, 0, 0, 76, 0, 78, 0, 79, 0, 0, 0, 0, 0, 74, 0, 76, 0, 0, 0, 71, 0, 0, 0, 0, 0, 0, 0,
        79, 0, 0, 0, 83, 0, 0, 0, 86, 0, 84, 0, 83, 0, 0, 0, 81, 0, 79, 0, 78, 0, 76, 0, 74, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
