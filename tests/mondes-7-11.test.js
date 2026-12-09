// 4.9 : mondes 7 à 11 — Enfer ardent (61-70), Abysses (71-80), Forêt maudite (81-90), Cieux brisés (91-100, boss à 95),
// Dimension oubliée (101-150, mode EXTRÊME, boss à 125). Même banc que mondes-5-6.test.js, sur le vrai moteur.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120;
const WORLDS = [
  { id: 'enfer', from: 61, to: 70, foes: ['diablotin', 'cracheur', 'garde'], minis: { 63: 'grandiablotin', 68: 'gardeforte' }, boss: 'seigneur', bossWave: 70, name: 'ENFER ARDENT', arena: 'LA FORTERESSE', skin: 'cendres' },
  { id: 'abysses', from: 71, to: 80, foes: ['meduse', 'requin', 'baudroie'], minis: { 73: 'reinemeduse', 78: 'grandrequin' }, boss: 'leviathan', bossWave: 80, name: 'LES ABYSSES', arena: 'LA FOSSE', skin: 'maree' },
  { id: 'maudite', from: 81, to: 90, foes: ['ronce', 'sylvain', 'spore'], minis: { 83: 'grandronce', 88: 'grandsylvain' }, boss: 'arbremere', bossWave: 90, name: 'FORÊT MAUDITE', arena: 'LA CLAIRIÈRE NOIRE', skin: 'seve' },
  { id: 'cieux', from: 91, to: 100, foes: ['harpie', 'sentinelle', 'griffon'], minis: { 93: 'grandeharpie', 98: 'grandgriffon' }, boss: 'archonte', bossWave: 95, name: 'CIEUX BRISÉS', arena: 'LE SANCTUAIRE', skin: 'seraphin' },
  { id: 'oubliee', from: 101, to: 150, foes: ['fragment', 'rodeur', 'prisme'], minis: { 113: 'grandfragment', 137: 'grandrodeur' }, boss: 'oublie', bossWave: 125, name: 'DIMENSION OUBLIÉE', arena: 'LE POINT ZÉRO', skin: 'oubli' },
];
const FOES = WORLDS.flatMap(w => w.foes), worldOf = t => WORLDS.find(w => w.foes.includes(t));
const waveOf = t => ({ enfer: 64, abysses: 74, maudite: 84, cieux: 94, oubliee: 103 })[worldOf(t).id];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);
const FILES = ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js',
  'js/worlds/enfer.js', 'js/worlds/abysses.js', 'js/worlds/maudite.js', 'js/worlds/cieux.js', 'js/worlds/oubliee.js', 'js/battle.js'];
const ARTS = ['ForetArt', 'VolcanArt', 'GlaceArt', 'CorrompuArt', 'NeantArt', 'ManoirArt', 'EnferArt', 'AbyssesArt', 'MauditeArt', 'CieuxArt', 'OublieeArt'];

function game({ VW = 640, GY = 748, seed = 7 } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel,
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  for (const a of ARTS) LR[a] = absorb({ S: 1.6 });
  for (const f of FILES) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B, save };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

test('carte des mondes : 1 à 11 sans trou ni chevauchement, cycles renforcés seulement après la vague 150', () => {
  const F = game().LR.Worlds;
  assert.equal(F.forWave(60).id, 'neant');
  for (const w of WORLDS) { assert.equal(F.forWave(w.from).id, w.id); assert.equal(F.forWave(w.to).id, w.id); }
  for (let wave = 1; wave <= 150; wave++) assert.ok(F.forWave(wave) && !F.forWave(wave).cycle, 'vague ' + wave + ' : monde propre');
  assert.equal(F.forWave(151).id, 'foret'); assert.equal(F.forWave(151).cycle, 1, 'après la vague 150 : les mondes reviennent en cycle');
  assert.equal(F.list().length, 11);
  for (const w of WORLDS) for (const [VW, GY] of SIZES) {
    const world = F.forWave(w.from), m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2400, VW)); assert.equal(boss.width, VW);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `${w.id} ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `arène ${w.id} ${VW}x${GY}`);
  }
});

test('vagues : ennemis propres à chaque monde, mini-boss, boss du monde ; Roi du Néant à 100 et boss EXTRÊME pairs inchangés', () => {
  const g = game();
  for (const w of WORLDS) for (let wave = w.from; wave <= Math.min(w.to, w.from + 19); wave++) {
    if (wave % 5 === 0 || L.XD.isBossWave(wave) || wave === w.bossWave) continue;
    toWave(g, wave);
    assert.ok(g.W.queue.length > 0 && g.W.queue.every(t => w.foes.includes(t)), `vague ${wave} : ${g.W.queue}`);
    assert.equal(g.W.level.name, w.name, 'vague ' + wave);
  }
  for (const w of WORLDS) for (const [wave, mini] of Object.entries(w.minis)) { const m = game(); toWave(m, +wave); assert.equal(m.W.enemies[0].mini, mini, 'vague ' + wave); }
  for (const w of WORLDS) {
    const b = game(); toWave(b, w.bossWave);
    assert.equal(b.W.boss && b.W.boss.id, w.boss, 'boss du monde à la vague ' + w.bossWave); assert.ok(!b.W.boss.lesser);
    assert.equal(b.W.level.name, w.arena);
  }
  const roi = game(); toWave(roi, 100); assert.equal(roi.W.phase, 'cine', 'vague 100 : cinématique du Roi du Néant, comme avant');
  const x = game(); toWave(x, 124); assert.equal(x.W.phase, 'cine'); assert.ok(x.W.cine.ev.boss.startsWith('x_'), 'vague 124 : boss EXTRÊME');
  const last = game(); toWave(last, 150); assert.ok(last.W.cine.ev.boss.startsWith('x_'), 'vague 150 : finale EXTRÊME inchangée');
  const r = game(); toWave(r, 127); assert.ok(r.W.ruleIds.length > 0 && r.W.queue.every(t => WORLDS[4].foes.includes(t)), 'vague impaire de l’EXTRÊME : règle + ennemis du monde 11');
  // Le multiplicateur de vague est plafonné (12) dès la vague 46 : au-delà, la difficulté vient des PV de base de chaque monde et des boss.
  assert.equal(L.enemyScale(46), 12); assert.equal(L.enemyScale(95), L.enemyScale(65));
  const avg = ids => ids.reduce((a, t) => a + L.ENEMIES[t].hp, 0) / ids.length, steps = [avg(['ombre', 'marcheur', 'reflet']), ...WORLDS.map(w => avg(w.foes))];
  assert.ok(steps.every((v, i) => i === 0 || v > steps[i - 1]), 'PV moyens croissants du monde 6 au monde 11 : ' + steps.map(Math.round));
  const bosses = WORLDS.map(w => L.byId(L.BOSSES, w.boss)); assert.ok(bosses.every((b, i) => i === 0 || (b.hp > bosses[i - 1].hp && b.coins > bosses[i - 1].coins)), 'boss de plus en plus forts et mieux payés');
  const g125 = game(); toWave(g125, 125); assert.strictEqual(g125.LR.E.music.world, g125.LR.Worlds.forWave(125).music, 'L’Oublié a sa musique pendant son combat');
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur une plateforme', () => {
  for (const [VW, GY] of [SIZES[0], SIZES[3]]) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(waveOf(type)).level, VW, GY);
    for (const spot of [{ x: 700, alt: 0 }, m.platforms[1]]) {
      const g = game({ VW, GY }); toWave(g, waveOf(type)); quiet(g);
      Object.assign(g.PL, { x: spot.x, alt: spot.alt ? spot.alt + 3 : 0, vy: -10, onGround: !spot.alt, plat: null, inv: 1e9 });
      run(g, 0.5, () => { g.PL.x = spot.x; });
      const plat = g.PL.plat, hold = { x: spot.x, alt: plat ? plat.alt : 0, onGround: true, plat };
      const e = g.Bt.spawnForTest(type, Math.min(m.width - 30, spot.x + 420));
      let hit = false;
      run(g, 25, () => { assert.ok(Number.isFinite(e.x) && Number.isFinite(e.alt), `${type} : position invalide (${e.state})`); if (g.PL.hp < 50) hit = true; Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, inv: hit ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, hurtT: 0 }); g.PL.fx = Status.create(); });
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
      if (Math.abs(e.x - to) < 300) reached = true;
    });
    assert.ok(reached, `${type} coincé à ${Math.round(e.x)},${Math.round(e.alt)} (${from} → ${to})`);
  }
});

test('attaques des ennemis : toujours annoncées avant de frapper', () => {
  const watch = (type, secs, look) => {
    const g = game(); toWave(g, waveOf(type)); quiet(g);
    Object.assign(g.PL, { x: 600, alt: 0, onGround: true, plat: null, inv: 1e9 });
    const e = g.Bt.spawnForTest(type, 760); const out = {};
    run(g, secs, () => { Object.assign(g.PL, { x: 600, alt: 0, vx: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 }); look(g, e, out); });
    return out;
  };
  const state = (type, st, min) => { const o = watch(type, 10, (g, e, o) => { if (e.state === st) o.t = Math.max(o.t || 0, e.stT); }); assert.ok(o.t >= min - DT - 1e-9, `${type} : ${st} ${o.t}`); };
  state('diablotin', 'aim', 0.6); state('garde', 'wind', 0.7); state('requin', 'wind', 0.6); state('baudroie', 'aim', 0.9); state('sylvain', 'squat', 0.5);
  state('harpie', 'mark', 0.5); state('griffon', 'wind', 0.7); state('fragment', 'blink', 0.6); state('prisme', 'charge', 0.8);
  const hz = (type, test, msg) => { const o = watch(type, 10, (g, e, o) => { for (const h of g.B.hz) if (test(h)) o.ok = true; }); assert.ok(o.ok, type + ' : ' + msg); };
  hz('cracheur', h => h.k === 'zone' && h.tele >= 0.9, 'lave annoncée 0,9 s');
  hz('meduse', h => h.k === 'zone' && h.tele >= 0.8, 'onde annoncée 0,8 s');
  hz('ronce', h => h.k === 'strike' && h.tele >= 0.8 && h.fx === 'root', 'épines annoncées 0,8 s (enraciné)');
  hz('spore', h => h.k === 'zone' && h.fx === 'poison' && h.tele >= 0.7, 'nuage annoncé 0,7 s');
  hz('sentinelle', h => h.k === 'strike' && h.tele >= 0.9, 'foudre annoncée 0,9 s');
  hz('rodeur', h => h.k === 'pull', 'vortex');
});

test('pièges : lave (brûlure), courant (ralenti), marais (poison), faille du ciel (gel), vide (obscurité)', () => {
  for (const [w, fx] of [[64, 'burn'], [74, 'slow'], [84, 'poison'], [94, 'freeze'], [103, 'dark']]) {
    const g = game(); toWave(g, w); quiet(g);
    const hz = Maps.layout(g.W.level, 640, 748).hazards[0];
    Object.assign(g.PL, { x: hz.x, alt: 0, inv: 0, onGround: true, vy: 0 }); run(g, 0.02);
    assert.ok(g.PL.maxHp - g.PL.hp >= 1, 'vague ' + w); assert.deepEqual(Status.list(g.PL.fx).map(f => f.id), [fx], 'vague ' + w);
  }
});

test('boss des mondes 7 à 11 : trois phases, attaques réservées aux phases 2 et 3, renforts, victoire', () => {
  for (const w of WORLDS) {
    const g = game(); toWave(g, w.bossWave);
    const boss = g.W.boss, used = [new Set(), new Set(), new Set()];
    const watch = secs => run(g, secs, () => { if (boss.last >= 0) used[boss.phase].add(boss.last); g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0; });
    watch(30); assert.equal(boss.phase, 0, w.boss);
    assert.ok([...used[0]].every(k => k < 2) && used[0].size === 2, `${w.boss} phase 1 : ${[...used[0]]}`);
    g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(45);
    assert.ok(used[1].has(2) && !used[1].has(3), `${w.boss} phase 2 : ${[...used[1]]}`);
    g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
    assert.ok(used[2].has(3), `${w.boss} phase 3 : ${[...used[2]]}`);
    g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
  }
});

test('récompense unique : premier boss vaincu = skin exclusif garanti ; victoires gardées dans la sauvegarde', () => {
  for (const w of WORLDS) {
    const s = L.freshSave(), def = L.byId(L.BOSSES, w.boss), bundle = L.bossReward(def, s, 0, w.bossWave);
    assert.equal(bundle.skin, w.skin); const sk = L.byId(L.SKINS, w.skin); assert.ok(sk && sk.boss === w.boss && !sk.price, 'skin exclusif ' + w.skin);
    L.grant(s, bundle, 'b:' + w.boss, () => 0.9); assert.ok(s.skins.includes(w.skin));
    s.bosses[w.boss] = { kills: 1, seen: 2 }; assert.ok(!L.bossReward(def, s, 0, w.bossWave).skin, 'une seule fois');
    assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses[w.boss], { kills: 1, seen: 2 }, 'victoires gardées');
    assert.ok(L.sanitize(JSON.parse(JSON.stringify(s))).skins.includes(w.skin), 'skin gardé');
  }
  const old = L.freshSave(); old.bestWave = 60; old.bosses.trame = { kills: 2, seen: 3 };
  const after = L.sanitize(JSON.parse(JSON.stringify(old)));
  assert.equal(after.bestWave, 60); assert.deepEqual(after.bosses.trame, { kills: 2, seen: 3 }, 'sauvegarde 4.8 avec les mondes 1 à 6 : rien de perdu');
});

test('traduction : tout ce que les cinq mondes affichent a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js'), has = s => T.includes('\n' + s + '|') || T.includes('`' + s + '|');
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), ...WORLDS.flatMap(w => Object.values(w.minis).map(k => L.MINIBOSSES[k].name))];
  for (const w of WORLDS) { const o = g.LR.Worlds.forWave(w.from); names.push(o.level.name, o.bossLevel.name, o.name); const b = L.byId(L.BOSSES, w.boss); names.push(b.name, b.title, b.lore); const sk = L.byId(L.SKINS, w.skin); names.push(sk.name, sk.style); }
  names.push('LA LAVE MONTE', 'Saute au bon moment', 'CHARGE DE CENDRES', 'Saute par-dessus', 'TOURBILLON', 'Nage dans l’autre sens', 'MUR D’ÉPINES', 'Reste au sol', 'LA FORÊT SE VENGE', 'Change de côté',
    'BOURRASQUE', 'Résiste au vent', 'JUGEMENT', 'Écarte-toi du point d’impact', 'SINGULARITÉ', 'Cours dans l’autre sens', 'DIMENSION RENVERSÉE', 'Saute, puis reste au sol');
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée, et les poses diffèrent', () => {
  const LR = { Pixel };
  load('js/worlds/confins-art.js', LR);
  const poses = { diablotin: ['fly0', 'fly1', 'dive'], cracheur: ['walk0', 'walk1', 'spit'], garde: ['walk0', 'walk1', 'bash'], meduse: ['float0', 'float1', 'pulse'], requin: ['swim0', 'swim1', 'wind', 'dash'],
    baudroie: ['walk0', 'walk1', 'lure', 'shoot'], ronce: ['idle0', 'idle1', 'burrow'], sylvain: ['walk0', 'walk1', 'leap'], spore: ['float0', 'float1', 'drop'], harpie: ['fly0', 'fly1', 'dive'],
    sentinelle: ['idle0', 'idle1', 'cast'], griffon: ['walk0', 'walk1', 'wind', 'dash'], fragment: ['spin0', 'spin1', 'blink'], rodeur: ['walk0', 'walk1', 'pull'], prisme: ['float0', 'float1', 'charge'] };
  for (const b of ['seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie']) poses[b] = ['idle0', 'idle1', 'wind', 'strike'];
  const inks = Object.values(LR.ConfinsArt.INK);
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of list.includes('strike') && list.length === 4 && !['requin', 'griffon', 'baudroie'].includes(id) ? [0, 1, 2] : [0]) {
      const s = LR.ConfinsArt.sprites[id](pose, phase);
      assert.ok(s.count() > 80, id + ' ' + pose + ' : ' + s.count());
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && !inks.includes(c)) cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && !inks.includes(c)) cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      if (phase === 0) seen.add(s.d.join());
    }
    assert.equal(seen.size, list.length, id + ' : poses distinctes');
  }
  for (const b of ['seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie']) assert.notEqual(LR.ConfinsArt.sprites[b]('idle0', 0).d.join(), LR.ConfinsArt.sprites[b]('idle0', 2).d.join(), b + ' change avec la phase');
  for (const k of ['EnferArt', 'AbyssesArt', 'MauditeArt', 'CieuxArt', 'OublieeArt']) for (const f of ['backdrop', 'front', 'platform', 'block', 'hazard', 'draw']) assert.equal(typeof LR[k][f], 'function', k + '.' + f);
});

test('page : les cinq mondes sont chargés, gardés hors ligne, dans le bon ordre', () => {
  const html = read('index.html'), sw = read('sw.js');
  const order = ['worlds/neant.js', 'worlds/confins-art.js', 'worlds/enfer.js', 'worlds/abysses.js', 'worlds/maudite.js', 'worlds/cieux.js', 'worlds/oubliee.js', 'js/battle.js'].map(f => html.indexOf(f));
  assert.ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), 'ordre de chargement ' + order);
  for (const f of ['confins-art', 'enfer', 'abysses', 'maudite', 'cieux', 'oubliee']) assert.ok(sw.includes(`'js/worlds/${f}.js'`), f + ' hors ligne');
});
