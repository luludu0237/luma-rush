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
  };
  V.COLORS = W;
  V.col = id => (W[id] || W.blaster).c;

  // ───────────── Intensité des effets (Réglages → Effets visuels) ─────────────
  // full : tout ; reduced : moitié des particules, pas de fumée ; min : l'essentiel (impacts, explosions simplifiées).
  V.level = () => (E.opts.fx === 'min' ? 0 : E.opts.fx === 'reduced' || (E.low && E.low()) ? 1 : 2);
  const n = k => (V.level() === 2 ? k : V.level() === 1 ? Math.ceil(k / 2) : Math.min(k, 2));

  // ───────────── Modèles des armes (vectoriels, canon vers la droite, poignée près de l'origine) ─────────────
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const box = (g, x, y, w, h, fill, r = 1.5) => { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); g.stroke(); };
  const MODELS = {
    blaster(g, p, t) { box(g, -6, -4, 14, 7, p.d, 3); box(g, 7, -2.5, 8, 4, p.l, 1.5); box(g, -5, 2, 4, 6, p.d); g.fillStyle = p.c; g.beginPath(); g.arc(1, -0.5, 2.2 + Math.sin(t * 8) * 0.4, 0, TAU); g.fill(); },
    smg(g, p) { box(g, -7, -4, 15, 6, p.d); box(g, 8, -2.5, 6, 3, p.l, 1); box(g, -2, 2, 3.5, 8, p.d); box(g, -6, 2, 3.5, 5, p.d); g.fillStyle = p.c; g.fillRect(-5, -2.5, 10, 1.6); },
    revolver(g, p) { box(g, -4, -4, 20, 4.5, p.l, 1); g.fillStyle = p.d; g.beginPath(); g.arc(-1, -1, 4, 0, TAU); g.fill(); g.stroke(); box(g, -7, 0, 5, 8, p.a, 2); g.fillStyle = p.c; g.fillRect(-4, -4.6, 18, 1); },
    shotgun(g, p) { box(g, -14, -2, 9, 5, p.a, 2); box(g, -6, -4, 24, 3, p.d, 1); box(g, -6, -1, 24, 3, p.d, 1); box(g, 2, 1.5, 9, 3, p.a, 1.5); g.fillStyle = p.c; g.fillRect(16, -4, 2, 6); },
    laser(g, p) { box(g, -6, -4, 18, 6, p.d, 3); box(g, -4, 2, 4, 6, p.a); g.fillStyle = p.c; g.beginPath(); g.arc(12, -1, 2.4, 0, TAU); g.fill(); g.fillStyle = p.a; g.beginPath(); g.moveTo(0, -4); g.lineTo(4, -8); g.lineTo(8, -4); g.closePath(); g.fill(); },
    railgun(g, p, t) { box(g, -10, -3, 10, 7, p.d, 2); box(g, 0, -5, 22, 2.5, p.d, 1); box(g, 0, 1.5, 22, 2.5, p.d, 1); for (let i = 0; i < 4; i++) { g.fillStyle = (Math.floor(t * 6) + i) % 4 === 0 ? p.a : p.c; g.fillRect(3 + i * 5, -2.3, 2.5, 3.6); } box(g, -8, 4, 4, 6, p.d); },
    rocket(g, p) { box(g, -14, -5, 30, 9, p.d, 3); g.fillStyle = p.a; g.beginPath(); g.moveTo(16, -4); g.lineTo(22, -0.5); g.lineTo(16, 3); g.closePath(); g.fill(); g.stroke(); box(g, -4, 4, 4, 6, p.d); g.fillStyle = p.l; g.fillRect(-10, -3, 3, 5); g.fillRect(-4, -3, 3, 5); },
    frost(g, p, t) { box(g, -8, -5, 14, 10, p.d, 4); box(g, 6, -2.5, 6, 5, p.l, 1.5); box(g, -5, 4, 4, 6, p.d); g.save(); g.translate(14, 0); g.rotate(t * 2); g.strokeStyle = p.c; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(-Math.cos(a) * 4, -Math.sin(a) * 4); g.lineTo(Math.cos(a) * 4, Math.sin(a) * 4); } g.stroke(); g.restore(); },
    voltarc(g, p, t) { box(g, -8, -3, 12, 7, p.d, 2); box(g, -6, 3, 4, 6, p.d); for (let i = 0; i < 3; i++) box(g, 4 + i * 3, -5 + i, 2.5, 10 - i * 2, p.a, 1); g.strokeStyle = p.c; g.beginPath(); g.moveTo(13, -4); g.lineTo(16 + Math.sin(t * 30) * 2, -1); g.lineTo(14, 1); g.lineTo(18, 3); g.stroke(); },
    disc(g, p, t) { box(g, -8, -2, 18, 5, p.d, 2); box(g, -5, 3, 4, 6, p.d); g.save(); g.translate(4, -5); g.rotate(t * 6); g.fillStyle = p.c; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.fillStyle = p.d; g.beginPath(); g.arc(0, 0, 1.8, 0, TAU); g.fill(); g.restore(); },
    mines(g, p, t) { box(g, -9, -5, 16, 9, p.d, 2); box(g, 7, -3, 5, 5, p.l, 1); box(g, -6, 4, 4, 6, p.d); g.fillStyle = Math.sin(t * 8) > 0 ? p.c : p.a; g.beginPath(); g.arc(-1, -0.5, 2.6, 0, TAU); g.fill(); },
    charge(g, p, t, k) { box(g, -10, -5, 16, 10, p.d, 4); box(g, 6, -3, 10, 6, p.l, 2); box(g, -7, 4, 4, 6, p.d); g.fillStyle = p.c; g.globalAlpha *= 0.5 + 0.5 * (k || 0); g.beginPath(); g.arc(-2, 0, 3 + 2 * (k || 0) + Math.sin(t * 12) * 0.5, 0, TAU); g.fill(); },
    quake(g, p) { box(g, -8, -1.5, 22, 3, p.a, 1); box(g, 12, -8, 9, 16, p.d, 2); g.fillStyle = p.c; g.fillRect(14, -6, 5, 2); g.fillRect(14, 4, 5, 2); },
    prism(g, p, t) { box(g, -8, -3, 12, 6, p.d, 2); box(g, -6, 3, 4, 6, p.d); g.save(); g.translate(9, 0); g.rotate(Math.sin(t * 3) * 0.3); g.fillStyle = p.l; g.beginPath(); g.moveTo(-4, -6); g.lineTo(6, 0); g.lineTo(-4, 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = p.c; g.globalAlpha *= 0.7; g.beginPath(); g.moveTo(-2, -3); g.lineTo(3, 0); g.lineTo(-2, 3); g.fill(); g.restore(); },
    mortar(g, p) { box(g, -10, -2, 14, 8, p.d, 2); g.save(); g.rotate(-0.5); box(g, 0, -6, 16, 9, p.d, 3); g.fillStyle = p.c; g.fillRect(12, -5, 3, 7); g.restore(); box(g, -6, 5, 4, 5, p.a); },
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
    const p = W[id] || W.blaster, big = id === 'revolver' || id === 'railgun' || id === 'rocket' || id === 'shotgun' || id === 'mortar';
    E.emit(x, y, 1, { c: p.c, life: 0.08, size: big ? 26 : 14 });
    if (V.level() > 0) E.emit(x, y, n(big ? 6 : 3), { c: p.l, sp: big ? 260 : 160, life: 0.18, size: 5, ang: dir > 0 ? 0 : Math.PI, spread: 0.5, kind: 1 });
    if ((id === 'revolver' || id === 'rocket' || id === 'mortar') && V.level() === 2) E.emit(x, y, 3, { c: '#6a6478', sp: 40, life: 0.6, size: 9, g: -40, kind: 3 });
    if (lv >= 3 && V.level() === 2) E.emit(x, y, 2, { c: '#ffd34d', sp: 120, life: 0.3, size: 4, kind: 1 });
  };
  V.impact = function (b, x, y) {
    const id = b.kind, p = W[id] || { c: b.col || '#ffd34d', l: '#fff' }, c = b.col || p.c;
    if (id === 'frost') { E.emit(x, y, n(6), { c: '#e6fbff', sp: 140, life: 0.4, size: 5 }); return; }
    if (id === 'volt' || id === 'voltarc') { E.emit(x, y, n(5), { c, sp: 260, life: 0.2, size: 6, kind: 1 }); return; }
    if (id === 'railgun' || id === 'laser') { E.emit(x, y, 1, { c, life: 0.18, size: 22, kind: 2 }); E.emit(x, y, n(4), { c: '#fff', sp: 220, life: 0.2, size: 5, kind: 1 }); return; }
    if (id === 'revolver') { E.emit(x, y, 1, { c, life: 0.2, size: 26, kind: 2 }); E.emit(x, y, n(7), { c, sp: 300, life: 0.3, size: 6, kind: 1 }); return; }
    if (id === 'prism') { E.emit(x, y, n(3), { c: `hsl(${(E.clock * 600) % 360},100%,70%)`, sp: 160, life: 0.25, size: 5 }); return; }
    E.emit(x, y, n(id === 'shotgun' ? 3 : 4), { c, sp: 180, life: 0.22, size: 5, kind: id === 'smg' ? 1 : 0 });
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
