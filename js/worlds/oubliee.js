// Monde 11 (vagues 101 à 150, mode EXTRÊME) : la Dimension oubliée. Espaces instables, énergie du néant ; L'Oublié, boss majeur du monde,
// se réveille à la vague 125. Les boss du mode EXTRÊME (vagues paires) et la finale de la vague 150 ne changent pas : ils combattent ici.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.OublieeArt;

  // Trois zones : les Éclats, le Couloir instable, le Point zéro (arène de L'Oublié et des boss de l'EXTRÊME).
  const level = {
    name: 'DIMENSION OUBLIÉE', width: 2400, start: 0.06, art: A,
    pal: ['Oubliée', '#000000', '#140426', '#380a5c', '#0c0214', '#ff5df0'],
    plats: [
      [0.11, 120, 'hi'], [0.21, 130, 'lo'], [0.32, 120, 'hi'],
      [0.43, 140, 'lo'], [0.54, 130, 'hi'], [0.65, 120, 'lo'], [0.76, 140, 'hi'],
      [0.87, 120, 'lo'], [0.96, 110, 'hi'],
    ],
    blocks: [[0.16, 46, 60], [0.6, 52, 56], [0.83, 50, 70]],
    hazards: [['lava', 0.37, 80, 0, 'dark'], ['lava', 0.49, 70, 0, 'disturb'], ['lava', 0.705, 80, 0, 'dark'], ['lava', 0.92, 70, 0, 'disturb']],
    portals: [0.25, 0.48, 0.78],
  };
  const bossLevel = { name: 'LE POINT ZÉRO', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 140, 'hi']] };

  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };

  // Fragment dimensionnel : se découpe, sa destination (au-dessus de toi) est marquée 0,6 s, puis il retombe en éclat.
  W.enemy('fragment', {
    def: { name: 'Fragment dimensionnel', hp: 100, speed: 140, dmg: 1, cost: 2, from: 101, w: 26, h: 32, fly: true, coins: 5, score: 380, desc: 'Se téléporte au-dessus de toi puis retombe : la destination est marquée' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'blink') {
        if (e.stT > 0.6) { e.x = e.toX; e.alt = P.alt + 170; e.state = 'fall'; e.stT = 0; E.sfx('dash'); }
        return;
      }
      if (e.state === 'fall') {
        e.alt = Math.max(10, e.alt - 520 * dt);
        if (api.strike({ x: e.x - e.w / 2, y: e.alt - e.h / 2, w: e.w, h: e.h })) { api.hurt(1, null, e); e.stT = 9; }
        if (e.alt <= 10 || e.stT > 1) { e.state = 'move'; e.blinkT = 3.6; }
        return;
      }
      api.fly(e, dt, api.inArena(P.x + Math.sin(e.t * 0.9) * 220, e.w), P.alt + 160, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'blinkT', dt, 1.4)) { e.state = 'blink'; e.stT = 0; e.toX = api.inArena(P.x, e.w); E.sfx('windup'); }
    },
    draw(g, e, clock) {
      if (e.state === 'blink' && !e.dead) { const y = E.GY - 6; g.strokeStyle = B.DANGER; g.lineWidth = 2; g.globalAlpha = 0.5 + 0.4 * Math.abs(Math.sin(e.stT * 18)); g.strokeRect(e.toX - 16, y - 200, 32, 200); g.globalAlpha = 1; }
      art(e, 'fragment', e.state === 'blink' ? 'blink' : 'spin' + (Math.floor(e.t * 6) % 2))(g, clock);
    },
  });

  // Rôdeur du néant : ouvre un petit vortex qui t'attire pendant 1,8 s (sa gueule s'ouvre avant) ; éloigne-toi.
  W.enemy('rodeur', {
    def: { name: 'Rôdeur du néant', hp: 210, speed: 70, dmg: 1, cost: 3, from: 101, w: 46, h: 32, heavy: true, coins: 7, score: 460, desc: 'Ouvre un vortex qui t’attire : cours dans l’autre sens' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'pull') { if (e.stT > 2.2) { e.state = 'move'; e.pullT = 4.6; } return; }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      const ready = cool(e, 'pullT', dt, 2); // le délai décompte toujours
      if (ready && e.inside && api.onScreen(e.x) && Math.abs(dx) < 360 && Math.abs(dx) > 90) { e.state = 'pull'; e.stT = 0; e.facing = Math.sign(dx) || 1; B.pull(e.x, 110, 1.8, '#ff5df0'); E.sfx('growl'); return; }
      api.walk(e, dt, 150);
    },
    draw(g, e, clock) { art(e, 'rodeur', e.state === 'pull' ? 'pull' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  // Prisme oublié : tourne autour de toi, son œil rougit (0,8 s) puis il tire trois éclats en éventail.
  W.enemy('prisme', {
    def: { name: 'Prisme oublié', hp: 100, speed: 120, dmg: 1, cost: 2, from: 101, w: 32, h: 32, fly: true, coins: 5, score: 380, desc: 'Son œil rougit puis il tire trois éclats : passe entre eux' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'charge') {
        if (e.stT > 0.8 && !e.shot) { e.shot = true; const base = Math.atan2(P.alt + 22 - e.alt, P.x - e.x); for (let i = -1; i <= 1; i++) B.orb(e.x, e.alt, Math.cos(base + i * 0.28) * 280, Math.sin(base + i * 0.28) * 280, { r: 7, life: 2.4, col: '#ff5df0', source: e }); E.sfx('laser'); }
        if (e.stT > 1.1) { e.state = 'move'; e.shotT = 3.6; e.shot = false; }
        return;
      }
      api.fly(e, dt, api.inArena(P.x + Math.cos(e.t * 0.6) * 230, e.w), P.alt + 140 + Math.sin(e.t * 1.1) * 30, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'shotT', dt, 1.8)) { e.state = 'charge'; e.stT = 0; E.sfx('windup'); }
    },
    draw(g, e, clock) { art(e, 'prisme', e.state === 'charge' ? 'charge' : 'float' + (Math.floor(e.t * 4) % 2))(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    grandfragment: { name: 'Cœur fracturé', base: 'fragment', hp: 3400, scale: 1.8, speed: 160, dmg: 2, coins: 360, score: 18000 },
    grandrodeur: { name: 'Dévoreur d’étoiles', base: 'rodeur', hp: 4200, scale: 1.5, speed: 80, dmg: 2, coins: 400, score: 20000 },
  });

  // ───────────── L'Oublié (vague 125) ─────────────
  const width = () => Math.max(E.VW, B.span);
  const clampX = x => Math.max(30, Math.min(width() - 30, x));
  const attacks = [
    // 1. Anneau d'éclats : un cercle d'orbes qui part de l'Oublié, avec un trou orienté vers le joueur (passe par le trou).
    (b, c) => { const n = 12 + b.phase * 4, hole = Math.atan2(c.pa - b.alt, c.px - b.x); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - hole), Math.cos(a - hole))) < 0.45) continue; B.orb(b.x, b.alt, Math.cos(a) * 220, Math.sin(a) * 220, { r: 8, life: 4, col: '#ff5df0' }); } E.sfx('laser'); },
    // 2. Effacement : trois bandes verticales annoncées, puis le sol s'efface (obscurité) ; la dernière suit le joueur.
    (b, c) => { const xs = [clampX(c.px - 220), clampX(c.px + 220), clampX(c.px)]; xs.forEach((x, i) => B.later(b, i * 0.35, () => { B.strike(x, 64, 0.9, 0.35, '#7df9ff'); const h = B.hz[B.hz.length - 1]; if (h) h.fx = 'dark'; })); E.sfx('windup'); },
    // 3. (phase 2) Singularité : forte aspiration vers l'Oublié et un Rôdeur du néant en renfort.
    (b, c) => { B.pull(b.x, 190 + 40 * b.phase, 2.8, '#ff5df0'); c.summon('rodeur', b.x + (c.px < b.x ? -140 : 140)); LR.UI.banner('SINGULARITÉ', 'Cours dans l’autre sens', '#ff5df0'); E.sfx('alarm'); },
    // 4. (phase 3) Dimension renversée : deux rayons successifs (au sol, puis en hauteur) et commandes perturbées au contact du vide.
    (b, c) => { B.beam(0, 34, 1, 0.35, B.DANGER); B.later(b, 1.5, () => B.beam(90, 160, 0.9, 0.35, B.DANGER)); B.zone(clampX(b.x), 120, 0.4, 2.2, '#c79bff', 'disturb'); LR.UI.banner('DIMENSION RENVERSÉE', 'Saute, puis reste au sol', '#7df9ff'); E.sfx('alarm'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  W.boss('oublie', {
    fly: true, size: [150, 150], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const fade = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      A.draw(g, 'oublie', poseOf(b, clock), x, E.GY - b.alt + Math.sin(clock * 1.4) * 6, { phase: b.phase, scale: 1.5, mid: true, flip: b.facing < 0, flash: b.hurt > 0 ? '#ffffff' : null, sx: 1 + fade * 0.4, sy: 1 - fade * 0.8 });
    },
  });

  W.add({
    id: 'oubliee', name: 'Dimension oubliée', from: 101, to: 150, bossWave: 125, level, bossLevel, boss: 'oublie',
    enemies: ['fragment', 'rodeur', 'prisme'], minis: { 113: 'grandfragment', 137: 'grandrodeur' },
    // « Nulle part » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    // Jouée pendant le combat contre L'Oublié (vague 125) ; sur les autres vagues 101-150, la musique du mode EXTRÊME (4.8) reste.
    music: { bpm: 100, bass: [36, 39, 34, 37], ch: [[60, 63, 67], [63, 66, 70], [58, 62, 65], [61, 64, 68]], lead: 'square',
      tune: [72, 0, 0, 75, 0, 0, 79, 0, 78, 0, 0, 0, 75, 0, 72, 0, 70, 0, 0, 74, 0, 0, 77, 0, 75, 0, 0, 0, 70, 0, 0, 0,
        72, 0, 75, 0, 79, 0, 82, 0, 84, 0, 82, 0, 79, 0, 0, 0, 78, 0, 75, 0, 72, 0, 70, 0, 72, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
