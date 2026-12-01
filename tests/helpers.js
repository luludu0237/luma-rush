// Faux navigateur minimal : les tests exécutent les vrais fichiers du jeu.
'use strict';
const L = require('../js/data.js');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// absorb : objet qui accepte tout (lecture, appel) pour les parties du navigateur sans effet sur le test.
const absorb = (own = {}) => new Proxy(Object.assign(function () {}, own), {
  get: (o, k) => (Object.prototype.hasOwnProperty.call(own, k) ? o[k] : k === Symbol.toPrimitive ? () => 0 : (o[k] = o[k] || absorb())),
  apply: () => absorb(),
});
const load = (file, LR, extra = {}) => {
  vm.runInNewContext(read(file), Object.assign({ window: { LR }, Math }, extra));
  return LR;
};
const battle = () => {
  const E = absorb({ W: 390, H: 844, VW: 640, VH: 1385, GY: 997, safeL: 0, safeR: 0, rand: (a, b) => (a + b) / 2, clamp: (v, a, b) => Math.min(b, Math.max(a, v)), parts: [] });
  const save = L.freshSave(), mods = L.mods(save, 'luma');
  mods.ch = Object.assign({}, mods.ch, { attack: 'ranged' });
  const LR = load('js/battle.js', { D: L, E, Maps: require('../js/maps.js'), Camera: require('../js/camera.js'), Status: require('../js/status.js'), Build: require('../js/build.js'), B: absorb({ hz: [], hitTest: () => null }), P: absorb({ save }), UI: absorb(),
    G: absorb({ mods, boost: { dmg: 1, rate: 1, speed: 1, cd: 1, crit: 0 }, slots: [] }) });
  const Bt = LR.Battle; Bt.start();
  const W = Bt.get(), PL = Bt.player(); W.phase = 'preview';
  return { Bt, W, PL, LR };
};

const engineWith = (state = 'running') => {
  const calls = { resume: 0 };
  const AC = function () { return absorb({ state, currentTime: 0, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }), resume: () => { calls.resume++; } }); };
  const LR = { D: L };
  load('js/engine.js', LR, { window: { LR, AudioContext: AC }, document: { getElementById: () => absorb(), createElement: () => absorb() }, matchMedia: () => ({ matches: false }), setInterval: () => 0 });
  return { E: LR.E, calls };
};
module.exports = { L, ROOT, read, absorb, load, battle, engineWith };
