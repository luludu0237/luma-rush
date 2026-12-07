// Mise à jour réelle d'une installation existante, dans le vrai Chrome : version publiée (branche main) → version de travail,
// à la même adresse, avec la sauvegarde d'un ancien joueur. Lancer : node tests/pwa-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execSync } = require('node:child_process');
const { serve, launch, available } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const ROOT = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-pwa-'));
const dir = n => { const d = path.join(tmp, n); fs.mkdirSync(d, { recursive: true }); return d; };
const published = dir('publie'), work = dir('travail'), future = dir('suivante');
execSync(`git archive ${process.env.FROM || "main"} | tar -x -C "${published}"`, { cwd: ROOT }); // FROM=<révision> : partir d’une autre version publiée
for (const d of [work, future]) for (const n of ['index.html', 'sw.js', 'manifest.webmanifest', 'js', 'css', 'assets', 'icons']) fs.cpSync(path.join(ROOT, n), path.join(d, n), { recursive: true });
const NEW = require('../js/data.js').VERSION, SHORT = NEW.replace(/\.0$/, ''); // 4.4.0 → 4.4, 4.4.1 → 4.4.1 : un correctif change aussi le cache
// Version « suivante » fictive, pour vérifier la mise à jour d'après.
const edit = (f, a, b) => { const p = path.join(future, f), s = fs.readFileSync(p, 'utf8'); assert.ok(s.includes(a), f + ' : ' + a); fs.writeFileSync(p, s.split(a).join(b)); };
edit('sw.js', `'luma-rush-${SHORT}'`, "'luma-rush-9.9'"); edit('js/data.js', `const VERSION = '${NEW}';`, "const VERSION = '9.9.0';"); edit('js/data.js', "const NEWS_ID = '", "const NEWS_ID = '9.9-"); /* une mise à jour importante */ edit('index.html', `?v=${SHORT}`, '?v=9.9');
const step = s => console.log('  ✓ ' + s);
const OLD_SAVE = { v: 2, coins: 4321, xp: 9000, best: 12345, bestDist: 900, bestWave: 14, chars: ['luma', 'kael'], char: 'kael', skins: ['default', 'braise'], weapons: ['blaster', 'smg'], items: ['i1', 'i2'], relics: ['i1', null], lives: 7, stats: { games: 40, kills: 300 }, profile: { name: 'Ancien', avatar: 'kael' }, flags: { egg: true }, opts: { sfxVol: 0.3, musicVol: 0.2, quality: 'auto', shake: false } };
const CHECK = `const s = LR.P.save; return { v: LR.D.VERSION, coins: s.coins, xp: s.xp, best: s.best, wave: s.bestWave, chars: s.chars.join(), skins: s.skins.join(), weapons: s.weapons.join(), items: s.items.join(), relic: s.relics[0], lives: s.lives, games: s.stats.games, name: s.profile.name, egg: !!s.flags.egg, sfx: s.opts.sfxVol, id: s.saveId || '' };`;
const same = (r, version, name = 'Ancien') => assert.deepEqual([r.v, r.coins >= 4321, r.xp >= 9000, r.best, r.wave, r.chars, r.skins.startsWith('default,braise'), r.weapons, r.items.startsWith('i1,i2'), r.relic, r.lives, r.games, r.name, r.egg, r.sfx],
  [version, true, true, 12345, 14, 'luma,kael', true, 'blaster,smg', true, 'i1', 7, 40, name, true, 0.3]);
const cachesNow = "return (await caches.keys()).filter(k => k.startsWith('luma-rush-')).sort().join();";

(async () => {
  const server = await serve(published), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    // 1. L'installation actuelle : version publiée, service worker actif, sauvegarde d'un ancien joueur.
    await c.go(server.url);
    await c.run('await navigator.serviceWorker.ready; return 1;');
    await c.run(`localStorage.setItem('luma-rush-v2', ${JSON.stringify(JSON.stringify(OLD_SAVE))}); return 1;`);
    // La page 3.3 réécrit sa sauvegarde en se fermant : on la remplace après chargement puis on recharge sans la laisser écraser.
    await c.run(`LR.P.replace(LR.D.sanitize(${JSON.stringify(OLD_SAVE)})); return 1;`);
    await c.reload();
    await c.until('!!navigator.serviceWorker.controller', 'page contrôlée par le service worker');
    const before = await c.run(CHECK); const oldVersion = before.v; same(before, oldVersion);
    const oldRaw = await c.run("return localStorage.getItem('luma-rush-v2');");
    step(`installation ${oldVersion} active, sauvegarde en place (cache ${await c.run(cachesNow)})`);

    // 2. Publication de la nouvelle version à la MÊME adresse.
    server.root = work;
    await c.reload();
    // 2.7 à 3.3 : remplacées d'office. Depuis 4.5 : la nouvelle version attend que le joueur touche METTRE À JOUR (jamais en pleine partie).
    if (!/^(2\.|3\.[0-3]\.)/.test(oldVersion)) {
      await c.until('!!(await navigator.serviceWorker.getRegistration()).waiting', 'nouvelle version en attente', 40000);
      await c.reload();
      assert.equal(await c.run('return LR.D.VERSION;'), oldVersion, 'un simple rechargement garde la version en cours (pas de mélange)');
      await c.until("!document.getElementById('updateBar').hidden", 'mise à jour proposée', 20000);
      await c.run("window.__old = true; document.getElementById('updateBtn').click(); return 1;");
      await c.until(`!window.__old && window.LR && LR.D && LR.D.VERSION === '${NEW}' && !!LR.UI`, 'rechargement sur la nouvelle version', 40000);
      step(`${oldVersion} : nouvelle version proposée, installée par le bouton METTRE À JOUR`);
    }
    await c.until(`(await caches.keys()).filter(k => k.startsWith('luma-rush-')).join() === 'luma-rush-${SHORT}'`, 'nouveau cache seul, ancien supprimé', 40000);
    await c.reload();
    assert.equal(await c.run('return LR.D.VERSION;'), NEW);
    step(`mise à jour vers ${NEW} sans réinstallation (cache ${await c.run(cachesNow)})`);
    const after = await c.run(CHECK); same(after, NEW); assert.match(after.id, /^[a-z0-9-]{8,}$/);
    const copy = await c.run(`return localStorage.getItem('luma-rush-v2-avant-${NEW}');`);
    assert.equal(JSON.parse(copy).coins, JSON.parse(oldRaw).coins);
    step('progression intacte après migration, copie d’avant mise à jour conservée');

    // 3. Parcours de l'ancien joueur : nouveautés, pseudo, menu.
    const on = id => `document.getElementById('${id}').classList.contains('on')`;
    await c.until(on('news'), 'page des nouveautés');
    // La grande mise à jour, puis « Aussi dans Luma Rush » replié (4.5).
    assert.deepEqual(await c.run("return [document.querySelectorAll('#newsList .news-card').length, document.querySelectorAll('#newsList .news-group').length, document.querySelector('#news h2').textContent, document.getElementById('newsOk').textContent];"), [await c.run('return LR.D.NEWS.length;'), await c.run('return LR.D.NEWS_GROUPS.length;'), 'Bienvenue dans Luma Rush !', 'C’est parti !']);
    await c.run("document.getElementById('splash').style.display = 'none'; return 1;"); await c.sleep(900); await c.shot(path.join(process.env.SHOTS || tmp, 'chrome-news.png'));
    await c.run("document.getElementById('newsOk').click(); return 1;");
    await c.until(on('onboard'), 'page du pseudo');
    assert.equal(await c.run("return document.getElementById('obName').value;"), 'Ancien');
    await c.run("const i = document.getElementById('obName'); i.value = ''; document.getElementById('obOk').click(); return 1;");
    assert.ok(await c.run("return document.getElementById('obError').textContent.length > 0 && document.getElementById('onboard').classList.contains('on');"), 'pseudo vide refusé');
    await c.run("document.getElementById('obName').value = 'Ancien_Pro'; document.getElementById('obOk').click(); return 1;");
    await c.until(on('hub'), 'menu principal');
    const named = await c.run(CHECK); same(named, NEW, 'Ancien_Pro'); assert.equal(named.id, after.id, 'le pseudo ne change pas la sauvegarde');
    step('nouveautés → pseudo (vide refusé) → menu ; même sauvegarde, même identifiant');
    await c.reload(); await c.until(on('hub'), 'menu direct');
    assert.equal(await c.run("return document.getElementById('news').classList.contains('on') || document.getElementById('onboard').classList.contains('on');"), false);
    same(await c.run(CHECK), NEW, 'Ancien_Pro');
    step('au lancement suivant : ni nouveautés ni pseudo, tout est rechargé automatiquement');

    // 4. Hors connexion.
    server.offline = true; await c.reload(); assert.equal(await c.run('return LR.D.VERSION;'), NEW);
    assert.equal(await c.run('return Object.keys(LR.E.IMG).length;') >= 17, true, 'images disponibles hors ligne');
    server.offline = false;
    step('hors connexion : le jeu et ses images se chargent depuis le cache');

    // 5. Mise à jour suivante : jamais pendant une partie, proposée au menu.
    server.root = future;
    await c.run("LR.P.save.opts.tutoBattle = true; document.getElementById('battleBtn').click(); await new Promise(r => setTimeout(r, 200)); document.getElementById('startBtn').click(); await new Promise(r => setTimeout(r, 500)); window.__partie = 1; await (await navigator.serviceWorker.getRegistration()).update(); return 1;");
    await c.until('!!(await navigator.serviceWorker.getRegistration()).waiting', 'nouvelle version en attente', 40000);
    await c.sleep(1500);
    assert.deepEqual(await c.run('return [window.__partie, LR.UI.state(), LR.D.VERSION];'), [1, 'play', NEW], 'la partie continue, sans rechargement');
    step('une nouvelle version arrive pendant une partie : aucune interruption');
    await c.run("document.getElementById('pauseBtn').click(); await new Promise(r => setTimeout(r, 200)); document.getElementById('quitBtn').click(); const cf = document.getElementById('confirm'); if (cf && cf.classList.contains('on')) document.getElementById('cfYes').click(); return 1;");
    await c.until("LR.UI.state() === 'over'", 'fin de partie');
    assert.equal(await c.run("return document.getElementById('resUpdate').hidden;"), false, 'proposée après la partie');
    await c.run("await new Promise(r => setTimeout(r, 1300)); while (document.getElementById('reveal').classList.contains('on')) { document.getElementById('rvOk').click(); await new Promise(r => setTimeout(r, 80)); } document.getElementById('resMenuBtn').click(); return 1;");
    await c.until("!document.getElementById('updateBar').hidden", 'proposée au menu');
    const total = await c.run('return LR.P.save.stats.games;');
    await c.run("window.__old = true; document.getElementById('updateBtn').click(); return 1;");
    await c.until("!window.__old && window.LR && LR.D && LR.D.VERSION === '9.9.0' && !!LR.UI", 'rechargement sur la version suivante', 40000);
    assert.equal(await c.run('return LR.P.save.stats.games;'), total);
    assert.equal(await c.run('return LR.P.save.profile.name;'), 'Ancien_Pro');
    await c.until(on('news'), 'nouveautés de la version suivante');
    step('bouton « Mettre à jour » : nouvelle version chargée, sauvegarde conservée, ses nouveautés affichées une fois');
    assert.deepEqual(c.errors, []);
    console.log('Mise à jour d’une installation existante : SUCCÈS (Chrome, serveur local)');
  } finally { await c.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
