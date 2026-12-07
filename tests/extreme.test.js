'use strict';
const test = require('node:test');
const assert = require('node:assert');
const X = require('../js/extreme-data.js');

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('25 boss distincts sur les vagues paires 102 à 150', () => {
  assert.strictEqual(X.BOSSES.length, 25);
  const waves = X.BOSSES.map(b => b.wave);
  for (let w = 102, i = 0; w <= 150; w += 2, i++) assert.strictEqual(waves[i], w);
  assert.strictEqual(new Set(X.BOSSES.map(b => b.id)).size, 25);
  assert.strictEqual(new Set(X.BOSSES.map(b => b.body)).size, 25, 'une silhouette propre à chaque boss');
  assert.strictEqual(new Set(X.BOSSES.map(b => b.sig)).size, 25, 'une mécanique propre à chaque boss');
  for (const b of X.BOSSES) assert.ok(b.mech.length > 10 && b.kit.length >= 2, b.id);
  assert.ok(X.isBossWave(102) && X.isBossWave(150) && !X.isBossWave(101) && !X.isBossWave(100) && !X.isBossWave(152));
  assert.ok(X.bossHp(150, 2) > X.bossHp(150, 1) && X.bossHp(150, 1) > X.bossHp(102, 1));
});

test('règles annoncées sur les vagues impaires seulement, doublées après 131', () => {
  for (let w = 101; w <= 149; w += 2) {
    const r = X.rulesFor(w);
    assert.ok(r.length >= 1 && r.every(id => X.RULES[id]), 'vague ' + w);
    if (w >= 131) assert.strictEqual(r.length, 2, 'vague ' + w);
  }
  assert.deepStrictEqual(X.rulesFor(100), []);
  assert.deepStrictEqual(X.rulesFor(102), []);
  assert.deepStrictEqual(X.rulesFor(99), []);
  assert.strictEqual(X.ruleMods(101).cd, 1.4);
});

test('atouts : niveaux, plafond, effets sur le bonus existant', () => {
  const b = { dmg: 1, crit: 0, speed: 1, cd: 1 };
  assert.ok(X.apply(b, 'force') && X.apply(b, 'force') && X.apply(b, 'force'));
  assert.strictEqual(X.apply(b, 'force'), false, 'niveau max 3');
  assert.strictEqual(b.dmg, 1.24);
  assert.strictEqual(X.apply(b, 'inconnu'), false);
  X.apply(b, 'void');
  assert.strictEqual(X.apply(b, 'void'), false, 'mythique : niveau unique');
  assert.strictEqual(b.dmg, 1.49);
  X.apply(b, 'cd'); assert.strictEqual(b.cd, 0.93);
  X.apply(b, 'fatal'); assert.strictEqual(X.k(b, 'critMul'), 2.5);
  assert.ok(X.isAtout('at:force') && !X.isAtout('power') && !X.isAtout('at:zzz'));
});

test('synergies et comparaison avant / après', () => {
  const b = {};
  X.apply(b, 'volt');
  assert.deepStrictEqual(X.describe(b, 'crit').completes, ['Éclairs critiques']);
  const v0 = X.k(b, 'volt');
  X.apply(b, 'crit');
  assert.ok(X.hasSyn(b, 'storm') && X.k(b, 'volt') > v0);
  const d = X.describe(b, 'volt');
  assert.strictEqual(d.level, 2); assert.ok(d.upgrade && d.before !== d.after);
  X.apply(b, 'regen'); const r0 = X.k(b, 'regen'); X.apply(b, 'armor');
  assert.ok(X.k(b, 'regen') < r0, 'Bastion accélère la régénération');
});

test('propositions : 3 choix différents, coop et mythiques filtrés', () => {
  for (let s = 1; s < 200; s++) {
    const o = X.offer({}, { wave: 101, coop: false }, rng(s));
    assert.strictEqual(o.length, 3);
    assert.strictEqual(new Set(o.map(a => a.id)).size, 3);
    assert.ok(o.every(a => !a.coop && !a.mythic));
  }
  const seen = new Set();
  for (let s = 1; s < 400; s++) X.offer({}, { wave: 140, coop: true }, rng(s)).forEach(a => seen.add(a.id));
  assert.ok(seen.has('medic') && seen.has('void'), 'atouts de duo et mythiques possibles en coop vers 140');
  // Tout au maximum : plus rien à proposer, sans boucle infinie.
  const full = {}; X.ATOUTS.forEach(a => { for (let i = 0; i < a.max; i++) X.apply(full, a.id); });
  assert.deepStrictEqual(X.offer(full, { wave: 150, coop: true }, rng(3)), []);
});

test('recommandation : défense si peu de PV, synergie en priorité', () => {
  const low = X.recommend({ hp: 2, maxHp: 10, boost: {}, coop: false }, ['force', 'armor', 'speed']);
  assert.strictEqual(low[0].id, 'armor'); assert.match(low[0].why, /PV/);
  const b = {}; X.apply(b, 'volt');
  const syn = X.recommend({ hp: 10, maxHp: 10, boost: b }, ['force', 'crit', 'speed']);
  assert.strictEqual(syn[0].id, 'crit'); assert.match(syn[0].why, /synergie/);
  const boss = X.recommend({ hp: 10, maxHp: 10, boost: {}, bossNext: true }, ['force', 'slayer', 'speed']);
  assert.strictEqual(boss[0].id, 'slayer');
  assert.strictEqual(X.stats({ dmg: 1.2, crit: 0.1, speed: 1, cd: 1 }, 5, 10).length, 7);
});

test('récompenses et succès des vagues 100 à 150', () => {
  assert.deepStrictEqual(Object.keys(X.MILESTONES).map(Number), [110, 120, 130, 140, 150]);
  const a = id => X.ACHIEVEMENTS.find(x => x.id === id);
  assert.ok(a('legende').test({ bosses: { roi: { kills: 1 } } }) && !a('legende').test({ bosses: {} }) && !a('legende').test({}));
  assert.ok(a('vague150').test({ bestWave: 150 }) && !a('vague150').test({ bestWave: 149 }));
  assert.ok(a('duo150').test({ flags: { duo150: true } }) && !a('duo150').test({}));
});

test('sauvegardes : atouts relus et bornés ; ancienne partie sans atouts compatible', () => {
  assert.deepStrictEqual(X.clean({ force: 9, zzz: 2, crit: '2', void: 1.7, armor: -1, dash: 'x' }), { force: 3, crit: 2, void: 1 });
  assert.deepStrictEqual(X.clean(null), {}); assert.deepStrictEqual(X.clean('texte'), {});
  const L = require('../js/data.js');
  assert.deepStrictEqual(L.newBoost().at, {});
  // Point de reprise BATTLE enregistré avant la 4.8 (aucun champ « at ») : toujours valide.
  const old = { boost: { dmg: 1.2, rate: 1, speed: 1, cd: 1, crit: 0, leech: 0, greed: false } };
  assert.strictEqual(X.level(old.boost, 'force'), 0); assert.strictEqual(X.k(old.boost, 'critMul'), 2); assert.strictEqual(X.k(old.boost, 'dash'), 1);
  assert.deepStrictEqual(X.synergies(old.boost), []);
  // Vagues 1 à 99 : bonus classiques inchangés ; à partir de 100, atouts.
  assert.strictEqual(X.FROM, 100); assert.ok(L.WAVE_BOOSTS.length >= 9);
  assert.strictEqual(L.waveList(100, Math.random).length, 0, 'vague 100 : boss'); assert.ok(L.waveList(105, Math.random).length > 0, 'vague 105 : vague normale avec règle');
  assert.strictEqual(L.WAVE_EVENTS[50].boss, 'neant', 'vague 50 inchangée'); assert.strictEqual(L.WAVE_EVENTS[100].boss, 'roi');
});
