// 4.9 finition : 5 emplacements de reliques (niveau ou achat), 5e compétence, sauvegardes anciennes conservées.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');
const Bd = require('../js/build.js');
const xpFor = lvl => { let xp = 0; for (let l = 1; l < lvl; l++) xp += L.xpNeed(l); return xp; };
const at = lvl => L.sanitize(Object.assign(L.freshSave(), { xp: xpFor(lvl) }));

t('reliques : 1 emplacement, puis niveaux 12, 25, 35, 45 (5 au plus)', () => {
  assert.deepEqual([1, 11, 12, 24, 25, 35, 45, 50].map(l => L.relicSlots(at(l))), [1, 1, 2, 2, 3, 4, 5, 5]);
});

t('reliques : les emplacements s’achètent dans l’ordre, prix débité une fois, jamais au-delà de 5', () => {
  const s = at(1); s.coins = 100000;
  const prices = [];
  for (let k = 0; k < 4; k++) { const r = L.buy(s, 'relicslot'); assert.ok(r.ok, r.reason); prices.push(r.price); assert.equal(L.relicSlots(s), 2 + k); }
  assert.deepEqual(prices, [2000, 6000, 15000, 30000]); assert.equal(s.coins, 100000 - 53000);
  const no = L.buy(s, 'relicslot'); assert.equal(no.ok, false); assert.equal(s.coins, 47000, 'rien débité au-delà de 5');
  const poor = at(1); poor.coins = 1999; assert.equal(L.buy(poor, 'relicslot').ok, false); assert.equal(L.relicSlots(poor), 1);
  // Niveau 25 : 3 emplacements d'office, l'achat suivant est le 4e.
  const hi = at(25); hi.coins = 15000; assert.equal(L.priceOf(hi, 'relicslot'), 15000); assert.ok(L.buy(hi, 'relicslot').ok); assert.equal(L.relicSlots(hi), 4);
});

t('reliques : sauvegarde — achats bornés, 5 emplacements, reliques d’une ancienne sauvegarde gardées', () => {
  const items = L.ITEMS.slice(0, 6).map(i => i.id);
  const old = L.sanitize({ xp: xpFor(12), items, relics: [items[0], items[1]] }); // sauvegarde 4.8 : 2 emplacements
  assert.deepEqual(old.relics, [items[0], items[1], null, null, null]); assert.equal(old.relicBuy, 0);
  assert.equal(L.sanitize({ relicBuy: 99 }).relicBuy, 4); assert.equal(L.sanitize({ relicBuy: -3 }).relicBuy, 0); assert.equal(L.sanitize({ relicBuy: 'x' }).relicBuy, 0);
  const s = L.sanitize({ xp: xpFor(45), items, relics: items.slice(0, 5) });
  assert.deepEqual(s.relics, items.slice(0, 5)); assert.equal(L.relicSlots(s), 5);
  const best = Bd.best(s, {}).relics; assert.equal(best.length, 5); assert.equal(new Set(best.filter(Boolean)).size, best.filter(Boolean).length, 'pas de doublon');
  assert.ok(best.filter(Boolean).length >= 3, 'le conseil remplit les emplacements utiles');
});

t('compétences : 5e emplacement au niveau 30, gardé par la sauvegarde ; ancienne sauvegarde à 4 complétée', () => {
  assert.equal(L.skillSlots(at(29)), 4); assert.equal(L.skillSlots(at(30)), 5);
  const s = at(30); s.skills.push('magnet', 'drone', 'second', 'laser');
  s.loadout = ['shield', 'magnet', 'drone', 'second', 'laser'];
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).loadout, ['shield', 'magnet', 'drone', 'second', 'laser']);
  assert.deepEqual(L.sanitize({ skills: ['shield', 'magnet'], loadout: ['shield', 'magnet', null, null] }).loadout, ['shield', 'magnet', null, null, null]);
});
