// Repères de combat : flèches d'arrivée des ennemis hors champ et icônes des effets subis.
// Les calculs sont purs (testables sans navigateur) ; les tailles sont données en pixels d'écran,
// pour rester aussi lisibles sur un téléphone que sur un grand écran.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const P = node ? require('./pixel.js') : root.LR.Pixel;
  const RADIUS = 18; // rayon d'une pastille, en pixels d'écran
  const COLORS = { normal: '#ff2e4c', elite: '#ffd34d', boss: '#ff8a1e' };
  const RANK = { normal: 0, elite: 1, boss: 2 };

  // foes : [{ x, alt, h, fly, kind, age }] ; view : { cam, VW, VH, GY, S, W, H, safeL, safeR }.
  // Renvoie des flèches en unités du jeu, relatives à l'écran (sans la caméra) : { side, x, y, r, kind, count, fly, near, fresh }.
  function arrows(foes, v) {
    const r = RADIUS / v.S, found = [];
    // Sous l'interface du haut, au-dessus du sol (les boutons tactiles sont plus bas).
    const top = Math.min(v.GY - 3 * r, (v.W > v.H ? 142 : 188) / v.S), bottom = v.GY - r - 4;
    for (const f of foes) {
      const left = f.x < v.cam - 4, right = f.x > v.cam + v.VW + 4;
      if (!left && !right) continue;
      const off = left ? v.cam - f.x : f.x - v.cam - v.VW;
      const y = Math.max(top, Math.min(bottom, v.GY - f.alt - (f.fly ? 0 : f.h / 2)));
      found.push({ side: left ? 'left' : 'right', y, kind: f.kind || 'normal', count: 1, fly: !!f.fly, near: Math.max(0, 1 - off / v.VW), fresh: f.age != null && f.age < 1.2 });
    }
    // Regroupement : des ennemis à la même hauteur partagent une flèche avec leur nombre.
    const out = [];
    for (const side of ['left', 'right']) {
      const list = found.filter(a => a.side === side).sort((a, b) => a.y - b.y), merged = [];
      for (const a of list) {
        const m = merged[merged.length - 1];
        if (m && (a.y - m.y < r * 2.3 || merged.length >= 3)) {
          m.count++; m.near = Math.max(m.near, a.near); m.fresh = m.fresh || a.fresh; m.fly = m.fly && a.fly;
          if (RANK[a.kind] > RANK[m.kind]) m.kind = a.kind;
        } else merged.push(a);
      }
      for (const a of merged) out.push(Object.assign(a, { r, x: side === 'left' ? v.safeL + r * 2 + 4 : v.VW - v.safeR - r * 2 - 4 }));
    }
    return out;
  }
  function drawArrows(g, list, clock) {
    for (const a of list) {
      const s = a.side === 'left' ? -1 : 1, col = COLORS[a.kind], r = a.r;
      // Plus l'ennemi est proche, plus la flèche est grande et vive ; elle bat quand il vient d'apparaître ou arrive.
      const beat = a.fresh || a.near > 0.75 ? 1 + 0.12 * Math.abs(Math.sin(clock * 9)) : 1, k = (0.86 + 0.18 * a.near) * beat;
      const push = (a.fresh || a.near > 0.75 ? Math.abs(Math.sin(clock * 9)) * r * 0.2 : 0) * s;
      g.save(); g.translate(a.x + push, a.y); g.scale(k, k); g.globalAlpha = 0.78 + 0.22 * a.near;
      // Pointe vers le bord où se trouve l'ennemi.
      g.beginPath(); g.moveTo(s * r * 1.95, 0); g.lineTo(s * r * 0.7, -r * 0.95); g.lineTo(s * r * 0.7, r * 0.95); g.closePath();
      g.lineJoin = 'round'; g.lineWidth = r * 0.34; g.strokeStyle = '#0a0418'; g.stroke(); g.fillStyle = col; g.fill();
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = 'rgba(10,4,26,0.86)'; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = col; g.stroke();
      g.fillStyle = '#ffffff';
      if (a.count > 1) { g.font = `900 ${Math.round(r * 1.05)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×' + a.count, 0, 1); }
      else if (a.fly) { // insecte ailé : l'ennemi arrive par les airs (pas de forme en V, qui se lirait « vers le bas »)
        g.beginPath(); g.ellipse(0, r * 0.12, r * 0.16, r * 0.42, 0, 0, Math.PI * 2); g.fill();
        for (const w of [-1, 1]) { g.beginPath(); g.ellipse(w * r * 0.4, -r * 0.12, r * 0.4, r * 0.2, w * -0.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(w * r * 0.32, r * 0.28, r * 0.24, r * 0.13, w * 0.35, 0, Math.PI * 2); g.fill(); }
      } else { // double chevron dans le sens de la menace
        g.strokeStyle = '#ffffff'; g.lineWidth = r * 0.2; g.lineCap = 'round';
        for (const dx of [-0.28, 0.22]) { g.beginPath(); g.moveTo(r * (dx * s - 0.16 * s), -r * 0.38); g.lineTo(r * (dx * s + 0.2 * s), 0); g.lineTo(r * (dx * s - 0.16 * s), r * 0.38); g.stroke(); }
      }
      g.restore();
    }
  }

  // ───────────── Icônes des effets (16×16, pixel art) ─────────────
  const ICONS = {
    poison(g, c) { g.poly([[8, 1], [12, 8], [4, 8]], c).ellipse(8, 10, 4.5, 4, c); g.rect(5, 9, 2, 2, '#0a1a0c').rect(9, 9, 2, 2, '#0a1a0c').rect(7, 12, 2, 1, '#0a1a0c').set(6, 6, '#ffffff'); },
    slow(g, c) { for (const y of [3, 8]) g.line(3, y, 8, y + 4, c, 2.6).line(8, y + 4, 13, y, c, 2.6); },
    freeze(g, c) { for (const [dx, dy] of [[0, 1], [0.87, 0.5], [0.87, -0.5]]) { g.line(8 - dx * 6, 8 - dy * 6, 8 + dx * 6, 8 + dy * 6, c, 1.6); for (const s of [-1, 1]) g.set(8 + s * dx * 5 + dy * 1.6, 8 + s * dy * 5 - dx * 1.6, c).set(8 + s * dx * 5 - dy * 1.6, 8 + s * dy * 5 + dx * 1.6, c); } g.rect(7, 7, 2, 2, '#ffffff'); },
    burn(g, c) { g.poly([[8, 1], [11, 6], [13, 10], [11, 14], [5, 14], [3, 10], [5, 6], [6, 8]], c).ellipse(8, 11, 2.4, 3, '#ffd34d').ellipse(8, 12, 1, 1.5, '#ffffff'); },
    root(g, c) { g.rect(2, 13, 12, 2, '#7c5432'); g.line(8, 13, 8, 6, c, 2.4, 1.4).line(8, 10, 4, 7, c, 1.8, 1).line(4, 7, 4, 3, c, 1.2).line(8, 8, 12, 5, c, 1.8, 1).line(12, 5, 11, 2, c, 1.2).line(8, 6, 7, 2, c, 1.2).line(8, 13, 3, 12, c, 1.4).line(8, 13, 13, 12, c, 1.4); },
    curse(g, c) { g.ellipse(8, 7, 5.5, 5, c).rect(5, 11, 7, 3, c); g.rect(5, 6, 2, 3, '#1c0616').rect(10, 6, 2, 3, '#1c0616').set(8, 10, '#1c0616').rect(6, 12, 1, 2, '#1c0616').rect(9, 12, 1, 2, '#1c0616'); },
    dark(g, c) { g.ellipse(8, 8, 6, 6, c); g.ellipse(11, 6, 4.6, 4.6, '#12101f'); g.set(12, 12, '#ffffff').set(13, 3, '#ffffff'); },
    disturb(g, c) { let px = 8, py = 8; for (let i = 1; i < 40; i++) { const a = i * 0.42, d = i * 0.17, x = 8 + Math.cos(a) * d, y = 8 + Math.sin(a) * d; g.line(px, py, x, y, c, 1.5); px = x; py = y; } },
  };
  const icon = (id, color) => { const g = P.make(16, 16); (ICONS[id] || ICONS.disturb)(g, color); return g.outline('#0a0710'); };

  const api = { RADIUS, COLORS, arrows, drawArrows, icon, ICON_IDS: Object.keys(ICONS) };
  if (node) module.exports = api;
  else (root.LR = root.LR || {}).BattleHud = api;
})(typeof window !== 'undefined' ? window : globalThis);
