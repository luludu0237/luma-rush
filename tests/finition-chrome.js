// 4.9 finition, de bout en bout dans Chrome (son coupé, hors ligne) : menus sans doublons, compétences et reliques,
// pièces au sol, cinématique d'un boss spécial, taille des menus, RUN en paysage, ancienne sauvegarde. node tests/finition-chrome.js
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);
const SHOTS = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-finition-'));

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  const phone = async (w, h) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); };
  const clearReveals = `while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click();`;
  try {
    await phone(390, 844);
    await c.go(server.url); await sleep(700);
    // Sauvegarde 4.8 : 2 reliques, 4 compétences, réglages sans « taille des menus ».
    const items = await c.run('return LR.D.ITEMS.slice(0, 8).map(i => i.id);');
    await c.run(`const s = LR.P.save; Object.assign(s, { xp: 86000, coins: 40000, items: ${JSON.stringify(items)}, relics: ['${items[0]}', '${items[1]}'], skills: ['shield', 'magnet', 'drone', 'laser', 'second', 'jetpack'], loadout: ['shield', 'magnet', 'drone', 'laser'] });
      delete s.opts.menuScale; delete s.relicBuy; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.profile.name = 'Ancien'; s.stats.games = 9; s.seenNews = LR.D.NEWS_ID; s.seenVersion = LR.D.VERSION; s.opts.tutoBattle = true; s.opts.tuto = true; s.flags.tutoRun = true;
      localStorage.setItem('luma-rush-v2', JSON.stringify(s)); return 1;`);
    await c.go(server.url); await sleep(900); await c.run(clearReveals + ' return 1;');
    const old = await c.run('const s = LR.P.save; return { relics: s.relics, loadout: s.loadout, items: s.items.length, menu: s.opts.menuScale, level: LR.P.level().level, rs: LR.D.relicSlots(s), ss: LR.D.skillSlots(s) };');
    assert.deepEqual(old.relics.slice(0, 2), items.slice(0, 2)); assert.equal(old.relics.length, 5); assert.deepEqual(old.loadout.slice(0, 4), ['shield', 'magnet', 'drone', 'laser']);
    assert.equal(old.items, 8); assert.equal(old.menu, 1);
    step(`ancienne sauvegarde : reliques, compétences et objets gardés (niveau ${old.level}, ${old.rs} emplacements de relique, ${old.ss} de compétence)`);

    // 1. Accueil : une entrée par fonctionnalité.
    const nav = await c.run(`return [...document.querySelectorAll('.navgrid button')].map(b => b.textContent.replace(/\\s+/g, ' ').trim());`);
    assert.deepEqual(nav.map(t => t.replace(/ \d+\/\d+$/, '')), ['CLASSEMENTS', 'NOUVEAUTÉS 4.9', 'BOUTIQUE', 'PROFIL', 'COLLECTION', 'SUCCÈS']);
    assert.equal(await c.run(`return document.querySelectorAll('#hubDiff, #charsBtn, [data-go="custom"], [data-go="board"], #groupBoardBtn, #pfBoardBtn, #pfAchBtn, #worldChk').length;`), 0);
    await c.run(`${$('worldBtn')}.click(); await new Promise(r => setTimeout(r, 300)); return 1;`);
    assert.deepEqual(await c.run(`return [...document.querySelectorAll('#boardViews button')].map(b => b.textContent);`), ['MONDIAL', 'ENTRE AMIS', 'CET APPAREIL']);
    await c.run(`LR.UI.go('collection'); await new Promise(r => setTimeout(r, 200)); [...document.querySelectorAll('#colTabs button')].find(b => b.textContent === 'THÈMES').click(); await new Promise(r => setTimeout(r, 200)); return 1;`);
    assert.ok(await c.run(`return document.querySelectorAll('#colGrid > *').length >= 2;`), 'thèmes dans la collection');
    await c.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); return 1;`);
    assert.ok(await c.run(`return !!${$('feedbackBtn')}.offsetParent;`), 'avis dans Réglages');
    assert.ok(await c.run(`return !!document.getElementById('easyBtn').offsetParent;`), 'EASY MODE sur l’accueil');
    step('accueil : CLASSEMENTS (mondial, amis, appareil), BOUTIQUE, PROFIL, COLLECTION (dont THÈMES), SUCCÈS ; nouveautés et avis dans Réglages ; aucun doublon');

    // 2. Préparation : un toucher équipe ou retire, sans MODIFIER / TERMINÉ.
    await c.run(`LR.UI.go('hub'); await new Promise(r => setTimeout(r, 200)); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 300)); return 1;`);
    assert.equal(await c.run(`return [...${$('prepSkills')}.querySelectorAll('button')].filter(b => /MODIFIER|TERMINÉ/.test(b.textContent)).length;`), 0);
    const chip = name => `[...${$('prepSkills')}.querySelectorAll('button')].find(b => b.textContent.includes('${name}'))`;
    await c.run(`${chip('Laser')}.click(); return 1;`);
    assert.ok(!(await c.run('return LR.P.save.loadout.includes("laser");')), 'toucher une compétence équipée la retire');
    await c.run(`${chip('Jetpack')}.click(); return 1;`);
    assert.ok(await c.run('return LR.P.save.loadout.includes("jetpack");'), 'toucher une compétence libre l’équipe');
    assert.equal(await c.run(`return ${$('prepRelics')}.querySelectorAll('button').length;`), old.rs, 'préparation : seulement les emplacements de relique');
    step('préparation : compétences équipées ou retirées d’un toucher ; reliques affichées par emplacement');

    // 3. Reliques : achat de l'emplacement suivant, prix débité une fois.
    await c.run(`${$('prepRelicBtn')}.click(); await new Promise(r => setTimeout(r, 300)); return 1;`);
    const before = await c.run('return { n: LR.D.relicSlots(LR.P.save), coins: LR.P.save.coins, price: LR.D.priceOf(LR.P.save, "relicslot") };');
    await c.run(`[...document.querySelectorAll('#relicSlotsBox .relic-slot.locked')][0].click(); await new Promise(r => setTimeout(r, 200)); ${$('cfYes')}.click(); await new Promise(r => setTimeout(r, 300)); return 1;`);
    const after = await c.run('return { n: LR.D.relicSlots(LR.P.save), coins: LR.P.save.coins, saved: JSON.parse(localStorage.getItem("luma-rush-v2")).relicBuy };');
    assert.equal(after.n, before.n + 1); assert.equal(after.coins, before.coins - before.price); assert.equal(after.saved, before.n);
    assert.equal(await c.run(`return document.querySelectorAll('#relicSlotsBox .relic-slot').length;`), 5);
    assert.equal(await c.run('return document.documentElement.scrollWidth - innerWidth;'), 0, 'reliques : pas de débordement');
    await c.shot(path.join(SHOTS, 'reliques.png'));
    step(`reliques : emplacement ${after.n} acheté ${before.price} ◆ (débité une fois, enregistré), 5 emplacements visibles, grille compacte`);

    // 4. BATTLE : pièces au sol, ramassées, montant exact.
    await c.run(`LR.UI.go('hub'); await new Promise(r => setTimeout(r, 200)); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('soloBtn')}.click(); await new Promise(r => setTimeout(r, 900)); return 1;`);
    const coins = await c.run(`const Bt = LR.Battle, W = Bt.get(); W.queue.length = 0; const e = Bt.spawnForTest('golem', LR.Battle.player().x + 60); const c0 = W.coins; Bt.hurtForTest(e, 1e6);
      const ground = W.drops.filter(d => d.k === 'coin').reduce((a, d) => a + d.v, 0), credited = W.coins - c0;
      for (let i = 0; i < 180; i++) { for (const p of Bt.players()) { p.inv = 1e9; } Bt.update(1 / 60); }
      return { ground, credited, after: W.coins - c0, left: W.drops.filter(d => d.k === 'coin').length };`);
    assert.ok(coins.ground > 0 && coins.credited === 0, 'pièces au sol, rien de crédité avant');
    assert.equal(coins.after, coins.ground, 'ramassées (elles volent vers le joueur) : montant exact'); assert.equal(coins.left, 0);
    step(`pièces au sol : ${coins.ground} ◆ lâchés, ramassés en moins de 3 s, crédités une seule fois`);

    // 5. Boss spécial : cinématique, action figée, passée d'un toucher.
    await c.run(`const W = LR.Battle.get(); Object.assign(W, { wave: 69, phase: 'intro', phaseT: 0, boss: null, enemies: [], queue: [] }); for (let i = 0; i < 3; i++) LR.Battle.update(1 / 60); return 1;`);
    const cin = await c.run(`const W = LR.Battle.get(), hp = LR.Battle.player().hp; for (let i = 0; i < 40; i++) LR.Battle.update(1 / 60); LR.Battle.render(LR.E.ctx); return { on: !!W.cin, dur: W.cin && W.cin.dur, where: W.cin && W.cin.where, boss: W.boss && W.boss.id, hp: LR.Battle.player().hp === hp };`);
    assert.ok(cin.on && cin.boss === 'seigneur' && cin.hp, JSON.stringify(cin)); assert.match(cin.where, /^MONDE 7/);
    await c.shot(path.join(SHOTS, 'cinematique.png'));
    await c.run(`document.querySelector('canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); for (let i = 0; i < 30; i++) LR.Battle.update(1 / 60); return 1;`);
    assert.equal(await c.run('return !!LR.Battle.get().cin;'), false, 'passée au toucher');
    step(`cinématique du Seigneur des cendres (${cin.where}, ${cin.dur} s) : action figée, passée d’un toucher`);

    // 6. Taille des menus : enregistrée, appliquée à tous les écrans, sans débordement.
    await c.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); const r = ${$('menuScale')}; r.value = 120; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); return 1;`);
    assert.equal(await c.run('return JSON.parse(localStorage.getItem("luma-rush-v2")).opts.menuScale;'), 1.2);
    assert.equal(await c.run(`return getComputedStyle(document.documentElement).getPropertyValue('--menu-z').trim();`), '1.1', 'téléphone de 390 px : bornée à 110 %');
    for (const id of ['hub', 'shop', 'collection', 'settings', 'board']) {
      await c.run(`LR.UI.go('${id}'); await new Promise(r => setTimeout(r, 200)); return 1;`);
      assert.equal(await c.run('return Math.max(0, document.documentElement.scrollWidth - innerWidth);'), 0, id);
    }
    step('taille des menus 120 % : enregistrée, appliquée (110 % au plus sur un téléphone de 390 px), aucun débordement sur 5 écrans');

    // 7. RUN en paysage : le héros n'est plus sous le bouton GLISSE.
    await phone(844, 390); await c.reload(); await sleep(500); await c.run(clearReveals + ' return 1;');
    const run = await c.run(`${$('runBtn')}.click(); await new Promise(r => setTimeout(r, 300)); ${$('startBtn')}.click(); await new Promise(r => setTimeout(r, 300)); if (${$('confirm')}.classList.contains('on')) ${$('cfYes')}.click(); await new Promise(r => setTimeout(r, 1200));
      const E = LR.E, sb = document.querySelector('.tc-slide').getBoundingClientRect(); return { px: E.PX * E.S, slide: sb.right, frac: E.PX / E.VW };`);
    assert.ok(run.px > run.slide + 40 && run.frac > 0.2, JSON.stringify(run));
    await c.shot(path.join(SHOTS, 'run-paysage.png'));
    step(`RUN en paysage : héros à ${Math.round(run.px)} px (bouton GLISSE jusqu’à ${Math.round(run.slide)} px)`);

    assert.deepEqual(c.errors, []);
    step('aucune erreur JavaScript · captures : ' + SHOTS);
    console.log('Finition 4.9 : SUCCÈS');
  } catch (e) { console.error('ÉCHEC :', e.message, c.errors); process.exitCode = 1; }
  finally { await c.close(); server.close(); }
})();
