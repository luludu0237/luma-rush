// Dessins des mondes 5 et 6 (vagues 41 à 60) : la Faille corrompue et l'Abîme du Néant, en pixel art écrit dans le code.
// Un seul fichier, deux palettes : même gabarit que les autres mondes (backdrop, front, platform, block, hazard, draw).
(function (LR) {
  'use strict';
  const P = LR.Pixel, K = 3, S = 1.6, SPAN = 320;
  const RED = '#ff2e4c', WHITE = '#ffffff';
  const THEMES = {
    corrompu: {
      ink: '#0a0410', sky: ['#05010a', '#0c0418', '#160828', '#22103a', '#2e1446', '#3d1a52', '#52205e'], stars: ['#ff3e8a', '#4dffb8'],
      far: '#1a0a2a', farHi: '#ff3e8a', mid: '#2a1240', midHi: '#4dffb8', soil: '#1c0e26', top: '#5a2a6e', topHi: '#ff3e8a', speck: ['#2a1638', '#140a1c'],
      pool: '#3a0f3a', poolHi: '#ff3e8a', glitch: ['#ff3e8a', '#4dffb8', '#3ef2ff'], ledge: '#3a1a4e', ledgeTop: '#7a3a8e', below: '#120818',
      front: ['rgba(255,62,138,0.75)', 'rgba(77,255,184,0.7)'],
    },
    neant: {
      ink: '#000000', sky: ['#000000', '#020208', '#05050f', '#0a0a1a', '#101026', '#181834', '#222244'], stars: ['#ffffff', '#7df9ff'],
      far: '#0c0c1c', farHi: '#b8b8d8', mid: '#14142a', midHi: '#7df9ff', soil: '#08080f', top: '#2a2a4a', topHi: '#7df9ff', speck: ['#141428', '#05050c'],
      pool: '#000000', poolHi: '#b8b8d8', glitch: ['#ffffff', '#7df9ff', '#b44dff'], ledge: '#1a1a30', ledgeTop: '#3a3a60', below: '#020205',
      front: ['rgba(220,230,255,0.8)', 'rgba(125,249,255,0.6)'],
    },
  };
  const wrap = (g, x, draw) => { draw(x); if (x < 60) draw(x + SPAN); if (x > SPAN - 60) draw(x - SPAN); };
  const tile = (g, img, offset, y, viewW) => { const w = img.width * K; for (let x = -(((offset % w) + w) % w); x < viewW + 2; x += w) g.drawImage(img, x, y, w, img.height * K); };

  // ───────────── Ennemis et boss (tournés vers la droite), communs aux deux mondes ─────────────
  // Couleurs fixes par créature : un ennemi du Néant garde son look s'il apparaît ailleurs (renfort, coop).
  const C = { mag: '#ff3e8a', magD: '#a01e5a', grn: '#4dffb8', grnD: '#1e8a62', vio: '#3d1a52', vioD: '#22103a', blk: '#0a0a14', void: '#14142a',
    voidL: '#3a3a60', cyan: '#7df9ff', pale: '#d8dcf0', amber: '#ffd34d' };
  const S_ = {};
  // Glitchling : petit cube corrompu à un œil. Poses : idle0, idle1, blink (il se découpe avant de se téléporter).
  S_.glitch = pose => {
    const g = P.make(32, 34, 2, 2), bob = pose === 'idle1' ? 1 : 0;
    g.rect(7, 24, 4, 4, C.vioD).rect(17, 24, 4, 4, C.vioD);
    g.rect(4, 8 + bob, 22, 17, C.vio).rect(4, 8 + bob, 11, 17, C.magD).rect(15, 8 + bob, 11, 17, C.grnD);
    g.rect(4, 8 + bob, 22, 2, C.mag);
    g.ellipse(17, 15 + bob, 4, 4, '#ffffff').ellipse(18, 15 + bob, 2, 2, C.blk);
    if (pose === 'blink') for (const y of [11, 17, 22]) g.rect(0, y + bob, 30, 1, null).rect(2, y + bob, 4, 1, C.grn).rect(24, y + bob + 1, 5, 1, C.mag);
    return g.outline('#0a0410');
  };
  // Rongeur de code : gros ver segmenté qui laisse des flaques corrompues. Poses : walk0, walk1, spit.
  S_.rongeur = pose => {
    const g = P.make(68, 40, 2, 3), w = pose === 'walk1' ? 2 : 0, spit = pose === 'spit';
    for (let i = 0; i < 4; i++) g.ellipse(12 + i * 11, 24 - (i % 2 ? w : 0), 9, 8, i % 2 ? C.vio : C.vioD).rect(8 + i * 11, 30, 8, 2, C.magD);
    g.ellipse(54, spit ? 18 : 21, 10, 9, C.vio).rect(46, spit ? 12 : 15, 16, 2, C.mag);
    g.ellipse(58, spit ? 23 : 25, 4, spit ? 4 : 2, spit ? C.grn : C.blk);
    for (const x of [50, 57]) g.rect(x, spit ? 14 : 17, 2, 2, RED);
    for (let i = 0; i < 6; i++) g.set(10 + i * 7, 17 + (i % 2), C.grn);
    return g.outline('#0a0410');
  };
  // Œil corrompu : œil volant entouré de pixels détachés. Poses : float0, float1, charge (la pupille rougit).
  S_.oeil = pose => {
    const g = P.make(36, 34, 2, 2), ch = pose === 'charge', k = pose === 'float1' ? 1 : 0;
    g.ellipse(15, 15, 12, 10, C.pale).paint(C.pale, '#a8aac8', (x, y) => y > 19);
    g.ellipse(16, 15, 6, 6, ch ? RED : C.mag).ellipse(17, 15, 3, 3, C.blk).set(15, 13, '#ffffff');
    g.rect(3, 9, 24, 2, C.vioD);
    for (const [x, y] of [[1, 3], [28, 5], [0, 25], [29, 26], [14, 0]]) g.rect(x + k, y, 2, 2, k ? C.grn : C.mag);
    return g.outline('#0a0410');
  };
  // Fragment d'ombre : éclat noir bordé de lumière. Poses : spin0, spin1, drop.
  S_.ombre = pose => {
    const g = P.make(30, 32, 2, 2), t = pose === 'spin1' ? 3 : 0;
    g.poly([[14, 0], [24 - t, 14], [14, 28], [4 + t, 14]], C.blk).poly([[14, 3], [21 - t, 14], [14, 25], [7 + t, 14]], C.void);
    g.line(14, 2, 14, 26, C.voidL);
    g.ellipse(14, 13, 3, 3, pose === 'drop' ? WHITE : C.cyan);
    return g.outline(C.pale);
  };
  // Marcheur du vide : silhouette massive, charge annoncée. Poses : walk0, walk1, wind, dash.
  S_.marcheur = pose => {
    const g = P.make(44, 54, 2, 3), st = pose === 'walk1' ? 3 : 0, wind = pose === 'wind', dash = pose === 'dash';
    g.line(13, 34, 13 - st, 46, C.blk, 6, 5).line(27, 34, 27 + st, 46, C.blk, 6, 5);
    g.ellipse(20, 24, 15, 14, C.void).paint(C.void, C.blk, (x, y) => y > 28);
    g.ellipse(24, wind ? 6 : 9, 9, 8, C.void);
    g.rect(25, wind ? 4 : 7, 6, 2, wind || dash ? RED : C.cyan);
    if (dash) for (let i = 0; i < 4; i++) g.rect(0, 14 + i * 6, 6, 1, C.voidL);
    for (let i = 0; i < 5; i++) g.set(10 + i * 5, 20 + (i % 2) * 3, C.voidL);
    return g.outline(C.pale);
  };
  // Reflet : ton ombre, sans bras (comme les héros), qui vise puis tire. Poses : walk0, walk1, aim, shoot.
  S_.reflet = pose => {
    const g = P.make(34, 49, 2, 2), st = pose === 'walk1' ? 2 : 0, aim = pose === 'aim' || pose === 'shoot';
    g.line(11, 32, 11 - st, 43, C.blk, 4, 4).line(18, 32, 18 + st, 43, C.blk, 4, 4);
    g.ellipse(15, 24, 8, 11, C.void).ellipse(15, 10, 8, 8, C.void);
    g.rect(15, 8, 6, 3, aim ? RED : WHITE).rect(16, 9, 2, 1, C.blk);
    g.paint(C.void, C.blk, (x, y) => x < 12);
    if (pose === 'shoot') g.ellipse(26, 22, 3, 3, C.cyan);
    return g.outline(C.pale);
  };
  // La Trame du vide : voile flottant qui tire des fils, sans bras. Poses : idle0, idle1, wind, strike. Phase : couleur des fils.
  S_.trame = (pose, phase) => {
    const g = P.make(84, 100, 4, 4), b = pose === 'idle1' ? 2 : 0, wind = pose === 'wind', hit = pose === 'strike';
    const thread = [C.cyan, C.mag, WHITE][phase] || C.cyan;
    g.poly([[38, 6 + b], [66, 40 + b], [72, 84], [4, 84], [10, 40 + b]], C.void).poly([[38, 14 + b], [58, 42 + b], [62, 80], [14, 80], [18, 42 + b]], C.blk);
    for (let i = 0; i < 7; i++) g.line(10 + i * 9, 84, 8 + i * 9 + (i % 2 ? 3 : -3), 92, C.void, 3, 1);
    g.ellipse(38, 30 + b, 13, 11, C.blk);
    for (const d of [-1, 1]) g.rect(38 + d * 6 - 2, 28 + b, 4, wind ? 5 : 3, wind || hit ? RED : thread);
    for (let i = 0; i < 5; i++) g.line(20 + i * 9, 50 + b, 16 + i * 10, hit ? 92 : 70 + (i % 2) * 6, thread);
    if (phase === 2) g.ellipse(38, 58 + b, 6, 6, '#22103a').ellipse(38, 58 + b, 4, 4, thread).set(38, 57 + b, WHITE);
    return g.outline(C.pale);
  };

  function make(id) {
    const T = THEMES[id], A = {};
    const layer = (k, build) => P.image(id + ':' + k, build);
    function sky(w, h) {
      const g = P.make(w, h), bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], n = T.sky.length - 1;
      for (let y = 0; y < h; y++) {
        const u = (y / h) * n, i = Math.floor(u), mix = Math.max(0, (u - i - 0.7) / 0.3);
        for (let x = 0; x < w; x++) g.set(x, y, T.sky[Math.min(n, mix > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? i + 1 : i)]);
      }
      const r = P.rng(id === 'neant' ? 71 : 53);
      for (let i = 0; i < (w * h) / 500; i++) g.set(r() * w, r() * h * 0.6, T.stars[i % 2]);
      return g;
    }
    // Corrompu : piliers brisés traversés de lignes de glitch. Néant : îlots qui flottent dans le vide.
    function far(h) {
      const g = P.make(SPAN, h), r = P.rng(id === 'neant' ? 13 : 29);
      if (id === 'neant') {
        for (const [x, y, s] of [[40, 0.45, 26], [150, 0.25, 34], [260, 0.55, 22]]) wrap(g, x, px => {
          const top = h * y; g.poly([[px - s, top], [px + s, top], [px + s * 0.3, top + s * 1.2], [px - s * 0.4, top + s * 0.9]], T.far);
          g.rect(px - s, top, s * 2, 2, T.farHi);
        });
        return g;
      }
      for (let x = 10; x < SPAN; x += 34 + Math.floor(r() * 30)) {
        const tall = h * (0.4 + r() * 0.55), half = 8 + r() * 8, cut = r();
        wrap(g, x, px => {
          g.rect(px - half, h - tall, half * 2, tall, T.far);
          g.poly([[px - half, h - tall], [px + half, h - tall - 6 * cut], [px + half, h - tall + 6]], T.far);
          for (let k = 0; k < 3; k++) g.rect(px - half + r() * half, h - tall + r() * tall, 6 + r() * 8, 1, T.farHi);
        });
      }
      return g;
    }
    function mid(h) {
      const g = P.make(SPAN, h), r = P.rng(id === 'neant' ? 37 : 41);
      for (let x = 0; x < SPAN; x += 18 + Math.floor(r() * 26)) {
        const tall = 14 + r() * (h - 18), half = 3 + r() * 4;
        wrap(g, x, px => { g.poly([[px - half, h], [px - half * 0.3, h - tall], [px + half, h]], T.mid); if (r() < 0.6) g.rect(px - 1, h - tall * 0.7, 2, 2, T.midHi); });
      }
      return g;
    }
    function soil() {
      const w = 160, h = 90, g = P.make(w, h), r = P.rng(id === 'neant' ? 23 : 17);
      g.rect(0, 0, w, h, T.soil).rect(0, 0, w, 6, T.top).rect(0, 5, w, 1, T.speck[0]);
      for (let i = 0; i < 60; i++) g.rect(r() * w, 9 + r() * (h - 11), 1 + Math.floor(r() * 3), 1, T.speck[i % 2]);
      for (let x = 0; x < w; x++) if (r() < 0.08) g.set(x, 0, T.topHi);
      for (let i = 0; i < 4; i++) g.rect(r() * w, 12 + r() * (h - 20), 5, 1, T.glitch[i % 3]);
      return g;
    }
    A.backdrop = function (g, cam, drift, clock, view) {
      const { VW, VH, GY } = view, h = Math.ceil(GY / K) + 2, w = Math.ceil(VW / K) + 2;
      g.imageSmoothingEnabled = false;
      g.drawImage(layer(`ciel:${w}x${h}`, () => sky(w, h)), 0, 0, w * K, h * K);
      const place = (img, par) => tile(g, img, cam * par + drift * par * 0.15, GY - img.height * K + K, VW);
      place(layer(`loin:${h}`, () => far(Math.min(h, 140))), 0.12);
      place(layer(`pres:${h}`, () => mid(Math.min(h, 60))), 0.4);
      const ground = layer('sol', soil);
      tile(g, ground, cam, GY, VW);
      if (VH + 20 > GY + ground.height * K) { g.fillStyle = T.below; g.fillRect(-20, GY + ground.height * K - 1, VW + 40, VH + 20 - GY - ground.height * K + 2); }
    };
    // Devant le jeu : pixels arrachés qui montent (Corrompu) ou poussière de vide qui flotte (Néant). Rien en mode économie.
    A.front = function (g, cam, clock, view) {
      if (view.low) return;
      const { VW, GY } = view, up = id === 'corrompu';
      for (let i = 0; i < 22; i++) {
        const u = (clock * (0.05 + (i % 4) * 0.015) + i * 0.173) % 1, x = (((i * 89 - cam * 0.6 + Math.sin(u * 6 + i) * 20) % (VW + 40)) + VW + 40) % (VW + 40) - 20;
        g.fillStyle = T.front[i % 2]; g.fillRect(Math.round(x), Math.round((up ? 1 - u : u) * GY), i % 3 ? 2 : 3, up && i % 5 === 0 ? 6 : 2);
      }
    };
    function ledge(w) {
      const g = P.make(w + 8, 14), r = P.rng(w + 5);
      g.rect(4, 4, w, 6, T.ledge).rect(4, 3, w, 2, T.ledgeTop);
      for (let x = 6; x < w; x += 6 + Math.floor(r() * 8)) g.rect(x, 3, 2 + Math.floor(r() * 3), 1, T.glitch[x % 3]);
      return g.outline(T.ink);
    }
    function block(w, h) {
      const g = P.make(w + 6, h + 4), r = P.rng(w + h * 7);
      g.rect(3, 3, w, h - 1, T.ledge).rect(3, 3, w, 2, T.ledgeTop);
      for (let k = 0; k < 3; k++) g.rect(5 + r() * (w - 10), 7 + r() * (h - 10), 4 + r() * 6, 1, T.glitch[k]);
      return g.outline(T.ink);
    }
    const put = (g, img, x, y) => P.draw(g, img, x, y, K);
    A.platform = function (g, p, GY) {
      const w = Math.round(p.w / K), img = layer('corniche:' + w, () => ledge(w));
      g.imageSmoothingEnabled = false;
      g.drawImage(img, p.x - (img.width * K) / 2, GY - p.alt - 3 * K, img.width * K, img.height * K);
    };
    A.block = function (g, b, GY) { const w = Math.round(b.w / K), h = Math.round(b.alt / K); put(g, layer(`bloc:${w}x${h}`, () => block(w, h)), b.x, GY + K); };
    A.bounce = A.block;
    // Flaque de corruption (poison) ou fissure de vide (obscurité) : bord qui clignote, jamais invisible.
    function pool(w, k) {
      const g = P.make(w + 4, 8), r = P.rng(w + k);
      g.rect(2, 2, w, 6, T.pool).rect(2, 2, w, 1, T.poolHi);
      for (let i = 0; i < w / 7; i++) g.rect(3 + r() * (w - 5), 3 + ((i + k) % 3), 2, 1, T.glitch[(i + k) % 3]);
      return g;
    }
    A.hazard = function (g, hz, GY, clock) {
      g.imageSmoothingEnabled = false;
      const w = Math.round(hz.w / K), k = Math.floor(clock * 3) % 3;
      put(g, layer(`flaque:${w}:${k}`, () => pool(w, k)), hz.x, GY + 2 * K);
    };
    // Fil de la Trame : trait annoncé (pointillés rouges), puis fil de lumière.
    A.threadStrike = function (g, h, GY) {
      if (h.t <= h.tele) {
        g.strokeStyle = RED; g.lineWidth = 2; g.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(h.t * 14)); g.setLineDash([4, 6]);
        g.strokeRect(h.x - h.w / 2, GY - 200, h.w, 200); g.setLineDash([]); g.globalAlpha = 1; return;
      }
      g.fillStyle = id === 'neant' ? 'rgba(220,240,255,0.9)' : 'rgba(255,62,138,0.9)'; g.fillRect(h.x - h.w / 4, GY - 200, h.w / 2, 200);
      g.fillStyle = WHITE; g.fillRect(h.x - 2, GY - 200, 4, 200);
    };
    A.K = K; A.S = S; A.sprites = S_; A.theme = T;
    A.draw = (g, sid, pose, x, y, o = {}) => P.draw(g, P.image(`faille:${sid}:${pose}:${o.phase || 0}`, () => S_[sid](pose, o.phase || 0), o.flash), x, y, o.scale || S, o);
    return A;
  }
  LR.CorrompuArt = make('corrompu');
  LR.NeantArt = make('neant');
})(window.LR = window.LR || {});
