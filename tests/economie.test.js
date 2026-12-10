// 4.9 : économie BATTLE — pièces au sol (montant exact, jamais perdues), récompenses de boss plafonnées, primes des vagues 110 à 150 ; le RUN ne change pas.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, battle } = require('./helpers.js');

test('BATTLE : un ennemi tué lâche des pièces au sol (montant exact), créditées une seule fois au ramassage', () => {
  const g = battle();
  const e = g.Bt.spawnForTest('golem', 300);
  const before = g.W.coins, want = L.ENEMIES.golem.coins * (e.elite ? 4 : 1);
  g.Bt.hurtForTest(e, 9999);
  assert.ok(e.dead, 'ennemi tué');
  const ground = g.W.drops.filter(d => d.k === 'coin');
  assert.ok(ground.length >= 1 && ground.length <= 8, 'pièces au sol');
  assert.equal(ground.reduce((a, d) => a + d.v, 0), want, 'somme des pièces = montant habituel (tirage au milieu)');
  assert.equal(g.W.coins, before, 'rien n’est crédité avant le ramassage');
  g.Bt.sweepCoins(); g.Bt.sweepCoins();
  assert.equal(g.W.coins - before, want, 'crédité une fois'); assert.equal(g.W.drops.filter(d => d.k === 'coin').length, 0);
});

test('BATTLE : 200 éliminations donnent exactement la somme attendue (pas de double gain, pas d’arrondi gonflé)', () => {
  const g = battle(); // rand = milieu : montant exact = coins de l'ennemi
  let expected = 0;
  for (let i = 0; i < 200; i++) {
    const type = ['scarab', 'skel', 'golem', 'drone'][i % 4], e = g.Bt.spawnForTest(type, 200 + (i % 5) * 40);
    expected += L.ENEMIES[type].coins * (e.elite ? 4 : 1);
    g.Bt.hurtForTest(e, 9999); g.Bt.hurtForTest(e, 9999); // second coup sur un mort : rien de plus
  }
  assert.equal(g.W.drops.filter(d => d.k === 'coin').reduce((a, d) => a + d.v, 0), expected, 'pièces au sol : somme exacte');
  g.Bt.sweepCoins(); // fin de vague (ou de partie) : tout ce qui reste au sol est crédité
  assert.equal(g.W.coins, expected);
  assert.equal(g.W.drops.filter(d => d.k === 'coin').length, 0);
});

test('récompense de boss : plafond x4 en BATTLE, primes 110-150, RUN inchangé', () => {
  const s = L.freshSave(), x150 = L.BOSSES.find(b => b.wave === 150), x112 = L.BOSSES.find(b => b.wave === 112), roi = L.byId(L.BOSSES, 'roi');
  s.bosses[x150.id] = { kills: 1, seen: 1 }; s.bosses[x112.id] = { kills: 1, seen: 1 }; s.bosses.roi = { kills: 1, seen: 1 };
  assert.equal(L.bossReward(x150, s, 45, 150).coins, Math.round(x150.coins * 4) + 15000, 'vague 150 : plafond + prime finale');
  assert.equal(L.bossReward(x112, s, 25, 112).coins, Math.round(x112.coins * 4), 'vague 112 : plafond, pas de prime');
  for (const [w, p] of [[110, 2000], [120, 3000], [130, 4000], [140, 5000]]) {
    const b = L.BOSSES.find(o => o.wave === w); assert.equal(L.bossReward(b, s, 10, w).coins, Math.round(b.coins * 2.5) + p, 'prime ' + w);
  }
  assert.equal(L.bossReward(roi, s, 19, 100).coins, Math.round(roi.coins * (1 + 0.15 * 19)), 'Roi du Néant : inchangé sous le plafond');
  assert.ok(L.bossReward(roi, s, 19, 100).coins > L.bossReward(x112, s, 19, 112).coins, 'le Roi reste la plus grosse récompense hors vague 150');
  const omega = L.byId(L.BOSSES, 'omega');
  assert.equal(L.bossReward(omega, s, 30).coins, Math.round(omega.coins * (1 + 0.15 * 30)), 'RUN (sans vague) : aucun plafond, comme avant');
  // progression : la récompense moyenne des boss de 102 à 150 augmente
  const r = L.BOSSES.filter(b => b.wave > 100).map(b => L.bossReward(b, s, 20, b.wave).coins - (L.BOSS_TROPHY[b.wave] || 0));
  for (let i = 1; i < r.length; i++) assert.ok(r[i] > r[i - 1]);
});
