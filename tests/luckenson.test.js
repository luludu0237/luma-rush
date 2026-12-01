// Luckenson (4.4) : pare-feu qui bloque un coup puis se recharge, seconde vie « Rollback » une fois par partie (BATTLE, RUN, coop).
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, battle } = require('./helpers.js');
const foe = (x, extra = {}) => Object.assign({ id: 900 + x, type: 'scarab', def: L.ENEMIES.scarab, x, alt: 0, vx: 0, va: 0, hp: 400, maxHp: 400, facing: -1, t: 0, atkT: 9, state: 'move', stT: 0,
  elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 34, h: 24, inside: true }, extra);
function lk() {
  const g = battle(), m = L.mods(L.freshSave(), 'luckenson'); Object.assign(g.LR.G.mods, { firewall: m.firewall, rollback: m.rollback });
  g.LR.G.trySecond = () => false; g.W.phase = 'fight'; g.W.queue = []; g.LR.UI.onDeath = () => { g.over = (g.over || 0) + 1; }; return g;
}
const hit = (g, n = 1) => { g.PL.inv = 0; g.PL.dashT = 0; g.Bt.api.hurt(n); };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.Bt.update(1 / 60); };

t('fiche : plus fort que la moyenne sans être Bastion (PV et vitesse), dégâts +12 %, pare-feu 15 s, une seconde vie', () => {
  const s = L.freshSave(), m = L.mods(s, 'luckenson'), b = L.mods(s, 'bastion');
  assert.equal(m.hp, 6); assert.ok(b.hp > m.hp, 'Bastion reste le plus résistant en PV'); assert.equal(m.dmg, 1.12); assert.equal(m.firewall, 15); assert.equal(m.rollback, 1);
  assert.equal(L.mods(s, 'luma').rollback, 0, 'aucun autre personnage ne change');
});

t('pare-feu : le premier coup est bloqué, le suivant passe, il revient 15 s plus tard', () => {
  const g = lk(), hp0 = g.PL.hp;
  hit(g); assert.equal(g.PL.hp, hp0, 'bloqué'); hit(g); assert.equal(g.PL.hp, hp0 - 1, 'recharge en cours : le coup passe');
  run(g, 15.2); const hp1 = g.PL.hp; hit(g); assert.equal(g.PL.hp, hp1, 'de nouveau prêt');
});

t('Rollback : à 0 PV il revient une seule fois (60 % des PV, invulnérable, ennemis proches touchés et repoussés) ; la fois suivante, c’est la fin', () => {
  const g = lk(); g.PL.fwT = 99; g.PL.x = 300; const e = foe(360), far = foe(900); g.W.enemies.push(e, far);
  g.PL.hp = 1; hit(g);
  assert.ok(!g.PL.dead && g.PL.hp === Math.ceil(g.PL.maxHp * 0.6) && g.PL.inv >= 3, 'revenu');
  assert.ok(e.hp < 400 && e.x > 360 && !(far.hp < 400), 'onde de choc autour de lui seulement');
  assert.equal(g.over || 0, 0);
  g.PL.hp = 1; hit(g); assert.ok(g.PL.dead && g.over === 1, 'une seule seconde vie');
});

t('coop : l’ami Luckenson garde son pare-feu et sa seconde vie (profil borné)', () => {
  const Co = require('../js/coop.js'), s = L.freshSave(); s.char = 'luckenson'; s.chars.push('luckenson');
  const p = Co.cleanProfile(JSON.parse(JSON.stringify(Co.profile(s, L))));
  assert.equal(p.stats.firewall, 15); assert.equal(p.stats.rollback, 1);
  assert.equal(Co.cleanProfile({ stats: { firewall: 999, rollback: 5 } }).stats.firewall, 15, 'valeurs bornées');
});
