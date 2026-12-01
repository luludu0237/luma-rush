// Monde 3 (vagues 21 à 30) : la Banquise du Titan. Sol glissant, eau glacée, stalactites ; Titan du givre.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.GlaceArt;

  // Trois zones : le Lac gelé (sol glissant), la Grotte aux stalactites, le Col du Titan.
  const level = {
    name: 'BANQUISE DU TITAN', width: 2400, start: 0.06, art: A,
    pal: ['Banquise', '#030816', '#10284e', '#4a7896', '#2e3a4c', '#7df9ff'],
    plats: [
      [0.11, 125, 'lo'], [0.2, 120, 'hi'], [0.32, 130, 'lo'],
      [0.44, 140, 'hi'], [0.55, 120, 'lo'], [0.66, 140, 'lo'], [0.77, 120, 'hi'],
      [0.88, 130, 'lo'], [0.96, 110, 'hi'],
    ],
    blocks: [[0.16, 46, 52], [0.61, 58, 60], [0.83, 50, 70]],
    slick: [[0.26, 260], [0.72, 200]],
    hazards: [['lava', 0.375, 80, 0, 'slow'], ['icicle', 0.48, 90, 0, 'slow'], ['icicle', 0.555, 80, 2, 'slow'], ['lava', 0.92, 70, 0, 'slow']],
    portals: [0.22, 0.5, 0.79],
  };
  const bossLevel = { name: 'COL DU TITAN', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 135, 'hi']], slick: [[0.5, 220]] };

  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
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

  // Givrelin : se ramasse, bondit sur le joueur et libère un souffle de givre à l'atterrissage.
  W.enemy('givrelin', {
    def: { name: 'Givrelin', hp: 25, speed: 130, dmg: 1, cost: 1, from: 21, w: 32, h: 32, coins: 2, score: 150, desc: 'Bondit sur toi et ralentit à l’atterrissage' },
    // États propres (« hop », « hopping », « hopland ») : « crouch » et « jump » servent déjà au moteur pour monter sur les plateformes.
    ai(e, dt, api) {
      api.physics(e, dt);
      e.touchFx = e.state === 'hopping' || e.state === 'hopland' ? 'slow' : null; // glacé pendant son bond et sa réception
      if (e.state === 'hopland') { if (e.stT > 0.4) { e.state = 'move'; } return; }
      if (e.state === 'hopping') {
        if (!e.leap) { e.state = 'hopland'; e.stT = 0; e.hopT = 2.4; E.sfx('land'); E.emit(e.x, E.GY - e.alt, 12, { c: '#bfeaff', sp: 180, life: 0.4, size: 6 }); const P = api.player; if (Math.hypot(P.x - e.x, P.alt - e.alt) < 56) api.hurt(1, 'slow', e); }
        return;
      }
      if (e.leap) return;
      if (e.state === 'hop') { if (e.stT > 0.45) { e.state = 'hopping'; api.leap(e, e.aimX, e.aimAlt, Math.max(e.alt, e.aimAlt) + 90); E.sfx('jump'); } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e), P = api.player;
      if (e.inside && Math.abs(dx) < 220 && Math.abs(dx) > 40 && near(api, e, 70) && cool(e, 'hopT', dt, 1)) { e.state = 'hop'; e.stT = 0; e.aimX = api.inArena(P.x, e.w / 2); e.aimAlt = P.onGround ? P.alt : e.alt; return; }
      api.walk(e, dt, 50);
    },
    draw(g, e, clock) { art(e, 'givrelin', e.state === 'hop' ? 'crouch' : e.leap ? 'jump' : 'idle' + (Math.floor(e.t * 4) % 2))(g, clock); },
  });

  // Ours de gel : lent, encaisse ; lève la patte (0,7 s) puis frappe fort devant lui.
  W.enemy('ours', {
    def: { name: 'Ours de gel', hp: 105, speed: 70, dmg: 1, cost: 3, from: 22, w: 60, h: 40, coins: 6, score: 340, heavy: true, desc: 'Lève la patte puis frappe fort : recule' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'wind') { if (e.stT > 0.7) { e.state = 'swipe'; e.stT = 0; E.sfx('smash'); if (api.strike({ x: e.facing > 0 ? e.x : e.x - 85, y: e.alt, w: 85, h: 60 })) api.hurt(2, null, e); } return; }
      if (e.state === 'swipe') { if (e.stT > 0.4) { e.state = 'move'; e.swipeT = 2.6; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && Math.abs(dx) < 95 && near(api, e, 50) && cool(e, 'swipeT', dt, 0.8)) { e.state = 'wind'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return; }
      api.walk(e, dt, 50);
    },
    draw(g, e, clock) { art(e, 'ours', e.state === 'wind' ? 'wind' : e.state === 'swipe' ? 'swipe' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  // Éclat flottant : tourne autour du joueur et tire un éventail de trois éclats (annoncé 0,7 s).
  W.enemy('eclat', {
    def: { name: 'Éclat flottant', hp: 22, speed: 140, dmg: 1, cost: 2, from: 21, w: 30, h: 32, fly: true, coins: 3, score: 180, desc: 'Tire trois éclats de glace en éventail' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'charge') {
        if (e.stT > 0.7) {
          const ax = P.x - e.x, aa = P.alt + 22 - e.alt, base = Math.atan2(aa, ax);
          for (const k of [-0.22, 0, 0.22]) B.orb(e.x, e.alt, Math.cos(base + k) * 260, Math.sin(base + k) * 260, { r: 7, life: 3, fx: 'slow', skin: 'shard', source: e });
          e.state = 'move'; e.shotT = 3.6; E.sfx('dart');
        }
        return;
      }
      api.fly(e, dt, api.inArena(P.x + Math.cos(e.t * 0.7) * 170, e.w), P.alt + 120 + Math.sin(e.t * 1.3) * 30, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'shotT', dt, 2)) { e.state = 'charge'; e.stT = 0; E.sfx('windup'); }
    },
    draw(g, e, clock) { art(e, 'eclat', e.state === 'charge' ? 'charge' : 'spin' + (Math.floor(e.t * 6) % 2))(g, clock); },
  });

  // Lancier de glace : garde ses distances, vise (la ligne se fige) puis lance un javelot qui gèle.
  const SPEAR = { aim: 0.8, lock: 0.5, speed: 420 };
  W.enemy('lancier', {
    def: { name: 'Lancier de glace', hp: 40, speed: 90, dmg: 1, cost: 2, from: 23, w: 34, h: 42, coins: 4, score: 260, desc: 'Vise puis lance un javelot qui gèle' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap) return;
      const P = api.player, dx = gap(api, e);
      if (e.state === 'aim') {
        if (!api.onScreen(e.x)) { e.state = 'move'; return; }
        if (e.stT < SPEAR.lock) { const ax = P.x - e.x, aa = P.alt + 22 - (e.alt + 30), d = Math.hypot(ax, aa) || 1; e.ax = ax / d; e.aa = aa / d; e.facing = Math.sign(ax) || 1; }
        if (e.stT > SPEAR.aim) { B.orb(e.x, e.alt + 30, e.ax * SPEAR.speed, e.aa * SPEAR.speed, { r: 7, life: 1.6, fx: 'freeze', skin: 'spear', source: e }); E.sfx('dart'); e.state = 'thrown'; e.stT = 0; }
        return;
      }
      if (e.state === 'thrown') { if (e.stT > 0.4) { e.state = 'move'; e.throwT = 3.4; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const far = Math.hypot(dx, P.alt - e.alt);
      if (e.inside && api.onScreen(e.x) && far > 140 && far < 440 && !api.pinned() && cool(e, 'throwT', dt, 1.8)) { e.state = 'aim'; e.stT = 0; E.sfx('windup'); return; }
      api.walk(e, dt, 230);
    },
    draw(g, e, clock) {
      if (e.state === 'aim' && !e.dead) aimLine(g, e, e.stT >= SPEAR.lock, e.ax || e.facing, e.aa || 0, e.alt + 30);
      art(e, 'lancier', e.state === 'aim' ? 'aim' : e.state === 'thrown' ? 'throw' : walking(e) ? 'walk' + (Math.floor(e.t * 5) % 2) : 'walk0')(g, clock);
    },
  });

  Object.assign(D.MINIBOSSES, {
    reigivre: { name: 'Roi des Givrelins', base: 'givrelin', hp: 650, scale: 1.9, speed: 110, dmg: 2, coins: 120, score: 6000 },
    grandours: { name: 'Grand Ours blanc', base: 'ours', hp: 1050, scale: 1.4, speed: 64, dmg: 2, coins: 140, score: 7000 },
  });

  // ───────────── Titan du givre ─────────────
  function icicle(x, tele) { B.strike(x, 60, tele, 0.3, B.DANGER, 160, false); const h = B.hz[B.hz.length - 1]; h.fx = 'slow'; h.art = A.icicleStrike; h.sfx = 'smash'; }
  const width = () => Math.max(E.VW, B.span);
  const attacks = [
    // 1. Souffle glacé : éventail d'éclats vers le joueur.
    (b, c) => { const from = 100, n = 4 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.17; B.orb(b.x, from, Math.cos(a) * 280, Math.sin(a) * 280, { r: 8, life: 4, fx: 'slow', skin: 'shard' }); } E.sfx('dart'); },
    // 2. Chute de stalactites : une sur le joueur, d'autres autour, avec des trous entre elles.
    (b, c) => { const w = width(), shift = Math.random() * 180; icicle(Math.max(30, Math.min(w - 30, b.aimX)), 1); for (let x = shift + 40; x < w - 30; x += 180) if (Math.abs(x - b.aimX) > 90) icicle(x, 1.1); E.sfx('creak'); },
    // 3. (phase 2) Onde de givre à sauter, et un Givrelin en renfort.
    (b, c) => { for (const d of [-1, 1]) { B.wave(b.x, d, 300, 30, B.DANGER, false); B.hz[B.hz.length - 1].fx = 'slow'; } c.summon('givrelin', b.x - 90); E.sfx('quake'); E.shake(8, 0.35); },
    // 4. (phase 3) Blizzard : trois rangées d'éclats depuis un bord, une rangée laissée libre (sauter ou rester au sol).
    (b, c) => {
      const from = Math.random() < 0.5 ? -1 : 1, x = from < 0 ? 10 : width() - 10, free = Math.floor(Math.random() * 3);
      [14, 74, 134].forEach((alt, i) => { if (i !== free) B.orb(x, alt, -from * 300, 0, { r: 9, life: 4, fx: 'slow', skin: 'shard' }); });
      E.sfx('alarm');
    },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('titan', {
    size: [130, 150], attacks, pref: ['any', 'any', 'near', 'any'], minPhase: [0, 0, 1, 2],
    track(b, c) { b.aimX = c.px; },
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'titan', poseOf(b, clock), x, E.GY - b.alt + 8 + sink * 40, { phase: b.phase, scale: 1.7, flip: b.facing > 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - sink * 0.5 });
    },
  });

  W.add({
    id: 'glace', name: 'Banquise du Titan', from: 21, to: 30, level, bossLevel, boss: 'titan',
    enemies: ['givrelin', 'ours', 'eclat', 'lancier'], minis: { 23: 'reigivre', 28: 'grandours' },
    // « Aurore » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 88, bass: [45, 43, 41, 40], ch: [[69, 72, 76], [67, 71, 74], [65, 69, 72], [64, 67, 71]], lead: 'triangle',
      tune: [81, 0, 0, 0, 79, 0, 76, 0, 77, 0, 0, 0, 74, 0, 0, 0, 76, 0, 0, 79, 81, 0, 84, 0, 83, 0, 0, 0, 79, 0, 0, 0,
        81, 0, 0, 0, 84, 0, 83, 0, 81, 0, 79, 0, 77, 0, 0, 0, 76, 0, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
