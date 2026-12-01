// Coop 4.1 « comme une app installée » : le jeu ET la salle servis par tools/salle.js, ouverts SANS paramètre et en mode
// écran d'accueil (display-mode standalone), deux Chrome. Bouton COOP présent (menu et Battle Mode), code tapé en minuscules,
// préparation indépendante (MON ÉQUIPEMENT), PRÊT / PAS PRÊT, lancement bloqué tant que tous ne sont pas prêts, partie relayée.
// Lancer : node tests/coop-installe-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { launch, available, sleep } = require('./chrome.js');
const { createServer } = require('../tools/salle.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-coop-app-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const room = createServer(); await new Promise(ok => room.server.listen(0, '127.0.0.1', ok));
  const site = `http://127.0.0.1:${room.server.address().port}/`;
  const a = await launch(), b = await launch(); let standalone = true;
  try {
    // Les fichiers privés ne sont jamais servis par ce serveur.
    for (const p of ['tools/salle.js', 'supabase/README.md', '.git/config', 'tests/chrome.js', 'PLAN-4.0.md', 'TEST-IPHONE.md']) assert.equal((await fetch(site + p)).status, 404, p);
    const setup = async (c, name) => {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
      await c.go(site);
      await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo ' + name);
      await c.run(`${$('obName')}.value = '${name}'; ${$('obOk')}.click(); return 1;`);
      await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
      assert.ok(await c.run(`return !location.search;`), 'ouvert sans paramètre, comme l’icône de l’écran d’accueil');
      standalone = standalone && await c.run(`return matchMedia('(display-mode: standalone)').matches;`);
      await c.run(`const s = LR.P.save; s.chars = LR.D.CHARACTERS.map(x => x.id); s.weapons = LR.D.WEAPONS.map(x => x.id); s.opts.tutoBattle = true; LR.P.persist(); return 1;`);
    };
    await setup(a, 'Alice'); await setup(b, 'Bruno');
    assert.ok(await a.run(`return /COOP/.test(${$('battleBtn')}.textContent) && !document.getElementById('coopBtn');`), 'la coop est annoncée dans le BATTLE MODE');
    // Les deux passent par le BATTLE MODE (« COOP À DEUX » ; plus de raccourci séparé dans le menu).
    await a.run(`${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
    await b.run(`${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); if (${$('friendsBtn')}.textContent !== 'COOP À DEUX') throw new Error('bouton'); ${$('friendsBtn')}.click(); return 1;`);
    for (const c of [a, b]) await c.until(`${$('coop')}.classList.contains('on') && /Crée une salle/.test(${$('coopStatus')}.textContent)`, 'salle trouvée sur le même serveur', 8000);
    step(`app installée (sans paramètre${standalone ? ', mode écran d’accueil émulé' : ', émulation du mode écran d’accueil indisponible'}) : COOP visible, salle trouvée automatiquement, aussi depuis le Battle Mode`);

    await a.run(`${$('coopCreate')}.click(); return 1;`);
    await a.until(`${$('coopCodeShow')}.textContent.length === 5`, 'code de salle');
    const code = await a.run(`return ${$('coopCodeShow')}.textContent;`);
    await b.run(`${$('coopCode')}.value = ' ${code.slice(0, 2).toLowerCase()} ${code.slice(2).toLowerCase()} '; ${$('coopJoin')}.click(); return 1;`);
    for (const c of [a, b]) await c.until(`document.querySelectorAll('.coop-card b').length === 2 && /PRÊT/.test(${$('coopStatus')}.textContent)`, 'salon relié', 15000);
    step(`salle ${code} rejointe avec le code tapé en minuscules et avec des espaces ; relais de la salle actif`);

    // Préparation indépendante : Bruno change de personnage et d'arme dans le vrai écran de préparation.
    await a.run(`${$('coopReady')}.click(); return 1;`);
    await sleep(400);
    assert.ok(await a.run(`return ${$('coopGo')}.disabled;`), 'lancement impossible : Bruno n’est pas prêt');
    await b.run(`${$('coopGear')}.click(); return 1;`);
    await b.until(`${$('prep')}.classList.contains('on') && ${$('startBtn')}.textContent === 'RETOUR AU SALON' && ${$('battleWays')}.hidden`, 'préparation coop');
    await b.run(`[...document.querySelectorAll('#prepChars button, #prepChars .char')].find(x => /Kael/.test(x.textContent)).click(); await new Promise(r => setTimeout(r, 100)); [...document.querySelectorAll('#prepWeapons button')].find(x => /Railgun/.test(x.textContent)).click(); ${$('startBtn')}.click(); return 1;`);
    await b.until(`${$('coop')}.classList.contains('on')`, 'retour au salon');
    await a.until(`[...document.querySelectorAll('.coop-card')].some(c => /Bruno/.test(c.textContent) && /Kael/.test(c.textContent))`, 'Alice voit l’équipement de Bruno', 8000);
    await b.run(`${$('coopReady')}.click(); return 1;`);
    await a.until(`!${$('coopGo')}.disabled`, 'tous prêts', 8000);
    // Alice change d'arme : elle repasse « pas prête », le lancement se bloque de nouveau.
    await a.run(`${$('coopGear')}.click(); await new Promise(r => setTimeout(r, 150)); [...document.querySelectorAll('#prepWeapons button')].find(x => /Fusil à pompe|Shotgun|SMG|Mitraillette/.test(x.textContent)).click(); ${$('startBtn')}.click(); return 1;`);
    await a.until(`${$('coop')}.classList.contains('on') && ${$('coopGo')}.disabled && ${$('coopReady')}.textContent === 'PRÊT'`, 'Alice pas prête après changement', 8000);
    await b.until(`[...document.querySelectorAll('.coop-card')].some(c => /Alice/.test(c.textContent) && /PAS PRÊT/.test(c.textContent))`, 'Bruno voit Alice pas prête', 8000);
    await sleep(600); await a.shot(path.join(SHOTS, 'salon-hote.png')); await b.shot(path.join(SHOTS, 'salon-ami.png'));
    await a.run(`${$('coopReady')}.click(); return 1;`);
    await a.until(`!${$('coopGo')}.disabled`, 'tous prêts', 8000);
    step('préparation indépendante : Bruno prend Kael et le Railgun (vu par Alice) ; un changement d’équipement remet « pas prêt » ; lancement bloqué tant que tous ne sont pas prêts');

    await a.run(`${$('coopGo')}.click(); return 1;`);
    await a.until("LR.UI.state() === 'play'", 'partie Alice', 10000); await b.until("LR.UI.state() === 'play' && LR.Battle.mirror", 'partie Bruno', 10000);
    await a.until("LR.Battle.get().enemies.filter(e => !e.dead).length >= 1", 'ennemis', 20000); await sleep(800);
    const ids = await a.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();"), seen = await b.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();");
    assert.ok(ids && ids.split(',').some(x => seen.split(',').includes(x)), `${ids} / ${seen}`);
    assert.equal(await a.run("return LR.Battle.players()[1].char;"), 'kael');
    await b.shot(path.join(SHOTS, 'partie-ami.png'));
    step('partie lancée par l’hôte, relayée par la salle : mêmes ennemis des deux côtés, Bruno joue Kael');
    assert.deepEqual(a.errors, []); assert.deepEqual(b.errors, []);
    console.log(`Coop app installée dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await a.close(); await b.close(); room.server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
