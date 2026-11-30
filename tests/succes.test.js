// Succès : titres et indices complets.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');

t('chaque succès a un nom, une description et un titre unique ; chaque secret a un indice', () => {
  const titles = new Set();
  for (const a of L.ACHIEVEMENTS) {
    assert.ok(a.name && a.desc && L.TITLES[a.id], a.id); titles.add(L.TITLES[a.id]);
    if (a.secret) { assert.ok(L.HINTS[a.id] && L.HINTS[a.id].length > 20, a.id); assert.ok(!L.HINTS[a.id].includes(a.name)); }
  }
  assert.equal(titles.size, L.ACHIEVEMENTS.length);
  assert.deepEqual(Object.keys(L.TITLES).sort(), L.ACHIEVEMENTS.map(a => a.id).sort());
});
t('titre : seul un titre réellement débloqué s’affiche, et le choix est conservé', () => {
  const s = L.sanitize({ title: 'neant' });
  assert.equal(L.titleOf(s), ''); assert.deepEqual(L.unlockedTitles(s), []);
  s.ach.neant = 1; assert.equal(L.titleOf(s), 'Vainqueur du Néant');
  assert.equal(L.titleOf(L.sanitize(JSON.parse(JSON.stringify(s)))), 'Vainqueur du Néant');
  assert.equal(L.sanitize({ title: 42 }).title, '');
});
