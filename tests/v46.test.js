// 4.6 : 4e emplacement de compétence (niveau 20), 2e arme (niveau 40), touches des anciennes versions conservées.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, battle } = require('./helpers.js');
const I = require('../js/input-core.js');
const xpFor = lvl => { let xp = 0; for (let l = 1; l < lvl; l++) xp += L.xpNeed(l); return xp; };
const at = lvl => Object.assign(L.freshSave(), { xp: xpFor(lvl) });

t('niveau 20 : 4 emplacements de compétence ; niveau 40 : 2 emplacements d’arme ; acquis d’office au-delà', () => {
  assert.equal(L.skillSlots(at(4)), 2); assert.equal(L.skillSlots(at(5)), 3); assert.equal(L.skillSlots(at(19)), 3);
  assert.equal(L.skillSlots(at(20)), 4); assert.equal(L.skillSlots(at(50)), 4);
  assert.equal(L.weaponSlots(at(39)), 1); assert.equal(L.weaponSlots(at(40)), 2); assert.equal(L.weaponSlots(at(50)), 2);
  assert.match(L.levelReward(20).note, /4e emplacement/); assert.match(L.levelReward(40).note, /2e emplacement d’arme/);
});

t('sauvegarde : 4e compétence et 2e arme gardées, valeurs invalides corrigées, ancienne sauvegarde intacte', () => {
  const s = at(45); s.skills.push('magnet', 'drone', 'second'); s.weapons.push('railgun');
  s.loadout = ['shield', 'magnet', 'drone', 'second']; s.weapon2 = 'railgun';
  const c = L.sanitize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(c.loadout, ['shield', 'magnet', 'drone', 'second']); assert.equal(c.weapon2, 'railgun');
  assert.equal(L.sanitize(Object.assign({}, c, { weapon2: 'inconnue' })).weapon2, null);
  assert.equal(L.sanitize(Object.assign({}, c, { weapon2: c.weapon })).weapon2, null, 'pas deux fois la même arme');
  const old = L.sanitize({ xp: 100, loadout: ['shield', null, null], weapon: 'blaster' }); // sauvegarde 4.5
  assert.deepEqual(old.loadout, ['shield', null, null, null]); assert.equal(old.weapon2, null);
});

t('touches : une configuration 4.5 personnalisée est conservée et complétée (compétence 4, arme, Vody) sans conflit', () => {
  const mine = I.defaultKeys(); delete mine.battle.skill4; delete mine.battle.swap; delete mine.battle.vody; delete mine.run.skill4;
  mine.battle.attack = ['KeyE']; // touche par défaut du changement d'arme déjà prise par le joueur
  const k = I.sanitizeKeys(JSON.parse(JSON.stringify(mine)));
  assert.deepEqual(k.battle.attack, ['KeyE'], 'réglage du joueur gardé');
  assert.deepEqual(k.battle.swap, ['KeyQ']); assert.deepEqual(k.battle.vody, ['KeyV']); assert.deepEqual(k.battle.skill4, ['Digit4', 'Numpad4']); assert.deepEqual(k.run.skill4, ['Digit4', 'Numpad4']);
});

t('tactile : 4 compétences, ⇄ et Vody sans chevauchement en portrait et paysage, sol inchangé', () => {
  for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [1024, 768], [1366, 1024]]) for (const mode of ['battle', 'run']) {
    const o = I.defaultLayout(w, h, { t: 0, r: 0, b: 0, l: 0 }, mode);
    assert.deepEqual(I.overlaps(o), [], `${mode} ${w}×${h}`);
    for (const p of Object.values(o)) assert.ok(p.x - p.d / 2 >= 0 && p.x + p.d / 2 <= w && p.y - p.d / 2 >= 0 && p.y + p.d / 2 <= h, `${mode} ${w}×${h} dans l’écran`);
    if (mode === 'battle') assert.ok(o.skill4 && o.swap && o.vody); else assert.ok(o.runSkill4);
  }
});

function armed(lvl, w2 = 'railgun') {
  const g = battle(), s = g.LR.P.save; Object.assign(s, at(lvl)); s.weapons.push('railgun', 'shotgun'); s.weapon = 'blaster'; s.weapon2 = w2;
  g.Bt.start(); g.W = g.Bt.get(); g.PL = g.Bt.player(); g.W.phase = 'fight'; g.W.queue = []; return g;
}
t('deux armes : changement en partie, délai court, charge perdue, cadence de la nouvelle arme ; rien sous le niveau 40', () => {
  const low = armed(39); assert.equal(low.Bt.canSwap(), false); assert.equal(low.Bt.swapWeapon(), false); assert.equal(low.W.weapon.id, 'blaster');
  const g = armed(40);
  assert.equal(g.Bt.canSwap(), true);
  g.PL.chg = 0.8; assert.equal(g.Bt.swapWeapon(), true);
  assert.equal(g.W.weapon.id, 'railgun'); assert.equal(g.PL.chg, 0); assert.ok(g.PL.atkCd >= 0.22 && g.PL.swapT > 0);
  assert.equal(g.Bt.swapWeapon(), false, 'pas de double changement instantané');
  for (let i = 0; i < 30; i++) g.Bt.update(1 / 60);
  assert.equal(g.Bt.swapWeapon(), true); assert.equal(g.W.weapon.id, 'blaster');
  const snap = g.Bt.snapshot(3); assert.equal(snap.weapon, 'blaster'); assert.equal(snap.weapon2, 'railgun');
  g.Bt.swapWeapon.call(null); for (let i = 0; i < 30; i++) g.Bt.update(1 / 60);
  g.Bt.restore(Object.assign(snap, { weapon: 'railgun', weapon2: 'blaster' }));
  assert.equal(g.W.weapon.id, 'railgun'); assert.equal(g.Bt.player().weapons[1].id, 'blaster', 'reprise : les deux armes reviennent');
});

t('coop : l’ami change d’arme une fois par appui, l’hôte applique, sa 2e arme vient de son profil borné', () => {
  const Co = require('../js/coop.js'), s = at(42); s.weapons.push('shotgun'); s.weapon2 = 'shotgun';
  const prof = Co.cleanProfile(JSON.parse(JSON.stringify(Co.profile(s, L))));
  assert.equal(prof.weapon2, 'shotgun');
  assert.equal(Co.cleanProfile(Co.profile(at(30), L)).weapon2, null, 'sous le niveau 40 : pas de 2e arme');
  const g = armed(40), ally = g.Bt.addAlly(Object.assign({}, prof, { mods: prof.stats }));
  assert.equal(ally.weapon.id, 'blaster');
  const msg = { ax: 0, ay: 0, jp: 0, dp: 0, sn: 0, sw: 1 };
  g.Bt.applyAllyInput(ally, msg); assert.equal(ally.weapon.id, 'shotgun');
  for (let i = 0; i < 30; i++) g.Bt.update(1 / 60);
  g.Bt.applyAllyInput(ally, msg); assert.equal(ally.weapon.id, 'shotgun', 'même compteur : pas de second changement');
  g.Bt.applyAllyInput(ally, Object.assign({}, msg, { sw: 2 })); assert.equal(ally.weapon.id, 'blaster');
  assert.equal(g.W.weapon.id, 'blaster', 'l’arme de l’hôte ne change pas');
  const st = JSON.parse(g.Bt.netState()); assert.equal(st.players[1].weaponId, 'blaster'); assert.ok(!('weapons' in st.players[1]), 'liste d’armes non envoyée');
});
