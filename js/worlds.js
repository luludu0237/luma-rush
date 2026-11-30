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
  // Boss d'un monde. Sa fiche doit idéalement figurer dans D.BOSSES (js/data.js) : la sauvegarde est contrôlée au démarrage,
  // avant le chargement des mondes. Un boss décrit ici seulement ne garderait pas ses victoires.
  const taken = new Set();
  W.boss = function (def, spec) {
    const id = typeof def === 'string' ? def : def.id, known = D.byId(D.BOSSES, id);
    if (taken.has(id) || (known && !known.world) || (!known && typeof def === 'string')) throw new Error('boss déjà défini ou inconnu : ' + id);
    LR.B.register(id, spec); taken.add(id);
    if (!known) D.BOSSES.push(Object.assign({}, def, { weight: 0, world: true }));
  };
  // world : { id, name, from, to, level, bossLevel?, enemies: [types], boss: id }
  W.add = function (world) {
    if (!world.id || !(world.to >= world.from) || !world.level || !Array.isArray(world.enemies) || !world.enemies.length) throw new Error('monde incomplet : ' + world.id);
    if (list.some(o => o.id === world.id || (world.from <= o.to && world.to >= o.from))) throw new Error('vagues déjà prises : ' + world.id);
    // Les boss se combattent dans une arène d'un seul écran.
    if (world.level.width && !(world.bossLevel && !world.bossLevel.width)) throw new Error('arène de boss requise : ' + world.id);
    for (const t of world.enemies) if (!D.ENEMIES[t]) throw new Error('ennemi inconnu : ' + t);
    if (world.music) for (const l of [world.level, world.bossLevel]) if (l) l.music = world.music;
    list.push(world);
  };
  // Après le dernier monde (si le jeu l'active avec W.loop) : les mondes reviennent dans l'ordre, en cycles renforcés.
  // Les ennemis et les boss deviennent naturellement plus résistants avec le numéro de vague.
  let looping = false;
  const derived = {};
  W.loop = () => { looping = true; };
  W.forWave = wave => {
    const hit = list.find(o => wave >= o.from && wave <= o.to);
    if (hit || !looping) return hit || null;
    const end = list.reduce((m, o) => Math.max(m, o.to), 0), w = ((wave - 1) % end) + 1, cycle = Math.floor((wave - 1) / end);
    const base = list.find(o => w >= o.from && w <= o.to);
    if (!base) return null;
    const key = base.id + ':' + cycle, shift = cycle * end;
    return derived[key] || (derived[key] = Object.assign({}, base, { from: base.from + shift, to: base.to + shift, cycle,
      minis: Object.fromEntries(Object.entries(base.minis || {}).map(([k, m]) => [+k + shift, m])) }));
  };
  W.list = () => list.slice();
})(window.LR = window.LR || {});
