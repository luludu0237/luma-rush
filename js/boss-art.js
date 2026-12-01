// Luma Rush — nouveaux dessins des boss d'origine (4.3). Chacun a sa silhouette, ses poses (annonce = wind, coup = act),
// sa réaction aux dégâts, ses phases et SA mort. Taille, attaques et zones de collision ne changent pas : seul le dessin
// est remplacé (B.setDraw). Repère : (x, y) = centre du boss ; pour un boss au sol, les pieds sont à y + h/2.
(function (LR) {
  'use strict';
  const B = LR.B, E = LR.E, TAU = Math.PI * 2;
  const glow = (g, c, x, y, r, a) => E.glowAt(g, c, x, y, r, a);
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const rad = (g, x, y, r0, r1, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const poly = (g, pts) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); };
  const deadK = b => (b.state === 'dead' ? Math.min(1, b.deathT / 1.6) : 0);
  // Coins arrondis : navigateurs sans roundRect (anciens Safari).
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
  const INK = '#07040e';

  // ═════════════ SENTINELLE OMÉGA — gardienne mécanique : carapace-visière, œil-cœur, canons, halo segmenté ═════════════
  B.setDraw('omega', function (g, b, x, y, t, col, col2) {
    const { wind, act } = B.pose(b), k = deadK(b), ph = b.phase, f = b.facing;
    g.save(); g.translate(x + act * 8 * -f, y + Math.sin(t * 2) * 3 + k * 30); g.lineJoin = 'round';
    // Halo : 4 segments qui tournent, plus vite à l'annonce, ouverts en phase 3
    g.save(); g.rotate(t * (0.6 + wind * 4)); g.strokeStyle = col2; g.lineWidth = 4; g.globalAlpha *= 0.7 * (1 - k);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 58 + ph * 4, i * TAU / 4 + 0.2, i * TAU / 4 + 1.2 - ph * 0.15); g.stroke(); }
    g.restore();
    // Réacteurs sous la carapace
    if (!k) for (const s of [-1, 1]) { const fl = 10 + Math.random() * 8 + act * 10; g.fillStyle = col2; poly(g, [[s * 16 - 6, 30], [s * 16, 30 + fl], [s * 16 + 6, 30]]); g.fill(); glow(g, col2, s * 16, 34, 14, 0.6); }
    // Bras et canons : s'écartent à l'annonce, reculent au tir ; en mort, ils se détachent et tombent
    for (const s of [-1, 1]) {
      const ax = s * (44 + wind * 14) + s * k * 40, ay = 4 - wind * 8 + act * 10 + k * k * 60, rot = s * (0.2 + wind * 0.3) + k * s * 1.5;
      g.strokeStyle = '#3a3e58'; g.lineWidth = 6; g.beginPath(); g.moveTo(s * 26, -2); g.lineTo(ax, ay); g.stroke();
      g.save(); g.translate(ax, ay); g.rotate(rot);
      g.fillStyle = lin(g, 0, -10, 0, 16, [[0, '#9aa4c8'], [1, '#2a2e48']]); g.beginPath(); g.roundRect(-9, -10, 18, 26, 5); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#1a1c2e'; g.fillRect(-5, 14, 10, 8); glow(g, col2, 0, 22, 10 + wind * 14 + act * 18, 0.6 + wind * 0.4);
      g.restore();
    }
    // Carapace : coque blindée en deux pièces (s'ouvre en phase 3 et à la mort)
    const open = (ph >= 2 ? 6 : 0) + wind * 4 + k * 40;
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * open, -open * 0.3 + k * k * 30); g.rotate(s * k * 0.8);
      poly(g, [[0, -38], [s * 34, -30], [s * 46, -6], [s * 40, 18], [s * 18, 32], [0, 34]]);
      g.fillStyle = lin(g, 0, -38, 0, 34, [[0, '#d8dcf0'], [0.45, '#7a80a8'], [1, '#2a2e48']]); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(s * 8, -30); g.lineTo(s * 36, -20); g.stroke(); // liseré rouge
      if (ph >= 1) { g.strokeStyle = '#ff2e4c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(s * 20, -24); g.lineTo(s * 28, -8); g.lineTo(s * 22, 6); g.stroke(); } // fissures
      g.restore();
    }
    // Crête et mâchoire
    if (!k) { g.fillStyle = '#3a3e58'; poly(g, [[-6, -38], [0, -52 - wind * 4], [6, -38]]); g.fill(); g.fillStyle = col; g.fillRect(-2, -50 - wind * 4, 4, 8); }
    // Œil-cœur : suit le joueur, se contracte à l'annonce, flamboie au tir ; rouge vif dès la phase 2
    if (k < 0.6) {
      const ex = Math.sin(t * 2) * 5 * (1 - wind) + f * 3, eyeC = ph >= 1 || wind ? '#ff2e4c' : col;
      g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill();
      g.fillStyle = rad(g, ex, 0, 2, 16, [[0, '#ffffff'], [0.35, eyeC], [1, 'rgba(0,0,0,0)']]); g.beginPath(); g.arc(ex, 0, 16, 0, TAU); g.fill();
      glow(g, eyeC, ex, 0, 26 + wind * 18 + act * 16, 1);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, 0, 4 + wind * 3, 0, TAU); g.fill();
      if (b.hurt > 0) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); }
    }
    g.restore();
  });

  // ═════════════ ROI-OS — souverain squelette : crâne couronné, cage où brûle une âme verte, cape royale, sceptre ═════════════
  B.setDraw('roios', function (g, b, x, y, t, col, col2) {
    const { wind, act } = B.pose(b), k = deadK(b), f = b.facing, ph = b.phase, feet = y + b.h / 2, walk = b.moving ? Math.sin(t * 8) : 0;
    const bone = '#efe6cc', boneD = '#b8ac88', soul = ph === 2 ? '#d4ff6a' : col2;
    g.save(); g.translate(x, feet); g.scale(f, 1); g.lineCap = 'round'; g.lineJoin = 'round';
    const lean = -wind * 0.18 + act * 0.22, drop = k * k; // en mort : le squelette s'effondre en tas
    // Cape royale (derrière) : ondule, déchirée
    g.save(); g.rotate(lean * 0.5); g.fillStyle = lin(g, 0, -80, 0, 0, [[0, '#4a1a6a'], [1, '#1a0828']]);
    g.beginPath(); g.moveTo(-6, -76 + drop * 60); g.quadraticCurveTo(-30 - walk * 3, -40, -28 + Math.sin(t * 3) * 3, -4 + drop * 4);
    for (let i = 0; i < 5; i++) g.lineTo(-24 + i * 7, -2 - (i % 2) * 6); g.lineTo(6, -70 + drop * 60); g.closePath(); g.fill();
    g.strokeStyle = '#b8863a'; g.lineWidth = 1.5; g.stroke(); g.restore();
    // Jambes osseuses
    for (const [s, ph2] of [[-1, 0], [1, Math.PI]]) {
      const sw = Math.sin(t * 8 + ph2) * (b.moving ? 6 : 0);
      g.strokeStyle = bone; g.lineWidth = 4; g.beginPath(); g.moveTo(s * 5, -30 + drop * 26); g.lineTo(s * 6 + sw * 0.5, -15 + drop * 14); g.lineTo(s * 6 + sw, -2); g.stroke();
      g.fillStyle = boneD; g.beginPath(); g.ellipse(s * 6 + sw + 3, -1, 5, 2.5, 0, 0, TAU); g.fill();
    }
    g.save(); g.rotate(lean); g.translate(drop * -6, drop * 34);
    // Bassin et colonne
    g.fillStyle = bone; poly(g, [[-10, -34], [10, -34], [7, -27], [-7, -27]]); g.fill();
    g.strokeStyle = boneD; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -36); g.lineTo(0, -48); g.stroke();
    // Cage thoracique et âme qui brûle dedans
    glow(g, soul, 0, -56, 16 + act * 10 + (ph === 2 ? 8 : 0), 0.9 * (1 - k));
    g.fillStyle = soul; g.globalAlpha *= 0.85; g.beginPath(); g.moveTo(-5, -50); g.quadraticCurveTo(-7, -60 - Math.sin(t * 9) * 3, 0, -66 - Math.sin(t * 7) * 3); g.quadraticCurveTo(7, -60, 5, -50); g.closePath(); g.fill(); g.globalAlpha /= 0.85;
    g.strokeStyle = bone; g.lineWidth = 2.6; for (let i = 0; i < 4; i++) { const yy = -48 - i * 6; g.beginPath(); g.ellipse(0, yy, 13 - i, 3.4, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); g.beginPath(); g.ellipse(0, yy, 13 - i, 3.4, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    // Bras au sceptre : levé à l'annonce, abattu pendant le coup
    const arm = -1.9 + wind * 1.1 - act * 1.6, sx = Math.cos(arm) * 24, sy = -70 + Math.sin(arm) * 24;
    g.strokeStyle = bone; g.lineWidth = 3.5; g.beginPath(); g.moveTo(8, -70); g.lineTo(8 + sx * 0.5, -70 + (sy + 70) * 0.5 + 4); g.lineTo(8 + sx, sy); g.stroke();
    g.save(); g.translate(8 + sx, sy); g.rotate(arm + Math.PI / 2);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -26); g.stroke();
    g.fillStyle = '#b8863a'; g.fillRect(-4, -28, 8, 4); glow(g, soul, 0, -34, 14 + wind * 16 + act * 20, 1); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -34, 4.5, 0, TAU); g.fill();
    g.restore();
    // Bras gauche replié
    g.strokeStyle = boneD; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, -70); g.lineTo(-14, -58); g.lineTo(-8, -50); g.stroke();
    // Crâne : mâchoire qui s'ouvre au coup, orbites vertes
    const jaw = act * 5 + wind * 2, hx = 2, hy = -86 + Math.sin(t * 3) * 0.8;
    g.fillStyle = bone; g.beginPath(); g.ellipse(hx, hy, 13, 12, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = boneD; g.beginPath(); g.roundRect(hx - 8, hy + 8 + jaw, 16, 6, 2); g.fill(); g.stroke();
    g.fillStyle = INK; for (const ex of [-4.5, 6]) { g.beginPath(); g.ellipse(hx + ex, hy - 1, 3.6, 4.2, 0, 0, TAU); g.fill(); }
    if (k < 0.7) for (const ex of [-4.5, 6]) { glow(g, soul, hx + ex, hy - 1, 7, 1); g.fillStyle = soul; g.beginPath(); g.arc(hx + ex, hy - 1, 1.6, 0, TAU); g.fill(); }
    g.fillStyle = INK; g.fillRect(hx - 1, hy + 4, 2, 3);
    g.restore();
    // Couronne : tombe à la mort
    g.save(); g.translate(2 + drop * 18, -98 + drop * 92 + Math.sin(t * 3) * 0.8); g.rotate(lean + drop * 1.2);
    g.fillStyle = '#ffd34d'; poly(g, [[-12, 4], [-12, -6], [-6, 0], [0, -10], [6, 0], [12, -6], [12, 4]]); g.fill(); g.strokeStyle = '#8a5a10'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#ff3e5e'; g.beginPath(); g.arc(0, -1, 1.8, 0, TAU); g.fill();
    if (ph === 2 && !k) { glow(g, '#9dff8a', 0, -10, 14, 0.8); }
    g.restore();
    g.restore();
  });

  // ═════════════ NUÉE NOCTURNE — reine chauve-souris : grandes ailes membraneuses, diadème, essaim qui tourne ═════════════
  function bat(g, s, flap, col) { g.save(); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 3, 2.4, 0, 0, TAU); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 2, 0); g.quadraticCurveTo(d * 6, -4 - flap * 4, d * 10, -1 + flap * 3); g.quadraticCurveTo(d * 6, 1, d * 2, 1.5); g.fill(); } g.restore(); }
  B.setDraw('nuee', function (g, b, x, y, t, col, col2) {
    const k = deadK(b), { wind, act } = B.pose(b), sw = b.swoop ? 1 : 0, flap = Math.sin(t * (sw ? 22 : 9)), f = b.facing;
    g.save(); g.translate(x, y + flap * 3 * (1 - sw));
    // Essaim : petites chauves-souris en orbite ; à la mort, elles s'envolent dans tous les sens
    for (let i = 0; i < 7; i++) {
      const a = t * 2 + i * 0.9, r = 70 + k * 220, bx = Math.cos(a) * r, by = 6 + Math.sin(a) * 26 * (1 - k) - k * 80 * ((i % 3) - 1);
      g.save(); g.globalAlpha *= 1 - k * 0.8; g.translate(bx, by); bat(g, 1.3, Math.sin(t * 16 + i), i % 2 ? '#5a3a80' : '#3a2458'); g.restore();
    }
    if (k > 0.85) { g.restore(); return; }
    g.scale(f < 0 ? 1 : -1, 1); g.globalAlpha *= 1 - k;
    // Ailes : doigts osseux et membranes ; repliées en piqué, grandes ouvertes à l'annonce
    const span = sw ? 0.35 : 1 + wind * 0.25;
    for (const s of [-1, 1]) {
      g.save(); g.scale(s, 1); g.rotate(-flap * 0.35 * (1 - sw) - wind * 0.2);
      const tip = [62 * span, -26 - flap * 10], f1 = [48 * span, 8], f2 = [30 * span, 16], f3 = [14, 14];
      g.beginPath(); g.moveTo(8, -4); g.lineTo(tip[0], tip[1]);
      g.quadraticCurveTo(f1[0] + 4, f1[1] - 10, f1[0], f1[1]); g.quadraticCurveTo(f2[0] + 6, f2[1] - 8, f2[0], f2[1]); g.quadraticCurveTo(f3[0] + 6, f3[1] - 6, f3[0], f3[1]); g.lineTo(6, 6); g.closePath();
      g.fillStyle = lin(g, 0, -30, 0, 16, [[0, '#4a2a78'], [1, '#1a0a30']]); g.fill(); g.strokeStyle = '#120620'; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = '#7a5aa8'; g.lineWidth = 1.6; for (const p of [f1, f2, f3]) { g.beginPath(); g.moveTo(10, -3); g.lineTo(p[0], p[1]); g.stroke(); } g.beginPath(); g.moveTo(8, -4); g.lineTo(tip[0], tip[1]); g.stroke();
      g.restore();
    }
    // Corps à fourrure, oreilles, diadème
    g.fillStyle = rad(g, 0, -2, 4, 22, [[0, '#6a4a98'], [1, '#2a1846']]); g.beginPath(); g.ellipse(0, 0, 16, 20, 0, 0, TAU); g.fill(); g.strokeStyle = '#120620'; g.lineWidth = 1.5; g.stroke();
    for (const s of [-1, 1]) { poly(g, [[s * 5, -16], [s * 13, -34 - wind * 3], [s * 14, -14]]); g.fillStyle = '#3a2458'; g.fill(); g.stroke(); poly(g, [[s * 8, -17], [s * 12, -28], [s * 12, -16]]); g.fillStyle = '#ff9ac8'; g.fill(); }
    g.fillStyle = '#e8e0ff'; poly(g, [[-9, -16], [-5, -22], [0, -18], [5, -22], [9, -16]]); g.fill(); glow(g, col2, 0, -21, 6, 0.8); g.fillStyle = col2; g.beginPath(); g.arc(0, -19, 1.6, 0, TAU); g.fill();
    // Visage : yeux roses (plissés à l'annonce), crocs (gueule ouverte au coup)
    const eh = wind ? 1.5 : 3.2;
    for (const s of [-1, 1]) { glow(g, col2, s * 6, -6, 9, 0.9); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * 6, -6, 2.6, eh, 0, 0, TAU); g.fill(); }
    const mouth = 2 + act * 5 + (sw ? 4 : 0); g.fillStyle = '#1a0612'; g.beginPath(); g.ellipse(0, 4, 5, mouth * 0.6, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; for (const s of [-1, 1]) poly(g, [[s * 3, 2], [s * 2, 2 + 3 + act * 2], [s * 1, 2]]), g.fill();
    if (b.hurt > 0) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 18, 22, 0, 0, TAU); g.stroke(); }
    g.restore();
  });

  // ═════════════ COLOSSE MAGMA — cœur du volcan : noyau en fusion flottant, plaques de basalte, poings en lévitation ═════════════
  B.setDraw('magma', function (g, b, x, y, t, col, col2) {
    const { wind, act } = B.pose(b), k = deadK(b), ph = b.phase, f = b.facing, cool = k; // à la mort : il refroidit
    const hot = cool > 0.5 ? '#6a5a5a' : ph === 2 ? '#ffe680' : col2, mid = cool > 0.5 ? '#3a2a2a' : col;
    const hover = Math.sin(t * 2) * 4 * (1 - k), feet = y + b.h / 2;
    g.save();
    // Chaleur au sol
    glow(g, col, x, feet - 4, 50, 0.35 * (1 - k)); g.fillStyle = `rgba(255,120,40,${(0.25 * (1 - k)).toFixed(2)})`; g.beginPath(); g.ellipse(x, feet - 2, 40, 6, 0, 0, TAU); g.fill();
    g.translate(x, y + hover - act * 6 + wind * 4 + k * k * 30);
    // Gouttes de lave qui tombent du noyau
    if (!k) for (let i = 0; i < 3; i++) { const d = ((t * 0.9 + i / 3) % 1), dx = -12 + i * 12; g.fillStyle = col; g.globalAlpha = 1 - d; g.beginPath(); g.ellipse(dx, 30 + d * 30, 3, 4 + d * 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    // Noyau en fusion
    const pulse = 1 + Math.sin(t * 4) * 0.05 + wind * 0.12 + act * 0.08;
    glow(g, hot, 0, -6, 60 * pulse, 0.7 * (1 - cool * 0.8));
    g.fillStyle = rad(g, -6, -14, 4, 34 * pulse, [[0, cool > 0.5 ? '#8a7a7a' : '#fff6c0'], [0.35, hot], [0.75, mid], [1, '#5a1a0a']]); g.beginPath(); g.arc(0, -6, 30 * pulse, 0, TAU); g.fill();
    // Visage dans le noyau
    g.fillStyle = cool > 0.5 ? '#2a1a1a' : '#3a0a04';
    for (const s of [-1, 1]) { poly(g, [[s * 4, -16], [s * 15, -20 + wind * 3], [s * 13, -10]]); g.fill(); }
    g.beginPath(); g.ellipse(0, 4, 10 + act * 4, 3 + act * 6 + wind * 2, 0, 0, TAU); g.fill();
    // Plaques de basalte en orbite (s'écartent à l'annonce, tombent à la mort)
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + t * 0.4, r = 50 + wind * 10 + k * 30, px = Math.cos(a) * r, py = -6 + Math.sin(a) * r * 0.8 + k * k * (40 + i * 10);
      g.save(); g.translate(px, py); g.rotate(a + Math.PI / 2 + k * i);
      g.scale(0.8, 0.8); g.fillStyle = lin(g, 0, -10, 0, 10, [[0, '#4a3434'], [1, '#1e1414']]); poly(g, [[-12, -6], [-4, -11], [10, -8], [13, 4], [4, 10], [-10, 7]]); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
      g.strokeStyle = cool > 0.5 ? '#5a4a4a' : col; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -2); g.lineTo(0, 1); g.lineTo(5, -3); g.stroke();
      g.restore();
    }
    // Poings en lévitation : levés à l'annonce, abattus au coup (face au joueur)
    for (const s of [-1, 1]) {
      const fx = s * (58 + wind * 6) + f * act * 10, fy = 6 - wind * 40 + act * 34 + Math.sin(t * 3 + s) * 4 + k * k * 50;
      g.save(); g.translate(fx, fy); g.rotate(s * 0.3 - wind * s * 0.4 + k * s);
      g.fillStyle = lin(g, 0, -14, 0, 14, [[0, '#5a3c34'], [1, '#22140e']]); g.beginPath(); g.roundRect(-15, -15, 30, 28, 8); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
      for (let j = 0; j < 3; j++) { g.fillStyle = '#3a2620'; g.fillRect(-12 + j * 9, -18, 7, 6); }
      g.strokeStyle = cool > 0.5 ? '#5a4a4a' : hot; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -6); g.lineTo(0, 2); g.lineTo(7, -4); g.stroke();
      if (wind || act) glow(g, col, 0, 10, 16 + (wind + act) * 18, 0.9);
      g.restore();
    }
    if (b.hurt > 0) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -6, 33, 0, TAU); g.stroke(); }
    g.restore();
  });

  // ═════════════ PRISME ÉCLIPSE — soleil noir couronné de flammes, œil prismatique, éclats de cristal ═════════════
  B.setDraw('eclipse', function (g, b, x, y, t, col, col2) {
    const { wind, act } = B.pose(b), k = deadK(b), ph = b.phase, crown = ph === 2 ? col2 : col, sp = 1 + ph * 0.6;
    g.save(); g.translate(x, y);
    // Couronne de flammes (rayons qui ondulent) : se rétracte à l'annonce, jaillit au coup, s'effondre à la mort
    const R = (40 - wind * 8 + act * 14) * (1 - k * 0.7);
    g.save(); g.rotate(t * 0.3 * sp); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) { const a = (i * TAU) / 18, L = R + 14 + Math.sin(t * 5 + i * 2.3) * 7 + (i % 3 === 0 ? 8 : 0); g.fillStyle = i % 2 ? crown : '#ffffff'; g.globalAlpha = 0.55 * (1 - k); poly(g, [[Math.cos(a - 0.09) * R, Math.sin(a - 0.09) * R], [Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a + 0.09) * R, Math.sin(a + 0.09) * R]]); g.fill(); }
    g.restore();
    glow(g, crown, 0, 0, R + 30, 0.6 * (1 - k));
    // Disque noir
    g.fillStyle = rad(g, 0, 0, R * 0.2, R, [[0, '#14081e'], [0.85, '#05020a'], [1, '#2a1a3a']]); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.strokeStyle = crown; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    // Anneau de prismes intérieurs
    for (let i = 0; i < 6; i++) { const a = -t * 0.8 * sp + (i * TAU) / 6, r = R * 0.62; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a); g.fillStyle = `hsla(${(i * 60 + t * 90) % 360},100%,70%,${(0.8 * (1 - k)).toFixed(2)})`; poly(g, [[0, -5], [3, 0], [0, 5], [-3, 0]]); g.fill(); g.restore(); }
    // Œil : s'ouvre à l'annonce, iris prismatique
    const open = Math.max(0.15, 0.55 + wind * 0.45 - k);
    g.save(); g.scale(1, open); g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(0, 0, R * 0.42, R * 0.42, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = rad(g, 0, 0, 1, R * 0.26, [[0, '#ffffff'], [0.3, col2], [1, '#3a0a4a']]); g.beginPath(); g.arc(Math.sin(t) * 3, 0, R * 0.24 * Math.min(1, open * 1.6), 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(Math.sin(t) * 3, 0, 2.5, R * 0.18 * open, 0, 0, TAU); g.fill();
    // Éclats de cristal en orbite large (plus nombreux par phase) ; à la mort ils volent en éclats vers l'extérieur
    const n = 5 + ph * 2;
    for (let i = 0; i < n; i++) { const a = t * (0.9 + ph * 0.4) + (i * TAU) / n + wind * 2, r = (64 - wind * 18 + act * 24) + k * 160; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r * 0.55); g.rotate(a * 2); g.globalAlpha = 1 - k; g.fillStyle = i % 2 ? col : col2; poly(g, [[0, -11], [5, 0], [0, 11], [-5, 0]]); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); g.restore(); }
    if (b.hurt > 0) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R + 3, 0, TAU); g.stroke(); }
    g.restore();
  });

  // ═════════════ LE NÉANT — ton reflet : ta silhouette en négatif, miroir brisé, doubles qui se décalent, fumée ═════════════
  B.setDraw('neant', function (g, b, x, y, t) {
    const k = deadK(b), { wind, act } = B.pose(b), pal = { body: '#0b0b14', body2: '#000000', glow: '#ff3e8a', visor: '#ff3e8a', eye: '#ffffff', tint: '#1a0a1a' };
    const charId = (LR.G && LR.G.charId) || 'luma', st = b.swoop ? 'jump' : b.moving ? 'run' : act ? 'attack' : 'idle';
    g.save();
    // Fumée du vide qui monte autour
    for (let i = 0; i < 6; i++) { const d = (t * 0.5 + i / 6) % 1; g.fillStyle = `rgba(20,0,20,${(0.5 * (1 - d) * (1 - k)).toFixed(2)})`; g.beginPath(); g.arc(x + Math.sin(i * 2 + t) * 26, y + 30 - d * 90, 10 + d * 18, 0, TAU); g.fill(); }
    // Éclats de miroir autour (se referment à l'annonce, implosent à la mort)
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.5, r = (62 - wind * 22) * (1 - k); g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); g.rotate(a); g.fillStyle = 'rgba(200,220,255,0.18)'; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; poly(g, [[-6, -9], [7, -6], [4, 9], [-5, 6]]); g.fill(); g.stroke(); g.restore(); }
    // Doubles décalés rouge / cyan (glitch), puis le reflet lui-même
    const jit = (Math.sin(t * 13) > 0.6 ? 4 : 1) + wind * 4;
    for (const [dx, c] of [[-jit, 'rgba(255,40,80,0.35)'], [jit, 'rgba(40,240,255,0.35)']]) { g.save(); g.globalAlpha *= 1 - k; g.translate(x + dx, y + b.h / 2); g.scale(1.8, 1.8); E.drawChar(g, charId, 0, 0, { st, t, runT: t * 12, facing: b.facing, alpha: 0.5 }, Object.assign({}, pal, { body: c, body2: c })); g.restore(); }
    g.save(); g.globalAlpha *= 1 - k; g.translate(x, y + b.h / 2 + k * 10); g.scale(1.8 * (1 - k * 0.5), 1.8 * (1 - k * 0.5)); E.drawChar(g, charId, 0, 0, { st, t, runT: t * 12, facing: b.facing, alpha: 0.95 }, pal); g.restore();
    glow(g, '#ff3e8a', x, y, 60 + act * 30, (0.35 + 0.2 * Math.sin(t * 5)) * (1 - k));
    // Fissures de verre sur le reflet quand il est touché
    if (b.hurt > 0 || b.phase >= 1) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 10, y - 30); g.lineTo(x + 2, y - 8); g.lineTo(x - 6, y + 10); g.moveTo(x + 2, y - 8); g.lineTo(x + 14, y - 2); g.stroke(); }
    g.restore();
  });

  // ═════════════ ROI DES OMBRES — redessiné : roi spectral couronné, cape en lambeaux, mains griffues, bas du corps en volutes ═════════════
  B.setDraw('roiombres', function (g, b, x, y, t, col, col2) {
    const { wind, act } = B.pose(b), k = deadK(b), ph = b.phase, f = b.facing, feet = y + b.h / 2, top = y - b.h / 2;
    const float = Math.sin(t * 1.8) * 4 - 8, dark = b.dark;
    g.save(); g.translate(x, float + k * 20); g.lineJoin = 'round'; g.lineCap = 'round';
    // Volutes du bas du corps (pas de jambes : il flotte)
    for (let i = 0; i < 5; i++) { const w = Math.sin(t * 2.4 + i) * 6; g.fillStyle = i % 2 ? 'rgba(60,18,90,0.85)' : 'rgba(30,8,50,0.9)'; g.beginPath(); g.moveTo(-34 + i * 15, feet - y - 30); g.quadraticCurveTo(-30 + i * 15 + w, feet - y - 6, -26 + i * 15 + w * 1.6, feet - y + 6 - (i % 2) * 6); g.quadraticCurveTo(-22 + i * 15, feet - y - 14, -18 + i * 15, feet - y - 30); g.closePath(); g.fill(); }
    // Cape : dégradé violet sombre, bord en lambeaux, doublure lumineuse qui s'ouvre à l'annonce
    const spread = 1 + wind * 0.25 + act * 0.1;
    g.beginPath(); g.moveTo(0, top - y + 34);
    g.bezierCurveTo(-40 * spread, top - y + 44, -52 * spread, -10, -46 * spread, feet - y - 26);
    for (let i = 0; i <= 8; i++) g.lineTo(-46 * spread + i * 11.5 * spread, feet - y - 26 - (i % 2 ? 12 : 0) + Math.sin(t * 3 + i) * 2);
    g.bezierCurveTo(52 * spread, -10, 40 * spread, top - y + 44, 0, top - y + 34); g.closePath();
    g.fillStyle = lin(g, 0, top - y + 30, 0, feet - y, [[0, '#2a0e40'], [0.6, '#16061f'], [1, '#08020e']]); g.fill(); g.strokeStyle = ph >= 1 ? col2 : col; g.lineWidth = 1.6; g.stroke();
    g.globalAlpha *= 0.55 + wind * 0.4; g.fillStyle = rad(g, 0, 0, 4, 46, [[0, ph === 2 ? '#ff5df0' : '#b44dff'], [1, 'rgba(60,10,90,0)']]); g.beginPath(); g.ellipse(0, -4, 22 * spread, 40, 0, 0, TAU); g.fill(); g.globalAlpha /= 0.55 + wind * 0.4;
    // Épaulières à pointes
    for (const s of [-1, 1]) { g.fillStyle = '#1e0a2e'; poly(g, [[s * 12, top - y + 38], [s * 34, top - y + 40], [s * 42, top - y + 30], [s * 26, top - y + 50]]); g.fill(); g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); }
    // Bras longs et mains griffues : levées à l'annonce, lames d'ombre au coup
    for (const s of [-1, 1]) {
      const reach = s === f ? act * 18 : 0, hx = s * (40 + wind * 10) + reach * s, hy = top - y + 70 - wind * 38 + act * 20;
      g.strokeStyle = '#2a0e40'; g.lineWidth = 7; g.beginPath(); g.moveTo(s * 24, top - y + 48); g.quadraticCurveTo(s * 40, top - y + 60, hx, hy); g.stroke();
      g.strokeStyle = '#d8c8ff'; g.lineWidth = 1.8; for (let c = -1; c <= 1; c++) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + s * 9, hy + 6 + c * 5); g.stroke(); }
      if (wind || act) { glow(g, col2, hx, hy, 14 + (wind + act) * 14, 0.8); if (act && s === f) { g.strokeStyle = 'rgba(255,93,240,0.8)'; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 26, -0.8 * s, 0.8 * s, s < 0); g.stroke(); } }
    }
    // Tête : visage creux, yeux roses, couronne d'ombre à pointes
    const hy = top - y + 22;
    g.fillStyle = '#0c0414'; g.beginPath(); g.ellipse(0, hy, 13, 16, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a1a5a'; g.lineWidth = 1.5; g.stroke();
    if (k < 0.6) for (const s of [-1, 1]) { glow(g, col2, s * 5, hy, 8 + wind * 6, 1); g.fillStyle = '#fff'; poly(g, [[s * 2, hy - 1], [s * 9, hy - 3 + wind], [s * 8, hy + 2]]); g.fill(); }
    g.fillStyle = '#ffd34d'; poly(g, [[-13, hy - 12], [-13, hy - 22], [-7, hy - 15], [-3, hy - 28], [0, hy - 16], [3, hy - 28], [7, hy - 15], [13, hy - 22], [13, hy - 12]]); g.fill(); g.strokeStyle = '#6a4a10'; g.lineWidth = 1; g.stroke();
    g.fillStyle = col2; for (const cx of [-3, 3]) { g.beginPath(); g.arc(cx, hy - 26, 1.6, 0, TAU); g.fill(); }
    if (dark) glow(g, '#ff5df0', 0, hy, 30, 0.5);
    if (b.hurt > 0) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, hy, 15, 18, 0, 0, TAU); g.stroke(); }
    g.restore();
  });

  // ═════════════ Boss des mondes et de l'Aventure : leur dessin reste, chacun reçoit ses effets signature et SA mort ═════════════
  // back : derrière le dessin d'origine · front : devant · les effets de mort sont joués pendant b.state === 'dead'.
  function sign(id, spec) {
    const orig = B.getDraw(id); if (!orig) return;
    B.setDraw(id, function (g, b, x, y, t, col, col2) {
      const feet = y + b.h / 2, top = y - b.h / 2, k = deadK(b), P = { feet, top, k, ...B.pose(b) };
      if (spec.back) { g.save(); spec.back(g, b, x, y, t, P); g.restore(); }
      if (spec.body) spec.body(g, b, x, y, t, P, () => orig(g, b, x, y, t, col, col2)); else orig(g, b, x, y, t, col, col2);
      if (spec.front) { g.save(); spec.front(g, b, x, y, t, P); g.restore(); }
      if (k > 0 && k < 0.95 && spec.death && Math.random() < 0.5) spec.death(b, x, y, P);
    });
  }
  const glyphs = '{};<>/=+01';
  const lowFx = () => (E.low && E.low()) || E.opts.fx === 'min';

  sign('racines', { // Gardien des racines : racines qui rampent et s'illuminent, feuilles ; à la mort, il se fane en feuilles mortes
    back(g, b, x, y, t, P) { g.lineCap = 'round'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const L = 40 + i * 22 + P.wind * 30; g.strokeStyle = P.wind ? '#ffb13e' : '#5a3a1e'; g.lineWidth = 5 - i; g.globalAlpha = 1 - P.k; g.beginPath(); g.moveTo(x + s * 14, P.feet - 2); g.quadraticCurveTo(x + s * (L * 0.6), P.feet - 6 - Math.sin(t * 2 + i) * 3, x + s * L, P.feet - 1); g.stroke(); if (P.wind) glow(g, '#ffb13e', x + s * L, P.feet - 2, 10, 0.6); } },
    front(g, b, x, y, t, P) { if (lowFx() || P.k) return; for (let i = 0; i < 5; i++) { const d = (t * 0.35 + i / 5) % 1; g.save(); g.translate(x - 40 + i * 20 + Math.sin(t + i) * 8, P.top + 10 + d * (b.h - 10)); g.rotate(t * 2 + i); g.globalAlpha = 1 - d; g.fillStyle = i % 2 ? '#8cc653' : '#5aa040'; g.fillRect(-3, -1.5, 6, 3); g.restore(); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w, y - b.h * 0.3, 2, { c: Math.random() < 0.5 ? '#a07030' : '#6a8a30', sp: 90, life: 1, size: 5, g: 120 }); },
  });
  sign('colosse', { // Colosse de lave : flaque de lave, gouttes des poings, fumée ; à la mort il se fend en roches
    back(g, b, x, y, t, P) { g.globalAlpha = 1 - P.k; g.fillStyle = `rgba(255,106,31,${(0.35 + 0.15 * Math.sin(t * 3)).toFixed(2)})`; g.beginPath(); g.ellipse(x, P.feet - 2, b.w * 0.55, 7, 0, 0, TAU); g.fill(); glow(g, '#ff6a1f', x, P.feet - 4, b.w * 0.6, 0.35); },
    front(g, b, x, y, t, P) { if (lowFx() || P.k) return; for (const s of [-1, 1]) { const d = (t * 1.2 + (s > 0 ? 0.5 : 0)) % 1; g.fillStyle = '#ffd34d'; g.globalAlpha = 1 - d; g.beginPath(); g.ellipse(x + s * b.w * 0.42, y + 10 + d * 40, 3, 4 + d * 3, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 3; i++) { const d = (t * 0.4 + i / 3) % 1; g.fillStyle = `rgba(40,30,30,${(0.45 * (1 - d)).toFixed(2)})`; g.beginPath(); g.arc(x + Math.sin(i + t) * 8, P.top - d * 50, 8 + d * 14, 0, TAU); g.fill(); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w, y, 2, { c: Math.random() < 0.5 ? '#3a2420' : '#ff6a1f', sp: 220, life: 0.8, size: 8, g: 500 }); },
  });
  sign('titan', { // Titan du givre : brume glacée au sol, souffle, flocons ; à la mort il éclate en glace
    back(g, b, x, y, t, P) { g.globalAlpha = 1 - P.k; for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(200,240,255,0.12)'; g.beginPath(); g.ellipse(x + Math.sin(t * 0.7 + i * 2) * 30, P.feet - 6, 50, 10, 0, 0, TAU); g.fill(); } },
    front(g, b, x, y, t, P) { if (lowFx() || P.k) return; const br = (t * 0.6) % 1; if (br < 0.4 || P.wind) { g.fillStyle = `rgba(220,250,255,${(0.35 * (1 - br / 0.4)).toFixed(2)})`; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - b.facing * (-20 - i * 12 - br * 30) * -1, P.top + 30 + i * 2, 6 + i * 3, 0, TAU); g.fill(); } }
      g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const a = t * 0.8 + i * 0.8, r = b.w * 0.6; g.globalAlpha = 0.6; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a * 1.3) * b.h * 0.4, 2, 2); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w, y + (Math.random() - 0.5) * b.h * 0.6, 2, { c: Math.random() < 0.5 ? '#e6fbff' : '#7df9ff', sp: 300, life: 0.7, size: 6, kind: Math.random() < 0.5 ? 1 : 0, g: 300 }); },
  });
  sign('roiombres', { // Roi des ombres : tentacules d'ombre, flammes qui gravitent ; à la mort il se dissout en ombres qui montent
    back(g, b, x, y, t, P) { g.lineCap = 'round'; g.globalAlpha = 1 - P.k; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, L = 30 + (i % 3) * 16 + P.wind * 20; g.strokeStyle = 'rgba(40,10,60,0.85)'; g.lineWidth = 6 - (i % 3); g.beginPath(); g.moveTo(x + s * 10, P.feet - 4); g.bezierCurveTo(x + s * L * 0.4, P.feet - 20 - Math.sin(t * 2 + i) * 10, x + s * L * 0.8, P.feet - 30 + Math.cos(t * 2 + i) * 12, x + s * L, P.feet - 50 - Math.sin(t + i) * 10); g.stroke(); } },
    front(g, b, x, y, t, P) { if (P.k) return; for (let i = 0; i < 3; i++) { const a = t * 1.2 + (i * TAU) / 3, fx = x + Math.cos(a) * (b.w * 0.6), fy = P.top + 20 + Math.sin(a) * 12; glow(g, '#ff5df0', fx, fy, 10, 0.8); g.fillStyle = '#fff0ff'; g.beginPath(); g.arc(fx, fy, 2.2, 0, TAU); g.fill(); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w * 0.8, y + b.h * 0.3, 2, { c: Math.random() < 0.5 ? '#2a0a3a' : '#b44dff', sp: 80, life: 1.1, size: 10, g: -160 }); },
  });
  sign('mac', { // Mac possédé : parasites sur l'écran ; à la mort, écran bleu « ERREUR FATALE » et code qui s'échappe
    front(g, b, x, y, t, P) {
      if (!P.k) { if (lowFx() || Math.sin(t * 7) < 0.7) return; g.fillStyle = 'rgba(77,255,184,0.25)'; for (let i = 0; i < 3; i++) g.fillRect(x - 50 + ((t * 300 + i * 70) % 100), y - 40 + i * 14, 30 + i * 8, 3); return; }
      const sy = P.feet - 108 + P.k * 40 * 0.6; g.globalAlpha = Math.min(1, P.k * 3) * (1 - P.k); g.fillStyle = '#1a3aa8'; g.fillRect(x - 54, sy, 108, 70); g.fillStyle = '#ffffff'; g.font = '900 11px monospace'; g.textAlign = 'center'; g.fillText('ERREUR FATALE', x, sy + 30); g.font = '900 14px monospace'; g.fillText(':(', x, sy + 52); // l'écran du Mac passe au bleu
    },
    death(b, x, y) { E.floatText(glyphs[Math.floor(Math.random() * glyphs.length)], x + (Math.random() - 0.5) * b.w, y - b.h * 0.3, '#4dffb8', 14); },
  });
  sign('elagueuse', { // Élagueuse : fumée d'échappement, sciure quand elle frappe ; à la mort, boulons et engrenages
    back(g, b, x, y, t, P) { if (lowFx() || P.k) return; for (let i = 0; i < 3; i++) { const d = (t * 0.7 + i / 3) % 1; g.fillStyle = `rgba(90,90,100,${(0.4 * (1 - d)).toFixed(2)})`; g.beginPath(); g.arc(x - b.facing * -10 + Math.sin(i + t) * 5, P.top + 10 - d * 50, 6 + d * 12, 0, TAU); g.fill(); } },
    front(g, b, x, y, t, P) { if (!P.act || lowFx()) return; for (let i = 0; i < 4; i++) { g.fillStyle = '#e0a23a'; g.fillRect(x - b.facing * (b.w * 0.55) + (Math.random() - 0.5) * 20, y - 10 + (Math.random() - 0.5) * 20, 2, 2); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w, y, 2, { c: Math.random() < 0.5 ? '#c7ccd4' : '#e0a23a', sp: 260, life: 0.8, size: 5, kind: Math.random() < 0.4 ? 1 : 0, g: 500 }); },
  });
  sign('compilateur', { // Compilateur : vapeur des cheminées, caractères de code qui montent de la grille ; mort : explosion de la fournaise
    back(g, b, x, y, t, P) { if (lowFx() || P.k) return; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const d = (t * 0.6 + i / 2 + (s > 0 ? 0.25 : 0)) % 1; g.fillStyle = `rgba(220,220,230,${(0.3 * (1 - d)).toFixed(2)})`; g.beginPath(); g.arc(x + s * b.w * 0.22, P.top - 6 - d * 40, 5 + d * 10, 0, TAU); g.fill(); } },
    front(g, b, x, y, t, P) { if (lowFx() || P.k) return; g.font = '900 10px monospace'; g.textAlign = 'center'; for (let i = 0; i < 4; i++) { const d = (t * 0.5 + i / 4) % 1; g.fillStyle = `rgba(255,210,120,${(0.8 * (1 - d)).toFixed(2)})`; g.fillText(glyphs[(i * 3 + Math.floor(t)) % glyphs.length], x - 18 + i * 12, y + 20 - d * 50); } },
    death(b, x, y) { E.emit(x + (Math.random() - 0.5) * b.w * 0.6, y + 10, 2, { c: Math.random() < 0.5 ? '#ff8a3e' : '#ffd34d', sp: 280, life: 0.7, size: 7, g: 200 }); },
  });
  sign('fork', { // Fork : pluie de code rouge derrière lui, double décalé (glitch) ; mort : il se scinde en deux copies qui s'effacent
    back(g, b, x, y, t, P) { if (lowFx() || P.k) return; g.font = '900 9px monospace'; g.textAlign = 'center'; for (let i = 0; i < 7; i++) { const d = (t * 0.8 + i / 7) % 1; g.fillStyle = `rgba(255,46,76,${(0.6 * (1 - d)).toFixed(2)})`; g.fillText(glyphs[(i * 5 + Math.floor(t * 3)) % glyphs.length], x - 30 + i * 10, y - 40 + d * 90); } },
    body(g, b, x, y, t, P, draw) {
      if (P.k) { for (const s of [-1, 1]) { g.save(); g.globalAlpha *= 1 - P.k; g.translate(s * P.k * 60, 0); draw(); g.restore(); } return; }
      if (b.phase >= 1 && Math.sin(t * 11) > 0.8) { g.save(); g.globalAlpha *= 0.35; g.translate(6, -2); draw(); g.restore(); }
      draw();
    },
    death(b, x, y) { E.floatText(glyphs[Math.floor(Math.random() * glyphs.length)], x + (Math.random() - 0.5) * 80, y, '#ff2e4c', 12); },
  });
})(window.LR = window.LR || {});
