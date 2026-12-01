// Dessins de la Caldeira (monde 2, vagues 11 à 20), en pixel art écrit dans le code, sur le modèle de la Forêt.
// Les fonctions « sprites » fabriquent des grilles (testables sans navigateur) ; les autres les affichent.
(function (LR) {
  'use strict';
  const P = LR.Pixel, A = (LR.VolcanArt = {});
  const K = 3, S = 1.6, INK = '#140806';
  const C = {
    rock: '#3a2b2e', rockD: '#241a1d', rockL: '#5a4246', ash: '#6d5a5c', lava: '#ff6a1f', lavaL: '#ffc14d', lavaD: '#c2321a',
    ember: '#ff8a3e', glass: '#20162e', glassL: '#4b3a6e', red: '#ff2e4c', white: '#ffffff', amber: '#ffd34d', cream: '#f1e6c8',
  };
  const SPAN = 320;
  function wrap(g, x, draw) { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); }

  // ───────────── Décor ─────────────
  function sky(w, h) {
    const g = P.make(w, h), bands = ['#0d0408', '#16060c', '#220a10', '#341012', '#4d1712', '#6e2612', '#8c3a14'];
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) {
      const u = (y / h) * (bands.length - 1), i = Math.floor(u), f = u - i, mix = Math.max(0, (f - 0.7) / 0.3);
      for (let x = 0; x < w; x++) g.set(x, y, bands[Math.min(bands.length - 1, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
    }
    const r = P.rng(13);
    for (let i = 0; i < (w * h) / 500; i++) g.set(r() * w, r() * h * 0.7, r() < 0.3 ? '#ffb070' : '#7a3a2a'); // cendres incandescentes
    return g;
  }
  function cones(h) { // volcans lointains avec leurs coulées
    const g = P.make(SPAN, h), r = P.rng(3);
    for (const [base, half, tall] of [[60, 70, 0.9], [210, 90, 0.75], [300, 50, 0.55]]) {
      wrap(g, base, px => {
        const top = h * (1 - tall);
        g.poly([[px - half, h], [px - 9, top], [px + 9, top], [px + half, h]], '#1f0d10');
        g.poly([[px - 9, top], [px + 9, top], [px + 5, top + 4], [px - 5, top + 4]], C.lavaD);
        let x = px, y = top + 3;
        for (let k = 0; k < 14; k++) { const nx = x + (r() - 0.45) * 5, ny = y + (h - top) / 14; g.line(x, y, nx, ny, k < 5 ? C.lava : C.lavaD, 2, 1); x = nx; y = ny; }
      });
    }
    return g;
  }
  function spires(h) { // aiguilles de basalte au milieu
    const g = P.make(SPAN, h), r = P.rng(29);
    for (let x = 0; x < SPAN; x += 18 + Math.floor(r() * 22)) {
      const tall = 20 + r() * (h - 26), half = 4 + r() * 6;
      wrap(g, x, px => {
        g.poly([[px - half - 3, h], [px - half * 0.5, h - tall], [px + half * 0.5, h - tall - 3], [px + half + 3, h]], '#170a0c');
        g.line(px - half * 0.5 + 1, h - tall + 2, px - half, h - 2, '#2a1418', 2);
        if (r() < 0.4) g.rect(px - 1, h - tall * 0.6, 2, 3, C.lavaD);
      });
    }
    return g;
  }
  function soil() {
    const w = 160, h = 90, g = P.make(w, h), r = P.rng(17);
    g.rect(0, 0, w, h, C.rockD); g.rect(0, 0, w, 5, C.rock); g.rect(0, 0, w, 2, C.rockL);
    for (let i = 0; i < 80; i++) g.ellipse(r() * w, 8 + r() * (h - 10), 1 + r() * 2, 1 + r(), r() < 0.5 ? '#2e2125' : '#1b1215');
    // fissures de lave
    for (let i = 0; i < 6; i++) { let x = r() * w, y = 4; for (let k = 0; k < 10; k++) { const nx = x + (r() - 0.5) * 8, ny = y + 1.5 + r() * 2; g.line(x, y, nx, ny, k < 4 ? C.lava : C.lavaD, k < 3 ? 2 : 1); x = nx; y = ny; } }
    for (let x = 0; x < w; x++) if (r() < 0.2) g.set(x, 0, C.ash);
    return g;
  }
  const layer = (key, build) => P.image('volcan:' + key, build);
  function tile(g, img, offset, y, viewW) {
    const w = img.width * K;
    for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K);
  }
  A.backdrop = function (g, cam, drift, clock, view) {
    const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
    g.imageSmoothingEnabled = false;
    g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
    const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
    const deco = k => { const d = window.LR.Decor && window.LR.Decor.volcan; if (d && d[k]) d[k](g, cam, clock, view, { place, layer, K, tile }); }; // 4.3 : plans de décor en plus (js/decor.js)
    deco('sky');
    place(layer(`cones:${h}`, () => cones(Math.min(h, 120))), 0.12);
    deco('far');
    place(layer(`aiguilles:${h}`, () => spires(Math.min(h, 70))), 0.4);
    deco('mid');
    const ground = layer('sol', soil);
    tile(g, ground, cam, GY, VW);
    if (VH + 20 > GY + ground.height * K) { g.fillStyle = '#120a0c'; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    deco('ground');
  };
  // Devant le jeu : braises qui montent (rien si l'appareil demande moins d'effets).
  A.front = function (g, cam, clock, view) {
    { const d = window.LR.Decor && window.LR.Decor.volcan; if (d && d.front) d.front(g, cam, clock, view); }
    if (view.low) return;
    const { VW, GY } = view;
    for (let i = 0; i < 16; i++) {
      const u = (clock * (0.08 + (i % 5) * 0.02) + i * 0.137) % 1;
      const x = (((i * 151 - cam * 0.6 + Math.sin(clock + i) * 20) % (VW + 40)) + VW + 40) % (VW + 40) - 20, y = GY - u * GY * 0.9;
      g.fillStyle = `rgba(255,${120 + (i % 3) * 40},60,${(0.85 * (1 - u)).toFixed(2)})`; g.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
  };

  // ───────────── Terrain ─────────────
  function ledge(w) {
    const g = P.make(w + 8, 18), r = P.rng(w + 5);
    g.poly([[4, 4], [w + 4, 4], [w + 1, 12], [7, 12]], C.rock).rect(4, 3, w, 2, C.rockL);
    for (let x = 6; x < w + 2; x += 4 + Math.floor(r() * 5)) g.line(x, 5, x + (r() - 0.5) * 3, 11, C.rockD);
    for (let x = 8; x < w; x += 9 + Math.floor(r() * 8)) g.rect(x, 12, 2, 2 + Math.floor(r() * 3), C.lavaD); // gouttes de lave sous la corniche
    return g.outline(INK);
  }
  function boulder(w, h) {
    const g = P.make(w + 8, h + 4), r = P.rng(w * 7 + h), base = h + 2;
    g.poly([[4, base], [2, base - h * 0.6], [w * 0.3 + 4, 3], [w * 0.75 + 4, 4], [w + 6, base - h * 0.5], [w + 6, base]], C.rock);
    g.line(w * 0.3 + 5, 5, 6, base - 3, C.rockL, 2);
    for (let k = 0; k < 4; k++) { const x = 6 + r() * (w - 4), y = 6 + r() * (h - 8); g.line(x, y, x + (r() - 0.5) * 8, y + 4 + r() * 5, k % 2 ? C.lava : C.lavaD); }
    return g.outline(INK);
  }
  const put = (g, img, x, y, o) => P.draw(g, img, x, y, K, o);
  A.platform = function (g, p, GY) {
    const w = Math.round(p.w / K), img = P.image('volcan:corniche:' + w, () => ledge(w));
    g.imageSmoothingEnabled = false;
    g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
  };
  A.block = function (g, b, GY) {
    const w = Math.round(b.w / K), h = Math.round(b.alt / K);
    put(g, P.image(`volcan:rocher:${w}x${h}`, () => boulder(w, h)), b.x, GY + K);
  };
  A.bounce = A.block; // pas de champignon ici : la Caldeira n'en déclare pas
  function pool(w, k) { // bassin de lave, k : bouillonnement 0..3
    const g = P.make(w + 4, 10), r = P.rng(w + k);
    g.rect(2, 3, w, 6, C.lavaD).rect(2, 3, w, 3, C.lava);
    for (let i = 0; i < w / 6; i++) g.ellipse(4 + r() * (w - 4), 3 + r() * 2, 1 + ((i + k) % 3), 1, C.lavaL);
    g.rect(0, 8, w + 4, 2, C.rockD);
    return g;
  }
  function vent(state) { // bouche de geyser : 0 repos, 1 alerte
    const g = P.make(26, 14);
    g.poly([[1, 13], [7, 4], [19, 4], [25, 13]], C.rock).rect(9, 3, 8, 3, state ? C.lava : C.rockD);
    g.line(7, 5, 3, 12, C.rockL);
    return g.outline(INK);
  }
  A.hazard = function (g, hz, GY, clock, state) {
    g.imageSmoothingEnabled = false;
    if (hz.kind === 'geyser') {
      put(g, P.image('volcan:bouche:' + (state === 'warn' ? 1 : 0), () => vent(state === 'warn' ? 1 : 0)), hz.x, GY + K);
      if (state === 'warn') { g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(hz.x - hz.w / 2, GY - 130, hz.w, 126); g.setLineDash([]); }
      if (state !== 'on') return;
      for (let i = 0; i < 24; i++) { // colonne de flammes
        const u = (clock * 1.6 + i * 0.11) % 1, x = hz.x + Math.sin(i * 7.3 + clock * 5) * (hz.w / 2 - 6) * (1 - u * 0.5), y = GY - 6 - u * 124, s = 8 + (i % 3) * 3;
        g.fillStyle = u < 0.4 ? '#ffe28a' : u < 0.75 ? '#ff8a3e' : 'rgba(194,50,26,0.7)'; g.fillRect(Math.round(x / K) * K - s / 2, Math.round(y / K) * K - s / 2, s, s);
      }
      g.strokeStyle = C.red; g.lineWidth = 2; g.strokeRect(hz.x - hz.w / 2, GY - 130, hz.w, 126);
      return;
    }
    const w = Math.round(hz.w / K);
    put(g, P.image(`volcan:lave:${w}:${Math.floor(clock * 4) % 4}`, () => pool(w, Math.floor(clock * 4) % 4)), hz.x, GY + 3 * K);
  };

  // ───────────── Ennemis (tournés vers la droite) ─────────────
  const S_ = (A.sprites = {});
  // Braisard : petit démon de braise. pose : 'walk0', 'walk1', 'wind' (s'embrase), 'blast'.
  S_.braisard = pose => {
    const g = P.make(32, 34, 2, 3), hot = pose === 'wind' || pose === 'blast', step = pose === 'walk1' ? 2 : 0, body = hot ? '#ff6a1f' : '#7a2a1a';
    g.rect(9 - step, 24, 4, 3, INK).rect(16 + step, 24, 4, 3, INK);
    g.ellipse(14, 17, 8, 8, body).paint(body, hot ? '#ffc14d' : '#4d1a12', (x, y) => (hot ? y < 13 : y > 20));
    for (const [x, y] of [[8, 14], [19, 19], [12, 21]]) g.set(x, y, C.lavaL);
    for (const d of [-1, 1]) g.poly([[14 + d * 4, 10], [14 + d * 7, 2], [14 + d * 6, 11]], hot ? C.lavaL : C.lava); // cornes de flamme
    g.rect(15, 14, 3, 3, hot ? C.white : C.amber).rect(20, 14, 2, 3, hot ? C.white : C.amber);
    g.rect(15, 20, 6, 1, INK);
    if (pose === 'blast') for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.line(14 + Math.cos(a) * 9, 17 + Math.sin(a) * 9, 14 + Math.cos(a) * 12, 17 + Math.sin(a) * 12, C.lavaL, 2, 1); }
    return g.outline(INK);
  };
  // Salamandre : lézard de lave rapide. pose : 'run0'…'run3', 'wind', 'dash'.
  S_.salamandre = pose => {
    const g = P.make(48, 22, 2, 1), dash = pose === 'dash', low = pose === 'wind' ? 2 : 0, n = +pose.slice(3) || 0;
    const legs = dash ? [[12, 13, 6, 15], [16, 13, 12, 16], [28, 13, 34, 15], [32, 13, 38, 14]]
      : [[[12, 13, 9, 17], [16, 13, 18, 17], [28, 13, 25, 17], [32, 13, 35, 17]], [[12, 13, 13, 17], [16, 13, 15, 16], [28, 13, 29, 16], [32, 13, 31, 17]],
        [[12, 13, 16, 17], [16, 13, 11, 17], [28, 13, 33, 17], [32, 13, 27, 17]], [[12, 13, 12, 16], [16, 13, 16, 17], [28, 13, 28, 17], [32, 13, 32, 16]]][n];
    legs.forEach(([a, b, c, d]) => g.line(a, b + low, c, d, '#7a2a1a', 2));
    g.line(10, 12 + low, 1, dash ? 10 : 14 + low, '#a23a1a', 4, 1); // queue
    g.ellipse(21, 11 + low, 12, 4, '#c2321a').paint('#c2321a', '#ff6a1f', (x, y) => y < 10 + low);
    g.ellipse(35, 10 + low, 6, 3.5, '#c2321a').poly([[38, 9 + low], [43, 11 + low], [38, 13 + low]], '#c2321a');
    for (const x of [14, 19, 24, 29]) g.set(x, 8 + low, C.lavaL);
    g.rect(37, 8 + low, 2, 2, pose === 'wind' || dash ? C.white : C.amber);
    if (dash) for (let i = 0; i < 3; i++) g.line(0, 7 + i * 3, 6, 7 + i * 3, C.lavaL);
    return g.outline(INK);
  };
  // Obsidien : bloc de verre volcanique. pose : 'walk0', 'walk1', 'guard' (carapace fermée), 'wind', 'slam'.
  S_.obsidien = pose => {
    const g = P.make(48, 44, 5, 3), guard = pose === 'guard', slam = pose === 'slam', up = pose === 'wind' ? -4 : 0, step = pose === 'walk1' ? 2 : 0;
    g.rect(10 - step, 32, 6, 4, C.glass).rect(22 + step, 32, 6, 4, C.glass);
    g.poly([[8, 12], [30, 10], [33, 31], [6, 32]], C.glass).paint(C.glass, C.glassL, (x, y) => x < 14 && y < 24);
    for (const [a, b, c, d] of [[12, 14, 18, 28], [24, 12, 28, 26], [10, 22, 30, 20]]) g.line(a, b, c, d, guard ? '#6c5a9e' : C.lava);
    if (!guard) g.rect(21, 17, 4, 3, C.lavaL).rect(27, 17, 3, 3, C.lavaL); // yeux visibles : il est vulnérable
    else g.rect(20, 17, 11, 2, '#6c5a9e');
    const arm = (x, y1) => { g.line(x, 16, x + (x < 19 ? -5 : 5), y1, C.glass, 6, 5); g.ellipse(x + (x < 19 ? -5 : 5), y1, 4, 4, C.glassL); };
    if (slam) { arm(8, 34); arm(30, 34); } else { arm(8, 22 + up); arm(30, 22 + up); }
    return g.outline(INK);
  };
  // Cendre volante : esprit de braise ailé. pose : 'fly0', 'fly1', 'drop'.
  S_.cendre = pose => {
    const g = P.make(36, 28, 2, 1), up = pose === 'fly1';
    for (const d of [-1, 1]) g.poly([[16, 11], [16 + d * 15, up ? 2 : 9], [16 + d * 10, up ? 9 : 15]], '#5a4246').line(16, 11, 16 + d * 13, up ? 4 : 11, C.ash);
    g.ellipse(16, 13, 6, 6, '#4d3a3c').ellipse(16, 15, 4, 3, pose === 'drop' ? C.lavaL : C.lava);
    g.rect(13, 10, 2, 2, C.amber).rect(18, 10, 2, 2, C.amber);
    if (pose === 'drop') g.rect(15, 19, 3, 4, C.lavaL);
    return g.outline(INK);
  };

  // ───────────── Colosse de lave ─────────────
  // pose : 'idle0', 'idle1', 'wind', 'strike'. phase : 0 armure entière, 1 fendue, 2 cœur en fusion exposé.
  S_.colosse = (pose, phase) => {
    const g = P.make(98, 92, 8, 4), r = P.rng(57), breath = pose === 'idle1' ? 1 : 0, lean = pose === 'strike' ? 3 : pose === 'wind' ? -2 : 0;
    const shell = phase === 2 ? '#2a1a1d' : C.rock, glow = [C.lava, '#ff8a3e', '#ffe28a'][phase];
    for (const [x0, x1] of [[30, 22], [50, 60]]) { g.line(x0, 58, x1, 76, shell, 12, 10); g.rect(x1 - 7, 74, 14, 5, C.rockD); } // jambes
    g.poly([[18 + lean, 22], [64 + lean, 20], [70, 44], [62, 62], [24, 62], [14, 44]], shell); // torse
    for (let i = 0; i < 6 + phase * 4; i++) { const x = 22 + r() * 42, y = 26 + r() * 32; g.line(x + lean, y, x + (r() - 0.5) * 10, y + 5 + r() * 6, glow, phase === 2 ? 2 : 1); }
    g.line(18 + lean, 25, 15, 44, C.rockL, 3);
    // Tête
    g.poly([[32 + lean, 8 + breath], [52 + lean, 8 + breath], [55 + lean, 22], [29 + lean, 22]], shell);
    for (const x of [35, 45]) g.rect(x + lean, 13 + breath, 5, pose === 'wind' ? 4 : 3, glow);
    g.rect(36 + lean, 19, 12, 2, pose === 'strike' ? glow : INK);
    // Bras-poings
    const arm = side => {
      const sx = 41 + side * 25 + lean, pts = pose === 'wind' ? [sx + side * 6, 6] : pose === 'strike' ? [sx + side * 4, 74] : [sx + side * 8, 54 + breath];
      g.line(sx, 26, pts[0], pts[1], shell, 11, 9); g.ellipse(pts[0], pts[1], 8, 7, shell).ellipse(pts[0] - side * 2, pts[1] - 2, 3, 2, glow);
    };
    arm(-1); arm(1);
    if (phase === 2) g.ellipse(41, 40, 8, 7, '#170b06').ellipse(41, 40, 6, 5, C.lavaL).ellipse(41 + breath, 39, 3, 2, C.white);
    return g.outline(INK);
  };
  // Poing qui s'abat (attaque du Colosse) : ombre annoncée puis impact.
  A.fistStrike = function (g, h, GY) {
    if (h.t <= h.tele) {
      g.fillStyle = C.red; g.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(h.t * 16)); g.beginPath(); g.ellipse(h.x, GY - 2, h.w / 2, 7, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = C.red; g.lineWidth = 2; g.setLineDash([4, 6]); g.strokeRect(h.x - h.w / 2, GY - 150, h.w, 150); g.setLineDash([]);
      return;
    }
    const k = Math.min(1, (h.t - h.tele) / 0.08);
    g.fillStyle = '#3a2b2e'; g.fillRect(h.x - h.w / 2, GY - 150 * k, h.w, 150 * k);
    g.fillStyle = C.lava; g.fillRect(h.x - h.w / 2 - 6, GY - 8, h.w + 12, 8);
  };

  A.K = K; A.S = S;
  A.draw = (g, id, pose, x, y, o = {}) => P.draw(g, P.image(`volcan:${id}:${pose}:${o.phase || 0}`, () => S_[id](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
})(window.LR = window.LR || {});
