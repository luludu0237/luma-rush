// 4.9 : skins visibles sur Luckenson (pixel art) en RUN, BATTLE, AVENTURE et COOP — seules les couleurs de la tenue changent.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read } = require('./helpers.js');
const H = require('../js/art/hero.js'), Co = require('../js/coop.js');

test('tenue : mêmes pixels (silhouette, proportions, aucun membre ajouté), seules les couleurs des vêtements changent', () => {
  const C = H.colors, clothes = ['coat', 'coatD', 'coatL', 'neck', 'zip', 'zipD', 'pant', 'pantD', 'pantL', 'shoe', 'shoeD'].map(k => C[k]);
  for (const skin of L.SKINS.filter(s => s.pal)) for (const pose of [...H.BODY, ...H.RIG_POSES]) {
    const a = H.body(pose), b = H.outfit(a, skin.pal);
    assert.equal(b.w, a.w); assert.equal(b.h, a.h);
    let changed = 0;
    for (let i = 0; i < a.d.length; i++) {
      assert.equal(!!b.d[i], !!a.d[i], `${skin.id} ${pose} : silhouette identique`);
      if (b.d[i] !== a.d[i]) { changed++; assert.ok(clothes.includes(a.d[i]), `${skin.id} ${pose} : seule la tenue change (${a.d[i]})`); }
    }
    assert.ok(changed > 40 || skin.pal.body2 === C.coat, `${skin.id} ${pose} : la tenue change vraiment (${changed})`);
  }
  const a = H.body('idle0');
  assert.strictEqual(H.outfit(a, null), a, 'sans skin : dessin d’origine'); assert.strictEqual(H.outfit(a, { body: 'rouge' }), a, 'couleur invalide : dessin d’origine');
});

test('jeu : le skin choisi habille Luckenson partout (personnage, Aventure, coop) ; tenues de Luckenson en boutique', () => {
  const engine = read('js/engine.js'), battle = read('js/battle.js');
  assert.match(engine, /pal\.skinId && LR\.Hero\.outfit/); assert.match(battle, /E\.palette\('luckenson', \(save\(\)\.skinByChar \|\| \{\}\)\.luckenson/);
  assert.match(battle, /E\.palette\(mods\.ch\.id, spec\.skin \|\| null, t\)/); assert.match(battle, /E\.palette\(p\.char, p\.skin \|\| null, t\)/);
  for (const id of ['immacule', 'streetrouge', 'camonuit', 'createur']) { const s = L.byId(L.SKINS, id); assert.ok(s && s.price > 0 && s.pal, id); }
  const save = L.freshSave(); save.chars.push('luckenson'); save.char = 'luckenson'; save.skins.push('immacule'); save.skinByChar.luckenson = 'immacule';
  const kept = L.sanitize(JSON.parse(JSON.stringify(save))); assert.equal(kept.skinByChar.luckenson, 'immacule', 'skin gardé dans la sauvegarde');
  assert.equal(Co.profile(save, L).skin, 'immacule', 'l’ami reçoit le skin');
  assert.equal(Co.cleanProfile({ skin: 'immacule<script>' }).skin, 'immaculescript', 'profil reçu filtré');
  assert.equal(Co.cleanProfile({ skin: 42 }).skin, null);
});
