// Fluidité : mesure des images, redessin évité quand rien ne change, pas de flou par-dessus le jeu.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, engineWith } = require('./helpers.js');

t('mesure : images par seconde, 95e centile et part d’images lentes', () => {
  assert.deepEqual(L.frameStats(Array(60).fill(1000 / 60)), { fps: 60, p95: 17, slow: 0 });
  const jank = L.frameStats([...Array(90).fill(16), ...Array(10).fill(60)]);
  assert.equal(jank.p95, 60); assert.equal(jank.slow, 10); assert.ok(jank.fps < 60);
  assert.deepEqual(L.frameStats([]), { fps: 0, p95: 0, slow: 0 });
});
const o = x => Object.assign({ state: 'play', screen: 'hub', key: 'a', lastKey: 'a', flash: 0, shake: 0, frame: 1 }, x);
t('en pause ou devant un choix : on ne redessine que si l’image change', () => {
  for (const state of ['pause', 'modal']) {
    assert.equal(L.shouldDraw(o({ state })), false);
    assert.equal(L.shouldDraw(o({ state, key: 'rotation' })), true);
    assert.equal(L.shouldDraw(o({ state, flash: 0.2 })), true);
  }
});
t('en partie, au décompte et à la mort : toutes les images ; menus secondaires : une sur deux', () => {
  for (const state of ['play', 'dying', 'resume', 'over', 'preview']) for (const frame of [1, 2]) assert.equal(L.shouldDraw(o({ state, frame, screen: 'settings' })), true, state);
  assert.equal(L.shouldDraw(o({ state: 'menu', screen: 'hub', frame: 1 })), true);
  assert.deepEqual([1, 2, 3, 4].map(frame => L.shouldDraw(o({ state: 'menu', screen: 'shop', frame }))), [false, true, false, true]);
});
t('aucun flou d’arrière-plan sur ce qui recouvre le jeu ; compteur désactivé par défaut', () => {
  assert.ok(read('css/style.css').includes('#hud *, #skillBar *, #touchBattle *, #bossBar *, .toast, .tuto, .screen, .panel { backdrop-filter: none !important;'));
  assert.equal(L.freshSave().opts.perf, false); assert.equal(L.sanitize({ opts: { perf: true } }).opts.perf, true);
});

t('écran bridé à 30 i/s : la qualité n’est pas abaissée ; appareil qui ralentit vraiment : elle l’est', () => {
  const capped = engineWith().E;
  for (let i = 0; i < 600; i++) { capped.noteFrame(1 / 30); assert.equal(capped.watchFrame(1 / 30), false); }
  assert.equal(capped.low(), false);
  const slow = engineWith().E; slow.resize = () => {};
  for (let i = 0; i < 120; i++) slow.noteFrame(1 / 60);
  let lowered = false;
  for (let i = 0; i < 300 && !lowered; i++) lowered = slow.watchFrame(1 / 25);
  assert.ok(lowered && slow.low());
});
