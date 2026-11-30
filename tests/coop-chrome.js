// Coop à deux dans DEUX Chrome distincts (deux processus, deux profils) : salle locale, code, salon, PRÊT, lancement,
// liaison directe WebRTC, déplacements vus de part et d'autre, départ d'un joueur. Lancer : node tests/coop-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
const { createServer } = require('../tools/salle.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-coop-'));
const $ = id => `document.getElementById('${id}')`;
// Sur un même appareil, Chrome masque les adresses locales derrière des noms mDNS : on les laisse visibles pour l'essai.
const RTC = ['--disable-features=WebRtcHideLocalIpsWithMdns'];

(async () => {
  const room = createServer(); await new Promise(ok => room.server.listen(0, '127.0.0.1', ok));
  const salle = `http://127.0.0.1:${room.server.address().port}`;
  const site = await serve(path.join(__dirname, '..')), a = await launch(false, RTC), b = await launch(false, RTC);
  const url = site.url + '?salle=' + encodeURIComponent(salle);
  try {
    const setup = async (c, name, char) => {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
      await c.go(url);
      await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo ' + name);
      await c.run(`${$('obName')}.value = '${name}'; ${$('obOk')}.click(); return 1;`);
      await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
      await c.run(`const s = LR.P.save; s.chars = LR.D.CHARACTERS.map(x => x.id); s.char = '${char}'; LR.P.persist(); ${$('coopBtn')}.click(); return 1;`);
      await c.until(`${$('coop')}.classList.contains('on')`, 'écran coop');
    };
    await setup(a, 'Alice', 'luma'); await setup(b, 'Bruno', 'nova');

    await a.run(`${$('coopCreate')}.click(); return 1;`);
    await a.until(`${$('coopCodeShow')}.textContent.length === 5`, 'code de salle');
    const code = await a.run(`return ${$('coopCodeShow')}.textContent;`);
    await b.run(`${$('coopCode')}.value = '${code.toLowerCase()}'; ${$('coopJoin')}.click(); return 1;`);
    const linked = c => c.until(`document.querySelectorAll('.coop-card b').length === 2 && /Connexion|attente du lancement|PRÊT/.test(${$('coopStatus')}.textContent) && !/Connexion directe/.test(${$('coopStatus')}.textContent)`, 'liaison directe', 20000);
    await linked(a); await linked(b);
    const names = await a.run(`return [...document.querySelectorAll('.coop-card b')].map(x => x.textContent);`);
    assert.deepEqual(names, ['Toi : Alice', 'Bruno'], JSON.stringify(names));
    assert.ok((await a.run(`return document.querySelectorAll('.coop-card small')[1].textContent;`)).startsWith('Nova'), 'personnage de l’ami');
    step(`salle ${code} créée par Alice, rejointe par Bruno (code en minuscules) ; liaison directe WebRTC ouverte ; profils échangés`);

    assert.equal(await a.run(`return ${$('coopGo')}.disabled;`), true, 'pas de lancement sans PRÊT');
    await a.run(`${$('coopReady')}.click(); return 1;`); await sleep(300);
    assert.equal(await a.run(`return ${$('coopGo')}.disabled;`), true, 'l’ami n’est pas prêt');
    await b.run(`${$('coopReady')}.click(); return 1;`);
    await a.until(`!${$('coopGo')}.disabled`, 'tout le monde prêt');
    assert.equal(await b.run(`return ${$('coopGo')}.hidden;`), true, 'seul l’hôte lance');
    await a.shot(path.join(SHOTS, 'coop-salon.png'));
    await a.run(`${$('coopGo')}.click(); return 1;`);
    await a.until("LR.UI.state() === 'play'", 'partie Alice', 10000); await b.until("LR.UI.state() === 'play'", 'partie Bruno', 10000);
    step('PRÊT des deux côtés, LANCER réservé à l’hôte, compte à rebours commun, partie lancée sur les deux appareils');

    // Alice se déplace : Bruno la voit bouger, et inversement.
    await a.until('LR.Battle.partner && LR.Battle.partner.seen != null', 'Bruno vu par Alice', 8000);
    const before = await b.run('return LR.Battle.partner.x;');
    await a.run('LR.Battle.setStick(1, 0); return 1;'); await sleep(900); await a.run('LR.Battle.setStick(0, 0); return 1;'); await sleep(400);
    const ax = await a.run('return Math.round(LR.Battle.player().x);'), seen = await b.run('return Math.round(LR.Battle.partner.x);');
    assert.ok(seen > before + 80 && Math.abs(seen - ax) <= 25, `Alice à ${ax}, vue par Bruno à ${seen} (avant ${Math.round(before)})`);
    await b.run('LR.Battle.setStick(-1, 0); return 1;'); await sleep(700); await b.run('LR.Battle.setStick(0, 0); return 1;'); await sleep(400);
    const bx = await b.run('return Math.round(LR.Battle.player().x);'), seenB = await a.run('return Math.round(LR.Battle.partner.x);');
    assert.ok(Math.abs(seenB - bx) <= 25, `Bruno à ${bx}, vu par Alice à ${seenB}`);
    await a.shot(path.join(SHOTS, 'coop-jeu.png'));
    step(`positions en direct : Alice ${ax} vue à ${seen} chez Bruno ; Bruno ${bx} vu à ${seenB} chez Alice (écart ≤ 25 px)`);

    // Bruno quitte la partie : Alice est prévenue et revient au salon.
    await b.run(`${$('pauseBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('quitBtn')}.click(); if (${$('confirm')}.classList.contains('on')) ${$('cfYes')}.click(); return 1;`);
    await a.until(`${$('coop')}.classList.contains('on') && /quitté|déconnecté/.test(${$('coopStatus')}.textContent)`, 'départ signalé à Alice', 15000);
    step('départ de Bruno : Alice est prévenue et revient à l’écran coop');
    assert.deepEqual(a.errors, []); assert.deepEqual(b.errors, []);
    console.log(`Coop à deux Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await a.close(); await b.close(); site.close(); room.server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
