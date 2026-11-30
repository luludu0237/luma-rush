// Caméra horizontale commune au BATTLE et à l'AVENTURE. Quand le niveau tient dans l'écran, elle reste à 0.
(function (root) {
  'use strict';
  const limit = (viewW, levelW) => Math.max(0, levelW - viewW);
  const clampX = (x, viewW, levelW) => Math.min(limit(viewW, levelW), Math.max(0, x));
  // Le joueur est gardé un peu en retrait du centre, du côté opposé à son regard : on voit où l'on va.
  const aim = (target, viewW, facing) => target - viewW / 2 + (facing || 0) * viewW * 0.1;
  const create = () => ({ x: 0 });
  function snap(cam, target, viewW, levelW) { cam.x = clampX(target - viewW / 2, viewW, levelW); return cam; }
  function follow(cam, target, viewW, levelW, dt, facing) {
    const goal = clampX(aim(target, viewW, facing), viewW, levelW);
    cam.x = clampX(cam.x + (goal - cam.x) * Math.min(1, dt * 5), viewW, levelW);
    // Même après une téléportation ou un dash, le joueur ne s'approche jamais à moins d'un cinquième du bord.
    cam.x = clampX(Math.min(target - viewW * 0.2, Math.max(target - viewW * 0.8, cam.x)), viewW, levelW);
    return cam;
  }
  const api = { create, snap, follow, limit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Camera = api;
})(typeof window !== 'undefined' ? window : globalThis);
