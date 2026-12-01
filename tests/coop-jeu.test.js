// Coop (4.0, phase finale) : deux moteurs indépendants, un hôte qui simule et un ami qui affiche,
// reliés par les vrais messages (état de la partie, commandes). Même découpage qu'entre deux appareils.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, battle } = require('./helpers.js');

const DT = 1 / 60;
// Une partie à deux : l'hôte a un allié piloté par l'ami ; tous les 3 pas, l'état part chez l'ami et ses commandes reviennent.
function pair() {
  const host = battle(), guest = battle();
  host.W.phase = 'fight'; host.W.queue = []; host.W.enemies.length = 0;
  const ally = host.Bt.addAlly({ name: 'Bruno', char: 'nova', weapon: 'smg', mods: { hp: 6 } });
  host.Bt.netHost(true);
  guest.Bt.start({ mirror: true });
  const net = { sent: 0, bytes: 0 };
  const tick = n => { for (let i = 0; i < n; i++) {
    host.Bt.update(DT);
    if (i % 3 === 0) { const s = host.Bt.netState(); net.sent++; net.bytes += s.length; guest.Bt.applyNet(JSON.parse(s), 1); host.Bt.applyAllyInput(ally, JSON.parse(JSON.stringify(guest.Bt.netInput()))); }
    guest.Bt.update(DT);
  } };
  return { host, guest, ally, tick, net, H: host.Bt, Gb: guest.Bt };
}
const foe = (x, extra = {}) => Object.assign({ id: 900 + x, type: 'scarab', def: L.ENEMIES.scarab, x, alt: 0, vx: 0, va: 0, hp: 40, maxHp: 40, facing: -1, t: 0, atkT: 9, state: 'move', stT: 0,
  elite: false, mini: null, sc: 1, hitT: 0, dead: false, deadT: 0, swings: new Set(), life: 1e9, speed: 0, w: 34, h: 24, inside: true }, extra);

t('l’allié existe chez l’hôte avec son personnage et son arme ; l’ami ne simule rien lui-même', () => {
  const g = pair();
  assert.equal(g.H.players().length, 2); assert.equal(g.ally.char, 'nova'); assert.equal(g.ally.weapon.id, 'smg'); assert.equal(g.ally.maxHp, 6);
  g.tick(120);
  assert.equal(g.Gb.players().length, 2, 'l’ami voit les deux joueurs');
  assert.equal(g.guest.W.queue.length, 0, 'aucune vague propre chez l’ami');
  assert.ok(g.net.bytes / g.net.sent < 8000, 'état compact : ' + Math.round(g.net.bytes / g.net.sent) + ' octets');
});

t('déplacements : le joystick de l’ami fait bouger son personnage chez l’hôte, et l’ami le voit à la bonne place', () => {
  const g = pair(); g.tick(10);
  const x0 = g.ally.x;
  g.Gb.setStick(1, 0); g.tick(60); g.Gb.setStick(0, 0); g.tick(40);
  assert.ok(g.ally.x > x0 + 80, `allié chez l’hôte : ${Math.round(x0)} → ${Math.round(g.ally.x)}`);
  assert.ok(Math.abs(g.Gb.players()[1].x - g.ally.x) < 3, 'même position chez l’ami (lissée)');
  g.Gb.pressJump(); g.tick(6); g.Gb.releaseJump();
  assert.ok(g.ally.alt > 10 || !g.ally.onGround, 'le saut de l’ami est appliqué');
});

t('ennemis partagés : mêmes ennemis des deux côtés ; chacun vise le joueur le plus proche et blesse celui-là', () => {
  const g = pair(); g.ally.x = 900; g.host.PL.x = 100;
  Object.assign(g.ally, { inv: 0 }); g.host.PL.inv = 99;
  const e = foe(960, { speed: 180, def: Object.assign({}, L.ENEMIES.scarab) }); g.host.W.enemies.push(e);
  g.tick(90);
  assert.equal(JSON.stringify(g.Gb.get().enemies.map(o => o.id)), JSON.stringify(g.host.W.enemies.map(o => o.id)), 'mêmes ennemis');
  assert.ok(g.ally.hp < g.ally.maxHp, 'l’ennemi a attaqué l’allié, le plus proche');
  assert.equal(g.host.PL.hp, g.host.PL.maxHp, 'le joueur éloigné est épargné');
});

t('attaques de l’ami : ses tirs partent chez l’hôte et blessent les ennemis partagés', () => {
  const g = pair(); g.ally.x = 300; g.ally.facing = 1; g.ally.inv = 99; g.host.PL.x = 80; g.host.PL.inv = 99;
  const e = foe(420, { hp: 400, maxHp: 400 }); g.host.W.enemies.push(e);
  g.Gb.pressAttack(); g.tick(60); g.Gb.releaseAttack(); g.tick(10);
  assert.ok(e.hp < 400, 'ennemi touché par l’ami : ' + e.hp);
  assert.ok(g.Gb.get().enemies[0].hp < 400, 'l’ami voit les dégâts');
});

t('mort (4.1) : le mort attend la vague suivante (pas de réanimation sur place), chacun est prévenu ; morts quasi simultanées : une seule fin', () => {
  const g = pair(); let over = 0; const notes = []; g.host.LR.UI.onDeath = () => { over++; }; g.host.LR.G.trySecond = () => false;
  g.host.LR.UI.coopDeath = (name, self) => notes.push(['hôte', name, self]); g.guest.LR.UI.coopDeath = (name, self) => notes.push(['ami', name, self]);
  g.ally.inv = 0; g.H.as(g.ally, () => { g.ally.hp = 1; }); g.ally.x = 600; g.host.PL.x = 100;
  g.host.W.enemies.push(foe(600)); g.tick(30);
  assert.ok(g.ally.dead, 'allié mort'); assert.equal(over, 0, 'la partie continue');
  Object.assign(g.host.W, { queue: ['scarab'], spawnT: 999 }); g.host.W.enemies.length = 0; g.tick(5); // la vague continue (un ennemi en attente)
  assert.ok(g.Gb.players()[1].dead, 'l’ami se voit mort');
  assert.deepEqual(notes.filter(n => n[0] === 'hôte'), [['hôte', g.ally.name, false]], 'l’hôte : « [Nom] est mort »');
  assert.deepEqual(notes.filter(n => n[0] === 'ami'), [['ami', g.ally.name, true]], 'l’ami : « Vous êtes mort » ' + JSON.stringify(notes));
  g.host.PL.x = g.ally.x; g.tick(100);
  assert.ok(g.ally.dead, 'rester à côté ne le relève plus : il attend la vague suivante');
  g.host.W.queue = [];
  // Les deux meurent presque en même temps : fin de partie une seule fois.
  g.H.revive(g.ally, 'x'); for (const p of g.H.players()) { p.inv = 0; p.hp = 1; }
  g.host.W.enemies.push(foe(g.host.PL.x), foe(g.host.PL.x + 2)); g.tick(30);
  assert.ok(g.H.players().every(p => p.dead)); assert.equal(over, 1);
});

t('fin de vague : un joueur resté à terre revient de lui-même, avec son équipement', () => {
  const g = pair(); g.host.LR.UI.onDeath = () => {};
  Object.assign(g.host.W, { wave: 2, phase: 'fight', queue: [] }); g.ally.inv = 0; g.ally.hp = 1; g.ally.x = 500;
  g.host.W.enemies.push(foe(500)); g.tick(20); assert.ok(g.ally.dead);
  g.host.W.enemies.length = 0; g.tick(5);
  assert.ok(!g.ally.dead && g.ally.weapon.id === 'smg' && g.ally.hp === g.ally.maxHp, 'de retour à la fin de la vague, PV au complet, même arme');
  g.tick(30); assert.ok(!g.ally.dead, 'une seule réapparition : rien ne se rejoue');
});

t('effets : les textes et sons joués chez l’hôte sont rejoués chez l’ami', () => {
  const g = pair(); const seen = [];
  const real = g.guest.LR.E.floatText; g.guest.LR.E.floatText = (...a) => { seen.push(a[0]); return real(...a); };
  g.host.W.enemies.push(foe(g.host.PL.x + 40, { hp: 5, maxHp: 5 })); g.host.PL.facing = 1; g.host.PL.inv = 99;
  g.H.pressAttack(); g.tick(40); g.H.releaseAttack();
  assert.ok(seen.length > 0, 'textes de dégâts rejoués : ' + seen.join(','));
});

t('bonus de vague en coop : propres à chaque joueur, une seule fois par vague, l’ami voit les siens, changement de monde compris', () => {
  const g = pair(); g.host.LR.UI.onDeath = () => {};
  Object.assign(g.host.W, { wave: 10, phase: 'break', phaseT: 0, queue: [] });
  const host = g.H.players()[0];
  assert.ok(g.H.pickBoostFor(host, 'power') && g.H.pickBoostFor(g.ally, 'rate'));
  assert.equal(host.boost.dmg, 1.2); assert.equal(host.boost.rate, 1); assert.equal(g.ally.boost.rate, 1.15); assert.equal(g.ally.boost.dmg, 1);
  assert.ok(!g.H.pickBoostFor(g.ally, 'power') && g.ally.boost.dmg === 1, 'un seul bonus par vague : doublon refusé');
  assert.ok(!g.H.pickBoostFor(g.ally, 'triche'), 'bonus inconnu refusé');
  g.H.as(g.ally, () => assert.equal(g.host.LR.G.boost, g.ally.boost)); assert.equal(g.host.LR.G.boost, host.boost, 'contexte rendu');
  const hpA = g.ally.maxHp; g.H.boostDone(); g.tick(240); // vague 11 : nouveau monde (Caldeira)
  assert.equal(g.host.W.wave, 11); assert.ok(g.ally.boost.rate === 1.15 && g.ally.maxHp === hpA, 'bonus gardé au changement de monde');
  assert.equal(g.guest.LR.G.boost.rate, 1.15, 'l’ami voit ses propres bonus'); assert.equal(g.Gb.get().wave, 11);
  assert.ok(g.H.pickBoostFor(g.ally, 'vital') && g.ally.maxHp === hpA + 1, 'vague suivante : nouveau choix possible');
});
