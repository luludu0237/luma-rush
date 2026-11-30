// Bugs de jeu signalés sur la 3.6 : ennemis hors de l'écran, plateformes sans danger, maps toutes les 10 vagues.
// Les ennemis et leurs projectiles sont ceux des vrais fichiers du jeu (battle.js + bosses.js + maps.js).
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js');

const SIZES = [[640, 997], [480, 270], [975, 420], [1400, 700]]; // portrait, petit paysage, paysage, grand écran
const GROUND = ['scarab', 'skel', 'bomber', 'golem'];

function game(VW = 640, GY = 997) {
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [] });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  let seed = 7;
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // reproductible
  const LR = { D: L, E, Maps, Build: require('../js/build.js'), Camera: require('../js/camera.js'), Status: require('../js/status.js'), P: absorb({ save, game: { id: 't', stats: {} } }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [] }) };
  load('js/bosses.js', LR, { Math: math });
  load('js/battle.js', LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { Bt, W, PL, B: LR.B, E, boost: LR.G.boost };
}
const foe = (type, x, alt = 0, extra = {}) => {
  const def = L.ENEMIES[type];
  return Object.assign({ type, def, x, alt, vx: 0, va: 0, hp: 1e6, maxHp: 1e6, facing: 1, t: 0, atkT: 1, state: 'move', stT: 0, elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: def.speed, w: def.w, h: def.h }, extra);
};
const DT = 1 / 120;
// Le joueur reste à sa place et ne meurt pas : on compte les coups qu'il reçoit.
function siege(g, secs, hold, each) {
  let hits = 0;
  for (let i = 0; i < secs / DT; i++) {
    Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, hurtT: 0 });
    g.Bt.update(DT);
    if (g.PL.hp < 50) hits++;
    if (each) each(i);
  }
  return hits;
}
const onSurface = s => ({ x: s.x, alt: s.alt, onGround: true, plat: s });

test('pylône : le recul ne le déplace plus, il reste dans l’arène et touchable', () => {
  const g = game(); g.PL.x = 80; g.PL.facing = 1; g.W.enemies.push(foe('turret', 480));
  for (let i = 0; i < 12 / DT; i++) { g.PL.inv = 1e9; if (i % 30 === 0) { g.Bt.pressAttack(); g.Bt.releaseAttack(); } g.Bt.update(DT); }
  const e = g.W.enemies[0];
  assert.equal(e.x, 480);
  assert.ok(1e6 - e.hp > 300, 'les tirs continuent de le toucher');
});

test('volants : même avec le joueur collé au bord, ils restent à l’écran', () => {
  for (const [VW, GY] of SIZES) for (const type of ['drone', 'bat', 'goldbat']) for (const px of [20, VW - 20]) {
    const g = game(VW, GY); g.W.enemies.push(foe(type, VW / 2, 150));
    siege(g, 8, { x: px, alt: 0, onGround: true, plat: null }, i => {
      const e = g.W.enemies[0];
      if (e && i > 120) assert.ok(e.x >= e.w / 2 - 0.01 && e.x <= VW - e.w / 2 + 0.01, `${type} ${VW} bord ${px} : x=${e.x}`);
    });
  }
});

test('aucune plateforme n’est un abri : chaque ennemi au sol finit par toucher le joueur perché', () => {
  for (const [VW, GY] of SIZES) for (const type of GROUND) {
    for (const [i] of Maps.layout(0, VW, GY).platforms.entries()) {
      const g = game(VW, GY), s = Maps.layout(0, VW, GY).platforms[i];
      // La carte du jeu doit fournir le même objet de plateforme que celui sous les pieds du joueur.
      let live = null;
      g.Bt.pressDown(); g.Bt.releaseDown();
      g.PL.x = s.x; g.PL.alt = s.alt + 4; g.PL.onGround = false; g.PL.vy = -10; g.PL.inv = 1e9;
      for (let k = 0; k < 120 && !live; k++) { g.Bt.update(DT); live = g.PL.plat; }
      assert.ok(live, `atterrissage ${VW} plateforme ${i}`);
      g.PL.inv = 0;
      g.W.enemies.push(foe(type, VW - 30));
      assert.ok(siege(g, 25, onSurface(live)) > 0, `${type} n’atteint jamais la plateforme ${i} (${VW}x${GY})`);
    }
  }
});

test('maps : aucun ennemi au sol ne reste coincé, sur toutes les maps et toutes les tailles', () => {
  for (const [VW, GY] of SIZES) for (let index = 0; index <= 8; index++) for (const type of GROUND) for (const from of [-30, VW + 30]) {
    const g = game(VW, GY); g.W.mapIndex = index;
    const px = from < 0 ? VW - 25 : 25; // joueur au bord opposé : l'ennemi doit traverser toute la map
    g.W.enemies.push(foe(type, from));
    let reached = false, inside = false;
    siege(g, 25, { x: px, alt: 0, onGround: true, plat: null }, () => {
      const e = g.W.enemies[0];
      if (!e || e.dead) { reached = true; return; }
      if (Math.abs(e.x - px) < 80) reached = true;
      if (e.inside) { inside = true; assert.ok(e.x >= 0 && e.x <= VW && e.alt >= 0 && e.alt < GY, `${type} sorti de l’arène (map ${index}, ${VW})`); }
    });
    assert.ok(inside && reached, `${type} coincé : map ${index}, ${VW}x${GY}, depuis ${from}`);
  }
});

test('maps : géométrie jouable (accessible, rien ne se chevauche, départ sûr)', () => {
  for (const [VW, GY] of SIZES) for (let index = 0; index <= 8; index++) {
    const m = Maps.layout(index, VW, GY), where = `map ${index} ${VW}x${GY}`;
    for (const p of m.platforms) {
      assert.ok(p.x - p.w / 2 >= -1 && p.x + p.w / 2 <= VW + 1, 'plateforme dans l’écran, ' + where);
      assert.ok(p.alt <= 230, 'atteignable du sol au double saut (environ 260), ' + where);
      for (const b of m.blocks) if (Math.abs(p.x - b.x) < (p.w + b.w) / 2) assert.ok(p.alt - b.alt >= 45, 'place entre bloc et plateforme, ' + where);
      for (const q of m.platforms) if (q !== p && q.alt === p.alt) assert.ok(Math.abs(p.x - q.x) >= (p.w + q.w) / 2, 'plateformes distinctes, ' + where);
    }
    for (const b of m.blocks) {
      assert.ok(b.alt <= 80 && b.x - b.w / 2 > 20 && b.x + b.w / 2 < VW - 20, 'bloc sautable avec un passage, ' + where);
      for (const o of m.blocks) if (o !== b) assert.ok(Math.abs(b.x - o.x) > (b.w + o.w) / 2 + 30, 'blocs espacés, ' + where);
    }
    for (const hz of m.hazards) {
      assert.ok(hz.w <= 106, 'danger franchissable d’un saut, ' + where);
      for (const b of m.blocks) assert.ok(Math.abs(hz.x - b.x) > (hz.w + b.w) / 2, 'danger hors des blocs, ' + where);
      if (hz.kind === 'arc') for (const p of m.platforms) if (p.alt < 125) assert.ok(Math.abs(hz.x - p.x) > (hz.w + p.w) / 2, 'arc hors des plateformes basses, ' + where);
    }
    for (const x of [m.start, ...m.portals, ...m.turrets]) {
      for (const b of m.blocks) assert.ok(Math.abs(x - b.x) > b.w / 2 + 13, `point ${Math.round(x)} dans un bloc, ${where}`);
    }
    for (const hz of m.hazards) for (const x of [m.start, ...m.turrets]) assert.ok(Math.abs(x - hz.x) > hz.w / 2 + 10, 'départ et pylônes hors des dangers, ' + where);
  }
});

test('maps : nouvelle disposition aux vagues 10, 20 et 30, avec remise à zéro', () => {
  const g = game(), seen = [];
  const shape = () => JSON.stringify(Maps.layout(g.W.mapIndex, 640, 997).surfaces.map(s => [Math.round(s.x), Math.round(s.w), Math.round(s.alt)]));
  seen.push(shape());
  for (let wave = 2; wave <= 31; wave++) {
    const before = g.W.mapIndex;
    Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] });
    Object.assign(g.PL, { x: 600, alt: 228, onGround: true, plat: { x: 600, w: 100, alt: 228 }, inv: 0 });
    g.W.bullets.push({ stale: true, x: 0, a: 0, vx: 0, va: 0, t: 0, life: 9, hit: new Set(), pierce: 0, dmg: 0 });
    g.Bt.update(DT);
    assert.equal(g.W.wave, wave);
    assert.equal(g.W.mapIndex, Math.floor(wave / 10), 'vague ' + wave);
    if (g.W.mapIndex !== before) {
      const m = Maps.layout(g.W.mapIndex, 640, 997);
      assert.ok(Math.abs(g.PL.x - m.start) < 5 && g.PL.alt === 0 && g.PL.plat === null && g.PL.inv > 1, 'joueur replacé, vague ' + wave);
      assert.ok(!g.W.bullets.some(b => b.stale), 'anciens tirs effacés');
      seen.push(shape());
    }
  }
  assert.equal(seen.length, 4);
  assert.equal(new Set(seen).size, 4, 'quatre structures différentes');
});

test('maps : la reprise d’une partie remet la map de la vague', () => {
  for (const [wave, index] of [[1, 0], [9, 0], [10, 1], [23, 2], [30, 3], [47, 4]]) {
    const g = game(); g.Bt.restore(Object.assign(g.Bt.snapshot(wave), { wave }));
    assert.equal(g.W.mapIndex, index, 'vague ' + wave);
  }
});

test('dangers : lave au sol et arc électrique blessent, mais pas quand l’arc est éteint', () => {
  const probe = (index, kind, t) => {
    const g = game(); g.W.mapIndex = index; g.W.t = t;
    const hz = Maps.layout(index, 640, 997).hazards.find(h => h.kind === kind);
    return siege(g, 0.05, { x: hz.x, alt: 0, onGround: true, plat: null, inv: 0 });
  };
  assert.ok(probe(2, 'lava', 0) > 0);
  assert.equal(probe(3, 'arc', 0.5), 0);
  assert.ok(probe(3, 'arc', 3.3) > 0);
});

test('squelette : le coup visible coïncide avec les dégâts, la chute se joue en entier', () => {
  const g = game(), pose = (o) => g.Bt.skelPose(Object.assign({ facing: 1, t: 0, stT: 0, deadT: 0, hitT: 0, dead: false, state: 'move', walking: true }, o));
  assert.equal(pose({}).anim, 'run');
  assert.equal(pose({ walking: false }).anim, 'idle');
  assert.equal(pose({ state: 'atk', stT: 0.2 }).frame, 1, 'préparation');
  const strike = pose({ state: 'atk', stT: 0.46 });
  assert.ok(strike.frame === 2 && strike.slash, 'frappe à l’instant des dégâts (0,45 s)');
  assert.ok(pose({ hitT: 0.1 }).rot < 0, 'recul visible quand il est touché');
  assert.equal(pose({ dead: true, deadT: 0.45 }).frame, 3);
  const e = foe('skel', 300); g.W.enemies.push(e); e.dead = true; e.deadT = 0;
  for (let i = 0; i < 0.7 / DT; i++) { g.PL.inv = 1e9; g.Bt.update(DT); }
  assert.ok(g.W.enemies.includes(e), 'le corps reste affiché le temps de la chute');
  for (let i = 0; i < 0.4 / DT; i++) { g.PL.inv = 1e9; g.Bt.update(DT); }
  assert.ok(!g.W.enemies.includes(e));
});

test('squelette : il s’arrête à portée de lame et ne retourne plus pendant son coup', () => {
  const g = game(); const e = foe('skel', 500); g.W.enemies.push(e);
  let flips = 0, last = 0;
  siege(g, 12, { x: 200, alt: 0, onGround: true, plat: null }, i => { if (i > 600) { if (last && e.facing !== last) flips++; last = e.facing; assert.ok(Math.abs(e.x - 200) > 15, 'pas dans le joueur : ' + e.x); } });
  assert.equal(flips, 0);
  Object.assign(e, { state: 'atk', stT: 0, facing: 1 });
  g.PL.x = e.x - 100; g.PL.inv = 1e9; g.Bt.update(DT);
  assert.equal(e.facing, 1);
});

test('ennemi debout sur un bloc, joueur au pied : il redescend au lieu de rester perché', () => {
  for (const [VW, GY] of SIZES) for (let index = 1; index <= 4; index++) for (const type of GROUND) for (const [i] of Maps.layout(index, VW, GY).blocks.entries()) for (const side of [-1, 1]) {
    const g = game(VW, GY); g.W.mapIndex = index; g.PL.inv = 1e9; g.Bt.update(DT);
    const b = Maps.layout(index, VW, GY).blocks[i], px = b.x + side * (b.w / 2 + 12);
    // On pose l'ennemi sur le bloc en le laissant tomber dessus : il prend la vraie surface du jeu.
    const e = foe(type, b.x + side * (b.w / 2), b.alt + 3, { va: -1, inside: true }); g.W.enemies.push(e);
    const hits = siege(g, 8, { x: px, alt: 0, onGround: true, plat: null, inv: 0 });
    assert.ok(hits > 0, `${type} reste perché : map ${index} bloc ${i} côté ${side} (${VW}x${GY}), x=${Math.round(e.x)} alt=${Math.round(e.alt)}`);
  }
});

test('pylônes : jamais empilés au même endroit', () => {
  for (let index = 0; index <= 4; index++) {
    const g = game(480, 748); g.W.mapIndex = index; g.W.phase = 'fight'; g.W.wave = 21; g.W.queue = ['turret', 'turret', 'turret', 'turret']; g.W.spawnT = 0;
    for (let i = 0; i < 8 / DT; i++) { g.PL.inv = 1e9; g.Bt.update(DT); }
    const xs = g.W.enemies.filter(e => e.type === 'turret').map(e => e.x).sort((a, b) => a - b);
    assert.equal(xs.length, 3, 'trois au maximum à la fois');
    assert.deepEqual([...g.W.queue], ['turret'], 'le quatrième attend son tour');
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 34, `map ${index} : ${xs.map(Math.round)}`);
  }
});
