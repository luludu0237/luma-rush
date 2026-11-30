// Monde fictif réservé aux tests : il n'est jamais chargé par le jeu. Il vérifie qu'un monde s'ajoute sans toucher au moteur.
'use strict';
module.exports = function (LR) {
  const level = {
    name: 'MONDE D’ESSAI', width: 2400, start: 0.05, sky: null,
    plats: [[0.12, 150, 'lo'], [0.3, 130, 'hi'], [0.5, 150, 'lo'], [0.7, 130, 'hi'], [0.88, 150, 'lo']],
    blocks: [[0.4, 46, 60], [0.8, 60, 72]], hazards: [['lava', 0.62, 90, 0, 'burn']],
    slick: [[0.2, 220]], triggers: [['milieu', 0.5, 60], ['sortie', 0.97, 60]], portals: [0.25, 0.75], turrets: [0.18, 0.66],
  };
  LR.Worlds.enemy('essai', {
    def: { name: 'Ennemi d’essai', hp: 40, speed: 150, dmg: 1, cost: 2, w: 30, h: 36, coins: 2, score: 100, touchFx: 'poison' },
    ai(e, dt, api) {
      api.physics(e, dt);
      if (e.leap || api.perch(e, dt)) return;
      api.dropDown(e); api.walk(e, dt, 8);
    },
    draw(g, e) { g.fillStyle = '#8cff6d'; g.fillRect(e.x - 15, LR.E.GY - e.alt - 36, 30, 36); },
  });
  LR.Worlds.boss({ id: 'essaiboss', name: 'BOSS D’ESSAI', title: 'Test', hp: 300, runHp: 6, col: '#8cff6d', col2: '#ffffff', coins: 100, lore: '' },
    { size: [90, 100], attacks: [(b, c) => LR.B.orb(b.x, 40, c.px < b.x ? -250 : 250, 0, { fx: 'root' })], draw(g, b) { g.fillRect(b.x - 45, LR.E.GY - 100, 90, 100); } });
  LR.Worlds.add({ id: 'essai', name: 'Essai', from: 1, to: 10, level, bossLevel: Object.assign({}, level, { width: 0, plats: [[0.2, 140, 'lo'], [0.8, 140, 'lo']], blocks: [], hazards: [], slick: [], triggers: [], portals: [], turrets: [] }), enemies: ['essai'], boss: 'essaiboss' });
  return level;
};
