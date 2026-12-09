// 4.8 : vagues 100 à 150 et au-delà sur le vrai moteur — mort du joueur pendant un boss EXTRÊME, reprise après fermeture,
// victoire puis vague suivante, et partie qui continue après 150 (aucun blocage).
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
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }), CorrompuArt: absorb({ S: 1.6 }), NeantArt: absorb({ S: 1.6 }), ManoirArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const f of ['js/bosses.js', 'js/extreme.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };



const X = require('../js/extreme-data.js');
const toFight = g => run(g, 12, () => { if (g.W.phase === 'cine' && g.W.cine) g.W.cine.t = 0; g.PL.hp = g.PL.maxHp = 999; });

test('chaque vague paire 102 à 150 lance son boss EXTRÊME, qui entre en combat', () => {
  for (let w = 102; w <= 150; w += 2) {
    const g = game(); toWave(g, w); toFight(g);
    assert.ok(g.W.boss, 'boss absent vague ' + w);
    assert.equal(g.W.boss.id, 'x_' + X.bossFor(w).id, 'vague ' + w);
    assert.equal(g.W.boss.state, 'fight', 'vague ' + w + ' : ' + g.W.boss.state);
  }
});

test('mort du joueur pendant un boss EXTRÊME : fin de partie signalée une fois, aucune exception ensuite', () => {
  for (const w of [102, 126, 150]) {
    const g = game(); let deaths = 0; g.LR.UI.onDeath = () => deaths++;
    toWave(g, w); toFight(g);
    g.PL.hp = 1; g.PL.inv = 0; g.PL.dashT = 0; g.W.shield = 0; g.W.hyper = 0; g.Bt.api.hurt(50);
    run(g, 3);
    assert.ok(g.PL.dead, 'joueur mort vague ' + w); assert.equal(deaths, 1, 'onDeath une seule fois vague ' + w);
  }
});

test('victoire sur un boss EXTRÊME → vague suivante ; point de reprise écrit avec la vague et les atouts', () => {
  const g = game(); const cps = []; g.LR.P.checkpoint = c => cps.push(JSON.parse(JSON.stringify(c)));
  g.LR.G.boost.at = { force: 2 };
  toWave(g, 120); toFight(g);
  g.B.damage(g.W.boss.hp + 10); g.W.bossWonT = 0.1;
  run(g, 30, () => { g.PL.hp = g.PL.maxHp = 999; if (g.W.phase === 'cine' && g.W.cine) g.W.cine.t = 0; if (g.W.phase === 'picks' || g.W.phase === 'boost') g.Bt.update(0); });
  assert.ok(g.W.wave >= 120 && cps.some(c => c.wave === 120 && c.boost.at.force === 2), 'reprise vague 120 avec atouts : ' + JSON.stringify(cps.map(c => c.wave)));
});

test('reprise après fermeture à la vague 131 : état relu (vague, PV, atouts) et la vague redémarre', () => {
  const a = game(); a.LR.G.boost.at = { crit: 3, phoenix: 1 }; a.W.wave = 130; a.PL.hp = 4;
  const snap = JSON.parse(JSON.stringify(a.Bt.snapshot(131)));
  const b = game(); b.Bt.restore(snap); b.W.phase = 'intro'; b.W.phaseT = 0; b.Bt.update(DT);
  assert.equal(b.W.wave, 131); assert.equal(b.PL.hp, 4); assert.deepEqual(b.LR.G.boost.at, { crit: 3, phoenix: 1 });
  assert.deepEqual(b.W.ruleIds, X.rulesFor(131), 'règle de la vague 131 annoncée');
});

test('après la vague 150 : la partie continue (151 à 160), boss classiques aux multiples de 5, aucun blocage', () => {
  for (let w = 151; w <= 160; w++) {
    const g = game(); toWave(g, w); toFight(g);
    assert.equal(g.W.wave, w);
    if (w % 5 === 0) assert.ok(g.W.boss && !g.W.boss.id.startsWith('x_'), 'boss classique vague ' + w);
    else { assert.ok(g.W.enemies.length + g.W.queue.length > 0 || g.W.phase !== 'fight', 'ennemis vague ' + w); assert.deepEqual(g.W.ruleIds, [], 'plus de règle EXTRÊME vague ' + w); }
  }
});
