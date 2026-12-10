// 3.5 — difficulté, bonus, armes, synergies, recommandations, reliques, sauvegarde et reprise.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, absorb, load, battle } = require('./helpers.js');
const Bd = require('../js/build.js');

// ───── Difficulté ─────
t('vagues : début inchangé, puis ennemis de plus en plus résistants et plus forts, sans dérive infinie', () => {
  assert.equal(L.enemyScale(1), 1); assert.ok(Math.abs(L.enemyScale(8) - 1.63) < 1e-9);
  let prev = 0; for (let w = 1; w <= 80; w++) { const k = L.enemyScale(w); assert.ok(k >= prev && k <= 12, 'vague ' + w); prev = k; }
  assert.ok(L.enemyScale(20) > 3.2 && L.enemyScale(30) > 5.5);
  assert.deepEqual([1, 14, 15, 28, 29, 99].map(L.damageBonus), [0, 0, 1, 1, 2, 2]);
  const cost = w => L.waveList(w, L.mulberry(w)).reduce((a, k) => a + L.ENEMIES[k].cost, 0);
  assert.ok(cost(48) <= 64 + 17 && cost(150) <= 64 + 78, 'les longues parties ne s’éternisent pas (4.9 : budget qui monte doucement après 20)');
});
t('boss du BATTLE : les deux premiers inchangés, les suivants nettement plus résistants, plafonnés', () => {
  for (const e of [0, 1]) assert.equal(L.battleBossScale(e, 10), L.bossScale(e, 10));
  assert.ok(L.battleBossScale(4, 10) > 2.9); assert.equal(L.battleBossScale(99, 50), 5);
});
t('dégâts subis : le bonus de vague s’applique réellement au joueur', () => {
  for (const [wave, lost] of [[3, 1], [16, 2], [30, 3]]) {
    const { Bt, W, PL } = battle(); W.wave = wave; PL.hp = PL.maxHp = 9; PL.inv = 0;
    const def = L.ENEMIES.scarab;
    W.enemies.push({ type: 'scarab', def, x: PL.x, alt: 0, vx: 0, va: 0, hp: 999, maxHp: 999, facing: 1, t: 0, atkT: 9, state: 'move', stT: 0, elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: def.w, h: def.h });
    Bt.update(1 / 120); assert.equal(9 - PL.hp, lost, 'vague ' + wave);
  }
});

// ───── Bonus de vague ─────
t('bonus plafonnés : même en choisissant toujours les mêmes, le build ne devient pas démesuré', () => {
  const s = { boost: L.newBoost(), hp: 5, maxHp: 5, baseHp: 5 };
  for (let i = 0; i < 40; i++) for (const b of L.WAVE_BOOSTS) L.applyBoost(b.id, s);
  const C = L.BOOST_CAPS;
  assert.deepEqual([s.boost.dmg, s.boost.rate, s.boost.speed, s.boost.cd, s.boost.crit, s.maxHp], [C.dmg, C.rate, C.speed, C.cd, C.crit, 10]);
  assert.ok(s.boost.dmg * s.boost.rate * (1 + s.boost.crit) <= 7.01);
  for (let i = 0; i < 50; i++) { const offer = L.offerBoosts(s, Math.random); assert.ok(offer.length >= 1 && offer.every(o => !L.boostMaxed(o.id, s))); }
  s.hp = 1; assert.ok(!L.boostMaxed('heal', s));
});
t('bonus : début de partie, trois propositions différentes', () => {
  const s = { boost: L.newBoost(), hp: 5, maxHp: 5, baseHp: 5 };
  for (let i = 0; i < 200; i++) assert.equal(new Set(L.offerBoosts(s, Math.random).map(x => x.id)).size, 3);
});

// ───── Armes : vraies mécaniques dans le vrai BATTLE ─────
const foe = (PL, x, alt = 0, extra = {}) => { const def = Object.assign({}, L.ENEMIES.turret, { fly: alt > 0 }); return Object.assign({ type: 'turret', def, x, alt, vx: 0, va: 0, hp: 9999, maxHp: 9999, facing: -1, t: 0, atkT: 99, state: 'move', stT: 0, elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 30, h: 44 }, extra); };
const shoot = (weaponId, setup, steps = 240) => {
  const { Bt, W, PL } = battle(); W.weapon = L.byId(L.WEAPONS, weaponId); Object.assign(PL, { x: 150, alt: 0, vy: 0, onGround: true, plat: null, inv: 999, facing: 1 });
  setup({ W, PL }); Bt.pressAttack(); Bt.releaseAttack(); const seen = [];
  for (let i = 0; i < steps; i++) { Bt.update(1 / 120); seen.push(W.enemies.map(e => 9999 - e.hp)); }
  return { W, PL, hurt: W.enemies.map(e => Math.round(9999 - e.hp)), seen };
};
t('Arc voltaïque : la foudre rebondit sur 2 voisins, pas au-delà ni trop loin', () => {
  const r = shoot('voltarc', ({ W, PL }) => W.enemies.push(foe(PL, 300), foe(PL, 380), foe(PL, 450), foe(PL, 520), foe(PL, 900)), 60);
  assert.deepEqual(Array.from(r.hurt, v => v > 0), [true, true, true, false, false]);
  assert.ok(Math.abs(r.hurt[1] - r.hurt[0] * 0.6) <= 1, String(r.hurt));
});
t('Canon à givre : l’ennemi touché agit nettement plus lentement, puis reprend', () => {
  const walk = frozen => { const { Bt, W, PL } = battle(); PL.inv = 999; PL.x = 100; const e = foe(PL, 500, 0, { type: 'scarab', speed: 100, slowT: frozen ? 1.6 : 0 }); W.enemies.push(e); for (let i = 0; i < 120; i++) Bt.update(1 / 120); return 500 - e.x; };
  assert.ok(walk(true) < walk(false) * 0.65);
  const r = shoot('frost', ({ W, PL }) => W.enemies.push(foe(PL, 260)), 40); assert.ok(r.W.enemies[0].slowT > 1);
});
t('Disque boomerang : il touche à l’aller et au retour, puis revient au joueur', () => {
  const r = shoot('disc', ({ W, PL }) => W.enemies.push(foe(PL, 250)));
  const base = L.byId(L.WEAPONS, 'disc').dmg;
  assert.ok(r.hurt[0] >= base * 2, 'deux touches : ' + r.hurt[0]); assert.equal(r.W.bullets.length, 0);
});
t('Mortier à gravité : atteint une cible en contrebas et blesse aussi ses voisins', () => {
  const r = shoot('mortar', ({ W, PL }) => { Object.assign(PL, { alt: 228, plat: { x: 150, w: 130, alt: 228 } }); W.enemies.push(foe(PL, 380), foe(PL, 430), foe(PL, 620)); });
  assert.ok(r.hurt[0] > 0 && r.hurt[1] > 0, String(r.hurt)); assert.equal(r.hurt[2], 0);
});
t('armes : aucune ne domine à la fois en dégâts et en groupe ; aucune n’est inutilisable', () => {
  const mods = Object.assign(L.mods(L.freshSave(), 'luma', [], 'none'), { ch: { attack: 'ranged', perk: {} }, dmg: 1, rate: 1 });
  const rows = L.WEAPONS.map(w => { const s = { mods, boost: L.newBoost(), weapon: w }; return { id: w.id, price: w.price, dps: Bd.dps(s), crowd: Bd.crowd(s) }; });
  for (const r of rows) assert.ok(r.dps >= 30 && r.dps <= 75, `${r.id} : ${r.dps.toFixed(0)} DPS`);
  for (const r of rows) assert.ok(!(r.dps > 62 && r.crowd > 1.6 && r.price < 2500), r.id + ' domine pour trop peu cher');
  for (const id of ['frost', 'voltarc', 'disc', 'mortar']) { const w = L.byId(L.WEAPONS, id); assert.ok(w.price > 0 && w.shot && (w.chain || w.slow || w.boomer || w.lob), id); }
});
t('armes : les nouvelles sont achetables et conservées par une version qui ne les connaît pas', () => {
  const s = L.sanitize({ coins: 5000 }); assert.ok(L.buy(s, 'weapon', 'voltarc').ok); L.syncVault(s);
  const old = JSON.parse(JSON.stringify(s)); old.weapons = ['blaster'];
  assert.ok(L.sanitize(old).weapons.includes('voltarc'));
});

// ───── Personnages et synergies ─────
const owner = (items, extra = {}) => L.sanitize(Object.assign({ xp: 1e6, items, chars: L.CHARACTERS.map(c => c.id) }, extra));
const relic = (eff, rarity) => L.ITEMS.find(i => i.eff === eff && (!rarity || i.rarity === rarity)).id;
t('chaque personnage a un avantage réel et un style', () => {
  for (const c of L.CHARACTERS) { assert.ok(c.perk.id !== 'none', c.id); assert.ok(L.STYLES[c.id], c.id); }
  const s = L.freshSave(); assert.ok(L.mods(s, 'pixel').rate > 1); assert.ok(L.mods(s, 'spectre').dashCd < 1);
});
t('synergies de reliques : seulement avec la paire complète ; affinité du personnage +30 %', () => {
  const a = relic('dmg', 'rare'), b = L.ITEMS.filter(i => i.eff === 'dmg')[3].id, s = owner([a, b], { relics: [a, null] });
  assert.ok(!L.mods(s, 'luma').synergies.includes('arsenal'));
  s.relics = [a, b]; assert.ok(L.mods(s, 'luma').synergies.includes('arsenal'));
  const it = L.byId(L.ITEMS, a); assert.equal(L.relicVal(it, 'nova'), Math.round(it.val * 1.3)); assert.equal(L.relicVal(it, 'luma'), it.val);
});
t('synergies d’arme : bon personnage ET bonne arme, jamais en mêlée', () => {
  const s = L.freshSave();
  assert.ok(L.mods(s, 'volt', [], 'voltarc').synergies.includes('volt_arc'));
  assert.equal(L.mods(s, 'volt', [], 'voltarc').chainBonus, 1);
  assert.deepEqual(L.mods(s, 'volt', [], 'blaster').synergies, []);
  assert.deepEqual(L.mods(s, 'kael', [], 'voltarc').synergies, []);
});

// ───── Recommandations ─────
const state = (over = {}) => {
  const save = L.freshSave(), charId = over.charId || 'luma', mods = L.mods(save, charId, [], over.weapon || 'blaster');
  return Object.assign({ charId, mods, boost: L.newBoost(), weapon: L.byId(L.WEAPONS, over.weapon || 'blaster'), skills: ['shield'], hp: mods.hp, maxHp: mods.hp, baseHp: mods.hp, wave: 3 }, over, { weapon: L.byId(L.WEAPONS, over.weapon || 'blaster') });
};
const all = L.WAVE_BOOSTS.map(b => b.id);
t('conseils : déterministes, et les gains annoncés sont ceux que le jeu applique', () => {
  const s = state(); assert.deepEqual(Bd.recommend(s, all), Bd.recommend(state(), all));
  const copy = Object.assign({}, s, { boost: Object.assign({}, s.boost) }), after = L.applyBoost('power', copy);
  assert.equal(Bd.evaluate(s, 'power').gain, `+${Math.round((Bd.dps(after) / Bd.dps(s) - 1) * 100)} % de dégâts par seconde`);
  assert.deepEqual(s.boost, L.newBoost(), 'l’évaluation ne modifie pas la partie');
});
t('conseils : santé critique → soin ; pleine santé → jamais le soin', () => {
  assert.equal(Bd.recommend(state({ hp: 1 }), ['power', 'heal', 'greed'])[0].id, 'heal');
  assert.notEqual(Bd.recommend(state(), ['power', 'heal', 'greed'])[0].id, 'heal');
});
t('conseils : le même choix change selon le build', () => {
  const offered = ['focus', 'swift', 'greed'];
  assert.equal(Bd.recommend(state({ skills: ['shield', 'laser', 'bomb'] }), offered)[0].id, 'focus');
  assert.equal(Bd.recommend(state({ charId: 'kael', skills: [] }), offered)[0].id, 'swift');
  assert.ok(Bd.evaluate(state({ skills: [] }), 'focus').score === 0);
  const frost = Bd.evaluate(state({ weapon: 'frost' }), 'rate'), plain = Bd.evaluate(state(), 'rate');
  assert.ok(frost.score > plain.score && /Ton arme/.test(frost.reason));
});
t('conseils : annoncent la vague suivante (boss, dégâts accrus) et les forces / faiblesses', () => {
  assert.equal(Bd.threat(4).boss, true); assert.equal(Bd.threat(14).harder, true); assert.equal(Bd.threat(3).harder, false);
  const weak = Bd.diagnose(state({ wave: 25, hp: 1 })).weak; assert.ok(weak.includes('Santé critique') && weak.includes('Dégâts faibles pour cette vague'));
  assert.ok(Bd.diagnose(state({ weapon: 'voltarc' })).strong.includes('Efficace contre les groupes'));
});
t('conseils : un bonus au plafond n’est jamais recommandé', () => {
  const s = state(); s.boost.dmg = L.BOOST_CAPS.dmg;
  assert.equal(Bd.evaluate(s, 'power').score, -1); assert.equal(Bd.recommend(s, ['power', 'greed'])[0].id, 'greed');
});

// ───── Reliques ─────
t('équipement automatique : meilleur que tout autre choix, et différent selon le mode', () => {
  const items = [relic('dmg', 'rare'), relic('hp', 'epic'), relic('coins', 'rare'), relic('cd', 'common'), relic('speed', 'rare')], s = owner(items);
  for (const mode of ['battle', 'run']) {
    const best = Bd.best(s, { mode });
    for (const a of items) for (const b of items) if (a !== b) assert.ok(Bd.score(s, [a, b], { mode }) <= best.score + 1e-9, mode);
    assert.ok(best.relics.every(id => !id || s.items.includes(id)));
  }
  assert.ok(!Bd.best(s, { mode: 'run' }).relics.includes(relic('hp', 'epic')), 'les PV ne servent à rien en RUN');
});
t('équipement automatique : un seul emplacement avant le niveau 12, rien sans relique', () => {
  const s = L.sanitize({ items: [relic('dmg'), relic('hp')] }); assert.equal(Bd.best(s, {}).relics[1], null);
  assert.deepEqual(Bd.best(L.freshSave(), {}).relics, [null, null, null, null, null]);
});
t('fiche : avantages et limites pour chacune des 72 reliques ; comparaison fidèle', () => {
  const s = owner(L.ITEMS.map(i => i.id));
  for (const it of L.ITEMS) { const f = Bd.info(s, it, {}); assert.ok(f.pros.length && f.cons.length && f.text, it.id); }
  const hp = relic('hp', 'epic'), dmg = relic('dmg', 'rare');
  const diff = Bd.compare(s, [dmg, null], [hp, null], { charId: 'luma', weaponId: 'blaster' });
  assert.ok(diff.find(d => d.key === 'hp').better); assert.equal(diff.find(d => d.key === 'dmg').better, false);
});

// ───── Sauvegarde ─────
const boot = (entries = {}, disk = new Map(Object.entries(entries))) => {
  const LR = load('js/progress.js', { D: L, E: absorb(), UI: absorb() }, { performance: { now: () => 1000 }, localStorage: { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: k => disk.delete(k) } });
  return { P: LR.P, disk, get: k => disk.get(k), json: k => JSON.parse(disk.get(k)) };
};
const old33 = () => JSON.stringify({ v: 2, coins: 4321, xp: 9000, best: 12345, bestWave: 14, chars: ['luma', 'kael'], char: 'kael', items: ['i1', 'i2'], relics: ['i1', null], stats: { games: 40 }, profile: { name: 'Ancien', avatar: 'kael' }, flags: { egg: true }, opts: { sfxVol: 0.3 } });
t('migration 3.3 → 3.5 : progression intacte, identifiant créé et stable, copie d’avant conservée telle quelle', () => {
  const raw = old33(), a = boot({ 'luma-rush-v2': raw }), s = a.P.save;
  assert.deepEqual([s.coins, s.xp, s.best, s.bestWave, s.char, s.profile.name, s.stats.games, s.flags.egg, s.opts.sfxVol], [4321, 9000, 12345, 14, 'kael', 'Ancien', 40, true, 0.3]);
  assert.deepEqual([s.chars, s.items, s.relics], [['luma', 'kael'], ['i1', 'i2'], ['i1', null, null, null, null]]);
  assert.match(s.saveId, /^[a-z0-9-]{8,}$/); assert.equal(a.get('luma-rush-v2-avant-' + L.VERSION), raw);
  const b = boot({}, a.disk); assert.equal(b.P.save.saveId, s.saveId); assert.equal(b.get('luma-rush-v2-avant-' + L.VERSION), raw, 'jamais réécrite');
});
t('sauvegarde illisible : restaurée depuis la copie, et les données abîmées sont gardées au lieu d’être écrasées', () => {
  const withBackup = boot({ 'luma-rush-v2': '{"coins": 99', 'luma-rush-v2-backup': old33() });
  assert.equal(withBackup.P.save.coins, 4321); assert.equal(withBackup.get('luma-rush-v2-corrompu'), '{"coins": 99');
  const alone = boot({ 'luma-rush-v2': '{"coins": 99' });
  assert.equal(alone.get('luma-rush-v2-corrompu'), '{"coins": 99', 'sans copie : les données restent récupérables');
  assert.ok(alone.P.warnings.length);
});
t('copie de secours : jamais remplacée par une progression moins avancée', () => {
  const a = boot({ 'luma-rush-v2': JSON.stringify(L.freshSave()), 'luma-rush-v2-backup': old33() });
  assert.equal(a.json('luma-rush-v2-backup').coins, 4321);
});
t('deux onglets : l’onglet en retard n’écrase pas la progression du plus récent', () => {
  const a = boot({ 'luma-rush-v2': old33() }), b = boot({}, a.disk);
  b.P.save.coins = 9999; assert.equal(b.P.persist(), true);
  a.P.save.coins = 1; assert.equal(a.P.persist(), false); assert.equal(a.P.isStale(), true);
  assert.equal(a.json('luma-rush-v2').coins, 9999);
});
t('transfert : le code d’export ne contient pas la partie en cours', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); a.P.checkpoint(snap(7));
  assert.ok(a.P.save.resume); assert.equal(L.decodeSave(L.encodeSave(a.P.save)).resume, null);
});

// ───── Reprise d'une partie ─────
const snap = wave => ({ wave, score: 5000, coins: 120, kills: 60, bossCount: 1, perfect: 2, boost: L.newBoost(), hp: 3, maxHp: 5, char: 'luma', weapon: 'blaster', loadout: ['shield', null, null], relics: [null, null], rankStart: 1 });
t('reprise : survit à plusieurs fermetures du jeu, avec la même identité de partie', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); const id = a.P.game.id; assert.equal(a.P.checkpoint(snap(7)), true);
  const b = boot({}, a.disk); assert.equal(b.P.save.resume.battle.wave, 7);
  assert.equal(b.P.resume().wave, 7); assert.equal(b.P.game.id, id);
  const c = boot({}, b.disk); assert.equal(c.P.resume().wave, 7, 'refermé pendant la vague reprise : rien n’est perdu');
  c.P.checkpoint(snap(8)); assert.equal(boot({}, c.disk).P.resume().wave, 8);
});
t('reprise : la vague 1 et le RUN se sauvegardent aussi', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); a.P.checkpoint(snap(1));
  assert.equal(boot({}, a.disk).P.resume().wave, 1);
  const r = boot({ 'luma-rush-v2': old33() }); r.P.startGame('run', false);
  const run = { char: 'luma', loadout: ['shield', null, null], relics: [null, null], sum: { mode: 'run', easy: false, hard: true, score: 900, dist: 420, coins: 33, bosses: 0, near: 0, livesUsed: 0, greed: false, rankStart: 1 }, keep: { dist: 9000, score: 900, coins: 33 } };
  r.P.checkpoint(run);
  const b = boot({}, r.disk); assert.equal(b.P.resume().keep.dist, 9000); assert.equal(b.P.game.mode, 'run');
  const before = b.P.save.coins, out = boot({}, b.disk).P.settle({ coins: 1, xp: 1 });
  assert.ok(out.coins >= 33 && before >= 0, 'les éclats d’une course abandonnée sont crédités');
});
t('reprise : une partie perdue n’est plus reprenable, même fermée pendant l’animation de défaite', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); a.P.checkpoint(snap(7)); a.P.noteDeath();
  const b = boot({}, a.disk); assert.equal(b.P.resume(), null);
  assert.equal(b.P.settle({ coins: 1, xp: 1 }).coins, 120, 'gains conservés');
});
t('reprise : abandonner crédite les gains une seule fois', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); a.P.checkpoint(snap(7));
  const before = a.P.save.coins, out = a.P.settle({ coins: 1, xp: 1 });
  assert.equal(out.coins, 120); assert.ok(a.P.save.coins >= before + 120); assert.equal(a.P.save.resume, null);
  assert.equal(a.P.settle({ coins: 1, xp: 1 }), null);
  assert.equal(boot({}, a.disk).P.save.resume, null);
});
t('reprise : une partie terminée efface son point de reprise ; une récompense de boss n’est jamais touchée deux fois', () => {
  const a = boot({ 'luma-rush-v2': old33() }); a.P.startGame('battle'); a.P.checkpoint(snap(5));
  const claim = `boss:${a.P.game.id}:b0`; assert.ok(a.P.reward({ coins: 500 }, claim, 'x'));
  const b = boot({}, a.disk); b.P.resume(); assert.equal(b.P.reward({ coins: 500 }, `boss:${b.P.game.id}:b0`, 'x'), null);
  b.P.endGame({ mode: 'battle', coins: 0, score: 1, wave: 5, kills: 1, rankStart: 1 }, { coins: 1, xp: 1 }); assert.equal(b.P.save.resume, null);
});
t('reprise : un point trafiqué ou incomplet est ignoré sans casser la sauvegarde', () => {
  for (const bad of [5, 'x', {}, { v: 1 }, { v: 1, game: { id: 'a' }, battle: { wave: -1 } }, { v: 1, game: { id: 'a' }, battle: Object.assign(snap(3), { char: 'inconnu' }) }]) assert.equal(L.sanitize({ coins: 5, resume: bad }).resume, null);
});
t('reprise : le BATTLE restaure vague, build et santé', () => {
  const { Bt, W, PL } = battle(); Bt.restore(Object.assign(snap(12), { boost: Object.assign(L.newBoost(), { dmg: 1.6 }) }));
  assert.deepEqual([W.wave, W.score, W.coins, PL.hp, PL.maxHp], [11, 5000, 120, 3, 5]);
  const again = Bt.snapshot(12); assert.equal(again.boost.dmg, 1.6); assert.equal(again.wave, 12);
});

// ───── Progression ─────
t('paliers de vagues : une seule fois, même après des centaines de récompenses ; vague parfaite et note', () => {
  const s = L.freshSave(); assert.ok(L.milestone(s, 10)); s.claimed = []; assert.equal(L.milestone(s, 10), null); assert.equal(L.milestone(s, 11), null);
  assert.equal(L.MILESTONES[15].weapon, 'mortar'); assert.ok(L.perfectBonus(20) > L.perfectBonus(2));
  assert.deepEqual([[4, 0], [8, 1], [12, 8], [22, 8]].map(x => L.battleGrade(...x)), ['C', 'B', 'A', 'S']);
});

// ───── Accueil après mise à jour ─────
t('ancien joueur : nouveautés d’abord, pseudo ensuite, menu à la fin ; rien à contourner', () => {
  const ui = read('js/ui.js');
  assert.ok(/if \(D\.isReturning\(save\) && save\.seenNews !== D\.NEWS_ID\) \{ showNews\(askName\); return; \}/.test(ui));
  assert.ok(/save\.seenNews = D\.NEWS_ID; save\.seenVersion = D\.VERSION; P\.persist\(\); then\(\);/.test(ui), 'marquées vues seulement après le bouton');
  assert.ok(L.isReturning(L.sanitize({ stats: { games: 1 } })) && !L.isReturning(L.freshSave()));
  assert.equal((ui.match(/save\.saveId/g) || []).length, 0, 'le pseudo ne touche pas à l’identifiant');
});
t('installation existante : mêmes adresse, identité et portée dans le manifeste', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.deepEqual([m.id, m.start_url, m.scope, m.display], ['./', './', './', 'fullscreen']);
});
