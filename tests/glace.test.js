// Banquise du Titan (4.0, phase 4) : monde 3, vagues 21 à 30. Les vrais fichiers du monde, avec le vrai moteur de combat.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, FOES = ['givrelin', 'ours', 'eclat', 'lancier'];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, seed = 7 } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

test('carte : large, jouable sur tous les écrans, sol glissant, arène du Titan d’un seul écran ; vagues 21 à 30', () => {
  const g = game(), world = g.LR.Worlds.forWave(21);
  assert.equal(world.id, 'glace'); assert.equal(g.LR.Worlds.forWave(30).id, 'glace'); assert.equal(g.LR.Worlds.forWave(20).id, 'volcan'); assert.equal(g.LR.Worlds.forWave(31), null);
  for (const [VW, GY] of SIZES) {
    const m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2400, VW)); assert.equal(boss.width, VW); assert.ok(m.slick.length === 2);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `banquise ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `col ${VW}x${GY}`);
  }
});

test('vagues 21 à 29 : seuls les ennemis de la Banquise ; mini-boss aux vagues 23 et 28', () => {
  const g = game();
  for (let wave = 21; wave <= 29; wave++) {
    if (wave === 25) continue;
    toWave(g, wave);
    assert.ok(g.W.queue.length > 0 && g.W.queue.every(t => FOES.includes(t)), `vague ${wave} : ${g.W.queue}`);
    assert.equal(g.W.level.name, 'BANQUISE DU TITAN');
  }
  toWave(g, 23); assert.equal(g.W.enemies[0].mini, 'reigivre'); toWave(g, 28); assert.equal(g.W.enemies[0].mini, 'grandours');
});

test('calendrier : Titan du givre à la vague 30 ; ancien boss affaibli à la vague 25 ; victoire conservée', () => {
  const g = game(); toWave(g, 30); assert.equal(g.W.boss.id, 'titan'); assert.ok(!g.W.boss.lesser); assert.equal(g.W.level.name, 'COL DU TITAN');
  const o = game(); toWave(o, 25); assert.ok(o.W.boss.lesser && o.W.boss.id !== 'titan');
  const s = L.freshSave(); s.bosses.titan = { kills: 1, seen: 2 };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses.titan, { kills: 1, seen: 2 });
  for (let i = 0; i < 200; i++) { s.stats.bosses = 50; assert.notEqual(L.pickBoss(s, () => i / 200).id, 'titan', 'jamais tiré au sort'); }
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur une plateforme, sur tous les écrans', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(21).level, VW, GY);
    for (const spot of [{ x: 700, alt: 0 }, m.platforms[1], m.platforms[4]]) {
      const g = game({ VW, GY }); toWave(g, 24); quiet(g);
      Object.assign(g.PL, { x: spot.x, alt: spot.alt ? spot.alt + 3 : 0, vy: -10, onGround: !spot.alt, plat: null, inv: 1e9 });
      run(g, 0.5, () => { g.PL.x = spot.x; });
      const plat = g.PL.plat, hold = { x: spot.x, alt: plat ? plat.alt : 0, onGround: true, plat };
      if (spot.alt) assert.ok(plat, `atterrissage ${Math.round(spot.x)},${Math.round(spot.alt)}`);
      const e = g.Bt.spawnForTest(type, Math.min(m.width - 30, spot.x + 420));
      let hit = false;
      run(g, 25, () => { if (g.PL.hp < 50) hit = true; Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, inv: hit ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, hurtT: 0 }); g.PL.fx = Status.create(); });
      assert.ok(hit, `${type} n’atteint pas (${Math.round(spot.x)},${Math.round(spot.alt)}) en ${VW}x${GY} : il est en ${Math.round(e.x)},${Math.round(e.alt)} ${e.state}`);
    }
  }
});

test('ennemis : ils traversent toute la carte sans rester coincés ni en sortir', () => {
  for (const type of FOES) for (const [from, to] of [[40, 2360], [2360, 40]]) {
    const g = game(); toWave(g, 24); quiet(g);
    const e = g.Bt.spawnForTest(type, from);
    let reached = false;
    run(g, 70, () => {
      Object.assign(g.PL, { x: to, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 });
      assert.ok(e.x >= -40 && e.x <= 2440 && e.alt >= 0, type + ' sorti : ' + e.x);
      if (Math.abs(e.x - to) < 260) reached = true;
    });
    assert.ok(reached, `${type} coincé à ${Math.round(e.x)},${Math.round(e.alt)} (${from} → ${to})`);
  }
});

test('effets : ralenti du Givrelin et des éclats, gel du javelot ; la griffe de l’Ours frappe fort sans effet', () => {
  for (const [type, effect, dmg] of [['givrelin', 'slow', 1], ['eclat', 'slow', 1], ['lancier', 'freeze', 1], ['ours', null, 2]]) {
    const g = game(); toWave(g, 24); quiet(g); g.Bt.spawnForTest(type, 900);
    const got = new Set(); let worst = 0;
    run(g, 25, () => { for (const f of Status.list(g.PL.fx)) got.add(f.id); worst = Math.max(worst, 50 - g.PL.hp); Object.assign(g.PL, { x: 700, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50 }); });
    assert.ok(worst >= dmg, `${type} : ${worst} PV d’un coup`);
    assert.deepEqual([...got], effect ? [effect] : [], type + ' : ' + [...got]);
  }
});

test('pièges : l’eau glacée ralentit ; les stalactites tombent seulement après l’alerte ; le sol glissant fait glisser', () => {
  const at = (kind, t, alt = 0) => {
    const g = game(); toWave(g, 24); quiet(g); g.W.t = t;
    const hz = Maps.layout(g.W.level, 640, 748).hazards.find(h => h.kind === kind);
    Object.assign(g.PL, { x: hz.x, alt, inv: 0, onGround: !alt, vy: 0 }); run(g, 0.02);
    return { hp: g.PL.maxHp - g.PL.hp, fx: Status.list(g.PL.fx).map(f => f.id) };
  };
  const hit = 1 + L.damageBonus(24); // à ces vagues, les coups pèsent plus lourd
  assert.deepEqual(at('lava', 0), { hp: hit, fx: ['slow'] });
  assert.deepEqual(at('icicle', 0.5), { hp: 0, fx: [] }, 'au repos');
  assert.deepEqual(at('icicle', 3.3), { hp: hit, fx: ['slow'] }, 'chute');
  assert.deepEqual(at('icicle', 3.3, 200), { hp: hit, fx: ['slow'] }, 'en hauteur aussi');
  // Sol glissant : après avoir lâché le joystick, on glisse bien plus loin.
  const slide = onIce => {
    const g = game(); toWave(g, 24); quiet(g);
    const z = Maps.layout(g.W.level, 640, 748).slick[0], x = onIce ? z.x - 60 : 1000;
    Object.assign(g.PL, { x, alt: 0, vx: 0, onGround: true, plat: null, inv: 1e9 });
    g.Bt.setStick(1, 0); run(g, 0.6); g.Bt.setStick(0, 0); const x0 = g.PL.x; run(g, 0.5); return g.PL.x - x0;
  };
  assert.ok(slide(true) > slide(false) * 2, `glisse ${Math.round(slide(true))} contre ${Math.round(slide(false))}`);
});

test('Titan du givre : trois phases, attaques réservées, stalactites annoncées, renfort, blizzard toujours franchissable', () => {
  const g = game(); toWave(g, 30);
  const boss = g.W.boss, used = [new Set(), new Set(), new Set()];
  let warned = true, slowed = false, summoned = false;
  const seen = new WeakSet();
  const watch = secs => run(g, secs, () => {
    for (const h of g.B.hz) {
      if (h.k === 'strike') { used[boss.phase].add('stalactites'); if (h.t < DT * 1.5 && h.tele < 0.7) warned = false; }
      if (h.skin === 'shard' && !seen.has(h)) { seen.add(h); used[boss.phase].add(h.va === 0 ? 'blizzard' : 'souffle'); }
      if (h.k === 'wave') used[boss.phase].add('onde');
    }
    if (g.W.enemies.some(e => e.type === 'givrelin')) summoned = true;
    if (Status.has(g.PL.fx, 'slow')) slowed = true;
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.equal(boss.phase, 0);
  assert.ok(used[0].has('stalactites') && used[0].has('souffle'), [...used[0]].join()); assert.ok(!used[0].has('onde') && !used[0].has('blizzard'), [...used[0]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(40);
  assert.ok(used[1].has('onde') && !used[1].has('blizzard'), [...used[1]].join()); assert.ok(summoned, 'Givrelin en renfort');
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
  assert.ok(used[2].has('blizzard'), [...used[2]].join());
  assert.ok(warned, 'chaque stalactite est annoncée au moins 0,7 s'); assert.ok(slowed, 'le givre ralentit');
  // Blizzard : une rangée reste toujours libre.
  for (let k = 0; k < 30; k++) {
    g.B.clear(); Object.assign(boss, { queue: [], next: 3, atkT: 0.01, windup: 0, last: -1 });
    const rows = new Set();
    run(g, 1.5, () => { g.PL.inv = 1e9; for (const h of g.B.hz) if (h.skin === 'shard' && h.va === 0) rows.add(h.a); if (rows.size) boss.atkT = 99; });
    assert.equal(rows.size, 2, 'deux rangées sur trois : ' + [...rows]);
  }
  g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
});

test('traduction : tout ce que la Banquise affiche a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|');
  const w = g.LR.Worlds.forWave(21);
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), L.MINIBOSSES.reigivre.name, L.MINIBOSSES.grandours.name, w.level.name, w.bossLevel.name, w.name];
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée au bord, et les poses diffèrent', () => {
  const LR = { Pixel };
  load('js/worlds/glace-art.js', LR);
  const poses = { givrelin: ['idle0', 'idle1', 'crouch', 'jump'], ours: ['walk0', 'walk1', 'wind', 'swipe'], eclat: ['spin0', 'spin1', 'charge'], lancier: ['walk0', 'walk1', 'aim', 'throw'], titan: ['idle0', 'idle1', 'wind', 'strike'] };
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of id === 'titan' ? [0, 1, 2] : [0]) {
      const s = LR.GlaceArt.sprites[id](pose, phase);
      assert.ok(s.count() > 80, id + ' ' + pose + ' : ' + s.count());
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && c !== '#081426') cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && c !== '#081426') cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      seen.add(s.d.join());
    }
    assert.ok(seen.size >= 3, id + ' : poses distinctes');
  }
});
