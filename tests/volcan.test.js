// Caldeira (4.0, phase 4) : monde 2, vagues 11 à 20. Les vrais fichiers du monde, avec le vrai moteur de combat.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, FOES = ['braisard', 'salamandre', 'obsidien', 'cendre'];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, seed = 7 } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

test('carte : large, jouable sur tous les écrans, arène du Colosse d’un seul écran ; vagues 11 à 20', () => {
  const g = game(), world = g.LR.Worlds.forWave(11);
  assert.equal(world.id, 'volcan'); assert.equal(g.LR.Worlds.forWave(20).id, 'volcan'); assert.equal(g.LR.Worlds.forWave(10).id, 'foret'); assert.equal(g.LR.Worlds.forWave(21), null);
  for (const [VW, GY] of SIZES) {
    const m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2400, VW)); assert.equal(boss.width, VW);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `caldeira ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `cratère ${VW}x${GY}`);
  }
});

test('vagues 11 à 19 : seuls les ennemis de la Caldeira ; mini-boss aux vagues 13 et 18 ; changement de zone à la vague 11', () => {
  const g = game();
  for (let wave = 11; wave <= 19; wave++) {
    if (wave === 15) continue;
    toWave(g, wave);
    assert.ok(g.W.queue.length > 0 && g.W.queue.every(t => FOES.includes(t)), `vague ${wave} : ${g.W.queue}`);
    assert.equal(g.W.level.name, 'CALDEIRA');
  }
  toWave(g, 13); assert.equal(g.W.enemies[0].mini, 'braisier'); toWave(g, 18); assert.equal(g.W.enemies[0].mini, 'titan');
});

test('calendrier : Colosse de lave à la vague 20 ; ancien boss affaibli à la vague 15 ; victoire conservée par la sauvegarde', () => {
  const g = game(); toWave(g, 20); assert.equal(g.W.boss.id, 'colosse'); assert.ok(!g.W.boss.lesser); assert.equal(g.W.level.name, 'CŒUR DU CRATÈRE');
  const o = game(); toWave(o, 15); assert.ok(o.W.boss.lesser && o.W.boss.id !== 'colosse');
  const s = L.freshSave(); s.bosses.colosse = { kills: 1, seen: 2 };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses.colosse, { kills: 1, seen: 2 });
  for (let i = 0; i < 200; i++) { s.stats.bosses = 50; assert.notEqual(L.pickBoss(s, () => i / 200).id, 'colosse', 'jamais tiré au sort'); }
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur une plateforme, sur tous les écrans', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(11).level, VW, GY);
    for (const spot of [{ x: 700, alt: 0 }, m.platforms[1], m.platforms[4]]) {
      const g = game({ VW, GY }); toWave(g, 12); quiet(g);
      Object.assign(g.PL, { x: spot.x, alt: spot.alt ? spot.alt + 3 : 0, vy: -10, onGround: !spot.alt, plat: null, inv: 1e9 });
      run(g, 0.5, () => { g.PL.x = spot.x; });
      const plat = g.PL.plat, hold = { x: spot.x, alt: plat ? plat.alt : 0, onGround: true, plat };
      if (spot.alt) assert.ok(plat, `atterrissage ${Math.round(spot.x)},${Math.round(spot.alt)}`);
      const e = g.Bt.spawnForTest(type, Math.min(m.width - 30, spot.x + 420));
      let hit = false;
      run(g, 25, () => { if (g.PL.hp < 50) hit = true; Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, inv: hit ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, hurtT: 0 }); });
      assert.ok(hit, `${type} n’atteint pas (${Math.round(spot.x)},${Math.round(spot.alt)}) en ${VW}x${GY} : il est en ${Math.round(e.x)},${Math.round(e.alt)} ${e.state}`);
    }
  }
});

test('ennemis : ils traversent toute la carte sans rester coincés ni en sortir', () => {
  for (const type of FOES) for (const [from, to] of [[40, 2360], [2360, 40]]) {
    const g = game(); toWave(g, 12); quiet(g);
    const e = g.Bt.spawnForTest(type, from);
    let reached = false;
    run(g, 70, () => {
      Object.assign(g.PL, { x: to, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 });
      assert.ok(e.x >= -40 && e.x <= 2440 && e.alt >= 0, type + ' sorti : ' + e.x);
      if (Math.abs(e.x - to) < 220) reached = true;
    });
    assert.ok(reached, `${type} coincé à ${Math.round(e.x)},${Math.round(e.alt)} (${from} → ${to})`);
  }
});

test('effets : brûlure du Braisard, de la Salamandre en course et des braises ; l’onde de l’Obsidien blesse sans effet', () => {
  for (const [type, effect] of [['braisard', 'burn'], ['salamandre', 'burn'], ['cendre', 'burn'], ['obsidien', null]]) {
    const g = game(); toWave(g, 12); quiet(g); g.Bt.spawnForTest(type, 900);
    const got = new Set(); let hurt = false;
    run(g, 20, () => { for (const f of Status.list(g.PL.fx)) got.add(f.id); if (g.PL.hp < 50) hurt = true; Object.assign(g.PL, { x: 700, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50 }); });
    assert.ok(hurt, type + ' blesse');
    assert.deepEqual([...got], effect ? [effect] : [], type + ' : ' + [...got]);
  }
});

test('Obsidien : la carapace réduit les dégâts de 65 % ; après son coup au sol, il prend les dégâts complets', () => {
  const g = game(); toWave(g, 12); quiet(g);
  const e = g.Bt.spawnForTest('obsidien', 640); Object.assign(g.PL, { x: 400, inv: 1e9 }); // à l'écran : un tir hors champ disparaît
  run(g, 0.2);
  assert.ok(e.guard, 'carapace fermée en marchant');
  const hp0 = e.hp; g.W.bullets.push({ x: e.x - 30, a: e.alt + 20, vx: 900, va: 0, dmg: 100, pierce: 0, splash: 0, life: 1, hit: new Set(), t: 0 }); run(g, 0.1);
  assert.ok(Math.abs(hp0 - e.hp - 35) < 0.5, 'dégâts réduits : ' + (hp0 - e.hp));
  Object.assign(e, { state: 'move', openT: 1.4 }); run(g, DT); assert.ok(!e.guard, 'ouvert après le coup');
  const hp1 = e.hp; g.W.bullets.push({ x: e.x - 30, a: e.alt + 20, vx: 900, va: 0, dmg: 100, pierce: 0, splash: 0, life: 1, hit: new Set(), t: 0 }); run(g, 0.1);
  assert.ok(Math.abs(hp1 - e.hp - 100) < 0.5, 'dégâts complets : ' + (hp1 - e.hp));
});

test('pièges : la lave brûle au contact ; le geyser brûle seulement quand il crache, et pas au-dessus de sa colonne', () => {
  const at = (kind, t, alt = 0) => {
    const g = game(); toWave(g, 12); quiet(g); g.W.t = t;
    const hz = Maps.layout(g.W.level, 640, 748).hazards.find(h => h.kind === kind);
    Object.assign(g.PL, { x: hz.x, alt, inv: 0, onGround: !alt, vy: 0 }); run(g, 0.02);
    return { hp: g.PL.maxHp - g.PL.hp, fx: Status.list(g.PL.fx).map(f => f.id) };
  };
  assert.deepEqual(at('lava', 0), { hp: 1, fx: ['burn'] });
  assert.deepEqual(at('geyser', 0.5), { hp: 0, fx: [] }, 'geyser au repos');
  assert.deepEqual(at('geyser', 3.3), { hp: 1, fx: ['burn'] }, 'geyser en éruption');
  assert.deepEqual(at('geyser', 3.3, 200), { hp: 0, fx: [] }, 'au-dessus de la colonne');
});

test('Colosse de lave : trois phases, attaques réservées, poings annoncés, renfort, ne laisse jamais le joueur sans passage', () => {
  const g = game(); toWave(g, 20); g.W.enemies.length = 0; // Colosse seul : l'escorte du palier 20 (Lot 3) a son propre test (paliers.test.js)
  const boss = g.W.boss, used = [new Set(), new Set(), new Set()];
  let warned = true, burned = false, summoned = false;
  const watch = secs => run(g, secs, () => {
    for (const h of g.B.hz) { if (h.k === 'strike') { used[boss.phase].add('poing'); if (h.t < DT * 1.5 && h.tele < 0.7) warned = false; } if (h.skin === 'ember') used[boss.phase].add('magma'); if (h.k === 'wave') used[boss.phase].add('maree'); }
    if (g.B.hz.filter(h => h.k === 'strike').length >= 2) used[boss.phase].add('eruption');
    if (g.W.enemies.some(e => e.type === 'salamandre')) summoned = true;
    if (Status.has(g.PL.fx, 'burn')) burned = true;
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.equal(boss.phase, 0);
  assert.ok(used[0].has('poing') && used[0].has('magma'), [...used[0]].join()); assert.ok(!used[0].has('maree') && !used[0].has('eruption'), [...used[0]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(40);
  assert.ok(used[1].has('maree') && !used[1].has('eruption'), [...used[1]].join()); assert.ok(summoned, 'Salamandre en renfort');
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
  assert.ok(used[2].has('eruption'), [...used[2]].join());
  assert.ok(warned, 'chaque poing est annoncé au moins 0,7 s'); assert.ok(burned, 'le magma brûle');
  // Pluie de magma seule : des passages existent toujours (joueur immobile pas touché à chaque salve).
  for (const spot of [30, 200, 400, 610]) {
    let touched = 0;
    for (let volley = 0; volley < 20; volley++) {
      g.B.clear(); Object.assign(boss, { queue: [], next: 1, atkT: 0.01, windup: 0, last: -1, x: 560 }); g.PL.fx = Status.create();
      let hit = false;
      run(g, 4, () => { Object.assign(g.PL, { x: spot, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, hurtT: 0 }); if (g.PL.inv > 0 && !hit) g.PL.inv = 0; boss.x = 560; if (boss.last === 1) boss.atkT = 99; g.W.enemies.length = 0; if (g.PL.hp < 50) hit = true; });
      if (hit) touched++;
    }
    assert.ok(touched < 20, `joueur à ${spot} : touché ${touched}/20`);
  }
  g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
});

test('traduction : tout ce que la Caldeira affiche a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|');
  const w = g.LR.Worlds.forWave(11);
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), L.MINIBOSSES.braisier.name, L.MINIBOSSES.titan.name, w.level.name, w.bossLevel.name, w.name];
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée au bord, et les poses diffèrent', () => {
  const LR = { Pixel };
  load('js/worlds/volcan-art.js', LR);
  const poses = { braisard: ['walk0', 'walk1', 'wind', 'blast'], salamandre: ['run0', 'run1', 'run2', 'run3', 'wind', 'dash'], obsidien: ['walk0', 'walk1', 'guard', 'wind', 'slam'], cendre: ['fly0', 'fly1', 'drop'], colosse: ['idle0', 'idle1', 'wind', 'strike'] };
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of id === 'colosse' ? [0, 1, 2] : [0]) {
      const s = LR.VolcanArt.sprites[id](pose, phase);
      assert.ok(s.count() > 80, id + ' ' + pose + ' : ' + s.count());
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && c !== '#140806') cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && c !== '#140806') cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      seen.add(s.d.join());
    }
    assert.ok(seen.size >= 3, id + ' : poses distinctes');
  }
});
