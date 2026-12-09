// Lots 4 et 5 — équilibrage, difficultés, économie. La progression est le vrai js/progress.js, avec un faux stockage.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, load, battle } = require('./helpers.js');

const game = (patch = {}) => {
  const disk = new Map([['luma-rush-v2', JSON.stringify(Object.assign(L.freshSave(), patch))]]);
  const LR = load('js/progress.js', { D: L, E: absorb(), UI: absorb() }, { performance: { now: () => 1000 }, localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) } });
  const P = LR.P, play = (mode, sum, easy) => { P.startGame(mode, easy); return P.endGame(Object.assign({ mode, coins: 0, score: 0, dist: 0, wave: 1, kills: 0, near: 0, bosses: 0, rankStart: 99 }, sum), { coins: 1, xp: 1 }); };
  return { P, play, disk };
};

t('HARDCORE ne rend jamais un saut impossible, même en hypervitesse d’événement', () => {
  const air = (2 * L.JUMP_V) / L.GRAVITY, hard = L.DIFFICULTIES.hard;
  for (let sp = L.SPEED_BASE; sp <= L.SPEED_MAX * 1.3; sp += 5) assert.ok(L.gapFor(sp, 1e6, 0) * hard.gap > sp * air, 'vitesse ' + sp);
  assert.ok(hard.ramp > 1 && hard.gains > 1 && hard.aggr > 1);
});
t('chaque difficulté a son record et son tableau ; HARDCORE rapporte davantage', () => {
  const g = game();
  g.play('run', { score: 5000, dist: 500, coins: 100 });
  g.play('run', { score: 9000, dist: 700, coins: 100, hard: true });
  g.play('run', { score: 20000, dist: 900, coins: 100, easy: true }, true);
  assert.deepEqual([g.P.save.best, g.P.save.hard.best, g.P.save.easy.best], [5000, 9000, 20000]);
  assert.deepEqual([g.P.save.board.run.length, g.P.save.hard.board.length, g.P.save.easy.board.length], [1, 1, 1]);
  const a = game().play('run', { coins: 100, dist: 600 }), b = game().play('run', { coins: 100, dist: 600, hard: true });
  assert.equal(a.coins, 100); assert.equal(b.coins, 150); assert.ok(b.xpGot > a.xpGot);
});
t('un record HARDCORE débloque aussi les succès de score', () => {
  const s = L.freshSave(); s.hard.best = 12000; assert.ok(L.ACHIEVEMENTS.find(a => a.id === 'score10k').test(s));
});
t('seul le RUN normal est envoyé au classement entre amis (ni EASY, ni HARDCORE, ni reprise, ni Aventure, ni coop, ni partie accélérée)', () => {
  assert.ok(/LR\.Online\.begin\(easy \|\| hard \|\| resume \|\| adv \|\| coopGame \|\| skip \? null : m\)/.test(read('js/ui.js')));
});
t('petit gain garanti après une vraie partie, rien pour une partie abandonnée aussitôt', () => {
  assert.equal(game().play('run', { dist: 60 }).coins, 10);
  assert.equal(game().play('run', { dist: 10 }).coins, 0);
  assert.equal(game().play('battle', { kills: 3 }).coins, 10);
  assert.equal(game().play('battle', { kills: 1 }).coins, 0);
  assert.equal(game().play('run', { dist: 60, easy: true }, true).coins, 10);
  assert.equal(game().play('run', { dist: 900, coins: 50 }).coins, 50);
});
t('aide discrète : après 3 défaites au même endroit ; le bouclier n’existe qu’en EASY', () => {
  const s = L.freshSave(), die = (dist, extra) => L.noteDefeat(s, Object.assign({ mode: 'run', dist }, extra));
  assert.equal(die(300), null); assert.equal(die(310), null); assert.ok(die(320)); assert.equal(L.assistReady(s), false, 'en NORMAL : conseil seulement');
  assert.equal(die(900), null, 'autre endroit : compteur remis à zéro');
  die(100, { easy: true }); die(120, { easy: true }); die(130, { easy: true }); assert.equal(L.assistReady(s), true);
  assert.equal(L.assistReady(L.sanitize(JSON.parse(JSON.stringify(s)))), true);
});
t('jeton x2 : achat atomique, doublement une seule fois par partie, score et succès inchangés', () => {
  const g = game({ coins: 600 });
  assert.ok(L.buy(g.P.save, 'boost').ok); assert.equal(g.P.save.boosts, 1);
  const out = g.play('run', { coins: 400, dist: 800, score: 1000 }), before = g.P.save.coins, earned = g.P.save.stats.coinsEarned, best = g.P.save.best;
  assert.equal(g.P.doubleGains(out), true);
  assert.equal(g.P.save.coins, before + out.coins); assert.equal(g.P.save.boosts, 0);
  assert.equal(g.P.save.stats.coinsEarned, earned); assert.equal(g.P.save.best, best);
  g.P.save.boosts = 3; assert.equal(g.P.doubleGains(out), false, 'déjà doublé'); assert.equal(g.P.save.boosts, 3);
  assert.equal(JSON.parse(g.disk.get('luma-rush-v2')).coins, before + out.coins);
  g.P.startGame('run'); assert.equal(g.P.doubleGains(out), false, 'ancienne partie, nouvelle en cours');
  const poor = { coins: 10, boosts: 0 }; assert.equal(L.buy(Object.assign(L.freshSave(), poor), 'boost').ok, false);
  const full = Object.assign(L.freshSave(), { coins: 1e6, boosts: L.BOOST.max }); assert.equal(L.buy(full, 'boost').ok, false); assert.equal(full.coins, 1e6);
});
t('paliers de vitesse : zéro au départ, croissants, bornés', () => {
  assert.equal(L.speedTier(0), 0);
  let prev = 0;
  for (let d = 0; d < 2e6; d += 4000) { const k = L.speedTier(d); assert.ok(k >= prev); prev = k; }
  assert.ok(prev >= 4 && prev <= 5);
});
t('connexion : calendrier de 7 jours, jour courant et récompense du 7e jour', () => {
  for (const count of [1, 3, 7, 8, 13, 15]) {
    const w = L.streakWeek(count); assert.equal(w.length, 7); assert.equal(w.filter(x => x.current).length, 1);
    assert.equal(w.findIndex(x => x.current), (count - 1) % 7); assert.ok(w[6].loot);
    assert.equal(w[(count - 1) % 7].coins, L.streakReward(count).coins);
  }
});
t('vitesse et invincibilité : l’Hypervitesse, déjà en boutique, protège réellement en BATTLE', () => {
  const sk = L.byId(L.SKILLS, 'hyper'); assert.ok(sk.price > 0 && sk.cd >= sk.dur * 5);
  assert.ok(/if \(PL\.dead \|\| PL\.inv > 0 \|\| W\.hyper > 0 \|\| PL\.dashT > 0\) return;/.test(read('js/battle.js')));
});
t('partage : texte selon le mode et la difficulté', () => {
  assert.ok(L.shareText({ mode: 'run', score: 1234, dist: 99, hard: true }).includes('HARDCORE'));
  assert.ok(L.shareText({ mode: 'battle', wave: 7, kills: 30 }).includes('vague 7'));
});
t('boss moins agressifs : annonce de 0,65 s, cadence plafonnée, contact réduit de 15 %', () => {
  const src = read('js/bosses.js'); assert.ok(/const WINDUP = 0\.65;/.test(src));
  assert.ok(L.bossAggression(50, 50) <= 1.45 && L.bossAggression(3, 1) > L.bossAggression(0, 1));
  const B = load('js/bosses.js', { D: L, E: absorb(), UI: absorb(), G: {} }).B;
  const b = B.create(L.byId(L.BOSSES, 'magma'), 'battle', 1, 1); b.x = 300; const full = B.box(b), hit = B.bodyBox(b);
  assert.ok(Math.abs(hit.w - full.w * 0.85) < 1e-9 && hit.x > full.x);
  assert.ok(L.SECRET_BOSS.scale < 1 && L.SECRET_BOSS.aggr === 1);
});
t('Easter Egg : l’œuf doré reste atteignable au double saut', () => {
  const apex = v => (v * v) / (2 * L.GRAVITY), reach = apex(L.JUMP_V) + apex(L.DBL_V) + L.PBOX.stand[1] + L.PBOX.stand[3];
  assert.ok(reach >= 250, 'portée ' + reach.toFixed(0));
});
t('sauvegarde 3.3 : les nouveaux champs sont ajoutés sans rien modifier', () => {
  const old = { v: 2, coins: 321, best: 4000, lives: 7, easy: { best: 55, bestDist: 6, board: [] } };
  const s = L.sanitize(old);
  assert.deepEqual([s.coins, s.best, s.lives, s.easy.best, s.hard.best, s.boosts, s.difficulty], [321, 4000, 7, 55, 0, 0, 'normal']);
});
