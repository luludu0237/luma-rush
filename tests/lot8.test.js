// Lot 8 — Stickman, musique, signature, nouveautés par version.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, engineWith } = require('./helpers.js');

t('Stickman : achetable avec des éclats, et seulement un skin', () => {
  const sk = L.byId(L.SKINS, 'stickman'); assert.ok(sk && sk.price > 0 && !sk.boss);
  const s = L.sanitize({ coins: 1000 }); assert.ok(L.buy(s, 'skin', 'stickman').ok); assert.equal(s.coins, 1000 - sk.price);
});
t('Stickman : remplace le dessin de tout personnage, y compris les sprites ; accroupi, il tient dans sa zone de collision', () => {
  const { E } = engineWith(); for (const k of ['s_idle', 's_run', 's_dash']) E.IMG[k] = { width: 1152, height: 96 };
  const draw = (char, skin, st) => {
    const ys = [], out = { images: 0 };
    const g = absorb({ globalAlpha: 1, drawImage: (...a) => { if (a.length === 9) out.images++; }, moveTo: (x, y) => ys.push(y), lineTo: (x, y) => ys.push(y), arc: (x, y, r) => ys.push(y - r) });
    E.drawChar(g, char, 0, 0, { st, t: 1, runT: 1, facing: 1 }, E.palette(char, skin, 0));
    return Object.assign(out, { top: Math.min(...ys, 0) });
  };
  assert.equal(draw('striker', 'default', 'run').images, 1);
  assert.equal(draw('striker', 'stickman', 'run').images, 0);
  assert.ok(-draw('striker', 'stickman', 'slide').top <= L.PBOX.slide[1] + L.PBOX.slide[3] + 1);
  assert.ok(-draw('luma', 'stickman', 'run').top > 40);
});
t('musique du menu : composition de 4 mesures, notes audibles, utilisée seulement hors combat', () => {
  const { E } = engineWith(), song = E.MENU_SONG;
  assert.equal(song.tune.length, 64); assert.ok(song.tune.every(n => n === 0 || (n >= 60 && n <= 96)));
  assert.equal(song.bass.length, 4); assert.equal(song.ch.length, 4);
  assert.ok(/const song = !E\.music\.hot && !E\.music\.boss \? MENU_SONG : E\.music\.world \|\| SONGS\[E\.music\.theme\]/.test(read('js/engine.js')));
  // La musique de la Forêt respecte le même format (4 mesures, 64 pas).
  const forest = read('js/worlds/foret.js'), tune = forest.slice(forest.indexOf('tune: [') + 7, forest.indexOf(']', forest.indexOf('tune: ['))).split(',').map(Number);
  assert.equal(tune.length, 64); assert.ok(tune.every(n => n === 0 || (n >= 60 && n <= 96)));
});
t('nouveautés : une seule fois par mise à jour importante, jamais d’office à un nouveau joueur', () => {
  const old = L.sanitize({ stats: { games: 12 } });
  assert.equal(L.takeNews(old), true); assert.equal(L.takeNews(old), false);
  assert.equal(L.takeNews(L.sanitize(JSON.parse(JSON.stringify(old)))), false, 'conservé après rechargement');
  old.seenVersion = '3.3.0'; assert.equal(L.takeNews(old), false, 'un simple changement de version ne la réaffiche pas');
  old.seenNews = '3.5'; assert.equal(L.takeNews(old), true, 'une nouvelle mise à jour importante, si');
  const fresh = L.freshSave(); assert.equal(L.takeNews(fresh), false); assert.equal(fresh.seenNews, L.NEWS_ID);
  assert.ok(L.NEWS.length >= 3);
});
t('signature discrète présente sur l’accueil uniquement', () => {
  const html = read('index.html'), hub = html.slice(html.indexOf('<section id="hub"'), html.indexOf('</section>', html.indexOf('<section id="hub"')));
  assert.ok(hub.includes('@lulu__ptl')); assert.equal(html.split('>@lulu__ptl<').length, 2);
  assert.ok(/<a href="https:\/\/www\.instagram\.com\/lulu__ptl\/" target="_blank" rel="noopener noreferrer"/.test(hub), 'lien Instagram cliquable, nouvel onglet');
});
