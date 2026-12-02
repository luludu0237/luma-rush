// 4.0, retours du 30/11 : confort mobile (caméra, visée, commandes), flèches, icônes d'effets, dard de la Guêpe.
'use strict';
const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto');
const { L, read, absorb, load } = require('./helpers.js');
const Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'),
  Hud = require('../js/battle-hud.js'), I = require('../js/input-core.js');
const DT = 1 / 120, BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game({ VW = 640, GY = 748, touch = false, assist = true, forest = true, seed = 7 } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const E = absorb({ W: VW, H: GY + 200, S: 1, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {}, touchMode: touch ? 'battle' : null });
  const save = L.freshSave(), mods = L.mods(save, 'luma'); save.opts.assist = assist;
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, BattleHud: Hud, ForetArt: absorb({ S: 1.6 }), P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [] }) };
  for (const f of ['js/bosses.js', 'js/worlds.js', ...(forest ? ['js/worlds/foret.js'] : []), 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { LR, Bt, W, PL, B: LR.B };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const wave = (g, n) => { Object.assign(g.W, { wave: n - 1, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); g.Bt.update(DT); g.W.queue = []; g.W.enemies.length = 0; g.W.phase = 'preview'; g.B.clear(); };
const put = (g, x, extra) => Object.assign(g.PL, { x, alt: 0, vx: 0, vy: 0, onGround: true, plat: null }, extra);

// ───────────── Caméra ─────────────
test('caméra mobile : elle regarde vers la menace, sinon vers la course, sans à-coups ; maps d’un écran immobiles', () => {
  const look = (threats, vx, secs = 3, cam = Camera.create()) => { for (let i = 0; i < secs * 60; i++) Camera.look(cam, 1 / 60, { x: 1000, vx, viewW: 480, threats }); return cam; };
  assert.ok(look([1300], 0).bias > 0.7); assert.ok(look([700], 0).bias < -0.7);
  assert.ok(look([], 200).bias > 0.7 && look([], -200).bias < -0.7, 'sans ennemi : la direction de course');
  assert.ok(look([700, 760], 200).bias < -0.4, 'on fuit vers la droite : la menace à gauche reste visible');
  assert.ok(Math.abs(look([800, 1200], 0).bias) < 0.2, 'menaces des deux côtés : vue centrée');
  const cam = look([1300], 0), before = cam.bias; Camera.look(cam, 1 / 60, { x: 1000, vx: -200, viewW: 480, threats: [1300] });
  assert.ok(Math.abs(cam.bias - before) < 0.05, 'un demi-tour ne fait pas valser l’écran');
  const c = Camera.create(); for (let i = 0; i < 600; i++) Camera.follow(c, 1000, 480, 2300, 1 / 60, 1);
  assert.ok(1000 + 480 / 2 - c.x > 0 && c.x + 480 - 1000 > 480 * 0.65, 'en portrait, au moins 65 % de la vue devant la menace');
  const g = game({ forest: false }); run(g, 1, () => { g.PL.inv = 1e9; }); assert.equal(g.W.cam.x, 0);
});

// ───────────── Visée assistée ─────────────
const duel = (opts, setup) => {
  const g = game(opts); wave(g, 2); put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
  const e = g.Bt.spawnForTest('ronceux', 760); Object.assign(e, { hp: 1e6, maxHp: 1e6, inside: true, born: 0 });
  if (setup) setup(g, e);
  return { g, e, lost: () => 1e6 - e.hp };
};
const hold = (g, e, x, secs) => run(g, secs, i => { Object.assign(e, { x, alt: 0, vx: 0, state: 'move', rollT: 99 }); g.PL.inv = 1e9; if (i % 40 === 0) g.Bt.pressAttack(); if (i % 40 === 5) g.Bt.releaseAttack(); });

test('visée automatique : on touche un ennemi dans son dos, au tactile comme au clavier, même en s’en éloignant', () => {
  const a = duel({ touch: true }); put(a.g, 900, { facing: 1 }); hold(a.g, a.e, 760, 1.5);
  assert.ok(a.lost() > 30, 'tactile : ' + a.lost());
  const k = duel({ touch: false }); hold(k.g, k.e, 760, 1.5); assert.ok(k.lost() > 30, 'clavier (4.4.1) : la visée se retourne aussi : ' + k.lost());
  const off = duel({ touch: true, assist: false }); hold(off.g, off.e, 760, 1.5); assert.equal(off.lost(), 0, 'réglage désactivé');
  // Fuite en tirant : le pouce pousse vers la droite, l'ennemi est à gauche.
  const kite = duel({ touch: true }); kite.g.Bt.setStick(1, 0); const x0 = kite.g.PL.x;
  run(kite.g, 1.5, i => { Object.assign(kite.e, { x: kite.g.PL.x - 150, alt: 0, vx: 0, state: 'move', rollT: 99 }); kite.g.PL.inv = 1e9; if (i % 40 === 0) kite.g.Bt.pressAttack(); if (i % 40 === 5) kite.g.Bt.releaseAttack(); });
  assert.ok(kite.g.PL.x - x0 > 200, 'il continue d’avancer'); assert.ok(kite.lost() > 30, 'et touche derrière lui : ' + kite.lost());
});
test('visée automatique : pas de demi-tour si l’ennemi de devant est le plus proche, ni vers un ennemi hors de l’écran', () => {
  const g = game({ touch: true }); wave(g, 2); put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
  const front = g.Bt.spawnForTest('ronceux', 1040), back = g.Bt.spawnForTest('ronceux', 750);
  for (const e of [front, back]) Object.assign(e, { born: 0, inside: true });
  g.Bt.pressAttack(); g.Bt.update(DT); assert.equal(g.PL.facing, 1);
  g.Bt.releaseAttack(); run(g, 0.5, () => { g.PL.inv = 1e9; });
  g.W.enemies.length = 0; const far = g.Bt.spawnForTest('ronceux', 600); Object.assign(far, { born: 0 }); put(g, 900, { facing: 1 }); g.W.cam.x = 700;
  g.Bt.pressAttack(); g.Bt.update(DT); assert.equal(g.PL.facing, 1, 'hors champ : ignoré');
});

// ───────────── Commandes tactiles ─────────────
test('commandes : plus grandes qu’avant, sans chevauchement ni empiètement, sur tous les téléphones', () => {
  const sizes = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [568, 320], [667, 375], [844, 390], [932, 430]];
  for (const [w, h] of sizes) {
    const o = I.defaultLayout(w, h);
    assert.deepEqual(I.overlaps(o), [], w + 'x' + h);
    for (const [id, p] of Object.entries(o)) assert.ok(p.d >= 44 && p.x - p.d / 2 >= 0 && p.x + p.d / 2 <= w && p.y + p.d / 2 <= h && p.y - p.d / 2 >= 0, id + ' ' + w + 'x' + h);
    if (h > w) { assert.ok(o.dash.y < o.attack.y - o.attack.d / 2, 'portrait : esquive en arc au-dessus'); assert.ok(o.stick.x + o.stick.d / 2 < Math.min(o.jump.x - o.jump.d / 2, o.dash.x - o.dash.d / 2)); }
  }
  const p = I.defaultLayout(390, 844);
  assert.ok(p.dash.d >= 60 && p.attack.d >= 82 && p.jump.d >= 68 && p.stick.d >= 114, JSON.stringify(p));
});
test('réglages : visée assistée et joystick flottant actifs par défaut, choix conservés, anciennes sauvegardes intactes', () => {
  assert.deepEqual([L.freshSave().opts.assist, L.freshSave().opts.floatStick], [true, true]);
  const old = L.sanitize({ coins: 900, opts: { btnScale: 1.1 }, touch: { portrait: { jump: { x: 0.5, y: 0.5 } }, landscape: {} } });
  assert.deepEqual([old.opts.assist, old.opts.floatStick, old.opts.btnScale, old.coins, old.touch.portrait.jump.x], [true, true, 1.1, 900, 0.5]);
  assert.deepEqual([L.sanitize({ opts: { assist: false, floatStick: false } }).opts.assist, L.sanitize({ opts: { floatStick: false } }).opts.floatStick], [false, false]);
});

// ───────────── Flèches ─────────────
const view = { cam: 1000, VW: 480, GY: 748, S: 0.8, W: 390, H: 844, safeL: 0, safeR: 0 };
test('flèches : bon côté, seulement hors champ, plus fortes quand l’ennemi est proche, toujours dans la zone utile', () => {
  const foe = (x, alt = 0, o) => Object.assign({ x, alt, h: 34 }, o);
  assert.deepEqual(Hud.arrows([foe(1100), foe(1000), foe(1480)], view), [], 'à l’écran : aucune flèche');
  const [l] = Hud.arrows([foe(900)], view), [r] = Hud.arrows([foe(1600)], view), [far] = Hud.arrows([foe(2200)], view);
  assert.equal(l.side, 'left'); assert.equal(r.side, 'right'); assert.ok(l.x < view.VW / 2 && r.x > view.VW / 2); assert.ok(r.near > far.near);
  assert.ok(l.r * view.S >= 18, 'pastille d’au moins 36 px à l’écran');
  for (const alt of [0, 100, 400, 900]) { const [a] = Hud.arrows([foe(900, alt)], view); assert.ok(a.y >= 188 / view.S - 1 && a.y <= view.GY - a.r, 'sous l’interface, au-dessus du sol : ' + a.y); }
});
test('flèches : regroupement avec le nombre, trois par côté au plus, couleur de la menace la plus forte', () => {
  const foes = Array.from({ length: 12 }, (_, i) => ({ x: 1600 + i * 5, alt: i * 45, h: 30, kind: i === 3 ? 'boss' : i === 1 ? 'elite' : 'normal', age: i === 0 ? 0.2 : 5, fly: i % 2 === 0 }));
  const list = Hud.arrows(foes, view);
  assert.ok(list.length <= 3); assert.equal(list.reduce((n, a) => n + a.count, 0), 12);
  assert.ok(list.some(a => a.kind === 'boss') && list.some(a => a.fresh));
  for (let i = 1; i < list.length; i++) assert.ok(list[i].y - list[i - 1].y >= list[i].r * 2, 'pas de superposition');
});
test('flèches : suivent la caméra du jeu et signalent un boss qui entre', () => {
  const g = game({ VW: 480 }); wave(g, 2); put(g, 1100, { inv: 1e9 }); run(g, 2, () => { g.PL.inv = 1e9; });
  const e = g.Bt.spawnForTest('loupmousse', g.W.cam.x - 200); assert.equal(g.Bt.arrows()[0].side, 'left');
  e.x = g.W.cam.x + 200; assert.deepEqual(g.Bt.arrows(), []);
  wave(g, 2); Object.assign(g.W, { wave: 9, phase: 'intro', phaseT: 0 }); g.Bt.update(DT);
  assert.ok(g.Bt.arrows().some(a => a.side === 'right' && a.kind === 'boss'));
});

// ───────────── Icônes d'effets ─────────────
test('icônes : une image distincte pour chaque effet ; le jeu transmet nom, couleur et durée restante', () => {
  const ids = Object.keys(Status.EFFECTS);
  assert.deepEqual(ids.filter(i => !Hud.ICON_IDS.includes(i)), []);
  assert.equal(new Set(ids.map(i => Hud.icon(i, '#fff').d.join())).size, ids.length);
  const g = game(); g.PL.inv = 1e9; g.Bt.affect('poison'); run(g, 1);
  const [f] = g.Bt.hud().fx;
  assert.deepEqual([f.id, f.name], ['poison', 'POISON']); assert.ok(Math.abs(f.left - 2) < 0.05 && f.part > 0.6 && f.part < 0.7);
  run(g, 2.1); assert.deepEqual(g.Bt.hud().fx, [], 'terminé : plus d’icône');
  assert.ok(read('index.html').includes('id="hFx"') && read('js/ui.js').includes('syncFx(h.fx)'));
});

// ───────────── Dard de la Guêpe-épine ─────────────
// Une guêpe en vol stationnaire à 230 unités, piqué désactivé, pour observer seulement le dard.
function hive({ n = 1, dist = 230, VW = 640 } = {}) {
  const g = game({ VW }); wave(g, 4); put(g, 900, { inv: 1e9, hp: 50, maxHp: 50 }); g.W.cam.x = 900 - VW / 2;
  const wasps = Array.from({ length: n }, (_, i) => Object.assign(g.Bt.spawnForTest('guepe', 900 + dist + i * 30), { alt: 105, born: 0, inside: true, hp: 1e6, maxHp: 1e6 }));
  return { g, wasps, darts: () => g.B.hz.filter(h => h.skin === 'dart') };
}
const quietDive = list => list.forEach(w => (w.diveT = 99));

test('dard : annoncé au moins 0,65 s, vitesse et portée limitées, 1 PV sans effet', () => {
  const { g, wasps, darts } = hive(); const w = wasps[0];
  let aimed = null, fired = null, t = 0, start = null, travel = 0, hp = 50, fx = new Set();
  run(g, 8, () => {
    t += DT; quietDive(wasps); put(g, 900, { inv: fired == null ? 1e9 : g.PL.inv > 100 ? 0 : g.PL.inv, maxHp: 50 });
    if (w.state === 'aimdart' && aimed == null) aimed = t;
    const [d] = darts(); if (d && fired == null) { fired = t; start = { x: d.x, a: d.a }; assert.ok(Math.hypot(d.vx, d.va) <= 340); }
    if (d) travel = Math.max(travel, Math.hypot(d.x - start.x, d.a - start.a));
    hp = Math.min(hp, g.PL.hp); for (const f of Status.list(g.PL.fx)) fx.add(f.id);
  });
  assert.ok(aimed != null && fired != null, 'il tire'); assert.ok(fired - aimed >= 0.65, 'annonce : ' + (fired - aimed).toFixed(2));
  assert.ok(travel <= 400, 'portée : ' + Math.round(travel)); assert.ok(hp === 49, 'immobile, on est touché une fois : ' + hp); assert.deepEqual([...fx], []);
});
test('dard : une fois la visée figée, s’écarter suffit à l’esquiver', () => {
  for (const escape of ['saut', 'recul']) {
    const { g, wasps, darts } = hive(); const w = wasps[0];
    let thrown = false, moved = false;
    g.PL.hp = g.PL.maxHp = 50;
    run(g, 6, () => {
      quietDive(wasps); if (thrown) w.dartT = 99;
      if (w.state === 'aimdart' && w.stT >= g.LR.Worlds.DART.lock && !moved) moved = true;
      if (darts().length) thrown = true;
      g.PL.inv = 0; g.PL.hp = g.PL.hp < 50 ? 1 : 50;
      if (!moved) put(g, 900); else if (!thrown || darts().length) Object.assign(g.PL, escape === 'saut' ? { x: 900, alt: 150, vy: 0, onGround: false } : { x: 760, alt: 0 });
    });
    assert.ok(thrown, escape); assert.equal(g.PL.hp, 50, 'esquivé par ' + escape);
  }
});
test('dard : jamais hors champ, à bout portant, trop loin, sur un joueur immobilisé ; un seul à la fois', () => {
  const never = (label, setup, each) => { const h = hive(setup); let seen = false; run(h.g, 7, () => { quietDive(h.wasps); put(h.g, 900, { inv: 1e9 }); if (each) each(h); if (h.darts().length || h.wasps.some(w => w.state === 'aimdart')) seen = true; }); assert.equal(seen, false, label); };
  never('hors champ', { dist: 300, VW: 480 }, h => { h.wasps[0].x = h.g.W.cam.x + 480 + 60; });
  never('à bout portant', {}, h => Object.assign(h.wasps[0], { x: 960, alt: 60 }));
  never('trop loin', { VW: 1400 }, h => Object.assign(h.wasps[0], { x: 1400 }));
  never('joueur enraciné', {}, h => { Object.assign(h.wasps[0], { x: 1130 }); h.g.PL.fx = { on: { root: { left: 9 } }, immune: {} }; });
  const h = hive({ n: 4 }); let most = 0, total = 0, last = 0;
  run(h.g, 20, () => { quietDive(h.wasps); put(h.g, 900, { inv: 1e9 }); h.wasps.forEach((w, i) => Object.assign(w, { x: 1110 + i * 30 })); const busy = h.darts().length + h.wasps.filter(w => w.state === 'aimdart').length; most = Math.max(most, busy); if (h.darts().length > last) total++; last = h.darts().length; });
  assert.equal(most, 1, 'jamais deux dards en même temps'); assert.ok(total >= 3, 'mais l’essaim continue de tirer : ' + total);
});

// ───────────── Éléments validés ─────────────
test('héros et bureau validés le 30/11 : aucun pixel modifié', () => {
  const H = require('../js/art/hero.js'), Bu = require('../js/art/bureau.js');
  const sum = list => { const x = crypto.createHash('sha256'); for (const s of list) x.update(JSON.stringify(s.d)); return x.digest('hex').slice(0, 16); };
  assert.equal(sum([...H.BODY.map(p => H.body(p)), ...H.FACES.map(f => H.portrait(f)), H.seated()]), '597b194e42d8d4df');
  assert.equal(sum([Bu.scene(), Bu.scene({ seated: true })]), '3b00f93af6ecf62d');
});

// ───────────── 4.4.1 : retours du test sur Mac ─────────────
const withVfx = g => { load('js/vfx.js', g.LR); return g; };
test('4.4.1 · le tir part du bout du canon (Luma et Luckenson), l’arme pointée vers la cible', () => {
  for (const char of ['luma', 'luckenson']) {
    const g = withVfx(game()); wave(g, 2);
    if (char === 'luckenson') g.LR.G.mods = Object.assign(L.mods(g.LR.P.save, 'luckenson'), { ch: Object.assign({}, L.mods(g.LR.P.save, 'luckenson').ch, { attack: 'ranged' }) });
    put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
    const e = g.Bt.spawnForTest('ronceux', 1150); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6 });
    g.Bt.pressAttack(); g.Bt.update(DT);
    const b = g.W.bullets[0], mz = g.Bt.muzzle();
    assert.ok(b, char + ' : un tir part');
    assert.ok(b.x - g.PL.x > 24, `${char} : le tir naît devant la main (${(b.x - g.PL.x).toFixed(0)} px), pas au centre du corps`);
    const back = [b.x - b.vx * DT, b.a - b.va * DT]; // une image de vol déjà faite
    assert.ok(Math.hypot(back[0] - mz.x, back[1] - mz.a) < 3, `${char} : au bout du canon dessiné (écart ${Math.hypot(back[0] - mz.x, back[1] - mz.a).toFixed(1)} px)`);
  }
});
test('4.4.1 · cible verrouillée stable entre plusieurs ennemis, et pas de tir dans le vide', () => {
  const g = game(); wave(g, 2); put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
  const a = g.Bt.spawnForTest('ronceux', 780), b = g.Bt.spawnForTest('ronceux', 1060);
  for (const e of [a, b]) Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6 });
  const seen = new Set();
  run(g, 1.2, i => { for (const [e, x] of [[a, 780], [b, 1060 - i * 0.05]]) Object.assign(e, { x, alt: 0, vx: 0, state: 'move', rollT: 99 }); g.PL.inv = 1e9; if (i % 30 === 0) g.Bt.pressAttack(); if (i % 30 === 5) g.Bt.releaseAttack(); if (g.Bt.target()) seen.add(g.Bt.target()); });
  assert.equal(seen.size, 1, 'pas de va-et-vient entre deux ennemis à distance proche');
  assert.ok(seen.has(a) && 1e6 - a.hp > 30, 'l’ennemi derrière, le plus proche, est visé et touché');
  // Un nouvel ennemi nettement plus proche reprend la cible.
  const c = g.Bt.spawnForTest('ronceux', 960); Object.assign(c, { born: 0, inside: true, hp: 1e6, maxHp: 1e6 });
  run(g, 0.4, i => { Object.assign(c, { x: 960, alt: 0, vx: 0, state: 'move', rollT: 99 }); g.PL.inv = 1e9; if (i % 30 === 0) g.Bt.pressAttack(); if (i % 30 === 5) g.Bt.releaseAttack(); });
  assert.equal(g.Bt.target(), c, 'changement de cible seulement si une autre est nettement plus proche');
  assert.ok(1e6 - c.hp > 0, 'et elle est touchée');
});
test('4.4.1 · jetpack dessiné pour chaque personnage, sans erreur', () => {
  const g = withVfx(game()), calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && /^[a-z]/.test(k) ? (...a) => { calls.push(k); return ctx2(); } : undefined), set: (o, k, v) => { o[k] = v; return true; } });
  function ctx2() { return { addColorStop() {} }; }
  for (const ch of L.CHARACTERS) { const n = calls.length; g.LR.VFX.drawJetpack(ctx, ch.id, 100, 300, 1, 0.5, 1); g.LR.VFX.jetpackStrap(ctx, ch.id, 100, 300, -1); assert.ok(calls.length - n > 10, ch.id + ' : jetpack tracé'); }
});
test('4.4.1 · une cible verrouillée qu’on ne peut pas toucher est abandonnée : pas de tir dans le vide', () => {
  const g = game(); wave(g, 2); put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
  const up = g.Bt.spawnForTest('ronceux', 930), far = g.Bt.spawnForTest('ronceux', 1150);
  for (const e of [up, far]) Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6 });
  const at = { up: [930, 200], far: [1150, 0] }, seen = [];
  run(g, 3, i => { Object.assign(up, { x: at.up[0], alt: at.up[1], vx: 0, va: 0, state: 'move', rollT: 99 }); Object.assign(far, { x: at.far[0], alt: 0, vx: 0, state: 'move', rollT: 99 });
    g.PL.inv = 1e9; g.PL.x = 900; if (i % 20 === 0) g.Bt.pressAttack(); if (i % 20 === 5) g.Bt.releaseAttack(); if (seen[seen.length - 1] !== g.Bt.target()) seen.push(g.Bt.target()); });
  assert.equal(seen[1], up, 'd’abord la plus proche (au-dessus, hors d’atteinte)');
  assert.equal(1e6 - up.hp, 0, 'elle n’est jamais touchée');
  assert.equal(g.Bt.target(), far, 'puis la visée passe à une cible touchable');
  assert.ok(1e6 - far.hp > 30, 'qui est touchée : ' + (1e6 - far.hp));
});
test('4.4.1 · un petit ennemi collé au joueur, devant ou derrière, est touché', () => {
  for (const char of ['luma', 'luckenson']) for (const dx of [-7, -3, 0, 5, 12, 20]) {
    const g = withVfx(game()); wave(g, 2);
    if (char === 'luckenson') { const m = L.mods(g.LR.P.save, 'luckenson'); g.LR.G.mods = Object.assign(m, { ch: Object.assign({}, m.ch, { attack: 'ranged' }) }); } put(g, 900, { facing: 1, inv: 1e9 }); g.W.cam.x = 700;
    const e = g.Bt.spawnForTest('scarab', 900 + dx); Object.assign(e, { born: 0, inside: true, hp: 1e6, maxHp: 1e6 });
    run(g, 0.6, i => { Object.assign(e, { x: 900 + dx, alt: 0, vx: 0, state: 'move', rollT: 99 }); g.PL.x = 900; g.PL.inv = 1e9; if (i % 20 === 0) g.Bt.pressAttack(); if (i % 20 === 5) g.Bt.releaseAttack(); });
    assert.ok(1e6 - e.hp > 0, `${char}, scarabée à ${dx} px : touché`);
  }
});
