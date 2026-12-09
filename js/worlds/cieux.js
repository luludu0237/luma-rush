// Monde 10 (vagues 91 à 100) : les Cieux brisés. Îles flottantes et ruines célestes ; l'Archonte des cieux garde la vague 95,
// puis le Roi du Néant (événement existant de la vague 100) descend dans le ciel déchiré.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.CieuxArt;

  // Trois zones : les Îles, le Pont des nuées, le Sanctuaire (arène de l'Archonte).
  const level = {
    name: 'CIEUX BRISÉS', width: 2400, start: 0.06, art: A,
    pal: ['Cieux', '#3a6ab8', '#9abce8', '#eaf2fc', '#6a7a96', '#ffd34d'],
    plats: [
      [0.1, 130, 'hi'], [0.2, 140, 'lo'], [0.31, 120, 'hi'],
      [0.43, 140, 'lo'], [0.54, 130, 'hi'], [0.65, 120, 'lo'], [0.76, 140, 'hi'],
      [0.87, 120, 'lo'], [0.96, 110, 'hi'],
    ],
    blocks: [[0.15, 46, 60], [0.59, 52, 56], [0.82, 50, 70]],
    hazards: [['lava', 0.37, 80, 0, 'freeze'], ['lava', 0.705, 80, 0, 'freeze'], ['lava', 0.92, 70, 0, 'freeze']],
    portals: [0.25, 0.48, 0.78],
  };
  const bossLevel = { name: 'LE SANCTUAIRE', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 125, 'lo'], [0.85, 125, 'lo'], [0.5, 145, 'hi']] };

  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Harpie des vents : passe en rase-mottes ; elle monte, marque sa ligne de vol (0,5 s), puis traverse l'écran à ta hauteur.
  W.enemy('harpie', {
    def: { name: 'Harpie des vents', hp: 80, speed: 170, dmg: 1, cost: 2, from: 91, w: 36, h: 26, fly: true, coins: 5, score: 360, desc: 'Traverse l’écran à ta hauteur : sa ligne de vol est marquée' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'mark') { if (e.stT > 0.5) { e.state = 'sweep'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'sweep') {
        e.x = api.inArena(e.x + e.facing * 480 * dt, e.w); e.alt += (e.lane - e.alt) * Math.min(1, dt * 8);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt - e.h / 2, w: e.w, h: e.h })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.stT > 1 || Math.abs(e.x - e.endX) < 20) { e.state = 'move'; e.sweepT = 3.6; }
        return;
      }
      api.fly(e, dt, api.inArena(P.x - Math.sign(gap(api, e) || 1) * 240, e.w), P.alt + 170 + Math.sin(e.t) * 20, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'sweepT', dt, 1.5)) {
        e.state = 'mark'; e.stT = 0; e.facing = Math.sign(gap(api, e)) || 1; e.lane = P.alt + 20; e.endX = api.inArena(e.x + e.facing * 520, e.w); E.sfx('windup');
      }
    },
    draw(g, e, clock) {
      if (e.state === 'mark' && !e.dead) { g.strokeStyle = B.DANGER; g.lineWidth = 2; g.setLineDash([8, 6]); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(e.x, E.GY - e.lane); g.lineTo(e.endX, E.GY - e.lane); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      art(e, 'harpie', e.state === 'sweep' ? 'dive' : 'fly' + (Math.floor(e.t * 7) % 2))(g, clock);
    },
  });

  // Sentinelle céleste : immobile, elle appelle la foudre sur toi (colonne annoncée 0,9 s ; gel en phase de rage du monde).
  W.enemy('sentinelle', {
    def: { name: 'Sentinelle céleste', hp: 120, speed: 40, dmg: 1, cost: 3, from: 92, w: 28, h: 46, fixed: true, coins: 6, score: 420, desc: 'Appelle la foudre sur toi : la colonne est annoncée' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'cast') { if (e.stT > 1) { e.state = 'move'; e.castT = 3.8; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      if (e.inside && api.onScreen(e.x) && cool(e, 'castT', dt, 1.6)) { e.state = 'cast'; e.stT = 0; B.strike(api.inArena(api.player.x, 30), 46, 0.9, 0.3, '#ffd34d'); E.sfx('windup'); return; }
      api.walk(e, dt, 260);
    },
    draw(g, e, clock) { art(e, 'sentinelle', e.state === 'cast' ? 'cast' : 'idle' + (Math.floor(e.t * 2) % 2))(g, clock); },
  });

  // Gardien ailé : griffon de pierre ; il se cabre (0,7 s) puis fonce, ailes déployées. Saute par-dessus.
  W.enemy('griffon', {
    def: { name: 'Gardien ailé', hp: 190, speed: 80, dmg: 1, cost: 4, from: 93, w: 52, h: 36, heavy: true, coins: 8, score: 480, desc: 'Se cabre puis fonce : saute par-dessus' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'wind') { if (e.stT > 0.7) { e.state = 'dash'; e.stT = 0; E.sfx('dash'); } return; }
      if (e.state === 'dash') {
        e.x = api.inArena(e.x + e.facing * 470 * dt, e.w);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt, w: e.w, h: e.h })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.stT > 0.55) { e.state = 'move'; e.dashT = 3.4; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      const ready = cool(e, 'dashT', dt, 1.4); // le délai décompte toujours
      if (ready && e.inside && api.onScreen(e.x) && e.alt < 4 && Math.abs(dx) < 320 && Math.abs(dx) > 70 && Math.abs(api.player.alt - e.alt) < 40) {
        e.state = 'wind'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return;
      }
      api.walk(e, dt, 80);
    },
    draw(g, e, clock) { art(e, 'griffon', e.state === 'wind' ? 'wind' : e.state === 'dash' ? 'dash' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    grandeharpie: { name: 'Reine des tempêtes', base: 'harpie', hp: 2500, scale: 1.7, speed: 190, dmg: 2, coins: 310, score: 15500 },
    grandgriffon: { name: 'Griffon d’or', base: 'griffon', hp: 3000, scale: 1.4, speed: 90, dmg: 2, coins: 330, score: 16500 },
  });

  // ───────────── L'Archonte des cieux ─────────────
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Plumes de lumière en éventail.
    (b, c) => { const from = 150, n = 5 + b.phase, base = Math.atan2(c.pa - from, c.px - b.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.16; B.orb(b.x, from, Math.cos(a) * 300, Math.sin(a) * 300, { r: 7, life: 4, col: '#ffd34d' }); } E.sfx('laser'); },
    // 2. Colonnes de foudre : une sur le joueur, puis une rangée avec des trous décalés.
    (b, c) => { B.strike(clampX(c.px), 50, 0.9, 0.3, '#ffd34d'); const shift = Math.random() * 170; B.later(b, 0.8, () => { for (let x = shift + 30; x < width() - 20; x += 170) if (Math.abs(x - c.px) > 75) B.strike(x, 50, 0.9, 0.3, '#ffd34d'); }); E.sfx('windup'); },
    // 3. (phase 2) Bourrasque : le vent pousse vers le bord (aspiration vers un côté) et une harpie en renfort.
    (b, c) => { B.pull(c.px < width() / 2 ? width() : 0, 170, 2.6, '#ffffff'); c.summon('harpie', b.x); LR.UI.banner('BOURRASQUE', 'Résiste au vent', '#ffffff'); E.sfx('alarm'); },
    // 4. (phase 3) Jugement : piqué sur le joueur, puis sol gelé autour de l'impact.
    (b, c) => { b.swoop = { t: 0, from: b.x, fa: b.alt, tx: clampX(c.px), ta: 30 }; B.later(b, 0.7, () => B.zone(clampX(c.px), 140, 0.3, 1.6, '#9fe6ff', 'freeze')); LR.UI.banner('JUGEMENT', 'Écarte-toi du point d’impact', '#ffd34d'); E.sfx('alarm'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('archonte', {
    fly: true, size: [130, 130], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'archonte', poseOf(b, clock), x, E.GY - b.alt + fade * 40, { phase: b.phase, scale: 1.5, mid: true, flip: b.facing < 0, flash: b.hurt > 0 ? '#ffffff' : null, sy: 1 - fade * 0.6 });
    },
  });

  // Boss du monde à la vague 95 : la vague 100 reste celle du Roi du Néant.
  W.add({
    id: 'cieux', name: 'Cieux brisés', from: 91, to: 100, bossWave: 95, level, bossLevel, boss: 'archonte',
    enemies: ['harpie', 'sentinelle', 'griffon'], minis: { 93: 'grandeharpie', 98: 'grandgriffon' },
    // « Hauteurs » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 112, bass: [41, 45, 43, 38], ch: [[65, 69, 72], [69, 72, 76], [67, 71, 74], [62, 65, 69]], lead: 'triangle',
      tune: [77, 0, 81, 0, 84, 0, 0, 0, 83, 0, 81, 0, 79, 0, 0, 0, 81, 0, 79, 0, 77, 0, 76, 0, 74, 0, 0, 0, 76, 0, 0, 0,
        77, 0, 81, 0, 84, 0, 86, 0, 88, 0, 86, 0, 84, 0, 0, 0, 81, 0, 79, 0, 77, 0, 74, 0, 77, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
