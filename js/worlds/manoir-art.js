// Dessins du Manoir des Ombres (monde 4, vagues 31 à 40), en pixel art écrit dans le code.
(function (LR) {
  'use strict';
  const P = LR.Pixel, A = (LR.ManoirArt = {});
  const K = 3, S = 1.6, INK = '#0c0612';
  const C = {
    wall: '#2a1a3a', wallD: '#1a1026', wallL: '#3e2a52', wood: '#5a3a2a', woodD: '#3a2418', woodL: '#7c5432', gold: '#e0b04d', goldD: '#9a7424',
    ghost: '#d8e4ff', ghostD: '#8a9ad0', steel: '#8a92a6', steelD: '#4e5568', stone: '#6a6478', stoneD: '#423e4e', violet: '#b44dff', pink: '#ff5df0',
    flame: '#ffb13e', flameL: '#fff1a8', red: '#ff2e4c', white: '#ffffff', shadow: '#1b0f2a',
  };
  const SPAN = 320;
  function wrap(g, x, draw) { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); }

  // ───────────── Décor ─────────────
  function sky(w, h) {
    const g = P.make(w, h), bands = ['#06020c', '#0d0518', '#150a24', '#1f1030', '#2a163c', '#351c48', '#422454'];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) {
      const u = (y / h) * (bands.length - 1), i = Math.floor(u), f = u - i, mix = Math.max(0, (f - 0.7) / 0.3);
      for (let x = 0; x < w; x++) g.set(x, y, bands[Math.min(bands.length - 1, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
    }
    const r = P.rng(5), mx = Math.round(w * 0.25), my = Math.round(h * 0.18);
    for (let i = 0; i < (w * h) / 900; i++) g.set(r() * w, r() * h * 0.5, '#8a7aa8');
    g.ellipse(mx, my, 15, 15, '#e8e0ff').ellipse(mx + 5, my - 3, 13, 13, '#150a24'); // croissant de lune
    return g;
  }
  function mansion(h) { // silhouettes du manoir aux fenêtres allumées
    const g = P.make(SPAN, h), r = P.rng(11);
    for (const [x, w, tall] of [[10, 70, 0.7], [90, 50, 0.95], [150, 80, 0.6], [240, 60, 0.85]]) wrap(g, x, px => {
      const top = h * (1 - tall);
      g.rect(px, top, w, h - top, '#120a1c').poly([[px - 4, top], [px + w / 2, top - 16], [px + w + 4, top]], '#120a1c');
      for (let wy = top + 8; wy < h - 10; wy += 14) for (let wx = px + 6; wx < px + w - 8; wx += 12) if (r() < 0.45) g.rect(wx, wy, 5, 7, r() < 0.2 ? '#ffb13e' : '#5a3a1a');
    });
    return g;
  }
  function columns(h) { // colonnes et rideaux au milieu
    const g = P.make(SPAN, h);
    for (let x = 20; x < SPAN; x += 80) wrap(g, x, px => {
      g.rect(px - 5, 6, 10, h - 6, '#24163a').rect(px - 7, 2, 14, 5, '#2e1c48').rect(px - 7, h - 5, 14, 5, '#2e1c48').line(px - 3, 8, px - 3, h - 6, '#33224e');
      g.poly([[px + 10, 0], [px + 36, 0], [px + 22, h * 0.6]], '#4a0f26');
    });
    return g;
  }
  function soil() {
    const w = 160, h = 90, g = P.make(w, h), r = P.rng(23);
    g.rect(0, 0, w, h, '#160c1e'); g.rect(0, 0, w, 7, C.wood); g.rect(0, 0, w, 2, C.woodL);
    for (let x = 0; x < w; x += 20) g.line(x, 0, x, 7, C.woodD);
    for (let i = 0; i < 50; i++) g.ellipse(r() * w, 12 + r() * (h - 14), 1 + r() * 2, 1, '#1f1228');
    g.rect(0, 7, w, 2, '#4a0f26'); // tapis
    return g;
  }
  const layer = (key, build) => P.image('manoir:' + key, build);
  function tile(g, img, offset, y, viewW) { const w = img.width * K; for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K); }
  A.backdrop = function (g, cam, drift, clock, view) {
    const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
    g.imageSmoothingEnabled = false;
    g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
    const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
    const deco = k => { const d = window.LR.Decor && window.LR.Decor.manoir; if (d && d[k]) d[k](g, cam, clock, view, { place, layer, K, tile }); }; // 4.3 : plans de décor en plus (js/decor.js)
    deco('sky');
    place(layer(`manoir:${h}`, () => mansion(Math.min(h, 120))), 0.15);
    deco('far');
    place(layer(`colonnes:${h}`, () => columns(Math.min(h, 90))), 0.45);
    deco('mid');
    const ground = layer('sol', soil);
    tile(g, ground, cam, GY, VW);
    if (VH + 20 > GY + ground.height * K) { g.fillStyle = '#100816'; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    deco('ground');
  };
  // Devant : quelques chauves-souris de poussière et un voile violet qui respire (rien en mode économie).
  A.front = function (g, cam, clock, view) {
    { const d = window.LR.Decor && window.LR.Decor.manoir; if (d && d.front) d.front(g, cam, clock, view); }
    if (view.low) return;
    const { VW, GY } = view;
    g.fillStyle = `rgba(90,40,140,${(0.05 + 0.03 * Math.sin(clock * 0.8)).toFixed(3)})`; g.fillRect(0, 0, VW, GY);
    for (let i = 0; i < 6; i++) {
      const x = (((i * 211 - cam * 0.8 + clock * 40) % (VW + 60)) + VW + 60) % (VW + 60) - 30, y = 40 + ((i * 67) % Math.max(60, GY * 0.4)) + Math.sin(clock * 3 + i) * 10;
      g.fillStyle = '#0c0612'; g.fillRect(x - 5, y, 10, 2); g.fillRect(x - 1, y - 1, 2, 3); g.fillRect(x - 7 + (Math.sin(clock * 12 + i) > 0 ? 0 : 2), y - 2, 3, 2); g.fillRect(x + 4 - (Math.sin(clock * 12 + i) > 0 ? 0 : 2), y - 2, 3, 2);
    }
  };

  // ───────────── Terrain ─────────────
  function balcony(w) {
    const g = P.make(w + 8, 18), r = P.rng(w + 2);
    g.rect(4, 4, w, 4, C.wood).rect(4, 3, w, 1, C.woodL).rect(4, 8, w, 2, C.woodD);
    for (let x = 6; x < w + 2; x += 6) g.rect(x, 10, 2, 5, C.wall);
    g.rect(4, 14, w, 2, C.wall);
    if (r() < 2) g.rect(4 + w / 2 - 2, 0, 4, 3, C.gold); // pommeau
    return g.outline(INK);
  }
  function chest(w, h) {
    const g = P.make(w + 6, h + 4), base = h + 2;
    g.rect(3, 4, w, h - 2, C.wood).rect(3, 4, w, 4, C.woodL).rect(3, base - 3, w, 2, C.woodD);
    for (const x of [3, w / 2 + 1, w]) g.rect(x, 4, 2, h - 2, C.goldD);
    g.rect(w / 2, 10, 4, 4, C.gold);
    return g.outline(INK);
  }
  const put = (g, img, x, y, o) => P.draw(g, img, x, y, K, o);
  A.platform = function (g, p, GY) {
    const w = Math.round(p.w / K), img = P.image('manoir:balcon:' + w, () => balcony(w));
    g.imageSmoothingEnabled = false;
    g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
  };
  A.block = function (g, b, GY) { const w = Math.round(b.w / K), h = Math.round(b.alt / K); put(g, P.image(`manoir:coffre:${w}x${h}`, () => chest(w, h)), b.x, GY + K); };
  A.bounce = A.block;
  function runes(w, k) { // plancher maudit : runes violettes
    const g = P.make(w + 4, 8);
    g.rect(2, 3, w, 4, '#2a0f3a');
    for (let x = 4 + k; x < w; x += 9) g.rect(x, 3, 3, 1, C.violet).rect(x + 1, 4, 1, 2, C.pink);
    return g;
  }
  function chandelier(lit) {
    const g = P.make(40, 30);
    g.line(20, 0, 20, 10, C.steelD, 2);
    g.ellipse(20, 14, 16, 4, C.goldD).ellipse(20, 13, 14, 3, C.gold);
    for (const x of [6, 13, 20, 27, 34]) { g.rect(x - 1, 6, 3, 7, '#f1e6c8'); if (lit) g.rect(x - 1, 2, 3, 4, C.flame).set(x, 2, C.flameL); }
    g.ellipse(20, 20, 4, 4, C.goldD).line(20, 24, 20, 28, C.goldD, 2);
    return g.outline(INK);
  }
  A.hazard = function (g, hz, GY, clock, state) {
    g.imageSmoothingEnabled = false;
    if (hz.kind === 'chandelier') {
      const top = GY - 300, img = P.image('manoir:lustre:1', () => chandelier(true)), sway = state === 'warn' ? Math.sin(clock * 30) * 3 : Math.sin(clock) * 1.5;
      if (state === 'on') {
        const fall = Math.min(1, ((clock * 3) % 1) * 2);
        P.draw(g, img, hz.x, top + 90 + fall * 210, K);
        g.strokeStyle = C.red; g.lineWidth = 2; g.strokeRect(hz.x - hz.w / 2, GY - 300, hz.w, 296);
        return;
      }
      g.strokeStyle = '#3e2a52'; g.lineWidth = 2; g.beginPath(); g.moveTo(hz.x, top - 40); g.lineTo(hz.x + sway, top); g.stroke();
      P.draw(g, img, hz.x + sway, top + 90, K);
      if (state === 'warn') {
        g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(hz.x - hz.w / 2, GY - 300, hz.w, 296); g.setLineDash([]);
        g.fillStyle = C.red; g.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(clock * 12)); g.fillRect(hz.x - hz.w / 2, GY - 4, hz.w, 4); g.globalAlpha = 1;
      }
      return;
    }
    const w = Math.round(hz.w / K), k = Math.floor(clock * 3) % 3;
    put(g, P.image(`manoir:runes:${w}:${k}`, () => runes(w, k)), hz.x, GY + 2 * K);
    g.fillStyle = C.violet; g.globalAlpha = 0.25 + 0.15 * Math.sin(clock * 3); g.fillRect(hz.x - hz.w / 2, GY - 18, hz.w, 18); g.globalAlpha = 1;
  };

  // ───────────── Ennemis (tournés vers la droite) ─────────────
  const S_ = (A.sprites = {});
  // Spectre-valet : majordome fantôme. pose : 'float0', 'float1', 'fade', 'slap'.
  S_.valet = pose => {
    const g = P.make(40, 44, 3, 3), fade = pose === 'fade', bob = pose === 'float1' ? 1 : 0, body = fade ? C.ghostD : C.ghost;
    g.poly([[9, 12 + bob], [23, 12 + bob], [25, 32], [21, 36], [17, 32], [13, 36], [9, 32]], body);
    g.rect(13, 14 + bob, 6, 10, '#1b1b2a').poly([[16, 14 + bob], [14, 18 + bob], [18, 18 + bob]], C.white).rect(15, 16 + bob, 2, 1, C.red); // habit, nœud papillon
    g.ellipse(16, 8 + bob, 6, 6, body).rect(17, 6 + bob, 2, 3, '#1b1b2a').rect(21, 6 + bob, 2, 3, '#1b1b2a');
    if (pose === 'slap') g.line(22, 18, 32, 14, body, 4).ellipse(31, 14, 3, 3, C.white); else g.line(22, 18, 26, 26, body, 3);
    if (fade) for (let i = 0; i < 6; i++) g.set(9 + i * 3, 20 + (i % 2) * 6, C.violet);
    return g.outline(INK);
  };
  // Armure hantée : bouclier devant (les tirs de face rebondissent en partie), charge à la lance. pose : 'walk0', 'walk1', 'wind', 'charge'.
  S_.armure = pose => {
    const g = P.make(50, 50, 4, 4), step = pose === 'walk1' ? 2 : 0, low = pose === 'wind' ? 2 : 0;
    g.rect(13 - step, 38, 5, 5, C.steelD).rect(21 + step, 38, 5, 5, C.steelD);
    g.poly([[12, 18 + low], [27, 18 + low], [28, 38], [11, 38]], C.steel).paint(C.steel, C.steelD, x => x < 15);
    g.ellipse(19, 11 + low, 7, 7, C.steel).rect(18, 10 + low, 9, 2, '#120a1c').rect(22, 10 + low, 2, 2, C.violet);
    g.poly([[16, 4 + low], [22, 4 + low], [19, -2 + low]], C.red); // panache
    // bouclier en avant
    g.poly([[27, 16 + low], [35, 16 + low], [35, 32 + low], [31, 37 + low], [27, 32 + low]], C.wallL).rect(30, 20 + low, 3, 10, C.gold);
    const lance = pose === 'charge' ? [[20, 26], [42, 26]] : pose === 'wind' ? [[14, 30], [34, 20]] : [[24, 40], [30, 8]];
    g.line(lance[0][0], lance[0][1] + low, lance[1][0], lance[1][1] + low, C.wood, 2).set(lance[1][0], lance[1][1] + low, C.white);
    return g.outline(INK);
  };
  // Gargouille : pierre immobile en hauteur, puis piqué. pose : 'stone', 'fly0', 'fly1', 'dive'.
  S_.gargouille = pose => {
    const g = P.make(44, 40, 4, 3), stone = pose === 'stone', up = pose === 'fly1', col = stone ? C.stoneD : C.stone;
    if (!stone) for (const d of [-1, 1]) g.poly([[17, 12], [17 + d * 15, up ? 1 : 9], [17 + d * 10, up ? 10 : 18]], C.stoneD);
    else for (const d of [-1, 1]) g.poly([[17, 12], [17 + d * 8, 8], [17 + d * 7, 18]], C.stoneD);
    g.ellipse(17, 18, 8, 7, col).ellipse(24, 12, 5, 5, col);
    for (const d of [-1, 1]) g.poly([[24 + d * 3, 8], [24 + d * 4, 2], [24 + d * 1, 7]], col);
    g.rect(25, 11, 2, 2, stone ? '#2a2632' : C.red).rect(27, 15, 3, 1, '#120a1c');
    if (pose === 'dive') g.line(12, 24, 6, 30, C.stoneD, 3).line(20, 24, 22, 31, C.stoneD, 3); else g.rect(11, 24, 4, 4, C.stoneD).rect(19, 24, 4, 4, C.stoneD);
    return g.outline(INK);
  };
  // Chandelier vivant : lance des flammes maudites. pose : 'walk0', 'walk1', 'cast'.
  S_.chandelier = pose => {
    const g = P.make(36, 50, 4, 5), cast = pose === 'cast', step = pose === 'walk1' ? 2 : 0;
    g.line(13, 32, 9 - step, 40, C.goldD, 3).line(17, 32, 21 + step, 40, C.goldD, 3);
    g.ellipse(15, 28, 6, 5, C.gold).rect(14, 16, 3, 12, C.goldD);
    g.ellipse(15, 16, 11, 3, C.gold);
    for (const [x, hgt] of [[5, 5], [15, 7], [25, 5]]) { g.rect(x - 1, 16 - hgt, 3, hgt, '#f1e6c8'); g.ellipse(x, 16 - hgt - 2, cast ? 3 : 2, cast ? 4 : 3, cast ? C.violet : C.flame).set(x, 16 - hgt - 2, cast ? C.pink : C.flameL); }
    g.rect(16, 26, 2, 2, C.violet).rect(13, 26, 2, 2, C.violet);
    return g.outline(INK);
  };

  // ───────────── Roi des ombres ─────────────
  // pose : 'idle0', 'idle1', 'wind', 'strike'. phase : 0, 1 (couronne fêlée), 2 (manteau déchiré, cœur d'ombre).
  S_.roi = (pose, phase) => {
    const g = P.make(104, 108, 10, 10), breath = pose === 'idle1' ? 1 : 0, lean = pose === 'strike' ? 3 : pose === 'wind' ? -2 : 0;
    const cloak = phase === 2 ? '#24102e' : '#1b0f2a', trim = phase === 2 ? '#6a2a7a' : C.violet;
    g.poly([[24 + lean, 30], [64 + lean, 30], [78, 86], [10, 86]], cloak);
    for (let x = 12; x < 78; x += 8) g.poly([[x, 86], [x + 4, 86], [x + 2, phase === 2 ? 76 : 90]], cloak); // bas du manteau
    g.line(24 + lean, 32, 12, 84, trim, 2).line(64 + lean, 32, 76, 84, trim, 2);
    g.ellipse(44 + lean, 22 + breath, 11, 12, '#0c0612'); // visage d'ombre
    for (const x of [39, 48]) g.rect(x + lean, 20 + breath, 4, pose === 'wind' ? 4 : 2, phase === 2 ? C.red : C.pink);
    // couronne (fêlée en phase 2)
    g.rect(34 + lean, 8 + breath, 20, 4, C.gold);
    for (const x of [34, 41, 48, 53]) g.poly([[x + lean, 8 + breath], [x + 2 + lean, 1 + breath], [x + 4 + lean, 8 + breath]], C.gold);
    if (phase >= 1) g.line(44 + lean, 2 + breath, 42 + lean, 11 + breath, '#0c0612', 2);
    const arm = side => {
      const sx = 44 + side * 20 + lean, p = pose === 'wind' ? [sx + side * 10, 6] : pose === 'strike' ? [sx + side * 8, 80] : [sx + side * 10, 60 + breath];
      g.line(sx, 34, p[0], p[1], cloak, 9, 6); g.ellipse(p[0], p[1], 5, 5, '#0c0612').ellipse(p[0], p[1], 3, 3, trim);
    };
    arm(-1); arm(1);
    if (phase === 2) g.ellipse(44, 54, 7, 7, '#000000').ellipse(44, 54, 5, 5, C.pink).ellipse(44 + breath, 53, 2, 2, C.white);
    return g.outline(INK);
  };
  // Pilier d'ombre (attaque du Roi) : cercle annoncé puis colonne.
  A.shadowStrike = function (g, h, GY) {
    if (h.t <= h.tele) {
      g.fillStyle = C.violet; g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(h.t * 16)); g.beginPath(); g.ellipse(h.x, GY - 2, h.w / 2, 6, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(h.x - h.w / 2, GY - 170, h.w, 170); g.setLineDash([]);
      return;
    }
    const k = Math.min(1, (h.t - h.tele) / 0.1);
    g.fillStyle = 'rgba(30,10,50,0.9)'; g.fillRect(h.x - h.w / 2, GY - 170 * k, h.w, 170 * k);
    g.fillStyle = C.pink; g.fillRect(h.x - 2, GY - 170 * k, 4, 170 * k);
  };

  A.K = K; A.S = S;
  A.draw = (g, id, pose, x, y, o = {}) => P.draw(g, P.image(`manoir:${id}:${pose}:${o.phase || 0}`, () => S_[id](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
})(window.LR = window.LR || {});
