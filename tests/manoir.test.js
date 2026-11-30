// Manoir des Ombres (4.0, phase 4) : monde 4, vagues 31 à 40. Les vrais fichiers du monde, avec le vrai moteur de combat.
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
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

const shot = (g, x, a, vx) => g.W.bullets.push({ x, a, vx, va: 0, dmg: 100, pierce: 0, splash: 0, life: 1, hit: new Set(), t: 0 });

test('carte : large, jouable sur tous les écrans, arène du Roi d’un seul écran ; vagues 31 à 40', () => {
  const g = game(), world = g.LR.Worlds.forWave(31);
  assert.equal(world.id, 'manoir'); assert.equal(g.LR.Worlds.forWave(40).id, 'manoir'); assert.equal(g.LR.Worlds.forWave(30).id, 'glace'); assert.equal(g.LR.Worlds.forWave(41).id, 'foret', 'après le Manoir : les mondes reviennent en cycle');
  for (const [VW, GY] of SIZES) {
    const m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2400, VW)); assert.equal(boss.width, VW);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `manoir ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `trône ${VW}x${GY}`);
  }
});

test('vagues 31 à 39 : seuls les ennemis du Manoir ; mini-boss aux vagues 33 et 38 ; Roi des ombres à la vague 40', () => {
  const g = game();
  for (let wave = 31; wave <= 39; wave++) {
    if (wave === 35) continue;
    toWave(g, wave);
    assert.ok(g.W.queue.length > 0 && g.W.queue.every(t => FOES.includes(t)), `vague ${wave} : ${g.W.queue}`);
    assert.equal(g.W.level.name, 'MANOIR DES OMBRES');
  }
  toWave(g, 33); assert.equal(g.W.enemies[0].mini, 'majordome'); toWave(g, 38); assert.equal(g.W.enemies[0].mini, 'chevalier');
  const b = game(); toWave(b, 40); assert.equal(b.W.boss.id, 'roiombres'); assert.ok(!b.W.boss.lesser); assert.equal(b.W.level.name, 'SALLE DU TRÔNE');
  const o = game(); toWave(o, 35); assert.ok(o.W.boss.lesser && o.W.boss.id !== 'roiombres');
  const s = L.freshSave(); s.bosses.roiombres = { kills: 1, seen: 2 };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses.roiombres, { kills: 1, seen: 2 });
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur une plateforme, sur tous les écrans', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(31).level, VW, GY);
    for (const spot of [{ x: 700, alt: 0 }, m.platforms[1], m.platforms[4]]) {
      const g = game({ VW, GY }); toWave(g, 34); quiet(g);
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
    const g = game(); toWave(g, 34); quiet(g);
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

test('effets : perturbation du Spectre-valet, malédiction puis ombre du Chandelier ; Armure et Gargouille sans effet', () => {
  for (const [type, effects] of [['valet', ['disturb']], ['chandelier', ['curse', 'dark']], ['armure', []], ['gargouille', []]]) {
    const g = game(); toWave(g, 34); quiet(g); g.Bt.spawnForTest(type, 900);
    const got = new Set(); let hurt = false;
    run(g, 30, () => { for (const f of Status.list(g.PL.fx)) got.add(f.id); if (g.PL.hp < 50) hurt = true; Object.assign(g.PL, { x: 700, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50 }); });
    assert.ok(hurt, type + ' blesse');
    assert.deepEqual([...got].sort(), effects.slice().sort(), type + ' : ' + [...got]);
  }
});

test('malédiction : éliminer le Chandelier qui l’a lancée la lève aussitôt', () => {
  const g = game(); toWave(g, 34); quiet(g);
  const e = g.Bt.spawnForTest('chandelier', 900);
  run(g, 20, () => { Object.assign(g.PL, { x: 700, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50 }); if (Status.has(g.PL.fx, 'curse')) e.hp = 0.5; });
  assert.ok(e.dead || e.hp <= 0.5);
  if (!e.dead) { shot(g, e.x - 30, e.alt + 20, 900); run(g, 0.1); }
  assert.ok(e.dead, 'chandelier éliminé'); assert.ok(!Status.has(g.PL.fx, 'curse'), 'malédiction levée');
});

test('Armure hantée : de face −60 % (bouclier), dans le dos dégâts complets, se retourne en 0,9 s ; Gargouille en pierre −75 %', () => {
  const g = game(); toWave(g, 34); quiet(g);
  const e = g.Bt.spawnForTest('armure', 640); Object.assign(g.PL, { x: 400, inv: 1e9 }); run(g, 0.3);
  assert.equal(e.facing, -1, 'tournée vers le joueur');
  let hp = e.hp; shot(g, e.x - 30, e.alt + 20, 900); run(g, 0.05); assert.ok(Math.abs(hp - e.hp - 40) < 0.5, 'de face : ' + (hp - e.hp));
  hp = e.hp; shot(g, e.x + 30, e.alt + 20, -900); run(g, 0.05); assert.ok(Math.abs(hp - e.hp - 100) < 0.5, 'de dos : ' + (hp - e.hp));
  // Le joueur passe derrière elle : elle reste dos tourné 0,9 s avant de se retourner.
  Object.assign(e, { state: 'move', lungeT: 99 }); g.PL.x = e.x + 150; run(g, 0.5);
  assert.equal(e.facing, -1, 'encore dos tourné après 0,5 s'); run(g, 0.6); assert.equal(e.facing, 1, 'retournée après 0,9 s');
  const k = game(); toWave(k, 34); quiet(k);
  const gar = k.Bt.spawnForTest('gargouille', 500); Object.assign(k.PL, { x: 400, inv: 1e9 }); Object.assign(gar, { state: 'stone', stT: 0, alt: 200 }); run(k, DT);
  hp = gar.hp; shot(k, gar.x - 30, gar.alt, 900); run(k, 0.05); assert.ok(Math.abs(hp - gar.hp - 25) < 0.5, 'pierre : ' + (hp - gar.hp));
});

test('pièges : plancher maudit, lustres qui tombent seulement après l’alerte', () => {
  const at = (kind, t, alt = 0) => {
    const g = game(); toWave(g, 34); quiet(g); g.W.t = t;
    const hz = Maps.layout(g.W.level, 640, 748).hazards.find(h => h.kind === kind);
    Object.assign(g.PL, { x: hz.x, alt, inv: 0, onGround: !alt, vy: 0 }); run(g, 0.02);
    return { hp: g.PL.maxHp - g.PL.hp, fx: Status.list(g.PL.fx).map(f => f.id) };
  };
  const hit = 1 + L.damageBonus(34);
  assert.deepEqual(at('lava', 0), { hp: hit, fx: ['curse'] });
  assert.deepEqual(at('chandelier', 0.5), { hp: 0, fx: [] }, 'au repos');
  assert.deepEqual(at('chandelier', 3.3), { hp: hit, fx: [] }, 'chute');
});

test('Roi des ombres : trois phases, attaques réservées, extinction de 6 s, renfort, trône brisé toujours franchissable', () => {
  const g = game(); toWave(g, 40);
  const boss = g.W.boss, used = [new Set(), new Set(), new Set()], seen = new WeakSet();
  let warned = true, summoned = false, cursed = false, darkFor = 0;
  const watch = secs => run(g, secs, () => {
    const strikes = g.B.hz.filter(h => h.k === 'strike');
    for (const h of strikes) { used[boss.phase].add('piliers'); if (h.t < DT * 1.5 && h.tele < 0.7) warned = false; }
    if (strikes.filter(h => h.t < 0.05).length >= 3) used[boss.phase].add('trone');
    for (const h of g.B.hz) if (h.skin === 'wisp' && !seen.has(h)) { seen.add(h); used[boss.phase].add('lames'); }
    if (boss.dark) { used[boss.phase].add('extinction'); darkFor += DT; }
    if (g.W.enemies.some(e => e.type === 'valet')) summoned = true;
    if (Status.has(g.PL.fx, 'curse')) cursed = true;
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.equal(boss.phase, 0);
  assert.ok(used[0].has('piliers') && used[0].has('lames'), [...used[0]].join()); assert.ok(!used[0].has('extinction') && !used[0].has('trone'), [...used[0]].join());
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(40);
  assert.ok(used[1].has('extinction') && !used[1].has('trone'), [...used[1]].join()); assert.ok(summoned, 'Spectre-valet en renfort');
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
  assert.ok(used[2].has('trone'), [...used[2]].join());
  assert.ok(warned, 'chaque pilier est annoncé au moins 0,7 s'); assert.ok(cursed, 'lames maudites en phase 2');
  // L'extinction se termine : la lumière revient après 6 s.
  g.B.clear(); Object.assign(boss, { queue: [], next: 2, atkT: 0.01, windup: 0, last: -1, dark: false });
  let on = 0; run(g, 12, () => { g.PL.inv = 1e9; if (boss.dark) on += DT; if (boss.last === 2) boss.atkT = 99; });
  assert.ok(on > 5.5 && on < 6.6 && !boss.dark, 'noir pendant ' + on.toFixed(2) + ' s');
  // Trône brisé : il reste toujours des trous entre les piliers.
  for (let k = 0; k < 20; k++) {
    g.B.clear(); Object.assign(boss, { queue: [], next: 3, atkT: 0.01, windup: 0, last: -1 });
    let xs = []; run(g, 1.5, () => { g.PL.inv = 1e9; const s = g.B.hz.filter(h => h.k === 'strike'); if (s.length >= 3 && !xs.length) { xs = s.map(h => h.x).sort((a, b) => a - b); boss.atkT = 99; } });
    assert.ok(xs.length >= 3 && xs.every((x, i) => i === 0 || x - xs[i - 1] >= 160), 'piliers espacés : ' + xs.map(Math.round));
  }
  g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
});

test('traduction : tout ce que le Manoir affiche a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|');
  const w = g.LR.Worlds.forWave(31);
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), L.MINIBOSSES.majordome.name, L.MINIBOSSES.chevalier.name, w.level.name, w.bossLevel.name, w.name, 'EXTINCTION', 'Les lumières s’éteignent'];
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée au bord, et les poses diffèrent', () => {
  const LR = { Pixel };
  load('js/worlds/manoir-art.js', LR);
  const poses = { valet: ['float0', 'float1', 'fade', 'slap'], armure: ['walk0', 'walk1', 'wind', 'charge'], gargouille: ['stone', 'fly0', 'fly1', 'dive'], chandelier: ['walk0', 'walk1', 'cast'], roi: ['idle0', 'idle1', 'wind', 'strike'] };
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of id === 'roi' ? [0, 1, 2] : [0]) {
      const s = LR.ManoirArt.sprites[id](pose, phase);
      assert.ok(s.count() > 80, id + ' ' + pose + ' : ' + s.count());
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && c !== '#0c0612') cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && c !== '#0c0612') cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      seen.add(s.d.join());
    }
    assert.ok(seen.size >= 3, id + ' : poses distinctes');
  }
});
