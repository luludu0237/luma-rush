// Cycles et grands événements du BATTLE (4.0, phase 4) : vagues 25, 50, 75, 100 et au-delà. Les vrais fichiers du monde, avec le vrai moteur de combat.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, FOES = ['valet', 'armure', 'gargouille', 'chandelier'];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, seed = 7 } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }), ManoirArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const f of ['js/bosses.js', 'js/extreme.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

const { play } = require('../tools/equilibrage.js');

test('cycles : après la vague 40, les quatre mondes reviennent dans l’ordre, renforcés, mini-boss décalés', () => {
  const g = game(), F = g.LR.Worlds;
  const at = w => { const o = F.forWave(w); return [o.id, o.from, o.to, o.cycle || 0]; };
  assert.deepEqual(at(41), ['foret', 41, 50, 1]); assert.deepEqual(at(55), ['volcan', 51, 60, 1]); assert.deepEqual(at(80), ['manoir', 71, 80, 1]);
  assert.deepEqual(at(81), ['foret', 81, 90, 2]); assert.deepEqual(at(100), ['volcan', 91, 100, 2]); assert.deepEqual(at(137), ['volcan', 131, 140, 3]);
  assert.equal(F.forWave(43).minis[43], 'roncier'); assert.equal(F.forWave(41), F.forWave(49), 'même objet pour tout le monde');
  toWave(g, 43); assert.equal(g.W.enemies[0].mini, 'roncier'); assert.ok(g.W.queue.every(t => ['ronceux', 'loupmousse', 'sporeur', 'guepe'].includes(t)));
  toWave(g, 60); assert.equal(g.W.boss.id, 'colosse', 'boss du monde en fin de cycle');
  assert.ok(L.enemyScale(45) > L.enemyScale(5) * 2, 'ennemis plus résistants au cycle 2');
});

test('vague 25 : Faille instable, ancien boss affaibli avec deux ennemis du monde en escorte', () => {
  const g = game(); toWave(g, 25);
  assert.ok(g.W.boss && g.W.boss.lesser);
  assert.deepEqual(g.W.enemies.filter(e => !e.dead).map(e => e.type).sort(), g.LR.Worlds.forWave(25).enemies.slice(0, 2).sort(), 'les deux premiers ennemis de la Banquise');
});

test('vague 50 : le Néant (inchangé) ; vague 100 : le Roi du Néant, plus résistant, après une cinématique dialoguée', () => {
  const g = game(); toWave(g, 50);
  assert.equal(g.W.boss.id, 'neant'); const hp50 = g.W.boss.maxHp;
  const h = game(); toWave(h, 100);
  assert.equal(h.W.phase, 'cine'); assert.equal(h.W.boss, null, 'pas encore de combat');
  assert.ok(L.WAVE_EVENTS[100].cine.filter(l => l.startsWith('Le Roi du Néant')).length >= 3, 'dialogue du Roi');
  run(h, 3); assert.equal(h.W.phase, 'cine', 'les annonces se suivent');
  run(h, 12); assert.equal(h.W.phase, 'boss'); assert.equal(h.W.boss.id, 'roi');
  const base = game(); base.W.bossCount = h.W.bossCount; toWave(base, 50);
  assert.ok(h.W.boss.maxHp > base.W.boss.maxHp * 1.6, `Roi : ${h.W.boss.maxHp} PV contre ${base.W.boss.maxHp}`); void hp50;
});

test('vague 75 et après : Nuit de la faille, ennemis plus rapides et plus d’élites', () => {
  assert.equal(L.nightSpeed(74), 1); assert.equal(L.nightSpeed(75), 1.12); assert.equal(L.nightSpeed(130), 1.12);
  assert.ok(L.eliteChance(75) > L.eliteChance(74) + 0.05);
  const a = game(); toWave(a, 74); quiet(a); const slow = a.Bt.spawnForTest('ronceux', 900).speed;
  const b = game(); toWave(b, 76); quiet(b); const fast = b.Bt.spawnForTest('ronceux', 900).speed;
  assert.ok(Math.abs(fast / slow - 1.12) < 0.13, `${fast} / ${slow}`); // les élites vont 25 % plus vite en plus
});

test('récompenses : paliers 25, 50, 75 et 100 versés une seule fois ; succès des vagues 50 et 100', () => {
  const s = L.freshSave();
  for (const w of [25, 50, 75, 100]) { assert.ok(L.milestone(s, w), 'palier ' + w); assert.equal(L.milestone(s, w), null, 'une seule fois : ' + w); }
  assert.equal(L.MILESTONES[100].loot, 'mythic');
  s.bestWave = 100;
  for (const id of ['wave50', 'wave100']) assert.ok(L.ACHIEVEMENTS.find(a => a.id === id).test(s), id);
});

test('banc : de la vague 41 à 50 puis de 91 à 100, une partie robot va au bout, Néant compris (aucun blocage)', () => {
  for (const [a, b] of [[41, 50], [91, 100]]) {
    const r = play('luma', 'railgun', 101, a, b);
    assert.deepEqual(r.waves.filter(w => w.unfinished).map(w => w.wave), [], `${a}-${b}`);
    assert.equal(r.waves.length, b - a + 1, `${a}-${b} : ${r.waves.map(w => w.wave)}`);
  }
});
