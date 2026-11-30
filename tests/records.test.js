// Records de l'appareil (4.0, phase 7) : historique, meilleur résultat par personnage, progression par monde.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');

t('chaque fin de partie : historique des 30 dernières, meilleur résultat par personnage et par mode', () => {
  const s = L.freshSave();
  L.noteGame(s, 'run', { score: 5000.7, dist: 300 }, 'luma', '2026-11-30');
  L.noteGame(s, 'battle', { score: 900, wave: 12 }, 'luma', '2026-11-30');
  L.noteGame(s, 'battle', { score: 100, wave: 4 }, 'luma', '2026-11-30');
  L.noteGame(s, 'hard', { score: 9000, dist: 500 }, 'kael', '2026-11-30');
  assert.deepEqual(s.charBest, { luma: { run: 5000, battle: 12 }, kael: { run: 0, battle: 0 } }, 'HARDCORE ne remplace pas le record RUN normal');
  for (let i = 0; i < 40; i++) L.noteGame(s, 'easy', { score: i, dist: 1 }, 'nova', 'x');
  assert.equal(s.history.length, 30); assert.equal(s.history[29].s, 39, 'les plus récentes sont gardées');
});

t('sauvegarde : historique et records bornés, valeurs abîmées corrigées, ancienne sauvegarde acceptée', () => {
  const s = L.freshSave();
  s.history = [{ m: 'run', s: 10, w: 0, d: 5, c: 'luma', t: '2026-11-30' }, { m: 'pirate', s: 1, c: 'x' }, null, { m: 'battle', s: -5, w: 'NaN', c: 'kael', t: 12345678901234 }];
  s.charBest = { luma: { run: 50, battle: 'trois' }, mauvais: 3 };
  const c = L.sanitize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(c.history, [{ m: 'run', s: 10, w: 0, d: 5, c: 'luma', t: '2026-11-30' }, { m: 'battle', s: 0, w: 0, d: 0, c: 'kael', t: '1234567890' }]);
  assert.deepEqual(c.charBest, { luma: { run: 50, battle: 0 } });
  const old = L.freshSave(); delete old.history; delete old.charBest;
  assert.deepEqual([L.sanitize(old).history, L.sanitize(old).charBest], [[], {}]);
});

t('mondes : vagues atteintes sur 10 et boss battu, d’après la meilleure vague et les victoires', () => {
  const s = L.freshSave(); s.bestWave = 23; s.bosses.racines = { kills: 1, seen: 1 }; s.bosses.colosse = { kills: 0, seen: 2 };
  const worlds = [{ id: 'foret', name: 'Forêt', from: 1, to: 10, boss: 'racines' }, { id: 'volcan', name: 'Caldeira', from: 11, to: 20, boss: 'colosse' }, { id: 'glace', name: 'Banquise', from: 21, to: 30, boss: 'titan' }, { id: 'manoir', name: 'Manoir', from: 31, to: 40, boss: 'roiombres' }];
  assert.deepEqual(L.worldRecords(s, worlds).map(w => [w.id, w.reached, w.boss]), [['foret', 10, true], ['volcan', 10, false], ['glace', 3, false], ['manoir', 0, false]]);
});
