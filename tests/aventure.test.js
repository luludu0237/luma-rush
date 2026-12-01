// Mode AVENTURE (4.0, phase 5) : progression, sauvegarde, et chaque niveau joué dans le vrai moteur. Les vrais fichiers du monde, avec le vrai moteur de combat.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const AV = require('../js/aventure.js'), Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, FOES = ['valet', 'armure', 'gargouille', 'chandelier'];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, seed = 7, level = 'ville' } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }), ManoirArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/aventure-mac.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle;
  const ui = { lines: [], goals: [], won: 0, dialog(l, then) { ui.lines.push(...l.map(x => x[1])); if (then) then(); }, goal(t) { ui.goals.push(t); }, win() { ui.won++; } };
  Bt.start(AV.battleOpts(level, ui));
  const W = Bt.get(), PL = Bt.player();
  return { LR, Bt, W, PL, B: LR.B, ui };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

const at = (g, id) => Maps.layout(g.W.level, 640, 748).triggers.find(z => z.id === id);
const goTo = (g, id) => { const z = at(g, id); Object.assign(g.PL, { x: z.x, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, inv: 1e9 }); run(g, 0.05); };
const clear = g => { for (const e of g.W.enemies) e.dead = true; };

test('progression : prologue ouvert, chaque niveau ouvert par le précédent, récompense de première victoire une seule fois', () => {
  const s = L.freshSave();
  assert.deepEqual(AV.ORDER.map(id => AV.unlocked(s, id)), AV.ORDER.map((id, i) => i === 0));
  assert.equal(AV.next(s), 'prologue');
  assert.equal(AV.complete(s, 'prologue'), null, 'le prologue ne rapporte rien');
  assert.ok(AV.unlocked(s, 'ville') && !AV.unlocked(s, 'serveur'));
  assert.deepEqual(AV.complete(s, 'ville'), AV.REWARDS.ville); assert.equal(AV.complete(s, 'ville'), null, 'une seule fois');
  AV.complete(s, 'serveur'); AV.complete(s, 'mac'); assert.equal(AV.next(s), 'acte2', 'le chapitre 2 suit le Mac');
  for (const id of AV.ORDER) AV.complete(s, id); assert.equal(AV.next(s), null);
  assert.equal(AV.REWARDS.mac.loot, 'legendary');
});

test('sauvegarde : progression gardée, valeurs abîmées corrigées, ancienne sauvegarde sans le champ acceptée', () => {
  const s = L.freshSave(); s.adventure = { done: { prologue: true, ville: true, futur: true, faux: 'oui' } };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).adventure, { done: { prologue: true, ville: true, futur: true } });
  const old = L.freshSave(); delete old.adventure;
  assert.deepEqual(L.sanitize(old).adventure, { done: {} });
  for (const bad of [null, 'x', [], { done: 3 }]) { const o = L.freshSave(); o.adventure = bad; assert.deepEqual(L.sanitize(o).adventure, { done: {} }); }
});

test('la ville qui bugue : aucune vague, dialogues, bugs aux zones, portail fermé tant qu’il en reste', () => {
  const g = game(); run(g, 0.5);
  assert.equal(g.W.wave, 0, 'pas de vagues en Aventure'); assert.ok(g.ui.lines[0].startsWith('Enfin réveillé'));
  goTo(g, 'rue'); run(g, 4);
  assert.ok(g.W.enemies.filter(e => !e.dead).length >= 3, 'bugs de la rue');
  goTo(g, 'portail'); assert.equal(g.ui.won, 0, 'portail fermé'); assert.ok(g.ui.lines.some(l => l.startsWith('Pas si vite')));
  clear(g); run(g, 0.2); assert.equal(g.ui.won, 1, 'les derniers bugs éliminés : réussite');
});

test('les fragments du programme : trois fragments ramassés, puis le portail s’ouvre ; des renforts arrivent entre-temps', () => {
  const g = game({ level: 'serveur' }); run(g, 0.5);
  goTo(g, 'portail'); assert.equal(g.ui.won, 0, 'fermé sans fragments');
  for (const f of ['f1', 'f2', 'f3']) { goTo(g, f); run(g, 0.1); }
  assert.ok(g.ui.goals.includes('Mission : fragments 3 / 3'));
  run(g, 1); clear(g);
  goTo(g, 'portail'); assert.equal(g.ui.won, 1);
  const h = game({ level: 'serveur' }); run(h, 12, () => { h.PL.inv = 1e9; h.PL.hp = h.PL.maxHp; });
  assert.ok(h.W.enemies.length >= 2, 'renforts de la faille');
});

test('le Mac possédé : boss de l’Aventure en trois phases (fenêtres, code, virus, clavier), jamais tiré au sort en BATTLE', () => {
  const g = game({ level: 'mac' }); run(g, 0.5);
  assert.equal(g.W.boss && g.W.boss.id, 'mac'); assert.equal(g.W.level.width, 0, 'arène d’un seul écran');
  const boss = g.W.boss, used = [new Set(), new Set(), new Set()], seen = new WeakSet();
  const watch = secs => run(g, secs, () => {
    for (const h of g.B.hz) { if (h.k === 'strike') used[boss.phase].add('clavier'); if (h.skin && !seen.has(h)) { seen.add(h); used[boss.phase].add(h.skin); } }
    if (g.W.enemies.some(e => e.type === 'scarab' && !e.dead)) used[boss.phase].add('virus');
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.ok(used[0].has('popup') && used[0].has('code') && !used[0].has('virus') && !used[0].has('clavier'), [...used[0]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); g.B.clear(); watch(40); assert.ok(used[1].has('virus') && !used[1].has('clavier'), [...used[1]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); g.B.clear(); watch(60); assert.ok(used[2].has('clavier'), [...used[2]].join());
  g.B.damage(boss, boss.hp); run(g, 3);
  assert.equal(g.ui.won, 1, 'victoire après la chute du Mac'); assert.ok(g.ui.lines.some(l => l.includes('À suivre')));
  const s = L.freshSave(); s.stats.bosses = 50;
  for (let i = 0; i < 200; i++) assert.notEqual(L.pickBoss(s, () => i / 200).id, 'mac');
});

test('cartes de l’Aventure : jouables sur tous les écrans', () => {
  for (const id of ['ville', 'serveur', 'mac']) for (const [VW, GY] of SIZES) assert.deepEqual(Maps.validate(Maps.layout(AV.MAPS[id], VW, GY), VW, GY), [], `${id} ${VW}x${GY}`);
});

test('traductions : histoire, dialogues et missions ont une version anglaise', () => {
  const T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|');
  const all = [AV.TITLE, AV.CHAPTER, ...AV.CHAPTERS.map(c => c.title), ...Object.values(AV.LEVELS).flatMap(l => [l.name, l.desc]), ...Object.values(AV.CINES).flat().map(f => f.text).filter(t => t !== '…'),
    ...Object.values(AV.DIALOGS).flatMap(d => d.map(x => x[1])), ...Object.values(AV.MAPS).map(m => m.name)];
  assert.deepEqual(all.filter(s => !has(s)), []);
});
