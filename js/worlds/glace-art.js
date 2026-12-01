// Dessins de la Banquise du Titan (monde 3, vagues 21 à 30), en pixel art écrit dans le code.
(function (LR) {
  'use strict';
  const P = LR.Pixel, A = (LR.GlaceArt = {});
  const K = 3, S = 1.6, INK = '#081426';
  const C = {
    ice: '#bfeaff', iceD: '#6fb6e0', iceL: '#ffffff', deep: '#2b6c9e', snow: '#eef7ff', snowD: '#b9d3ea', blue: '#5fb8ff',
    fur: '#e6eef6', furD: '#9fb4c8', stone: '#4a5a70', stoneD: '#2e3a4c', red: '#ff2e4c', amber: '#ffd34d', white: '#ffffff', cyan: '#7df9ff',
  };
  const SPAN = 320;
  function wrap(g, x, draw) { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); }

  // ───────────── Décor ─────────────
  function sky(w, h) {
    const g = P.make(w, h), bands = ['#030816', '#06102a', '#0a1a3c', '#10284e', '#1a3a62', '#2b5478', '#4a7896'];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) {
      const u = (y / h) * (bands.length - 1), i = Math.floor(u), f = u - i, mix = Math.max(0, (f - 0.7) / 0.3);
      for (let x = 0; x < w; x++) g.set(x, y, bands[Math.min(bands.length - 1, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
    }
    const r = P.rng(31);
    for (let i = 0; i < (w * h) / 600; i++) g.set(r() * w, r() * h * 0.5, r() < 0.3 ? '#ffffff' : '#9fc6e8');
    // aurore boréale : dessinée en rubans animés par js/decor.js (4.3)
    return g;
  }
  function peaks(h) {
    const g = P.make(SPAN, h);
    for (const [base, half, tall] of [[40, 80, 0.85], [190, 100, 1], [290, 60, 0.6]]) wrap(g, base, px => {
      const top = h * (1 - tall);
      g.poly([[px - half, h], [px, top], [px + half, h]], '#1c3554');
      g.poly([[px - half * 0.22, top + (h - top) * 0.22], [px, top], [px + half * 0.22, top + (h - top) * 0.22], [px, top + (h - top) * 0.3]], '#dfeefa');
    });
    return g;
  }
  function spires(h) {
    const g = P.make(SPAN, h), r = P.rng(47);
    for (let x = 0; x < SPAN; x += 16 + Math.floor(r() * 22)) {
      const tall = 18 + r() * (h - 22), half = 3 + r() * 5;
      wrap(g, x, px => { g.poly([[px - half, h], [px, h - tall], [px + half, h]], '#2a5478'); g.line(px - 1, h - tall + 3, px - half + 1, h - 1, '#6fb6e0'); });
    }
    return g;
  }
  function soil() {
    const w = 160, h = 90, g = P.make(w, h), r = P.rng(19);
    g.rect(0, 0, w, h, C.stoneD); g.rect(0, 0, w, 7, C.snow); g.rect(0, 5, w, 2, C.snowD);
    for (let i = 0; i < 60; i++) g.ellipse(r() * w, 10 + r() * (h - 12), 1 + r() * 2, 1, r() < 0.5 ? '#3a475c' : '#263142');
    for (let x = 0; x < w; x++) { if (r() < 0.25) g.set(x, 7, C.snowD); if (r() < 0.15) g.set(x, 0, C.white); }
    return g;
  }
  const layer = (key, build) => P.image('glace:' + key, build);
  function tile(g, img, offset, y, viewW) { const w = img.width * K; for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K); }
  A.backdrop = function (g, cam, drift, clock, view) {
    const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
    g.imageSmoothingEnabled = false;
    g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
    const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
    const deco = k => { const d = window.LR.Decor && window.LR.Decor.glace; if (d && d[k]) d[k](g, cam, clock, view, { place, layer, K, tile }); }; // 4.3 : plans de décor en plus (js/decor.js)
    deco('sky');
    place(layer(`pics:${h}`, () => peaks(Math.min(h, 130))), 0.12);
    deco('far');
    place(layer(`aiguilles:${h}`, () => spires(Math.min(h, 60))), 0.4);
    deco('mid');
    const ground = layer('sol', soil);
    tile(g, ground, cam, GY, VW);
    if (VH + 20 > GY + ground.height * K) { g.fillStyle = '#1a2230'; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    deco('ground');
  };
  // Devant le jeu : neige qui tombe en biais (rien en mode économie).
  A.front = function (g, cam, clock, view) {
    { const d = window.LR.Decor && window.LR.Decor.glace; if (d && d.front) d.front(g, cam, clock, view); }
    if (view.low) return;
    const { VW, GY } = view;
    g.fillStyle = 'rgba(240,248,255,0.8)';
    for (let i = 0; i < 26; i++) {
      const u = (clock * (0.06 + (i % 4) * 0.02) + i * 0.173) % 1, x = (((i * 97 - cam * 0.7 + u * 160) % (VW + 40)) + VW + 40) % (VW + 40) - 20;
      g.fillRect(Math.round(x), Math.round(u * GY), i % 3 ? 2 : 3, i % 3 ? 2 : 3);
    }
  };

  // ───────────── Terrain ─────────────
  function ledge(w) {
    const g = P.make(w + 8, 16), r = P.rng(w + 9);
    g.rect(4, 4, w, 6, C.iceD).rect(4, 3, w, 3, C.ice).rect(4, 2, w, 1, C.snow);
    for (let x = 6; x < w; x += 5 + Math.floor(r() * 6)) g.poly([[x, 10], [x + 3, 10], [x + 1.5, 10 + 2 + r() * 4]], C.ice); // petits glaçons
    return g.outline(INK);
  }
  function block(w, h) {
    const g = P.make(w + 6, h + 4), base = h + 2, r = P.rng(w + h * 3);
    g.rect(3, 3, w, h - 1, C.iceD).rect(3, 3, w, 3, C.snow).rect(4, 6, 3, h - 6, C.ice);
    for (let k = 0; k < 3; k++) { const x = 6 + r() * (w - 6); g.line(x, 7, x + (r() - 0.5) * 6, base - 3, C.deep); }
    return g.outline(INK);
  }
  const put = (g, img, x, y, o) => P.draw(g, img, x, y, K, o);
  A.platform = function (g, p, GY) {
    const w = Math.round(p.w / K), img = P.image('glace:corniche:' + w, () => ledge(w));
    g.imageSmoothingEnabled = false;
    g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
  };
  A.block = function (g, b, GY) { const w = Math.round(b.w / K), h = Math.round(b.alt / K); put(g, P.image(`glace:bloc:${w}x${h}`, () => block(w, h)), b.x, GY + K); };
  A.bounce = A.block;
  function water(w, k) { // eau glacée : ralentit
    const g = P.make(w + 4, 8), r = P.rng(w + k);
    g.rect(2, 2, w, 6, C.deep).rect(2, 2, w, 2, C.blue);
    for (let i = 0; i < w / 8; i++) g.rect(3 + r() * (w - 5), 2 + ((i + k) % 2), 3, 1, C.ice);
    return g;
  }
  function icicle(len) { // stalactite suspendue
    const g = P.make(14, len + 2);
    g.poly([[1, 0], [13, 0], [7, len]], C.ice).line(4, 1, 7, len - 3, C.iceL).line(10, 1, 7, len - 4, C.iceD);
    return g.outline(INK);
  }
  A.hazard = function (g, hz, GY, clock, state) {
    g.imageSmoothingEnabled = false;
    if (hz.kind === 'icicle') {
      // Suspendues haut dans la caverne ; elles tremblent (alerte), puis tombent (actif).
      const top = GY - 300, img = P.image('glace:stalactite', () => icicle(24)), shake = state === 'warn' ? Math.sin(clock * 50) * 2 : 0;
      if (state === 'on') {
        const fall = Math.min(1, ((clock * 3) % 1) * 2);
        for (let i = -1; i <= 1; i++) P.draw(g, img, hz.x + i * hz.w * 0.3, top + 60 + fall * 220, K);
        g.strokeStyle = C.red; g.lineWidth = 2; g.strokeRect(hz.x - hz.w / 2, GY - 300, hz.w, 296);
        return;
      }
      for (let i = -1; i <= 1; i++) P.draw(g, img, hz.x + i * hz.w * 0.3 + shake, top + 72, K);
      if (state === 'warn') {
        g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(hz.x - hz.w / 2, GY - 300, hz.w, 296); g.setLineDash([]);
        g.fillStyle = C.red; g.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(clock * 12)); g.fillRect(hz.x - hz.w / 2, GY - 4, hz.w, 4); g.globalAlpha = 1;
      }
      return;
    }
    const w = Math.round(hz.w / K), k = Math.floor(clock * 2) % 2;
    put(g, P.image(`glace:eau:${w}:${k}`, () => water(w, k)), hz.x, GY + 2 * K);
  };

  // ───────────── Ennemis (tournés vers la droite) ─────────────
  const S_ = (A.sprites = {});
  // Givrelin : lutin de glace qui bondit. pose : 'idle0', 'idle1', 'crouch', 'jump'.
  S_.givrelin = pose => {
    const g = P.make(32, 36, 3, 3), squat = pose === 'crouch' ? 3 : 0, jump = pose === 'jump', bob = pose === 'idle1' ? 1 : 0;
    if (!jump) g.rect(8, 24, 4, 3, C.deep).rect(16, 24, 4, 3, C.deep); else { g.line(9, 22, 6, 27, C.deep, 3); g.line(17, 22, 21, 27, C.deep, 3); }
    g.ellipse(14, 17 + squat + bob, 8, 8 - squat * 0.5, C.ice).paint(C.ice, C.iceD, (x, y) => y > 20 + squat);
    for (const d of [-1, 1]) g.poly([[14 + d * 3, 10 + squat], [14 + d * 7, 2 + squat], [14 + d * 6, 12 + squat]], C.iceL);
    g.rect(15, 15 + squat + bob, 3, 3, C.deep).rect(20, 15 + squat + bob, 2, 3, C.deep).set(16, 15 + squat + bob, C.cyan);
    g.rect(16, 21 + squat, 4, 1, C.deep);
    return g.outline(INK);
  };
  // Ours de gel : massif, griffe annoncée. pose : 'walk0', 'walk1', 'wind', 'swipe'.
  S_.ours = pose => {
    const g = P.make(66, 48, 3, 4), step = pose === 'walk1' ? 3 : 0, wind = pose === 'wind', swipe = pose === 'swipe';
    for (const [x, d] of [[12, 1], [18, -1], [34, 1], [40, -1]]) g.line(x, 28, x + d * step * 0.5, 38, C.furD, 6, 5);
    g.ellipse(26, 22, 18, 11, C.fur).paint(C.fur, C.furD, (x, y) => y > 26);
    g.ellipse(44, wind ? 12 : 16, 9, 8, C.fur).ellipse(50, wind ? 14 : 18, 4, 3, C.furD).rect(52, wind ? 13 : 17, 2, 2, INK);
    g.ellipse(41, wind ? 5 : 9, 3, 3, C.fur);
    g.rect(46, wind ? 9 : 13, 3, 2, wind || swipe ? C.red : C.deep);
    const paw = swipe ? [[44, 20], [54, 34]] : wind ? [[42, 16], [50, 2]] : [[40, 24], [44, 36]];
    g.line(paw[0][0], paw[0][1], paw[1][0], paw[1][1], C.fur, 7, 6);
    for (const k of [-2, 0, 2]) g.line(paw[1][0] + k, paw[1][1], paw[1][0] + k + 2, paw[1][1] + (wind ? -3 : 3), C.deep);
    for (let i = 0; i < 6; i++) g.set(14 + i * 4, 13 + (i % 2), C.snowD);
    return g.outline(INK);
  };
  // Éclat flottant : cristal qui tourne et tire des éclats. pose : 'spin0', 'spin1', 'charge'.
  S_.eclat = pose => {
    const g = P.make(32, 34, 2, 2), c = pose === 'charge', w = pose === 'spin1' ? 6 : 9;
    g.poly([[14, 1], [14 + w, 15], [14, 29], [14 - w, 15]], c ? C.iceL : C.ice).paint(c ? C.iceL : C.ice, C.iceD, x => x > 14);
    g.line(14, 3, 14, 27, C.white);
    if (c) for (const [x, y] of [[3, 15], [25, 15], [14, 0]]) g.rect(x - 1, y - 1, 3, 3, C.cyan);
    g.rect(12, 13, 5, 4, c ? C.red : C.deep);
    return g.outline(INK);
  };
  // Lancier de glace : guerrier qui vise puis lance un javelot. pose : 'walk0', 'walk1', 'aim', 'throw'.
  S_.lancier = pose => {
    const g = P.make(48, 46, 5, 4), step = pose === 'walk1' ? 2 : 0, aim = pose === 'aim', thrown = pose === 'throw';
    g.rect(11 - step, 34, 5, 4, C.stoneD).rect(19 + step, 34, 5, 4, C.stoneD);
    g.poly([[11, 17], [24, 17], [25, 34], [10, 34]], C.stone).paint(C.stone, C.stoneD, x => x < 14);
    g.rect(12, 20, 12, 3, C.ice);
    g.ellipse(18, 11, 6, 6, C.furD).poly([[12, 8], [24, 8], [21, 2], [15, 2]], C.ice).rect(18, 10, 4, 2, aim ? C.red : C.cyan);
    if (!thrown) { const y = aim ? 14 : 22; g.line(aim ? 2 : 22, aim ? y + 2 : y - 12, aim ? 36 : 28, aim ? y - 2 : y + 10, C.ice, 2); g.poly([[aim ? 36 : 28, aim ? y - 4 : y + 8], [aim ? 40 : 30, aim ? y - 3 : y + 13], [aim ? 36 : 26, aim ? y : y + 12]], C.iceL); }
    g.line(22, 20, thrown ? 33 : 27, thrown ? 14 : 24, C.stone, 4);
    return g.outline(INK);
  };

  // ───────────── Titan du givre ─────────────
  // pose : 'idle0', 'idle1', 'wind', 'strike'. phase : 0, 1 (glace fendue), 2 (cœur de glace bleue exposé).
  S_.titan = (pose, phase) => {
    const g = P.make(100, 96, 8, 4), r = P.rng(71), breath = pose === 'idle1' ? 1 : 0, lean = pose === 'strike' ? 3 : pose === 'wind' ? -2 : 0;
    const body = phase === 2 ? '#8fb8d8' : C.ice, shade = phase === 2 ? '#4f7ea6' : C.iceD;
    for (const [x0, x1] of [[34, 26], [54, 64]]) { g.line(x0, 62, x1, 82, shade, 13, 11); g.rect(x1 - 8, 80, 16, 5, C.deep); }
    g.poly([[20 + lean, 24], [68 + lean, 22], [74, 48], [64, 66], [28, 66], [16, 48]], body).paint(body, shade, (x, y) => y > 52);
    for (let i = 0; i < 4 + phase * 4; i++) { const x = 26 + r() * 40, y = 28 + r() * 32; g.line(x + lean, y, x + (r() - 0.5) * 10, y + 6, C.deep); }
    g.poly([[34 + lean, 10 + breath], [56 + lean, 10 + breath], [58 + lean, 24], [32 + lean, 24]], body);
    for (const d of [-1, 1]) g.poly([[45 + d * 9 + lean, 12], [45 + d * 15 + lean, 0], [45 + d * 12 + lean, 14]], C.iceL); // cornes
    for (const x of [38, 48]) g.rect(x + lean, 15 + breath, 5, pose === 'wind' ? 4 : 3, phase === 2 ? C.cyan : C.deep);
    g.rect(39 + lean, 21, 13, 2, pose === 'wind' ? C.white : C.deep);
    const arm = side => {
      const sx = 44 + side * 26 + lean, p = pose === 'wind' ? [sx + side * 6, 4] : pose === 'strike' ? [sx + side * 4, 80] : [sx + side * 9, 58 + breath];
      g.line(sx, 28, p[0], p[1], body, 11, 9); g.ellipse(p[0], p[1], 8, 7, shade);
    };
    arm(-1); arm(1);
    if (phase === 2) g.ellipse(44, 42, 8, 7, '#0a1a3c').ellipse(44, 42, 6, 5, C.cyan).ellipse(44 + breath, 41, 2, 2, C.white);
    return g.outline(INK);
  };
  // Stalactite géante du Titan : ombre annoncée puis chute.
  A.icicleStrike = function (g, h, GY) {
    if (h.t <= h.tele) {
      g.fillStyle = C.red; g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(h.t * 16)); g.beginPath(); g.ellipse(h.x, GY - 2, h.w / 2, 6, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(h.x - h.w / 2, GY - 160, h.w, 160); g.setLineDash([]);
      return;
    }
    const k = Math.min(1, (h.t - h.tele) / 0.1), img = P.image('glace:stalactite-geante', () => icicle(48));
    P.draw(g, img, h.x, GY - 150 + k * 150, (h.w / 14));
  };

  A.K = K; A.S = S;
  A.draw = (g, id, pose, x, y, o = {}) => P.draw(g, P.image(`glace:${id}:${pose}:${o.phase || 0}`, () => S_[id](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
})(window.LR = window.LR || {});
