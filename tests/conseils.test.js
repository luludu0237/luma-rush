// 4.0 phase 1 : conseils de vague appuyés sur le journal de la partie, reliques comparées à l'équipement actuel.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');
const Bd = require('../js/build.js');

const state = (over = {}) => {
  const save = L.freshSave(), charId = over.charId || 'luma', mods = L.mods(save, charId, [], 'blaster');
  return Object.assign({ charId, mods, boost: L.newBoost(), weapon: L.byId(L.WEAPONS, 'blaster'), skills: ['shield'], hp: mods.hp, maxHp: mods.hp, baseHp: mods.hp, wave: 3 }, over);
};
// Une vague jouée : f reçoit le journal pour y écrire les mesures.
const played = (f, wave = 3) => { const log = Bd.newLog(); f(log); Bd.logClose(log, wave); return log; };
const all = L.WAVE_BOOSTS.map(b => b.id);

t('journal : dégâts par source, 3 dernières vagues gardées, reprise abîmée remplacée', () => {
  const log = Bd.newLog();
  Bd.logHurt(log, 1, 'wasp'); Bd.logHurt(log, 2, 'wasp'); Bd.logHurt(log, 1, 'effet');
  assert.deepEqual(log.cur.taken, { wasp: 3, effet: 1 }); assert.equal(log.cur.lost, 4); assert.equal(log.cur.hits, 3);
  for (let w = 1; w <= 5; w++) Bd.logClose(log, w);
  assert.deepEqual(log.waves.map(w => w.wave), [3, 4, 5]);
  assert.deepEqual(Bd.logFrom(undefined), Bd.newLog());
  assert.deepEqual(Bd.logFrom({ cur: 1 }), Bd.newLog());
  assert.equal(Bd.logFrom(log), log);
  assert.deepEqual(JSON.parse(JSON.stringify(log)), log, 'le journal tient dans le point de reprise');
});

t('sans mesure, les conseils restent ceux du build seul', () => {
  const s = state();
  assert.deepEqual(Bd.recommend(s, all, Bd.newLog()), Bd.recommend(s, all));
  const r = Bd.read(Bd.newLog(), s);
  assert.deepEqual([r.offense, r.defense, r.mobility, r.lines.length], [1, 1, 1, 0]);
});

t('joueur blessé : la défense monte et le conseil cite la vraie source', () => {
  const s = state({ hp: 3 }), offered = ['power', 'vital', 'greed'];
  const log = played(l => { Bd.logHurt(l, 2, 'wasp'); Bd.logHurt(l, 1, 'effet'); Bd.logTick(l, 20, true, false); Bd.logDeal(l, 2000); });
  const without = Bd.recommend(s, offered), withLog = Bd.recommend(s, offered, log);
  assert.equal(without[0].id, 'power', 'sans journal la puissance passe devant');
  assert.equal(withLog[0].id, 'vital');
  assert.deepEqual(withLog[0].why, { k: 'hurt', top: { key: 'wasp', hp: 2 } });
  assert.deepEqual(Bd.recommend(s, offered, log), withLog, 'déterministe');
});

t('ennemis lents à tomber : l’attaque monte, avec la mesure ; rapides : rien ne change', () => {
  const s = state();
  const slow = played(l => { for (let i = 0; i < 4; i++) Bd.logKill(l, 3.2); Bd.logKill(l, -1); });
  const r = Bd.read(slow, s);
  assert.equal(r.killT, 3.2); assert.equal(r.offense, 1.3); assert.ok(r.lines.some(x => x.k === 'slow'));
  const power = Bd.recommend(s, ['power'], slow)[0];
  assert.equal(power.score, Math.round(Bd.evaluate(s, 'power').score * 1.3 * 10) / 10);
  assert.deepEqual(power.why, { k: 'slow', killT: 3.2 });
  const fast = Bd.read(played(l => { for (let i = 0; i < 6; i++) Bd.logKill(l, 0.9); }), s);
  assert.deepEqual([fast.killT, fast.offense], [0.9, 1]);
  const few = Bd.read(played(l => { for (let i = 0; i < 3; i++) Bd.logKill(l, 9); }), s);
  assert.equal(few.killT, null, 'moins de 4 éliminations : aucune conclusion');
});

t('vague sans dégât : priorité à l’attaque ; moins de 8 s de combat : pas de style', () => {
  const s = state();
  const clean = Bd.read(played(l => { Bd.logTick(l, 30, true, true); Bd.logDeal(l, 99999); }), s);
  assert.deepEqual([clean.offense, clean.defense], [1.15, 0.8]);
  const short = Bd.read(played(l => { Bd.logTick(l, 5, true, false); Bd.logDeal(l, 1); }), s);
  assert.equal(short.style, null); assert.equal(short.offense, 1);
});

t('style mesuré : en mouvement avec un build rapide, la vitesse est conseillée', () => {
  const s = state({ boost: Object.assign(L.newBoost(), { speed: 1.12 }) });
  const log = played(l => { Bd.logTick(l, 30, true, true); Bd.logDeal(l, 99999); });
  const r = Bd.read(log, s);
  assert.equal(r.style, 'mobile'); assert.equal(r.mobility, 1.3);
  assert.deepEqual(Bd.recommend(s, ['swift'], log)[0].why, { k: 'fast' });
});

t('synergie active : le bonus qui la renforce est mis en avant', () => {
  const dmg = L.ITEMS.filter(i => i.eff === 'dmg').map(i => i.id);
  const save = L.freshSave(); save.items = dmg.slice(0, 2);
  const mods = L.mods(save, 'luma', dmg.slice(0, 2), 'blaster');
  assert.ok(mods.synergies.includes('arsenal'));
  const s = state({ mods });
  const log = played(l => { Bd.logTick(l, 30, true, true); Bd.logDeal(l, 99999); Bd.logHurt(l, 1, 'skel'); });
  const p = Bd.recommend(s, ['power'], log)[0];
  assert.ok(p.score > Bd.evaluate(s, 'power').score);
});

t('reliques : mieux / moins bien que l’équipement actuel, synergies gagnées, rang de valeur', () => {
  const save = L.freshSave(), dmg = L.ITEMS.filter(i => i.eff === 'dmg'), weak = dmg.find(i => i.rarity === 'common'), strong = dmg.find(i => i.rarity === 'mythic');
  const xp = L.ITEMS.find(i => i.eff === 'xp' && i.rarity === 'common');
  save.items = [weak.id, strong.id, xp.id]; save.relics = [weak.id, null];
  const ctx = { mode: 'battle' };
  assert.deepEqual(Bd.swapGain(save, weak.id, ctx), { gain: 0, slot: -1, on: true });
  assert.ok(Bd.swapGain(save, strong.id, ctx).gain > 0.5);
  assert.ok(Bd.swapGain(save, xp.id, ctx).gain < -0.5);
  const hp = L.ITEMS.find(i => i.eff === 'hp');
  save.items.push(hp.id); // seules les reliques possédées comptent
  assert.deepEqual(Bd.synergyDiff(save, [weak.id, null], [weak.id, hp.id], ctx), { gained: ['colosse'], lost: [] });
  assert.deepEqual(Bd.synergyDiff(save, [weak.id, hp.id], [weak.id, null], ctx), { gained: [], lost: ['colosse'] });
  assert.equal(Bd.rank(strong).place, 1); assert.equal(Bd.rank(strong).max, 25);
  assert.equal(Bd.rank(weak).place, Bd.rank(weak).of - L.ITEMS.filter(i => i.eff === 'dmg' && i.val === weak.val).length + 1);
  assert.deepEqual(Bd.placed(['a', 'b'], 0, 'b'), ['b', 'a'], 'déplacer une relique échange les emplacements');
});
