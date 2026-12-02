// ROOKY, le chat du joueur : poses de l'aperçu, puis (4.6, demandé par le créateur) compagnon légendaire chargé par le jeu.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { read } = require('./helpers.js');
const R = require('../js/art/rooky.js');

test('aperçu de ROOKY : poses et expressions distinctes, rien de rogné', () => {
  const grids = [...R.POSES.map(p => R.body(p)), ...R.MOODS.map(m => R.portrait(m))];
  assert.equal(new Set(grids.map(g => g.d.join())).size, grids.length, 'toutes distinctes');
  // Corps entiers : rien ne touche le bord. Portraits : coupés en bas aux épaules, comme ceux du héros.
  const cut = (g, sides) => { let n = 0; for (let x = 0; x < g.w; x++) for (const y of sides.includes('bas') ? [0, g.h - 1] : [0]) { const c = g.get(x, y); if (c && c !== R.colors.ink) n++; }
    for (let y = 0; y < g.h - (sides.includes('bas') ? 0 : 1); y++) for (const x of [0, g.w - 1]) { const c = g.get(x, y); if (c && c !== R.colors.ink) n++; } return n; };
  R.POSES.forEach((p, i) => assert.equal(cut(grids[i], ['bas']), 0, 'pose ' + p));
  R.MOODS.forEach((m, i) => assert.equal(cut(grids[R.POSES.length + i], []), 0, 'portrait ' + m));
});

test('4.6 : ROOKY est chargé par le jeu (page et hors-ligne) comme compagnon', () => {
  for (const f of ['index.html', 'sw.js']) assert.ok(read(f).includes('art/rooky.js'), f);
});
