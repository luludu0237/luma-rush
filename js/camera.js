// Caméra horizontale commune au BATTLE et à l'AVENTURE. Quand le niveau tient dans l'écran, elle reste à 0.
(function (root) {
  'use strict';
  const limit = (viewW, levelW) => Math.max(0, levelW - viewW);
  const clampX = (x, viewW, levelW) => Math.min(limit(viewW, levelW), Math.max(0, x));
  // bias (−1 à 1) : côté vers lequel regarder. Sur un écran étroit (téléphone en portrait), le décalage est plus marqué.
  const lead = viewW => (viewW < 640 ? 0.2 : 0.1);
  const aim = (target, viewW, bias) => target - viewW / 2 + (bias || 0) * viewW * lead(viewW);
  const create = () => ({ x: 0, bias: 0, move: 0 });
  // Où regarder ? D'abord du côté des ennemis proches, sinon du côté où l'on court. La valeur change en douceur :
  // se retourner pour tirer ne fait pas valser l'écran.
  function look(cam, dt, o) {
    if (Math.abs(o.vx) > 60) cam.move = Math.sign(o.vx);
    let side = 0, weight = 0;
    for (const x of o.threats) {
      const d = x - o.x, a = Math.abs(d);
      if (a > o.viewW * 1.3 || a < 8) continue;
      const w = 1 / (1 + a / 220);
      side += Math.sign(d) * w; weight += w;
    }
    const goal = weight ? Math.max(-1, Math.min(1, (side / weight) * 0.85 + cam.move * 0.15)) : cam.move * 0.8;
    cam.bias += (goal - cam.bias) * Math.min(1, dt * 2.2);
    return cam.bias;
  }
  function snap(cam, target, viewW, levelW) { cam.x = clampX(target - viewW / 2, viewW, levelW); return cam; }
  function follow(cam, target, viewW, levelW, dt, facing) {
    const goal = clampX(aim(target, viewW, facing), viewW, levelW);
    cam.x = clampX(cam.x + (goal - cam.x) * Math.min(1, dt * 5), viewW, levelW);
    // Même après une téléportation ou un dash, le joueur ne s'approche jamais à moins d'un cinquième du bord.
    cam.x = clampX(Math.min(target - viewW * 0.2, Math.max(target - viewW * 0.8, cam.x)), viewW, levelW);
    return cam;
  }
  const api = { create, snap, follow, look, limit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Camera = api;
})(typeof window !== 'undefined' ? window : globalThis);
