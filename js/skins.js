// Luma Rush — tenues des skins (4.2). Chaque skin garde son identifiant, son prix et son déblocage, mais n'est plus une
// simple couleur : il habille le personnage (casque, cornes, chapeau, capuche, cape, armes dans le dos…) et ajoute un effet
// propre. Les pièces se placent d'après la tête et le cou de chaque personnage dessiné (ANCHOR). Les personnages en sprite
// gardent leur teinte. Le dessin se fait dans le repère du personnage (tourné vers la droite, pieds en 0).
(function (LR) {
  'use strict';
  const E = LR.E, TAU = Math.PI * 2;
  // top : haut de la tête · hw : demi-largeur de la tête · neck : hauteur du cou · back : x du dos
  const ANCHOR = {
    luma: { top: -48, hw: 16, neck: -28, back: -14 }, pixel: { top: -45, hw: 15, neck: -24, back: -14 }, bastion: { top: -52, hw: 19, neck: -30, back: -18 },
    volt: { top: -46, hw: 17, neck: -26, back: -16 }, nova: { top: -58, hw: 11, neck: -36, back: -9 }, spectre: { top: -50, hw: 15, neck: -30, back: -14 },
    kael: { top: -52, hw: 11, neck: -32, back: -10 }, stick: { top: -48, hw: 7, neck: -38, back: -4 },
  };
  const A = id => ANCHOR[id] || ANCHOR.luma;
  const path = (g, pts, fill, stroke) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } };
  const cape = (g, a, p, c1, c2, len = 26, torn = false) => { // cape qui ondule, plus longue en course
    const run = p.st === 'run' || p.st === 'jump' || p.st === 'fall', w = Math.sin((p.runT || (p.t || 0) * 4)) * (run ? 5 : 2), L = run ? len + 6 : len, x0 = a.back + 2, y0 = a.neck;
    g.beginPath(); g.moveTo(x0 + 4, y0); g.quadraticCurveTo(x0 - 6 - (run ? 8 : 0), y0 + L * 0.5, x0 - 8 - (run ? 12 : 2), y0 + L + w);
    if (torn) for (let i = 0; i < 4; i++) g.lineTo(x0 - 6 - (run ? 12 : 2) + i * 4, y0 + L + w - (i % 2 ? 6 : 0));
    else g.lineTo(x0 + 6, y0 + L + w * 0.5);
    g.quadraticCurveTo(x0 + 8, y0 + L * 0.5, x0 + 10, y0); g.closePath();
    const gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
  };
  // Chaque tenue : back (derrière le corps), front (devant), fx (particules, appelé par l'interface du jeu).
  const OUTFITS = {
    // Démon de braise : cornes recourbées, queue fourchue, braises.
    braise: {
      back(g, a, p) { const w = Math.sin((p.t || 0) * 5) * 3; g.strokeStyle = '#7a1424'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.back + 2, -14); g.quadraticCurveTo(a.back - 14, -8 + w, a.back - 18, -22 + w); g.stroke(); path(g, [[a.back - 18, -22 + w], [a.back - 24, -26 + w], [a.back - 15, -28 + w]], '#ff3e5e'); },
      front(g, a) { for (const s of [-1, 1]) path(g, [[s * a.hw * 0.55, a.top + 4], [s * a.hw * 0.95, a.top - 9], [s * a.hw * 1.15, a.top - 13], [s * a.hw * 0.75, a.top + 4]], '#2a0a10', '#ff8a3e'); },
    },
    // Druide : couronne de feuilles, liane, feuilles qui tournent.
    menthe: {
      back(g, a, p) { g.strokeStyle = '#13a383'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 10; i++) { const y = a.neck + i * 2.4; g.lineTo(a.back - 2 + Math.sin(i + (p.t || 0) * 3) * 3, y); } g.stroke(); },
      front(g, a) { for (let i = -2; i <= 2; i++) { const x = i * a.hw * 0.42; g.save(); g.translate(x, a.top + 2); g.rotate(i * 0.4); g.fillStyle = i % 2 ? '#4dffb0' : '#2bd68a'; g.beginPath(); g.ellipse(0, -5, 3, 6, 0, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(0, a.top - 2, 2, 0, TAU); g.fill(); },
    },
    // Chevalier de givre : heaume à pointes de glace, cape de givre.
    glace: {
      back(g, a, p) { cape(g, a, p, 'rgba(159,230,255,0.85)', 'rgba(95,184,255,0.25)', 28); },
      front(g, a) { const y = a.top + 3; path(g, [[-a.hw - 1, y + 4], [-a.hw, y - 3], [a.hw, y - 3], [a.hw + 1, y + 4]], '#cfeeff', '#5fb8ff'); for (let i = -1; i <= 1; i++) path(g, [[i * 7 - 3, y - 3], [i * 7, y - 13 - (i === 0 ? 5 : 0)], [i * 7 + 3, y - 3]], '#e6fbff', '#5fb8ff'); },
    },
    // Guerrier futuriste : bandeau-visière néon, épaulières à réacteurs.
    cyber: {
      back(g, a, p) { for (const s of [-1]) { g.fillStyle = '#2a1460'; g.fillRect(a.back - 4, a.neck + 2, 7, 12); const f = 6 + Math.random() * 5 * (p.st === 'jump' || p.st === 'fall' ? 2 : 1); path(g, [[a.back - 3, a.neck + 14], [a.back + 0.5, a.neck + 14 + f], [a.back + 2, a.neck + 14]], '#3ef2ff'); } },
      front(g, a) { g.fillStyle = '#ff3ea5'; g.fillRect(-a.hw, a.top + 9, a.hw * 2 + 2, 3); g.fillStyle = '#3ef2ff'; g.fillRect(a.hw - 2, a.top + 6, 5, 9); g.strokeStyle = '#3ef2ff'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.hw + 3, a.top + 6); g.lineTo(a.hw + 3, a.top - 8); g.stroke(); },
    },
    // Assassin de l'ombre : capuche, foulard qui flotte, traînée d'ombre.
    neant: {
      back(g, a, p) { const run = p.st === 'run', w = Math.sin((p.runT || (p.t || 0) * 4)) * 3; g.fillStyle = '#130829'; path(g, [[a.back + 2, a.neck - 2], [a.back - 20 - (run ? 10 : 0), a.neck + 2 + w], [a.back - 14 - (run ? 8 : 0), a.neck + 6 + w], [a.back + 2, a.neck + 4]], '#130829'); },
      front(g, a) { g.fillStyle = '#1d0f3a'; g.beginPath(); g.moveTo(-a.hw - 3, a.neck + 2); g.quadraticCurveTo(-a.hw - 5, a.top - 6, 0, a.top - 7); g.quadraticCurveTo(a.hw + 4, a.top - 6, a.hw + 2, a.top + 6); g.lineTo(a.hw - 4, a.top + 4); g.quadraticCurveTo(0, a.top - 1, -a.hw + 2, a.neck); g.closePath(); g.fill(); g.strokeStyle = '#a66bff'; g.lineWidth = 1; g.stroke(); },
    },
    // Paladin doré : heaume à cimier rouge, cape dorée.
    aurum: {
      back(g, a, p) { cape(g, a, p, '#ffd34d', '#8a5a10', 26); },
      front(g, a, p) { const y = a.top + 2; g.fillStyle = '#d0901a'; g.beginPath(); g.arc(0, y + 2, a.hw * 0.9, Math.PI, TAU); g.fill(); g.strokeStyle = '#fff1a8'; g.lineWidth = 1.2; g.stroke(); const w = Math.sin((p.t || 0) * 4) * 2; g.fillStyle = '#ff3e5e'; g.beginPath(); g.moveTo(-2, y - a.hw * 0.6); g.quadraticCurveTo(-10, y - a.hw - 6 + w, -16, y - a.hw + 2 + w); g.quadraticCurveTo(-6, y - a.hw - 1, 2, y - a.hw * 0.6); g.fill(); },
    },
    // Mage cosmique : chapeau pointu étoilé, orbe qui gravite.
    galaxie: {
      back(g, a, p) { const t = p.t || 0, ox = Math.cos(t * 2) * (a.hw + 10), oy = a.neck - 6 + Math.sin(t * 2) * 4; if (Math.sin(t * 2) < 0) { E.glowAt(g, '#c79bff', ox, oy, 10, 0.9); g.fillStyle = '#fff'; g.beginPath(); g.arc(ox, oy, 2.5, 0, TAU); g.fill(); } },
      front(g, a, p) { const t = p.t || 0, y = a.top + 3; path(g, [[-a.hw - 3, y], [a.hw + 3, y], [a.hw * 0.3, y - 3], [-4, y - 26 + Math.sin(t * 3) * 1.5], [-a.hw * 0.3, y - 3]], '#2a1460', '#c79bff'); g.fillStyle = '#ffd34d'; for (const [x, yy] of [[-3, y - 10], [2, y - 6], [-6, y - 16]]) { g.beginPath(); g.arc(x, yy, 1.1, 0, TAU); g.fill(); }
        const ox = Math.cos(t * 2) * (a.hw + 10), oy = a.neck - 6 + Math.sin(t * 2) * 4; if (Math.sin(t * 2) >= 0) { E.glowAt(g, '#c79bff', ox, oy, 10, 0.9); g.fillStyle = '#fff'; g.beginPath(); g.arc(ox, oy, 2.5, 0, TAU); g.fill(); } },
    },
    // Prisme : couronne de cristaux arc-en-ciel qui tourne (l'effet arc-en-ciel d'origine est gardé).
    prisme: {
      front(g, a, p) { const t = p.t || 0; for (let i = 0; i < 5; i++) { const ang = t * 1.5 + (i * TAU) / 5, x = Math.cos(ang) * (a.hw + 4), y = a.top - 6 + Math.sin(ang) * 3; g.fillStyle = `hsl(${(i * 72 + t * 120) % 360},100%,70%)`; path(g, [[x, y - 5], [x + 3, y], [x, y + 5], [x - 3, y]], g.fillStyle); } },
    },
    // Spectre enchaîné : chaînes qui pendent, lanterne fantôme.
    fantome: {
      back(g, a, p) { const t = p.t || 0, lx = a.back - 8, ly = a.neck + 6 + Math.sin(t * 3) * 2; g.strokeStyle = '#9fb4d9'; g.lineWidth = 1; g.beginPath(); g.moveTo(a.back, a.neck); g.lineTo(lx, ly - 6); g.stroke(); g.fillStyle = '#2a3048'; g.fillRect(lx - 3, ly - 6, 6, 8); E.glowAt(g, '#9ff0ff', lx, ly - 2, 9, 0.9); },
      front(g, a) { g.strokeStyle = '#c9d2e8'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(-a.hw + 4 + i * 6, a.neck + 6 + (i % 2) * 2, 2.6, 1.6, 0.4, 0, TAU); g.stroke(); } },
    },
    // Héros 8-bit : casquette carrée, épée pixel dans le dos.
    retro: {
      back(g, a) { g.fillStyle = '#9bbc0f'; g.fillRect(a.back - 2, a.neck - 18, 3, 22); g.fillStyle = '#306230'; g.fillRect(a.back - 5, a.neck + 2, 9, 3); g.fillRect(a.back - 1.5, a.neck + 5, 2, 5); },
      front(g, a) { g.fillStyle = '#306230'; g.fillRect(-a.hw, a.top - 4, a.hw * 2, 6); g.fillRect(a.hw - 2, a.top, 9, 3); },
    },
    // Stickman : bandeau de combattant.
    stickman: { front(g, a, p) { const w = Math.sin((p.t || 0) * 6) * 2; g.strokeStyle = '#ff3e5e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-a.hw, a.top + 4); g.lineTo(a.hw, a.top + 4); g.moveTo(-a.hw, a.top + 4); g.lineTo(-a.hw - 9, a.top + 8 + w); g.stroke(); } },
    // Samouraï d'acier : kabuto à croissant, katana dans le dos.
    chrome: {
      back(g, a) { g.save(); g.translate(a.back, a.neck + 8); g.rotate(-0.9); g.fillStyle = '#e8eef8'; g.fillRect(-2, -26, 3, 28); g.fillStyle = '#ff3e6c'; g.fillRect(-3, 2, 5, 3); g.fillStyle = '#1a1a24'; g.fillRect(-2, 5, 3, 8); g.restore(); },
      front(g, a) { const y = a.top + 3; g.fillStyle = '#5a6a8a'; g.beginPath(); g.arc(0, y + 3, a.hw + 1, Math.PI, TAU); g.fill(); path(g, [[-a.hw - 4, y + 3], [-a.hw - 1, y - 1], [a.hw + 1, y - 1], [a.hw + 4, y + 3]], '#3a4660'); g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.beginPath(); g.arc(0, y - 4, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); },
    },
    // Chevalier maudit : heaume fendu à l'œil rouge, cornes, cape déchirée.
    omegared: {
      back(g, a, p) { cape(g, a, p, '#3a0614', 'rgba(20,0,8,0.4)', 30, true); },
      front(g, a, p) { const y = a.top + 2; g.fillStyle = '#2a1a22'; g.beginPath(); g.arc(0, y + 4, a.hw + 1, Math.PI, TAU); g.fill(); g.fillRect(-a.hw - 1, y + 3, a.hw * 2 + 2, 6); for (const s of [-1, 1]) path(g, [[s * a.hw * 0.6, y], [s * (a.hw + 6), y - 12], [s * a.hw, y + 2]], '#1a0a10', '#ff2e4c');
        g.fillStyle = '#ff2e4c'; g.fillRect(2, y + 5, a.hw - 2, 2); E.glowAt(g, '#ff2e4c', a.hw * 0.5, y + 6, 8, 0.6 + 0.3 * Math.sin((p.t || 0) * 6)); },
    },
    // Roi squelette : couronne d'os, cage thoracique.
    ivoire: {
      front(g, a) { const y = a.top + 1; g.fillStyle = '#fff8e6'; g.fillRect(-a.hw * 0.8, y - 3, a.hw * 1.6, 3); for (let i = -2; i <= 2; i++) path(g, [[i * a.hw * 0.35 - 2, y - 3], [i * a.hw * 0.35, y - 9 - (i % 2 ? 0 : 3)], [i * a.hw * 0.35 + 2, y - 3]], '#fff8e6', '#b8a67a');
        g.strokeStyle = 'rgba(255,248,230,0.85)'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-4, a.neck + 8 + i * 4, 6 - i, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } },
    },
    // Nécromancien : capuche verdâtre, faux dans le dos, flammes vertes.
    sepulcre: {
      back(g, a) { g.save(); g.translate(a.back, a.neck + 10); g.rotate(-0.4); g.fillStyle = '#3a2a1e'; g.fillRect(-1.5, -30, 3, 40); g.fillStyle = '#c9d2c0'; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(14, -34, 18, -22); g.quadraticCurveTo(10, -28, 0, -26); g.fill(); g.restore(); },
      front(g, a, p) { g.fillStyle = '#1a2418'; g.beginPath(); g.moveTo(-a.hw - 3, a.neck + 1); g.quadraticCurveTo(-a.hw - 4, a.top - 5, 0, a.top - 6); g.quadraticCurveTo(a.hw + 3, a.top - 5, a.hw + 1, a.top + 7); g.lineTo(a.hw - 4, a.top + 5); g.quadraticCurveTo(0, a.top, -a.hw + 2, a.neck); g.closePath(); g.fill(); g.strokeStyle = '#9dff8a'; g.lineWidth = 1; g.stroke();
        E.glowAt(g, '#9dff8a', -a.hw + 1, a.top - 2 + Math.sin((p.t || 0) * 8) * 1.5, 7, 0.8); },
    },
    // Démon de la nuit : ailes de chauve-souris qui battent.
    encre: {
      back(g, a, p) { const f = Math.sin((p.t || 0) * (p.st === 'jump' || p.st === 'fall' ? 14 : 5)) * 0.35; for (const s of [1, -1]) { g.save(); g.translate(a.back + 4, a.neck + 2); g.scale(s === 1 ? 1 : 0.7, 1); g.rotate(-0.4 + f * s); path(g, [[0, 0], [-10, -16], [-24, -12], [-20, -4], [-26, 2], [-14, 2], [-12, 8]], '#0b0618', '#8f6bff'); g.restore(); } },
    },
    // Prêtresse lunaire : croissant en auréole, voile.
    lune: {
      back(g, a, p) { const y = a.top - 4 + Math.sin((p.t || 0) * 2) * 1.5; E.glowAt(g, '#ffffff', 0, y, 16, 0.5); g.fillStyle = '#f6f0ff'; g.beginPath(); g.arc(-2, y, 10, 0, TAU); g.fill(); g.fillStyle = '#12081f'; g.beginPath(); g.arc(3, y - 2, 9, 0, TAU); g.fill(); },
      front(g, a) { g.fillStyle = 'rgba(246,240,255,0.55)'; g.beginPath(); g.moveTo(-a.hw - 2, a.top + 6); g.quadraticCurveTo(0, a.top - 6, a.hw - 4, a.top + 1); g.lineTo(-a.hw + 2, a.neck + 6); g.closePath(); g.fill(); },
    },
    // Golem de lave : roches d'épaules et fissures de magma qui pulsent.
    lave: {
      front(g, a, p) { const k = 0.6 + 0.4 * Math.sin((p.t || 0) * 5); path(g, [[-a.hw - 4, a.neck + 2], [-a.hw - 2, a.neck - 5], [-a.hw + 5, a.neck - 6], [-a.hw + 6, a.neck + 3]], '#3a1a10', '#ff6a1e'); path(g, [[a.hw - 6, a.neck + 3], [a.hw - 5, a.neck - 6], [a.hw + 2, a.neck - 5], [a.hw + 4, a.neck + 2]], '#3a1a10', '#ff6a1e');
        g.strokeStyle = `rgba(255,${Math.round(140 + 80 * k)},40,${0.6 + 0.4 * k})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, a.neck + 4); g.lineTo(-2, a.neck + 10); g.lineTo(-7, a.neck + 15); g.moveTo(4, a.neck + 6); g.lineTo(7, a.neck + 12); g.stroke(); },
    },
    // Seigneur d'obsidienne : couronne de lames noires, cape de braise.
    obsidienne: {
      back(g, a, p) { cape(g, a, p, '#1a0a12', 'rgba(255,90,30,0.35)', 28, true); },
      front(g, a) { const y = a.top + 2; for (let i = -2; i <= 2; i++) path(g, [[i * a.hw * 0.36 - 3, y], [i * a.hw * 0.42, y - 12 - (2 - Math.abs(i)) * 3], [i * a.hw * 0.36 + 3, y]], '#05030a', '#ff5a1e'); },
    },
    // Gardien de l'éclipse : anneau d'éclipse derrière la tête, visière dorée.
    eclipse: {
      back(g, a, p) { const y = a.top + 6; g.strokeStyle = '#ffd34d'; g.lineWidth = 3; E.glowAt(g, '#ffd34d', 0, y, 24, 0.5); g.beginPath(); g.arc(0, y, a.hw + 7, 0, TAU); g.stroke(); g.fillStyle = '#000'; g.beginPath(); g.arc(0, y, a.hw + 5, 0, TAU); g.globalAlpha *= 0.5; g.fill(); g.globalAlpha /= 0.5;
        for (let i = 0; i < 8; i++) { const ang = (i * TAU) / 8 + (p.t || 0) * 0.5; g.beginPath(); g.moveTo(Math.cos(ang) * (a.hw + 9), y + Math.sin(ang) * (a.hw + 9)); g.lineTo(Math.cos(ang) * (a.hw + 14), y + Math.sin(ang) * (a.hw + 14)); g.lineWidth = 1.5; g.stroke(); } },
      front(g, a) { g.fillStyle = '#ffd34d'; g.fillRect(-2, a.top + 6, a.hw + 2, 2); },
    },
    // Ange de l'aurore (mythique) : ailes de lumière arc-en-ciel, auréole.
    aurore: {
      back(g, a, p) { const t = p.t || 0, f = Math.sin(t * 3) * 0.2; for (const s of [1, -1]) { g.save(); g.translate(a.back + 4, a.neck + 2); g.scale(s === 1 ? 1 : 0.75, 1); g.rotate(-0.5 + f * s); for (let k = 0; k < 4; k++) { g.fillStyle = `hsla(${(k * 50 + t * 80) % 360},100%,75%,0.75)`; g.beginPath(); g.ellipse(-8 - k * 4, -6 - k * 3, 12 - k * 2, 3.5, -0.6, 0, TAU); g.fill(); } g.restore(); } },
      front(g, a, p) { g.strokeStyle = `hsl(${((p.t || 0) * 120) % 360},100%,80%)`; g.lineWidth = 2.2; E.glowAt(g, '#ffffff', 0, a.top - 7, 12, 0.6); g.beginPath(); g.ellipse(0, a.top - 7, a.hw * 0.8, 3, 0, 0, TAU); g.stroke(); },
    },
    // Démon des abysses (mythique) : grandes cornes, tentacule, œil unique.
    abysse: {
      back(g, a, p) { const t = p.t || 0; g.strokeStyle = '#0b0b14'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.back + 2, -12); for (let i = 1; i <= 6; i++) g.lineTo(a.back - i * 4, -12 + Math.sin(t * 4 + i) * 4 - i); g.stroke(); g.strokeStyle = '#ff3e8a'; g.lineWidth = 1; g.stroke(); },
      front(g, a, p) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * a.hw * 0.5, a.top + 4); g.quadraticCurveTo(s * (a.hw + 12), a.top - 6, s * (a.hw + 6), a.top - 20); g.quadraticCurveTo(s * (a.hw + 4), a.top - 6, s * a.hw * 0.2, a.top + 4); g.fillStyle = '#0b0b14'; g.fill(); g.strokeStyle = '#ff3e8a'; g.lineWidth = 1; g.stroke(); }
        E.glowAt(g, '#ff3e8a', 0, a.top - 3, 8, 0.6 + 0.3 * Math.sin((p.t || 0) * 5)); },
    },
  };
  // Noms de style affichés en boutique et collection (l'identifiant et le nom ne changent pas).
  const STYLE = { braise: 'Démon de braise', menthe: 'Druide', glace: 'Chevalier de givre', cyber: 'Guerrier futuriste', neant: 'Assassin de l’ombre', aurum: 'Paladin doré',
    galaxie: 'Mage cosmique', prisme: 'Couronne prisme', fantome: 'Spectre enchaîné', retro: 'Héros 8-bit', stickman: 'Combattant', chrome: 'Samouraï d’acier', omegared: 'Chevalier maudit',
    ivoire: 'Roi squelette', sepulcre: 'Nécromancien', encre: 'Démon de la nuit', lune: 'Prêtresse lunaire', lave: 'Golem de lave', obsidienne: 'Seigneur d’obsidienne', eclipse: 'Gardien de l’éclipse',
    aurore: 'Ange de l’aurore', abysse: 'Démon des abysses' };
  // Aura des skins rares en jeu : quelques particules propres (bornées par le réglage « Effets visuels »).
  const AURA = { aurore: ['hsl', 0.25], abysse: ['#ff3e8a', 0.22], eclipse: ['#ffd34d', 0.15], lune: ['#ffffff', 0.12], obsidienne: ['#ff5a1e', 0.15], sepulcre: ['#9dff8a', 0.15], omegared: ['#ff2e4c', 0.12], galaxie: ['#c79bff', 0.1] };
  LR.SkinArt = {
    OUTFITS, STYLE, ANCHOR,
    has: id => !!OUTFITS[id],
    aura(id, x, y, t) { const a = AURA[id]; if (!a || E.opts.fx === 'min' || Math.random() > a[1]) return; E.emit(x + (Math.random() - 0.5) * 30, y - Math.random() * 44, 1, { c: a[0] === 'hsl' ? `hsl(${(t * 120) % 360},100%,75%)` : a[0], sp: 30, life: 0.6, size: 4, g: -60 }); },
    draw(layer, g, skinId, charId, p) {
      const o = OUTFITS[skinId], fn = o && o[layer]; if (!fn) return;
      g.save(); g.lineJoin = 'round'; fn(g, A(charId), p || {}); g.restore();
    },
  };
})(window.LR = window.LR || {});
