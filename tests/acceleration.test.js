// 4.9 : ACCÉLÉRER LES VAGUES (BATTLE). Vagues proposées seulement si déjà atteintes, prix exact, partie assistée hors records et classements.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, load, battle } = require('./helpers.js');

const game = (patch = {}) => {
  const disk = new Map([['luma-rush-v2', JSON.stringify(Object.assign(L.freshSave(), patch))]]);
  const LR = load('js/progress.js', { D: L, E: absorb(), UI: absorb() }, { performance: { now: () => 1000 }, localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) } });
  const P = LR.P, play = (mode, sum, assisted) => { P.startGame(mode, false, assisted); return P.endGame(Object.assign({ mode, coins: 0, score: 0, dist: 0, wave: 1, kills: 0, near: 0, bosses: 0, rankStart: 99 }, sum), { coins: 1, xp: 1 }); };
  return { P, play, disk };
};

t('vagues proposées : seulement celles déjà atteintes sans aide, prix fixes, solde vérifié', () => {
  const s = L.freshSave(); s.bestWave = 52; s.coins = 9000;
  const o = Object.fromEntries(L.skipOptions(s).map(x => [x.wave, x]));
  assert.deepEqual(Object.keys(o).map(Number), [20, 30, 40, 50, 60, 75, 100]);
  assert.ok(!o[50].locked && o[60].locked && o[100].locked, 'vague 60 non atteinte : verrouillée');
  assert.ok(o[30].afford && !o[50].afford, 'solde insuffisant pour la vague 50');
  assert.equal(L.skipPrice(s, 30), 5000); assert.equal(L.skipPrice(s, 60), null); assert.equal(L.skipPrice(s, 33), null, 'vague hors liste refusée');
  s.assisted = { bestWave: 140, games: 3 };
  assert.ok(L.skipOptions(s).find(x => x.wave === 100).locked, 'un record assisté ne débloque pas d’accélération');
  for (const w of [20, 30, 40, 50, 60, 75]) assert.ok(L.WAVE_SKIP[w] < L.WAVE_SKIP[w === 75 ? 100 : w + (w === 60 ? 15 : 10)], 'prix croissants');
});

t('départ accéléré : vague choisie, bonus des vagues sautées choisis (conseillés), aucune récompense, PV pleins', () => {
  const g = battle();
  g.Bt.skipTo(30);
  assert.equal(g.W.wave, 29, 'la prochaine vague jouée est la 30');
  assert.equal(g.W.picks.length, 29, 'un bonus par vague sautée');
  assert.equal(g.W.coins, 0, 'aucun éclat des vagues sautées'); assert.equal(g.W.kills, 0); assert.equal(g.W.score, 0);
  assert.equal(g.PL.hp, g.PL.maxHp);
  assert.ok(g.PL.maxHp >= L.mods(L.freshSave(), 'luma').hp, 'PV jamais réduits');
  const h = battle(); h.Bt.skipTo(500); assert.equal(h.W.wave, L.XD.FROM - 1, 'jamais au-delà de la vague 100');
});

t('partie assistée : record assisté à part ; record BATTLE, tableau et succès de vague inchangés', () => {
  const g = game({ bestWave: 40 });
  const out = g.play('battle', { wave: 63, kills: 300, coins: 500 }, true);
  assert.ok(out.assisted);
  assert.equal(g.P.save.bestWave, 40, 'record classique intact');
  assert.equal(g.P.save.assisted.bestWave, 63); assert.equal(g.P.save.assisted.games, 1);
  assert.equal((g.P.save.board.battle || []).length, 0, 'pas dans le tableau BATTLE');
  assert.ok(!L.ACHIEVEMENTS.find(a => a.id === 'wave50').test(g.P.save), 'succès « vague 50 » non obtenu par une partie assistée');
  assert.equal(out.coins, 500, 'les éclats gagnés pendant la partie jouée restent acquis');
  const n = game({ bestWave: 40 }); n.play('battle', { wave: 63, kills: 300 }); assert.equal(n.P.save.bestWave, 63, 'partie normale : record mis à jour');
});

t('partie assistée reprise après fermeture : reste assistée', () => {
  const g = game({ bestWave: 40 });
  g.P.startGame('battle', false, true); g.P.checkpoint({ wave: 31, score: 0, coins: 0, kills: 0, char: 'luma', boost: L.newBoost(), hp: 3, maxHp: 3 });
  const saved = JSON.parse(g.disk.get('luma-rush-v2'));
  assert.equal(saved.resume.game.assisted, true);
  const h = game(saved); h.P.resume(); assert.equal(h.P.game.assisted, true);
  const old = L.sanitize(JSON.parse(JSON.stringify(Object.assign(L.freshSave(), { assisted: undefined }))));
  assert.deepEqual(old.assisted, { bestWave: 0, games: 0 }, 'ancienne sauvegarde : champ créé');
});

t('interface : paiement au lancement réel, une seule fois, jamais en « Revanche », partie non classée', () => {
  const ui = read('js/ui.js');
  assert.ok(/if \(skip\) \{ save\.coins -= skipPrice; P\.persist\(\); \}/.test(ui));
  assert.ok(/delete lastOpts\.skip/.test(ui), 'Revanche ne repaie pas');
  assert.ok(/save\.coins < skipPrice\)\) \{ UI\.toast/.test(ui), 'solde insuffisant : refus, rien payé');
  assert.ok(/coopGame \|\| skip \? null : m\)/.test(ui), 'hors classement');
  assert.ok(read('index.html').includes('id="skipBtn"'));
});
