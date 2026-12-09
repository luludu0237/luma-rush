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

test('coop de bout en bout : le skin de l’hôte et celui de l’ami traversent les vrais messages et habillent le partenaire', () => {
  const { battle } = require('./helpers.js');
  const host = battle(), guest = battle();
  for (const g of [host, guest]) g.LR.E.palette = (char, skin) => ({ char, skin: skin || null }); // palette observée (le vrai calcul est testé à part)
  host.LR.G.skin = 'chrome';
  host.W.phase = 'fight'; host.W.queue = []; host.W.enemies.length = 0;
  const ally = host.Bt.addAlly(Object.assign(Co.cleanProfile({ name: 'Bruno', char: 'luckenson', skin: 'immacule', weapon: 'smg' }), { mods: { hp: 6 } }));
  assert.equal(ally.skin, 'immacule'); assert.equal(ally.pal(0).skin, 'immacule', 'chez l’hôte : l’ami porte son skin');
  host.Bt.netHost(true); guest.Bt.start({ mirror: true });
  for (let i = 0; i < 30; i++) { host.Bt.update(1 / 60); if (i % 3 === 0) guest.Bt.applyNet(JSON.parse(host.Bt.netState()), 1); guest.Bt.update(1 / 60); }
  const seen = guest.Bt.players();
  assert.equal(seen.length, 2);
  const hostSeen = seen.find(p => p !== guest.Bt.player());
  assert.equal(hostSeen.skin, 'chrome', 'chez l’ami : le skin de l’hôte est reçu'); assert.equal(hostSeen.pal(0).skin, 'chrome', 'et dessiné');
  assert.equal(guest.Bt.player().skin, 'immacule', 'chez l’ami : son propre skin revient intact');
});

test('coop : la vie du partenaire s’affiche sous son pseudo, rouge et clignotante en danger (30 % ou moins), jamais pour soi-même', () => {
  const { battle } = require('./helpers.js');
  const host = battle(), calls = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])), set: (o, k, v) => { if (k === 'fillStyle') calls.push(['style', v]); o[k] = v; return true; } });
  host.W.phase = 'fight'; host.W.queue = []; host.W.enemies.length = 0;
  const ally = host.Bt.addAlly({ name: 'Bruno', char: 'nova', weapon: 'smg', mods: { hp: 10 } });
  const draw = () => { calls.length = 0; for (const p of host.Bt.players()) host.Bt.drawTagForTest(g, p); return calls; };
  ally.hp = ally.maxHp; let c = draw(); const full = c.filter(x => x[0] === 'fillRect' && x[4] === 4);
  assert.equal(full.length, 1, 'une barre, pour le partenaire seulement'); assert.equal(full[0][3], 44, 'pleine');
  ally.hp = Math.floor(ally.maxHp * 0.3); c = draw();
  assert.ok(c.some(x => x[0] === 'fillText' && x[1] === '!'), 'danger signalé'); assert.ok(c.some(x => x[0] === 'style' && ['#ff3e6c', '#ffb13e'].includes(x[1])), 'en rouge/orange');
});
