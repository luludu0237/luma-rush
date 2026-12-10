// Luma Rush — identité visuelle des armes et effets de combat (4.2).
// Pour chacune des 15 armes : un modèle dessiné (tenu en main), un projectile, une traînée, un éclair de tir et un impact
// propres. La maîtrise (0 à 3, achetée en boutique) fait évoluer l'arme : liseré doré, aura, puis énergie animée.
// Aucune statistique n'est touchée ici : uniquement le dessin et les particules (bornées par le réglage « Effets »).
(function (LR) {
  'use strict';
  const E = LR.E;
  const V = (LR.VFX = {});
  const TAU = Math.PI * 2;
  // Couleurs : c = énergie, d = métal sombre, l = clair, a = accent.
  const W = {
    blaster: { c: '#3ef2ff', d: '#1b2a4a', l: '#cfefff', a: '#ffffff' },
    smg: { c: '#ff5df0', d: '#2a1636', l: '#ffc2f6', a: '#ff9df5' },
    revolver: { c: '#ffd34d', d: '#3a2a1e', l: '#f3e2b0', a: '#8a5a2b' },
    shotgun: { c: '#ff9f1c', d: '#2e2218', l: '#ffd29a', a: '#7a4a22' },
    laser: { c: '#ff3e6c', d: '#e8ecf7', l: '#ffffff', a: '#9aa3c0' },
    railgun: { c: '#c77dff', d: '#1c1830', l: '#efe0ff', a: '#7df9ff' },
    rocket: { c: '#ff6a1f', d: '#3d4a2e', l: '#9fb07a', a: '#ff2e4c' },
    frost: { c: '#9fe6ff', d: '#24425a', l: '#e6fbff', a: '#5fb8ff' },
    voltarc: { c: '#ffe14d', d: '#2a2a3a', l: '#fff6b0', a: '#b8863a' },
    disc: { c: '#4dffb8', d: '#173a32', l: '#c8ffe8', a: '#1f8f6a' },
    mines: { c: '#ff5d8a', d: '#33202c', l: '#ffc2d2', a: '#ffd34d' },
    charge: { c: '#7df9ff', d: '#14263a', l: '#e8feff', a: '#3ef2ff' },
    quake: { c: '#ffb14d', d: '#3a2a22', l: '#ffe0b0', a: '#8c5a2a' },
    prism: { c: '#ff9df5', d: '#2a1840', l: '#ffffff', a: '#7df9ff' },
    mortar: { c: '#c77dff', d: '#2a1e3a', l: '#e6ccff', a: '#ffd34d' },
    comet: { c: '#ffe27a', d: '#191233', l: '#fffbe6', a: '#7df9ff' }, // 4.6 : or stellaire et cyan, sur métal nuit
  };
  V.COLORS = W;
  V.col = id => (W[id] || W.blaster).c;

  // ───────────── Intensité des effets (Réglages → Effets visuels) ─────────────
  // full : tout ; reduced : moitié des particules, pas de fumée ; min : l'essentiel (impacts, explosions simplifiées).
  V.level = () => (E.opts.fx === 'min' ? 0 : E.opts.fx === 'reduced' || (E.low && E.low()) ? 1 : 2);
  const n = k => (V.level() === 2 ? k : V.level() === 1 ? Math.ceil(k / 2) : Math.min(k, 2));

  // ───────────── Modèles des armes (4.4 : ombrés, détaillés ; canon vers la droite, poignée près de l'origine) ─────────────
  // Le même dessin sert en jeu ET dans tous les menus (V.weaponEl) : l'arme choisie est exactement celle qu'on voit au combat.
  const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const hex = c => { const v = parseInt(c.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
  const mix = (c, to, k) => { const a = hex(c), b = to === 'w' ? [255, 255, 255] : [0, 0, 0]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
  // Pièce ombrée : dégradé clair en haut / sombre en bas, contour, reflet sur l'arête haute.
  const box = (g, x, y, w, h, fill, r = 1.5) => {
    rr(g, x, y, w, h, r); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mix(fill, 'w', 0.32)); gr.addColorStop(0.55, fill); gr.addColorStop(1, mix(fill, 'k', 0.45));
    g.fillStyle = gr; g.fill(); g.stroke();
    if (w > 4 && h > 3) { g.save(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + Math.min(r, 2) + 0.5, y + 0.9); g.lineTo(x + w - Math.min(r, 2) - 0.5, y + 0.9); g.stroke(); g.restore(); }
  };
  const lines = (g, col, pts, w = 0.8) => { g.save(); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const [x0, y0, x1, y1] of pts) { g.moveTo(x0, y0); g.lineTo(x1, y1); } g.stroke(); g.restore(); };
  const lamp = (g, col, x, y, r) => { g.save(); g.globalCompositeOperation = 'lighter'; E.glowAt(g, col, x, y, r * 3, 0.9); g.restore(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); };
  const grip = (g, p, x, y, h = 7, tilt = -2) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4.5, y); g.lineTo(x + 4.5 + tilt, y + h); g.lineTo(x + tilt, y + h); g.closePath(); const base = mix(p.d, 'k', 0.25), gr = g.createLinearGradient(x, 0, x + 4.5, 0); gr.addColorStop(0, mix(base.startsWith('rgb') ? p.d : p.d, 'w', 0.12)); gr.addColorStop(1, mix(p.d, 'k', 0.5)); g.fillStyle = gr; g.fill(); g.stroke(); lines(g, 'rgba(0,0,0,0.4)', [[x + 1, y + 2, x + 3.5, y + 2], [x + 0.8, y + 4, x + 3.3, y + 4]], 0.6); lines(g, p.c, [[x + 4.2, y + 0.8, x + 4.2 + tilt * 0.5, y + h * 0.6]], 0.7); }; // poignée sombre, liseré d'énergie
  const guard = (g, x, y) => { g.save(); g.lineWidth = 0.9; g.beginPath(); g.arc(x + 3, y + 1.5, 2.4, 0, Math.PI); g.stroke(); g.restore(); };
  const star = (g, x, y, R, r, col) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.fillStyle = col; g.fill(); };
  V.star = star;
  const MODELS = {
    // Blaster néon : carénage arrondi, bobine d'énergie, évents sur le canon, aileron arrière.
    blaster(g, p, t) {
      grip(g, p, -6, 2.5, 7); guard(g, -2, 2.5);
      box(g, -9, -4.5, 3, 4, p.d, 1); box(g, -7, -5, 16, 8, p.d, 3.5); box(g, 8, -3, 9, 5, p.l, 1.5); box(g, 16, -2, 2.5, 3, p.d, 0.8);
      lines(g, 'rgba(0,0,0,0.45)', [[10.5, -2, 10.5, 1.5], [12.5, -2, 12.5, 1.5], [14.5, -2, 14.5, 1.5]]);
      g.fillStyle = mix(p.d, 'k', 0.4); rr(g, -3, -3.5, 9, 5, 2.5); g.fill(); lamp(g, p.c, 1.5, -1, 2 + Math.sin(t * 8) * 0.3); lines(g, p.c, [[-2, 2, 6, 2]], 1);
    },
    // Mitraillette pulse : boîtier anguleux, chargeur courbe, garde-main percé, viseur.
    smg(g, p) {
      grip(g, p, -5, 2, 7); guard(g, -1, 2);
      g.beginPath(); g.moveTo(1.5, 2); g.quadraticCurveTo(3, 8, 1, 11); g.lineTo(4.5, 11); g.quadraticCurveTo(6.5, 7, 5, 2); g.closePath(); g.fillStyle = mix(p.d, 'w', 0.1); g.fill(); g.stroke();
      box(g, -12, -2.5, 5, 3.5, p.d, 1); box(g, -8, -4.5, 16, 7, p.d, 1.2); box(g, 8, -3, 8, 4.5, mix(p.d, 'w', 0.15), 1); box(g, 15, -2, 3.5, 2.5, p.l, 0.6);
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(10 + i * 2, -0.8, 0.6, 0, TAU); g.fill(); }
      box(g, -3, -7, 6, 2.5, p.d, 0.8); g.fillStyle = p.c; g.fillRect(-6, -2.8, 12, 1.4); lamp(g, p.c, 1, -6, 0.9);
    },
    // Revolver lourd : canon octogonal avec guidon, barillet à chambres, chien, crosse en bois et bagues dorées.
    revolver(g, p, t) {
      g.beginPath(); g.moveTo(-6, 0.5); g.quadraticCurveTo(-9, 5, -8, 9); g.lineTo(-3, 9); g.quadraticCurveTo(-3, 4, -1, 1); g.closePath(); const gw = g.createLinearGradient(-9, 0, -1, 0); gw.addColorStop(0, '#a8743e'); gw.addColorStop(1, '#5a3412'); g.fillStyle = gw; g.fill(); g.stroke(); lines(g, 'rgba(0,0,0,0.35)', [[-7, 3, -3.5, 3], [-7.5, 5.5, -4, 5.5]], 0.6);
      guard(g, -2, 1); box(g, -4, -4.5, 9, 6, mix(p.l, 'k', 0.25), 1.5);
      box(g, 4, -3.8, 15, 3.6, p.l, 0.8); box(g, 18, -5, 1.5, 1.6, p.l, 0.3);
      g.fillStyle = mix(p.l, 'k', 0.45); g.beginPath(); g.arc(0.5, -1.5, 3.4, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#1a1208'; for (const [cx, cy] of [[0.5, -3.4], [-1.3, -0.4], [2.3, -0.4]]) { g.beginPath(); g.arc(cx, cy, 0.8, 0, TAU); g.fill(); }
      box(g, -6, -6.5, 3, 2.5, mix(p.l, 'k', 0.35), 0.6); g.fillStyle = p.c; g.fillRect(4, -4.1, 1.2, 4.2); g.fillRect(16, -4.1, 1.2, 4.2);
    },
    // Fusil à dispersion : double canon, pompe striée, crosse en bois veinée, cartouches de rechange.
    shotgun(g, p) {
      g.beginPath(); g.moveTo(-17, -2); g.lineTo(-7, -3); g.lineTo(-6, 2.5); g.lineTo(-16, 4); g.closePath(); const gw = g.createLinearGradient(0, -3, 0, 4); gw.addColorStop(0, '#b07a44'); gw.addColorStop(1, '#5a3412'); g.fillStyle = gw; g.fill(); g.stroke(); lines(g, 'rgba(0,0,0,0.3)', [[-15, -0.5, -9, -1.5], [-14, 1.8, -8, 1]], 0.6);
      grip(g, p, -6, 2, 6, -1.5); guard(g, -3, 2);
      box(g, -7, -4.5, 10, 6.5, mix(p.d, 'w', 0.15), 1.2);
      box(g, 3, -4.5, 17, 2.8, p.d, 0.8); box(g, 3, -1.4, 17, 2.8, p.d, 0.8);
      box(g, 6, 1.4, 9, 3.4, '#8a5a2a', 1.2); lines(g, 'rgba(0,0,0,0.4)', [[8, 1.6, 8, 4.6], [10, 1.6, 10, 4.6], [12, 1.6, 12, 4.6]], 0.6);
      for (let i = 0; i < 3; i++) { g.fillStyle = '#ff9f1c'; g.fillRect(-5 + i * 2.6, -6.3, 2, 2); g.fillStyle = '#d8b040'; g.fillRect(-5 + i * 2.6, -6.3, 2, 0.6); }
      g.fillStyle = p.c; g.fillRect(19, -4.5, 1.2, 6.3);
    },
    // Pistolet laser : coque blanche profilée, ailerons, lentille rouge cerclée, ligne d'énergie latérale.
    laser(g, p, t) {
      grip(g, p, -5, 2, 7); guard(g, -1, 2);
      g.beginPath(); g.moveTo(-8, -1); g.lineTo(-4, -5.5); g.lineTo(12, -5); g.quadraticCurveTo(16, -3, 16, 0); g.quadraticCurveTo(15, 2.5, 11, 2.5); g.lineTo(-7, 2.5); g.closePath();
      const gr = g.createLinearGradient(0, -5.5, 0, 2.5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, p.d); gr.addColorStop(1, mix(p.d, 'k', 0.35)); g.fillStyle = gr; g.fill(); g.stroke();
      g.fillStyle = p.a; g.beginPath(); g.moveTo(-1, -5.3); g.lineTo(3, -9); g.lineTo(6, -5.1); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#1a1a24'; g.beginPath(); g.arc(16.5, -1.2, 2.6, 0, TAU); g.fill(); g.stroke(); lamp(g, p.c, 16.5, -1.2, 1.8);
      g.strokeStyle = p.c; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-5, 0.5); g.lineTo(12, 0.5); g.stroke(); g.strokeStyle = '#07080c';
    },
    // Railgun : batterie arrière avec jauge, deux rails parallèles, bobines qui s'allument en cascade.
    railgun(g, p, t) {
      grip(g, p, -8, 3, 7); box(g, -16, -3, 6, 6, p.d, 1.5);
      box(g, -11, -4.5, 11, 9, p.d, 2); g.fillStyle = '#05060c'; g.fillRect(-9, -2.5, 6, 2); g.fillStyle = p.c; g.fillRect(-9, -2.5, 6 * (0.5 + 0.5 * Math.sin(t * 3)), 2);
      box(g, 0, -6, 24, 2.6, mix(p.d, 'w', 0.15), 0.8); box(g, 0, 2.2, 24, 2.6, mix(p.d, 'w', 0.15), 0.8);
      for (let i = 0; i < 5; i++) { const on = (Math.floor(t * 8) + i) % 5 === 0; g.fillStyle = on ? p.a : p.c; rr(g, 2 + i * 4.4, -3.6, 2.6, 6, 1); g.fill(); g.stroke(); if (on) lamp(g, p.a, 3.3 + i * 4.4, -0.6, 1.2); }
      box(g, 23, -6.5, 2, 11.6, p.d, 0.6);
    },
    // Lance-roquettes : tube kaki à bandes de danger, ogive rouge visible, viseur, évent arrière.
    rocket(g, p) {
      box(g, -16, -5.5, 32, 10, p.d, 4);
      g.save(); rr(g, -16, -5.5, 32, 10, 4); g.clip(); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffd34d' : '#1a1a10'; g.beginPath(); g.moveTo(-14 + i * 2.6, -5.5); g.lineTo(-11.6 + i * 2.6, -5.5); g.lineTo(-13.6 + i * 2.6, 4.5); g.lineTo(-16 + i * 2.6, 4.5); g.closePath(); g.fill(); } g.restore();
      g.fillStyle = p.a; g.beginPath(); g.moveTo(16, -4); g.quadraticCurveTo(24, -0.5, 16, 3); g.closePath(); g.fill(); g.stroke();
      box(g, -2, -9, 7, 3, mix(p.d, 'k', 0.3), 0.8); g.fillStyle = p.c; g.beginPath(); g.arc(4, -7.5, 0.9, 0, TAU); g.fill();
      grip(g, p, -4, 4.5, 6); g.fillStyle = '#05060a'; g.beginPath(); g.ellipse(-16, -0.5, 1.4, 4.4, 0, 0, TAU); g.fill();
    },
    // Canon à givre : réservoir à hublot de glace, tuyau, buse cristalline, brume froide.
    frost(g, p, t) {
      grip(g, p, -5, 4, 6); box(g, -10, -6, 15, 11, p.d, 5);
      g.fillStyle = '#0c1a28'; g.beginPath(); g.arc(-3, -0.5, 3.4, 0, TAU); g.fill(); g.stroke(); g.fillStyle = p.c; g.globalAlpha *= 0.6 + 0.3 * Math.sin(t * 3); g.beginPath(); g.arc(-3, -0.5, 2.4, 0, TAU); g.fill(); g.globalAlpha = 1;
      box(g, 5, -3, 7, 5, p.l, 1.5); box(g, 11, -2, 3, 3, p.d, 0.8);
      g.save(); g.translate(16, -0.5); g.rotate(t * 2); g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(-Math.cos(a) * 3.6, -Math.sin(a) * 3.6); g.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6); } g.stroke(); g.restore();
      if (V.level() > 0) { g.fillStyle = 'rgba(220,250,255,0.35)'; g.beginPath(); g.arc(19 + ((t * 8) % 6), -2 - ((t * 5) % 3), 1.6, 0, TAU); g.fill(); }
    },
    // Arc voltaïque : batterie à bandes, trois bobines de Tesla, arc électrique vivant.
    voltarc(g, p, t) {
      grip(g, p, -6, 3, 6); box(g, -11, -4, 12, 8, p.d, 2); lines(g, p.c, [[-9, -2, -2, -2], [-9, 1, -2, 1]], 0.9);
      for (let i = 0; i < 3; i++) { box(g, 2 + i * 3.6, -6 + i * 1.2, 2.6, 12 - i * 2.4, p.a, 1); }
      g.strokeStyle = p.c; g.lineWidth = 1.2; g.beginPath(); g.moveTo(11, -4); g.lineTo(14 + Math.sin(t * 40) * 1.5, -2); g.lineTo(12.5, 0); g.lineTo(17, 1.5 + Math.cos(t * 33)); g.stroke(); g.strokeStyle = '#07080c';
      lamp(g, p.c, 17, 1.5, 1.2);
    },
    // Disque boomerang : rail de lancement, disque à dents qui tourne sur le dessus.
    disc(g, p, t) {
      grip(g, p, -5, 3, 6); box(g, -10, -1.5, 22, 4.5, p.d, 1.5); box(g, 10, -1, 6, 3.5, mix(p.d, 'w', 0.2), 1);
      g.save(); g.translate(3, -6); g.rotate(t * 6); g.fillStyle = p.c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16, r = i % 2 ? 6.4 : 5.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
      g.fillStyle = mix(p.c, 'w', 0.5); g.beginPath(); g.arc(0, 0, 3.2, 0, TAU); g.fill(); g.fillStyle = p.d; g.beginPath(); g.arc(0, 0, 1.4, 0, TAU); g.fill(); g.restore();
    },
    // Semeur de mines : tambour où l'on voit les mines, tube de largage, voyant d'armement.
    mines(g, p, t) {
      grip(g, p, -6, 4, 6); box(g, -11, -6, 14, 10, p.d, 3);
      for (let i = 0; i < 3; i++) { g.fillStyle = '#1a0a12'; g.beginPath(); g.arc(-7.5 + i * 4, -1, 1.7, 0, TAU); g.fill(); g.fillStyle = (Math.floor(t * 4) + i) % 3 === 0 ? p.c : mix(p.c, 'k', 0.5); g.beginPath(); g.arc(-7.5 + i * 4, -1, 0.8, 0, TAU); g.fill(); }
      box(g, 3, -4, 11, 6, mix(p.d, 'w', 0.15), 1.5); box(g, 13, -4.8, 2.5, 7.6, p.l, 0.8); lamp(g, Math.sin(t * 8) > 0 ? p.c : p.a, -4, -7.5, 0.9);
    },
    // Canon à charge : chambre d'énergie qui s'emplit avec la charge, ailettes de refroidissement, bouche large.
    charge(g, p, t, k) {
      grip(g, p, -7, 4, 6); box(g, -12, -6, 17, 11.5, p.d, 4.5);
      for (let i = 0; i < 3; i++) box(g, -10 + i * 3, -8.5, 1.8, 2.6, mix(p.d, 'w', 0.2), 0.5);
      g.fillStyle = '#05101a'; g.beginPath(); g.arc(-3.5, -0.2, 3.8, 0, TAU); g.fill(); g.stroke(); lamp(g, p.c, -3.5, -0.2, 1.4 + 2.2 * (k || 0) + Math.sin(t * 12) * 0.3);
      box(g, 5, -4, 11, 7, p.l, 2.5); box(g, 15, -5, 3.5, 9, p.d, 1.5); g.fillStyle = mix(p.c, 'k', 0.3); g.fillRect(16, -2.5, 1.5, 4);
    },
    // Marteau sismique : manche gainé, piston, tête massive avec cœur rougeoyant et plaques de choc.
    quake(g, p, t) {
      box(g, -12, -1.6, 26, 3.2, p.a, 1); lines(g, 'rgba(0,0,0,0.4)', [[-10, -1.6, -11, 1.6], [-7, -1.6, -8, 1.6], [-4, -1.6, -5, 1.6]], 0.7);
      box(g, 9, -4, 4, 8, mix(p.d, 'w', 0.2), 1); box(g, 13, -10, 11, 20, p.d, 2.5);
      box(g, 12, -10.5, 13, 3, mix(p.d, 'w', 0.25), 1); box(g, 12, 7.5, 13, 3, mix(p.d, 'w', 0.25), 1);
      lamp(g, p.c, 18.5, 0, 1.6 + Math.sin(t * 5) * 0.3); lines(g, p.c, [[15, -4, 22, -4], [15, 4, 22, 4]], 0.9);
    },
    // Rayon prisme : boîtier sombre, cristal taillé qui oscille et diffracte un arc-en-ciel.
    prism(g, p, t) {
      grip(g, p, -6, 3, 6); box(g, -10, -4, 14, 7.5, p.d, 2); lines(g, p.c, [[-8, -1, 2, -1]], 0.9);
      box(g, 3, -2.5, 4, 5, mix(p.d, 'w', 0.2), 1);
      g.save(); g.translate(11, -0.3); g.rotate(Math.sin(t * 3) * 0.25);
      g.beginPath(); g.moveTo(-4, -7); g.lineTo(7, 0); g.lineTo(-4, 7); g.closePath(); const gr = g.createLinearGradient(-4, -7, 7, 7); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#e8d8ff'); gr.addColorStop(1, '#a8f0ff'); g.fillStyle = gr; g.fill(); g.stroke();
      for (let i = 0; i < 3; i++) { g.strokeStyle = `hsla(${(i * 110 + t * 200) % 360},100%,65%,0.9)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2, -3 + i * 3); g.lineTo(5, 0); g.stroke(); }
      g.restore();
    },
    // 4.6 · Comète du Créateur : crosse fendue, noyau d'étoile en cage dans un anneau qui tourne, deux lames-guides
    // qui pincent une petite étoile au bout du canon. Silhouette unique (anneau + fourche), lisible même minuscule.
    comet(g, p, t) {
      grip(g, p, -6, 2.5, 7, -2.5); guard(g, -2, 2.5);
      box(g, -11, -3.5, 5, 6, p.d, 1.5); lines(g, p.a, [[-10, -1.5, -7, -1.5], [-10, 0.5, -7, 0.5]], 0.8);
      box(g, -6, -4.5, 13, 8, p.d, 3);
      g.save(); g.translate(3, -0.5); g.rotate(t * 2.4);
      g.strokeStyle = p.c; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, 6.2, 6.2, 0, 0, TAU); g.stroke();
      g.fillStyle = p.a; for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; g.beginPath(); g.arc(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0.9, 0, TAU); g.fill(); }
      g.restore();
      lamp(g, p.c, 3, -0.5, 2.3 + Math.sin(t * 6) * 0.35);
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(8, d * 1.2 - 0.5); g.lineTo(19, d * 3.6 - 0.5); g.lineTo(20.5, d * 2 - 0.5); g.lineTo(9, d * 0.2 - 0.5); g.closePath(); g.fillStyle = mix(p.l, 'k', 0.15); g.fill(); g.stroke(); }
      g.save(); g.translate(18.5, -0.5); g.rotate(-t * 3); star(g, 0, 0, 2.6, 1.1, '#ffffff'); g.restore();
    },
    // Mortier à gravité : plaque de base, tube incliné à bagues, viseur gradué.
    mortar(g, p) {
      box(g, -12, 4, 18, 3.5, mix(p.d, 'w', 0.15), 1); grip(g, p, -4, 2, 5, -1);
      box(g, -10, -2, 12, 7, p.d, 2);
      g.save(); g.translate(-2, 0); g.rotate(-0.55); box(g, 0, -5, 19, 9, p.d, 3); for (const x of [5, 11]) box(g, x, -5.8, 2, 10.6, p.a, 0.6); g.fillStyle = '#0a0612'; g.beginPath(); g.ellipse(19, -0.5, 1.6, 4, 0, 0, TAU); g.fill(); g.fillStyle = p.c; g.fillRect(14, -4.4, 3, 7.8); g.restore();
      lines(g, p.a, [[-9, -5, -9, -9], [-9, -9, -5, -9]], 1);
    },
  };
  // lv : maîtrise 0 à 3. k : charge en cours (canon à charge). size : largeur visée en unités du jeu.
  V.drawWeapon = function (g, id, size, lv = 0, t = 0, k = 0) {
    const p = W[id] || W.blaster, draw = MODELS[id] || MODELS.blaster, s = size / 26;
    g.save(); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = lv >= 1 ? 1.6 : 1.4; g.strokeStyle = lv >= 1 ? '#c99a2e' : '#07080c'; // maîtrise 1 : arêtes dorées
    if (lv >= 2 && V.level() > 0) { g.globalCompositeOperation = 'lighter'; E.glowAt(g, lv >= 3 ? '#ffd34d' : p.c, 4, 0, 16 + lv * 3, 0.35 + 0.1 * lv); g.globalCompositeOperation = 'source-over'; }
    draw(g, p, t, k);
    if (lv >= 3 && V.level() > 0) { // énergie qui court le long de l'arme
      const x = -8 + ((t * 30) % 26); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(x, -1, 1.6, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  };

  // Bout du canon de chaque modèle (unités du modèle : x vers l'avant, y vers le bas) : les tirs partent de là (4.4.1).
  V.MUZZLE = { blaster: [18, -0.5], smg: [18, -0.8], revolver: [19.5, -2.2], shotgun: [20, -1.5], laser: [19, -1.2], railgun: [25, -0.6], rocket: [21, -0.5], frost: [18, -0.5],
    voltarc: [17.5, 1.5], disc: [16, -1], mines: [15.5, -1], charge: [18.5, -0.5], quake: [24, 0], prism: [18, -0.3], mortar: [14, -10.5], comet: [19.5, -0.5] };
  V.muzzleOf = (id, size) => { const m = V.MUZZLE[id] || V.MUZZLE.blaster, s = size / 26; return [m[0] * s, m[1] * s]; };
  // Icône de menu : EXACTEMENT le modèle dessiné en jeu (même fonction), centré dans un petit canvas.
  V.drawWeaponIcon = function (g, id, x, y, size, lv = 0, t = 0.4) { g.save(); g.translate(x - size * 0.12, y); V.drawWeapon(g, id, size * 0.82, lv, t, 0.6); g.restore(); };
  V.weaponEl = function (id, size, lv = 0) {
    const c = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px'; c.className = 'pxi wpn';
    const g = c.getContext('2d'); g.scale(dpr, dpr); V.drawWeaponIcon(g, id, size / 2, size / 2, size, lv); c.setAttribute('aria-hidden', 'true'); return c;
  };

  // ───────────── Projectiles ─────────────
  // Traînée effilée le long de la vitesse (aucun historique gardé : rien à allouer par image).
  function trail(g, b, len, w, col, a = 0.55) {
    const sp = Math.hypot(b.vx, b.va) || 1, ux = b.vx / sp, uy = -b.va / sp;
    g.strokeStyle = col; g.globalAlpha = a; g.lineCap = 'round';
    g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(-ux * len * 0.5, -uy * len * 0.5); g.stroke();
    g.lineWidth = w * 0.45; g.globalAlpha = a * 0.6; g.beginPath(); g.moveTo(-ux * len * 0.5, -uy * len * 0.5); g.lineTo(-ux * len, -uy * len); g.stroke();
    g.globalAlpha = 1;
  }
  const ang = b => Math.atan2(-b.va, b.vx);
  const SHOTS = {
    blaster(g, b, p, t) { trail(g, b, 26, 5, p.c); g.rotate(ang(b)); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(1, 0, 4, 2, 0, 0, TAU); g.fill(); },
    smg(g, b, p) { trail(g, b, 30, 2.5, p.c, 0.7); g.rotate(ang(b)); g.fillStyle = '#fff'; g.fillRect(-5, -1, 10, 2); },
    revolver(g, b, p) { trail(g, b, 40, 4, p.c, 0.6); g.rotate(ang(b)); g.fillStyle = p.a; g.beginPath(); g.ellipse(0, 0, 6, 3.2, 0, 0, TAU); g.fill(); g.fillStyle = p.c; g.beginPath(); g.ellipse(2, 0, 3, 2.2, 0, 0, TAU); g.fill(); },
    shotgun(g, b, p, t) { trail(g, b, 14, 3, p.c, 0.6); g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fill(); g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(0, 0, 1.6 + Math.sin(t * 30) * 0.4, 0, TAU); g.fill(); },
    laser(g, b, p) { trail(g, b, 46, 3.5, p.c, 0.8); g.rotate(ang(b)); g.fillStyle = '#fff'; g.fillRect(-12, -1.2, 18, 2.4); },
    railgun(g, b, p, t) { trail(g, b, 120, 6, p.c, 0.5); g.rotate(ang(b)); g.fillStyle = '#fff'; g.fillRect(-18, -1.5, 26, 3); g.strokeStyle = p.a; g.lineWidth = 1.2; g.beginPath(); for (let x = -40; x <= 6; x += 3) g.lineTo(x, Math.sin(x * 0.6 + t * 40) * 3.5); g.stroke(); },
    rocket(g, b, p, t) { g.rotate(ang(b)); g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-18 - Math.random() * 8, -3); g.lineTo(-18 - Math.random() * 8, 3); g.closePath(); g.fill(); g.fillStyle = W.rocket.l; g.fillRect(-8, -3, 12, 6); g.fillStyle = p.a; g.beginPath(); g.moveTo(4, -3); g.lineTo(9, 0); g.lineTo(4, 3); g.closePath(); g.fill(); g.fillStyle = W.rocket.d; g.fillRect(-9, -5, 3, 2); g.fillRect(-9, 3, 3, 2); },
    frost(g, b, p, t) { trail(g, b, 22, 4, p.c, 0.5); g.rotate(t * 8); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(-Math.cos(a) * 7, -Math.sin(a) * 7); g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } g.stroke(); },
    volt(g, b, p, t) { trail(g, b, 20, 3, p.c, 0.6); g.rotate(ang(b)); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-11, 0); g.lineTo(-4, -4 + Math.sin(t * 50) * 2); g.lineTo(1, 3); g.lineTo(11, 0); g.stroke(); g.strokeStyle = p.c; g.lineWidth = 1; g.stroke(); },
    disc(g, b, p, t) { g.rotate(t * 26); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.stroke(); g.fillStyle = p.c; g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1; for (let i = 0; i < 3; i++) { const a = i * 2.094; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a + 0.5) * 13, Math.sin(a + 0.5) * 13); g.stroke(); } },
    charge(g, b, p) { const L = 10 + 16 * (b.big || 0); trail(g, b, 30 + 40 * (b.big || 0), 6 + 6 * (b.big || 0), p.c, 0.5); g.rotate(ang(b)); g.beginPath(); g.ellipse(0, 0, L, 4 + 4 * (b.big || 0), 0, 0, TAU); g.fillStyle = '#e8feff'; g.fill(); g.strokeStyle = p.c; g.lineWidth = 2; g.stroke(); },
    quake(g, b, p) { const k = Math.min(1, b.t * 4); g.strokeStyle = p.c; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * 0.3; g.beginPath(); g.arc(-Math.sign(b.vx) * i * 9, 6, 8 + i * 5 + 6 * k, Math.PI, TAU); g.stroke(); } g.globalAlpha = 1; },
    prism(g, b, p, t) { trail(g, b, 24, 3, `hsl(${(t * 600) % 360},100%,75%)`, 0.6); g.rotate(ang(b)); g.fillStyle = '#fff'; g.strokeStyle = p.c; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, 0); g.lineTo(0, -3); g.lineTo(9, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.stroke(); },
    mortar(g, b, p, t) { trail(g, b, 18, 5, p.c, 0.4); g.rotate(t * 6); g.fillStyle = W.mortar.d; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.strokeStyle = p.c; g.lineWidth = 2; g.stroke(); g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, 3 + Math.sin(t * 20), 0, TAU); g.fill(); },
  };
  // Comète : étoile tournante, chevelure en éventail et poussière d'or ; éclat chercheur : petite étoile cyan à queue courbe.
  SHOTS.comet = function (g, b, p, t) {
    trail(g, b, 54, 9, p.c, 0.45); trail(g, b, 30, 4, '#ffffff', 0.6);
    g.save(); g.globalCompositeOperation = 'lighter'; E.glowAt(g, p.a, 0, 0, 16, 0.5); g.restore();
    g.rotate(t * 9); star(g, 0, 0, 9, 3.8, p.c); star(g, 0, 0, 5, 2.2, '#ffffff');
  };
  SHOTS.shard = function (g, b, p, t) { trail(g, b, 18, 3, p.a, 0.7); g.rotate(t * 14); star(g, 0, 0, 4.5, 1.8, '#e8feff'); };
  SHOTS.volt = SHOTS.volt; SHOTS.voltarc = SHOTS.volt;
  // Projectile du joueur. Les armes maîtrisées ont un halo plus large (niveau 2) puis des étincelles (niveau 3).
  V.drawShot = function (g, b, y, clock) {
    const draw = SHOTS[b.kind]; if (!draw) return false;
    const p = { c: b.col || V.col(b.kind), a: (W[b.kind] || {}).a || '#fff', d: (W[b.kind] || {}).d || '#111', l: (W[b.kind] || {}).l || '#fff' }, lv = b.lv || 0;
    E.glowAt(g, p.c, b.x, y, (b.kind === 'mortar' || b.kind === 'rocket' ? 20 : 13) + lv * 3, 0.9);
    g.save(); g.translate(b.x, y); draw(g, b, p, b.t || 0); g.restore();
    if (lv >= 3 && V.level() === 2 && Math.random() < 0.3) E.emit(b.x, y, 1, { c: '#ffd34d', sp: 40, life: 0.25, size: 4 });
    return true;
  };

  // ───────────── Éclair de tir, impacts, explosions ─────────────
  V.muzzle = function (id, x, y, dir, lv) {
    const p = W[id] || W.blaster, big = id === 'revolver' || id === 'railgun' || id === 'rocket' || id === 'shotgun' || id === 'mortar' || id === 'comet';
    E.emit(x, y, 1, { c: p.c, life: 0.08, size: big ? 26 : 14 });
    if (V.level() > 0) E.emit(x + dir * 4, y, 1, { c: '#ffffff', life: 0.05, size: big ? 16 : 9, kind: 2 }); // 4.9 : cœur blanc du coup de feu
    if (V.level() > 0) E.emit(x, y, n(big ? 6 : 3), { c: p.l, sp: big ? 260 : 160, life: 0.18, size: 5, ang: dir > 0 ? 0 : Math.PI, spread: 0.5, kind: 1 });
    if ((id === 'revolver' || id === 'rocket' || id === 'mortar') && V.level() === 2) E.emit(x, y, 3, { c: '#6a6478', sp: 40, life: 0.6, size: 9, g: -40, kind: 3 });
    if (lv >= 3 && V.level() === 2) E.emit(x, y, 2, { c: '#ffd34d', sp: 120, life: 0.3, size: 4, kind: 1 });
  };
  // 4.9 finition : chaque impact a un éclat blanc bref, des étincelles qui rebondissent à l'opposé du tir, et les armes
  // lourdes une petite secousse (bornée, coupée avec « secousses » ou les effets au minimum). Rien n'est ajouté à l'écran
  // au-delà de quelques particules courtes : la lisibilité passe avant le spectacle.
  const HEAVY = { railgun: 3, revolver: 2.5, rocket: 3.5, mortar: 3.5, charge: 2, quake: 2.5, comet: 2.5 };
  V.impact = function (b, x, y) {
    const lvl = V.level(), back = Math.atan2(b.va || 0, -(b.vx || 1)), heavy = HEAVY[b.kind] * (b.kind === 'charge' ? (b.big || 0) + 0.5 : 1);
    if (lvl > 0) { E.emit(x, y, 1, { c: '#ffffff', life: 0.07, size: heavy ? 20 : 12, kind: 2 }); E.emit(x, y, n(heavy ? 4 : 2), { c: '#fff6d8', sp: heavy ? 300 : 200, life: 0.16, size: 3, ang: back, spread: 0.9, kind: 1 }); }
    if (heavy && lvl === 2) E.shake(Math.min(4, heavy), 0.07);
    V.impactKind(b, x, y);
  };
  V.impactKind = function (b, x, y) {
    const id = b.kind, p = W[id] || { c: b.col || '#ffd34d', l: '#fff' }, c = b.col || p.c;
    if (id === 'frost') { E.emit(x, y, n(6), { c: '#e6fbff', sp: 140, life: 0.4, size: 5 }); return; }
    if (id === 'volt' || id === 'voltarc') { E.emit(x, y, n(5), { c, sp: 260, life: 0.2, size: 6, kind: 1 }); return; }
    if (id === 'railgun' || id === 'laser') { E.emit(x, y, 1, { c, life: 0.18, size: 22, kind: 2 }); E.emit(x, y, n(4), { c: '#fff', sp: 220, life: 0.2, size: 5, kind: 1 }); return; }
    if (id === 'revolver') { E.emit(x, y, 1, { c, life: 0.2, size: 26, kind: 2 }); E.emit(x, y, n(7), { c, sp: 300, life: 0.3, size: 6, kind: 1 }); return; }
    if (id === 'comet' || id === 'shard') { E.emit(x, y, 1, { c: id === 'shard' ? '#7df9ff' : '#ffe27a', life: 0.18, size: id === 'shard' ? 14 : 26, kind: 2 }); E.emit(x, y, n(id === 'shard' ? 3 : 6), { c: '#fffbe6', sp: 220, life: 0.3, size: 5, kind: 1 }); return; }
    if (id === 'prism') { E.emit(x, y, n(3), { c: `hsl(${(E.clock * 600) % 360},100%,70%)`, sp: 160, life: 0.25, size: 5 }); return; }
    E.emit(x, y, n(id === 'shotgun' ? 3 : 4), { c, sp: 180, life: 0.22, size: 5, kind: id === 'smg' ? 1 : 0 });
  };
  // 4.6 : nova du sceau stellaire — double anneau or/cyan et étoiles qui jaillissent (en plus de l'explosion de zone).
  V.cometNova = function (x, y, radius, col) {
    E.emit(x, y, 1, { c: '#ffffff', life: 0.12, size: radius * 0.6, kind: 2 });
    E.emit(x, y, 1, { c: '#7df9ff', life: 0.45, size: radius * 1.3, kind: 2 });
    if (V.level() > 0) E.emit(x, y, n(10), { c: col || '#ffe27a', sp: 340, life: 0.5, size: 6, kind: 1 });
  };
  // Sceau stellaire posé sur un ennemi : étoile qui tourne et se resserre jusqu'à l'explosion.
  V.drawSigil = function (g, x, y, left, total, t) {
    const k = Math.max(0, Math.min(1, left / total)), R = 10 + 10 * k;
    g.save(); g.translate(x, y); g.rotate(t * 6); g.globalAlpha = 0.85;
    g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, 0, TAU * (1 - k) + 0.01); g.stroke();
    star(g, 0, 0, 7, 3, '#ffe27a'); star(g, 0, 0, 3.5, 1.5, '#ffffff'); g.restore();
  };
  // Explosion en couches : éclair blanc, anneau coloré, braises, fumée (si les effets le permettent).
  V.explosion = function (x, y, radius, col) {
    const c = col || '#ff9f1c';
    E.emit(x, y, 1, { c: '#fff4d6', life: 0.12, size: radius * 0.7 });
    E.emit(x, y, 1, { c, life: 0.35, size: radius, kind: 2 });
    E.emit(x, y, n(14), { c, sp: 320, life: 0.45, size: 8 });
    if (V.level() > 0) E.emit(x, y, n(8), { c: '#ffd34d', sp: 420, life: 0.35, size: 6, kind: 1, g: 300 });
    if (V.level() === 2) E.emit(x, y, 5, { c: '#4a4458', sp: 70, life: 0.9, size: 16, g: -50, kind: 3 });
  };
  // Disparition d'un ennemi : dissolution dans sa couleur, petits éclats (taille selon l'ennemi).
  V.defeat = function (x, y, w, col) {
    E.emit(x, y, 1, { c: col, life: 0.25, size: w * 0.9, kind: 2 });
    E.emit(x, y, n(Math.min(12, 4 + Math.round(w / 8))), { c: col, sp: 220, life: 0.5, size: 6, g: 200 });
  };

  // ───────────── Glissade (4.4) : poussière au sol et fines lignes de vitesse derrière le joueur ─────────────
  V.slideFx = function (x, y, facing, ground, dt, run) {
    if (V.level() === 0) return;
    if (ground && Math.random() < dt * (V.level() === 2 ? 70 : 35)) E.emit(x - facing * 10, y - 2, 1, { c: run ? '#cfd6ff' : '#d8dcff', sp: 90, life: 0.4, size: 6, ang: facing > 0 ? Math.PI + 0.3 : -0.3, spread: 0.4, g: -40 });
    if (Math.random() < dt * 40) E.emit(x - facing * 24, y - 10 - Math.random() * 22, 1, { c: '#ffffff', sp: 420, life: 0.16, size: 6, ang: facing > 0 ? Math.PI : 0, spread: 0.05, kind: 1 });
  };

  // ───────────── Compétences : lancement et présence à l'écran ─────────────
  const SKILL_COL = { jetpack: '#ffb13e', shield: '#7df9ff', hyper: '#ff9f1c', laser: '#ff3e6c', bomb: '#ff9f1c', magnet: '#c77dff', drone: '#3ef2ff', cryo: '#9fe6ff', vortex: '#b44dff' };
  V.skillCast = function (id, x, y, facing) {
    const c = SKILL_COL[id] || '#ffffff';
    E.emit(x, y, 1, { c: '#ffffff', life: 0.18, size: 30, kind: 2 }); E.emit(x, y, 1, { c, life: 0.4, size: 56, kind: 2 });
    if (id === 'jetpack') E.emit(x, y + 20, n(12), { c, sp: 260, life: 0.4, size: 7, ang: Math.PI / 2, spread: 0.6 });
    else if (id === 'hyper') E.emit(x, y, n(10), { c, sp: 520, life: 0.3, size: 8, ang: facing > 0 ? Math.PI : 0, spread: 0.3, kind: 1 });
    else if (id === 'laser') E.emit(x + facing * 20, y, n(8), { c, sp: 200, life: 0.3, size: 6, ang: facing > 0 ? 0 : Math.PI, spread: 0.8 });
    else if (id === 'magnet') for (let k = 0; k < 3; k++) E.emit(x, y, 1, { c, life: 0.4 + k * 0.15, size: 60 + k * 40, kind: 2 });
    else if (id === 'drone') E.emit(x, y - 40, n(8), { c, sp: 140, life: 0.4, size: 5 });
    else E.emit(x, y, n(10), { c, sp: 240, life: 0.4, size: 6 });
    E.shake(3, 0.12);
  };
  // Bouclier : bulle à facettes qui tourne ; elle éclate à la fin (V.shieldPop).
  V.drawShield = function (g, x, y, left, t) {
    const k = Math.min(1, left / 0.6), r = 33 + Math.sin(t * 6) * 1.5;
    E.glowAt(g, '#7df9ff', x, y, 52, 0.3 * k); g.save(); g.translate(x, y); g.rotate(t * 0.8);
    g.strokeStyle = `rgba(125,249,255,${0.85 * k})`; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 6; i++) { const a = (i * TAU) / 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
    g.globalAlpha = 0.35 * k; g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
    if (left < 0.6 && Math.floor(t * 12) % 2) { g.globalAlpha = 0.5; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, r + 3, 0, TAU); g.stroke(); } // va lâcher
    g.restore();
  };
  V.shieldPop = (x, y) => { E.emit(x, y, 1, { c: '#7df9ff', life: 0.3, size: 50, kind: 2 }); E.emit(x, y, n(10), { c: '#bff9ff', sp: 200, life: 0.35, size: 5, kind: 1 }); };
  // Hypervitesse : images rémanentes derrière le joueur (couleur de la compétence).
  V.hyperTrail = (g, x, y, facing, t) => { for (let i = 1; i <= 3; i++) { g.globalAlpha = 0.25 / i; E.glowAt(g, '#ff9f1c', x - facing * i * 14, y, 26 - i * 4, 1); } g.globalAlpha = 1; if (V.level() > 0 && Math.random() < 0.4) E.emit(x - facing * 10, y + (Math.random() - 0.5) * 30, 1, { c: '#ffd34d', sp: 300, life: 0.2, size: 7, ang: facing > 0 ? Math.PI : 0, spread: 0.1, kind: 1 }); };

  // ───────────── Jetpack visible sur le personnage (4.4.1) ─────────────
  // Deux réservoirs dans le dos, buses, flammes qui s'allongent avec la poussée, lueur ; une sangle passe devant le buste.
  // Placé d'après le dos et le cou de chaque personnage (même repère que les tenues des skins) ; le héros est plus grand.
  const JET_AT = { hero: { back: -11, neck: -50 }, sprite: { back: -12, neck: -32 } };
  const jetAnchor = id => { const ch = LR.D && LR.D.byId(LR.D.CHARACTERS, id), A = LR.SkinArt && LR.SkinArt.ANCHOR; if (ch && ch.kind === 'hero') return JET_AT.hero; if (ch && ch.kind === 'sprite') return JET_AT.sprite; return (A && A[id]) || (A && A.luma) || { back: -14, neck: -28 }; };
  V.drawJetpack = function (g, charId, x, y, facing, t, thrust) {
    const a = jetAnchor(charId), bx = a.back - 5, top = a.neck - 2, h = 19;
    g.save(); g.translate(x, y); g.scale(facing < 0 ? -1 : 1, 1); g.lineJoin = 'round';
    for (const dx of [-3.5, 2.5]) {
      const gr = g.createLinearGradient(bx + dx - 3, 0, bx + dx + 3, 0); gr.addColorStop(0, '#5a6278'); gr.addColorStop(0.5, '#c9d2e8'); gr.addColorStop(1, '#3a4054');
      g.fillStyle = gr; g.strokeStyle = '#07080c'; g.lineWidth = 1.2; g.beginPath(); g.roundRect ? g.roundRect(bx + dx - 3, top, 6, h, 3) : g.rect(bx + dx - 3, top, 6, h); g.fill(); g.stroke();
      g.fillStyle = '#ffb13e'; g.fillRect(bx + dx - 3, top + 5, 6, 1.6); // bande
      g.fillStyle = '#2a2e3c'; g.beginPath(); g.moveTo(bx + dx - 2.4, top + h); g.lineTo(bx + dx + 2.4, top + h); g.lineTo(bx + dx + 3.2, top + h + 3.5); g.lineTo(bx + dx - 3.2, top + h + 3.5); g.closePath(); g.fill(); g.stroke(); // buse
      const L = (8 + Math.random() * 6) * thrust, fx = bx + dx, fy = top + h + 3.5;
      g.fillStyle = '#ff6a1f'; g.beginPath(); g.moveTo(fx - 3, fy); g.quadraticCurveTo(fx, fy + L * 1.4, fx + 3, fy); g.fill();
      g.fillStyle = '#fff1a8'; g.beginPath(); g.moveTo(fx - 1.6, fy); g.quadraticCurveTo(fx, fy + L * 0.8, fx + 1.6, fy); g.fill();
      g.globalCompositeOperation = 'lighter'; E.glowAt(g, '#ff9f1c', fx, fy + 4, 10 + L, 0.6); g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  };
  V.jetpackStrap = function (g, charId, x, y, facing) { const a = jetAnchor(charId); g.save(); g.translate(x, y); g.scale(facing < 0 ? -1 : 1, 1); g.strokeStyle = '#3a4054'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.back + 1, a.neck + 1); g.lineTo(a.back + 14, a.neck + 12); g.stroke(); g.strokeStyle = '#ffb13e'; g.lineWidth = 0.8; g.stroke(); g.restore(); };
  V.jetpackFx = (x, y, facing, dt) => { if (V.level() === 0) return; if (Math.random() < dt * 30) E.emit(x - facing * 14, y, 1, { c: '#ff9f1c', sp: 160, life: 0.3, size: 6, ang: Math.PI / 2, spread: 0.35 }); if (V.level() === 2 && Math.random() < dt * 8) E.emit(x - facing * 14, y + 6, 1, { c: '#5a5468', sp: 40, life: 0.8, size: 10, g: -30, kind: 3 }); };

  // ───────────── Luckenson : pare-feu et Rollback ─────────────
  // Pare-feu : fin anneau de code vert ; il se remplit pendant la recharge et brille quand il est prêt.
  V.drawFirewall = function (g, x, y, k, t) {
    const ready = k >= 1, r = 30; g.save(); g.lineWidth = ready ? 2 : 1.4; g.strokeStyle = ready ? 'rgba(77,255,184,0.75)' : 'rgba(77,255,184,0.3)';
    g.setLineDash([4, 3]); g.lineDashOffset = -t * 20; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); g.stroke(); g.setLineDash([]);
    if (ready && V.level() > 0) { g.globalCompositeOperation = 'lighter'; E.glowAt(g, '#4dffb8', x, y, 40, 0.18 + 0.06 * Math.sin(t * 4)); }
    g.restore();
  };
  V.firewallPop = (x, y) => { E.emit(x, y, 1, { c: '#4dffb8', life: 0.35, size: 54, kind: 2 }); E.emit(x, y, n(12), { c: '#b8ffe0', sp: 260, life: 0.4, size: 5, kind: 1 }); for (let i = 0; i < 4; i++) E.floatText('01'[i % 2], x + (Math.random() - 0.5) * 50, y - 20 - Math.random() * 20, '#4dffb8', 11); };
  // Rollback : anneaux successifs, colonne de lumière, éclats de code qui convergent puis explosent.
  V.rollback = function (x, y) {
    for (let i = 0; i < 4; i++) E.emit(x, y, 1, { c: i % 2 ? '#ffffff' : '#4dffb8', life: 0.4 + i * 0.18, size: 60 + i * 70, kind: 2 });
    E.emit(x, y, n(40), { c: '#4dffb8', sp: 520, life: 0.8, size: 7, kind: 1 });
    E.emit(x, y - 40, n(16), { c: '#ffffff', sp: 160, life: 1, size: 9, ang: -Math.PI / 2, spread: 0.25, g: -200 });
    for (let i = 0; i < 10; i++) E.floatText(['{', '}', ';', '0', '1', '</>'][i % 6], x + Math.cos(i) * 70, y + Math.sin(i * 1.7) * 50, '#4dffb8', 14);
  };

  // ───────────── Mise en scène des boss ─────────────
  // Entrée (2,2 s, la partie continue) : bandes de cinéma fines, voile à la couleur du boss, carte de nom ;
  // atterrissage (onde au sol) ; changement de phase (éclat) ; mort (explosions en chaîne puis souffle final).
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
  V.bossIntro = function (g, fx, def, VW, VH, safeB) {
    const t = fx.intro; if (t >= 2.4) return;
    const k = t < 0.35 ? ease(t / 0.35) : t > 1.9 ? 1 - ease((t - 1.9) / 0.5) : 1, bar = Math.round(VH * 0.075 * k);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    const w = g.canvas.width, h = g.canvas.height, sx = w / VW;
    g.fillStyle = 'rgba(2,0,10,0.82)'; g.fillRect(0, 0, w, bar * sx); g.fillRect(0, h - bar * sx, w, bar * sx);
    g.globalAlpha = 0.18 * k; const gr = g.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, def.col); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // Carte de nom : glisse depuis la gauche, au-dessus de la bande du bas.
    const slide = ease((t - 0.25) / 0.45) * k, x = (-260 + 290 * slide) * sx, y = h - (bar + 18 + (safeB || 0)) * sx;
    g.globalAlpha = k; g.fillStyle = def.col; g.fillRect(x, y - 3 * sx, 240 * sx, 3 * sx);
    g.font = `italic 900 ${Math.round(26 * sx)}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.shadowColor = def.col; g.shadowBlur = 18 * sx;
    g.fillText(def.name, x, y - 10 * sx); g.shadowBlur = 0;
    g.font = `800 ${Math.round(12 * sx)}px system-ui, sans-serif`; g.fillStyle = def.col2 || '#ffd34d'; g.fillText(String(def.title || '').toUpperCase(), x, y + 14 * sx);
    g.restore();
  };
  // 4.9 finition : cinématique des boss spéciaux, dessinée par-dessus l'arène figée. Une entrée propre à chaque boss
  // (rise : surgit du sol · fall : tombe du ciel · emerge : jaillit des eaux · glitch : se recompose · flame : brasier ·
  // shadow : les ténèbres se referment), un projecteur à sa couleur, puis sa carte d'identité et « COMBAT ! ».
  const ENTRY = { racines: 'rise', arbremere: 'rise', colosse: 'flame', seigneur: 'flame', titan: 'fall', archonte: 'fall', leviathan: 'emerge',
    roiombres: 'shadow', x_oeil: 'shadow', neant: 'glitch', trame: 'glitch', oublie: 'glitch', roi: 'glitch' };
  V.entryOf = id => ENTRY[id] || 'fall';
  V.bossCinematic = function (g, c, b, VW, VH, GY, camX, clock) {
    const def = b.def, t = c.t, d = Math.max(0.5, c.dur), lvl = V.level(), style = V.entryOf(c.id);
    const inK = ease(t / 0.3), outK = t > d - 0.35 ? 1 - ease((t - d + 0.35) / 0.35) : 1, k = Math.min(inK, outK);
    const bx = b.x - camX, by = GY - b.alt - b.h / 2;
    g.save();
    // Voile : tout s'assombrit sauf un projecteur sur le boss.
    const spot = g.createRadialGradient(bx, by, b.h * 0.3, bx, by, Math.max(VW, VH) * 0.75);
    spot.addColorStop(0, 'rgba(0,0,0,0)'); spot.addColorStop(0.35, 'rgba(2,0,10,' + (0.35 * k) + ')'); spot.addColorStop(1, 'rgba(2,0,10,' + (0.8 * k) + ')');
    g.fillStyle = spot; g.fillRect(0, 0, VW, VH);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22 * k;
    const halo = g.createRadialGradient(bx, by, 0, bx, by, b.h * 1.6); halo.addColorStop(0, def.col); halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // Entrée propre au boss (quelques particules seulement, moins encore avec les effets réduits).
    const arrive = t < d * 0.45, many = lvl === 2 ? 1 : 0.4;
    if (lvl > 0 && arrive && Math.random() < 0.9 * many) {
      if (style === 'rise') E.emit(bx + camX + (Math.random() - 0.5) * b.w, GY - 4, 2, { c: '#7a5a3a', sp: 260, life: 0.7, size: 8, ang: -Math.PI / 2, spread: 0.7, g: 700 });
      if (style === 'fall') E.emit(bx + camX + (Math.random() - 0.5) * b.w * 0.6, by - b.h, 2, { c: def.col2 || '#ffffff', sp: 520, life: 0.35, size: 5, ang: Math.PI / 2, spread: 0.2 });
      if (style === 'emerge') E.emit(bx + camX + (Math.random() - 0.5) * b.w, GY - 4, 3, { c: '#6fd8ff', sp: 380, life: 0.8, size: 6, ang: -Math.PI / 2, spread: 0.5, g: 800 });
      if (style === 'flame') E.emit(bx + camX + (Math.random() - 0.5) * b.w, GY - 10, 3, { c: Math.random() < 0.5 ? '#ff7a1a' : '#ffd34d', sp: 160, life: 0.9, size: 7, ang: -Math.PI / 2, spread: 0.9, g: -120 });
      if (style === 'shadow') E.emit(bx + camX + (Math.random() - 0.5) * VW * 0.8, by + (Math.random() - 0.5) * VH * 0.5, 1, { c: '#1a0630', sp: 40, life: 1, size: 26, kind: 3 });
    }
    if (style === 'glitch' && arrive) { // tranches décalées en rouge et bleu, comme une image qui se recompose
      g.globalAlpha = 0.5 * k;
      for (let i = 0; i < 6; i++) { const y = by - b.h + ((clock * 900 + i * 53) % (b.h * 2)); g.fillStyle = i % 2 ? 'rgba(255,40,90,.55)' : 'rgba(40,220,255,.55)'; g.fillRect(bx - b.w * 0.9 + Math.sin(clock * 40 + i) * 14, y, b.w * 1.8, 3 + (i % 3)); }
      g.globalAlpha = 1;
    }
    if (style === 'shadow') { g.fillStyle = 'rgba(8,0,20,' + (0.35 * k * (arrive ? 1 : 0.4)) + ')'; g.fillRect(0, 0, VW, VH); }
    // Bandes de cinéma.
    const bar = Math.round(VH * 0.1 * k);
    g.fillStyle = 'rgba(2,0,10,0.92)'; g.fillRect(0, 0, VW, bar); g.fillRect(0, VH - bar, VW, bar);
    // Carte d'identité : le lieu, le nom (grandit), le titre.
    const card = ease((t - d * 0.42) / 0.4) * outK;
    if (card > 0) {
      const cx = VW / 2, cy = VH * 0.42, sc = 0.85 + 0.15 * card; // sous la barre de vie du boss (HUD)
      g.globalAlpha = card; g.textAlign = 'center';
      g.font = '800 13px system-ui, sans-serif'; g.fillStyle = def.col2 || '#ffd34d'; g.fillText(c.where, cx, cy - 34);
      g.save(); g.translate(cx, cy); g.scale(sc, sc);
      g.font = 'italic 900 40px system-ui, sans-serif'; g.shadowColor = def.col; g.shadowBlur = 24; g.fillStyle = '#ffffff'; g.fillText((LR.T || String)(def.name).toUpperCase(), 0, 0);
      g.restore();
      g.fillStyle = def.col; g.fillRect(cx - 150 * card, cy + 12, 300 * card, 3);
      g.font = '800 14px system-ui, sans-serif'; g.fillStyle = '#ffffff'; g.fillText((LR.T || String)(String(def.title || '')).toUpperCase(), cx, cy + 34);
    }
    if (t > d - 0.45) { g.globalAlpha = Math.min(1, (t - d + 0.45) / 0.15) * outK; g.textAlign = 'center'; g.font = 'italic 900 34px system-ui, sans-serif'; g.fillStyle = '#ffd34d'; g.shadowColor = '#ff5df0'; g.shadowBlur = 20; g.fillText('COMBAT !', VW / 2, VH * 0.52); g.shadowBlur = 0; }
    if (t > 0.4 && t < d - 0.4) { g.globalAlpha = 0.75 * k; g.textAlign = 'center'; g.font = '700 12px system-ui, sans-serif'; g.fillStyle = '#ffffff'; g.fillText('Toucher pour passer ›', VW / 2, VH * 0.42 + 64); } // au-dessus des commandes tactiles
    g.restore();
  };
  V.bossLand = function (b, GY) {
    const x = b.x, y = GY - b.alt; E.emit(x, y, 1, { c: b.def.col, life: 0.5, size: b.w * 1.4, kind: 2 }); E.emit(x, y, 1, { c: '#ffffff', life: 0.3, size: b.w * 0.8, kind: 2 });
    E.emit(x, y - 6, n(16), { c: b.def.col2 || '#ffffff', sp: 380, life: 0.6, size: 7, ang: -Math.PI / 2, spread: 1.4, g: 600 });
    if (V.level() === 2) E.emit(x, y - 8, 8, { c: '#5a5468', sp: 120, life: 0.9, size: 18, g: -30, kind: 3 });
    E.shake(9, 0.35);
  };
  V.bossPhase = function (b, cy) {
    E.emit(b.x, cy, 1, { c: '#ffffff', life: 0.25, size: b.w, kind: 2 }); E.emit(b.x, cy, 1, { c: b.def.col, life: 0.55, size: b.w * 1.8, kind: 2 });
    E.emit(b.x, cy, n(22), { c: b.def.col, sp: 480, life: 0.6, size: 9 }); E.flash = Math.max(E.flash || 0, 0.25); E.shake(8, 0.35);
  };
  // Appelée chaque image pendant la mort : renvoie true pour la grande explosion finale (une seule fois).
  V.bossDeath = function (b, cy, fx) {
    const t = b.deathT; fx.booms = fx.booms || 0;
    const at = [0.15, 0.45, 0.75, 1.05];
    if (fx.booms < at.length && t >= at[fx.booms]) { fx.booms++; V.explosion(b.x + (Math.random() - 0.5) * b.w * 0.8, cy + (Math.random() - 0.5) * b.h * 0.6, 50 + fx.booms * 12, fx.booms % 2 ? b.def.col : b.def.col2 || '#ffd34d'); E.shake(5 + fx.booms * 2, 0.2); }
    if (!fx.final && t >= 1.35) { fx.final = true; V.explosion(b.x, cy, b.w * 1.6, b.def.col); E.emit(b.x, cy, 1, { c: '#ffffff', life: 0.5, size: b.w * 2.4, kind: 2 }); E.flash = Math.max(E.flash || 0, 0.55); E.shake(14, 0.5); return true; }
    return false;
  };
})(window.LR = window.LR || {});
