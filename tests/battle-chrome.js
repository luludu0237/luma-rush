// Le jeu dans le vrai Chrome : toucher réel (écran mobile émulé), conseils, reliques, armes, reprise après actualisation,
// puis clavier sur ordinateur et vérification de la mise en page. Lancer : node tests/battle-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const mobile = async (w, h) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 1000 }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: w < 1000 }); };
  const rect = sel => c.run(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width };`);
  const touch = (type, points) => c.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const tap = async sel => { const p = await rect(sel); await touch('touchStart', [{ x: p.x, y: p.y, id: 1 }]); await sleep(50); await touch('touchEnd', []); };
  const noOverflow = async id => assert.deepEqual(await c.run(`const root = ${$(id)}; return [...root.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('.logo, .chars, .rays, #prepChars, .reveal'); }).slice(0, 4).map(e => e.id || String(e.className) || e.tagName);`), [], `débordement : ${id}`);
  const closeReveals = () => c.run(`while (${$('reveal')}.classList.contains('on')) { ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 60)); } return 1;`);
  try {
    await mobile(390, 844);
    await c.go(server.url);
    // Nouveau joueur : pas de page des nouveautés, pseudo puis tutoriel.
    await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
    assert.equal(await c.run(`return ${$('news')}.classList.contains('on');`), false);
    await c.run(`${$('obName')}.value = 'Testeur'; ${$('obOk')}.click(); return 1;`);
    await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); return 1;`);
    step('nouveau joueur : pseudo puis tutoriel, sans page des nouveautés');

    // Une progression avancée pour exercer reliques et armes.
    await c.run(`const s = LR.P.save, D = LR.D; s.xp = 100000; s.coins = 20000; s.stats.games = 6; s.items = D.ITEMS.map(i => i.id); s.weapons = D.WEAPONS.map(w => w.id); s.chars = D.CHARACTERS.map(x => x.id); s.skills = D.SKILLS.map(k => k.id); s.loadout = ['shield', 'bomb', null]; s.claimed.push(...Array.from({ length: 49 }, (_, i) => 'lvl:' + (i + 2))); s.levelClaimed = 50; LR.P.persist(); LR.UI.go('hub'); return 1;`);
    await closeReveals();
    // Reliques : fiche, comparaison, équipement manuel puis automatique.
    // Premier BATTLE : le tutoriel illustré (7 cartes) s'ouvre une fois, puis la préparation ; il ne revient plus ensuite.
    await c.run(`${$('battleBtn')}.click(); return 1;`);
    await c.until(`${$('btuto')}.classList.contains('on')`, 'tutoriel du Battle Mode');
    const cards = await c.run(`const out = []; for (let i = 0; i < 7; i++) { out.push(${$('btTitle')}.textContent); ${$('btNext')}.click(); await new Promise(r => setTimeout(r, 60)); } return out;`);
    assert.equal(cards.length, 7); assert.ok(!(await c.run(`return ${$('btuto')}.classList.contains('on');`)) && (await c.run('return LR.P.save.opts.tutoBattle;')), JSON.stringify(cards));
    await c.until(`${$('prep')}.classList.contains('on')`, 'préparation après le tutoriel');
    await c.run(`LR.UI.go('hub'); await new Promise(r => setTimeout(r, 100)); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 150)); return 1;`);
    assert.ok(!(await c.run(`return ${$('btuto')}.classList.contains('on');`)), 'le tutoriel ne revient pas');
    await c.run(`${$('prepRelicBtn')}.click(); return 1;`);
    await c.until(`${$('relics')}.classList.contains('on')`, 'écran des reliques');
    await c.run(`document.querySelectorAll('.relic-row')[3].click(); return 1;`);
    const sheet = await c.run(`const d = ${$('relicDetail')}; return { vu: !d.hidden, pros: d.querySelectorAll('.pros li').length, cons: d.querySelectorAll('.cons li').length, cmp: d.querySelectorAll('.rd-compare').length };`);
    const marks = await c.run(`const rows = [...document.querySelectorAll('.relic-row')]; return { rows: rows.length, cmp: rows.filter(r => r.querySelector('em.up, em.down, em.same')).length, on: rows.filter(r => r.querySelector('em.on')).length, rang: /^Rang \\d+ sur \\d+/.test((${$('relicDetail')}.querySelector('.hint') || {}).textContent || '') };`);
    assert.ok(marks.rows > 3 && marks.rang && sheet.cmp > 0, 'reliques comparées (4.9 : grille compacte, comparaison dans la fiche) : ' + JSON.stringify(marks));
    assert.ok(sheet.vu && sheet.pros && sheet.cons && sheet.cmp === 2, JSON.stringify(sheet));
    await c.run(`[...${$('relicDetail')}.querySelectorAll('button')].find(b => b.textContent.includes('EMPLACEMENT 2')).click(); return 1;`);
    assert.ok(await c.run('return !!LR.P.save.relics[1];'), 'choix manuel');
    await c.run(`${$('relicAuto')}.click(); return 1;`);
    const auto = await c.run(`const s = LR.P.save; return [s.relics, LR.Build.best(s, { mode: 'battle' }).relics];`); assert.deepEqual(auto[0], auto[1]);
    await noOverflow('relics'); await c.until("getComputedStyle(document.getElementById('splash')).visibility === 'hidden'", 'écran de chargement disparu'); await sleep(500); await c.shot(path.join(SHOTS, 'chrome-relics.png'));
    step('reliques : fiche avec avantages, limites et comparaison ; choix manuel et automatique');

    // BATTLE au toucher.
    await c.run(`LR.P.save.char = 'volt'; LR.P.save.weapon = 'voltarc'; LR.P.persist(); ${$('relicBack')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play' && !!document.querySelector('.tc-stick')", 'partie avec commandes tactiles');
    assert.ok(await c.run("return LR.Battle.get().weapon.id === 'voltarc' && LR.Battle.buildState().mods.synergies.includes('volt_arc');"));
    const x0 = await c.run('return LR.Battle.player().x;'), st = await rect('.tc-stick');
    // On attend le déplacement lui-même (et non un délai fixe) : Chrome sans écran démarre ses images avec retard.
    await touch('touchStart', [{ x: st.x, y: st.y, id: 1 }]); await touch('touchMove', [{ x: st.x + st.w * 0.45, y: st.y, id: 1 }]);
    await c.until(`LR.Battle.player().x > ${x0} + 40`, 'joystick vers la droite', 6000);
    const x1 = await c.run('return LR.Battle.player().x;');
    await touch('touchMove', [{ x: st.x - st.w * 0.45, y: st.y, id: 1 }]);
    await c.until(`LR.Battle.player().x < ${x1} - 40`, 'joystick vers la gauche', 6000);
    await touch('touchEnd', []); await sleep(250);
    assert.equal(await c.run('return LR.Battle.input.ax;'), 0);
    await tap('.tc-jump'); await c.until('LR.Battle.player().alt > 5', 'saut au toucher', 2000); // attente bornée : machine chargée
    step('toucher réel : joystick dans les deux sens, relâchement, bouton de saut');

    // Vague jouée en temps réel : attaque maintenue au doigt, joueur protégé.
    await c.run('window.__god = setInterval(() => { const p = LR.Battle.player(); if (p) p.inv = 5; }, 100); window.__frames = []; let last = performance.now(); const tick = t => { window.__frames.push(t - last); last = t; if (window.__frames.length < 4000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); return 1;');
    const at = await rect('.tc-attack'); await touch('touchStart', [{ x: at.x, y: at.y, id: 2 }]);
    await c.until("LR.Battle.get().kills >= 3", 'ennemis éliminés au toucher', 60000);
    await c.shot(path.join(SHOTS, 'chrome-battle.png'));
    await c.until(`${$('boost')}.classList.contains('on') || LR.Battle.get().wave >= 2`, 'fin de la première vague', 90000); await touch('touchEnd', []);
    await c.until(`${$('boost')}.classList.contains('on')`, 'choix du bonus', 90000);
    const adv = await c.run(`const b = ${$('boost')}; return { texte: ${$('boostAdvice')}.innerText, choix: b.querySelectorAll('.boosts button').length, conseil: b.querySelectorAll('.boosts button.best').length, gains: [...b.querySelectorAll('.gain')].map(e => e.textContent).filter(Boolean).length, pareil: (() => { const s = LR.Battle.buildState(); return LR.Build.dps(s) > 0; })() };`);
    assert.ok(adv.choix === 3 && adv.conseil === 1 && adv.gains === 3 && /vague 2/i.test(adv.texte), JSON.stringify(adv));
    await noOverflow('boost'); assert.ok(await c.run("return [...document.querySelectorAll('#boostList button')].every(b => b.getBoundingClientRect().bottom <= innerHeight + 1);"), 'les 3 choix visibles sans défiler'); await sleep(400); await c.shot(path.join(SHOTS, 'chrome-boost.png'));
    step('conseils : build analysé, prochaine vague annoncée, 3 gains chiffrés, 1 choix conseillé');
    const lg = await c.run('const l = LR.Battle.log(), w = l.waves[0] || {}; return { n: l.waves.length, dealt: w.dealt, t: w.fightT, kills: w.kills, killT: w.kills ? w.killT / w.kills : 0 };');
    assert.ok(lg.n === 1 && lg.dealt > 0 && lg.t > 0, 'journal de la vague 1 : ' + JSON.stringify(lg));
    assert.ok(lg.kills >= 3 && lg.killT > 0, 'temps d’élimination mesuré');
    step(`journal réel, vague 1 : ${Math.round(lg.dealt)} dégâts en ${lg.t.toFixed(1)} s de combat, ${lg.kills} éliminations, ${lg.killT.toFixed(2)} s en moyenne sous les coups`);
    await c.run(`document.querySelector('.boosts button.best').click(); return 1;`);
    await c.until('LR.Battle.get().wave === 2', 'vague 2');
    const fr = await c.run('const a = window.__frames.slice(30).sort((x, y) => x - y); return { n: a.length, med: +a[a.length >> 1].toFixed(1), p95: +a[Math.floor(a.length * .95)].toFixed(1) };');
    console.log(`    images en jeu (Chrome sans écran) : médiane ${fr.med} ms, 95 % sous ${fr.p95} ms, ${fr.n} images`);

    // Fermeture brutale puis retour : reprise au début de la vague.
    await c.until('!!LR.P.save.resume && LR.P.save.resume.battle.wave === 2', 'point de reprise');
    const kept = await c.run('const r = LR.P.save.resume.battle; return { wave: r.wave, score: r.score, coins: r.coins, boost: JSON.stringify(r.boost) };');
    await c.reload(); await c.until(`!${$('resumeBox')}.hidden && ${$('hub')}.classList.contains('on')`, 'offre de reprise');
    await c.run(`${$('resumeGameBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play' && LR.Battle.get().wave === 2", 'reprise à la vague 2', 20000);
    assert.ok(await c.run('return LR.Battle.log().waves.length >= 1;'), 'le journal revient avec la reprise');
    assert.deepEqual(await c.run('const W = LR.Battle.get(), s = LR.Battle.snapshot(2); return { wave: W.wave, score: W.score >= ' + kept.score + ', coins: W.coins >= ' + kept.coins + ', boost: JSON.stringify(s.boost) };'), { wave: 2, score: true, coins: true, boost: kept.boost });
    await c.reload(); await c.until(`!${$('resumeBox')}.hidden && ${$('hub')}.classList.contains('on')`, 'toujours reprenable après une 2e fermeture');
    await c.run(`${$('settleBtn')}.click(); return 1;`);
    assert.equal(await c.run('return LR.P.save.resume;'), null);
    step('actualisation en pleine partie : même vague, même build, aucune perte après deux fermetures');
    await closeReveals();

    // Chaque arme tire réellement et blesse, à l'écran.
    const fired = await c.run(`const out = {}; for (const w of LR.D.WEAPONS) { LR.P.save.weapon = w.id; LR.P.save.char = 'luma'; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 80)); ${$('startBtn')}.click(); await new Promise(r => setTimeout(r, 120));
      const Bt = LR.Battle, W = Bt.get(), P = Bt.player(); P.inv = 999; Bt.preview(); const V = Bt.get(), Q = Bt.player(); Q.inv = 999; V.phase = 'preview'; const hp0 = V.enemies.reduce((a, e) => a + e.hp, 0); Bt.pressAttack(); await new Promise(r => setTimeout(r, 1300)); Bt.releaseAttack(); await new Promise(r => setTimeout(r, 500)); out[w.id] = Math.round(hp0 - V.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0));
      ${$('pauseBtn')}.click(); await new Promise(r => setTimeout(r, 120)); ${$('quitBtn')}.click(); if (${$('confirm')}.classList.contains('on')) ${$('cfYes')}.click(); for (let i = 0; i < 60 && LR.UI.state() !== 'over'; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1100)); while (${$('reveal')}.classList.contains('on')) { ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 50)); } ${$('resMenuBtn')}.click(); await new Promise(r => setTimeout(r, 150)); } return out;`);
    for (const [id, dmg] of Object.entries(fired)) assert.ok(dmg > 0, `${id} n’a rien touché`);
    step(`armes : les ${Object.keys(fired).length} tirent et blessent à l’écran (canon à charge : maintenu puis relâché)`);

    // Mise en page à plusieurs tailles, puis clavier sur ordinateur.
    for (const [w, h] of [[320, 568], [375, 667], [430, 932], [844, 390], [820, 1180], [1440, 900]]) {
      await mobile(w, h); await c.reload(); await closeReveals();
      await c.until(`${$('hub')}.classList.contains('on')`, 'menu ' + w);
      for (const [open, id] of [["LR.UI.go('hub')", 'hub'], [`${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 100)); ${$('prepRelicBtn')}.click()`, 'relics'], [`document.querySelectorAll('.relic-row')[0].click()`, 'relics'], ["LR.UI.go('shop'); await new Promise(r => setTimeout(r, 60)); [...document.querySelectorAll('#shopTabs button')][4].click()", 'shop'], ["LR.UI.go('settings')", 'settings'], ["LR.UI.go('achievements')", 'achievements']]) { await c.run(open + '; await new Promise(r => setTimeout(r, 120)); return 1;'); await noOverflow(id); }
      await c.run("LR.D.NEWS && (LR.P.save.seenNews = '', LR.P.persist()); return 1;"); await c.reload(); await c.until(`${$('news')}.classList.contains('on')`, 'nouveautés ' + w); await noOverflow('news');
      await c.run(`${$('newsOk')}.click(); return 1;`); await c.until(`${$('hub')}.classList.contains('on')`, 'retour au menu');
    }
    step('mise en page sans débordement à 320, 375, 430, 844×390, 820×1180 et 1440×900 (menu, reliques, boutique, réglages, succès, nouveautés)');
    await closeReveals(); await c.until("getComputedStyle(document.getElementById('splash')).visibility === 'hidden'", 'chargement terminé'); await sleep(700); await c.shot(path.join(SHOTS, 'chrome-desktop.png'));
    await closeReveals();
    await c.run(`LR.P.save.weapon = 'blaster'; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 120)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'partie sur ordinateur');
    const key = (type, code, k, vk) => c.send('Input.dispatchKeyEvent', { type, code, key: k, windowsVirtualKeyCode: vk });
    const kx = await c.run('return LR.Battle.player().x;'); await key('keyDown', 'ArrowRight', 'ArrowRight', 39); await sleep(500); await key('keyUp', 'ArrowRight', 'ArrowRight', 39);
    assert.ok((await c.run('return LR.Battle.player().x;')) > kx + 40, 'flèche droite');
    await key('keyDown', 'Escape', 'Escape', 27); await key('keyUp', 'Escape', 'Escape', 27); await sleep(200); assert.equal(await c.run('return LR.UI.state();'), 'pause');
    step('ordinateur : déplacement et pause au clavier');
    assert.deepEqual(c.errors, []);
    console.log(`Jeu dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await c.close(); server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
