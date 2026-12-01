// Luma Rush — plans de décor supplémentaires des 4 mondes (4.3). Ils s'intercalent dans le décor existant grâce aux
// points d'accroche des fichiers js/worlds/*-art.js : sky (après le ciel), far (après le plan lointain), mid (après le
// plan moyen), ground (après le sol) et front (premier plan). Tout reste DERRIÈRE l'action sauf le premier plan, très léger.
// Rien ne touche au sol ni aux collisions. Les plans en pixels sont construits une fois puis mis en cache (LR.Pixel.image).
// En mode économie (view.low) ou effets « minimum », seuls les plans fixes restent : aucune particule, aucun rayon animé.
(function (LR) {
  'use strict';
  const P = LR.Pixel, TAU = Math.PI * 2;
  const quiet = view => view.low || (LR.E.opts && LR.E.opts.fx === 'min');
  const wrap = (v, m) => ((v % m) + m) % m;
  // Bande dégradée verticale (brume, chaleur, reflets) : couleur rgba avec alpha en haut et en bas.
  function band(g, x, y, w, h, c0, c1) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(x, y, w, h); }
  // Silhouette de crête (montagnes, collines) : profil bruité, une couleur, un liseré clair en haut.
  function ridge(w, h, seed, col, rim, amp, rough) {
    const g = P.make(w, h), r = P.rng(seed); let y = h * 0.45;
    for (let x = 0; x < w; x++) {
      y += (r() - 0.5) * rough; y += Math.sin(x / (w / 3)) * amp * 0.02; y = Math.max(h * 0.15, Math.min(h - 4, y));
      g.rect(x, Math.round(y), 1, h - Math.round(y), col); g.set(x, Math.round(y), rim);
    }
    return g;
  }

  // ═════════════ FORÊT DES MURMURES : collines bleutées, rayons de lune, champignons lumineux, brume au sol ═════════════
  const F = { hill: '#0c2230', hillRim: '#1c3e4a', cap: '#2a8a8a', capL: '#6fd6cc', capD: '#14484e', stem: '#7a9488', stemD: '#4a6058', fern: '#173f2e', fernL: '#2a6a44' }; // teintes sourdes : jamais confondus avec les champignons-rebonds
  function mushrooms(w) {
    const g = P.make(w, 40), r = P.rng(77);
    for (let x = 6; x < w - 12; x += 22 + Math.floor(r() * 30)) {
      const s = 0.45 + r() * 0.5, h = Math.round(14 * s), cw = Math.round(9 * s);
      g.rect(x - 1, 39 - h, 3, h, F.stem).rect(x + 1, 39 - h, 1, h, F.stemD);
      g.ellipse(x, 39 - h, cw, Math.max(3, Math.round(cw * 0.55)), F.cap).ellipse(x - 2, 38 - h, Math.round(cw * 0.6), 2, F.capL);
      for (let k = 0; k < 3; k++) g.set(x - cw + 2 + Math.floor(r() * cw * 2 - 2), 39 - h + 1, F.capD);
      for (let k = 0; k < 4; k++) { const fx = x + 6 + k * 3; g.line(fx, 39, fx + (k % 2 ? 2 : -2), 31 + (k % 3), F.fern); g.set(fx + (k % 2 ? 2 : -2), 31 + (k % 3), F.fernL); }
    }
    return g.outline('#06141a');
  }
  const foret = {
    sky(g, cam, clock, view, x) { x.place(x.layer('deco:collines', () => ridge(260, 60, 11, F.hill, F.hillRim, 30, 1.6)), 0.06); },
    far(g, cam, clock, view) { // rayons de lune obliques qui respirent
      if (quiet(view)) return;
      const { VW, GY } = view; g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x0 = wrap(i * 230 - cam * 0.2, VW + 300) - 150, a = 0.05 + 0.035 * Math.sin(clock * 0.6 + i * 1.7);
        const gr = g.createLinearGradient(x0, 0, x0 + 140, GY); gr.addColorStop(0, `rgba(190,255,220,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(190,255,220,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 46, 0); g.lineTo(x0 + 190, GY); g.lineTo(x0 + 110, GY); g.closePath(); g.fill();
      }
      g.restore();
    },
    mid(g, cam, clock, view, x) {
      const img = x.layer('deco:champignons', () => mushrooms(300));
      g.globalAlpha = 0.8; x.tile(g, img, cam * 0.5, view.GY - img.height * x.K - 6, view.VW); g.globalAlpha = 1;
      if (quiet(view)) return; // halos des chapeaux
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const px = wrap(i * 120 + 40 - cam * 0.5, view.VW + 120) - 60; LR.E.glowAt(g, '#4dd6c8', px, view.GY - 40, 22, 0.08 + 0.05 * Math.sin(clock * 2 + i)); }
      g.restore();
    },
    ground(g, cam, clock, view) { // brume qui glisse au ras du sol, derrière les personnages
      if (quiet(view)) return;
      const { VW, GY } = view; band(g, 0, GY - 46, VW, 46, 'rgba(160,220,200,0)', 'rgba(160,220,200,0.16)');
      g.fillStyle = 'rgba(200,240,225,0.07)';
      for (let i = 0; i < 7; i++) { const x0 = wrap(i * 150 - cam * 0.9 + clock * 12, VW + 200) - 100; g.beginPath(); g.ellipse(x0, GY - 10, 90, 12, 0, 0, TAU); g.fill(); }
    },
    front(g, cam, clock, view) { // quelques feuilles qui tombent en tournoyant
      if (quiet(view)) return;
      const { VW, GY } = view;
      for (let i = 0; i < 6; i++) {
        const y = wrap(clock * (18 + i * 3) + i * 70, GY + 40) - 20, x0 = wrap(i * 170 - cam * 1.1 + Math.sin(clock + i) * 30, VW + 40) - 20;
        g.save(); g.translate(x0, y); g.rotate(Math.sin(clock * 2 + i) * 1.2); g.fillStyle = i % 2 ? '#3e8a52' : '#8cc653'; g.globalAlpha = 0.55; g.fillRect(-3, -1.5, 6, 3); g.restore();
      }
    },
  };

  // ═════════════ CALDEIRA : volcan en éruption au loin, lac de lave, cristaux d'obsidienne, cendres ═════════════
  const V = { rock: '#2a1012', rockL: '#4a1c18', lava: '#ff6a1f', lavaL: '#ffd34d', obs: '#140a14', obsL: '#5a2a4a', glowC: '#ff3e8a' };
  function bigVolcano() {
    const g = P.make(200, 90);
    g.poly([[0, 90], [70, 22], [86, 16], [114, 16], [130, 22], [200, 90]], V.rock);
    g.poly([[78, 20], [86, 16], [114, 16], [122, 20], [108, 24], [92, 24]], V.lava).rect(90, 15, 20, 2, V.lavaL);
    for (const [x0, len, d] of [[94, 40, -1], [106, 52, 1], [100, 30, 0.4]]) for (let k = 0; k < len; k++) g.set(Math.round(x0 + d * k * 0.55 + Math.sin(k / 3)), 24 + k, k % 6 < 4 ? V.lava : V.lavaL);
    for (let x = 0; x < 200; x++) g.set(x, Math.round(90 - Math.abs(x - 100) * 0.0 - (x < 70 ? (x / 70) * 68 : x > 130 ? ((200 - x) / 70) * 68 : 74)), V.rockL);
    return g;
  }
  function crystals(w) {
    const g = P.make(w, 46), r = P.rng(31);
    for (let x = 10; x < w - 10; x += 30 + Math.floor(r() * 40)) {
      for (let k = 0; k < 3; k++) { const h = 14 + Math.floor(r() * 26), cx = x + k * 5 - 5, lean = (k - 1) * 3; g.poly([[cx - 3, 46], [cx + lean, 46 - h], [cx + 3, 46]], V.obs); g.line(cx + lean, 46 - h, cx + 1, 44, V.obsL); }
      g.set(x, 20, V.glowC);
    }
    return g.outline('#0a0406');
  }
  const volcan = {
    sky(g, cam, clock, view, x) {
      const img = x.layer('deco:grandvolcan', bigVolcano), K = x.K, VW = view.VW, w = img.width * K, h = img.height * K;
      const px = wrap(VW * 0.62 - cam * 0.04, VW + w) - w * 0.5, py = view.GY * 0.62 - h + 20;
      g.drawImage(img, px, py, w, h);
      if (quiet(view)) return;
      g.save(); g.globalCompositeOperation = 'lighter'; LR.E.glowAt(g, '#ff6a1f', px + w / 2, py + 16 * K, 80, 0.35 + 0.15 * Math.sin(clock * 1.5)); g.restore();
      for (let i = 0; i < 6; i++) { // panache de fumée
        const k = wrap(clock * 0.12 + i / 6, 1), cx = px + w / 2 + Math.sin(i * 2 + clock * 0.3) * 20 + k * 60, cy = py + 12 * K - k * 160;
        g.fillStyle = `rgba(40,20,24,${(0.5 * (1 - k)).toFixed(2)})`; g.beginPath(); g.arc(cx, cy, 18 + k * 50, 0, TAU); g.fill();
      }
    },
    far(g, cam, clock, view) { // lac de lave sur l'horizon, qui pulse
      const { VW, GY } = view; band(g, 0, GY - 70, VW, 70, 'rgba(255,90,30,0)', `rgba(255,90,30,${(0.16 + 0.06 * Math.sin(clock * 1.2)).toFixed(3)})`);
    },
    mid(g, cam, clock, view, x) {
      const img = x.layer('deco:cristaux', () => crystals(320)); g.globalAlpha = 0.75; x.tile(g, img, cam * 0.6, view.GY - img.height * x.K + x.K, view.VW); g.globalAlpha = 1;
      if (quiet(view)) return;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { const px = wrap(i * 150 + 30 - cam * 0.7, view.VW + 150) - 75; LR.E.glowAt(g, '#ff3e8a', px, view.GY - 80, 18, 0.18 + 0.1 * Math.sin(clock * 3 + i)); }
      g.restore();
    },
    ground(g, cam, clock, view) { // chaleur qui monte du sol
      if (quiet(view)) return;
      const { VW, GY } = view; band(g, 0, GY - 30, VW, 30, 'rgba(255,120,40,0)', `rgba(255,120,40,${(0.1 + 0.05 * Math.sin(clock * 3)).toFixed(3)})`);
    },
    front(g, cam, clock, view) { // cendres grises qui tombent lentement
      if (quiet(view)) return;
      const { VW, GY } = view; g.fillStyle = 'rgba(180,170,175,0.45)';
      for (let i = 0; i < 14; i++) { const y = wrap(clock * (10 + (i % 4) * 4) + i * 41, GY) , x0 = wrap(i * 97 - cam * 1.05 + Math.sin(clock * 0.8 + i) * 14, VW + 20) - 10; g.fillRect(x0, y, 2, 2); }
    },
  };

  // ═════════════ BANQUISE DU TITAN : aurore en rubans, citadelle gelée, sapins enneigés, reflets sur la glace ═════════════
  const G = { cit: '#14283e', citL: '#24476a', win: '#9ff0ff', pine: '#0f3036', pineL: '#1a4a4a', snow: '#cfe8f4' };
  function citadel() {
    const g = P.make(160, 80);
    g.rect(20, 40, 120, 40, G.cit).rect(60, 18, 40, 62, G.cit);
    for (const [x, h] of [[14, 30], [44, 24], [104, 24], [134, 30], [74, 8]]) { g.rect(x, h, 12, 80 - h, G.cit).poly([[x - 2, h], [x + 6, h - 12], [x + 14, h]], G.citL); }
    for (const [x, y] of [[66, 30], [86, 30], [76, 50], [30, 52], [120, 52]]) g.rect(x, y, 3, 5, G.win);
    for (let x = 20; x < 140; x++) g.set(x, 40, G.citL);
    return g;
  }
  function pines(w) {
    const g = P.make(w, 50), r = P.rng(52);
    for (let x = 8; x < w - 8; x += 18 + Math.floor(r() * 26)) {
      const h = 26 + Math.floor(r() * 20); g.rect(x, 50 - 6, 2, 6, '#2a1a12');
      for (let k = 0; k < 4; k++) { const y = 50 - 6 - k * (h / 4), wd = 10 - k * 2; g.poly([[x - wd, y], [x + 1, y - h / 3], [x + 2 + wd, y]], G.pine); g.rect(x - wd + 1, Math.round(y) - 1, wd * 2, 1, G.pineL); g.rect(x - 1, Math.round(y - h / 3) + 1, 3, 2, G.snow); }
    }
    return g.outline('#081426');
  }
  const glace = {
    sky(g, cam, clock, view) { // aurore boréale en rubans qui ondulent (figée en mode économie)
      if (quiet(view)) clock = 0;
      const { VW, GY } = view; g.save(); g.globalCompositeOperation = 'lighter';
      const cols = [[77, 255, 184], [62, 242, 255], [180, 120, 255]];
      cols.forEach(([r, gg, b], k) => {
        const base = GY * (0.16 + k * 0.07);
        for (let y = 0; y < 3; y++) {
          g.beginPath();
          for (let x = -20; x <= VW + 20; x += 20) { const yy = base + y * 6 + Math.sin(x / 120 + clock * (0.4 + k * 0.1) + k) * 18 + Math.sin(x / 47 + clock) * 4; x === -20 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
          g.strokeStyle = `rgba(${r},${gg},${b},${(0.16 - y * 0.04).toFixed(3)})`; g.lineWidth = 16 - y * 4; g.stroke();
        }
      });
      g.restore();
    },
    far(g, cam, clock, view, x) {
      const img = x.layer('deco:citadelle', citadel), K = x.K, w = img.width * K, h = img.height * K, VW = view.VW;
      const px = wrap(VW * 0.3 - cam * 0.08, VW + w * 1.5) - w * 0.5; g.drawImage(img, px, view.GY - h + 6, w, h);
      if (!quiet(view)) { g.save(); g.globalCompositeOperation = 'lighter'; LR.E.glowAt(g, '#9ff0ff', px + 80 * K, view.GY - h + 6 + 34 * K, 40, 0.15 + 0.08 * Math.sin(clock * 2)); g.restore(); }
    },
    mid(g, cam, clock, view, x) { const img = x.layer('deco:sapins', () => pines(300)); g.globalAlpha = 0.9; x.tile(g, img, cam * 0.6, view.GY - img.height * x.K + x.K, view.VW); g.globalAlpha = 1; },
    ground(g, cam, clock, view) { // reflets qui balaient la glace
      if (quiet(view)) return;
      const { VW, GY } = view; g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const x0 = wrap(i * 260 + clock * 40 - cam, VW + 260) - 130; const gr = g.createLinearGradient(x0 - 40, 0, x0 + 40, 0); gr.addColorStop(0, 'rgba(230,250,255,0)'); gr.addColorStop(0.5, 'rgba(230,250,255,0.22)'); gr.addColorStop(1, 'rgba(230,250,255,0)'); g.fillStyle = gr; g.fillRect(x0 - 40, GY, 80, 6); }
      g.restore();
    },
    front(g, cam, clock, view) { // rafale de vent : traits fins, rares
      if (quiet(view)) return;
      const { VW, GY } = view, k = wrap(clock * 0.25, 1); if (k > 0.35) return;
      g.strokeStyle = `rgba(230,246,255,${(0.35 * (1 - k / 0.35)).toFixed(2)})`; g.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { const y = GY * 0.3 + i * 37, x0 = wrap(k * VW * 3 - i * 90, VW + 200) - 100; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 60, y - 4); g.stroke(); }
    },
  };

  // ═════════════ MANOIR DES OMBRES : pleine lune et nuages, galerie de portraits, tapis, poussière, toiles ═════════════
  const M = { wall: '#1e1028', frame: '#b8863a', frameD: '#6a4a1a', paint: '#2a1438', eye: '#ff5df0', candle: '#fff1c2', flame: '#ffb13e', carpet: '#5a0f2a', carpetL: '#8a1a40' };
  function gallery(w) {
    const g = P.make(w, 70), r = P.rng(9);
    for (let x = 12; x < w - 30; x += 70 + Math.floor(r() * 30)) {
      g.rect(x, 8, 24, 30, M.frame).rect(x + 2, 10, 20, 26, M.paint).rect(x + 2, 10, 20, 1, M.frameD);
      g.ellipse(x + 12, 22, 6, 7, '#3a2050').rect(x + 8, 20, 2, 1, M.eye).rect(x + 14, 20, 2, 1, M.eye); // portrait aux yeux luisants
      g.rect(x + 34, 40, 2, 14, M.frameD).rect(x + 30, 54, 10, 2, M.frameD); for (const cx of [x + 30, x + 35, x + 40]) g.rect(cx - 1, 34, 2, 6, M.candle).set(cx, 33, M.flame);
    }
    return g.outline('#0c0612');
  }
  const manoir = {
    sky(g, cam, clock, view) { // pleine lune qui perce des nuages lents
      const { VW, GY } = view, mx = VW * 0.72 - cam * 0.02 % VW, my = GY * 0.22;
      g.save(); g.globalCompositeOperation = 'lighter'; LR.E.glowAt(g, '#e8d8ff', mx, my, 70, 0.35); g.restore();
      g.fillStyle = '#efe6ff'; g.beginPath(); g.arc(mx, my, 26, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,140,200,0.35)'; for (const [dx, dy, r] of [[-8, -6, 5], [6, 4, 7], [-3, 10, 3]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, TAU); g.fill(); }
      if (quiet(view)) return;
      g.fillStyle = 'rgba(30,16,44,0.85)';
      for (let i = 0; i < 4; i++) { const cx = wrap(i * 260 + clock * 8 - cam * 0.05, VW + 300) - 150, cy = GY * (0.16 + (i % 2) * 0.1); for (const [dx, r] of [[0, 22], [24, 16], [-22, 14], [40, 10]]) { g.beginPath(); g.arc(cx + dx, cy, r, 0, TAU); g.fill(); } }
    },
    far(g, cam, clock, view, x) {
      const img = x.layer('deco:galerie', () => gallery(320)); x.tile(g, img, cam * 0.3, view.GY - img.height * x.K - 20, view.VW);
      if (quiet(view)) return;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) { const px = wrap(i * 115 * x.K / 3 + 35 * x.K - cam * 0.3, view.VW + 120) - 60; LR.E.glowAt(g, '#ffb13e', px, view.GY - 20 - 36 * x.K, 22, 0.25 + 0.12 * Math.sin(clock * 9 + i * 3)); }
      g.restore();
    },
    ground(g, cam, clock, view) { // chemin de tapis rouge (purement décoratif, au ras du plancher)
      const { VW, GY } = view; g.fillStyle = 'rgba(90,15,42,0.75)'; g.fillRect(0, GY + 2, VW, 5); g.fillStyle = 'rgba(184,134,58,0.6)'; g.fillRect(0, GY + 2, VW, 1); g.fillRect(0, GY + 6, VW, 1);
    },
    front(g, cam, clock, view) { // toiles d'araignée dans les coins hauts, poussière qui flotte
      const { VW, GY } = view; g.strokeStyle = 'rgba(200,190,220,0.25)'; g.lineWidth = 1;
      for (const [cx, s] of [[0, 1], [VW, -1]]) { for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(cx, 0, k * 14, s > 0 ? 0 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI); g.stroke(); } for (let a = 0; a <= 3; a++) { const an = (a / 3) * (Math.PI / 2) + (s > 0 ? 0 : Math.PI / 2); g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx + Math.cos(an) * 44, Math.sin(an) * 44); g.stroke(); } }
      if (quiet(view)) return;
      g.fillStyle = 'rgba(240,220,255,0.35)';
      for (let i = 0; i < 12; i++) { const x0 = wrap(i * 83 + Math.sin(clock * 0.5 + i) * 20 - cam * 0.6, VW), y0 = GY * 0.2 + ((i * 47) % (GY * 0.7)) + Math.sin(clock * 0.7 + i * 2) * 10; g.fillRect(x0, y0, 1.5, 1.5); }
    },
  };

  LR.Decor = { foret, volcan, glace, manoir };
})(window.LR = window.LR || {});
