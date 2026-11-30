// Comptes et synchronisation contre un VRAI serveur : Supabase Auth (GoTrue) + PostgREST + PostgreSQL, en local.
// Le client testé est js/account.js, sans modification ; deux « appareils » = deux stockages séparés.
// Lancer : node tests/accounts-server.js   (Docker lancé ; ne contacte jamais le projet en ligne)
'use strict';
const assert = require('node:assert/strict');
const S = require('./server/stack.js');
const L = require('../js/data.js'), A = require('../js/account.js');
const why = S.unavailable();
if (why) { console.log('Non exécuté : ' + why); process.exit(2); }
const SITE = 'http://127.0.0.1:1/luma-rush/';
const step = s => console.log('  ✓ ' + s);
const rejects = (p, code) => assert.rejects(p, e => { assert.equal(e.code, code, e.message); return true; });

// Un appareil : son stockage, sa sauvegarde, son client et sa synchronisation.
function device(server, name, initial) {
  const disk = new Map(), store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: k => disk.delete(k) };
  const net = { off: false, loseReply: false };
  const fetchFn = async (url, o) => {
    if (net.off) throw new Error('réseau coupé');
    const r = await fetch(url, o);
    if (net.loseReply && url.includes('lc_save_put')) { net.loseReply = false; await r.text(); throw new Error('réponse perdue'); }
    return r;
  };
  const d = { name, disk, net, save: L.sanitize(initial || L.freshSave()), playing: false };
  d.api = A.makeClient({ supabaseUrl: server.url, supabaseKey: server.anonKey, accounts: true }, fetchFn, store);
  d.sync = A.makeSync({ api: d.api, store, device: name, getSave: () => d.save, canApply: () => !d.playing, persist() {},
    apply: data => { const keep = {}; for (const k of A.DEVICE_KEYS) keep[k] = d.save[k]; d.save = L.sanitize(Object.assign({}, data, keep, { resume: null })); } });
  d.backup = k => JSON.parse(disk.get(A.BACKUPS[k]) || 'null');
  d.play = patch => { for (const [k, v] of Object.entries(patch)) d.save[k] = typeof v === 'function' ? v(d.save[k]) : v; };
  return d;
}
const veteran = () => Object.assign(L.freshSave(), { coins: 4321, xp: 9000, best: 12345, bestWave: 14, chars: ['luma', 'kael'], char: 'kael', weapons: ['blaster', 'smg'], items: ['i1', 'i2'], relics: ['i1', null], upgrades: { laser: 2 }, stats: Object.assign(L.freshSave().stats, { games: 40 }), profile: { name: 'Ancien', avatar: 'kael' }, ach: { first_boss: 1 }, title: 'first_boss', flags: { pseudoOk: true } });
const progress = s => [s.coins, s.xp, s.best, s.bestWave, s.chars.join(), s.weapons.join(), s.items.join(), s.relics[0], s.upgrades.laser, s.stats.games, s.profile.name, !!s.ach.first_boss];

(async () => {
  const server = await S.start({ siteUrl: SITE, log: step });
  const tokensFrom = async url => { const r = await fetch(url, { redirect: 'manual' }); const loc = r.headers.get('location') || ''; assert.ok(loc.startsWith(SITE), loc); return A.parseAuthHash(new URL(loc).hash); };
  try {
    const mac = device(server, 'Mac', veteran()), phone = device(server, 'iPhone');
    const mail = 'ana@luma.test', pw = 'motdepasse-123';

    // ───── Inscription et confirmation ─────
    await rejects(mac.api.signUp('pas-une-adresse', pw, 'Ana', SITE), 'email_invalide');
    await rejects(mac.api.signUp(mail, 'court', 'Ana', SITE), 'mdp_court');
    let before = server.mail.count();
    assert.deepEqual(await mac.api.signUp(mail, pw, 'Ancien_Pro', SITE), { confirm: true });
    assert.equal(mac.api.session(), null, 'pas de session avant confirmation');
    await rejects(mac.api.signIn(mail, pw), 'email_not_confirmed');
    const confirmLink = await server.mail.link(mail, before);
    const confirmed = await tokensFrom(confirmLink);
    assert.equal(confirmed.type, 'signup');
    assert.equal((await tokensFrom(confirmLink)).error, 'lien_expire', 'un lien ne sert qu’une fois');
    step('inscription : e-mail réel reçu, connexion refusée avant confirmation, lien à usage unique');

    const stored = server.sql(`select encrypted_password from auth.users where email = '${mail}'`);
    assert.match(stored, /^\$2[aby]\$/); assert.ok(!stored.includes(pw));
    assert.equal(server.sql(`select count(*) from auth.users where raw_user_meta_data::text like '%${pw}%'`), '0');
    step('mot de passe : haché (bcrypt) par le serveur, jamais en clair');

    // ───── Connexion ─────
    await rejects(mac.api.signIn(mail, 'mauvais-mot-de-passe'), 'invalid_credentials');
    await mac.api.signIn(mail, pw);
    assert.equal(mac.api.session().user.email, mail);
    assert.ok(![...mac.disk.values()].some(v => v.includes(pw)), 'le mot de passe n’est jamais enregistré sur l’appareil');
    step('connexion : mauvais mot de passe refusé, bon accepté, rien d’autre que la session sur l’appareil');

    // ───── Migration d'une ancienne sauvegarde ─────
    const original = progress(mac.save);
    let r = await mac.sync.run();
    assert.equal(r.status, 'link', 'rien n’est envoyé sans accord'); assert.equal(r.local.coins, 4321);
    assert.equal(server.sql('select count(*) from luma.saves'), '0');
    assert.equal((await mac.sync.link(true)).status, 'pushed');
    assert.deepEqual(progress(mac.backup('first').save), original);
    assert.deepEqual(progress(mac.save), original, 'la progression locale n’est pas modifiée');
    assert.equal(server.sql("select (data->>'coins') || ' ' || (data->>'best') || ' ' || revision from luma.saves"), '4321 12345 1');
    assert.equal(server.sql("select count(*) from luma.saves where data ?| array['opts','keys','touch','resume','lang']"), '0');
    step('ancienne sauvegarde : accord demandé, copie de sécurité faite, transfert intégral ; réglages d’appareil non envoyés');

    // ───── Pseudo ─────
    assert.deepEqual(await mac.api.rpc('lc_set_pseudo', { p_name: 'Ancien_Pro' }), { pseudo: 'Ancien_Pro' });
    assert.equal((await mac.api.rpc('lc_me')).pseudo, 'Ancien_Pro');

    // ───── Deuxième appareil ─────
    await phone.api.signIn(mail, pw);
    phone.save.opts.sfxVol = 0.1; phone.save.lang = 'en';
    r = await phone.sync.run();
    assert.equal(r.status, 'pulled'); assert.deepEqual(progress(phone.save), original);
    assert.equal(phone.save.opts.sfxVol, 0.1); assert.equal(phone.save.lang, 'en');
    assert.equal((await mac.sync.run()).status, 'synced', 'les deux sessions restent actives');
    step('2e appareil connecté en même temps : progression complète récupérée, ses réglages conservés');

    phone.play({ coins: 5000, stats: v => Object.assign({}, v, { games: 41 }), chars: v => v.concat('pixel') });
    assert.equal((await phone.sync.run()).status, 'pushed');
    assert.equal((await mac.sync.run()).status, 'pulled');
    assert.deepEqual([mac.save.coins, mac.save.stats.games, mac.save.chars.includes('pixel')], [5000, 41, true]);
    assert.equal((await mac.sync.run()).status, 'synced'); assert.equal((await phone.sync.run()).status, 'synced');
    assert.equal(server.sql('select revision from luma.saves'), '2', 'aucune écriture inutile');
    step('synchronisation dans les deux sens, sans écriture quand rien ne change');

    // ───── Hors ligne ─────
    mac.net.off = true;
    mac.play({ coins: 5600, best: 20000 });
    assert.equal((await mac.sync.run()).status, 'offline'); assert.ok(mac.api.session(), 'la coupure ne déconnecte pas');
    mac.net.off = false;
    assert.equal((await mac.sync.run()).status, 'pushed');
    assert.equal((await phone.sync.run()).status, 'pulled'); assert.equal(phone.save.best, 20000);
    server.gateway.offline = true; phone.play({ coins: 5700 });
    assert.equal((await phone.sync.run()).status, 'offline'); server.gateway.offline = false;
    assert.equal((await phone.sync.run()).status, 'pushed');
    step('hors ligne (appareil coupé, puis serveur injoignable) : progression gardée et envoyée au retour');

    // Réponse perdue après écriture : pas de faux conflit.
    await mac.sync.run();
    mac.play({ coins: 6000 }); mac.net.loseReply = true;
    assert.equal((await mac.sync.run()).status, 'offline');
    mac.play({ coins: 6100 });
    assert.equal((await mac.sync.run()).status, 'pushed', 'reconnaît son propre envoi');
    await phone.sync.run(); assert.equal(phone.save.coins, 6100);
    step('réponse du serveur perdue : le jeu reconnaît son propre envoi, sans faux conflit');

    // ───── Conflit ─────
    mac.play({ coins: 7000, xp: v => v + 10 }); phone.play({ coins: 100, items: v => v.concat('i3') });
    assert.equal((await phone.sync.run()).status, 'pushed');
    r = await mac.sync.run();
    assert.equal(r.status, 'conflict'); assert.deepEqual([r.local.coins, r.online.coins, r.device], [7000, 100, 'iPhone']);
    assert.equal(mac.save.coins, 7000, 'rien n’est remplacé sans choix');
    assert.equal(server.sql("select data->>'coins' from luma.saves"), '100');
    assert.equal((await mac.sync.resolve('device', r)).status, 'pushed');
    assert.equal(mac.backup('remote').save.coins, 100, 'la version écartée est gardée');
    assert.equal(server.sql("select count(*) from luma.save_history where data->>'coins' = '100'"), '1');
    assert.equal((await phone.sync.run()).status, 'pulled'); assert.equal(phone.save.coins, 7000);
    mac.play({ coins: 8000 }); phone.play({ coins: 9 }); await phone.sync.run();
    r = await mac.sync.run(); assert.equal((await mac.sync.resolve('online', r)).status, 'pulled');
    assert.equal(mac.save.coins, 9); assert.equal(mac.backup('replaced').save.coins, 8000);
    step('conflit entre appareils : signalé, choix du joueur dans les deux sens, version écartée conservée (appareil et serveur)');

    // Deux écritures au même instant : une seule passe.
    const rev = +server.sql('select revision from luma.saves');
    const put = d => d.api.rpc('lc_save_put', { p_data: A.cloudData(d.save), p_base: rev, p_device: d.name });
    const both = await Promise.all([put(mac), put(phone)]);
    assert.equal(both.filter(x => x.conflict).length, 1); assert.equal(+server.sql('select revision from luma.saves'), rev + 1);
    step('écritures simultanées : une seule acceptée, l’autre reçoit un conflit');
    await mac.sync.run(); await phone.sync.run();

    // Jamais de remplacement pendant une partie.
    mac.play({ coins: 1234 }); await mac.sync.run();
    phone.playing = true; const kept = phone.save.coins;
    r = await phone.sync.run(); if (r.status === 'conflict') await phone.sync.resolve('online', r);
    assert.equal(phone.save.coins, kept); phone.playing = false;
    step('pendant une partie : aucun remplacement de la sauvegarde');

    // ───── Sécurité ─────
    const eve = device(server, 'autre joueur'); before = server.mail.count();
    await eve.api.signUp('eve@luma.test', pw, 'Eve', SITE);
    const ev = await tokensFrom(await server.mail.link('eve@luma.test', before));
    eve.api.accept(await eve.api.verifyTokens(ev));
    assert.equal(await eve.api.rpc('lc_save_get'), null, 'un joueur ne voit que sa sauvegarde');
    assert.deepEqual(await eve.api.rpc('lc_history'), []);
    assert.deepEqual(await eve.api.rpc('lc_set_pseudo', { p_name: 'ancien pro' }), { error: 'pseudo_pris' });
    assert.deepEqual(await eve.api.rpc('lc_set_pseudo', { p_name: 'Àncien-Pro' }), { error: 'pseudo_pris' });
    for (const bad of ['connard', 'Admin', 'a', '<b>x</b>']) assert.ok((await eve.api.rpc('lc_set_pseudo', { p_name: bad })).error, bad);
    assert.deepEqual(await eve.api.rpc('lc_set_pseudo', { p_name: 'Eve' }), { pseudo: 'Eve' });
    assert.deepEqual(await eve.api.rpc('lc_set_pseudo', { p_name: 'Eve2' }), { pseudo: 'Eve2' });
    assert.equal((await eve.api.rpc('lc_set_pseudo', { p_name: 'Eve3' })).error, 'pseudo_delai');
    step('pseudo : unique (sans tenir compte des accents ni des séparateurs), filtré par le serveur, un changement par 7 jours');

    const raw = (path, token, method = 'GET', body) => fetch(server.url + path, { method, headers: Object.assign({ apikey: server.anonKey, 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body && JSON.stringify(body) });
    const evToken = eve.api.session().access_token;
    for (const table of ['saves', 'accounts', 'save_history']) assert.ok((await raw('/rest/v1/' + table, evToken)).status >= 400, table + ' accessible directement');
    assert.ok((await raw('/rest/v1/saves', evToken, 'PATCH', { revision: 99 })).status >= 400);
    for (const fn of ['lc_me', 'lc_save_get', 'lc_save_put', 'lc_history', 'lc_delete_account']) assert.ok((await raw('/rest/v1/rpc/' + fn, null, 'POST', {})).status >= 400, fn + ' sans compte');
    const guest = await (await raw('/auth/v1/signup', null, 'POST', {})).json();
    assert.ok(guest.access_token, 'session invitée (classement entre amis) toujours possible');
    assert.equal((await raw('/rest/v1/rpc/lc_save_get', guest.access_token, 'POST', {})).status, 400);
    const forged = server.jwt({ sub: mac.api.session().user.id, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 60 }).replace(/.$/, c => (c === 'A' ? 'B' : 'A'));
    assert.equal((await raw('/rest/v1/rpc/lc_save_get', forged, 'POST', {})).status, 401);
    const victim = server.sql(`select revision from luma.saves where user_id = '${mac.api.session().user.id}'`);
    await eve.api.rpc('lc_save_put', { p_data: A.cloudData(eve.save), p_base: 0, p_device: 'x' });
    assert.equal(server.sql(`select revision from luma.saves where user_id = '${mac.api.session().user.id}'`), victim);
    await rejects(eve.api.rpc('lc_save_put', { p_data: { v: 2 }, p_base: 1, p_device: 'x' }), 'sauvegarde_invalide');
    await rejects(eve.api.rpc('lc_save_put', { p_data: { v: 2, chars: [], x: 'a'.repeat(250000) }, p_base: 1, p_device: 'x' }), 'sauvegarde_trop_grande');
    step('sécurité : aucun accès direct aux tables ni sans compte (invité compris), jeton falsifié refusé, un joueur ne touche pas la sauvegarde d’un autre');

    // ───── Déconnexion ─────
    const refresh = phone.api.session().refresh_token, localBefore = progress(phone.save);
    await phone.api.signOut();
    assert.equal(phone.api.session(), null); assert.deepEqual(progress(phone.save), localBefore);
    assert.equal((await phone.sync.run()).status, 'signed-out');
    assert.ok((await raw('/auth/v1/token?grant_type=refresh_token', null, 'POST', { refresh_token: refresh })).status >= 400, 'jeton révoqué');
    assert.equal((await mac.sync.run()).status !== 'signed-out', true, 'l’autre appareil reste connecté');
    step('déconnexion : jeton révoqué sur le serveur, progression locale conservée, l’autre appareil reste connecté');

    // Session expirée côté serveur : le joueur est prévenu, rien n'est perdu.
    const stale = device(server, 'ancien'); await stale.api.signIn(mail, pw);
    const s = JSON.parse(stale.disk.get('luma-account-session')); s.expires_at = 0; s.refresh_token = 'jeton-perime'; stale.disk.set('luma-account-session', JSON.stringify(s));
    assert.equal((await stale.sync.run()).status, 'signed-out'); assert.equal(stale.api.session(), null);

    // ───── Récupération du mot de passe ─────
    before = server.mail.count();
    await phone.api.recover('inconnu@luma.test', SITE);
    await S.sleep(1200);
    await phone.api.recover(mail, SITE);
    const rec = await tokensFrom(await server.mail.link(mail, before));
    assert.equal(rec.type, 'recovery');
    assert.ok(!server.mail.mails.slice(before).some(m => m.to === 'inconnu@luma.test'), 'aucun e-mail pour une adresse inconnue');
    phone.api.accept(await phone.api.verifyTokens(rec));
    await rejects(phone.api.updatePassword(pw), 'same_password');
    await phone.api.updatePassword('nouveau-secret-456');
    await phone.api.signOut();
    await rejects(phone.api.signIn(mail, pw), 'invalid_credentials');
    await phone.api.signIn(mail, 'nouveau-secret-456');
    r = await phone.sync.run();
    assert.ok(['synced', 'pulled', 'conflict'].includes(r.status), r.status);
    step('récupération : e-mail reçu, nouveau mot de passe actif, ancien refusé, progression retrouvée');

    // Recul de progression et effacement local : jamais envoyés sans accord.
    await mac.api.signOut(); await mac.api.signIn(mail, 'nouveau-secret-456');
    let m = await mac.sync.run(); if (m.status === 'conflict') await mac.sync.resolve('online', m);
    const onlineXp = () => server.sql(`select data->>'xp' from luma.saves where user_id = '${mac.api.session().user.id}'`);
    mac.play({ xp: 9999999, stats: v => Object.assign({}, v, { games: 500 }) }); assert.equal((await mac.sync.run()).status, 'pushed');
    const advanced = onlineXp();
    mac.save = veteran(); // une vieille copie de secours vient d'être restaurée sur l'appareil
    m = await mac.sync.run(); assert.deepEqual([m.status, m.kind], ['conflict', 'recul']);
    assert.equal(onlineXp(), advanced, 'le compte n’est pas écrasé');
    mac.save = L.freshSave(); mac.sync.detach(); // « Réinitialiser la progression »
    m = await mac.sync.run(); assert.equal(m.status, 'pulled'); assert.equal(String(mac.save.xp), advanced);
    step('copie ancienne restaurée ou progression effacée : le compte n’est jamais écrasé en silence');

    // Autre compte sur un appareil déjà rattaché : jamais d'envoi automatique.
    await eve.api.signOut(); const shared = phone; await shared.sync.run();
    await shared.api.signOut();
    before = server.mail.count(); await shared.api.signUp('leo@luma.test', pw, 'Leo', SITE);
    shared.api.accept(await shared.api.verifyTokens(await tokensFrom(await server.mail.link('leo@luma.test', before))));
    r = await shared.sync.run();
    assert.equal(r.status, 'link'); assert.match(r.other, /^a•••@luma\.test$/);
    const mine = progress(shared.save);
    assert.equal((await shared.sync.link(false, L.freshSave())).status, 'pushed');
    assert.equal(shared.save.coins, 0); assert.deepEqual(progress(shared.backup('replaced').save), mine);
    step('autre compte sur le même appareil : la progression du précédent n’est pas transférée sans accord, et reste copiée');

    // ───── Suppression ─────
    await shared.api.rpc('lc_delete_account'); shared.api.forget();
    assert.equal(server.sql("select count(*) from auth.users where email = 'leo@luma.test'"), '0');
    assert.equal(server.sql('select count(*) from luma.saves s where not exists (select 1 from auth.users u where u.id = s.user_id)'), '0');
    await rejects(shared.api.signIn('leo@luma.test', pw), 'invalid_credentials');
    step('suppression de compte : identifiants et données effacés');
    console.log('Comptes et synchronisation sur un vrai serveur : SUCCÈS');
  } finally { server.stop(); }
})().catch(e => { console.error(e); process.exit(1); });
