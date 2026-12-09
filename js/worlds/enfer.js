// Monde 7 (vagues 61 à 70) : l'Enfer ardent. Lave qui brûle, démons de braise, forteresse d'obsidienne ; le Seigneur des cendres garde la porte.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.EnferArt;

  // Trois zones : les Coulées, le Pont de chaînes, la Forteresse (arène du Seigneur).
  const level = {
    name: 'ENFER ARDENT', width: 2400, start: 0.06, art: A,
    pal: ['Enfer', '#120200', '#4a0c02', '#b8400e', '#2a0a04', '#ff6a1f'],
    plats: [
      [0.11, 130, 'lo'], [0.21, 120, 'hi'], [0.32, 140, 'lo'],
      [0.44, 130, 'hi'], [0.55, 120, 'lo'], [0.66, 140, 'hi'], [0.77, 120, 'lo'],
      [0.88, 130, 'hi'], [0.96, 110, 'lo'],
    ],
    blocks: [[0.16, 48, 58], [0.6, 56, 64], [0.83, 52, 66]],
    hazards: [['lava', 0.27, 80, 0, 'burn'], ['lava', 0.495, 70, 0, 'burn'], ['lava', 0.715, 80, 0, 'burn'], ['lava', 0.925, 70, 0, 'burn']],
    portals: [0.23, 0.52, 0.81],
  };
  const bossLevel = { name: 'LA FORTERESSE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 140, 'hi']] };

  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Diablotin de braise : tourne au-dessus de toi, sa trajectoire de piqué s'affiche 0,6 s, puis il plonge en diagonale.
  const DIVE = { tele: 0.6, speed: 460 };
  W.enemy('diablotin', {
    def: { name: 'Diablotin de braise', hp: 52, speed: 160, dmg: 1, cost: 2, from: 61, w: 30, h: 28, fly: true, coins: 4, score: 320, desc: 'Plonge sur toi : sa trajectoire s’affiche avant' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'aim') { if (e.stT > DIVE.tele) { e.state = 'dive'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'dive') {
        const d = Math.hypot(e.tx - e.x, e.ta - e.alt) || 1;
        e.x = api.inArena(e.x + ((e.tx - e.x) / d) * DIVE.speed * dt, e.w); e.alt = Math.max(10, e.alt + ((e.ta - e.alt) / d) * DIVE.speed * dt);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt - e.h / 2, w: e.w, h: e.h })) { api.hurt(1, 'burn', e); e.stT = 9; }
        if (d < 12 || e.stT > 1.2) { e.state = 'move'; e.diveT = 3.4; }
        return;
      }
      api.fly(e, dt, api.inArena(P.x + Math.sin(e.t * 0.8) * 170, e.w), P.alt + 150 + Math.cos(e.t * 1.3) * 20, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'diveT', dt, 1.6)) { e.state = 'aim'; e.stT = 0; e.tx = P.x; e.ta = P.alt + 16; E.sfx('windup'); }
    },
    draw(g, e, clock) {
      if (e.state === 'aim' && !e.dead) { g.strokeStyle = B.DANGER; g.lineWidth = 2; g.setLineDash([6, 6]); g.globalAlpha = 0.5 + 0.4 * Math.abs(Math.sin(e.stT * 16)); g.beginPath(); g.moveTo(e.x, E.GY - e.alt); g.lineTo(e.tx, E.GY - e.ta); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      art(e, 'diablotin', e.state === 'dive' ? 'dive' : 'fly' + (Math.floor(e.t * 8) % 2))(g, clock);
    },
  });

  // Cracheur de magma : sa gorge s'illumine, puis une bombe de lave tombe là où tu étais (zone rouge annoncée 0,9 s).
  W.enemy('cracheur', {
    def: { name: 'Cracheur de magma', hp: 110, speed: 58, dmg: 1, cost: 3, from: 62, w: 44, h: 30, heavy: true, coins: 6, score: 400, desc: 'Fait pleuvoir de la lave là où tu te tiens : bouge' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'spit') {
        if (e.stT > 0.4 && !e.spat) { e.spat = true; B.zone(api.inArena(e.aimX, 40), 80, 0.9, 0.4, '#ff6a1f'); E.sfx('dart'); }
        if (e.stT > 0.8) { e.state = 'move'; e.spitT = 4; e.spat = false; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 380 && cool(e, 'spitT', dt, 1.8)) { e.state = 'spit'; e.stT = 0; e.aimX = api.player.x; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return; }
      api.walk(e, dt, 90);
    },
    draw(g, e, clock) { art(e, 'cracheur', e.state === 'spit' ? 'spit' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  // Garde de la forteresse : solide, il lève son bouclier (0,7 s) puis donne un coup de bouclier qui repousse. Saute ou recule.
  W.enemy('garde', {
    def: { name: 'Garde de la forteresse', hp: 150, speed: 62, dmg: 1, cost: 3, from: 63, w: 36, h: 46, heavy: true, coins: 7, score: 440, desc: 'Lève son bouclier puis frappe : saute ou recule' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'wind') { if (e.stT > 0.7) { e.state = 'bash'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'bash') {
        e.x = api.inArena(e.x + e.facing * 300 * dt, e.w);
        if (api.strike({ x: e.x - e.w / 2 + e.facing * 10, y: e.alt, w: e.w, h: e.h * 0.8 })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.stT > 0.35) { e.state = 'move'; e.bashT = 3.2; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 140 && near(api, e, 40) && cool(e, 'bashT', dt, 1)) { e.state = 'wind'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('windup'); return; }
      api.walk(e, dt, 40);
    },
    draw(g, e, clock) { art(e, 'garde', e.state === 'wind' || e.state === 'bash' ? 'bash' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    grandiablotin: { name: 'Prince des braises', base: 'diablotin', hp: 1900, scale: 1.7, speed: 190, dmg: 2, coins: 230, score: 11500 },
    gardeforte: { name: 'Gardien de la porte', base: 'garde', hp: 2300, scale: 1.5, speed: 60, dmg: 2, coins: 250, score: 12500 },
  });

  // ───────────── Le Seigneur des cendres ─────────────
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Gerbe de feu en éventail vers le joueur (brûlure).
    (b, c) => { const from = 110, n = 3 + b.phase * 2, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.2; B.orb(b.x, from, Math.cos(a) * 280, Math.sin(a) * 280, { r: 9, life: 4, fx: 'burn', col: '#ff6a1f' }); } E.sfx('laser'); },
    // 2. Pluie de météores : trois points d'impact annoncés, dont un sur le joueur.
    (b, c) => { const xs = [c.px, c.px + 170, c.px - 170].map(clampX); xs.forEach((x, i) => B.later(b, i * 0.25, () => B.strike(x, 60, 0.9, 0.35, '#ff6a1f'))); E.sfx('windup'); },
    // 3. (phase 2) La lave monte : rayon au ras du sol (saute), et deux diablotins en renfort.
    (b, c) => { B.beam(0, 30, 1.1, 0.5, '#ff6a1f'); c.summon('diablotin', b.x - 90); LR.UI.banner('LA LAVE MONTE', 'Saute au bon moment', '#ff6a1f'); E.sfx('alarm'); },
    // 4. (phase 3) Charge enflammée d'un bout à l'autre de l'arène, annoncée par le grondement.
    (b, c) => { b.charge = { t: 0, dir: Math.sign(c.px - b.x) || 1 }; B.zone(clampX(b.x), 80, 0.6, 2.4, '#ff6a1f', 'burn'); LR.UI.banner('CHARGE DE CENDRES', 'Saute par-dessus', '#ffb13e'); E.sfx('growl'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('seigneur', {
    size: [120, 150], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'seigneur', poseOf(b, clock), x, E.GY - b.alt + fade * 30, { phase: b.phase, scale: 1.6, flip: b.facing < 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - fade * 0.6 });
    },
  });

  W.add({
    id: 'enfer', name: 'Enfer ardent', from: 61, to: 70, level, bossLevel, boss: 'seigneur',
    enemies: ['diablotin', 'cracheur', 'garde'], minis: { 63: 'grandiablotin', 68: 'gardeforte' },
    // « Forge rouge » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 132, bass: [40, 40, 43, 38], ch: [[64, 67, 71], [64, 67, 70], [67, 70, 74], [62, 66, 69]], lead: 'sawtooth',
      tune: [76, 0, 76, 79, 0, 76, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 79, 0, 79, 81, 0, 79, 77, 0, 76, 0, 74, 0, 72, 0, 0, 0,
        76, 0, 79, 0, 83, 0, 81, 0, 79, 0, 76, 0, 74, 0, 0, 0, 72, 0, 74, 0, 76, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
