// Aventure, chapitres 2 à 4 : chaque mission jouée dans le vrai moteur, avec les vrais mondes et les boss exclusifs.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, absorb, load } = require('./helpers.js');
const AV = require('../js/aventure.js'), Maps = require('../js/maps.js'), Camera = require('../js/camera.js'), Status = require('../js/status.js'), Pixel = require('../js/pixel.js'), I = require('../js/input-core.js');
const DT = 1 / 120, BASE_ENEMIES = Object.keys(L.ENEMIES), BASE_MINIS = Object.keys(L.MINIBOSSES);

function game(level, { seed = 7, worlds = true } = {}) {
  for (const k of Object.keys(L.ENEMIES)) if (!BASE_ENEMIES.includes(k)) delete L.ENEMIES[k];
  for (const k of Object.keys(L.MINIBOSSES)) if (!BASE_MINIS.includes(k)) delete L.MINIBOSSES[k];
  const VW = 640, GY = 748, E = absorb({ W: VW, H: GY, VW, VH: GY + 200, GY, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [], music: {} });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const math = Object.create(Math); math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const LR = { D: L, E, I, Build: require('../js/build.js'), Maps, Camera, Status, Pixel, ForetArt: absorb({ S: 1.6 }), VolcanArt: absorb({ S: 1.6 }), GlaceArt: absorb({ S: 1.6 }), CorrompuArt: absorb({ S: 1.6 }), NeantArt: absorb({ S: 1.6 }), ManoirArt: absorb({ S: 1.6 }),
    P: absorb({ save, game: { id: 't', stats: {} }, level: () => ({ level: 1 }) }), UI: absorb(), G: absorb({ mods, boost: L.newBoost(), slots: [], trySecond: () => false }) };
  const files = worlds ? ['js/worlds/foret.js', 'js/worlds/volcan.js', 'js/worlds/glace.js', 'js/worlds/manoir.js', 'js/worlds/corrompu.js', 'js/worlds/neant.js'] : [];
  for (const f of ['js/bosses.js', 'js/worlds.js', ...files, 'js/aventure-mac.js', 'js/aventure-boss.js', 'js/battle.js']) load(f, LR, { Math: math });
  const Bt = LR.Battle;
  const ui = { lines: [], goals: [], won: 0, lost: 0, dialog(l, then) { ui.lines.push(...l.map(x => x[1])); if (then) then(); }, goal(t) { ui.goals.push(t); }, win() { ui.won++; }, lose() { ui.lost++; } };
  Bt.start(AV.battleOpts(level, ui, LR.Worlds));
  return { LR, Bt, W: Bt.get(), PL: Bt.player(), B: LR.B, ui };
}
const run = (g, secs, each) => { for (let i = 0; i < secs / DT; i++) { if (each) each(i); g.Bt.update(DT); } };
const safe = g => { g.PL.inv = 1e9; g.PL.hp = g.PL.maxHp; };
const at = (g, id) => Maps.layout(g.W.level, 640, 748).triggers.find(z => z.id === id);
const goTo = (g, id) => { const z = at(g, id); Object.assign(g.PL, { x: z.x, alt: 0, vx: 0, vy: 0, onGround: true, plat: null }); safe(g); run(g, 0.05); };
const stay = (g, id, secs) => run(g, secs, () => { const z = at(g, id); Object.assign(g.PL, { x: z.x, vx: 0 }); safe(g); });
const clear = g => { for (const e of g.W.enemies) e.dead = true; };

test('chapitres : 4 chapitres, chacun une cinématique (ou le prologue), deux missions et un boss exclusif ; tout est récompensé une fois', () => {
  assert.equal(AV.CHAPTERS.length, 4);
  for (const c of AV.CHAPTERS) {
    assert.ok(AV.isCine(c.levels[0]), c.title);
    const play = c.levels.filter(id => !AV.isCine(id));
    assert.equal(play.length, 3, c.title);
    for (const id of play) { assert.ok(AV.REWARDS[id] && AV.MAPS[id] && AV.LEVELS[id], id); assert.ok(AV.director(id, {}), 'metteur en scène ' + id); }
    assert.equal(AV.MAPS[play[2]].width, 0, 'le boss se joue sur un écran : ' + play[2]);
  }
  assert.equal(AV.REWARDS.fork.loot, 'mythic');
  assert.deepEqual(new Set(AV.ORDER).size, AV.ORDER.length);
  const s = L.freshSave(); for (const id of AV.ORDER.slice(0, 4)) AV.complete(s, id);
  assert.ok(AV.unlocked(s, 'acte2') && !AV.unlocked(s, 'clairiere'), 'le chapitre 2 s’ouvre après le Mac, par sa cinématique');
  assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s))).adventure.done, s.adventure.done, 'progression sauvegardée');
});

test('décor : chaque mission emprunte le décor et la musique de son monde ; sans monde chargé, la carte seule reste jouable', () => {
  const g = game('clairiere');
  assert.ok(g.W.level.art && g.W.level.pal && g.W.level.pal[0] === 'Forêt');
  assert.equal(game('compilateur').W.level.pal[0], 'Caldeira');
  const bare = game('antennes', { worlds: false }); assert.equal(bare.W.level, AV.MAPS.antennes); run(bare, 1, () => safe(bare));
  for (const id of Object.keys(AV.MAPS)) for (const [VW, GY] of [[480, 748], [480, 270], [975, 420], [1400, 700]]) assert.deepEqual(Maps.validate(Maps.layout(AV.MAPS[id], VW, GY), VW, GY), [], `${id} ${VW}x${GY}`);
});

test('le terminal de la clairière : la compilation n’avance que dans sa lumière ; portail fermé avant 100 %', () => {
  const g = game('clairiere'); run(g, 0.5, () => safe(g));
  run(g, 8, () => safe(g)); assert.equal(g.W.director.state.pct, 0, 'loin du terminal : rien');
  assert.ok(g.W.enemies.filter(e => !e.dead).length >= 2, 'les ronces arrivent');
  stay(g, 'terminal', 11); const half = g.W.director.state.pct; assert.ok(half >= 50 && half < 100, String(half));
  assert.ok(g.ui.lines.includes('La moitié ! Tiens bon, ça compile !'));
  goTo(g, 'portail'); assert.equal(g.ui.won, 0); assert.ok(g.ui.goals.includes('Le portail est fermé : compile d’abord le terminal'));
  stay(g, 'terminal', 10); assert.ok(g.W.director.state.open); assert.ok(g.ui.goals.includes('Mission : compilation 100 %'));
  const z = at(g, 'portail'); Object.assign(g.PL, { x: z.x }); run(g, 0.1, () => safe(g)); assert.equal(g.ui.won, 1);
});

test('les graines de code : quatre graines, chacune réveille une embuscade ; puis le portail', () => {
  const g = game('racines'); run(g, 0.5, () => safe(g));
  for (const [i, id] of ['g1', 'g2', 'g3', 'g4'].entries()) {
    const before = g.W.enemies.length; goTo(g, id);
    assert.ok(g.W.enemies.length >= before + 2, 'embuscade à ' + id); assert.ok(g.ui.goals.includes(`Mission : graines ${i + 1} / 4`));
    clear(g); run(g, 0.1, () => safe(g));
  }
  assert.ok(g.W.enemies.some(e => e.type === 'loupmousse'), 'les loups-mousse de la Forêt');
  goTo(g, 'portail'); assert.equal(g.ui.won, 1);
});

test('la coulée : la lave avance et brûle qui reste derrière ; sortir à temps gagne, le compte à rebours fini fait perdre', () => {
  const g = game('coulee'); run(g, 0.5);
  let hurt = 0; run(g, 20, () => { g.PL.x = 40; g.PL.vx = 0; if (g.PL.hp < g.PL.maxHp) { hurt++; g.PL.hp = g.PL.maxHp; } if (g.PL.inv > 0.5) g.PL.inv = 0.5; });
  assert.ok(hurt > 0, 'la lave touche le joueur resté au départ'); assert.ok(g.ui.goals.some(t => /^Mission : sortie dans \d+ s$/.test(t)));
  goTo(g, 'portail'); run(g, 0.1, () => safe(g)); assert.equal(g.ui.won, 1); assert.ok(g.ui.lines.includes('Ouf… juste à temps.'));
  const h = game('coulee'); run(h, AV.ESCAPE + 1, () => { safe(h); h.PL.x = 300; }); assert.equal(h.ui.lost, 1, 'temps écoulé'); assert.equal(h.ui.won, 0);
});

test('la Forge du Fork : trois tourelles posées dans le niveau ; la sortie s’ouvre quand elles sont détruites', () => {
  const g = game('forge'); run(g, 0.5, () => safe(g));
  const t = g.W.director.state.turrets; assert.equal(t.length, 3); assert.ok(t.every(e => e.type === 'turret'));
  goTo(g, 'portail'); assert.equal(g.ui.won, 0);
  t[0].dead = true; run(g, 0.2, () => safe(g)); assert.ok(g.ui.goals.includes('Mission : tourelles 1 / 3'));
  t[1].dead = t[2].dead = true; run(g, 0.2, () => safe(g)); assert.ok(g.W.director.state.open);
  const z = at(g, 'portail'); Object.assign(g.PL, { x: z.x - 200 }); run(g, 0.1, () => safe(g)); Object.assign(g.PL, { x: z.x }); run(g, 0.1, () => safe(g));
  assert.equal(g.ui.won, 1);
});

test('les antennes gelées : chaque antenne s’active après 4 s à côté, dans n’importe quel ordre', () => {
  const g = game('antennes'); run(g, 0.5, () => safe(g));
  stay(g, 'a3', 2); assert.equal(g.W.director.state.on, 0, 'pas encore');
  stay(g, 'a3', 2.2); assert.equal(g.W.director.state.on, 1);
  stay(g, 'a1', 4.2); stay(g, 'a2', 4.2); assert.ok(g.W.director.state.open); assert.ok(g.ui.goals.includes('Mission : antennes 3 / 3'));
  goTo(g, 'portail'); assert.equal(g.ui.won, 1);
});

test('le hall du Fork : trois vagues de serviteurs du Manoir, le Fork commente entre deux', () => {
  const g = game('manoir'); run(g, 0.5, () => safe(g));
  for (let w = 1; w <= 3; w++) {
    run(g, 8, () => safe(g)); assert.ok(g.ui.goals.includes(`Mission : vague ${w} / 3`));
    assert.ok(g.W.enemies.some(e => !e.dead && ['valet', 'armure', 'gargouille', 'chandelier'].includes(e.type)), 'vague ' + w);
    assert.equal(g.ui.won, 0); clear(g); run(g, 0.2, () => safe(g));
  }
  assert.equal(g.ui.won, 1); assert.ok(g.ui.lines.includes('Encore debout ? Alors voici la suite.'));
});

for (const [id, signs] of [['elagueuse', ['wave', 'leaf', 'charge', 'strike']], ['compilateur', ['ember', 'beam', 'popup', 'wave']], ['fork', ['dart', 'beam', 'swoop', 'strike']]]) {
  test(`boss exclusif ${id} : quatre attaques réparties sur trois phases, victoire, jamais tiré au sort en BATTLE`, () => {
    const g = game(id); run(g, 0.5);
    const boss = g.W.boss; assert.equal(boss && boss.id, id);
    const used = new Set(), seen = new WeakSet();
    const watch = secs => run(g, secs, () => {
      for (const h of g.B.hz) { if (seen.has(h)) continue; seen.add(h); used.add(h.skin || h.k); }
      if (boss.charge) used.add('charge'); if (boss.swoop) used.add('swoop');
      g.PL.hp = g.PL.maxHp = 50; if (g.PL.inv > 1) g.PL.inv = 0;
    });
    watch(30); g.B.damage(boss, boss.hp - boss.maxHp * 0.55); g.B.clear(); watch(40); g.B.damage(boss, boss.hp - boss.maxHp * 0.25); g.B.clear(); watch(60);
    for (const sgn of signs) assert.ok(used.has(sgn), `${id} : ${sgn} absent (${[...used].join()})`);
    g.B.damage(boss, boss.hp); run(g, 3);
    assert.equal(g.ui.won, 1);
    const s = L.freshSave(); s.stats.bosses = 50;
    for (let i = 0; i < 200; i++) assert.notEqual(L.pickBoss(s, () => i / 200).id, id);
  });
}

test('boss abattu par un vrai tir en Aventure (aucune partie comptée) : pas de plantage, victoire', () => {
  const g = game('elagueuse'); run(g, 0.5);
  g.LR.P.game = null; const boss = g.W.boss; run(g, 3, () => safe(g)); // entrée du boss
  boss.hp = 1;
  run(g, 4, i => { safe(g); Object.assign(g.PL, { x: boss.x - 150, facing: 1 }); if (i % 10 === 0) g.Bt.pressAttack(); });
  assert.equal(boss.state, 'dead'); assert.equal(g.ui.won, 1);
});
