// Lot 3 (4.8) : paliers des vagues 10 à 90 sur le combat du boss de monde. Même banc que evenements.test.js (vrais mondes, vrai moteur).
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


const { play } = require('../tools/equilibrage.js');
const PALIERS = [10, 20, 30, 40, 60, 70, 80, 90];
const strikes = g => g.B.hz.filter(h => h.k === 'strike').length;
const fightBoss = (g, secs, each) => run(g, secs, i => { g.PL.hp = g.PL.maxHp = 99; if (each) each(i); });

test('paliers : 10, 20, 30, 40, 60, 70, 80, 90 annoncés, le boss du monde reste celui de la vague', () => {
  for (const w of PALIERS) {
    const ev = L.WAVE_EVENTS[w]; assert.ok(ev && ev.palier && ev.title && ev.sub, 'palier ' + w);
    const g = game(); toWave(g, w);
    assert.equal(g.W.phase, 'boss', 'vague ' + w); assert.equal(g.W.palier, ev);
    assert.equal(g.W.boss.id, g.LR.Worlds.forWave(w).boss, 'boss du monde à la vague ' + w);
  }
  assert.ok(!L.WAVE_EVENTS[50].palier && !L.WAVE_EVENTS[100].palier, 'événements 50 et 100 inchangés');
  const g = game(); toWave(g, 11); assert.equal(g.W.palier, null, 'pas de palier hors des dizaines');
});

test('palier 20 : un mini-boss du monde ; paliers 40 et 90 : deux élites du monde (au sol)', () => {
  let g = game(); toWave(g, 20);
  const minis = Object.values(g.LR.Worlds.forWave(20).minis);
  assert.deepEqual(g.W.enemies.map(e => minis.includes(e.mini)), [true]);
  for (const w of [40, 90]) {
    g = game(); toWave(g, w);
    const world = g.LR.Worlds.forWave(w), elites = g.W.enemies.filter(e => e.elite);
    assert.equal(elites.length, 2, 'vague ' + w); assert.ok(elites.every(e => world.enemies.includes(e.type) && !L.ENEMIES[e.type].fly && e.hp === e.maxHp));
  }
});

test('paliers 30, 80, 90 : colonnes d’énergie annoncées pendant le boss, plus fréquentes à 80 ; aucune aux autres paliers', () => {
  const zoneHz = w => { const g = game(); toWave(g, w); g.W.boss.atkT = 1e9; g.B.hz.length = 0; let n = 0; const real = g.B.strike; g.B.strike = (...a) => { n++; return real(...a); }; fightBoss(g, 20, () => { g.W.boss.atkT = 1e9; }); g.B.strike = real; return n; };
  const n30 = zoneHz(30), n80 = zoneHz(80), n10 = zoneHz(10), n90 = zoneHz(90);
  assert.ok(n30 >= 3 && n80 > n30 && n90 >= 3, `30:${n30} 80:${n80} 90:${n90}`); assert.equal(n10, 0);
});

test('palier 70 : boss plus agressif (×1,2) ; palier 90 : boss renforcé (PV ×1,2, ×1,1)', () => {
  const at = (w, without) => { const keep = L.WAVE_EVENTS[w]; if (without) delete L.WAVE_EVENTS[w]; const g = game(); toWave(g, w); L.WAVE_EVENTS[w] = keep; return g.W.boss; };
  for (const [w, hp, aggr] of [[70, 1, 1.2], [90, 1.2, 1.1]]) {
    const a = at(w), b = at(w, true);
    assert.ok(Math.abs(a.aggr / b.aggr - aggr) < 1e-9 && Math.abs(a.maxHp - b.maxHp * hp) <= 1 /* PV arrondis à l'entier */, `vague ${w} : ${a.id}/${b.id} aggr ${a.aggr}/${b.aggr} pv ${a.maxHp}/${b.maxHp}`);
  }
});

test('palier 60 : chrono réussi = bonus, chrono dépassé = aucun bonus et aucune pénalité', () => {
  const finish = late => {
    const g = game(); toWave(g, 60); assert.equal(g.W.palT, 90);
    fightBoss(g, 4); assert.equal(g.W.boss.state, 'fight'); if (late) g.W.palT = 0;
    const c0 = g.W.coins; g.W.waveHit = true; for (let k = 0; k < 3; k++) g.B.damage(g.W.boss, g.W.boss.hp + 1e6); // 4.9 : un coup ne saute pas de phase g.W.bossWonT = 0.1; g.W.enemies.length = 0;
    fightBoss(g, 6); assert.equal(g.W.phase, 'break');
    return { gain: g.W.coins - c0, enraged: g.W.enraged };
  };
  const ok = finish(false), late = finish(true);
  assert.equal(ok.gain - late.gain, 600); assert.equal(late.enraged, false);
});

test('paliers 10 et 90 : sans être touché, bonus de vague parfaite doublé', () => {
  const perfect = (w, keepEv) => {
    const keep = L.WAVE_EVENTS[w]; if (!keepEv) delete L.WAVE_EVENTS[w];
    const g = game(); toWave(g, w); L.WAVE_EVENTS[w] = keep;
    run(g, 4, () => { g.W.waveHit = false; g.PL.hp = g.PL.maxHp; }); assert.equal(g.W.boss.state, 'fight');
    const c0 = g.W.coins; g.W.waveHit = false; for (let k = 0; k < 3; k++) g.B.damage(g.W.boss, g.W.boss.hp + 1e6); // 4.9 : un coup ne saute pas de phase g.W.bossWonT = 0.1; g.W.enemies.length = 0; g.B.clear();
    run(g, 6, () => { g.W.waveHit = false; }); assert.equal(g.W.phase, 'break');
    return g.W.coins - c0;
  };
  for (const w of [10, 90]) assert.equal(perfect(w, true) - perfect(w, false), L.perfectBonus(w), 'vague ' + w);
});

test('coop : escorte et colonnes passent dans l’état envoyé par l’hôte', () => {
  const g = game(); toWave(g, 90); let seen = false; fightBoss(g, 15, () => { seen = seen || g.B.hz.some(h => h.k === 'strike'); });
  assert.ok(seen, 'colonnes pendant le boss');
  const g2 = game(); toWave(g2, 90); const s2 = JSON.parse(g2.Bt.netState()); assert.equal(s2.enemies.filter(e => e.elite).length, 2);
  fightBoss(g2, 15, () => { if (g2.B.hz.some(h => h.k === 'strike') && !g2.hzSnap) g2.hzSnap = JSON.parse(g2.Bt.netState()).hz; }); assert.ok(g2.hzSnap && g2.hzSnap.some(h => h.k === 'strike'));
});

test('banc : de la vague 6 à 40 puis de 56 à 90, une partie robot va au bout de chaque palier (aucun blocage)', () => {
  for (const [a, b] of [[6, 40], [56, 90]]) {
    const r = play('luma', 'railgun', 101, a, b);
    assert.deepEqual(r.waves.filter(w => w.unfinished).map(w => w.wave), [], `${a}-${b}`);
    assert.equal(r.waves.length, b - a + 1, `${a}-${b}`);
  }
});
