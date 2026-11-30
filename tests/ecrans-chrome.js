// Sans comptes : tous les écrans s'ouvrent sans erreur, le profil se modifie, la progression se réinitialise, et rien ne
// parle de connexion. Aucun serveur n'est contacté tant qu'on n'utilise pas le classement. node tests/ecrans-chrome.js
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const tap = async id => { await c.run(`${$(id)}.click(); await new Promise(r => setTimeout(r, 250)); return 1;`); };
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await c.go(server.url); await sleep(500);
    await c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.profile.name = 'Avant'; s.stats.games = 5; s.coins = 900; s.xp = 3000; s.seenNews = LR.D.NEWS_ID; LR.P.persist(); return 1;`);
    await c.go(server.url); await sleep(900);
    for (const id of ['hub', 'shop', 'collection', 'custom', 'achievements', 'board', 'settings', 'profilePage', 'keys']) {
      await c.run(`LR.UI.go('${id}'); await new Promise(r => setTimeout(r, 300)); return 1;`);
      assert.ok(await c.run(`return ${$(id)}.classList.contains('on');`), id);
      const accounts = await c.run(`return [...${$(id)}.querySelectorAll('input[type=password], input[type=email]')].length + (/MON COMPTE|SE CONNECTER|CRÉER UN COMPTE|J’AI DÉJÀ UN COMPTE/i.test(${$(id)}.innerText) ? 1 : 0);`);
      assert.equal(accounts, 0, id + ' parle encore de compte');
    }
    assert.equal(await c.run("return !!(LR.Account || LR.AccountUI || document.getElementById('accountBtn') || document.getElementById('obAccount'));"), false);
    assert.match(await c.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); return ${$('accountInfo')}.textContent;`), /Aucun compte en ligne/);
    step('9 écrans ouverts sans erreur, aucun écran, champ ou bouton de connexion ; texte d’origine dans les réglages');
    // Profil : le pseudo se change comme avant les comptes.
    await c.run("LR.UI.go('profilePage'); return 1;"); await tap('pfEdit');
    await c.run(`const i = ${$('nameInput')}; i.value = 'Apres'; i.dispatchEvent(new Event('input')); return 1;`); await tap('profileSave');
    assert.equal(await c.run('return LR.P.save.profile.name;'), 'Apres');
    await c.reload(); await sleep(600); assert.equal(await c.run('return LR.P.save.profile.name;'), 'Apres');
    step('profil : pseudo modifié, conservé après rechargement');
    // Réinitialisation : confirmation par le mot EFFACER, puis progression neuve.
    await c.run("LR.UI.go('settings'); return 1;"); await tap('resetBtn');
    await tap('cfYes'); assert.equal(await c.run('return LR.P.save.coins;'), 900, 'sans le mot, rien ne s’efface');
    await c.run(`${$('cfInput')}.value = 'EFFACER'; return 1;`); await tap('cfYes'); await sleep(600);
    assert.deepEqual(await c.run('return [LR.P.save.coins, LR.P.save.xp, LR.UI.state()];'), [0, 0, 'menu']);
    step('réinitialisation : exige « EFFACER », puis fonctionne');
    assert.deepEqual(await c.run("return [...new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).origin))];"), [new URL(server.url).origin], 'aucun serveur extérieur contacté');
    assert.deepEqual(c.errors, []);
    step('aucune erreur, aucun serveur extérieur contacté au cours de ce parcours');
    console.log('Écrans sans compte : SUCCÈS');
  } catch (e) { console.error('ÉCHEC :', e.message, c.errors); process.exitCode = 1; }
  finally { await c.close(); server.close(); }
})();
