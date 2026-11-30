// Fondations 4.0 : caméra, format de niveau, effets, registre des mondes, ouverture au mode Aventure.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, ROOT, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js');
const SIZES = [[640, 997], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120;

function game({ VW = 640, GY = 997, world = false, opts } = {}) {
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [] });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  let seed = 7;
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Les tables de données sont partagées : on retire le contenu d'essai de la partie précédente.
  const D = L; delete D.ENEMIES.essai; const old = D.BOSSES.findIndex(x => x.id === 'essaiboss'); if (old >= 0) D.BOSSES.splice(old, 1);
  const LR = { D, E, Maps, Build: require('../js/build.js'), Camera, Status, P: absorb({ save, game: { id: 't', stats: {} } }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [] }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/battle.js']) load(f, LR, { Math: math });
  const level = world ? require('./monde-essai.js')(LR) : null;
  const Bt = LR.Battle; Bt.start(typeof opts === 'function' ? opts(level) : opts);
  const W = Bt.get(), PL = Bt.player(); if (!W.director) W.phase = 'preview';
  return { LR, D, Bt, W, PL, level, E };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };

test('caméra : immobile quand le niveau tient dans l’écran ; sinon suit le joueur sans le perdre ni sortir du niveau', () => {
  const cam = Camera.create();
  for (const x of [0, 300, 640]) { Camera.follow(cam, x, 640, 640, 0.5, 1); assert.equal(cam.x, 0); }
  for (const target of [0, 100, 900, 1500, 2400, 50]) { // sauts brusques compris
    Camera.follow(cam, target, 640, 2400, DT, 1);
    assert.ok(cam.x >= 0 && cam.x <= 1760, 'dans le niveau : ' + cam.x);
    assert.ok(target - cam.x >= -0.01 && target - cam.x <= 640.01, 'joueur visible : ' + target);
  }
  for (let i = 0; i < 600; i++) Camera.follow(cam, 1200, 640, 2400, DT, 1);
  assert.ok(Math.abs(cam.x - (1200 - 320 + 64)) < 2, 'vue décalée vers le regard');
});

test('niveaux : les arènes d’origine et le niveau d’essai sont jouables ; un niveau fautif est refusé', () => {
  const g = game({ world: true });
  for (const [VW, GY] of SIZES) {
    for (let i = 0; i <= 8; i++) assert.deepEqual(Maps.validate(Maps.layout(i, VW, GY), VW, GY), [], `arène ${i} ${VW}x${GY}`);
    const m = Maps.layout(g.level, VW, GY);
    assert.equal(m.width, 2400); assert.deepEqual(Maps.validate(m, VW, GY), [], `essai ${VW}x${GY}`);
  }
  const bad = Maps.layout({ plats: [[0.5, 100, 'lo']], blocks: [[0.5, 80, 80]], hazards: [['lava', 0.5, 300]], start: 0.5 }, 640, 400);
  assert.ok(Maps.validate(bad, 640, 400).length >= 3);
});

test('effets : durées, un seul contrôle à la fois, immunité, pas d’enchaînement sans fin', () => {
  const s = Status.create();
  assert.ok(Status.apply(s, 'freeze'));
  for (const other of ['freeze', 'root', 'slow', 'disturb']) assert.equal(Status.apply(s, other), false, other);
  assert.ok(Status.apply(s, 'burn'), 'un effet de dégâts s’ajoute');
  const m = Status.mods(s); assert.deepEqual([m.walk, m.jump, m.dash], [false, false, false]);
  Status.step(s, 2.01, 5); assert.ok(!Status.has(s, 'freeze'));
  assert.equal(Status.apply(s, 'freeze'), false, 'immunité de 8 s');
  assert.ok(Status.apply(s, 'root'), 'un autre contrôle redevient possible');
  Status.step(s, 8.01, 5); assert.ok(Status.apply(s, 'freeze'));
  assert.equal(Status.mods(Status.create()).speed, 1);
  assert.ok(Status.apply(Status.create(), 'inconnu') === false);
});

test('effets : brûlure et poison blessent une fois à la fin, jamais le dernier PV ; chaque parade fonctionne', () => {
  for (const id of ['burn', 'poison']) {
    const s = Status.create(); Status.apply(s, id);
    assert.equal(Status.step(s, 1.5, 5), 0);
    assert.equal(Status.step(s, 2, 5), 1); assert.equal(Status.step(s, 5, 4), 0);
    Status.apply(s, id); assert.equal(Status.step(s, 4, 1), 0, 'dernier PV épargné');
  }
  const both = Status.create(); Status.apply(both, 'burn'); Status.apply(both, 'poison');
  assert.equal(Status.step(both, 4, 2), 1, 'ensemble non plus');
  const s = Status.create(), foe = {};
  Status.apply(s, 'burn'); Status.apply(s, 'poison'); Status.apply(s, 'curse', foe);
  Status.onDash(s); assert.ok(!Status.has(s, 'burn') && Status.has(s, 'poison'));
  Status.onHeal(s); assert.ok(!Status.has(s, 'poison') && Status.has(s, 'curse'));
  Status.onSourceGone(s, {}); assert.ok(Status.has(s, 'curse'));
  Status.onSourceGone(s, foe); assert.ok(!Status.has(s, 'curse'));
});

test('combat : le gel immobilise sans empêcher d’attaquer ; la perturbation alourdit sans inverser ; le sol glisse', () => {
  const moveFor = (setup, secs = 0.3) => { const g = game(); g.PL.x = 200; g.PL.inv = 0; if (setup) setup(g); g.Bt.setStick(1, 0); run(g, secs); return g; };
  const free = moveFor().PL.x - 200;
  assert.ok(free > 40, 'référence : ' + free);
  const frozen = moveFor(g => assert.ok(g.Bt.affect('freeze')));
  assert.ok(Math.abs(frozen.PL.x - 200) < 1);
  frozen.Bt.pressJump(); run(frozen, 0.1); assert.equal(frozen.PL.alt, 0, 'pas de saut');
  frozen.Bt.dash(); assert.equal(frozen.PL.dashT, 0, 'pas d’esquive');
  frozen.Bt.pressAttack(); run(frozen, 0.1); assert.ok(frozen.W.bullets.length > 0, 'l’attaque reste possible');
  const heavy = moveFor(g => g.Bt.affect('disturb')).PL.x - 200;
  assert.ok(heavy > 0 && heavy < free * 0.6, 'plus lourd, même sens : ' + heavy);
  const slow = moveFor(g => g.Bt.affect('slow')).PL.x - 200;
  assert.ok(slow > 0 && slow < free * 0.85, 'ralenti : ' + slow);
  const ice = g => { g.W.level = { slick: [[0.5, 640]] }; g.PL.fx = Status.create(); };
  assert.ok(moveFor(ice).PL.x - 200 < free * 0.6, 'démarrage glissant');
});

test('combat : esquive, soin, malédiction et protections', () => {
  const g = game(); g.PL.inv = 0;
  g.Bt.affect('burn'); g.Bt.dash(); assert.ok(!Status.has(g.PL.fx, 'burn'), 'l’esquive éteint');
  const p = game(); p.PL.inv = 1e9; p.Bt.affect('poison'); const hp = p.PL.hp; run(p, 3.2);
  assert.equal(p.PL.hp, hp - 1, 'le poison enlève 1 PV');
  const c = game(); c.PL.inv = 1e9; c.PL.hp = 2; c.Bt.affect('curse');
  c.W.drops.push({ k: 'medkit', x: c.PL.x, alt: 22, vx: 0, va: 0, t: 1 }); run(c, 0.5);
  assert.equal(c.PL.hp, 2); assert.equal(c.W.drops.length, 1, 'le soin bloqué reste au sol');
  run(c, 5); c.W.drops.forEach(d => { d.x = c.PL.x; d.alt = 22; }); run(c, 0.2); assert.equal(c.PL.hp, c.PL.maxHp, 'ramassé après la malédiction');
  const s = game(); s.W.shield = 5; assert.equal(s.Bt.affect('freeze'), false, 'le bouclier protège');
  s.W.shield = 0; s.PL.dashT = 0.1; assert.equal(s.Bt.affect('freeze'), false, 'l’esquive protège');
});

test('monde ajouté : ennemis et boss propres, sans fuite vers les vagues et les boss d’origine', () => {
  const g = game({ world: true });
  for (let wave = 1; wave <= 60; wave++) assert.ok(!g.D.waveList(wave, Math.random).includes('essai'), 'vague d’origine ' + wave);
  g.LR.P.save.stats.bosses = 50;
  for (let i = 0; i < 300; i++) assert.notEqual(g.D.pickBoss.call(null, g.LR.P.save, () => i / 300).id, 'essaiboss');
  toWave(g, 4);
  assert.equal(g.W.level.name, 'MONDE D’ESSAI'); assert.equal(g.W.mapIndex, -1);
  assert.ok(g.W.queue.length && g.W.queue.every(k => k === 'essai'), JSON.stringify([...g.W.queue]));
  toWave(g, 10);
  assert.equal(g.W.boss.def.id, 'essaiboss'); assert.equal(g.LR.B.span, 640, 'boss dans une arène d’un écran'); assert.equal(g.W.cam.x, 0);
  g.W.level = null; toWave(g, 11);
  assert.equal(g.W.mapIndex, 1, 'après le monde : arènes d’origine'); assert.equal(g.W.level, null);
});

test('monde ajouté : les déclarations incomplètes ou en conflit sont refusées', () => {
  const g = game({ world: true }), Wo = g.LR.Worlds, ok = { id: 'x', from: 11, to: 20, level: { width: 0 }, enemies: ['essai'] };
  assert.throws(() => Wo.add(Object.assign({}, ok, { from: 5 })), /vagues déjà prises/);
  assert.throws(() => Wo.add(Object.assign({}, ok, { level: { width: 2000 } })), /arène de boss/);
  assert.throws(() => Wo.add(Object.assign({}, ok, { enemies: ['fantome'] })), /ennemi inconnu/);
  assert.throws(() => Wo.enemy('skel', { def: {}, ai() {}, draw() {} }), /déjà défini/);
  assert.throws(() => g.LR.B.register('vide', {}), /boss incomplet/);
});

test('carte large : la caméra suit, les ennemis arrivent de loin sans rester coincés ni sortir du niveau', () => {
  for (const [VW, GY] of SIZES) for (const side of [1, -1]) {
    const g = game({ VW, GY, world: true }); toWave(g, 2); g.W.queue = []; g.W.phase = 'preview';
    const px = side > 0 ? 2300 : 120, e = g.Bt.spawnForTest('essai', side > 0 ? 200 : 2200);
    let reached = false;
    run(g, 30, () => {
      Object.assign(g.PL, { x: px, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 });
      assert.ok(e.x >= -40 && e.x <= 2440, 'dans le niveau : ' + e.x);
      if (Math.abs(e.x - px) < 60) reached = true;
    });
    assert.ok(reached, `coincé à ${Math.round(e.x)},${Math.round(e.alt)} (${VW}x${GY}, vers ${px})`);
    assert.ok(g.W.cam.x >= 0 && g.W.cam.x <= 2400 - VW && px - g.W.cam.x >= 0 && px - g.W.cam.x <= VW, 'joueur à l’écran');
  }
});

test('carte large : tirs et projectiles vivent loin de l’origine ; le contact applique l’effet de l’ennemi', () => {
  const g = game({ world: true }); toWave(g, 2); g.W.queue = []; g.W.phase = 'preview';
  Object.assign(g.PL, { x: 1700, facing: 1, inv: 1e9 }); run(g, 1);
  g.Bt.pressAttack(); run(g, 0.15); g.Bt.releaseAttack();
  assert.ok(g.W.bullets.some(b => b.x > 1700), 'le tir existe au-delà de la largeur de l’écran');
  g.LR.B.orb(1900, 200, 0, 0, { life: 5 }); run(g, 0.5); assert.equal(g.LR.B.hz.length, 1, 'projectile ennemi conservé');
  g.LR.B.clear(); g.PL.inv = 0; const e = g.Bt.spawnForTest('essai', g.PL.x); run(g, 0.6);
  assert.ok(Status.has(g.PL.fx, 'poison'), 'poison au contact'); assert.ok(e);
});

test('Aventure : le metteur en scène remplace les vagues ; chaque zone déclencheuse ne signale qu’une fois', () => {
  const seen = [], ticks = { n: 0 };
  const g = game({ world: true, opts: level => ({ level, director: { update: () => ticks.n++, onTrigger: id => seen.push(id) } }) });
  run(g, 3);
  assert.ok(ticks.n > 300); assert.equal(g.W.wave, 0, 'aucune vague'); assert.equal(g.W.enemies.length, 0);
  assert.ok(Math.abs(g.PL.x - 120) < 2, 'départ du niveau : ' + g.PL.x);
  const m = Maps.layout(g.level, 640, 997);
  for (const x of [m.triggers[0].x, 100, m.triggers[0].x, m.triggers[1].x]) { g.PL.x = x; g.PL.inv = 1e9; run(g, 0.05); }
  assert.deepEqual(seen, ['milieu', 'sortie']);
});

test('hors ligne : chaque script de la page est dans le cache du jeu', () => {
  const page = [...read('index.html').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]), cache = read('sw.js');
  for (const f of page) assert.ok(cache.includes(`'${f}'`), f);
});
