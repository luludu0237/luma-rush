// Lot 1 — joystick, visée, esquive, sons, audio, Striker. Lancer : node --test tests/*.test.js
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, load, battle, engineWith } = require('./helpers.js');

t('lot 1 · bug 1 : le joystick se reprend après un relâchement perdu, répond pendant le décompte, aucun bouton ne reste coincé', () => {
  const nodes = [], log = [];
  const node = () => {
    const on = {}, n = { on, dataset: {}, style: {}, classList: absorb(), setAttribute() {}, setPointerCapture() {}, kids: [],
      append(...k) { n.kids.push(...k); }, get firstChild() { return n.kids[0] || absorb(); },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), addEventListener: (ev, fn) => { on[ev] = fn; },
      set textContent(v) { n.kids.length = 0; } };
    nodes.push(n); return n;
  };
  let state = 'play', stick = null;
  const byId = {}, $ = id => byId[id] || (byId[id] = node());
  const LR = load('js/controls.js', { E: { $, W: 390, H: 844, safe: { t: 0, r: 0, b: 0, l: 0 }, iconEl: () => node(), sfx() {} }, I: require('../js/input-core.js'),
    P: { save: L.freshSave(), persist() {}, touch() {} }, G: { slots: [] }, UI: { state: () => state }, Run: absorb(),
    Battle: { setStick: (x, y) => { stick = { x, y }; }, pressJump: () => log.push('saut+'), releaseJump: () => log.push('saut-'), pressAttack() {}, releaseAttack() {}, dash() {}, canSwap: () => false } },
    { document: { createElement: node }, navigator: { language: 'fr' } });
  LR.C.mount(false, 'battle');
  const find = id => nodes.find(x => x.dataset.id === id);
  const fire = (id, ev, pointerId, clientX = 50, isPrimary = true) => find(id).on[ev]({ pointerId, clientX, clientY: 50, isPrimary, preventDefault() {}, stopPropagation() {} });
  fire('stick', 'pointerdown', 1, 100); assert.ok(stick.x > 0.9);
  fire('stick', 'pointerdown', 2, 0); assert.ok(stick.x < -0.9, 'nouveau doigt pris en compte sans relâchement du premier');
  fire('stick', 'pointerup', 1); assert.ok(stick.x < -0.9, 'le relâchement tardif de l’ancien doigt est ignoré');
  fire('stick', 'pointerup', 2); assert.equal(stick.x, 0);
  state = 'resume'; fire('stick', 'pointerdown', 3, 100); assert.ok(stick.x > 0.9, 'posé pendant le décompte'); fire('stick', 'pointerup', 3);
  fire('jump', 'pointerdown', 4); assert.deepEqual(log, [], 'les boutons d’action restent inactifs pendant le décompte');
  state = 'pause'; stick = null; fire('stick', 'pointerdown', 5, 100); assert.equal(stick, null);
  state = 'play';
  fire('jump', 'pointerdown', 6); fire('jump', 'pointerdown', 7, 50, false); assert.deepEqual(log, ['saut+'], 'second doigt : pas de double commande');
  fire('jump', 'pointerdown', 8, 50, true); assert.deepEqual(log, ['saut+', 'saut-', 'saut+'], 'relâchement perdu : bouton repris');
  assert.ok(/if \(turned\) C\.release\(\);\s*C\.relayout\(\);/.test(read('js/ui.js')), 'une simple retaille ne lâche pas le joystick');
});

t('lot 1 · bug 2 : depuis la plateforme haute, la visée atteint un ennemi en contrebas ; la limite haute reste à 55°', () => {
  const shoot = (px, pa, ex, ea, fly) => {
    const { Bt, W, PL } = battle();
    Object.assign(PL, { x: px, alt: pa, vy: 0, onGround: true, plat: { x: px, w: 130, alt: pa }, inv: 999, facing: 1 });
    const def = Object.assign({}, L.ENEMIES.turret, { fly });
    const foe = { type: 'turret', def, x: ex, alt: ea, vx: 0, va: 0, hp: 999, maxHp: 999, facing: -1, t: 0, atkT: 99, state: 'move', stT: 0, elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: def.w, h: def.h };
    W.enemies.push(foe); Bt.pressAttack(); Bt.releaseAttack(); Bt.update(1 / 120);
    const b = W.bullets[0], angle = (Math.atan2(b.va, Math.abs(b.vx)) * 180) / Math.PI;
    for (let i = 0; i < 100; i++) Bt.update(1 / 120);
    return { angle, hit: foe.hp < 999 };
  };
  for (const dx of [60, 20, 0, -8]) { const r = shoot(320, 228, 320 + dx, 0, false); assert.ok(r.angle < -55 && r.hit, `ennemi à ${dx} px : angle ${r.angle.toFixed(0)}°`); }
  const high = shoot(300, 0, 340, 400, true); assert.ok(Math.abs(high.angle - 55) < 1, 'vers le haut : toujours 55°');
  const flat = shoot(200, 0, 500, 0, false); assert.ok(Math.abs(flat.angle) < 5 && flat.hit, 'tir à plat inchangé');
});

t('lot 1 · bug B : l’esquive suit le clavier, sinon le joystick, sinon le regard, même pendant une attaque', () => {
  const dir = (set, facing) => { const { Bt, PL } = battle(); PL.facing = facing; PL.atkT = 0.3; set(Bt); Bt.dash(); return PL.facing; };
  assert.equal(dir(Bt => Bt.setStick(-0.8, 0), 1), -1);
  assert.equal(dir(Bt => Bt.setStick(0.8, 0), -1), 1);
  assert.equal(dir(Bt => { Bt.input.right = true; Bt.setStick(-0.8, 0); }, -1), 1);
  assert.equal(dir(Bt => { Bt.input.left = true; }, 1), -1);
  assert.equal(dir(Bt => Bt.setStick(0, 0), -1), -1);
});

t('lot 1 · bug 3a : chacune des 21 attaques de boss fait un vrai son, en RUN et en BATTLE ; les dangers hors boss restent muets', () => {
  const engine = read('js/engine.js');
  const known = new Set([...engine.slice(engine.indexOf('const SFX = {'), engine.indexOf('E.sfx = (name')).matchAll(/^    (\w+):/gm)].map(m => m[1]));
  const I0 = require('../js/input-core.js'), heard = [];
  let pick = 0;
  const E = absorb({ sfx: n => heard.push(n), VW: 900, GY: 320, PX: 140, rand: (a, b) => (a + b) / 2 });
  const B = load('js/bosses.js', { D: L, E, I: Object.assign({}, I0, { pickAttack: () => pick }), UI: absorb(), G: {} }).B;
  const run = (mode, steps) => { for (let i = 0; i < steps; i++) { B.stepHazards(0.01, 3, mode); } };
  let total = 0;
  for (const mode of ['run', 'battle']) for (const [id, count] of [['omega', 3], ['roios', 4], ['nuee', 3], ['magma', 3], ['eclipse', 3], ['neant', 5]]) {
    for (pick = 0; pick < count; pick++, total++) for (const phase of [0, 2]) {
      B.clear(); heard.length = 0;
      const b = B.create(L.byId(L.BOSSES, id), mode, 1, 1); Object.assign(b, { state: 'fight', x: 600, atkT: 0.01, phase });
      const ctx = { mode, px: 200, pa: 22, speed: 400, summon() {} };
      B.update(b, 0.02, ctx);
      for (let i = 0; i < 400; i++) { b.atkT = 9; B.update(b, 0.01, ctx); B.stepHazards(0.01, 0, mode); }
      const real = heard.filter(n => n !== 'windup');
      assert.ok(real.length, `${mode} ${id} attaque ${pick} phase ${phase} : muette`);
      for (const n of heard) assert.ok(known.has(n), 'son inconnu du moteur : ' + n);
    }
  }
  assert.equal(total, 42);
  B.clear(); heard.length = 0; B.beam(6, 36, 0.1, 0.1, '#fff'); B.strike(10, 30, 0.1, 0.1, '#fff'); run('battle', 30);
  assert.deepEqual(heard, [], 'tourelles et lave : pas de son d’activation ajouté');
  heard.length = 0; for (let i = 0; i < 5; i++) B.strike(i * 50, 30, 0.1, 0.1, '#fff').sfx = 'bossStrike'; run('battle', 30);
  assert.deepEqual(heard, ['bossStrike'], 'colonnes simultanées : un seul son');
});

t('lot 1 · bug A : le son est relancé après « suspended » comme après « interrupted », jamais s’il joue ou s’il est fermé', () => {
  for (const [state, expected] of [['interrupted', 1], ['suspended', 1], ['running', 0], ['closed', 0]]) {
    const { E, calls } = engineWith(state); E.unlockAudio();
    assert.equal(calls.resume, expected, state);
  }
});

t('lot 1 · bug 4 : en RUN, Striker accroupi reste bas (images 8 à 10) ; l’esquive du BATTLE ne change pas', () => {
  const { E } = engineWith();
  for (const k of ['s_idle', 's_dash']) E.IMG[k] = { width: 1152, height: 96 };
  const draw = (crouch, time) => {
    const out = {};
    const g = absorb({ globalAlpha: 1, scale: (x, y) => { out.sy = Math.abs(y); }, drawImage: (...a) => { if (a.length === 9) out.frame = a[1] / 96; } });
    E.drawChar(g, 'striker', 100, 300, { st: 'slide', crouch, t: time, runT: 0, facing: 1 }, { glow: '#ffffff', tint: null });
    return out;
  };
  const low = new Set(), dodge = new Set();
  for (let i = 0; i < 40; i++) {
    const c = draw(true, i / 30), d = draw(false, i / 30); low.add(c.frame); dodge.add(d.frame);
    // 34 px : hauteur opaque la plus grande des images 8 à 10 de la planche.
    assert.ok(34 * c.sy <= L.PBOX.slide[1] + L.PBOX.slide[3] + 6, 'hauteur dessinée ' + (34 * c.sy).toFixed(0));
  }
  assert.deepEqual([...low].sort((a, b) => a - b), [8, 9, 10]);
  assert.deepEqual([...dodge].sort((a, b) => a - b), [3, 4, 5, 6]);
  assert.ok(/crouch: st === 'slide'/.test(read('js/run.js')), 'le RUN demande bien la pose basse');
});
