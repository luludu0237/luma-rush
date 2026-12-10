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
  assert.equal(L.skillSlots(at(20)), 4); assert.equal(L.skillSlots(at(29)), 4); assert.equal(L.skillSlots(at(30)), 5); assert.equal(L.skillSlots(at(50)), 5); // 4.9 : 5e au niveau 30
  assert.equal(L.weaponSlots(at(39)), 1); assert.equal(L.weaponSlots(at(40)), 2); assert.equal(L.weaponSlots(at(50)), 2);
  assert.match(L.levelReward(20).note, /4e emplacement/); assert.match(L.levelReward(40).note, /2e emplacement d’arme/);
});

t('sauvegarde : 4e compétence et 2e arme gardées, valeurs invalides corrigées, ancienne sauvegarde intacte', () => {
  const s = at(45); s.skills.push('magnet', 'drone', 'second'); s.weapons.push('railgun');
  s.loadout = ['shield', 'magnet', 'drone', 'second']; s.weapon2 = 'railgun';
  const c = L.sanitize(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(c.loadout, ['shield', 'magnet', 'drone', 'second', null]); assert.equal(c.weapon2, 'railgun');
  assert.equal(L.sanitize(Object.assign({}, c, { weapon2: 'inconnue' })).weapon2, null);
  assert.equal(L.sanitize(Object.assign({}, c, { weapon2: c.weapon })).weapon2, null, 'pas deux fois la même arme');
  const old = L.sanitize({ xp: 100, loadout: ['shield', null, null], weapon: 'blaster' }); // sauvegarde 4.5
  assert.deepEqual(old.loadout, ['shield', null, null, null, null]); assert.equal(old.weapon2, null);
});

t('touches : une configuration 4.5 personnalisée est conservée et complétée (compétence 4, arme, Vody) sans conflit', () => {
  const mine = I.defaultKeys(); delete mine.battle.skill4; delete mine.battle.skill5; delete mine.run.skill5; delete mine.battle.swap; delete mine.battle.vody; delete mine.run.skill4;
  mine.battle.attack = ['KeyE']; // touche par défaut du changement d'arme déjà prise par le joueur
  const k = I.sanitizeKeys(JSON.parse(JSON.stringify(mine)));
  assert.deepEqual(k.battle.attack, ['KeyE'], 'réglage du joueur gardé');
  assert.deepEqual(k.battle.swap, ['KeyQ']); assert.deepEqual(k.battle.vody, ['KeyV']); assert.deepEqual(k.battle.skill4, ['Digit4', 'Numpad4']); assert.deepEqual(k.run.skill4, ['Digit4', 'Numpad4']); assert.deepEqual(k.battle.skill5, ['Digit5', 'Numpad5']); // 4.9
});

t('tactile : 4 compétences, ⇄ et Vody seulement pour qui s’en sert, sans chevauchement ni empiéter sur l’arène', () => {
  for (const extras of [{}, { swap: true }, { vody: true }, { swap: true, vody: true }, { skill5: true }, { skill5: true, swap: true, vody: true }]) { // 4.9 : 5e compétence
    I.extras = extras;
    for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [1024, 768], [1366, 1024]]) for (const mode of ['battle', 'run']) {
      const safe = { t: 0, r: 0, b: 0, l: 0 }, o = I.resolveLayout(null, w, h, safe, mode), tag = `${mode} ${w}×${h} ${JSON.stringify(extras)}`;
      assert.deepEqual(I.overlaps(o), [], tag);
      const m = I.viewMetrics(w, h, I.reservePx(w, h, safe, mode)), ground = m.GY * m.S;
      for (const [id, p] of Object.entries(o)) {
        assert.ok(p.x - p.d / 2 >= 0 && p.x + p.d / 2 <= w && p.y - p.d / 2 >= 0 && p.y + p.d / 2 <= h, `${tag} ${id} dans l’écran`);
        assert.ok(p.y - p.d / 2 >= ground - 0.5, `${tag} ${id} sous le sol`);
      }
      if (mode === 'battle') { assert.ok(o.skill4); assert.equal(!!o.skill5, !!extras.skill5); assert.equal(!!o.swap, !!extras.swap); assert.equal(!!o.vody, !!extras.vody); } else assert.ok(o.runSkill4 && !o.swap && !!o.runSkill5 === !!extras.skill5);
    }
  }
  I.extras = {};
  const Z = { t: 0, r: 0, b: 0, l: 0 };
  assert.deepEqual([[390, 844], [844, 390], [320, 568], [568, 320]].map(([w, h]) => I.reservePx(w, h, Z, 'battle')), [232, 130, 204, 110], 'sans bouton d’appoint : sol identique à la 4.5');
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

// ───────────── Animations de Luckenson ─────────────
const H = require('../js/art/hero.js');
const E0 = { VODY_DRINK: 1.3, SICK_TIME: 2.8 };
const frame = (() => { // E.heroFrame lu dans le vrai moteur, sans navigateur
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/engine.js'), 'utf8');
  const a = src.indexOf('  E.VODY_DRINK'), b = src.indexOf('  // Luckenson (débloqué');
  const E = {}; new Function('E', src.slice(a, b))(E); return E.heroFrame;
})();
t('poses de Luckenson : chaque pose articulée tient dans sa grille, pieds au sol, poses validées inchangées', () => {
  for (const p of H.RIG_POSES) {
    const g = H.body(p); let bottom = 0, left = g.w, right = 0;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.d[y * g.w + x]) { bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
    assert.ok(left > 0 && right < g.w - 1, p + ' non rognée');
    if (!['takeoff', 'rise', 'apex'].includes(p)) assert.ok(bottom >= 55 && bottom <= 56, p + ' pieds au sol (' + bottom + ')');
    else assert.ok(bottom < 56, p + ' en l’air');
  }
  for (const p of H.BODY) assert.equal(H.body(p).w, 36, 'dessins validés : même gabarit');
});
t('saut fluide, glissade progressive, Vody et malaise : enchaînement des images sans saut brutal', () => {
  const names = poses => poses.map(p => frame(p).name);
  assert.deepEqual(names([{ st: 'jump', squash: -0.3, vy: 850 }, { st: 'jump', squash: -0.05, vy: 400 }, { st: 'jump', squash: 0, vy: 50 },
    { st: 'fall', vy: -60 }, { st: 'fall', vy: -500 }, { st: 'idle', squash: 0.3 }, { st: 'idle', squash: 0.08 }, { st: 'idle', squash: 0, t: 0 }]),
  ['takeoff', 'rise', 'apex', 'apex', 'fall', 'crouch', 'idle0', 'idle0'], 'jamais accroupi en l’air ; réception brève');
  // Correction 4.6 : en l'air, inclinaison et étirement suivent la vitesse verticale, sans à-coup (avant : +0,06 → −0,05 d'un coup au sommet).
  for (let vy = 900; vy > -900; vy -= 15) {
    const a = frame({ st: vy > 0 ? 'jump' : 'fall', vy }), b = frame({ st: vy - 15 > 0 ? 'jump' : 'fall', vy: vy - 15 });
    assert.ok(Math.abs(a.rot - b.rot) < 0.005 && Math.abs(a.sx - b.sx) < 0.002 && Math.abs(a.sy - b.sy) < 0.002, 'continu à vy=' + vy);
  }
  assert.deepEqual(names([{ st: 'slide', slideK: 0.3 }, { st: 'slide', slideK: 1 }, { st: 'run', slideK: 0.3, runT: 0 }, { st: 'run', slideK: 0, runT: 0 }]), ['slideIn', 'slide', 'crouch', 'walk0']);
  assert.deepEqual(names([0, 0.3, 0.7, 1.2].map(u => ({ st: 'idle', act: 'drink', actT: u }))), ['drink0', 'drink1', 'drink2', 'drink3']);
  assert.deepEqual(names([0.2, 0.6, 0.86, 2.3, 2.75].map(u => ({ st: 'idle', act: 'sick', actT: u }))), ['sick0', 'sick1', 'sick3', 'sick2', 'idle0']);
  for (const n of ['crouch', 'takeoff', 'rise', 'apex', 'fall', 'slide', 'slideIn', 'drink0', 'drink2', 'sick1']) assert.ok(H.body(n).count() > 700, n);
  assert.ok(Math.max(...[0.7, 0.75, 0.8, 0.85].map(u => frame({ st: 'idle', act: 'sick', actT: u }).rot)) > 0.45, 'plié en deux pendant le vomissement');
});

// ───────────── Canette de Vody ─────────────
function lk46() {
  const g = battle(); g.LR.E.VODY_DRINK = E0.VODY_DRINK; g.LR.E.SICK_TIME = E0.SICK_TIME; g.LR.G.charId = 'luckenson';
  g.W.phase = 'fight'; g.W.queue = []; g.PL.maxHp = g.PL.hp = 6; return g;
}
const step = (g, s) => { for (let i = 0; i < Math.round(s * 60); i++) g.Bt.update(1 / 60); };
const drink = g => { assert.equal(g.Bt.vody(), true); step(g, 1.35); };
t('Vody : réservée à Luckenson, 1,3 s mains prises, puis vitesse +35 % pendant 60 s', () => {
  const other = battle(); other.LR.G.charId = 'luma'; assert.equal(other.Bt.vody(), false);
  const g = lk46(); g.Bt.vody(); step(g, 0.5);
  assert.ok(g.PL.vody.drinkT > 0); g.PL.atkBuf = 1; step(g, 0.05); assert.equal(g.W.bullets.length, 0, 'pas de tir en buvant');
  step(g, 0.9); assert.equal(g.PL.vody.boost > 59, true); assert.equal(g.Bt.blur(), 0, 'première canette : vision nette');
  g.Bt.input.right = true; step(g, 0.5); const fast = Math.abs(g.PL.vx);
  step(g, 60); const slow = Math.abs(g.PL.vx); assert.ok(fast > slow * 1.3, `plus rapide sous Vody (${fast} contre ${slow})`);
});
t('Vody répétée : flou progressif et avertissements, puis malaise : −90 % des PV sans mourir, boost fini, flou 30 s', () => {
  const g = lk46(); drink(g); step(g, 3.1); drink(g);
  assert.ok(g.Bt.blur() > 0, 'flou dès la 2e'); assert.equal(g.PL.say, 'Doucement sur la Vody…'); const b2 = g.Bt.blur();
  step(g, 3.1); drink(g); assert.ok(g.Bt.blur() > b2, 'flou plus fort à la 3e');
  step(g, 3.1); g.Bt.vody(); step(g, 1.35);
  assert.ok(g.PL.vody.sickT >= 0, 'malaise'); assert.equal(g.PL.hp, 1, '6 PV − 90 % (5) = 1, jamais mortel'); assert.equal(g.PL.dead, false);
  assert.equal(g.PL.vody.boost, 0, 'boost terminé'); assert.equal(g.Bt.vody(), false, 'pas de canette pendant le malaise');
  g.Bt.input.right = true; const x0 = g.PL.x; step(g, 1); assert.equal(g.PL.x, x0, 'immobile pendant le malaise');
  step(g, 2); assert.equal(g.PL.say, 'Je te l’avais dit !'); assert.ok(g.Bt.blur() > 0);
  step(g, 30); assert.equal(g.Bt.blur(), 0, 'vision nette 30 s après l’animation');
  const h = lk46(); h.PL.hp = 2; for (let i = 0; i < 4; i++) { h.Bt.vody(); step(h, 4.5); } assert.equal(h.PL.hp, 1, 'même à 2 PV : survit avec 1 PV');
});
t('Vody : l’effet retombé (75 s), le compteur repart de zéro ; l’ami Luckenson boit en coop', () => {
  const g = lk46(); drink(g); step(g, 3.1); drink(g); step(g, 80); drink(g); assert.equal(g.PL.vody.n, 1);
  const Co = require('../js/coop.js'), s = L.freshSave(); s.char = 'luckenson'; s.chars.push('luckenson');
  const prof = Co.cleanProfile(Co.profile(s, L)), ally = g.Bt.addAlly(Object.assign({}, prof, { mods: prof.stats }));
  g.Bt.applyAllyInput(ally, { vd: 1 }); assert.ok(ally.vody && ally.vody.drinkT >= 0, 'l’hôte fait boire l’ami');
});

// ───────────── Comète du Créateur ─────────────
t('Comète du Créateur : mythique, récompense de l’Aventure, cadence moyenne, puissance élevée mais pas hors norme', () => {
  const c = L.byId(L.WEAPONS, 'comet');
  assert.equal(c.rarity, 'mythic'); assert.equal(c.price, null); assert.deepEqual(c.req, { adventure: 'fork' });
  assert.ok(c.rate >= 0.5 && c.rate <= 0.8, 'cadence moyenne');
  const single = (c.dmg * 1.5) / c.rate, best = Math.max(...L.WEAPONS.filter(w => w.id !== 'comet').map(w => (w.dmg * (w.pellets || 1) * (w.focus ? 2 : 1)) / w.rate));
  assert.ok(single > 90 && single < 1.6 * best, `dégâts par seconde sur une cible : ${Math.round(single)} (meilleure autre : ${Math.round(best)})`);
  assert.equal(require('../js/aventure.js') && true, true);
  const s = L.freshSave(); assert.equal(L.reqMet(s, c.req), false); s.adventure.done.fork = true; assert.equal(L.reqMet(s, c.req), true);
});
const foe46 = (id, x, extra = {}) => Object.assign({ id, type: 'scarab', def: L.ENEMIES.scarab, x, alt: 0, vx: 0, va: 0, hp: 500, maxHp: 500, facing: -1, t: 0, atkT: 9, state: 'move', stT: 0,
  elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 34, h: 24, inside: true }, extra);
t('Comète : la cible est marquée, la nova explose 0,5 s plus tard autour d’elle, 3 éclats chercheurs touchent d’autres ennemis', () => {
  const g = battle(); g.W.weapon = L.byId(L.WEAPONS, 'comet'); g.W.phase = 'fight'; g.W.queue = []; g.PL.x = 200; g.PL.facing = 1;
  const a = foe46(1, 330), b = foe46(2, 380), c = foe46(3, 600), d = foe46(4, 700); g.W.enemies.push(a, b, c, d);
  g.Bt.api && g.Bt.pressAttack(); step(g, 0.3); g.Bt.releaseAttack();
  assert.ok(a.hp < 500 && a.sigil, 'touchée et marquée'); const hpA = a.hp, hpB = b.hp;
  step(g, 0.5); assert.ok(!a.sigil && a.hp < hpA, 'nova sur la cible'); assert.ok(b.hp < hpB, 'nova autour');
  step(g, 1.2); assert.ok(c.hp < 500 && d.hp < 500, 'les éclats ont trouvé des ennemis éloignés');
  assert.equal(g.W.bullets.filter(x => x.kind === 'shard').length, 0, 'éclats consommés');
  JSON.parse(g.Bt.netState()); // coop : l'état (sceaux, éclats) reste transmissible
});

// ───────────── ROOKY ─────────────
const Rk = require('../js/art/rooky.js');
t('ROOKY : débloqué en finissant l’Aventure, améliorations achetées et gardées, stade visuel selon le total', () => {
  const s = L.freshSave(); s.coins = 1e5;
  assert.equal(L.rookyOn(s), false); assert.equal(L.buy(s, 'rooky', 'r').ok, false, 'pas avant la fin de l’Aventure');
  s.adventure.done.fork = true; assert.equal(L.rookyOn(s), true);
  for (let i = 0; i < 4; i++) assert.equal(L.buy(s, 'rooky', 'r').ok, true);
  assert.equal(L.buy(s, 'rooky', 'r').ok, false, 'portée au maximum'); assert.equal(L.buy(s, 'rooky', 'x').ok, false);
  assert.equal(s.coins, 1e5 - 600 - 1200 - 2000 - 3200);
  assert.deepEqual([[0, 0], [1, 1], [2, 2], [4, 3], [4, 4]].map(([r, d]) => L.ROOKY.stage(r, d)), [0, 1, 2, 3, 3]);
  const c = L.sanitize(JSON.parse(JSON.stringify(Object.assign(s, { rooky: { r: 9, d: -3, on: false, futur: 1 } }))));
  assert.deepEqual([c.rooky.r, c.rooky.d, c.rooky.on, c.rooky.futur], [4, 0, false, 1], 'bornés, choix gardé, champs d’une version future conservés');
  assert.ok(L.ROOKY.radius(4) > L.ROOKY.radius(0) && L.ROOKY.dmg(4) > L.ROOKY.dmg(0));
});
t('ROOKY : 4 stades visuels réellement différents (forme, détails, effets), poses animées dans leur grille', () => {
  const sig = st => Rk.side('walk0', st).d.join();
  assert.equal(new Set([0, 1, 2, 3].map(sig)).size, 4);
  for (const st of [0, 1, 2, 3]) for (const p of Rk.SIDE) {
    const g = Rk.side(p, st); let l = g.w, r = 0, b = 0;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.d[y * g.w + x]) { l = Math.min(l, x); r = Math.max(r, x); b = Math.max(b, y); }
    assert.ok(l > 0 && r < g.w - 1 && b < g.h, `${p} stade ${st}`);
  }
  assert.ok(Rk.STAGES[3].scale > Rk.STAGES[0].scale, 'il grandit');
});
function withRooky(r = 0, d = 0) {
  const g = battle(), s = g.LR.P.save; s.adventure.done.fork = true; s.rooky = { r, d, on: true };
  g.Bt.start(); g.W = g.Bt.get(); g.PL = g.Bt.player(); g.W.phase = 'fight'; g.W.queue = []; return g;
}
t('ROOKY en partie : il suit le joueur, son onde touche et repousse les ennemis proches seulement, puis recharge 8 s', () => {
  const off = battle(); assert.equal(off.Bt.rooky(), null, 'absent sans l’Aventure');
  const g = withRooky(); const k = g.Bt.rooky(); assert.ok(k);
  g.PL.x = 300; step(g, 1); assert.ok(Math.abs(k.x - (300 - 42 * g.PL.facing)) < 10, 'derrière son joueur');
  const near = foe46(10, 360), far = foe46(11, 600); g.W.enemies.push(near, far); k.cd = 0;
  step(g, 0.3);
  assert.ok(near.hp < 500 && far.hp === 500, 'seulement à portée'); assert.ok(near.x > 360 + 20, 'repoussé');
  const hp = near.hp; near.x = 330; step(g, 3); assert.equal(near.hp, hp, 'recharge');
  const big = withRooky(4, 4), kb = big.Bt.rooky(); assert.ok(kb.radius > k.radius && kb.dmg > k.dmg); assert.equal(kb.stage, 3);
  const st = JSON.parse(big.Bt.netState()); assert.equal(st.players[0].rk.stage, 3, 'coop : ROOKY visible chez l’ami');
});
t('ROOKY en coop : profil borné, l’ami a son propre ROOKY', () => {
  const Co = require('../js/coop.js'), s = L.freshSave(); s.adventure.done.fork = true; s.rooky = { r: 2, d: 1, on: true };
  const p = Co.cleanProfile(JSON.parse(JSON.stringify(Co.profile(s, L)))); assert.deepEqual(p.rooky, { r: 2, d: 1 });
  assert.deepEqual(Co.cleanProfile({ rooky: { r: 99, d: -1 } }).rooky, { r: 4, d: 0 });
  const g = withRooky(), ally = g.Bt.addAlly(Object.assign({}, p, { mods: p.stats })); assert.equal(ally.rk.r, 2);
});

t('ROOKY : chaque attaque a sa charge, son onde et ses arcs sur les ennemis touchés (6 au plus), puis tout s’éteint', () => {
  const g = withRooky(2, 2), k = g.Bt.rooky(); g.PL.x = 300;
  const foes = [0, 1, 2, 3, 4, 5, 6, 7].map(i => foe46(30 + i, 330 + i * 8)); g.W.enemies.push(...foes); k.cd = 0;
  step(g, 0.05); assert.ok(k.castT >= 0 && !k.hits, 'charge visible avant l’onde');
  step(g, 0.15); assert.ok(k.ringT >= 0, 'onde lancée'); assert.equal(k.hits.length, 6, 'arcs bornés à 6 ennemis');
  assert.ok(foes.every(e => e.hp < 500), 'tous touchés');
  step(g, 0.6); assert.equal(k.hits.length, 0, 'arcs éteints'); assert.equal(k.castT, -1); assert.equal(k.ringT, -1);
  JSON.parse(g.Bt.netState()); // coop : transmissible
});

t('Vody : chaque canette a sa couleur (5 parfums distincts, en boucle), dessinée dans la main du héros', () => {
  const g = lk46(), seen = [];
  for (let i = 0; i < 6; i++) { assert.equal(g.Bt.vody(), true); step(g, 0.7); seen.push(frame({ st: 'idle', act: 'drink', actT: 0.7, flavor: (g.PL.vody.sips - 1) % 5 }).name); step(g, 3.7); g.PL.vody.n = 0; }
  assert.deepEqual(seen, ['drink2', 'drink2~1', 'drink2~2', 'drink2~3', 'drink2~4', 'drink2'], '1re canette violette, puis un parfum par canette');
  const arts = [0, 1, 2, 3, 4].map(f => H.body('drink2~' + f).d.join());
  assert.equal(new Set(arts).size, 5, 'cinq canettes de couleurs différentes'); assert.equal(H.body('drink2~0').d.join(), H.body('drink2').d.join());
  assert.equal(new Set(g.Bt.VODY_COLS).size, 5);
});

// ───────────── 4.7 : vomissement lisible ─────────────
t('4.7 · vomissement : écran net pendant l’animation (fondu), 3 haut-le-cœur avec jets, flaque, réplique, puis flou habituel en fondu', () => {
  const g = lk46(), sfx = []; g.LR.E.SICK_HEAVES = { start: 0.5, n: 3, len: 0.52, peak: 0.45 }; g.LR.E.sfx = n => sfx.push(n);
  for (let i = 0; i < 3; i++) { drink(g); step(g, 3.1); }
  const before = g.Bt.blur(); assert.ok(before > 2, 'flou fort avant le malaise');
  g.Bt.vody(); step(g, 1.35); assert.ok(g.PL.vody.sickT >= 0);
  const b0 = g.Bt.blur(); assert.ok(b0 > 0 && b0 < before, 'le flou s’efface en douceur (pas de coupure brutale)');
  step(g, 0.4); assert.equal(g.Bt.blur(), 0, 'personnage parfaitement visible pendant l’animation');
  assert.equal(g.PL.say, 'Oups… ça remonte !', 'réplique pendant l’animation');
  step(g, 1.8); assert.equal(sfx.filter(n => n === 'bleh').length, 3, 'trois haut-le-cœur, trois jets'); assert.ok(g.PL.vody.puddle && g.PL.vody.puddle.w >= 30, 'flaque');
  assert.equal(g.Bt.blur(), 0, 'toujours net jusqu’à la fin');
  step(g, 0.6); assert.equal(g.PL.vody.sickT, -1); assert.equal(g.PL.say, 'Je te l’avais dit !');
  const r1 = g.Bt.blur(); step(g, 0.6); const r2 = g.Bt.blur(); assert.ok(r1 < r2 && r2 > 3, `le flou habituel revient en fondu (${r1.toFixed(2)} → ${r2.toFixed(2)})`);
  step(g, 4.5); assert.equal(g.PL.vody.puddle, null, 'la flaque sèche');
  const poses = []; for (let a = 0; a <= 2.8; a += 1 / 60) poses.push(frame({ st: 'idle', act: 'sick', actT: a }));
  for (let i = 1; i < poses.length; i++) assert.ok(Math.abs(poses[i].rot - poses[i - 1].rot) < 0.13, 'pas de bascule brutale à ' + i);
  assert.ok(H.body('sick3').count() > 700 && H.body('sick3').d.join() !== H.body('sick1').d.join(), 'pose de haut-le-cœur dessinée');
});

t('4.7 · compte à rebours de ROOKY : exactement le temps avant la prochaine onde possible ; « onde » pendant l’attaque', () => {
  const off = battle(); assert.equal(off.Bt.rookyTimer(), null, 'pas de compteur sans ROOKY');
  const g = withRooky(1, 1), k = g.Bt.rooky(); g.PL.x = 300; k.cd = 0;
  const r0 = g.Bt.rookyTimer(); assert.deepEqual([r0.fire, r0.left, r0.stage], [false, 0, 1], 'prêt');
  const e = foe46(50, 360); g.W.enemies.push(e);
  step(g, 0.05); assert.equal(g.Bt.rookyTimer().fire, true, 'déclenchement visible');
  let t0 = null, seen = [];
  for (let i = 0; i < 60 * 10; i++) { g.Bt.update(1 / 60); const r = g.Bt.rookyTimer(); if (!r.fire && t0 == null) t0 = i; if (!r.fire) seen.push(r.left); if (k.castT >= 0 && t0 != null) break; }
  // Du premier affichage du compteur à l'onde suivante (ennemi toujours à portée) : la valeur affichée a bien décompté jusqu'à 0.
  assert.ok(Math.abs(seen[0] - 8) < 0.02, 'commence à 8 s (' + seen[0] + ')');
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] <= seen[i - 1], 'décroît');
  const zero = seen.indexOf(0); assert.ok(Math.abs(zero / 60 - 8) < 0.05, `0 atteint après 8 s réelles (${(zero / 60).toFixed(2)} s)`);
  assert.ok(seen.slice(zero).every(v => v === 0), 'ensuite « PRÊT » jusqu’à ce qu’un ennemi soit à portée');
  assert.equal(L.ROOKY.cd, 8, 'équilibrage inchangé');
});

t('4.7 · NOUVEAUTÉS : historique par version, du plus récent au plus ancien, sans rien annoncer qui ne soit pas actif', () => {
  const vers = L.NEWS_GROUPS.map(g => g.match(/^Versions? ([\d.]+)/)[1]);
  assert.equal(vers[0], L.VERSION.replace(/^(\d+\.\d+)\.\d+$/, '$1'), 'la version en cours en premier');
  for (let i = 1; i < vers.length; i++) assert.ok(parseFloat(vers[i]) < parseFloat(vers[i - 1]), 'ordre décroissant');
  for (let g = 0; g < L.NEWS_GROUPS.length; g++) assert.ok(L.NEWS.filter(n => n.g === g).length >= 3, 'chaque version présente au moins 3 nouveautés');
  const all = L.NEWS.map(n => n.title + ' ' + n.text).join(' ');
  for (const bad of [/en ligne/i, /classement général/i, /compte e-mail/i]) assert.ok(!bad.test(all), 'pas encore actif : ' + bad);
  for (const need of ['ROOKY', 'Vody', 'Comète du Créateur', 'Luckenson', 'Réglages', 'COOP', 'Corrections', 'compétence', 'Reliques']) assert.ok(all.includes(need), need);
  assert.ok(L.byId(L.WEAPONS, 'comet') && L.ROOKY, 'les nouveautés annoncées existent');
});
