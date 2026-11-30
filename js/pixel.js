// Pixel art écrit dans le code : on dessine sur une grille de pixels, puis elle devient une image mise en cache.
// Aucun fichier ni licence extérieurs. La grille est pure (testable sans navigateur) ; seul toCanvas a besoin de la page.
(function (root) {
  'use strict';
  // ox, oy : marge ajoutée à toutes les coordonnées dessinées (bras ou racines qui dépassent du gabarit).
  function make(w, h, ox = 0, oy = 0) {
    const d = new Array(w * h).fill(null);
    const g = { w, h, d };
    g.get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? d[y * w + x] : null);
    g.set = (x, y, c) => { x = Math.round(x + ox); y = Math.round(y + oy); if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = c; return g; };
    g.rect = (x, y, rw, rh, c) => { for (let j = Math.round(y); j < Math.round(y + rh); j++) for (let i = Math.round(x); i < Math.round(x + rw); i++) g.set(i, j, c); return g; };
    g.ellipse = (cx, cy, rx, ry, c) => {
      for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
        if (((i - cx) / (rx + 0.35)) ** 2 + ((j - cy) / (ry + 0.35)) ** 2 <= 1) g.set(i, j, c);
      }
      return g;
    };
    // Trait épais, du premier point au second ; t2 : épaisseur à l'arrivée (membres et racines qui s'affinent).
    g.line = (x0, y0, x1, y1, c, t = 1, t2 = t) => {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
      for (let k = 0; k <= n; k++) {
        const u = k / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, r = (t + (t2 - t) * u) / 2;
        if (r <= 0.75) g.set(x, y, c); else g.ellipse(x, y, r - 0.5, r - 0.5, c);
      }
      return g;
    };
    g.poly = (pts, c) => {
      const ys = pts.map(p => p[1]);
      for (let j = Math.floor(Math.min(...ys)); j <= Math.ceil(Math.max(...ys)); j++) {
        const cut = [];
        for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
          const [ax, ay] = pts[a], [bx, by] = pts[b];
          if ((ay > j) !== (by > j)) cut.push(ax + ((j - ay) * (bx - ax)) / (by - ay));
        }
        cut.sort((p, q) => p - q);
        for (let k = 0; k + 1 < cut.length; k += 2) for (let i = Math.round(cut[k]); i <= Math.round(cut[k + 1]); i++) g.set(i, j, c);
      }
      return g;
    };
    // Remplace une couleur par une autre là où test(x, y) est vrai : ombres et reflets sans déborder de la forme.
    g.paint = (from, to, test) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[j * w + i] === from && test(i - ox, j - oy)) d[j * w + i] = to; return g; };
    g.outline = c => {
      const add = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!d[j * w + i] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = g.get(i + a, j + b); return n && n !== c; })) add.push(j * w + i);
      for (const k of add) d[k] = c;
      return g;
    };
    g.blit = (src, x, y, flip) => { for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) { const c = src.d[j * src.w + i]; if (c) g.set(x + (flip ? src.w - 1 - i : i), y + j, c); } return g; };
    g.count = () => d.reduce((n, c) => n + (c ? 1 : 0), 0);
    return g;
  }
  // Tirage reproductible : le même décor à chaque lancement.
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function toCanvas(g, flat) {
    const c = document.createElement('canvas'); c.width = g.w; c.height = g.h;
    const x = c.getContext('2d');
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w;) {
      const col = g.d[j * g.w + i]; let n = 1;
      while (i + n < g.w && g.d[j * g.w + i + n] === col) n++;
      if (col) { x.fillStyle = flat || col; x.fillRect(i, j, n, 1); }
      i += n;
    }
    return c;
  }
  // Image mise en cache par clé : chaque pose n'est dessinée qu'une fois. flat : silhouette unie (éclair de coup reçu).
  const cache = new Map();
  function image(key, build, flat) {
    const k = flat ? key + '|' + flat : key;
    let c = cache.get(k);
    if (!c) { c = toCanvas(build(), flat); cache.set(k, c); }
    return c;
  }
  // Pose les pieds en (x, y). scale : unités du monde par pixel d'art.
  function draw(g, img, x, y, scale, o = {}) {
    g.save();
    g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * scale * (o.sx || 1), scale * (o.sy || 1));
    g.imageSmoothingEnabled = false;
    g.drawImage(img, -img.width / 2, -(o.mid ? img.height / 2 : img.height));
    g.restore();
  }
  const api = { make, rng, toCanvas, image, draw };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Pixel = api;
})(typeof window !== 'undefined' ? window : globalThis);
