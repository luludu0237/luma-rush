// Les comptes dans deux vrais navigateurs Chrome (un « Mac » et un « téléphone ») avec le vrai serveur local :
// tout passe par l'interface du jeu, et les liens des e-mails sont ouverts dans le navigateur. Lancer : node tests/accounts-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const S = require('./server/stack.js');
const { serve, launch, available, sleep } = require('./chrome.js');
const why = !available() ? 'Google Chrome absent.' : S.unavailable();
if (why) { console.log('Non exécuté : ' + why); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const step = s => console.log('  ✓ ' + s);
const OLD = { v: 2, coins: 4321, xp: 9000, best: 12345, bestWave: 14, chars: ['luma', 'kael'], char: 'kael', weapons: ['blaster', 'smg'], items: ['i1', 'i2'], relics: ['i1', null], stats: { games: 40 }, profile: { name: 'Ancien', avatar: 'kael' }, flags: { egg: true } };
const $ = id => `document.getElementById('${id}')`;
const on = id => `${$(id)}.classList.contains('on')`;

(async () => {
  const site = await serve(path.join(__dirname, '..'));
  const server = await S.start({ siteUrl: site.url, log: step });
  const real = fs.readFileSync(path.join(__dirname, '..', 'js', 'config.js'), 'utf8');
  const mac = await launch(), phone = await launch();
  const online = `select data->>'coins' from luma.saves s join auth.users u on u.id = s.user_id where u.email = 'ana@luma.test'`;
  const h = c => ({
    c, click: id => c.run(`${$(id)}.click(); return 1;`),
    text: () => c.run(`return ${$('accountBox')}.innerText;`),
    button: label => c.until(`(() => { const b = [...document.querySelectorAll('#accountBox button')].find(x => x.textContent === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`, 'bouton ' + label),
    yes: () => c.run(`await new Promise(r => setTimeout(r, 150)); if (!${$('confirm')}.classList.contains('on')) throw new Error('pas de confirmation'); ${$('cfYes')}.click(); return 1;`),
    submit: values => c.run(`const v = ${JSON.stringify(values)}; for (const [k, x] of Object.entries(v)) document.getElementById(k).value = x; document.querySelector('#accountBox form').requestSubmit(); return 1;`),
    sees: (re, label) => c.until(`${re}i.test(${$('accountBox')}.innerText)`, label).catch(async e => { throw new Error(e.message + '\nÉcran : ' + (await c.run(`return ${$('accountBox')}.innerText;`)) + '\nErreurs : ' + c.errors.join(' | ')); }),
    synced: () => c.until(`(() => { const s = ${$('accountBtn')}.dataset.state; return s === 'ok'; })()`, 'synchronisé', 25000),
    save: () => c.run('const s = LR.P.save; return { coins: s.coins, xp: s.xp, best: s.best, chars: s.chars.join(), items: s.items.join(), games: s.stats.games, name: s.profile.name };'),
    fits: async () => assert.deepEqual(await c.run(`return [...${$('account')}.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className || e.tagName).slice(0, 3);`), [], 'débordement'),
    shot: async name => { await c.until(`getComputedStyle(${$('splash')}).visibility === 'hidden'`, 'chargé'); await sleep(450); await c.run(`${$('toasts')}.textContent = ''; return 1;`); await c.shot(path.join(SHOTS, name)); },
  });
  const A = h(mac), B = h(phone);
  try {
    await mac.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await phone.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
    await phone.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    // Configuration publiée telle quelle : aucun écran de compte.
    await mac.go(site.url);
    assert.deepEqual(await mac.run(`return [${$('accountBtn')}.hidden, ${$('obAccount')}.hidden, ${$('settingsAccountBtn')}.hidden, LR.AccountUI.enabled()];`), [true, true, true, false]);
    step('configuration publique actuelle : comptes désactivés, aucun écran visible');
    // Même jeu, configuré vers le serveur local.
    site.overrides['js/config.js'] = real.replace(/accounts: false, supabaseUrl: '[^']*', supabaseKey: '[^']*'/, `accounts: true, supabaseUrl: '${server.url}', supabaseKey: '${server.anonKey}'`);
    assert.ok(site.overrides['js/config.js'].includes(server.url));
    await mac.run("for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); localStorage.clear(); return 1;");

    // ───── Ancien joueur sur le Mac ─────
    await mac.go(site.url);
    await mac.run(`LR.P.replace(LR.D.sanitize(${JSON.stringify(OLD)})); LR.P.save.seenVersion = ''; LR.P.save.seenNews = ''; LR.P.save.flags.pseudoChosen = false; LR.P.persist(); return 1;`);
    await mac.reload();
    await mac.until(on('news'), 'nouveautés'); assert.ok(await mac.run(`return ${$('newsList')}.innerText.includes('compte');`));
    await A.click('newsOk'); await mac.until(on('onboard'), 'pseudo'); await A.click('obOk'); await mac.until(on('hub'), 'menu');
    const original = await A.save(); assert.equal(original.coins, 4321);
    await A.click('accountBtn'); await mac.until(on('account'), 'écran compte'); await A.shot('compte-connexion.png');
    await A.button('CRÉER UN COMPTE');
    await A.submit({ acEmail: 'ana@luma.test', acPseudo: 'Ancien_Pro', acPassword: 'motdepasse-123', acPassword2: 'different-123' });
    await A.sees('/différents/', 'mots de passe différents');
    const before = server.mail.count();
    await A.submit({ acEmail: 'ana@luma.test', acPseudo: 'Ancien_Pro', acPassword: 'motdepasse-123', acPassword2: 'motdepasse-123' });
    await A.sees('/Demande enregistrée/', 'demande prise en compte'); await A.sees('/Serveur de test local : aucun e-mail réel n’est envoyé/', 'mode local signalé');
    step('Mac : inscription par l’interface (mots de passe différents refusés), e-mail de confirmation envoyé');
    const link = await server.mail.link('ana@luma.test', before);
    await mac.send('Page.navigate', { url: link }); await sleep(800); await mac.ready();
    await mac.until(`${on('account')} && /Adresse confirmée/i.test(${$('accountBox')}.innerText)`, 'adresse confirmée', 30000);
    assert.ok(!(await mac.run('return location.href;')).includes('token'), 'jetons retirés de l’adresse');
    assert.ok(await mac.run("return !localStorage.getItem('luma-account-session');"), 'aucune session avant l’accord');
    await A.button('CONTINUER');
    await A.sees('/Transférer ta progression/', 'proposition de transfert');
    assert.equal(server.sql('select count(*) from luma.saves'), '0'); await A.shot('compte-transfert.png');
    await A.button('TRANSFÉRER MA PROGRESSION'); await A.synced();
    assert.equal(server.sql(online), '4321');
    assert.equal(await mac.run("return JSON.parse(localStorage.getItem('luma-rush-v2-avant-compte')).save.coins;"), 4321);
    await mac.until(`LR.P.save.profile.name === 'Ancien_Pro'`, 'pseudo du compte');
    assert.ok(await mac.run("return !Object.values(localStorage).some(v => v.includes('motdepasse-123'));"));
    step('lien de l’e-mail ouvert : compte affiché, jetons retirés de l’adresse, transfert seulement après accord, copie de sécurité faite');
    await mac.reload(); await mac.until(on('hub'), 'menu'); await A.synced();
    step('après actualisation : toujours connecté, synchronisé');

    // ───── Nouveau téléphone ─────
    await phone.go(site.url);
    await phone.until(on('onboard'), 'premier lancement');
    await B.click('obAccount'); await phone.until(on('account'), 'compte'); await B.fits(); await B.shot('compte-tel-connexion.png');
    await B.submit({ acEmail: 'ana@luma.test', acPassword: 'faux-mot-de-passe' }); await B.sees('/E-mail ou mot de passe incorrect/', 'refus');
    await B.submit({ acEmail: 'ana@luma.test', acPassword: 'motdepasse-123' });
    await phone.until(`${on('hub')} && LR.P.save.coins === 4321`, 'progression récupérée', 30000);
    const got = await B.save();
    assert.deepEqual([got.xp >= original.xp, got.best, got.chars, got.items.startsWith('i1,i2'), got.games, got.name], [true, 12345, 'luma,kael', true, 40, 'Ancien_Pro']);
    assert.equal(await mac.run("return !!localStorage.getItem('luma-account-session');"), true);
    step('téléphone neuf (320 px) : « J’ai déjà un compte » → progression complète et pseudo retrouvés, directement au menu ; le Mac reste connecté');

    // ───── Hors ligne puis retour ─────
    await B.synced();
    server.gateway.offline = true;
    await phone.run(`LR.P.save.coins = 5200; LR.P.save.stats.games = 41; LR.P.persist(); return 1;`);
    await phone.until(`${$('accountBtn')}.dataset.state === 'wait'`, 'état hors ligne', 25000);
    // Une partie reste jouable sans serveur.
    await phone.run(`${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 150)); ${$('startBtn')}.click(); await new Promise(r => setTimeout(r, 400)); return 1;`);
    await phone.until("LR.UI.state() === 'play'", 'partie hors ligne');
    await phone.run(`${$('pauseBtn')}.click(); await new Promise(r => setTimeout(r, 150)); ${$('quitBtn')}.click(); if (${$('confirm')}.classList.contains('on')) ${$('cfYes')}.click(); for (let i = 0; i < 100 && LR.UI.state() !== 'over'; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1300)); while (${$('reveal')}.classList.contains('on')) { ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 60)); } ${$('resMenuBtn')}.click(); return 1;`);
    assert.equal(server.sql(online), '4321', 'rien n’a pu partir');
    server.gateway.offline = false;
    await phone.run("dispatchEvent(new Event('online')); return 1;"); await B.synced();
    const offlineCoins = String((await B.save()).coins);
    assert.equal(server.sql(online), offlineCoins);
    step('hors ligne : le jeu reste jouable, l’état est signalé, et tout part au retour de la connexion');
    await mac.run("document.dispatchEvent(new Event('visibilitychange')); return 1;"); await sleep(300);
    await A.click('accountBtn'); await A.button('SYNCHRONISER MAINTENANT');
    await mac.until(`LR.P.save.coins === ${offlineCoins} && LR.P.save.stats.games === 42`, 'Mac à jour', 25000);
    step('le Mac reçoit la progression jouée sur le téléphone');
    await A.click('accountBack');

    // ───── Conflit ─────
    server.gateway.offline = true;
    await mac.run('LR.P.save.coins = 9000; LR.P.save.xp += 5; LR.P.persist(); return 1;');
    await phone.run('LR.P.save.coins = 150; LR.P.save.xp += 9; LR.P.persist(); return 1;');
    await sleep(1500); server.gateway.offline = false;
    await phone.run("dispatchEvent(new Event('online')); return 1;");
    await phone.until(`(async () => true)() && ${$('accountBtn')}.dataset.state === 'ok'`, 'téléphone envoyé', 25000);
    for (let i = 0; i < 100 && server.sql(online) !== '150'; i++) await sleep(150);
    assert.equal(server.sql(online), '150');
    await mac.run("dispatchEvent(new Event('online')); return 1;");
    await mac.until(`${on('account')} && /Quelle progression garder/i.test(${$('accountBox')}.innerText)`, 'écran de conflit', 30000);
    const t = await A.text(); assert.ok(/9[\s  ]000/.test(t) && /150/.test(t), t);
    assert.equal((await A.save()).coins, 9000, 'rien remplacé avant le choix'); await A.shot('compte-conflit.png');
    await A.button('GARDER CELLE DU COMPTE'); await A.yes();
    await mac.until('LR.P.save.coins === 150', 'version du compte appliquée'); await A.synced();
    assert.equal(await mac.run("return JSON.parse(localStorage.getItem('luma-rush-v2-avant-sync')).save.coins;"), 9000);
    step('conflit : écran avec les deux progressions, rien de remplacé avant le choix, version écartée copiée');

    // ───── Effacement local, déconnexion ─────
    await B.click('accountBtn'); await B.fits(); await B.shot('compte-tel-connecte.png');
    await B.button('SE DÉCONNECTER'); await B.yes();
    await B.sees('/SE CONNECTER/', 'déconnecté');
    assert.equal((await B.save()).coins, 150, 'progression conservée');
    await mac.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); ${$('resetBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('cfInput')}.value = 'EFFACER'; ${$('cfYes')}.click(); return 1;`);
    await mac.until('LR.P.save.coins === 0', 'progression locale effacée'); await sleep(5500);
    assert.equal(server.sql(online), '150', 'le compte n’est pas effacé');
    assert.equal(await mac.run('return LR.AccountUI.signedIn();'), false);
    step('déconnexion : progression gardée ; « Réinitialiser » sur le Mac connecté déconnecte sans effacer le compte');

    // ───── Mot de passe oublié ─────
    await B.button('MOT DE PASSE OUBLIÉ ?');
    const n = server.mail.count(); await sleep(1200);
    await B.submit({ acEmail: 'ana@luma.test' }); await B.sees('/Demande enregistrée/', 'demande de lien'); await B.sees('/aucun e-mail réel/', 'mode local signalé');
    await phone.send('Page.navigate', { url: await server.mail.link('ana@luma.test', n) }); await sleep(800); await phone.ready();
    await phone.until(`${on('account')} && /Nouveau mot de passe/.test(${$('accountBox')}.innerText)`, 'nouveau mot de passe', 30000);
    assert.ok(!(await phone.run('return location.href;')).includes('token'));
    await B.fits(); await B.shot('compte-tel-motdepasse.png');
    await B.submit({ acPassword: 'nouveau-secret-456', acPassword2: 'nouveau-secret-456' }); await B.synced();
    await B.button('SE DÉCONNECTER'); await B.yes(); await B.sees('/SE CONNECTER/', 'déconnecté');
    await B.submit({ acEmail: 'ana@luma.test', acPassword: 'motdepasse-123' }); await B.sees('/incorrect/', 'ancien refusé');
    await B.submit({ acEmail: 'ana@luma.test', acPassword: 'nouveau-secret-456' }); await B.synced();
    step('mot de passe oublié par l’interface : lien, nouveau mot de passe, ancien refusé');
    await phone.send('Page.navigate', { url: site.url + '#error=access_denied&error_code=otp_expired&error_description=x' }); await sleep(300); await phone.reload();
    // Interface en anglais.
    await phone.run("LR.P.save.lang = 'en'; LR.P.persist(); return 1;"); await phone.reload(); await phone.until(on('hub'), 'menu');
    await B.click('accountBtn'); await sleep(900);
    const en = await B.text(); assert.ok(/SYNC NOW/.test(en) && !/SYNCHRONISER|DÉCONNECTER/.test(en), en); await B.fits();
    step('écrans de compte en anglais, sans débordement à 320 px');
    assert.deepEqual(mac.errors.concat(phone.errors), []);
    console.log(`Comptes dans deux navigateurs avec un vrai serveur : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await mac.close(); await phone.close(); server.stop(); site.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
