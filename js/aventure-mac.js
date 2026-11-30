// Boss de l'Aventure (chapitre 1) : le Mac possédé. Exclusif à l'Aventure, jamais tiré au sort en BATTLE.
// Un ordinateur portable géant de marque inventée (« LUMABOOK »), clavier gris et pavé tactile (aucune souris), écran habité.
(function (LR) {
  'use strict';
  const P = LR.Pixel, E = LR.E, B = LR.B;
  const INK = '#07080c';
  const C = { shell: '#c7ccd4', shellD: '#8d939c', shellL: '#e8ebef', key: '#5a5f68', keyL: '#7a808a', pad: '#aeb4bd', screen: '#0d1b24', glow: '#4dffb8', red: '#ff2e4c', white: '#ffffff', err: '#7a0f1f' };

  // pose : 'idle0', 'idle1', 'wind', 'strike'. phase : 0 écran de code, 1 écran fendu, 2 écran d'erreur rouge.
  function mac(pose, phase) {
    const g = P.make(110, 96, 6, 6), lift = pose === 'wind' ? -3 : pose === 'strike' ? 2 : 0, blink = pose === 'idle1';
    // Base : clavier gris et pavé tactile
    g.poly([[4, 74], [100, 74], [106, 86], [-2, 86]], C.shell).rect(-2, 86, 108, 3, C.shellD);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) g.rect(8 + k * 7.6 + r * 1.5, 76 + r * 3, 6, 2, pose === 'strike' && (k + r) % 3 === 0 ? C.red : C.key);
    g.rect(40, 84, 24, 2, C.pad);
    // Écran (couvercle) : légèrement soulevé quand il prépare une attaque
    g.rect(8, 6 + lift, 88, 66, C.shell).rect(12, 10 + lift, 80, 58, phase === 2 ? C.err : C.screen);
    // Visage dans l'écran : yeux de glitch et bouche de code
    const eye = phase === 2 ? C.white : C.glow;
    for (const x of [30, 64]) g.rect(x, 26 + lift, 10, blink ? 2 : pose === 'wind' ? 8 : 6, eye);
    if (pose === 'strike') g.rect(36, 48 + lift, 32, 6, eye); else for (let x = 34; x < 70; x += 6) g.rect(x, 50 + lift, 4, 2, eye);
    if (phase === 0) for (let y = 14; y < 64; y += 6) g.rect(16 + ((y * 7) % 20), y + lift, 10 + ((y * 3) % 14), 1, '#1f4a3a');
    if (phase >= 1) { g.line(20, 12 + lift, 46, 40 + lift, C.shellL, 2).line(46, 40 + lift, 40, 66 + lift, C.shellL, 2).line(46, 40 + lift, 72, 34 + lift, C.shellL); }
    if (phase === 2) { g.rect(42, 14 + lift, 20, 6, C.red); g.rect(46, 16 + lift, 12, 2, C.white); }
    // Marque inventée sous l'écran
    g.rect(44, 69 + lift, 16, 2, C.shellD);
    return g.outline(INK);
  }

  const width = () => Math.max(E.VW, B.span);
  // Touche qui tombe (attaque « clavier ») : ombre annoncée puis touche.
  function keyStrike(g, h, GY) {
    if (h.t <= h.tele) {
      g.fillStyle = C.red; g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(h.t * 16)); g.fillRect(h.x - h.w / 2, GY - 4, h.w, 4); g.globalAlpha = 1;
      g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(h.x - h.w / 2, GY - 150, h.w, 150); g.setLineDash([]);
      return;
    }
    const k = Math.min(1, (h.t - h.tele) / 0.1), y = GY - 150 + k * 110;
    g.fillStyle = C.key; g.fillRect(h.x - h.w / 2, y, h.w, 40); g.fillStyle = C.keyL; g.fillRect(h.x - h.w / 2 + 4, y + 4, h.w - 8, 28);
  }
  function key(x, tele) { B.strike(x, 50, tele, 0.3, B.DANGER, 150, false); const h = B.hz[B.hz.length - 1]; h.art = keyStrike; h.sfx = 'smash'; }

  const attacks = [
    // 1. Fenêtres d'erreur : elles foncent vers le joueur.
    (b, c) => { const n = 2 + b.phase; for (let i = 0; i < n; i++) { const a = Math.atan2(c.pa - 120, c.px - b.x) + (i - (n - 1) / 2) * 0.25; B.orb(b.x, 120, Math.cos(a) * 230, Math.sin(a) * 230, { r: 12, life: 4, skin: 'popup' }); } E.sfx('nope'); },
    // 2. Code projeté : deux rangées de lignes de code, une hauteur reste libre (sauter ou rester au sol).
    (b, c) => { const free = Math.random() < 0.5 ? 0 : 1, dir = c.px < b.x ? -1 : 1; [16, 96].forEach((alt, i) => { if (i !== free) for (let k = 0; k < 3; k++) B.orb(b.x + dir * k * 40, alt, dir * 280, 0, { r: 9, life: 4, skin: 'code' }); }); E.sfx('laser'); },
    // 3. (phase 2) Virus : deux bugs sortent de l'écran.
    (b, c) => { c.summon('scarab', b.x - 60); c.summon('scarab', b.x + 60); LR.UI.banner('VIRUS DÉTECTÉ', 'Des bugs sortent de l’écran', '#ff2e4c'); E.sfx('alarm'); },
    // 4. (phase 3) Clavier : des touches tombent en colonnes, avec des trous.
    (b, c) => { const w = width(), shift = Math.random() * 150; for (let x = shift + 30; x < w - 20; x += 150) key(x, 1); E.sfx('windup'); },
  ];
  const poseOf = (b, clock) => (b.windup > 0 ? 'wind' : B.pose(b).act > 0.2 ? 'strike' : 'idle' + (Math.floor(clock * 2) % 2));
  B.register('mac', {
    size: [150, 130], attacks, pref: ['any', 'any', 'any', 'any'], minPhase: [0, 0, 1, 2],
    draw(g, b, x, y, clock) {
      const sink = b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0;
      P.draw(g, P.image(`mac:${poseOf(b, clock)}:${b.phase}`, () => mac(poseOf(b, clock), b.phase), b.hurt > 0 ? '#ffffff' : null), x, E.GY - b.alt + 8 + sink * 40, 1.45, { sy: 1 - sink * 0.6 });
    },
  });
  LR.MacArt = { mac };
})(window.LR = window.LR || {});
