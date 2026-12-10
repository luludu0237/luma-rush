// Deux Chrome séparés = deux appareils : envoi du fichier par le bouton, récupération par le vrai sélecteur de fichiers,
// conflit, annulation. Puis l'écran de bienvenue : portrait, paysage, fermeture, Chrome quitté et relancé, menu.
// Lancer : node tests/transfert-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const LR_GROUPS = require('../js/data.js').NEWS_GROUPS.length; // la grande mise à jour + « Aussi dans Luma Rush », replié (4.5)
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-transfert-'));
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);

(async () => {
  const server = await serve(path.join(__dirname, '..')), downloads = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-dl-'));
  const profileB = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-appareil-b-'));
  let A, B;
  const size = async (c, w, h) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 1000 }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: true }); };
  const tap = async (c, id) => { const p = await c.run(`const e = ${$(id)}; e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 150)); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, libre: top === e || e.contains(top), top: top && (top.id || top.className) };`);
    assert.ok(p.libre, id + ' recouvert par ' + p.top);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1 }] }); await sleep(60); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500); };
  const settings = c => c.run("LR.UI.go('settings'); await new Promise(r => setTimeout(r, 300)); return 1;");
  const PROGRESS = 'const s = LR.P.save; return { xp: s.xp, coins: s.coins, best: s.best, bestWave: s.bestWave, chars: s.chars, skins: s.skins, weapons: s.weapons, skills: s.skills, items: s.items, relics: s.relics, themes: s.themes, upgrades: s.upgrades, ach: Object.keys(s.ach).sort(), bosses: s.bosses, stats: s.stats, completed: s.completed, easy: s.easy.best, hard: s.hard.best, pseudo: s.profile.name };';
  const pick = async (c, file) => {
    const { root } = await c.send('DOM.getDocument'); const { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#importFile' });
    await c.send('DOM.setFileInputFiles', { nodeId, files: [file] }); await c.until(`${$('confirm')}.classList.contains('on')`, 'comparaison', 8000); await sleep(300);
  };
  const returning = (c, extra = '') => c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = Math.max(3, s.stats.games); ${extra} LR.P.persist(); return 1;`);
  try {
    // ───── Appareil A : une progression avancée ─────
    A = await launch(); await size(A, 390, 844); await A.go(server.url); await sleep(500);
    await returning(A, "const D = LR.D; s.profile.name = 'Voyageur'; s.xp = 48000; s.coins = 12345; s.best = 99000; s.bestWave = 31; s.stats.games = 240; s.chars = D.CHARACTERS.map(x => x.id); s.items = D.ITEMS.map(x => x.id); s.weapons = D.WEAPONS.map(x => x.id); s.skins = D.SKINS.map(x => x.id); s.relics = [s.items[0], s.items[1]]; for (const a of D.ACHIEVEMENTS.slice(0, 12)) s.ach[a.id] = 1; s.bosses = { racines: { kills: 2, seen: 3 } }; s.upgrades = { [D.UPGRADES[0].id]: 2 }; s.seenNews = D.NEWS_ID;");
    await A.go(server.url); await sleep(700);
    const source = await A.run(PROGRESS);
    await A.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await settings(A);
    await A.run('navigator.canShare = () => false; return 1;'); // appareil sans menu de partage : fichier enregistré
    await tap(A, 'exportBtn');
    let file = null; for (let i = 0; i < 40 && !file; i++) { await sleep(150); file = fs.readdirSync(downloads).find(f => f.endsWith('.json')); }
    assert.ok(file, 'fichier téléchargé'); file = path.join(downloads, file);
    assert.match(path.basename(file), /^luma-rush-sauvegarde-niveau-\d+\.json$/);
    assert.match(await A.run(`return ${$('xferStatus')}.textContent;`), /préparé/);
    await A.shot(path.join(SHOTS, 'transfert-1-envoi.png'));
    step(`appareil A : « Envoyer ma sauvegarde » enregistre ${path.basename(file)} (${Math.round(fs.statSync(file).size / 1024)} Ko)`);
    // Menu de partage du téléphone : le même fichier lui est transmis.
    const shared = await A.run(`window.__shared = null; navigator.canShare = () => true; navigator.share = async d => { window.__shared = { name: d.files[0].name, text: await d.files[0].text() }; }; ${$('exportBtn')}.click(); await new Promise(r => setTimeout(r, 600)); return { s: window.__shared, status: ${$('xferStatus')}.textContent };`);
    assert.equal(shared.s.name, path.basename(file)); assert.ok(shared.s.text.includes('"app":"luma-rush"')); assert.match(shared.status, /Fichier partagé/);
    step('appareil avec menu de partage : le fichier de sauvegarde lui est transmis (menu système simulé)');

    // ───── Appareil B : neuf ─────
    B = await launch(profileB); await size(B, 390, 844); await B.go(server.url); await sleep(500);
    await returning(B, "s.profile.name = 'Neuf'; s.seenNews = LR.D.NEWS_ID;"); await B.go(server.url); await sleep(700);
    const blank = await B.run(PROGRESS);
    await settings(B); assert.equal(await B.run(`return ${$('undoImportBtn')}.hidden;`), true);
    await pick(B, file);
    const dialog = await B.run(`return { titre: ${$('cfTitle')}.textContent, texte: ${$('cfText')}.textContent, lignes: [...document.querySelectorAll('.cmp tr')].map(r => [...r.children].map(c => c.textContent).join(' | ')), saisie: !${$('cfInput')}.hidden, avant: LR.P.save.coins };`);
    assert.equal(dialog.titre, 'Récupérer cette sauvegarde ?'); assert.match(dialog.texte, /plus avancée/); assert.equal(dialog.saisie, false); assert.equal(dialog.avant, blank.coins, 'rien n’a changé avant la confirmation');
    assert.ok(dialog.lignes.some(l => l.startsWith('XP |')) && dialog.lignes.some(l => l.startsWith('Personnages |')), dialog.lignes.join(' ; '));
    await B.shot(path.join(SHOTS, 'transfert-2-comparaison.png'));
    await tap(B, 'cfYes'); await B.until("LR.UI.state() === 'menu' && !document.getElementById('confirm').classList.contains('on')", 'récupérée', 8000); await sleep(500);
    assert.deepEqual(await B.run(PROGRESS), source);
    await B.quit(); await sleep(600); B = await launch(profileB); await size(B, 390, 844); await B.go(server.url); await sleep(700);
    assert.deepEqual(await B.run(PROGRESS), source);
    step('appareil B : comparaison affichée, récupération vérifiée, TOUTES les données identiques, conservées après Chrome quitté et relancé');

    // ───── Conflit : B a progressé, on lui renvoie l'ancien fichier ─────
    await B.run('const s = LR.P.save; s.xp += 9000; s.coins = 5; s.stats.games += 3; LR.P.persist(); return 1;');
    const ahead = await B.run(PROGRESS);
    await settings(B); await pick(B, file);
    assert.equal(await B.run(`return ${$('cfTitle')}.textContent;`), 'Vérifie avant de remplacer');
    assert.match(await B.run(`return ${$('cfText')}.textContent;`), /CONFLIT/);
    assert.ok(await B.run("return document.querySelectorAll('.cmp tr.lost').length >= 2 && document.querySelectorAll('.cmp tr.gained').length >= 1;"));
    await B.shot(path.join(SHOTS, 'transfert-3-conflit.png'));
    await tap(B, 'cfYes'); assert.deepEqual(await B.run(PROGRESS), ahead, 'sans taper REMPLACER, rien ne change');
    await tap(B, 'cfNo'); assert.deepEqual(await B.run(PROGRESS), ahead);
    await pick(B, file); await B.run(`${$('cfInput')}.value = 'remplacer'; return 1;`); await tap(B, 'cfYes'); await sleep(700);
    assert.deepEqual(await B.run(PROGRESS), source);
    await settings(B); await tap(B, 'undoImportBtn'); await tap(B, 'cfYes'); await sleep(700);
    assert.deepEqual(await B.run(PROGRESS), ahead);
    step('conflit : signalé ligne par ligne, rien sans « REMPLACER » ; puis « Annuler le dernier transfert » rend la progression');
    // Fichier abîmé : refusé sans rien toucher.
    const broken = path.join(downloads, 'abime.json'); fs.writeFileSync(broken, fs.readFileSync(file, 'utf8').replace('"coins":12345', '"coins":999999'));
    await settings(B);
    const { root } = await B.send('DOM.getDocument'); const { nodeId } = await B.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#importFile' });
    await B.send('DOM.setFileInputFiles', { nodeId, files: [broken] }); await sleep(900);
    assert.match(await B.run(`return ${$('xferStatus')}.textContent;`), /abîmé/); assert.equal(await B.run(`return ${$('confirm')}.classList.contains('on');`), false); assert.deepEqual(await B.run(PROGRESS), ahead);
    step('fichier abîmé : refusé avec une explication, progression intacte');
    // La comparaison reste utilisable sur de petits écrans, en portrait et en paysage.
    for (const [w, h] of [[320, 568], [568, 320], [844, 390]]) {
      await size(B, w, h); await B.reload(); await sleep(600); await settings(B); await pick(B, file);
      const fit = await B.run(`const c = ${$('confirm')}; return { w: c.scrollWidth - c.clientWidth };`); assert.ok(fit.w <= 1, `${w}x${h} débordement`);
      await B.shot(path.join(SHOTS, `transfert-conflit-${w}x${h}.png`)); await tap(B, 'cfNo');
    }
    step('fenêtre de comparaison sur 320×568, 568×320 et 844×390 : sans débordement, « Annuler » accessible');

    // ───── Écran de bienvenue ─────
    for (const [w, h] of [[390, 844], [320, 568], [844, 390], [667, 375], [568, 320]]) {
      await size(B, w, h); await B.reload(); await sleep(300);
      await B.run("LR.P.save.seenNews = ''; LR.P.persist(); return 1;"); await B.reload();
      await B.until(`${$('news')}.classList.contains('on')`, 'bienvenue ' + w); await B.run("const sp = document.getElementById('splash'); if (sp) sp.style.display = 'none'; return 1;"); await sleep(900);
      const n = await B.run(`const root = ${$('news')}; const wide = [...root.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).length;
        const art = ${$('newsArt')}, px = art.getContext('2d').getImageData(0, 0, art.width, art.height).data; let drawn = 0; for (let i = 3; i < px.length; i += 4) if (px[i]) drawn++;
        const ok = ${$('newsOk')}.getBoundingClientRect(); return { titre: root.querySelector('h2').textContent, sous: root.querySelector('.news-hero p').textContent, cartes: root.querySelectorAll('.news-card').length, attendu: LR.D.NEWS.length, groupes: root.querySelectorAll('.news-group').length, debordement: wide, illustration: drawn, bouton: ${$('newsOk')}.textContent, visible: ok.top >= 0 && ok.bottom <= innerHeight + 1, defile: root.scrollHeight > root.clientHeight };`);
      assert.deepEqual([n.titre, n.sous, n.bouton, n.cartes, n.groupes, n.debordement, n.visible], ['Bienvenue dans Luma Rush !', 'Voici les nouveautés !', 'C’est parti !', n.attendu, LR_GROUPS, 0, true], `${w}x${h} ${JSON.stringify(n)}`);
      assert.ok(n.illustration > 3000, 'illustration dessinée');
      await B.shot(path.join(SHOTS, `bienvenue-${w}x${h}.png`));
      await B.run(`const r = ${$('news')}; r.scrollTop = r.scrollHeight; await new Promise(x => setTimeout(x, 300)); return 1;`); await B.shot(path.join(SHOTS, `bienvenue-${w}x${h}-fin.png`));
      await tap(B, 'newsOk'); await B.until(`${$('hub')}.classList.contains('on')`, 'menu après fermeture');
    }
    await B.quit(); await sleep(600); B = await launch(profileB); await size(B, 390, 844); await B.go(server.url); await B.until(`${$('hub')}.classList.contains('on')`, 'menu direct'); await sleep(500);
    assert.equal(await B.run(`return ${$('news')}.classList.contains('on');`), false);
    step('bienvenue : affichée après mise à jour sur 5 écrans (portrait et paysage), « C’est parti ! » toujours visible ; pas réaffichée après Chrome quitté et relancé');
    await B.run("const sp = document.getElementById('splash'); if (sp) sp.style.display = 'none'; return 1;"); await sleep(400);
    await tap(B, 'settingsBtn'); await B.until(`${$('settings')}.classList.contains('on')`, 'réglages'); // 4.9 : Nouveautés dans Réglages > Aide
    await tap(B, 'newsBtn'); await B.until(`${$('news')}.classList.contains('on')`, 'depuis les réglages'); await sleep(500); await tap(B, 'newsOk'); await B.until(`${$('hub')}.classList.contains('on') || ${$('settings')}.classList.contains('on')`, 'retour');
    step('bienvenue : consultable depuis Réglages > Aide (bouton « Nouveautés »)');
    await B.run("const s = LR.P.save; s.lang = 'en'; LR.P.persist(); return 1;"); await B.reload(); await sleep(900);
    await B.run(`${$('newsBtn')}.click(); await new Promise(r => setTimeout(r, 600)); return 1;`);
    const french = await B.run(`const FR = /[éèêàçùîôûÉÈÀ]|\\b(les|des|une|avec|vague|nouveautés|bienvenue)\\b/i; return [...${$('news')}.querySelectorAll('h2, h3, p, b, button')].map(e => e.textContent).filter(t => FR.test(t));`);
    assert.deepEqual(french, [], 'anglais');
    await B.shot(path.join(SHOTS, 'bienvenue-anglais.png'));
    await B.run("LR.P.save.lang = 'fr'; LR.P.persist(); return 1;");
    step('bienvenue en anglais : aucun texte français');
    // Nouveau joueur : pas de fenêtre d'office, mais disponible dans le menu.
    const fresh = await launch(); try {
      await size(fresh, 390, 844); await fresh.go(server.url); await fresh.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
      assert.equal(await fresh.run(`return ${$('news')}.classList.contains('on');`), false);
      assert.equal(await fresh.run('return LR.P.save.seenNews;'), await fresh.run('return LR.D.NEWS_ID;'));
      assert.deepEqual(fresh.errors, []);
    } finally { await fresh.close(); }
    step('nouveau joueur : pseudo puis tutoriel, sans fenêtre imposée');
    assert.deepEqual(A.errors, []); assert.deepEqual(B.errors, []);
    console.log(`Transfert entre deux appareils et écran de bienvenue : SUCCÈS · captures dans ${SHOTS}`);
  } catch (e) { console.error('ÉCHEC :', e.message, A && A.errors, B && B.errors); process.exitCode = 1; }
  finally { if (A) await A.close(); if (B) await B.close(); server.close(); for (const d of [downloads, profileB]) fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
})();
