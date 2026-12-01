// Capacités 4.1 : Onde de givre et Puits gravitationnel (BATTLE, RUN via les données) ; compétence de l'ami en coop jouée par l'hôte.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, battle } = require('./helpers.js');
const foe = (x, extra = {}) => Object.assign({ id: 900 + x, type: 'scarab', def: L.ENEMIES.scarab, x, alt: 0, vx: 0, va: 0, hp: 400, maxHp: 400, facing: -1, t: 0, atkT: 9, state: 'move', stT: 0,
  elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 34, h: 24, inside: true }, extra);
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.Bt.update(1 / 60); };

t('catalogue : deux capacités nouvelles, sans doublon, achetables et dessinées', () => {
  for (const id of ['cryo', 'vortex']) { const s = L.byId(L.SKILLS, id); assert.ok(s && s.price > 0 && s.cd >= 20 && s.dur > 0 && s.icon.startsWith('v:'), id); }
  assert.equal(new Set(L.SKILLS.map(s => s.id)).size, L.SKILLS.length);
});

t('Onde de givre : les ennemis proches sont figés puis ralentis, les lointains non ; les tirs ennemis proches disparaissent', () => {
  const g = battle(); g.W.phase = 'fight'; g.W.queue = []; g.PL.x = 300;
  const near = foe(420), far = foe(900); g.W.enemies.push(near, far);
  g.LR.B.hz.push({ k: 'orb', x: 380, a: 30, r: 9 }, { k: 'orb', x: 1000, a: 30, r: 9 });
  g.Bt.applySkill('cryo', { dur: 2 });
  assert.ok(near.stunT >= 2 && near.slowT >= 4 && !(far.stunT > 0));
  assert.equal(g.LR.B.hz.length, 1, 'seul le tir lointain reste');
});

t('Puits gravitationnel : il aspire les ennemis au sol et les blesse pendant sa durée, puis disparaît', () => {
  const g = battle(); g.W.phase = 'fight'; g.W.queue = []; g.PL.x = 300; g.PL.facing = 1; g.PL.inv = 1e9;
  const e = foe(560); g.W.enemies.push(e);
  g.Bt.applySkill('vortex', { dur: 3 }); const v = g.W.vortices[0];
  assert.ok(Math.abs(v.x - 470) < 1);
  run(g, 1); assert.ok(Math.abs(e.x - v.x) < 20 && e.hp < 400, `aspiré (${e.x}) et blessé (${e.hp})`);
  run(g, 3); assert.equal(g.W.vortices.length, 0);
});

t('coop : la compétence de l’ami part de SON personnage (une fois par appui) ; une compétence inconnue est ignorée', () => {
  const g = battle(); g.W.phase = 'fight'; g.W.queue = []; g.PL.x = 100;
  const ally = g.Bt.addAlly({ name: 'Bruno', char: 'nova', weapon: 'smg', mods: { hp: 6 } }); ally.x = 800;
  const nearAlly = foe(860), nearHost = foe(150); g.W.enemies.push(nearAlly, nearHost);
  const msg = { t: 'in', sn: 1, sk: 'cryo', sd: 2 };
  g.Bt.applyAllyInput(ally, msg); assert.ok(nearAlly.stunT > 0 && !(nearHost.stunT > 0), 'centrée sur l’ami');
  nearAlly.stunT = 0; g.Bt.applyAllyInput(ally, msg); assert.ok(!(nearAlly.stunT > 0), 'le même appui ne rejoue rien');
  g.Bt.applyAllyInput(ally, { t: 'in', sn: 2, sk: 'triche', sd: 99 }); // ignorée sans erreur
  g.Bt.applyAllyInput(ally, { t: 'in', sn: 3, sk: 'laser', sd: 99 }); assert.ok(ally.laser > 0 && ally.laser <= 15 && !(g.PL.laser > 0), 'laser de l’ami, durée bornée');
});
