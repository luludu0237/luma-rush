// Quêtes, défis, succès et jours de jeu : déclenchement, progression, validation, récompense unique, sauvegarde.
// Vrais fichiers du jeu (data.js, progress.js).
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { L, read, absorb, load } = require('./helpers.js');
const T = require('../js/transfer.js');
const KEY = 'luma-rush-v2';
function device(disk = new Map()) {
  const toasts = [];
  const LR = load('js/progress.js', { D: L, E: absorb(), UI: absorb({ toast: a => toasts.push(a) }), Transfer: T }, { performance: { now: () => 1000 },
    localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: k => disk.delete(k) } });
  return { P: LR.P, disk, toasts, stored: () => JSON.parse(disk.get(KEY)) };
}
const snap = wave => ({ wave, score: 0, coins: 0, kills: 0, boost: L.newBoost(), hp: 3, maxHp: 5, char: 'luma' });
const END = { mode: 'battle', score: 0, wave: 1, kills: 0, coins: 0, bosses: 0, rankStart: 1 }, MODS = { coins: 1, xp: 1 };
const mission = (id, goal) => ({ id, goal, reward: 50, progress: 0, done: false });
const code = ['js/battle.js', 'js/run.js', 'js/session.js', 'js/progress.js'].map(read).join('\n');

test('déclenchement : chaque statistique d’une mission ou d’un défi est réellement émise par le jeu', () => {
  for (const m of L.MISSIONS.concat(L.DAILY)) assert.ok(new RegExp(`stat\\('${m.stat}'|'${m.stat}' : |\\? '${m.stat}'`).test(code), `${m.id} : « ${m.stat} » jamais émise`);
});

test('chaque mission : progresse, se valide une seule fois, paie une seule fois, et reste après rechargement', () => {
  for (const def of L.MISSIONS) {
    const d = device(), goal = def.goals[0];
    d.P.save.missions = [mission(def.id, goal)]; d.P.save.daily = null; d.P.save.weekly = null;
    d.P.startGame(def.stat === 'kills' || def.stat === 'wave' ? 'battle' : 'run');
    for (const set of [d.P.save.daily, d.P.save.weekly]) set.tasks.forEach(t => (t.done = true));
    const coins = d.P.save.coins, count = d.P.save.completed;
    if (def.stat === 'dist' || def.stat === 'wave') d.P.stat(def.stat, goal - 1, true); else d.P.stat(def.stat, goal - 1);
    assert.equal(d.P.save.missions[0].done, false, def.id + ' trop tôt');
    if (def.stat === 'dist' || def.stat === 'wave') d.P.stat(def.stat, goal, true); else d.P.stat(def.stat);
    assert.equal(d.P.save.missions[0].done, true, def.id + ' non validée');
    const paid = d.P.save.coins - coins; assert.ok(paid >= 50, def.id + ' récompense');
    d.P.stat(def.stat, goal, def.stat === 'dist' || def.stat === 'wave'); d.P.persist();
    assert.equal(d.P.save.completed, count + 1, def.id + ' comptée une fois');
    // Au rechargement, la mission terminée est comptée et remplacée par une nouvelle : elle ne peut pas être repayée.
    const again = device(d.disk); assert.equal(again.P.save.completed, count + 1, def.id + ' sauvegarde');
    assert.ok(!again.P.save.missions.some(m => m.done) && again.P.save.missions.length === 3, def.id + ' renouvelée');
    assert.equal(typeof L.byId(L.MISSIONS, def.id).text(goal), 'string');
  }
});

test('défis du jour et de la semaine : validés et payés une seule fois, même après rechargement', () => {
  const d = device(); d.P.save.missions = []; d.P.startGame('battle');
  for (const set of [d.P.save.daily, d.P.save.weekly]) for (const t of set.tasks) {
    const before = d.P.save.coins, stat = L.taskStat(t), left = t.goal - t.progress;
    if (!t.done) { d.P.stat(stat, stat === 'dist' ? (d.P.game.stats.dist || 0) + left : left, stat === 'dist'); }
    assert.ok(t.done, t.id); assert.ok(d.P.save.coins >= before, t.id);
  }
  assert.equal(d.toasts.filter(t => /^Défi/.test(String(t))).length, 6, 'six défis annoncés, une fois chacun');
  const again = device(d.disk);
  again.P.startGame('battle'); again.P.stat('kills', 500); again.P.stat('coins', 5000); again.P.stat('wavesCleared', 200);
  assert.ok(again.P.save.daily.tasks.concat(again.P.save.weekly.tasks).every(t => t.done));
  assert.equal(again.toasts.filter(t => /^Défi/.test(String(t))).length, 0, 'aucun défi repayé');
});

test('reprise après « Sauvegarder et quitter » : une vague rejouée ne compte pas deux fois, le reste compte', () => {
  const first = device(); first.P.save.missions = [mission('kills', 200)]; first.P.startGame('battle'); first.P.checkpoint(snap(2));
  for (let i = 0; i < 10; i++) first.P.stat('kills'); first.P.persist();
  let d = first;
  for (let round = 0; round < 3; round++) { d = device(d.disk); d.P.resume(); for (let i = 0; i < 10; i++) d.P.stat('kills'); d.P.persist(); }
  assert.deepEqual([d.P.save.stats.kills, d.P.save.missions[0].progress], [10, 10]);
  d = device(d.disk); d.P.resume(); for (let i = 0; i < 16; i++) d.P.stat('kills');
  assert.deepEqual([d.P.save.stats.kills, d.P.save.missions[0].progress], [16, 16], 'les 6 de plus comptent');
  // La vague suivante est écrite, puis rejouée : même règle.
  d.P.checkpoint(snap(3)); d.P.stat('kills', 4); d.P.persist();
  d = device(d.disk); d.P.resume(); d.P.stat('kills', 4); assert.equal(d.P.save.stats.kills, 20);
  // Sauvegarde écrite par la version précédente (sans « seen ») : rien n’est recompté au-delà du point de reprise.
  const old = d.stored(); delete old.resume.game.seen; d.disk.set(KEY, JSON.stringify(old));
  const o = device(d.disk); o.P.resume(); o.P.stat('kills', 2); assert.ok(o.P.save.stats.kills <= 22);
});

test('après la fin d’une partie, plus rien ne compte ; la partie terminée compte exactement une fois', () => {
  const d = device(); d.P.save.missions = [mission('jumps', 220), mission('games', 8)];
  d.P.startGame('run'); d.P.stat('jumps', 3); d.P.endGame(Object.assign({}, END, { mode: 'run', dist: 0, near: 0 }), MODS);
  d.P.stat('jumps', 15); d.P.stat('kills', 9);
  assert.deepEqual([d.P.save.stats.jumps, d.P.save.stats.kills, d.P.save.stats.games], [3, 0, 1]);
  assert.equal(d.P.save.missions.find(m => m.id === 'games').progress, 1);
  assert.equal(d.P.endGame(END, MODS), null, 'jamais terminée deux fois');
});

test('succès : chacun est atteignable, accordé et payé une seule fois, avec un titre s’il en a un', () => {
  const s = L.freshSave();
  Object.assign(s, { best: 60000, bestDist: 6000, bestWave: 100, xp: 5000000 });
  Object.assign(s.stats, { bosses: 12, wavesCleared: 30, coinsEarned: 20000, near: 60, kills: 600, elites: 30, games: 60 });
  s.chars = L.CHARACTERS.map(c => c.id); s.items = L.ITEMS.map(i => i.id); s.themes = L.THEMES.map(t => t.id); s.bosses = Object.fromEntries(['neant', 'roi', 'seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie'].map(id => [id, { kills: 1, seen: 1 }])); s.bestWave = 150; // 4.9 : boss des mondes 7 à 11
  Object.assign(s.flags, { noshield: true, bossNoHit: true, egg: true, konami: true, word: true, room: true, eclipse: true, duo150: true, roiCoop: true });
  const got = L.checkAchievements(s);
  assert.deepEqual(L.ACHIEVEMENTS.filter(a => !got.some(g => g.id === a.id)).map(a => a.id), [], 'inatteignables');
  const coins = s.coins; assert.deepEqual(L.checkAchievements(s), []); assert.equal(s.coins, coins);
  assert.deepEqual(L.checkAchievements(L.sanitize(JSON.parse(JSON.stringify(s)))), [], 'conservés après rechargement');
  assert.equal(L.checkAchievements(L.freshSave()).length, 0, 'aucun succès offert au départ');
});

test('jours de jeu : une récompense par jour, le compte ne repart jamais à zéro après une absence', () => {
  const day = n => L.dayKey(new Date(Date.now() - n * 86400000));
  for (const [last, count] of [[1, 6], [2, 6], [40, 13]]) {
    const d = device(); d.P.save.streak = { last: day(last), count, claimed: day(last) };
    assert.deepEqual(d.P.streakState(), { claimable: true, count: count + 1 }, `absence de ${last - 1} jour(s)`);
    const coins = d.P.save.coins; assert.ok(d.P.claimStreak()); assert.ok(d.P.save.coins > coins);
    assert.deepEqual(d.P.streakState(), { claimable: false, count: count + 1 }); assert.equal(d.P.claimStreak(), null);
    assert.equal(device(d.disk).P.claimStreak(), null, 'pas deux fois le même jour, même après rechargement');
  }
});
