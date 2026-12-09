// Lot 6 (4.8) : mondes 5 et 6, la Faille corrompue (41-50) et l'Abîme du Néant (51-60). Même banc que manoir.test.js, avec les six mondes.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, CORR = ['glitch', 'rongeur', 'oeil'], NEANT = ['ombre', 'marcheur', 'reflet'];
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
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

const FOES = CORR.concat(NEANT), waveOf = t => (CORR.includes(t) ? 44 : 54);

test('cartes : larges, jouables sur tous les écrans, arènes de boss d’un seul écran ; vagues 41-50 et 51-60', () => {
  const g = game(), F = g.LR.Worlds;
  assert.equal(F.forWave(41).id, 'corrompu'); assert.equal(F.forWave(50).id, 'corrompu'); assert.equal(F.forWave(51).id, 'neant'); assert.equal(F.forWave(60).id, 'neant');
  assert.equal(F.forWave(40).id, 'manoir'); assert.equal(F.forWave(61).id, 'foret', 'après le Néant : les mondes reviennent en cycle');
  for (const w of [41, 51]) for (const [VW, GY] of SIZES) {
    const world = F.forWave(w), m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2400, VW)); assert.equal(boss.width, VW);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `${world.id} ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `arène ${world.id} ${VW}x${GY}`);
  }
});

test('vagues : ennemis propres à chaque monde, mini-boss 43 / 48 / 53 / 58, Néant à la vague 50, Trame à la vague 60', () => {
  const g = game();
  for (const [a, b, list, name] of [[41, 49, CORR, 'FAILLE CORROMPUE'], [51, 59, NEANT, 'ABÎME DU NÉANT']]) for (let wave = a; wave <= b; wave++) {
    if (wave % 5 === 0) continue;
    toWave(g, wave);
    assert.ok(g.W.queue.length > 0 && g.W.queue.every(t => list.includes(t)), `vague ${wave} : ${g.W.queue}`);
    assert.equal(g.W.level.name, name);
  }
  for (const [w, mini] of [[43, 'grandglitch'], [48, 'rongeroi'], [53, 'grandreflet'], [58, 'colossevide']]) { toWave(g, w); assert.equal(g.W.enemies[0].mini, mini, 'vague ' + w); }
  const n = game(); toWave(n, 50); assert.equal(n.W.boss.id, 'neant'); assert.equal(n.W.level.name, 'LE SEUIL', 'le Néant s’éveille dans l’arène du Seuil');
  const b = game(); toWave(b, 60); assert.equal(b.W.boss.id, 'trame'); assert.ok(!b.W.boss.lesser); assert.equal(b.W.level.name, 'LE MÉTIER');
  const o = game(); toWave(o, 55); assert.ok(o.W.boss && o.W.boss.id !== 'trame', 'vague 55 : un boss tiré au sort, pas celui du monde'); // boss mineurs : vagues 5 à 35 seulement
  assert.ok(L.enemyScale(55) > L.enemyScale(45) && L.ENEMIES.marcheur.hp > L.ENEMIES.rongeur.hp, 'difficulté progressive');
  const s = L.freshSave(); s.bosses.trame = { kills: 1, seen: 2 };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses.trame, { kills: 1, seen: 2 }, 'victoires sur la Trame gardées');
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur une plateforme, sur tous les écrans', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(waveOf(type)).level, VW, GY);
    for (const spot of [{ x: 700, alt: 0 }, m.platforms[1], m.platforms[4]]) {
      const g = game({ VW, GY }); toWave(g, waveOf(type)); quiet(g);
      Object.assign(g.PL, { x: spot.x, alt: spot.alt ? spot.alt + 3 : 0, vy: -10, onGround: !spot.alt, plat: null, inv: 1e9 });
      run(g, 0.5, () => { g.PL.x = spot.x; });
      const plat = g.PL.plat, hold = { x: spot.x, alt: plat ? plat.alt : 0, onGround: true, plat };
      if (spot.alt) assert.ok(plat, `atterrissage ${Math.round(spot.x)},${Math.round(spot.alt)}`);
      const e = g.Bt.spawnForTest(type, Math.min(m.width - 30, spot.x + 420));
      let hit = false;
      run(g, 25, () => { if (g.PL.hp < 50) hit = true; Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, inv: hit ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, hurtT: 0 }); g.PL.fx = Status.create(); g.B.hz.length = 0; });
      assert.ok(hit, `${type} n’atteint pas (${Math.round(spot.x)},${Math.round(spot.alt)}) en ${VW}x${GY} : il est en ${Math.round(e.x)},${Math.round(e.alt)} ${e.state}`);
    }
  }
});

test('ennemis : ils traversent toute la carte sans rester coincés ni en sortir', () => {
  for (const type of FOES) for (const [from, to] of [[40, 2360], [2360, 40]]) {
    const g = game(); toWave(g, waveOf(type)); quiet(g);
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

test('attaques annoncées : saut du Glitchling (0,6 s, derrière le joueur), flaque du Rongeur, rayon de l’Œil, goutte d’ombre, charge du Marcheur', () => {
  const watch = (type, secs, look) => {
    const g = game(); toWave(g, waveOf(type)); quiet(g);
    Object.assign(g.PL, { x: 600, alt: 0, onGround: true, plat: null, inv: 1e9 });
    const e = g.Bt.spawnForTest(type, type === 'glitch' ? 800 : 700); const out = {};
    run(g, secs, () => { Object.assign(g.PL, { x: 600, alt: 0, vx: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 }); look(g, e, out); });
    return out;
  };
  const gl = watch('glitch', 8, (g, e, o) => { if (e.state === 'blink') { o.tele = (o.tele || 0) + DT; o.to = e.toX; } if (o.to != null && e.state === 'move' && o.tele && o.x == null) o.x = e.x; });
  assert.ok(gl.tele >= 0.6 - 1e-9 && Math.abs(gl.x - gl.to) < 1 && Math.abs(gl.x - 600) >= 60, `glitch ${gl.tele} ${gl.x}`);
  const ro = watch('rongeur', 8, (g, e, o) => { for (const h of g.B.hz) if (h.k === 'zone' && h.fx === 'poison') o.zone = h; });
  assert.ok(ro.zone && ro.zone.tele >= 0.5, 'flaque annoncée');
  const oe = watch('oeil', 8, (g, e, o) => { for (const h of g.B.hz) if (h.k === 'beam') o.beam = h; });
  assert.ok(oe.beam && oe.beam.tele >= 0.8 && oe.beam.a0 <= 0 + 1 && oe.beam.a1 >= 22, 'rayon à hauteur du joueur, annoncé 0,8 s');
  const om = watch('ombre', 8, (g, e, o) => { for (const h of g.B.hz) if (h.k === 'orb' && h.fx === 'dark') o.drop = true; if (e.state === 'drop' && e.stT < 0.6) o.warn = true; });
  assert.ok(om.drop && om.warn, 'goutte d’obscurité annoncée');
  const ma = watch('marcheur', 8, (g, e, o) => { if (e.state === 'wind') o.wind = (o.wind || 0) + DT; if (e.state === 'dash') o.dash = true; });
  assert.ok(ma.wind >= 0.69 && ma.dash, 'charge annoncée 0,7 s');
});

test('pièges : flaques corrompues (poison) et fissures du vide (obscurité)', () => {
  for (const [w, fx] of [[44, 'poison'], [54, 'dark']]) {
    const g = game(); toWave(g, w); quiet(g);
    const hz = Maps.layout(g.W.level, 640, 748).hazards[0];
    Object.assign(g.PL, { x: hz.x, alt: 0, inv: 0, onGround: true, vy: 0 }); run(g, 0.02);
    assert.equal(g.PL.maxHp - g.PL.hp, 1 + L.damageBonus(w), 'vague ' + w); assert.deepEqual(Status.list(g.PL.fx).map(f => f.id), [fx]);
  }
});

test('Trame du vide : trois phases, attaques réservées, fils annoncés et espacés, aspiration et renfort, deux rayons', () => {
  const g = game(); toWave(g, 60);
  const boss = g.W.boss, used = [new Set(), new Set(), new Set()];
  let warned = true, summoned = false;
  const watch = secs => run(g, secs, () => {
    for (const h of g.B.hz) {
      if (h.k === 'strike') { used[boss.phase].add('fils'); if (h.t < DT * 1.5 && h.tele < 0.7) warned = false; }
      if (h.k === 'orb') used[boss.phase].add('eventail'); if (h.k === 'pull') used[boss.phase].add('aspire'); if (h.k === 'beam') used[boss.phase].add('rayons');
    }
    if (g.W.enemies.some(e => e.type === 'ombre')) summoned = true;
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.equal(boss.phase, 0);
  assert.ok(used[0].has('fils') && used[0].has('eventail'), [...used[0]].join()); assert.ok(!used[0].has('aspire') && !used[0].has('rayons'), [...used[0]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(40);
  assert.ok(used[1].has('aspire') && !used[1].has('rayons'), [...used[1]].join()); assert.ok(summoned, 'Fragment d’ombre en renfort');
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
  assert.ok(used[2].has('rayons'), [...used[2]].join()); assert.ok(warned, 'chaque fil est annoncé au moins 0,7 s');
  // Rangée de fils : jamais sur le joueur au départ, toujours des trous d'au moins 160 px.
  for (let k = 0; k < 20; k++) {
    g.B.clear(); Object.assign(boss, { queue: [], next: 1, atkT: 0.01, windup: 0, last: -1 });
    let xs = []; run(g, 2, () => { g.PL.inv = 1e9; const s = g.B.hz.filter(h => h.k === 'strike'); if (s.length >= 3 && !xs.length) { xs = s.slice(1).map(h => h.x).sort((a, b) => a - b); boss.atkT = 99; } });
    assert.ok(xs.length >= 2 && xs.every((x, i) => i === 0 || x - xs[i - 1] >= 159.5), 'fils espacés : ' + xs.map(Math.round));
  }
  // Deux rayons : au sol puis en hauteur, jamais en même temps (un endroit sûr existe toujours).
  g.B.clear(); Object.assign(boss, { queue: [], next: 3, atkT: 0.01, windup: 0, last: -1 });
  let both = false, n = 0; run(g, 4, () => { g.PL.inv = 1e9; const bs = g.B.hz.filter(h => h.k === 'beam'); n = Math.max(n, bs.length); if (bs.filter(h => h.t > h.tele).length > 1) both = true; if (boss.last === 3) boss.atkT = 99; });
  assert.ok(n >= 1 && !both, 'rayons successifs');
  g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
});

test('traduction : tout ce que les deux mondes affichent a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|');
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), ...['grandglitch', 'rongeroi', 'grandreflet', 'colossevide'].map(k => L.MINIBOSSES[k].name)];
  for (const w of [41, 51]) { const o = g.LR.Worlds.forWave(w); names.push(o.level.name, o.bossLevel.name, o.name); }
  names.push('LE VIDE ASPIRE', 'Cours dans l’autre sens');
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée au bord, poses distinctes', () => {
  const LR = { Pixel };
  load('js/worlds/faille-art.js', LR);
  const poses = { glitch: ['idle0', 'idle1', 'blink'], rongeur: ['walk0', 'walk1', 'spit'], oeil: ['float0', 'float1', 'charge'], ombre: ['spin0', 'spin1', 'drop'],
    marcheur: ['walk0', 'walk1', 'wind', 'dash'], reflet: ['walk0', 'walk1', 'aim', 'shoot'], trame: ['idle0', 'idle1', 'wind', 'strike'] };
  const inks = ['#0a0410', '#d8dcf0'];
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of id === 'trame' ? [0, 1, 2] : [0]) {
      const s = LR.CorrompuArt.sprites[id](pose, phase);
      assert.ok(s.count() > 80, id + ' ' + pose + ' : ' + s.count());
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && !inks.includes(c)) cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && !inks.includes(c)) cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      seen.add(s.d.join());
    }
    assert.ok(seen.size >= 3, id + ' : poses distinctes');
  }
  assert.ok(LR.CorrompuArt.sprites === LR.NeantArt.sprites && LR.CorrompuArt.theme !== LR.NeantArt.theme, 'mêmes créatures, deux décors');
});
