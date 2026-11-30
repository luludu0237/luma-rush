// 4.0 phase 2 : quatre armes à mécanique propre, testées dans le vrai moteur du BATTLE, et la maîtrise des armes.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, battle } = require('./helpers.js');
const Bd = require('../js/build.js');

const DT = 1 / 120;
const foe = (x, alt = 0, extra = {}) => {
  const def = Object.assign({}, L.ENEMIES.turret, { fly: alt > 0 });
  return Object.assign({ type: 'turret', def, x, alt, vx: 0, va: 0, hp: 9999, maxHp: 9999, facing: -1, t: 0, atkT: 99, state: 'move', stT: 0, elite: false, mini: null, sc: 1, hitT: 0,
    dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 30, h: 44 }, extra);
};
const arena = weaponId => {
  const g = battle(); g.W.weapon = L.byId(L.WEAPONS, weaponId);
  Object.assign(g.PL, { x: 150, alt: 0, vy: 0, vx: 0, onGround: true, plat: null, inv: 999, facing: 1 });
  return g;
};
const run = (Bt, secs, each) => { for (let i = 0; i < secs / DT; i++) { Bt.update(DT); if (each) each(); } };
const tap = (Bt, PL) => { PL.atkCd = 0; Bt.pressAttack(); Bt.releaseAttack(); Bt.update(DT); };
const lost = e => Math.round(9999 - e.hp);

t('catalogue : les 11 armes d’avant sont intactes, 4 nouvelles à mécanique propre', () => {
  const ids = L.WEAPONS.map(w => w.id);
  for (const id of ['blaster', 'smg', 'revolver', 'shotgun', 'laser', 'railgun', 'rocket', 'frost', 'voltarc', 'disc', 'mortar']) assert.ok(ids.includes(id), id);
  const fresh = L.WEAPONS.filter(w => ['mines', 'charge', 'quake', 'prism'].includes(w.id));
  assert.equal(fresh.length, 4);
  for (const w of fresh) {
    assert.equal([w.mine, w.charge, w.quake, w.focus].filter(Boolean).length, 1, w.id + ' : une seule mécanique');
    assert.ok(w.price > 0 && w.desc && w.col && w.shot && w.icon, w.id);
    assert.ok(L.WEAPON_SYNERGIES.some(s => s.weapons.includes(w.id)), w.id + ' : une synergie');
  }
  const icons = L.WEAPONS.map(w => w.icon.join(','));
  assert.equal(new Set(icons).size, icons.length, 'une icône par arme');
});

t('Semeur de mines : la mine s’arme, explose au passage d’un ennemi au sol, 4 au plus', () => {
  const { Bt, W, PL } = arena('mines');
  for (let i = 0; i < 6; i++) tap(Bt, PL);
  const shooter = arena('mines'); shooter.W.enemies.push(foe(330)); tap(shooter.Bt, shooter.PL);
  assert.equal(shooter.W.bullets[0].x, 330, 'lancée sous l’ennemi qui reste à distance');
  const perched = arena('mines'), sniper = foe(300, 0); sniper.alt = 120; sniper.def = Object.assign({}, sniper.def, { fly: false }); perched.W.enemies.push(sniper); tap(perched.Bt, perched.PL);
  assert.deepEqual([perched.W.bullets[0].x, perched.W.bullets[0].a], [300, 124], 'sur la plateforme du tireur posté en hauteur');
  const hover = arena('mines'); hover.W.enemies.push(foe(300, 190)); tap(hover.Bt, hover.PL);
  assert.equal(hover.W.bullets[0].x, 300, 'sous un volant qui plane, faute d’ennemi au sol');
  assert.equal(W.bullets.filter(b => b.kind === 'mine').length, 4, 'la plus ancienne laisse la place');
  // Un ennemi posé sur une mine pas encore armée : rien. Puis l'explosion touche aussi son voisin.
  const g = arena('mines'); tap(g.Bt, g.PL);
  const mine = g.W.bullets[0], e = foe(mine.x), near = foe(mine.x + 50), far = foe(mine.x + 400);
  g.W.enemies.push(e, near, far);
  assert.equal(g.W.bullets.length, 1); assert.equal(lost(e), 0);
  run(g.Bt, 0.6);
  assert.equal(g.W.bullets.filter(b => b.kind === 'mine').length, 0, 'mine déclenchée');
  assert.ok(lost(e) > 0 && lost(near) > 0 && lost(far) === 0, [lost(e), lost(near), lost(far)].join());
  // Un volant qui passe au-dessus : la mine bondit vers lui. Trop haut : rien.
  const h = arena('mines'); tap(h.Bt, h.PL); const m2 = h.W.bullets[0], bird = foe(m2.x, 200);
  h.W.enemies.push(bird); run(h.Bt, 0.8);
  assert.ok(lost(bird) > 0 && h.W.bullets.length === 0, 'volant à 200 touché');
  const k = arena('mines'); tap(k.Bt, k.PL); const m3 = k.W.bullets[0], high = foe(m3.x, 450);
  k.W.enemies.push(high); run(k.Bt, 0.8);
  assert.equal(lost(high), 0); assert.equal(k.W.bullets.length, 1);
});

t('Canon à charge : un toucher tire faible, la charge complète frappe 4,5 fois plus fort et traverse', () => {
  const quick = arena('charge'); tap(quick.Bt, quick.PL);
  const s1 = quick.W.bullets[0];
  assert.ok(s1 && s1.pierce === 0, 'tir rapide');
  const full = arena('charge'); full.Bt.pressAttack();
  run(full.Bt, 1.2);
  assert.equal(full.W.bullets.length, 0, 'rien ne part tant que la charge est tenue');
  assert.equal(full.PL.chg, 1);
  full.Bt.releaseAttack(); full.Bt.update(DT);
  const s2 = full.W.bullets[0];
  assert.ok(s2 && s2.pierce === 99 && s2.big === 1);
  assert.ok(Math.abs(s2.dmg / s1.dmg - 4.5) < 0.01, `${s2.dmg} / ${s1.dmg}`);
  // La charge complète traverse toute la ligne.
  const line = arena('charge'); const foes = [300, 380, 460].map(x => foe(x, 10)); line.W.enemies.push(...foes);
  line.Bt.pressAttack(); run(line.Bt, 1.1); line.Bt.releaseAttack(); run(line.Bt, 0.5);
  assert.ok(foes.every(e => lost(e) > 0), foes.map(lost).join());
});

t('Marteau sismique : l’onde court au sol, étourdit, traverse ; un volant seul reçoit un tir direct sans étourdissement', () => {
  const { Bt, W, PL } = arena('quake');
  const a = foe(300), b = foe(380), bat = foe(340, 90);
  W.enemies.push(a, b, bat);
  tap(Bt, PL);
  assert.ok(W.bullets[0].a < 20, 'onde au ras du sol');
  run(Bt, 0.4);
  assert.ok(lost(a) > 0 && lost(b) > 0, 'traverse');
  assert.equal(lost(bat), 0, 'volant épargné');
  assert.ok(a.stunT > 0 && b.stunT > 0);
  // Étourdi : il ne bouge plus et ne blesse pas au contact.
  const g = arena('quake'); g.PL.inv = 0; g.PL.hp = g.PL.maxHp = 9;
  const walker = foe(g.PL.x, 0, { type: 'scarab', def: L.ENEMIES.scarab, speed: 200, stunT: 0.5 });
  g.W.enemies.push(walker);
  const x0 = walker.x; g.Bt.update(DT);
  assert.equal(g.PL.hp, 9, 'pas de dégât de contact');
  assert.equal(walker.x, x0, 'immobile');
  const air = arena('quake'), bird = foe(320, 160); air.W.enemies.push(bird);
  tap(air.Bt, air.PL); run(air.Bt, 0.5);
  assert.ok(lost(bird) > 0, 'volant touché'); assert.ok(!(bird.stunT > 0), 'sans étourdissement');
});

t('Rayon prisme : les coups sur la même cible montent jusqu’à x2, une autre cible remet à zéro', () => {
  const { Bt, W, PL } = arena('prism');
  const e = foe(260, 10); W.enemies.push(e);
  const hits = [];
  for (let i = 0; i < 8; i++) { const before = e.hp; tap(Bt, PL); run(Bt, 0.12); hits.push(before - e.hp); }
  assert.ok(Math.abs(hits[hits.length - 1] / hits[0] - 2) < 0.02, hits.map(Math.round).join());
  assert.ok(hits.every((h, i) => i === 0 || h >= hits[i - 1] - 1e-9), 'jamais de baisse sur la même cible');
  e.dead = true; const other = foe(260, 10); W.enemies.push(other);
  const before = other.hp; tap(Bt, PL); run(Bt, 0.12);
  assert.ok(Math.abs((before - other.hp) - hits[0]) < 0.01, 'nouvelle cible : remise à zéro');
});

t('synergies des nouvelles armes : Bastion pose 5 mines, Volt étourdit plus longtemps', () => {
  const s = L.freshSave();
  assert.equal(L.mods(s, 'bastion', [], 'mines').mineBonus, 1);
  assert.equal(L.mods(s, 'volt', [], 'quake').stunBonus, 0.3);
  assert.ok(L.mods(s, 'luma', [], 'charge').rate > L.mods(s, 'nova', [], 'charge').rate);
  assert.deepEqual(L.mods(s, 'kael', [], 'mines').synergies, [], 'mêlée : aucune synergie d’arme');
});

t('maîtrise : 3 niveaux achetés avec des éclats, +8 % par niveau, sauvegarde ancienne compatible', () => {
  const s = L.freshSave(); s.coins = 10000;
  assert.equal(L.buy(s, 'mastery', 'railgun').ok, false, 'arme non possédée');
  const before = L.mods(s, 'luma', [], 'blaster').weaponDmg;
  for (const price of L.MASTERY.prices) { const r = L.buy(s, 'mastery', 'blaster'); assert.ok(r.ok && r.price === price); }
  assert.equal(L.buy(s, 'mastery', 'blaster').reason, 'Niveau max');
  assert.equal(s.coins, 10000 - L.MASTERY.prices.reduce((a, b) => a + b));
  assert.ok(Math.abs(L.mods(s, 'luma', [], 'blaster').weaponDmg - before - 0.24) < 1e-9);
  assert.equal(L.mods(s, 'luma', [], 'smg').weaponDmg, L.mods(L.freshSave(), 'luma', [], 'smg').weaponDmg, 'propre à chaque arme');
  // Gain réellement vu par les conseils : +24 % de dégâts par seconde.
  const st = sv => ({ mods: L.mods(sv, 'luma', [], 'blaster'), boost: L.newBoost(), weapon: L.byId(L.WEAPONS, 'blaster') });
  assert.ok(Math.abs(Bd.dps(st(s)) / Bd.dps(st(L.freshSave())) - (before + 0.24) / before) < 1e-9);
  // Reprise d'une sauvegarde : niveaux gardés, valeurs abîmées corrigées, ancienne sauvegarde sans le champ acceptée.
  const kept = L.sanitize(JSON.parse(JSON.stringify(Object.assign(s, { wlv: { blaster: 3, futur: 2, smg: 99, bad: 'x' } }))));
  assert.deepEqual(kept.wlv, { blaster: 3, futur: 2, smg: 3 });
  const old = L.freshSave(); delete old.wlv;
  assert.deepEqual(L.sanitize(old).wlv, {});
});

t('conseils : chaque nouvelle arme a des dégâts et une portée de groupe calculables', () => {
  for (const id of ['mines', 'charge', 'quake', 'prism']) {
    const s = { mods: L.mods(L.freshSave(), 'luma', [], id), boost: L.newBoost(), weapon: L.byId(L.WEAPONS, id) };
    assert.ok(Number.isFinite(Bd.dps(s)) && Bd.dps(s) > 20, id + ' ' + Bd.dps(s));
    assert.ok(Bd.crowd(s) >= 1, id);
  }
});

t('tir rapide à 60 images/s : un ennemi collé au joueur est touché (le tir ne le traverse plus)', () => {
  for (const id of ['railgun', 'laser', 'charge']) {
    const { Bt, W, PL } = arena(id); PL.x = 20;
    const e = foe(39); W.enemies.push(e);
    PL.atkCd = 0; Bt.pressAttack(); Bt.releaseAttack();
    for (let i = 0; i < 6; i++) Bt.update(1 / 60);
    assert.ok(lost(e) > 0, id);
  }
});
