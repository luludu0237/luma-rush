// Sauvegarde dans le vrai Chrome : boutons réels, puis Chrome QUITTÉ et relancé avec le même profil.
// Lancer : node tests/save-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), $ = id => `document.getElementById('${id}')`;
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-save-shots-'));

(async () => {
  const server = await serve(path.join(__dirname, '..')), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-profil-'));
  let c;
  const open = async () => {
    c = await launch(profile);
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await c.go(server.url); await c.until(`${$('hub')}.classList.contains('on') || ${$('onboard')}.classList.contains('on')`, 'menu');
    await sleep(500);
  };
  const reopen = async () => { assert.deepEqual(c.errors, []); await c.quit(); await sleep(500); await open(); };
  const click = id => c.run(`${$(id)}.click(); await new Promise(r => setTimeout(r, 200)); return 1;`);
  const play = () => c.until("LR.UI.state() === 'play'", 'en jeu', 25000);
  const hidden = id => c.run(`return ${$(id)}.hidden;`);
  try {
    await open();
    await c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.profile.name = 'Testeur'; s.flags.tuto = true; s.stats.games = 3; s.seenVersion = LR.D.VERSION; LR.P.persist(); return 1;`);
    await c.reload(); await sleep(600);

    // BATTLE, dès la vague 1 : pause, SAUVEGARDER ET QUITTER.
    await c.run('LR.P.save.opts.tutoBattle = true; return 1;'); await click('battleBtn'); await click('startBtn'); await play();
    await c.until('LR.Battle.get().wave === 1', 'vague 1', 15000);
    await c.run('LR.Battle.player().inv = 1e9; return 1;');
    await click('pauseBtn');
    assert.equal(await hidden('saveQuitBtn'), false);
    assert.match(await c.run(`return ${$('pauseNote')}.textContent;`), /enregistrée au début de la vague 1/);
    await c.shot(path.join(SHOTS, 'pause.png'));
    await click('saveQuitBtn');
    assert.equal(await c.run('return LR.UI.state();'), 'menu');
    await reopen();
    assert.equal(await hidden('resumeBox'), false, 'proposée après fermeture de Chrome');
    await c.shot(path.join(SHOTS, 'reprise.png'));
    await click('resumeGameBtn'); await play(); await c.until('LR.Battle.get().wave === 1', 'vague 1 reprise', 15000);
    step('BATTLE vague 1 : sauvegardé par le bouton, Chrome quitté puis relancé, partie reprise');

    // Progression plus loin, puis Chrome quitté EN PLEIN JEU, deux fois de suite.
    await c.run('const W = LR.Battle.get(); W.score = 12345; W.coins = 77; Object.assign(W, { wave: 10, phase: "intro", phaseT: 0, boss: null, enemies: [], queue: [] }); LR.Battle.player().inv = 1e9; await new Promise(r => setTimeout(r, 500)); return 1;');
    await reopen(); await click('resumeGameBtn'); await play(); await c.until('LR.Battle.get().wave === 11', 'vague 11', 15000);
    assert.deepEqual(await c.run('const W = LR.Battle.get(); return [W.level && W.level.name, W.score >= 12345, W.coins >= 77];'), ['CALDEIRA', true, true]); // 4.0 : la vague 11 ouvre la Caldeira
    await reopen(); await click('resumeGameBtn'); await play(); await c.until('LR.Battle.get().wave === 11', 'vague 11 à nouveau', 15000);
    step('Chrome quitté en pleine partie, deux fois : vague 11, map, score et éclats retrouvés');

    // Lancer une autre partie demande confirmation ; « non » garde la sauvegarde.
    await click('pauseBtn'); await click('saveQuitBtn');
    await click('runBtn'); await click('startBtn');
    assert.ok(await c.run(`return ${$('confirm')}.classList.contains('on');`), 'confirmation avant remplacement');
    await click('cfNo');
    assert.equal(await c.run('return LR.P.save.resume.battle.wave;'), 11);
    await c.reload(); await sleep(600);
    await click('runBtn'); await click('startBtn'); await click('cfYes'); await play();
    step('nouvelle partie : confirmation obligatoire avant de remplacer la partie sauvegardée');

    // RUN : course, Chrome quitté sans passer par la pause.
    await c.run('LR.Run.get().grace = 30; await new Promise(r => setTimeout(r, 4000)); return 1;');
    const before = await c.run('const s = LR.Run.summary(); return { dist: s.dist, score: s.score };');
    assert.ok(before.dist > 10, JSON.stringify(before));
    await reopen();
    assert.equal(await hidden('resumeBox'), false);
    assert.match(await c.run(`return ${$('resumeText')}.textContent;`), /^RUN sauvegardé/);
    await click('resumeGameBtn'); await play();
    const after = await c.run('const s = LR.Run.summary(); return { dist: s.dist, score: s.score };');
    assert.ok(after.dist >= before.dist - 2 && after.score >= before.score - 20, JSON.stringify([before, after]));
    step(`RUN : Chrome quitté en pleine course à ${before.dist} m, repris à ${after.dist} m`);

    // Abandon : confirmation, gains comptés, plus de reprise.
    await click('pauseBtn'); await click('quitBtn'); await click('cfYes');
    await c.until("LR.UI.state() === 'over'", 'fin de partie');
    await reopen();
    assert.equal(await hidden('resumeBox'), true);
    assert.equal(await c.run('return LR.P.save.resume;'), null);
    assert.deepEqual(c.errors, []);
    step('abandon confirmé : partie terminée, aucune reprise possible ensuite');
    console.log(`Captures : ${SHOTS}\nSauvegarde réelle : tout est passé.`);
  } catch (e) { console.error(e.message, c && c.errors); process.exitCode = 1; }
  finally { if (c) await c.close(); server.close(); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
})();
