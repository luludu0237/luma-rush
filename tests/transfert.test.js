// Transfert de sauvegarde : rien n'est perdu, rien n'est écrasé sans comparaison, copie de secours et retour arrière.
// Les vrais fichiers du jeu sont chargés (data.js, transfer.js, progress.js).
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execSync } = require('node:child_process');
const { L, ROOT, absorb, load } = require('./helpers.js');
const T = require('../js/transfer.js');
const KEY = 'luma-rush-v2', BACKUP = 'luma-rush-v2-avant-import';

function device(seed = {}, disk = new Map(Object.entries(seed))) {
  const fail = { keys: new Set() };
  const LR = load('js/progress.js', { D: L, E: absorb(), UI: absorb(), Transfer: T }, { performance: { now: () => 1000 }, localStorage: {
    getItem: k => disk.get(k) ?? null, removeItem: k => disk.delete(k),
    setItem: (k, v) => { if (fail.keys.has(k)) throw new Error('QuotaExceededError'); disk.set(k, String(v)); } } });
  return { P: LR.P, disk, fail, stored: () => JSON.parse(disk.get(KEY)) };
}
// Une sauvegarde avancée qui remplit toutes les familles de données importantes.
function rich() {
  const s = L.freshSave();
  Object.assign(s, { xp: 48000, coins: 12345, best: 99000, bestDist: 4200, bestWave: 31, completed: 14, boosts: 2, title: '', difficulty: 'hard', lives: 3 });
  s.chars = L.CHARACTERS.map(c => c.id); s.char = 'kael'; s.skins = L.SKINS.map(k => k.id); s.skills = L.SKILLS.map(k => k.id); s.weapons = L.WEAPONS.map(w => w.id); s.weapon = 'disc';
  s.items = L.ITEMS.map(i => i.id); s.relics = [s.items[0], s.items[1]]; s.loadout = [s.skills[0], s.skills[1], null]; s.themes = L.THEMES.map(t => t.id); s.theme = s.themes[1];
  s.upgrades = Object.fromEntries(L.UPGRADES.map(u => [u.id, 2])); for (const a of L.ACHIEVEMENTS.slice(0, 20)) s.ach[a.id] = 1700000000000;
  s.bosses = { omega: { kills: 6, seen: 9 }, racines: { kills: 2, seen: 3 } };
  Object.assign(s.stats, { games: 240, runs: 120, battles: 120, playTime: 36000, coinsEarned: 90000, bosses: 8, wavesCleared: 600, kills: 7000, elites: 90, near: 300, dist: 400000 });
  s.easy = { best: 1200, bestDist: 900, board: [] }; s.hard = { best: 8000, bestDist: 1500, board: [] };
  s.profile = { name: 'Voyageur', avatar: 'kael' }; s.flags.pseudoChosen = true;
  return L.sanitize(JSON.parse(JSON.stringify(s)));
}
const without = (s, ...keys) => { const o = JSON.parse(JSON.stringify(s)); for (const k of keys) delete o[k]; return o; };

test('envoi puis lecture : TOUTES les données sont conservées, en fichier comme en code', () => {
  const s = rich();
  for (const text of [L.exportJson(s), L.encodeSave(s)]) {
    const got = T.read(text);
    assert.ok(got.checked, 'empreinte vérifiée');
    assert.deepEqual(without(got.save, 'resume', 'appVersion'), without(s, 'resume', 'appVersion'));
    assert.equal(T.compare(s, got.save).verdict, 'identique');
  }
});

test('contrôle avant transfert : fichier abîmé, tronqué, étranger ou plus récent refusé ; ancien export de la 3.3 accepté', () => {
  const text = L.exportJson(rich());
  assert.throws(() => T.read(text.replace('"coins":12345', '"coins":99999')), /abîmé/);
  assert.throws(() => T.read(text.slice(0, Math.floor(text.length / 2))), /illisible/);
  assert.throws(() => T.read('{"app":"autre","save":{}}'), /pas une sauvegarde/);
  assert.throws(() => T.read(''), /Aucun code/);
  const future = rich(); future.appVersion = '99.0.0';
  assert.throws(() => T.read(L.exportJson(future)), /plus récente/);
  // Export produit par le VRAI code de la version 3.3 publiée (commit 39f8055), sans empreinte.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-main-'));
  try {
    for (const f of ['js/data.js', 'js/input-core.js']) fs.writeFileSync(path.join(dir, path.basename(f)), execSync(`git show 39f8055:${f}`, { cwd: ROOT }));
    const Old = require(path.join(dir, 'data.js')), old = Old.sanitize({ coins: 4321, xp: 9000, best: 777, chars: ['luma', 'kael'], items: ['i1', 'i2'], stats: { games: 40 }, profile: { name: 'Ancien', avatar: 'kael' } });
    for (const exported of [Old.exportJson(old), Old.encodeSave(old)]) {
      const got = T.read(exported);
      assert.equal(got.checked, false);
      assert.deepEqual([got.save.coins, got.save.xp, got.save.best, got.save.chars, got.save.items, got.save.stats.games, got.save.profile.name], [4321, 9000, 777, ['luma', 'kael'], old.items, 40, 'Ancien']);
      assert.equal(T.compare(old, got.save).verdict, 'identique');
    }
    // Et la version publiée sait toujours lire un export de la nouvelle version (retour possible).
    assert.equal(Old.decodeSave(L.exportJson(rich())).coins, 12345);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('comparaison : plus avancée, moins avancée, conflit ; les consommables dépensés ne comptent pas comme perte', () => {
  const here = rich(), more = rich(); more.xp += 1000; more.coins += 10;
  assert.equal(T.compare(here, more).verdict, 'avance'); assert.equal(T.compare(more, here).verdict, 'recul');
  assert.equal(T.compare(here, L.freshSave()).verdict, 'recul');
  const split = rich(); split.xp += 5000; split.items = split.items.slice(1);
  const c = T.compare(here, split); assert.equal(c.verdict, 'conflit'); assert.ok(c.rows.find(r => r.label === 'Reliques et objets').lost);
  // Même nombre d'objets, mais pas les mêmes : c'est signalé.
  const swapped = rich(), a = rich(); a.items = a.items.slice(0, -1); swapped.items = swapped.items.slice(1);
  assert.equal(T.compare(a, swapped).verdict, 'conflit');
  const spent = rich(); spent.boosts = 0; spent.lives = 0;
  assert.equal(T.compare(here, spent).verdict, 'identique');
});

test('remplacement : copie de secours, relecture, puis annulation qui rend tout, partie en pause comprise', () => {
  const old = rich(); old.coins = 50; old.xp = 100; old.seenNews = L.NEWS_ID;
  const d = device({ [KEY]: JSON.stringify(old) });
  d.P.startGame('battle'); d.P.checkpoint({ wave: 4, score: 10, coins: 5, kills: 2, boost: L.newBoost(), hp: 3, maxHp: 5, char: 'luma' });
  const before = d.stored();
  const incoming = T.read(L.exportJson(rich())).save;
  assert.deepEqual(d.P.replace(incoming), { ok: true });
  assert.deepEqual([d.stored().coins, d.stored().xp, d.stored().resume, d.stored().seenNews], [12345, 48000, null, L.NEWS_ID], 'les nouveautés vues sur cet appareil le restent');
  assert.equal(JSON.parse(d.disk.get(BACKUP)).coins, before.coins);
  assert.deepEqual(d.P.undoImport(), { ok: true });
  assert.deepEqual([d.stored().coins, d.stored().xp, d.stored().resume.battle.wave], [before.coins, before.xp, 4]);
  assert.equal(JSON.parse(d.disk.get(BACKUP)).coins, 12345, 'l’annulation est elle-même réversible');
});

test('remplacement : trois copies conservées', () => {
  const d = device({ [KEY]: JSON.stringify(rich()) });
  for (const coins of [1, 2, 3, 4]) { const s = rich(); s.coins = coins; assert.ok(d.P.replace(s).ok); }
  assert.deepEqual([BACKUP, BACKUP + '-2', BACKUP + '-3'].map(k => JSON.parse(d.disk.get(k)).coins), [3, 2, 1]);
});

test('échec : sans copie de secours rien ne change ; écriture ratée ou autre onglet : la progression précédente reste', () => {
  const start = rich(); start.coins = 700;
  const incoming = () => { const s = rich(); s.coins = 9; return s; };
  const noBackup = device({ [KEY]: JSON.stringify(start) }); const raw = noBackup.disk.get(KEY); noBackup.fail.keys.add(BACKUP);
  const r1 = noBackup.P.replace(incoming()); assert.equal(r1.ok, false); assert.match(r1.error, /rien n’a été modifié/);
  assert.equal(noBackup.disk.get(KEY), raw); assert.equal(noBackup.P.save.coins, 700);
  const noWrite = device({ [KEY]: JSON.stringify(start) }); noWrite.fail.keys.add(KEY);
  const r2 = noWrite.P.replace(incoming()); assert.equal(r2.ok, false); assert.match(r2.error, /précédente/);
  assert.equal(noWrite.P.save.coins, 700); assert.equal(noWrite.stored().coins, 700);
  const tab = device({ [KEY]: JSON.stringify(start) }); device({}, tab.disk); // un second onglet prend la main
  const r3 = tab.P.replace(incoming()); assert.equal(r3.ok, false); assert.match(r3.error, /autre onglet/); assert.equal(tab.stored().coins, 700);
});

test('code court (4.1) : compressé, vérifié, sans session en ligne ; un code abîmé est refusé avant toute restauration', async () => {
  const TRs = require('../js/transfer.js'), Ds = require('../js/data.js'), s = Ds.freshSave();
  s.coins = 1234; s.chars.push('pixel'); s.adventure = { done: { prologue: true, fork: true } };
  const code = await TRs.pack(s), long = Ds.encodeSave(s);
  assert.ok(code.startsWith('LR4.') && code.length * 2 < long.length, `${code.length} contre ${long.length}`);
  assert.ok(/^LR4\.[A-Za-z0-9_-]+$/.test(code), 'copiable tel quel : ni espace ni signe spécial');
  const back = TRs.read(await TRs.unpack(code)).save;
  assert.equal(back.coins, 1234); assert.ok(back.chars.includes('pixel')); assert.equal(back.adventure.done.fork, true);
  assert.equal(TRs.read(await TRs.unpack(long)).save.coins, 1234, 'l’ancien code long reste accepté');
  await assert.rejects(TRs.unpack(code.slice(0, -12)), /abîmé/);
  assert.ok(!/session|token|password/i.test(await TRs.unpack(code)));
});
