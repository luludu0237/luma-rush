// Dessins de la Forêt des Murmures, en pixel art écrit dans le code.
// Les fonctions « sprites » fabriquent des grilles (testables sans navigateur) ; les autres les affichent.
(function (LR) {
  'use strict';
  const P = LR.Pixel, A = (LR.ForetArt = {});
  const K = 3; // décor et terrain : un pixel d'art = 3 unités du monde
  const S = 1.6; // personnages : un pixel d'art = 1,6 unité
  const INK = '#0b120d';
  const C = {
    bark: '#5a3a24', barkD: '#3a2417', barkL: '#7c5432', wood: '#c9955a', woodD: '#9a6c3c',
    moss: '#4f8f3a', mossD: '#2f6130', mossL: '#8cc653', leaf: '#2e7d4a', leafD: '#1d5636', leafL: '#58b36a',
    amber: '#ffb13e', red: '#ff2e4c', violet: '#b44dff', spore: '#b6ff6d', cream: '#f1e6c8', white: '#ffffff',
  };

  // ───────────── Décor ─────────────
  const SPAN = 320; // largeur d'un motif répété, en pixels d'art
  function wrap(g, x, draw) { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); } // motif sans raccord visible
  function sky(w, h) {
    const g = P.make(w, h), bands = ['#06101c', '#081a26', '#0b2630', '#0f3438', '#17463f', '#235a44', '#3a7048'];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) {
      const u = (y / h) * (bands.length - 1), i = Math.floor(u), f = u - i;
      // Tramage ordonné, limité à la transition : des aplats nets, sans rayures.
      const mix = Math.max(0, (f - 0.7) / 0.3);
      for (let x = 0; x < w; x++) g.set(x, y, bands[Math.min(bands.length - 1, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
    }
    const r = P.rng(41), mx = Math.round(w * 0.72), my = Math.round(h * 0.2);
    for (let i = 0; i < (w * h) / 700; i++) g.set(r() * w, r() * h * 0.55, r() < 0.2 ? '#d9f2d0' : '#6f9c8c');
    g.ellipse(mx, my, 17, 17, '#2b5a54').ellipse(mx, my, 13, 13, '#d7eecb').ellipse(mx - 4, my - 4, 3, 3, '#bcd9b4').ellipse(mx + 5, my + 3, 2, 2, '#bcd9b4').ellipse(mx - 1, my + 7, 1, 1, '#bcd9b4');
    return g;
  }
  function farTrees(h) {
    const g = P.make(SPAN, h), r = P.rng(7);
    for (let x = 0; x < SPAN; x += 9 + Math.floor(r() * 9)) {
      const tall = 18 + r() * 34, col = r() < 0.5 ? '#123a37' : '#16443d';
      wrap(g, x, px => {
        g.rect(px - 1, h - tall * 0.4, 2, tall * 0.4, col);
        for (let k = 0; k < 3; k++) { const top = h - tall + k * tall * 0.22, half = 4 + k * 2.6; g.poly([[px, top], [px - half, top + tall * 0.34], [px + half, top + tall * 0.34]], col); }
      });
    }
    g.rect(0, h - 6, SPAN, 6, '#123a37');
    return g;
  }
  function trunks(h) {
    const g = P.make(SPAN, h), r = P.rng(23);
    for (const base of [26, 104, 171, 262]) {
      const half = 7 + Math.floor(r() * 6), lean = (r() - 0.5) * 14, glow = r() < 0.6;
      wrap(g, base, px => {
        g.poly([[px - half - 6, h], [px - half, h - 18], [px - half * 0.7 + lean, 0], [px + half * 0.7 + lean, 0], [px + half, h - 18], [px + half + 6, h]], '#102a22');
        for (let k = -half + 3; k < half - 2; k += 4) g.line(px + k, h - 14, px + k * 0.7 + lean, 4, '#0b1f19');
        g.line(px - half + 1, h - 18, px - half * 0.7 + lean + 1, 2, '#1c4436', 2);
        g.line(px + lean * 0.5, h * 0.42, px + lean * 0.5 + (r() < 0.5 ? -30 : 30), h * 0.3, '#102a22', 5, 2);
        if (glow) for (let k = 0; k < 3; k++) { const y = h - 26 - k * 7, x = px + half - 1 + (k % 2) * 2; g.rect(x, y, 4, 2, '#58e0b0').rect(x + 1, y + 2, 2, 2, '#2a8a70'); }
      });
    }
    // Voûte de feuillage et lianes
    for (let i = 0; i < 46; i++) { const x = r() * SPAN, y = r() * 20 - 6, rr = 7 + r() * 11; wrap(g, x, px => g.ellipse(px, y, rr, rr * 0.7, i % 3 ? '#0e2b20' : '#133a29')); }
    for (let i = 0; i < 11; i++) {
      const x = Math.floor(r() * SPAN), len = 16 + r() * 40;
      wrap(g, x, px => { for (let y = 8; y < len; y++) { const sx = px + Math.round(Math.sin(y * 0.18 + i) * 2); g.set(sx, y, '#1d4a30'); if (y % 6 === 0) g.rect(sx + (y % 12 ? 1 : -2), y, 2, 1, '#2b6a40'); } });
    }
    return g;
  }
  function bushes(h) {
    const g = P.make(SPAN, h), r = P.rng(61);
    for (let x = 0; x < SPAN; x += 13 + Math.floor(r() * 14)) {
      const rr = 6 + r() * 9;
      wrap(g, x, px => g.ellipse(px, h - 2, rr, rr * 0.75, '#0a2119').ellipse(px - 2, h - rr * 0.6, rr * 0.5, rr * 0.35, '#123023'));
    }
    for (let i = 0; i < 20; i++) { // fougères
      const x = Math.floor(r() * SPAN), tall = 8 + r() * 12;
      wrap(g, x, px => { for (const d of [-1, 1]) for (let k = 0; k < 3; k++) g.line(px, h - 1, px + d * (3 + k * 4), h - tall + k * 4, '#143a28'); });
    }
    return g;
  }
  function soil() {
    const w = 160, h = 90, g = P.make(w, h), r = P.rng(5);
    g.rect(0, 0, w, h, '#2a1b12'); g.rect(0, 14, w, h - 14, '#20140d'); g.rect(0, 36, w, h - 36, '#170e0a');
    for (let i = 0; i < 90; i++) { const x = r() * w, y = 7 + r() * (h - 10); g.ellipse(x, y, 1 + r() * 2, 1 + r(), r() < 0.5 ? '#3a281a' : '#4a3524'); }
    for (let i = 0; i < 7; i++) { let x = r() * w, y = 5; for (let k = 0; k < 14; k++) { const nx = x + (r() - 0.5) * 9, ny = y + 1.5 + r() * 2; g.line(x, y, nx, ny, '#4d301d', k < 6 ? 2 : 1); x = nx; y = ny; } }
    g.rect(0, 0, w, 4, C.mossD); g.rect(0, 0, w, 2, C.moss);
    for (let x = 0; x < w; x++) { if (r() < 0.45) g.set(x, 4, C.mossD); if (r() < 0.18) g.set(x, 5, C.mossD); if (r() < 0.22) g.set(x, 0, C.mossL); }
    return g;
  }
  function tufts() { // brins d'herbe au-dessus du sol
    const g = P.make(160, 6), r = P.rng(9);
    for (let x = 0; x < 160; x += 3 + Math.floor(r() * 6)) { const t = 2 + Math.floor(r() * 4); g.line(x, 5, x + (r() < 0.5 ? -1 : 1), 6 - t, r() < 0.4 ? C.mossL : C.moss); if (r() < 0.1) g.set(x, 5 - t, r() < 0.5 ? '#ffe28a' : '#e9a6ff'); }
    return g;
  }
  function canopy() { // feuillage au premier plan, seulement tout en haut de l'écran
    const g = P.make(SPAN, 30), r = P.rng(77);
    for (let i = 0; i < 40; i++) { const x = r() * SPAN, y = r() * 9 - 5, rr = 5 + r() * 9; wrap(g, x, px => g.ellipse(px, y, rr, rr * 0.6, i % 2 ? '#06150f' : '#0a1f15')); }
    for (let i = 0; i < 60; i++) { const x = r() * SPAN, y = 3 + r() * 12; wrap(g, x, px => g.ellipse(px, y, 3, 1, '#0f2c1d')); }
    return g;
  }

  const layer = (key, build) => P.image(key, build);
  function tile(g, img, offset, y, viewW) {
    const w = img.width * K;
    for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K);
  }
  A.backdrop = function (g, cam, drift, clock, view) {
    const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
    g.imageSmoothingEnabled = false;
    g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
    const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
    const deco = k => { const d = window.LR.Decor && window.LR.Decor.foret; if (d && d[k]) d[k](g, cam, clock, view, { place, layer, K, tile }); }; // 4.3 : plans de décor en plus (js/decor.js)
    deco('sky');
    place(layer(`loin:${h}`, () => farTrees(h)), 0.12);
    deco('far');
    place(layer(`troncs:${h}`, () => trunks(h)), 0.35);
    place(layer('buissons', () => bushes(34)), 0.62);
    deco('mid');
    // Sol : aligné sur le niveau (il défile exactement avec la caméra).
    const ground = layer('sol', soil);
    tile(g, ground, cam, GY, VW);
    if (VH + 20 > GY + ground.height * K) { g.fillStyle = '#170e0a'; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    deco('ground');
    tile(g, layer('herbes', tufts), cam, GY - 5 * K, VW);
  };
  // Devant le jeu : feuillage haut et lucioles.
  A.front = function (g, cam, clock, view) {
    { const d = window.LR.Decor && window.LR.Decor.foret; if (d && d.front) d.front(g, cam, clock, view); }
    const { VW, GY } = view;
    g.imageSmoothingEnabled = false;
    tile(g, layer('voute', canopy), cam * 1.15, 0, VW);
    if (view.low) return;
    for (let i = 0; i < 18; i++) {
      const x = (((i * 137 - cam * 0.5 + Math.sin(clock * 0.7 + i) * 26) % (VW + 40)) + VW + 40) % (VW + 40) - 20;
      const y = GY - 40 - ((i * 53) % Math.max(60, GY * 0.6)) + Math.sin(clock * 1.3 + i * 2) * 12;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(clock * 2 + i * 1.7));
      g.fillStyle = `rgba(220,255,140,${(a * 0.25).toFixed(2)})`; g.fillRect(x - 4, y - 4, 9, 9);
      g.fillStyle = `rgba(240,255,170,${a.toFixed(2)})`; g.fillRect(x - 1, y - 1, 3, 3);
    }
  };

  // ───────────── Terrain ─────────────
  function branch(w) {
    const g = P.make(w + 8, 20), r = P.rng(w);
    g.rect(4, 4, w, 6, C.bark).rect(4, 4, w, 2, C.barkL).rect(5, 9, w - 2, 1, C.barkD);
    for (let x = 8; x < w; x += 5 + Math.floor(r() * 7)) g.line(x, 6, x + 3, 7, C.barkD);
    g.rect(4, 3, w, 2, C.moss);
    for (let x = 4; x < w + 4; x++) { if (r() < 0.35) g.set(x, 2, C.mossL); if (r() < 0.3) g.set(x, 5, C.mossD); }
    for (const [x, d] of [[5, -1], [w + 2, 1]]) { g.ellipse(x + d, 6, 3, 3, C.woodD).ellipse(x + d, 6, 1.5, 1.5, C.wood); g.ellipse(x - d * 3, 2, 4, 2, C.leaf).ellipse(x - d * 6, 1, 3, 1.5, C.leafL); }
    for (let k = 0; k < 2; k++) { const x = 10 + Math.floor(r() * (w - 14)), len = 4 + Math.floor(r() * 6); for (let y = 10; y < 10 + len; y++) { g.set(x + (y % 4 < 2 ? 0 : 1), y, C.leafD); if (y % 3 === 0) g.set(x - 1, y, C.leaf); } }
    return g.outline(INK);
  }
  function stump(w, h) {
    const g = P.make(w + 10, h + 4), r = P.rng(w * 31 + h), base = h + 2;
    g.poly([[5, 4], [w + 5, 4], [w + 5, base - 6], [w + 9, base], [1, base], [5, base - 6]], C.bark);
    for (let x = 8; x < w + 3; x += 4) g.line(x, 6 + Math.floor(r() * 3), x + (r() < 0.5 ? -1 : 1), base - 2 - Math.floor(r() * 4), C.barkD);
    g.line(7, 6, 7, base - 6, C.barkL, 2);
    g.ellipse(w / 2 + 5, 4, w / 2 - 0.5, 2.6, C.wood).ellipse(w / 2 + 5, 4, w / 3, 1.5, C.woodD).ellipse(w / 2 + 5, 4, w / 6, 0.8, C.wood);
    for (let k = 0; k < 8; k++) g.ellipse(6 + r() * (w - 2), base - 1 - r() * 4, 2 + r() * 2, 1, r() < 0.5 ? C.moss : C.mossD);
    g.ellipse(w - 1, h * 0.45, 3, 1.5, '#e2d3a8').rect(w - 2, h * 0.45 + 1, 2, 2, '#a8956a');
    return g.outline(INK);
  }
  function mushroom(w, h, flat) {
    const g = P.make(w + 4, h + 3), cx = w / 2 + 2, capY = flat ? 4.5 : 3.5, ry = flat ? 2.6 : 3.4;
    g.poly([[cx - w * 0.16, capY], [cx + w * 0.16, capY], [cx + w * 0.22, h + 1], [cx - w * 0.22, h + 1]], C.cream);
    g.line(cx - w * 0.09, capY + 3, cx - w * 0.13, h, '#cbb98c', 2);
    g.ellipse(cx, capY, w / 2, ry, '#c8416a').paint('#c8416a', '#8d2a4c', (x, y) => y > capY + 1).paint('#c8416a', '#e86a8c', (x, y) => y < capY - 2);
    for (const [dx, dy, rr] of [[-0.28, 0, 1.5], [0.06, -1.5, 1.3], [0.3, 0.5, 1.2], [-0.06, 1.5, 0.8]]) g.ellipse(cx + dx * w, capY + dy, rr, rr * 0.7, C.cream);
    return g.outline(INK);
  }
  const put = (g, img, x, y, o) => P.draw(g, img, x, y, K, o); // pieds en (x, y)
  A.platform = function (g, p, GY) {
    const w = Math.round(p.w / K), img = P.image('branche:' + w, () => branch(w));
    g.imageSmoothingEnabled = false;
    g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
  };
  A.block = function (g, b, GY) {
    const w = Math.round(b.w / K), h = Math.round(b.alt / K);
    put(g, P.image(`souche:${w}x${h}`, () => stump(w, h)), b.x, GY + K);
  };
  // squash : 0 au repos, 1 à l'instant du rebond.
  A.bounce = function (g, b, GY, clock, squash) {
    const w = Math.round(b.w / K), h = Math.round(b.alt / K), flat = squash > 0.35;
    put(g, P.image(`champi:${w}x${h}:${flat ? 1 : 0}`, () => mushroom(w, h, flat)), b.x, GY + K, { sx: 1 + squash * 0.18, sy: 1 - squash * 0.2 });
  };
  function brambles(w) {
    const g = P.make(w + 4, 14), r = P.rng(w + 3);
    for (let i = 0; i < w / 3; i++) {
      const x = 2 + r() * w, y = 12 - r() * 4, dx = (r() - 0.5) * 14;
      g.line(x, 13, x + dx, y - 3 - r() * 4, i % 2 ? '#3d2a45' : '#55385c', 2, 1);
    }
    for (let i = 0; i < w / 4; i++) { const x = 3 + r() * (w - 2), y = 2 + r() * 8; g.line(x, y + 3, x + (r() < 0.5 ? -2 : 2), y, '#e9d9ee'); g.set(x + (r() < 0.5 ? -2 : 2), y, C.red); }
    g.rect(2, 12, w, 2, '#2a1b30');
    return g.outline(INK);
  }
  function pod(swell) {
    const g = P.make(24, 18);
    for (const d of [-1, 1]) g.line(12, 17, 12 + d * 10, 13, C.leafD, 3, 1);
    g.ellipse(12, 11 - swell, 6 + swell, 6 + swell, '#5b2f78').paint('#5b2f78', '#7d46a0', (x, y) => x < 11 && y < 11);
    for (const [x, y] of [[9, 9], [14, 12], [13, 7]]) g.ellipse(x, y - swell, 1, 1, C.spore);
    g.ellipse(12, 5 - swell * 2, 2, 1, '#24102f');
    return g.outline(INK);
  }
  A.hazard = function (g, hz, GY, clock, state) {
    g.imageSmoothingEnabled = false;
    if (hz.kind === 'bramble') {
      const w = Math.round(hz.w / K);
      put(g, P.image('ronces:' + w, () => brambles(w)), hz.x, GY + 2 * K);
      g.fillStyle = C.red; g.globalAlpha = 0.5 + 0.2 * Math.sin(clock * 4); g.fillRect(hz.x - hz.w / 2, GY + 3, hz.w, 2); g.globalAlpha = 1;
      return;
    }
    // Gousse à spores : au repos, gonfle en clignotant, puis libère un nuage.
    const swell = state === 'warn' ? 1 + (Math.floor(clock * 8) % 2) : state === 'on' ? 0 : 0;
    P.draw(g, P.image('gousse:' + swell, () => pod(swell)), hz.x, GY + K, K * 0.8);
    if (state === 'warn') { g.strokeStyle = C.violet; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(hz.x - hz.w / 2, GY - 100, hz.w, 96); g.setLineDash([]); }
    if (state !== 'on') return;
    for (let i = 0; i < 26; i++) {
      const u = (clock * 0.9 + i * 0.137) % 1, x = hz.x + Math.sin(i * 12.9 + clock * 2) * (hz.w / 2 - 6), y = GY - 8 - u * 92, s = 6 + ((i * 7) % 3) * 3;
      g.fillStyle = i % 3 ? 'rgba(150,90,210,0.62)' : 'rgba(182,255,109,0.8)'; g.fillRect(Math.round(x / K) * K - s / 2, Math.round(y / K) * K - s / 2, s, s);
    }
    g.strokeStyle = C.violet; g.lineWidth = 2; g.strokeRect(hz.x - hz.w / 2, GY - 100, hz.w, 96);
  };

  // ───────────── Ennemis (tournés vers la droite) ─────────────
  const S_ = (A.sprites = {});
  // Ronceux : boule d'épines sur de petites pattes. pose : 'walk0', 'walk1', 'wind', 'roll'.
  S_.ronceux = pose => {
    const g = P.make(32, 26, 2, 2), cy = pose === 'wind' ? 13 : 11, ry = pose === 'wind' ? 6 : 8;
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2, len = pose === 'wind' ? 3 : 3.5; g.line(14 + Math.cos(a) * 7, cy + Math.sin(a) * (ry - 1), 14 + Math.cos(a) * (9 + len), cy + Math.sin(a) * (ry + len), '#8a5a2e', 2, 1); g.set(14 + Math.cos(a) * (9 + len), cy + Math.sin(a) * (ry + len), C.cream); }
    g.ellipse(14, cy, 9, ry, '#3f5b24').paint('#3f5b24', '#2b3f19', (x, y) => y > cy + 2).paint('#3f5b24', '#5d8232', (x, y) => y < cy - 3);
    g.line(8, cy - 2, 17, cy + 5, '#6e4526').line(12, cy - 6, 21, cy + 1, '#6e4526').line(7, cy + 3, 13, cy - 5, '#53331c');
    if (pose !== 'roll') {
      const eye = pose === 'wind' ? C.red : C.amber;
      g.rect(15, cy - 3, 3, 3, eye).rect(20, cy - 3, 2, 3, eye).set(16, cy - 3, C.white);
      g.line(14, cy - 5, 18, cy - 3, INK).line(22, cy - 5, 20, cy - 3, INK);
      const a = pose === 'walk1' ? 2 : 0;
      g.rect(8 + a, 20, 4, 3, '#53331c').rect(17 - a, 20, 4, 3, '#53331c');
    }
    return g.outline(INK);
  };
  // Sporeur : champignon marcheur qui crache des spores. pose : 'walk0', 'walk1', 'wind', 'spit'.
  S_.sporeur = pose => {
    const g = P.make(30, 29, 1, 1), puff = pose === 'wind' ? 2 : 0, squat = pose === 'spit' ? 2 : 0, step = pose === 'walk1' ? 2 : 0;
    g.rect(9 - step, 24, 4, 3, '#8d7550').rect(15 + step, 24, 4, 3, '#8d7550');
    g.poly([[9, 13 + squat], [19, 13 + squat], [20, 24], [8, 24]], '#d9c8a0').paint('#d9c8a0', '#b39e73', x => x < 11);
    g.rect(15, 16 + squat, 2, 3, INK).rect(19, 16 + squat, 1, 3, INK).set(15, 16 + squat, C.spore);
    if (pose === 'spit') g.ellipse(18, 21, 2, 2, '#3a1f4d'); else g.rect(15, 21, 4, 1, INK);
    g.ellipse(14, 10 + squat - puff * 0.5, 11 + puff, 7 + puff, '#7a3fa8').paint('#7a3fa8', '#54287a', (x, y) => y > 12 + squat).paint('#7a3fa8', '#9a5fc8', (x, y) => y < 7 + squat - puff);
    for (const [x, y, rr] of [[8, 9, 2], [15, 6, 1.6], [20, 11, 1.6], [11, 13, 1]]) g.ellipse(x, y + squat - puff, rr, rr, pose === 'wind' ? C.white : C.spore);
    return g.outline(INK);
  };
  // Loup-mousse : prédateur couvert de mousse. pose : 'run0'…'run3', 'crouch', 'leap'.
  S_.loupmousse = pose => {
    const g = P.make(41, 28, 2, 1), low = pose === 'crouch' ? 4 : 0, leap = pose === 'leap', fur = '#5f6f66', dark = '#414d47';
    const legs = leap ? [[9, 16, 2, 20], [13, 16, 8, 22], [25, 15, 33, 18], [28, 14, 35, 14]]
      : pose === 'crouch' ? [[9, 19, 5, 23], [14, 20, 15, 23], [24, 20, 23, 23], [28, 19, 31, 23]]
        : [[[10, 17, 6, 24], [13, 17, 15, 24], [24, 17, 21, 24], [28, 17, 31, 24]], [[10, 17, 10, 24], [13, 17, 12, 22], [24, 17, 25, 22], [28, 17, 27, 24]],
          [[10, 17, 14, 24], [13, 17, 8, 24], [24, 17, 29, 24], [28, 17, 23, 24]], [[10, 17, 10, 22], [13, 17, 12, 24], [24, 17, 24, 24], [28, 17, 29, 22]]][+pose.slice(3) || 0];
    legs.forEach(([a, b, c, d], i) => g.line(a, b + low * 0.5, c, d, i % 2 ? fur : dark, 3, 2));
    g.line(9, 13 + low, 2, (leap ? 9 : 7) + low, dark, 4, 1);
    g.ellipse(17, 14 + low, 10, 5, fur).ellipse(24, 13 + low, 6, 5.5, fur).paint(fur, dark, (x, y) => y > 16 + low);
    g.ellipse(30, 10 + low, 5, 4.5, fur).poly([[31, 9 + low], [37, 12 + low], [31, 14 + low]], fur).rect(35, 11 + low, 2, 2, INK);
    g.poly([[27, 8 + low], [27, 1 + low], [30, 6 + low]], dark).poly([[31, 6 + low], [34, 1 + low], [34, 8 + low]], fur);
    g.rect(31, 9 + low, 2, 2, pose === 'crouch' || leap ? C.red : C.amber);
    for (let i = 0; i < 4; i++) g.set(32 + i, 14 + low, i % 2 ? C.white : INK);
    for (const [x, y, rx] of [[12, 10, 4], [18, 9, 5], [24, 8, 4], [27, 7, 2]]) g.ellipse(x, y + low, rx, 2, C.moss);
    for (const [x, y] of [[11, 9], [17, 7], [20, 8], [24, 6]]) g.ellipse(x, y + low, 1.5, 1, C.mossL);
    return g.outline(INK);
  };
  // Guêpe-épine : volante, son dard ralentit. pose : 'fly0', 'fly1', 'aim', 'dive', 'throw0' (arme le dard), 'throw1' (l'a lancé).
  S_.guepe = pose => {
    const g = P.make(32, 28, 1, 2), up = pose === 'fly1' || pose === 'dive';
    const wing = (x, y) => { g.ellipse(x, y, up ? 3 : 7, up ? 6 : 3, '#bfe9e0'); g.line(x - 2, y + 1, x + 2, y - 1, '#7fb8b4'); };
    wing(11, up ? 6 : 8);
    // Lancer : l'abdomen se replie vers l'avant, le dard luit ; une fois parti, il manque au bout de l'abdomen.
    const curl = pose === 'throw0' || pose === 'throw1';
    const tail = pose === 'aim' ? [[10, 15], [14, 21]] : curl ? [[11, 16], [20, 21]] : [[9, 14], [2, 17]];
    if (curl) g.line(7, 15, 12, 20, '#c9d63a', 4, 3);
    if (pose === 'throw1') { g.line(tail[0][0], tail[0][1], 16, 20, '#e9d9ee', 3, 2); for (const y of [18, 21, 23]) g.line(21, y, 27, y, '#e9d9ee'); }
    else { g.line(tail[0][0], tail[0][1], tail[1][0], tail[1][1], '#e9d9ee', 3, 1); g.set(tail[1][0], tail[1][1], C.red); }
    if (pose === 'throw0') g.rect(tail[1][0] + 1, tail[1][1] - 1, 3, 3, C.red).set(tail[1][0] + 2, tail[1][1], C.white);
    g.ellipse(10, 13, 6, 4.5, '#c9d63a'); for (const x of [7, 11]) g.rect(x, 8, 2, 11, '#2c2a14');
    g.ellipse(17, 12, 4, 4, '#3d5a22').ellipse(22, 10, 4.5, 4, '#2c3f1a');
    g.rect(23, 8, 3, 3, pose === 'aim' || pose === 'dive' ? C.red : C.amber).set(23, 8, C.white);
    g.line(24, 6, 28, 2, INK).line(21, 6, 22, 1, INK);
    for (const x of [15, 18, 21]) g.line(x, 15, x + 2, 19, '#2c2a14');
    wing(17, up ? 5 : 6);
    return g.outline(INK);
  };

  // ───────────── Gardien des Racines ─────────────
  // pose : 'idle0', 'idle1', 'wind', 'strike'. phase : 0, 1, 2 (écorce fendue, cœur exposé).
  S_.gardien = (pose, phase) => {
    const g = P.make(84, 82, 6, 5), r = P.rng(99), breath = pose === 'idle1' ? 1 : 0, lean = pose === 'strike' ? 3 : pose === 'wind' ? -2 : 0;
    const bark = phase === 2 ? '#52301f' : C.bark, eye = ['#ffd34d', '#ff8a3e', '#ff2e4c'][phase];
    // Racines-jambes
    for (const [x0, x1, x2] of [[27, 14, 3], [31, 26, 18], [42, 47, 55], [46, 59, 69]]) { g.line(x0, 55, x1, 66, bark, 9, 6); g.line(x1, 66, x2, 74, bark, 6, 2); g.line(x1 + 1, 67, x2 + 3, 73, C.barkD, 2); }
    // Bras-branches
    const arm = side => {
      const sx = 36 + side * 13 + lean, sy = 32 + breath;
      const pts = pose === 'wind' ? [[sx + side * 14, 14], [sx + side * 12, 3]] : pose === 'strike' ? [[sx + side * 15, 48], [sx + side * 17, 68]] : [[sx + side * 13, 42], [sx + side * 14, 58 + breath]];
      g.line(sx, sy, pts[0][0], pts[0][1], bark, 10, 7); g.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], bark, 7, 5);
      for (const k of [-3, 0, 3]) g.line(pts[1][0], pts[1][1], pts[1][0] + k * 1.6 + side, pts[1][1] + (pose === 'wind' ? -5 : 6), C.barkD, 3, 1);
      g.ellipse(pts[0][0], pts[0][1] - 3, 5, 3, C.moss);
    };
    arm(-1); arm(1);
    // Tronc
    g.poly([[22 + lean, 24], [50 + lean, 24], [54, 44], [49, 60], [23, 60], [18, 44]], bark);
    for (let x = 23; x < 51; x += 4) g.line(x + lean + (r() - 0.5) * 3, 26 + r() * 6, x + (r() - 0.5) * 4, 52 + r() * 6, C.barkD);
    g.line(22 + lean, 27, 21, 50, C.barkL, 3);
    // Visage : orbites, yeux, gueule d'échardes
    for (const x of [26, 40]) { g.poly([[x + lean, 31], [x + 8 + lean, x === 26 ? 34 : 31], [x + 7 + lean, 38], [x + 1 + lean, 38]], '#170b06'); g.rect(x + 2 + lean, 35, 4, pose === 'wind' ? 3 : 2, eye).set(x + 3 + lean, 35, C.white); }
    const open = pose === 'strike' || pose === 'wind' ? 7 : 4;
    g.poly([[27 + lean, 43], [45 + lean, 43], [41 + lean, 43 + open], [31 + lean, 43 + open]], '#170b06');
    for (let x = 29; x < 44; x += 4) g.poly([[x + lean, 43], [x + 2 + lean, 43], [x + 1 + lean, 46]], C.wood);
    if (phase >= 1) { g.line(47 + lean, 26, 42, 40, '#170b06', 2).line(42, 40, 46, 52, '#170b06', 2); g.line(21, 38, 27, 56, '#170b06', 2); }
    // Cœur : caché, puis exposé à la dernière phase
    if (phase === 2) { g.ellipse(36, 54, 6, 5, '#170b06').ellipse(36, 54, 4, 3.5, '#ff8a3e').ellipse(36 + breath, 53, 2, 1.8, '#ffe28a'); }
    else g.line(31, 53, 41, 57, C.barkD, 2);
    // Couronne de feuillage (se dégarnit à la dernière phase)
    const crown = [[20, 20, 11], [33, 13, 13], [48, 17, 12], [57, 24, 7], [13, 26, 7], [38, 22, 11], [26, 8, 8], [47, 7, 8]];
    crown.slice(0, phase === 2 ? 5 : 8).forEach(([x, y, rr], i) => { const col = phase === 2 ? (i % 2 ? '#7a5a22' : '#5c4318') : i % 2 ? C.leaf : C.leafD; g.ellipse(x + lean, y + breath, rr, rr * 0.68, col); g.ellipse(x - 2 + lean, y - 2 + breath, rr * 0.45, rr * 0.28, phase === 2 ? '#a88430' : C.leafL); });
    for (const d of [-1, 1]) { g.line(36 + d * 9 + lean, 24, 36 + d * 24 + lean, 3 + breath, C.barkL, 4, 1); g.line(36 + d * 18 + lean, 12, 36 + d * 31 + lean, 11, C.barkL, 2, 1); }
    for (let i = 0; i < 10; i++) g.ellipse(24 + r() * 24, 56 + r() * 5, 2, 1, C.moss);
    return g.outline(INK);
  };
  // Racine qui jaillit du sol (attaque du Gardien) : k de 0 (sol) à 1 (dressée).
  function spike() {
    const g = P.make(16, 48);
    g.poly([[1, 47], [6, 20], [8, 1], [11, 22], [15, 47]], C.bark).line(8, 5, 6, 44, C.barkL, 2).line(10, 18, 12, 44, C.barkD, 2);
    for (const [x, y, d] of [[6, 30, -1], [11, 22, 1], [5, 40, -1]]) g.line(x, y, x + d * 5, y - 5, C.cream);
    return g.outline(INK);
  }
  A.rootStrike = function (g, h, GY) {
    if (h.t <= h.tele) { // annonce : le sol se fissure
      const k = h.t / h.tele;
      g.fillStyle = C.red; g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(h.t * 18)); g.fillRect(h.x - h.w / 2, GY - 3, h.w, 6); g.globalAlpha = 1;
      g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(h.x - h.w / 2, GY - 140, h.w, 140); g.setLineDash([]);
      g.fillStyle = C.barkL; for (let i = 0; i < 5; i++) g.fillRect(h.x - h.w / 2 + i * (h.w / 5), GY - 2 - ((i * 13 + h.t * 60) % 10) * k, 4, 4);
      return;
    }
    const grow = Math.min(1, (h.t - h.tele) / 0.1);
    P.draw(g, P.image('racine', spike), h.x, GY + 4, (h.w / 16) * 1.05, { sy: grow * (140 / (48 * (h.w / 16) * 1.05)) });
  };

  A.K = K; A.S = S;
  // Le bas des grilles est vide de « foot » pixels : on les compense pour que les pieds touchent le sol.
  A.draw = (g, id, pose, x, y, o = {}) => P.draw(g, P.image(`${id}:${pose}:${o.phase || 0}`, () => S_[id](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
})(window.LR = window.LR || {});
