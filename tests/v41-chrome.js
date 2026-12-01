// Nouveautés 4.1 dans Chrome (téléphone émulé) : personnage débloqué en finissant l'Aventure, contrôles RUN par glissement,
// code de sauvegarde court (copier, puis restaurer après vérification), compétences nouvelles en jeu. Lancer : node tests/v41-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-41-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.go(server.url); await sleep(800);
    await c.run("const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.seenNews = LR.D.NEWS_ID; s.opts.tutoBattle = true; s.adventure = { done: Object.fromEntries(LR.Aventure.ORDER.map(k => [k, true])) }; s.chars = s.chars.filter(x => x !== 'luckenson'); LR.P.persist(); return 1;");
    await c.reload(); await sleep(1200);
    // 1. Aventure finie avant cette version : Luckenson est débloqué au démarrage, une seule fois, avec notification.
    assert.ok(await c.run("return LR.P.save.chars.includes('luckenson');"), 'personnage débloqué');
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
    await c.reload(); await sleep(1000);
    assert.equal(await c.run("return LR.P.save.chars.filter(x => x === 'luckenson').length;"), 1);
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); LR.P.save.char = 'luckenson'; LR.P.save.weapon = 'blaster'; LR.P.persist(); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'partie avec Luckenson');
    await c.run("window.__k = setInterval(() => { const P = LR.Battle.player(); P.hp = P.maxHp; P.inv = 1; }, 100); return 1;"); await sleep(1500);
    // Compétences nouvelles jouées dans le vrai jeu (sans erreur), puis capture.
    await c.run("LR.Battle.applySkill('vortex', { dur: 3 }); LR.Battle.applySkill('cryo', { dur: 2 }); return 1;"); await sleep(700);
    assert.ok(await c.run('return LR.Battle.get().vortices.length === 1;'));
    await c.shot(path.join(SHOTS, 'luckenson-battle.png'));
    await c.run("clearInterval(window.__k); LR.UI.go('hub'); return 1;"); await c.run(`${$('quitBtn')} && 1; return 1;`);
    step('Aventure finie : Luckenson débloqué une fois (notification), jouable en BATTLE avec son arme ; Onde de givre et Puits gravitationnel en jeu');

    // 2. RUN, une main : glisser vers le haut = saut, vers le bas = glissade.
    await c.reload(); await sleep(1000);
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); LR.P.save.resume = null; LR.P.save.runControls = 'swipe'; LR.P.save.char = 'luma'; LR.P.persist(); ${$('runBtn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
    try { await c.until("LR.UI.state() === 'play'", 'RUN', 8000); } catch (e) { throw new Error(e.message + ' ' + JSON.stringify(await c.run("return { st: LR.UI.state(), on: [...document.querySelectorAll('.screen.on')].map(x => x.id), err: (document.getElementById('toasts') || {}).textContent };"))); }
    await sleep(1200);
    await c.run("window.__k = setInterval(() => { const R = LR.Run.get(); R.grace = 9; R.power.shield = true; }, 50); return 1;");
    const swipe = async (y0, y1, hold = 0) => {
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 420, y: y0, id: 7 }] });
      for (let k = 1; k <= 4; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 420, y: y0 + ((y1 - y0) * k) / 4, id: 7 }] }); await sleep(16); }
      if (hold) await sleep(hold);
      const mid = await c.run('const P = LR.Run.player(); return { alt: P.alt, slide: P.sliding };');
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return mid;
    };
    await sleep(300);
    const up = await swipe(250, 160, 120);
    assert.ok(up.alt > 20, 'glisser vers le haut fait sauter : ' + JSON.stringify(up));
    await sleep(1500);
    const down = await swipe(160, 260, 80);
    assert.ok(down.slide, 'glisser vers le bas fait glisser : ' + JSON.stringify(down));
    await c.run("clearInterval(window.__k); return 1;");
    step(`RUN par glissement : haut → saut (${Math.round(up.alt)} unités), bas → glissade`);

    // 3. Code de sauvegarde court : copier, puis restaurer après vérification et confirmation.
    await c.reload(); await sleep(1000);
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); LR.P.save.coins = 4321; LR.P.persist(); LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); ${$('copySaveBtn')}.click(); return 1;`);
    await c.until(`${$('saveCode')}.value.startsWith('LR4.')`, 'code court', 5000);
    const code = await c.run(`return ${$('saveCode')}.value;`);
    await c.run("LR.P.save.coins = 7; LR.P.persist(); return 1;");
    await c.run(`${$('pasteSaveBtn')}.click(); await new Promise(r => setTimeout(r, 150)); ${$('saveCode')}.value = 'LR4.abime'; ${$('loadCode')}.click(); return 1;`); await sleep(400);
    assert.ok(!(await c.run(`return ${$('confirm')}.classList.contains('on');`)) && (await c.run('return LR.P.save.coins;')) === 7, 'code abîmé : rien n’est remplacé');
    await c.run(`${$('saveCode')}.value = ${JSON.stringify(code)}; ${$('loadCode')}.click(); return 1;`);
    await c.until(`${$('confirm')}.classList.contains('on')`, 'confirmation avant de remplacer', 5000);
    await c.run(`${$('cfYes')}.click(); return 1;`);
    await c.until('LR.P.save.coins === 4321', 'sauvegarde restaurée', 5000);
    assert.ok(await c.run("return LR.P.save.chars.includes('luckenson') && LR.P.save.runControls === 'swipe';"), 'personnages et réglages conservés');
    step(`code de sauvegarde (${code.length} caractères) : copié, un code abîmé est refusé, le bon est restauré après confirmation`);
    assert.deepEqual(c.errors, []);
    console.log(`Nouveautés 4.1 dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
