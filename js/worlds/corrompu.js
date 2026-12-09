// Monde 5 (vagues 41 à 50) : la Faille corrompue. Flaques qui empoisonnent, ennemis qui se téléportent ; à la vague 50, le Néant s'éveille.
(function (LR) {
  'use strict';
  const D = LR.D, E = LR.E, B = LR.B, W = LR.Worlds, A = LR.CorrompuArt;

  // Trois zones : les Ruines glitchées, le Pont brisé, le Seuil (arène du Néant).
  const level = {
    name: 'FAILLE CORROMPUE', width: 2400, start: 0.06, art: A,
    pal: ['Faille', '#05010a', '#22103a', '#52205e', '#1c0e26', '#ff3e8a'],
    plats: [
      [0.12, 130, 'lo'], [0.22, 120, 'hi'], [0.33, 130, 'lo'],
      [0.45, 140, 'hi'], [0.56, 120, 'lo'], [0.67, 140, 'lo'], [0.78, 120, 'hi'],
      [0.89, 130, 'lo'], [0.97, 110, 'hi'],
    ],
    blocks: [[0.17, 46, 56], [0.62, 58, 62], [0.84, 50, 66]],
    hazards: [['lava', 0.39, 80, 0, 'poison'], ['lava', 0.505, 70, 0, 'poison'], ['lava', 0.93, 70, 0, 'poison']],
    portals: [0.24, 0.51, 0.8],
  };
  const bossLevel = { name: 'LE SEUIL', width: 0, start: 0.2, art: A, pal: level.pal, plats: [[0.15, 120, 'lo'], [0.85, 120, 'lo'], [0.5, 135, 'hi']] };

  const near = (api, e, dy) => Math.abs(api.player.alt - e.alt) < dy;
  const gap = (api, e) => api.player.x - e.x;
  const cool = (e, key, dt, first) => (e[key] = (e[key] == null ? first : e[key]) - dt) <= 0;
  const walking = e => e.walking && !e.leap;
  const art = (e, id, pose, o = {}) => {
    const y = E.GY - e.alt + (e.def.fly ? 0 : 2), dead = e.dead ? Math.min(1, e.deadT / 0.45) : 0;
    return g => A.draw(g, id, pose, e.x, y, Object.assign({ flip: e.facing < 0, flash: e.hitT > 0 ? '#ffffff' : null, mid: !!e.def.fly, scale: A.S * e.sc }, o,
      dead ? { sx: 1 + dead * 0.4, sy: 1 - dead * 0.65 } : null));
  };
  const BLINK = { tele: 0.6, range: 260 };

  // Glitchling : se découpe, sa destination est marquée 0,6 s (losange rouge), puis il réapparaît à côté de toi.
  W.enemy('glitch', {
    def: { name: 'Glitchling', hp: 48, speed: 80, dmg: 1, cost: 1, from: 41, w: 32, h: 32, coins: 3, score: 260, desc: 'Se téléporte à côté de toi : sa destination est marquée' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'blink') {
        if (e.stT > BLINK.tele) { e.x = e.toX; e.alt = 0; e.state = 'move'; e.blinkT = 3.2; E.sfx('dash'); E.emit(e.x, E.GY - 16, 10, { c: '#ff3e8a', sp: 160, life: 0.35, size: 5 }); }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e), P = api.player;
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) > 120 && Math.abs(dx) < BLINK.range && P.onGround && cool(e, 'blinkT', dt, 0.8)) {
        e.state = 'blink'; e.stT = 0; e.toX = api.inArena(P.x - Math.sign(dx) * 70, e.w); E.sfx('windup'); return; // derrière lui, jamais dessus
      }
      api.walk(e, dt, 40);
    },
    draw(g, e, clock) {
      if (e.state === 'blink' && !e.dead) { // destination annoncée
        const y = E.GY - 18; g.strokeStyle = '#ff2e4c'; g.lineWidth = 2; g.globalAlpha = 0.5 + 0.4 * Math.abs(Math.sin(e.stT * 18));
        g.beginPath(); g.moveTo(e.toX, y - 16); g.lineTo(e.toX + 14, y); g.lineTo(e.toX, y + 16); g.lineTo(e.toX - 14, y); g.closePath(); g.stroke(); g.globalAlpha = 1;
      }
      art(e, 'glitch', e.state === 'blink' ? 'blink' : 'idle' + (Math.floor(e.t * 4) % 2))(g, clock);
    },
  });

  // Rongeur de code : lent et solide ; crache une flaque de corruption annoncée (poison) devant lui.
  W.enemy('rongeur', {
    def: { name: 'Rongeur de code', hp: 130, speed: 64, dmg: 1, cost: 3, from: 42, w: 62, h: 36, coins: 6, score: 380, heavy: true, desc: 'Crache une flaque qui empoisonne : ne reste pas dedans' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.state === 'spit') {
        if (e.stT > 0.6 && !e.spat) { e.spat = true; B.zone(api.inArena(e.x + e.facing * 90, 40), 90, 0.5, 3, '#ff3e8a', 'poison'); E.sfx('dart'); }
        if (e.stT > 0.9) { e.state = 'move'; e.spitT = 4; e.spat = false; }
        return;
      }
      if (api.perch(e, dt)) return;
      api.dropDown(e);
      const dx = gap(api, e);
      if (e.inside && api.onScreen(e.x) && Math.abs(dx) < 220 && near(api, e, 80) && cool(e, 'spitT', dt, 1.5)) { e.state = 'spit'; e.stT = 0; e.facing = Math.sign(dx) || 1; E.sfx('growl'); return; }
      api.walk(e, dt, 60);
    },
    draw(g, e, clock) { art(e, 'rongeur', e.state === 'spit' ? 'spit' : walking(e) ? 'walk' + (Math.floor(e.t * 3) % 2) : 'walk0')(g, clock); },
  });

  // Œil corrompu : plane, puis tire un rayon horizontal à ta hauteur, annoncé 0,8 s (sauter ou descendre l'évite).
  W.enemy('oeil', {
    def: { name: 'Œil corrompu', hp: 40, speed: 130, dmg: 1, cost: 2, from: 41, w: 34, h: 34, fly: true, coins: 4, score: 280, desc: 'Rayon annoncé à ta hauteur : change d’étage' },
    ai(e, dt, api) {
      const P = api.player;
      if (e.state === 'charge') { if (e.stT > 0.9) { e.state = 'move'; e.beamT = 4.2; } return; }
      api.fly(e, dt, api.inArena(P.x + Math.cos(e.t * 0.6) * 200, e.w), P.alt + 130 + Math.sin(e.t * 1.1) * 30, e.speed);
      if (e.inside && api.onScreen(e.x) && cool(e, 'beamT', dt, 2.2)) {
        e.state = 'charge'; e.stT = 0; const a = Math.max(0, P.alt);
        B.beam(a, a + 40, 0.8, 0.35, '#ff3e8a', e.x - 260, e.x + 260); E.sfx('windup');
      }
    },
    draw(g, e, clock) { art(e, 'oeil', e.state === 'charge' ? 'charge' : 'float' + (Math.floor(e.t * 5) % 2))(g, clock); },
  });

  Object.assign(D.MINIBOSSES, {
    grandglitch: { name: 'Glitch primordial', base: 'glitch', hp: 1150, scale: 1.8, speed: 120, dmg: 2, coins: 170, score: 8500 },
    rongeroi: { name: 'Rongeur-roi', base: 'rongeur', hp: 1500, scale: 1.4, speed: 60, dmg: 2, coins: 190, score: 9500 },
  });

  // Boss de la vague 50 : le Néant (événement « Le Néant s'éveille », déjà dans le jeu), dans l'arène du Seuil.
  W.add({
    id: 'corrompu', name: 'Faille corrompue', from: 41, to: 50, level, bossLevel, boss: 'neant',
    enemies: ['glitch', 'rongeur', 'oeil'], minis: { 43: 'grandglitch', 48: 'rongeroi' },
    // « Signal perdu » : musique composée pour Luma Rush (notes écrites ici, sons synthétisés : aucun droit tiers).
    music: { bpm: 104, bass: [38, 38, 41, 36], ch: [[62, 65, 69], [62, 65, 68], [65, 68, 72], [60, 63, 67]], lead: 'square',
      tune: [74, 0, 77, 0, 74, 0, 72, 0, 74, 0, 0, 0, 0, 0, 69, 0, 72, 0, 74, 0, 77, 0, 80, 0, 79, 0, 0, 0, 77, 0, 0, 0,
        74, 0, 77, 0, 81, 0, 80, 0, 77, 0, 74, 0, 72, 0, 0, 0, 74, 0, 72, 0, 69, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0] },
  });
})(window.LR = window.LR || {});
