// Registre des mondes : chaque monde (un fichier dans js/worlds/) déclare sa carte, ses ennemis et son boss.
// Tant qu'aucun monde n'est enregistré, le BATTLE joue ses arènes d'origine.
(function (LR) {
  'use strict';
  const D = LR.D, W = (LR.Worlds = {}), list = [];
  // Ennemi d'un monde. def : mêmes champs que D.ENEMIES. ai(e, dt, api) et draw(g, e, clock) sont obligatoires.
  W.kinds = {};
  W.enemy = function (type, spec) {
    if (D.ENEMIES[type]) throw new Error('ennemi déjà défini : ' + type);
    if (!spec.def || typeof spec.ai !== 'function' || typeof spec.draw !== 'function') throw new Error('ennemi incomplet : ' + type);
    D.ENEMIES[type] = Object.assign({ cost: 1, from: 1 }, spec.def, { world: true }); // jamais tiré dans les vagues d'origine
    W.kinds[type] = spec;
  };
  // Boss d'un monde : jamais tiré au sort parmi les boss d'origine (poids nul).
  W.boss = function (def, spec) {
    if (D.byId(D.BOSSES, def.id)) throw new Error('boss déjà défini : ' + def.id);
    LR.B.register(def.id, spec);
    D.BOSSES.push(Object.assign({}, def, { weight: 0, world: true }));
  };
  // world : { id, name, from, to, level, bossLevel?, enemies: [types], boss: id }
  W.add = function (world) {
    if (!world.id || !(world.to >= world.from) || !world.level || !Array.isArray(world.enemies) || !world.enemies.length) throw new Error('monde incomplet : ' + world.id);
    if (list.some(o => o.id === world.id || (world.from <= o.to && world.to >= o.from))) throw new Error('vagues déjà prises : ' + world.id);
    // Les boss se combattent dans une arène d'un seul écran.
    if (world.level.width && !(world.bossLevel && !world.bossLevel.width)) throw new Error('arène de boss requise : ' + world.id);
    for (const t of world.enemies) if (!D.ENEMIES[t]) throw new Error('ennemi inconnu : ' + t);
    list.push(world);
  };
  W.forWave = wave => list.find(o => wave >= o.from && wave <= o.to) || null;
  W.list = () => list.slice();
})(window.LR = window.LR || {});
