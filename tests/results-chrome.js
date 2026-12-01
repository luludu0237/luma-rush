// Écran de fin dans le vrai Chrome : défaite obtenue en jouant, portrait et paysage, encoche simulée, toutes les lignes
// facultatives visibles. Vérifie : aucun chevauchement, rien de coupé, boutons réellement cliquables. node tests/results-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-fin-'));
const $ = id => `document.getElementById('${id}')`;
// [largeur, hauteur, marges de sécurité {haut, droite, bas, gauche}]
const SIZES = [[844, 390, [0, 47, 21, 47]], [932, 430, [0, 59, 21, 59]], [812, 375, [0, 44, 21, 44]], [667, 375, [0, 0, 0, 0]], [568, 320, [0, 0, 0, 0]],
  [390, 844, [47, 0, 34, 0]], [430, 932, [59, 0, 34, 0]], [360, 640, [0, 0, 0, 0]], [320, 568, [0, 0, 0, 0]]];

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  let insetsSimulated = true;
  const click = async sel => { const p = await c.run(`const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'nearest' }); await new Promise(r => setTimeout(r, 120)); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };`);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1 }] }); await sleep(60); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500); };
  const defeat = async mode => {
    await c.run(`LR.P.save.opts.tutoBattle = true; while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$(mode + 'Btn')}.click(); await new Promise(r => setTimeout(r, 250)); ${$('startBtn')}.click(); return 1;`);
    await c.until("LR.UI.state() === 'play'", 'en jeu'); await sleep(900);
    // La défaite vient du jeu : le joueur est laissé à 1 PV sans protection, un projectile ou un obstacle l'achève.
    if (mode === 'battle') await c.run("window.kill = setInterval(() => { const P = LR.Battle.player(); if (P.dead) return; P.hp = 1; P.inv = 0; LR.B.orb(P.x, P.alt + 22, 0, 0, { life: 0.3 }); }, 100); return 1;");
    else await c.run('window.kill = setInterval(() => { const R = LR.Run.get(); R.grace = 0; R.power.shield = false; }, 50); return 1;');
    await c.until("LR.UI.state() === 'over'", 'écran de fin', 60000); await c.run('clearInterval(window.kill); return 1;'); await sleep(900);
    await c.run(`for (let i = 0; i < 12 && ${$('reveal')}.classList.contains('on'); i++) { ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 150)); } await new Promise(r => setTimeout(r, 800)); return 1;`);
  };
  const measure = () => c.run(`const root = ${$('results')}, q = e => { const r = e.getBoundingClientRect(); return { id: e.id || String(e.className).split(' ')[0], l: r.left, t: r.top + root.scrollTop, r: r.right, b: r.bottom + root.scrollTop }; };
    root.scrollTop = 0; await new Promise(r => setTimeout(r, 100));
    const blocks = [...root.querySelectorAll('#resTitle, #resRecord, #resIdentity, #results .final, #resStats, #resXp, #resTip, #resOnline, #resGrade, #resUpdate, #results .missions-panel, #resRankUp, #results button, #resHint')].filter(e => !e.hidden && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none').map(q);
    const hit = []; for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) { const a = blocks[i], b = blocks[j]; if (a.l < b.r - 1.5 && b.l < a.r - 1.5 && a.t < b.b - 1.5 && b.t < a.b - 1.5) hit.push(a.id + ' × ' + b.id); }
    const buttons = [];
    for (const e of [...root.querySelectorAll('button')].filter(e => !e.hidden && e.getBoundingClientRect().height > 0)) { e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 60)); const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); buttons.push({ id: e.id, l: r.left, t: r.top, r: r.right, b: r.bottom, libre: top === e || e.contains(top), par: top && top !== e && !e.contains(top) ? (top.id || top.className || top.tagName) : '' }); }
    root.scrollTop = 0;
    return { blocks, hit, buttons, W: innerWidth, H: innerHeight, debord: root.scrollWidth - root.clientWidth, defilement: root.scrollHeight - root.clientHeight };`);
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await c.go(server.url);
    for (const [w, h, inset] of SIZES) {
      await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      try { await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: inset[0], right: inset[1], bottom: inset[2], left: inset[3] } }); } catch (e) { insetsSimulated = false; }
      await c.go(server.url);
      await c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.profile.name = 'PseudoTresLong16'; s.stats.games = 4; s.seenVersion = LR.D.VERSION; s.seenNews = LR.D.NEWS_ID; s.resume = null; LR.P.persist(); return 1;`);
      await c.go(server.url); await sleep(500);
      await c.run(`if (${$('news')}.classList.contains('on')) ${$('newsOk')}.click(); return 1;`);
      const mode = w % 2 || w === 568 ? 'run' : 'battle';
      await defeat(mode);
      for (const worst of [false, true]) {
        if (worst) await c.run(`for (const [id, text] of [['resRecord', '★ NOUVEAU RECORD ★'], ['resTip', 'Conseil : esquive juste avant l’impact pour rester en vie plus longtemps.'], ['resOnline', 'Score envoyé à tes amis : nouveau record du classement !'], ['resGrade', 'Note de combat : B · Vagues parfaites : 3 · Meilleure série : 27'], ['resRankUp', 'NIVEAU 12 ATTEINT'], ['resUpdate', 'NOUVELLE VERSION PRÊTE : METTRE À JOUR'], ['doubleBtn', 'DOUBLER MES GAINS (JETON x2)'], ['resGroupBtn', 'CLASSEMENT DU GROUPE']]) { const e = document.getElementById(id); e.hidden = false; e.textContent = text; } await new Promise(r => setTimeout(r, 300)); return 1;`);
        const m = await measure(), where = `${w}×${h}${worst ? ' (toutes les lignes)' : ''}`;
        assert.deepEqual(m.hit, [], `${where} chevauchements : ${m.hit.join(', ')}`);
        assert.ok(m.debord <= 1, `${where} débordement horizontal : ${m.debord}`);
        for (const b of m.blocks) assert.ok(b.l >= inset[3] - 1 && b.r <= m.W - inset[1] + 1 && b.t >= -1, `${where} ${b.id} hors zone : ${JSON.stringify(b)}`);
        for (const id of ['againBtn', 'resMenuBtn']) assert.ok(m.buttons.some(b => b.id === id), `${where} ${id} absent`);
        for (const b of m.buttons) assert.ok(b.libre && b.b <= m.H - inset[2] + 1 && b.t >= inset[0] - 1 && b.r - b.l >= 44 && b.b - b.t >= 39, `${where} ${b.id} coupé, couvert ou trop petit : ${JSON.stringify(b)}`);
        await c.shot(path.join(SHOTS, `fin-${w}x${h}${worst ? '-complet' : ''}.png`));
        console.log(`  ✓ ${where} (${mode}) : ${m.buttons.length} boutons libres${m.defilement > 1 ? `, défilement de ${Math.round(m.defilement)} px` : ', sans défilement'}`);
      }
      // Les boutons agissent vraiment : « Revanche » relance, « Menu » ramène à l'accueil.
      await c.run(`for (const id of ['resUpdate', 'doubleBtn', 'resGroupBtn']) document.getElementById(id).hidden = true; return 1;`);
      await sleep(900); await click('#againBtn'); await c.until("LR.UI.state() === 'play'", 'revanche', 10000);
      await c.run("document.getElementById('pauseBtn').click(); await new Promise(r => setTimeout(r, 200)); document.getElementById('quitBtn').click(); await new Promise(r => setTimeout(r, 200)); if (document.getElementById('confirm').classList.contains('on')) document.getElementById('cfYes').click(); return 1;");
      await c.until("LR.UI.state() === 'over'", 'fin après abandon', 30000); await sleep(1200);
      await c.run(`for (let i = 0; i < 12 && ${$('reveal')}.classList.contains('on'); i++) { ${$('rvOk')}.click(); await new Promise(r => setTimeout(r, 150)); } return 1;`); await sleep(600);
      await click('#resMenuBtn'); await c.until(`${$('hub')}.classList.contains('on') && LR.UI.state() === 'menu'`, 'retour au menu', 10000);
      console.log(`  ✓ ${w}×${h} : « Revanche » relance et « Menu » ramène à l’accueil (touchers réels)`);
    }
    assert.deepEqual(c.errors, []);
    console.log(`Écran de fin : SUCCÈS · zones de sécurité ${insetsSimulated ? 'simulées' : 'NON simulées par ce Chrome'} · captures dans ${SHOTS}`);
  } catch (e) { console.error(e.message, c.errors); process.exitCode = 1; }
  finally { await c.close(); server.close(); }
})();
