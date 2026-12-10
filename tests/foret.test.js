// Forêt des Murmures (4.0, lot 2) : carte, ennemis, effets, Gardien des Racines, calendrier des boss.
// Le monde chargé est le vrai (js/worlds/foret.js), avec le vrai moteur de combat et les vrais projectiles.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const SIZES = [[480, 748], [480, 270], [975, 420], [1400, 700]], DT = 1 / 120, FOES = ['ronceux', 'loupmousse', 'sporeur', 'guepe'];
const BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, seed = 7 } = {}) {
  // Les tables sont partagées entre les parties du test : on retire ce que la Forêt y ajoute avant de la recharger.
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const banners = [];
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }),
    UI: absorb({ banner: (a, b) => banners.push([a, b]) }), G: absorb({ mods, boost: L.newBoost(), slots: [] }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', 'js/worlds/foret.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B, banners };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const toWave = (g, wave) => { Object.assign(g.W, { wave: wave - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); };
const quiet = g => { g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };

test('carte : large, jouable sur tous les écrans, arène de boss d’un seul écran', () => {
  const g = game(), world = g.LR.Worlds.forWave(1);
  assert.equal(world.id, 'foret'); assert.equal(g.LR.Worlds.forWave(10).id, 'foret'); assert.equal(g.LR.Worlds.forWave(11), null);
  for (const [VW, GY] of SIZES) {
    const m = Maps.layout(world.level, VW, GY), boss = Maps.layout(world.bossLevel, VW, GY);
    assert.equal(m.width, Math.max(2300, VW)); assert.equal(boss.width, VW);
    assert.deepEqual(Maps.validate(m, VW, GY), [], `forêt ${VW}x${GY}`);
    assert.deepEqual(Maps.validate(boss, VW, GY), [], `clairière ${VW}x${GY}`);
  }
});

test('vagues 1 à 10 : seuls les ennemis de la forêt arrivent, introduits peu à peu', () => {
  const g = game();
  for (const wave of [1, 2, 3, 4, 6, 7, 8, 9]) {
    for (let k = 0; k < 20; k++) {
      const list = L.waveList(wave, Math.random, FOES);
      assert.ok(list.length && list.every(t => FOES.includes(t) && L.ENEMIES[t].from <= wave), `vague ${wave} : ${list}`);
    }
    toWave(g, wave);
    assert.ok(g.W.queue.every(t => FOES.includes(t)));
    assert.equal(g.W.level.name, 'FORÊT DES MURMURES');
  }
  toWave(g, 3); assert.equal(g.W.enemies[0].mini, 'roncier'); toWave(g, 8); assert.equal(g.W.enemies[0].mini, 'meneur');
  toWave(g, 11); assert.equal(g.W.level, null, 'après la forêt : arènes d’origine'); assert.ok(g.W.queue.every(t => !FOES.includes(t)));
});

test('calendrier : Gardien à la vague 10 ; boss d’origine en mini-boss aux vagues 5, 15, 25, 35', () => {
  for (const wave of [5, 15, 25, 35]) {
    const g = game(); toWave(g, wave);
    assert.ok(g.W.boss.lesser, 'vague ' + wave); assert.notEqual(g.W.boss.id, 'racines');
    const full = g.B.create(g.W.boss.def, 'battle', L.battleBossScale(L.bossEncounters(wave, g.W.bossCount), 1, wave), 1); // 4.9 : même rencontre qu'un boss entier à cette vague
    assert.ok(g.W.boss.maxHp < full.maxHp * 0.6, 'moins de PV'); assert.ok(g.W.boss.aggr < 1, 'attaques moins rapprochées');
  }
  const g = game(); toWave(g, 10);
  assert.equal(g.W.boss.id, 'racines'); assert.ok(!g.W.boss.lesser);
  for (const wave of [20, 30, 40]) { const o = game(); toWave(o, wave); assert.ok(!o.W.boss.lesser && o.W.boss.id !== 'racines', 'boss complet vague ' + wave); }
});

test('sauvegarde : la victoire contre le Gardien est conservée même avant le chargement du monde', () => {
  const s = L.freshSave(); s.bosses.racines = { kills: 2, seen: 3 };
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).bosses.racines, { kills: 2, seen: 3 });
  for (let i = 0; i < 200; i++) { s.stats.bosses = 50; assert.notEqual(L.pickBoss(s, () => i / 200).id, 'racines', 'jamais tiré au sort'); }
});

test('ennemis : chacun finit par toucher le joueur, au sol comme sur chaque plateforme, sur tous les écrans', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) {
    const probe = game({ VW, GY }), m = Maps.layout(probe.LR.Worlds.forWave(1).level, VW, GY);
    const spots = [{ x: 700, alt: 0 }, ...[1, 2, 3, 6].map(i => m.platforms[i])];
    for (const spot of spots) {
      const g = game({ VW, GY }); toWave(g, 4); quiet(g);
      const live = spot.alt ? g.LR.Battle && Maps.layout(g.W.level, VW, GY).platforms.find(p => p.x === spot.x && p.alt === spot.alt) : null;
      // La plateforme réelle de la partie : on y fait atterrir le joueur.
      Object.assign(g.PL, { x: spot.x, alt: spot.alt ? spot.alt + 3 : 0, vy: -10, onGround: !spot.alt, plat: null, inv: 1e9 });
      run(g, 0.5, () => { g.PL.x = spot.x; });
      const plat = g.PL.plat, hold = { x: spot.x, alt: plat ? plat.alt : 0, onGround: true, plat };
      if (spot.alt) assert.ok(plat, `atterrissage ${Math.round(spot.x)},${Math.round(spot.alt)}`);
      const e = g.Bt.spawnForTest(type, Math.min(m.width - 30, spot.x + 420));
      let hit = false;
      run(g, 25, () => { if (g.PL.hp < 50) hit = true; Object.assign(g.PL, hold, { vx: 0, vy: 0, hp: 50, maxHp: 50, inv: hit ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, hurtT: 0 }); });
      assert.ok(hit, `${type} n’atteint pas (${Math.round(spot.x)},${Math.round(spot.alt)}) en ${VW}x${GY} : il est en ${Math.round(e.x)},${Math.round(e.alt)} ${e.state}`);
      void live;
    }
  }
});

test('ennemis : ils traversent toute la carte sans rester coincés ni en sortir', () => {
  for (const type of FOES) for (const [from, to] of [[40, 2260], [2260, 40]]) {
    const g = game(); toWave(g, 4); quiet(g);
    const e = g.Bt.spawnForTest(type, from);
    let reached = false;
    run(g, 60, () => {
      Object.assign(g.PL, { x: to, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, inv: 1e9 });
      assert.ok(e.x >= -40 && e.x <= 2340 && e.alt >= 0, type + ' sorti : ' + e.x);
      if (Math.abs(e.x - to) < (type === 'sporeur' ? 380 : 170)) reached = true;
    });
    assert.ok(reached, `${type} coincé à ${Math.round(e.x)},${Math.round(e.alt)} (${from} → ${to})`);
  }
});

test('effets : poison des spores, enracinement du roulé-boulé, ralentissement du dard ; le contact simple n’en donne pas', () => {
  const seen = {};
  for (const [type, effect] of [['sporeur', 'poison'], ['ronceux', 'root'], ['guepe', 'slow'], ['loupmousse', null]]) {
    const g = game(); toWave(g, 4); quiet(g); g.Bt.spawnForTest(type, 900);
    const got = new Set();
    run(g, 20, () => { for (const f of Status.list(g.PL.fx)) got.add(f.id); Object.assign(g.PL, { x: 700, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50 }); });
    seen[type] = [...got];
    assert.deepEqual([...got], effect ? [effect] : [], type + ' : ' + [...got]);
  }
  const g = game(); toWave(g, 4); quiet(g);
  const e = g.Bt.spawnForTest('ronceux', 700); Object.assign(g.PL, { x: 700, inv: 0 }); e.rollT = 99; run(g, 0.5);
  assert.ok(!Status.has(g.PL.fx, 'root'), 'toucher un ronceux au repos n’enracine pas');
});

test('pièges et champignon : ronces et spores appliquent leur effet ; le champignon propulse sans tenir le saut', () => {
  const at = (kind, t) => {
    const g = game(); toWave(g, 2); quiet(g); g.W.t = t;
    const hz = Maps.layout(g.W.level, 640, 748).hazards.find(h => h.kind === kind);
    Object.assign(g.PL, { x: hz.x, alt: 0, inv: 0 }); run(g, 0.05);
    return { hp: g.PL.maxHp - g.PL.hp, fx: Status.list(g.PL.fx).map(f => f.id) };
  };
  assert.deepEqual(at('bramble', 0), { hp: 1, fx: ['slow'] });
  assert.deepEqual(at('spore', 0.5), { hp: 0, fx: [] }, 'gousse au repos');
  assert.deepEqual(at('spore', 3.3), { hp: 1, fx: ['poison'] });
  const g = game(); toWave(g, 2); quiet(g);
  const b = Maps.layout(g.W.level, 640, 748).bounce[0];
  Object.assign(g.PL, { x: b.x, alt: b.alt + 4, vy: -20, onGround: false, plat: null, inv: 1e9, air: 0 });
  let top = 0; run(g, 0.7, () => { g.PL.x = b.x; top = Math.max(top, g.PL.alt); });
  assert.ok(top > 200, 'hauteur du rebond : ' + Math.round(top)); assert.ok(g.PL.air >= 1, 'sauts en l’air rendus');
});

test('Gardien des Racines : trois phases, attaques réservées, racines annoncées, appel de renforts, récompense', () => {
  const g = game(); toWave(g, 10);
  const boss = g.W.boss; assert.equal(boss.maxHp > 1000, true);
  const used = [new Set(), new Set(), new Set()];
  let warned = true, rooted = false, summoned = false, poisoned = false;
  const watch = secs => run(g, secs, () => {
    for (const h of g.B.hz) { if (h.k === 'strike' && h.t < DT * 1.5 && h.tele < 0.7) warned = false; if (h.k === 'strike') used[boss.phase].add('racines'); if (h.skin === 'leaf') used[boss.phase].add('feuilles'); if (h.k === 'wave') used[boss.phase].add('onde'); if (h.skin === 'spore') used[boss.phase].add('spores'); }
    if (g.W.enemies.some(e => e.type === 'ronceux')) summoned = true;
    if (Status.has(g.PL.fx, 'root')) rooted = true; if (Status.has(g.PL.fx, 'poison')) poisoned = true;
    g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
  });
  watch(30); assert.equal(boss.phase, 0);
  assert.ok(used[0].has('racines') && used[0].has('feuilles'), [...used[0]].join());
  assert.ok(!used[0].has('onde') && !used[0].has('spores'), 'attaques réservées : ' + [...used[0]]);
  g.B.damage(boss, boss.hp - boss.maxHp * 0.55); assert.equal(boss.phase, 1); g.B.clear(); watch(40);
  assert.ok(used[1].has('onde') && !used[1].has('spores'), [...used[1]].join()); assert.ok(summoned);
  g.B.damage(boss, boss.hp - boss.maxHp * 0.25); assert.equal(boss.phase, 2); g.B.clear(); watch(60);
  assert.ok(used[2].has('spores'), [...used[2]].join());
  assert.ok(warned, 'chaque racine est annoncée au moins 0,7 s'); assert.ok(rooted, 'une racine touche et enracine'); void poisoned;
  // Pluie de spores seule, joueur immobile : aucun endroit sûr à tous les coups, mais des salves qui laissent passer.
  for (const spot of [20, 140, 320, 610]) {
    let touched = 0;
    for (let volley = 0; volley < 24; volley++) {
      g.B.clear(); Object.assign(boss, { queue: [], next: 3, atkT: 0.01, windup: 0, last: -1, x: 560 }); g.PL.fx = Status.create();
      let hit = false;
      run(g, 5, () => { Object.assign(g.PL, { x: spot, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, hp: 50, maxHp: 50, hurtT: 0 }); if (volley >= 0 && g.PL.inv > 0 && !hit) g.PL.inv = 0; boss.x = 560; if (boss.last === 3) boss.atkT = 99; g.W.enemies.length = 0; if (Status.has(g.PL.fx, 'poison')) hit = true; });
      if (hit) touched++;
    }
    assert.ok(touched > 0 && touched < 24, `joueur à ${spot} : touché ${touched}/24`);
  }
  g.B.damage(boss, boss.hp); assert.equal(boss.state, 'dead');
});

test('traduction : tout ce que la Forêt affiche a une version anglaise', () => {
  const g = game(), T = read('js/lang-en.js');
  const has = s => T.includes('\n' + s + '|');
  const names = [...FOES.flatMap(t => [L.ENEMIES[t].name, L.ENEMIES[t].desc]), L.MINIBOSSES.roncier.name, L.MINIBOSSES.meneur.name,
    g.LR.Worlds.forWave(1).level.name, g.LR.Worlds.forWave(1).bossLevel.name, 'Mini-boss'];
  assert.deepEqual(names.filter(s => !has(s)), []);
});

test('pixel art : chaque pose est dessinée dans sa grille, sans être rognée au bord', () => {
  const LR = { Pixel };
  load('js/worlds/foret-art.js', LR);
  const poses = { ronceux: ['walk0', 'walk1', 'wind', 'roll'], sporeur: ['walk0', 'walk1', 'wind', 'spit'], loupmousse: ['run0', 'run1', 'run2', 'run3', 'crouch', 'leap'], guepe: ['fly0', 'fly1', 'aim', 'dive', 'throw0', 'throw1'], gardien: ['idle0', 'idle1', 'wind', 'strike'] };
  for (const [id, list] of Object.entries(poses)) {
    const seen = new Set();
    for (const pose of list) for (const phase of id === 'gardien' ? [0, 1, 2] : [0]) {
      const s = LR.ForetArt.sprites[id](pose, phase);
      assert.ok(s.count() > 100, id + ' ' + pose);
      let cut = 0; for (let x = 0; x < s.w; x++) for (const y of [0, s.h - 1]) { const c = s.get(x, y); if (c && c !== '#0b120d') cut++; }
      for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) { const c = s.get(x, y); if (c && c !== '#0b120d') cut++; }
      assert.equal(cut, 0, `${id} ${pose} phase ${phase} : ${cut} pixels coupés`);
      seen.add(s.d.join());
    }
    assert.ok(seen.size >= 3, id + ' : poses distinctes');
  }
});

test('héros et bureau : poses et expressions distinctes, aucune pose rognée ; chargés pour l’Aventure ; ROOKY chargé comme compagnon (4.6)', () => {
  const Hero = require('../js/art/hero.js'), Bureau = require('../js/art/bureau.js');
  assert.equal(new Set(Hero.FACES.map(f => Hero.portrait(f).d.join())).size, Hero.FACES.length);
  assert.ok(new Set(Hero.BODY.map(p => Hero.body(p).d.join())).size >= 6);
  for (const p of Hero.BODY) { const s = Hero.body(p); for (let y = 0; y < s.h; y++) for (const x of [0, s.w - 1]) assert.ok(!s.get(x, y) || s.get(x, y) === Hero.colors.ink, p + ' rogné'); }
  assert.notEqual(Bureau.scene().d.join(), Bureau.scene({ seated: true }).d.join());
  const page = read('index.html');
  assert.ok(page.includes('js/art/hero.js') && page.includes('js/art/bureau.js'), 'héros et bureau validés : chargés pour l’Aventure');
  assert.ok(page.includes('js/art/rooky.js'), 'ROOKY : compagnon (4.6)');
});

test('joueur collé au bord : aucun ennemi ne reste hors du niveau (vague toujours finissable)', () => {
  for (const [VW, GY] of SIZES) for (const type of FOES) for (const px of [20, 90, 200]) for (const side of [-1, 1]) {
    const g = game({ VW, GY }); toWave(g, 4); quiet(g);
    const m = Maps.layout(g.W.level, VW, GY), x = side < 0 ? px : m.width - px, from = side < 0 ? -30 : m.width + 30;
    Object.assign(g.PL, { x, inv: 1e9 }); g.W.cam.x = side < 0 ? 0 : m.width - VW;
    const e = g.Bt.spawnForTest(type, from);
    run(g, 8, () => Object.assign(g.PL, { x, alt: 0, vx: 0, vy: 0, onGround: true, plat: null, inv: 1e9 }));
    assert.ok(e.inside && e.x >= 0 && e.x <= m.width, `${type} reste dehors : x=${Math.round(e.x)} (joueur à ${px} du bord, ${VW}x${GY})`);
  }
});
