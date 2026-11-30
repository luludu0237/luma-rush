// Effets subis par le joueur (BATTLE et AVENTURE). Module pur : règles d'équilibrage vérifiables sans navigateur.
// control : gêne le mouvement (un seul à la fois, suivi d'une immunité). dot : un dégât à la fin, jamais le dernier PV.
(function (root) {
  'use strict';
  const EFFECTS = {
    freeze: { name: 'GEL', col: '#9fe6ff', dur: 2, control: true, immune: 8, noWalk: true, noJump: true, noDash: true },
    root: { name: 'ENRACINÉ', col: '#8cd25a', dur: 1.2, control: true, immune: 4, noWalk: true, noDash: true },
    disturb: { name: 'PERTURBÉ', col: '#c79bff', dur: 3, control: true, immune: 4, grip: 0.2 }, // commandes lourdes, jamais inversées
    slow: { name: 'RALENTI', col: '#7fb4ff', dur: 2.5, control: true, immune: 1, speed: 0.65 },
    burn: { name: 'BRÛLURE', col: '#ff8a3e', dur: 2, dot: 1, dashClears: true },
    poison: { name: 'POISON', col: '#6dff8a', dur: 3, dot: 1, speed: 0.85, healClears: true },
    curse: { name: 'MALÉDICTION', col: '#ff5df0', dur: 5, dmg: 0.75, noHeal: true }, // levée en éliminant le lanceur
    dark: { name: 'OBSCURITÉ', col: '#b8b8d8', dur: 4, dark: true },
  };
  const create = () => ({ on: {}, immune: {} });
  const has = (s, id) => !!s.on[id];
  const list = s => Object.keys(s.on).map(id => ({ id, def: EFFECTS[id], left: s.on[id].left, part: s.on[id].left / EFFECTS[id].dur }));
  // Renvoie true si l'effet commence. Un effet déjà actif n'est pas prolongé : pas d'enchaînement sans fin.
  function apply(s, id, source) {
    const d = EFFECTS[id];
    if (!d || s.on[id] || s.immune[id] > 0) return false;
    if (d.control && Object.keys(s.on).some(k => EFFECTS[k].control)) return false;
    s.on[id] = { left: d.dur, source: source || null };
    return true;
  }
  function end(s, id) { if (!s.on[id]) return; delete s.on[id]; if (EFFECTS[id].immune) s.immune[id] = EFFECTS[id].immune; }
  // Avance le temps. Renvoie les dégâts à appliquer maintenant ; hp : points de vie actuels du joueur.
  function step(s, dt, hp) {
    let damage = 0;
    for (const id in s.immune) if ((s.immune[id] -= dt) <= 0) delete s.immune[id];
    for (const id in s.on) {
      if ((s.on[id].left -= dt) > 0) continue;
      const d = EFFECTS[id];
      if (d.dot && hp - damage > 1) damage += d.dot;
      end(s, id);
    }
    return damage;
  }
  const clearWhere = (s, test) => { for (const id in s.on) if (test(EFFECTS[id], s.on[id])) end(s, id); };
  const onDash = s => clearWhere(s, d => d.dashClears);
  const onHeal = s => clearWhere(s, d => d.healClears);
  const onSourceGone = (s, source) => clearWhere(s, (d, o) => d.noHeal && o.source === source);
  // Ce que les effets actifs changent pour le joueur.
  function mods(s) {
    const m = { speed: 1, grip: 1, dmg: 1, walk: true, jump: true, dash: true, heal: true, dark: false };
    for (const id in s.on) {
      const d = EFFECTS[id];
      m.speed *= d.speed || 1; m.grip *= d.grip || 1; m.dmg *= d.dmg || 1;
      if (d.noWalk) m.walk = false; if (d.noJump) m.jump = false; if (d.noDash) m.dash = false;
      if (d.noHeal) m.heal = false; if (d.dark) m.dark = true;
    }
    return m;
  }
  const api = { EFFECTS, create, apply, step, has, list, mods, onDash, onHeal, onSourceGone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.LR = root.LR || {}).Status = api;
})(typeof window !== 'undefined' ? window : globalThis);
