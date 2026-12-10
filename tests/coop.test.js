// Coop à deux (4.0, phase 6, prototype réseau) : serveur de salle local réel (HTTP) et règles du salon.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L } = require('./helpers.js');
const Co = require('../js/coop.js');
const { createServer, ALPHA } = require('../tools/salle.js');

const start = () => new Promise(ok => { const s = createServer(); s.server.listen(0, '127.0.0.1', () => ok(Object.assign(s, { base: `http://127.0.0.1:${s.server.address().port}` }))); });

t('salle : code lisible de 5 caractères, deux joueurs au plus, messages acheminés à l’autre seulement', async () => {
  const s = await start();
  try {
    const host = await Co.room(s.base, fetch).create();
    assert.ok(Co.CODE.test(host.code) && [...host.code].every(c => ALPHA.includes(c)), host.code);
    const guest = await Co.room(s.base, fetch).join(host.code.toLowerCase());
    assert.deepEqual((await host.poll()).messages, [{ from: 'i', type: 'arrivee' }], 'l’hôte apprend l’arrivée');
    await host.send('offre', { sdp: 'x' });
    assert.deepEqual((await guest.poll()).messages, [{ from: 'h', type: 'offre', data: { sdp: 'x' } }]);
    assert.deepEqual((await guest.poll()).messages, [], 'boîte vidée après lecture');
    await assert.rejects(Co.room(s.base, fetch).join(host.code), e => e.code === 'salle_pleine');
    await assert.rejects(Co.room(s.base, fetch).join('ZZZZZ'), e => e.code === 'salle_introuvable');
    await assert.rejects(Co.room(s.base, fetch).join('A1'), e => e.code === 'code_invalide');
    // Un intrus qui connaît le code mais pas la clé ne lit ni n'écrit rien.
    const spy = Object.assign(Co.room(s.base, fetch), { code: host.code, id: 'h', key: 'faux' });
    await assert.rejects(spy.poll(), e => e.code === 'interdit');
    await assert.rejects(spy.send('offre', {}), e => e.code === 'interdit');
    // Retour : l'ami revient avec sa clé, l'hôte est prévenu (nouvelle liaison) ; fermeture : seul l'hôte, la salle disparaît.
    await Co.room(s.base, fetch).rejoin(host.code, guest.id, guest.key);
    assert.deepEqual((await host.poll()).messages, [{ from: 'i', type: 'arrivee' }]);
    await assert.rejects(Co.room(s.base, fetch).rejoin(host.code, 'i', 'faux'), e => e.code === 'interdit');
    await guest.close(); assert.ok(s.rooms.has(host.code), 'l’invité ne ferme pas la salle');
    await host.close(); assert.ok(!s.rooms.has(host.code), 'fermée par l’hôte');
  } finally { s.server.close(); }
});

t('salle : une boîte pleine refuse (anti-abus) ; une salle inactive expire', async () => {
  const s = await start();
  try {
    const host = await Co.room(s.base, fetch).create(); await Co.room(s.base, fetch).join(host.code);
    for (let i = 0; i < s.LIMITS.msgs; i++) await host.send('ice', { i });
    await assert.rejects(host.send('ice', {}), e => e.code === 'trop_de_messages');
    s.rooms.get(host.code).seen -= s.LIMITS.idle + 1;
    await assert.rejects(host.poll(), e => e.code === 'salle_introuvable');
  } finally { s.server.close(); }
});

t('salon : profils bornés, lancement seulement par l’hôte quand les deux sont connectés et prêts', () => {
  const save = L.freshSave(); save.profile = { name: 'Testeur' }; save.relics = ['i3', null];
  const me = Co.profile(save, L);
  assert.deepEqual(Object.assign({}, me, { stats: undefined }), { name: 'Testeur', char: 'luma', skin: null, weapon: 'blaster', weapon2: null, wlv2: 0, rooky: null, relics: 1, level: 1, wlv: 0, stats: undefined });
  assert.equal(me.stats.hp, L.mods(save, 'luma', save.relics, 'blaster').hp, 'capacités calculées avec les reliques');
  const cheat = Co.cleanProfile({ name: 'X', stats: { hp: 1000, dmg: 50, speed: -3, inconnu: 9, rate: 'vite' } });
  assert.deepEqual(cheat.stats, { hp: 12, dmg: 3, speed: 0.5 }, 'capacités bornées, inconnues et invalides ignorées');
  const evil = Co.cleanProfile({ name: '<img src=x>'.repeat(5), char: 'x'.repeat(99), relics: 50, level: -4 });
  assert.ok(!evil.name.includes('<') && evil.name.length <= 16 && evil.char.length <= 20 && evil.relics === 5 && evil.level === 1, JSON.stringify(evil));
  const host = Co.lobby(true, me), guest = Co.lobby(false, me);
  assert.equal(Co.canStart(host), false);
  host.connected = true; Co.apply(host, { t: 'profil', p: me });
  host.ready.me = true; assert.equal(Co.canStart(host), false, 'l’ami n’est pas prêt');
  Co.apply(host, { t: 'pret', v: true }); assert.equal(Co.canStart(host), true);
  Object.assign(guest, { connected: true, peer: me, ready: { me: true, peer: true } }); assert.equal(Co.canStart(guest), false, 'l’invité ne lance pas');
  assert.equal(Co.apply(host, { t: 'lancer' }), null, 'un invité ne peut pas forcer le lancement de l’hôte');
  assert.equal(Co.apply(guest, { t: 'lancer' }), 'lancer'); assert.equal(guest.started, true);
});

t('partie : position du partenaire appliquée et bornée ; message absurde ignoré', () => {
  const game = { partner: { x: 0, alt: 0 }, clock: 5 }, l = Co.lobby(true, {});
  assert.equal(Co.apply(l, { t: 'pos', x: 420, alt: -30, f: -1, st: 'run' }, game), 'pos');
  assert.deepEqual([game.partner.x, game.partner.alt, game.partner.facing, game.partner.st, game.partner.seen], [420, 0, -1, 'run', 5]);
  assert.equal(Co.apply(l, { t: 'pos', x: 'NaN', alt: 'x' }, game), 'pos'); assert.equal(game.partner.x, 0);
  for (const bad of [null, 3, 'texte', { t: 'inconnu' }]) assert.equal(Co.apply(l, bad, game), null);
  assert.equal(Co.apply(l, { t: 'quitter' }), 'quitter'); assert.equal(l.left, true);
});

t('coop en ligne : STUN public par défaut, TURN seulement s’il est configuré, rien en local', () => {
  const Co = require('../js/coop.js');
  assert.deepEqual(Co.iceFor({ online: true }, {}), [{ urls: 'stun:stun.cloudflare.com:3478' }]);
  assert.deepEqual(Co.iceFor({ online: false }, {}), [], 'réseau local : liaison directe ou relais, sans serveur extérieur');
  const turn = [{ urls: 'turn:exemple:3478', username: 'u', credential: 'c' }];
  assert.equal(Co.iceFor({ online: true }, { coopIce: turn }), turn);
});
