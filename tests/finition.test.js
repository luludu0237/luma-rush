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

t('boss monde 5+ : la vague atteinte compte (accélération comprise), plafond qui monte doucement après la vague 50', () => {
  assert.equal(L.bossEncounters(70, 0), 13, 'vague 70 atteinte en accélérant = 13 boss attendus');
  assert.equal(L.bossEncounters(12, 5), 5, 'les boss réellement battus comptent s’ils sont plus nombreux');
  const skip = L.battleBossScale(L.bossEncounters(70, 0), 30, 70), normal = L.battleBossScale(13, 30, 70);
  assert.equal(skip, normal, 'même résistance en accélérant qu’en jouant toutes les vagues');
  assert.ok(skip >= 3.5 * L.battleBossScale(0, 30), 'avant : ×1,4 après une accélération');
  assert.deepEqual([50, 70, 100, 150].map(w => L.battleBossScale(99, 50, w)), [5, 5.5, 6.25, 7.5]);
  for (const w of [10, 20, 30, 40]) assert.equal(L.battleBossScale(L.bossEncounters(w, 0), 10, w), L.battleBossScale(L.bossEncounters(w, 0), 10), 'mondes 1 à 4 : plafond inchangé');
});

t('boss : un seul coup ne saute pas de phase et ne tue pas avant la rage finale', () => {
  global.LR = global.LR || {}; LR.D = L; LR.E = { sfx() {}, shake() {} }; LR.UI = { banner() {} };
  const B = { clear() {} };
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/bosses.js'), 'utf8');
  const m = src.match(/B\.damage = function \(b, n\) \{[\s\S]*?\n  \};/); assert.ok(m, 'B.damage trouvé');
  new Function('B', 'LR', m[0])(B, LR);
  const b = { state: 'fight', hp: 10000, maxHp: 10000, phase: 0, dmgTaken: 0, queue: [], def: { name: 'X' }, id: 'x' };
  B.damage(b, 1e9); assert.equal(b.phase, 1); assert.ok(b.hp > 3000 && b.state === 'fight', 'phase 1, pas plus loin');
  B.damage(b, 1e9); assert.equal(b.phase, 2); assert.equal(b.hp, 1); assert.equal(b.state, 'fight');
  assert.equal(B.damage(b, 1e9), true); assert.equal(b.state, 'dead');
});

t('cinématiques : boss spéciaux seulement, action figée, passable, première fois plus longue, bornée en coop', () => {
  const fs = require('node:fs'), src = fs.readFileSync(require('node:path').join(__dirname, '../js/battle.js'), 'utf8');
  assert.match(src, /const SPECIAL = new Set\(\['roi', 'x_oeil'\]\)/);
  assert.match(src, /if \(W\.cin\) \{ cinematicStep\(dt\); return; \}/, 'tout est figé pendant la cinématique');
  assert.match(src, /dur: lvl === 0 \? 1\.2 : first \? 3\.6 : 2/);
  assert.match(src, /Bt\.skipCinematic = \(\) => \{ if \(W && W\.cin && W\.cin\.t > 0\.4 && !Bt\.mirror\)/);
  assert.match(src, /dur: Math\.min\(5, \+sc\.dur \|\| 0\), where: String\(sc\.where \|\| ''\)\.slice\(0, 60\)/, 'donnée réseau bornée');
  const vfx = fs.readFileSync(require('node:path').join(__dirname, '../js/vfx.js'), 'utf8');
  for (const id of ['racines', 'colosse', 'titan', 'roiombres', 'neant', 'trame', 'seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie', 'roi', 'x_oeil']) assert.ok(new RegExp(`\\b${id}: '(rise|fall|emerge|glitch|flame|shadow)'`).test(vfx), 'entrée propre : ' + id);
});

t('taille des menus : 100 % par défaut, bornée 85-130 %, sauvegarde ancienne complétée, distincte du HUD', () => {
  assert.equal(L.freshSave().opts.menuScale, 1);
  assert.equal(L.sanitize({ opts: { menuScale: 9 } }).opts.menuScale, 1.3); assert.equal(L.sanitize({ opts: { menuScale: 0.1 } }).opts.menuScale, 0.85);
  assert.equal(L.sanitize({ opts: { uiScale: 1.1 } }).opts.menuScale, 1, 'sauvegarde d’avant : 100 %'); assert.equal(L.sanitize({ opts: { uiScale: 1.1 } }).opts.uiScale, 1.1);
  const fs = require('node:fs'), path = require('node:path');
  assert.match(fs.readFileSync(path.join(__dirname, '../css/style.css'), 'utf8'), /\.screen > \* \{ zoom: var\(--menu-z, 1\); \}/);
  assert.match(fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), /Taille des menus <input type="range" id="menuScale" min="85" max="130"/);
});
