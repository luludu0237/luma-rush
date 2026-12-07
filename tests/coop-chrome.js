// Coop à deux dans DEUX Chrome distincts (deux processus, deux profils), en vraie partie : salle locale, code, salon, PRÊT,
// lancement, mêmes ennemis des deux côtés, tirs de l'ami qui blessent chez l'hôte, mort et réanimation, page de l'ami
// rechargée puis retour dans la partie, fin commune avec partage des éclats. Lancer : node tests/coop-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { serve, launch, available, sleep } = require('./chrome.js');
const { createServer } = require('../tools/salle.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const step = s => console.log('  ✓ ' + s), SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-coop-'));
const $ = id => `document.getElementById('${id}')`;
const RTC = ['--disable-features=WebRtcHideLocalIpsWithMdns']; // même appareil : adresses locales visibles pour l'essai

(async () => {
  const room = createServer(); await new Promise(ok => room.server.listen(0, '127.0.0.1', ok));
  const salle = `http://127.0.0.1:${room.server.address().port}`;
  const site = await serve(path.join(__dirname, '..')), a = await launch(false, RTC), b = await launch(false, RTC);
  const url = site.url + '?salle=' + encodeURIComponent(salle);
  try {
    const setup = async (c, name, char, weapon) => {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true }); // deux téléphones
      await c.go(url);
      await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo ' + name);
      await c.run(`${$('obName')}.value = '${name}'; ${$('obOk')}.click(); return 1;`);
      await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
      await c.run(`const s = LR.P.save; s.chars = LR.D.CHARACTERS.map(x => x.id); s.weapons = LR.D.WEAPONS.map(x => x.id); s.char = '${char}'; s.weapon = '${weapon}'; LR.P.persist(); s.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
      await c.until(`${$('coop')}.classList.contains('on')`, 'écran coop');
    };
    await setup(a, 'Alice', 'luma', 'blaster'); await setup(b, 'Bruno', 'nova', 'smg');
    await a.run(`${$('coopCreate')}.click(); return 1;`);
    await a.until(`${$('coopCodeShow')}.textContent.length === 5`, 'code de salle');
    const code = await a.run(`return ${$('coopCodeShow')}.textContent;`);
    await b.run(`${$('coopCode')}.value = '${code}'; ${$('coopJoin')}.click(); return 1;`);
    const linked = c => c.until(`document.querySelectorAll('.coop-card b').length === 2 && !/Connexion directe|Salle ouverte/.test(${$('coopStatus')}.textContent)`, 'liaison directe', 20000);
    await linked(a); await linked(b);
    await a.run(`${$('coopReady')}.click(); return 1;`); await b.run(`${$('coopReady')}.click(); return 1;`);
    await a.until(`!${$('coopGo')}.disabled`, 'tout le monde prêt');
    await a.run(`${$('coopGo')}.click(); return 1;`);
    await a.until("LR.UI.state() === 'play'", 'partie Alice', 10000); await b.until("LR.UI.state() === 'play' && LR.Battle.mirror", 'partie Bruno', 10000);
    step(`salle ${code}, salon, PRÊT, lancement : Alice héberge la partie, Bruno l’affiche (aucune simulation chez lui)`);

    // Les deux joueurs protégés pour la mesure (on vérifie la synchronisation, pas la survie).
    await a.run("window.__god = setInterval(() => { for (const p of LR.Battle.players()) { if (!p.dead && !window.__mortal) { p.inv = 5; p.hp = p.maxHp; } } }, 100); return 1;");
    await a.until("LR.Battle.get().enemies.filter(e => !e.dead).length >= 2", 'ennemis de la vague 1', 20000);
    await sleep(600);
    const ids = await a.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();"), seen = await b.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();");
    const common = ids.split(',').filter(x => seen.split(',').includes(x)).length;
    assert.ok(common >= ids.split(',').length - 1, `ennemis communs : hôte ${ids} / ami ${seen}`);
    assert.equal(await b.run('return LR.Battle.players().length;'), 2);
    step(`mêmes ennemis des deux côtés (${common} en commun), deux joueurs visibles chez chacun`);

    // L'ami se déplace et tire : son personnage bouge chez l'hôte et blesse les ennemis partagés.
    const ax0 = await a.run('return LR.Battle.players()[1].x;');
    await b.run('LR.Battle.setStick(-1, 0); return 1;'); await sleep(700); // vers la gauche : la souche de la Forêt est à droite await b.run('LR.Battle.setStick(0, 0); return 1;'); await sleep(300);
    const ax1 = await a.run('return LR.Battle.players()[1].x;'), bx = await b.run('return LR.Battle.player().x;');
    assert.ok(ax1 < ax0 - 60 && Math.abs(bx - ax1) < 40, `Bruno chez l’hôte ${Math.round(ax0)} → ${Math.round(ax1)}, chez lui ${Math.round(bx)}`);
    // Alice s'écarte et ne tire pas : les dégâts viennent de Bruno.
    await a.run("const P = LR.Battle.player(); P.x = 40; LR.Battle.releaseAttack(); window.__dmg0 = LR.Battle.get().enemies.reduce((s, e) => s + (e.maxHp - Math.max(0, e.hp)), 0) + LR.Battle.get().kills * 1000; return 1;");
    await a.run("const W = LR.Battle.get(), q = LR.Battle.players()[1]; for (const e of W.enemies) if (!e.dead) { e.x = q.x + 120; e.alt = 0; } return 1;");
    await b.run('LR.Battle.pressAttack(); return 1;'); await sleep(1500); await b.run('LR.Battle.releaseAttack(); return 1;');
    const dmg = await a.run("return LR.Battle.get().enemies.reduce((s, e) => s + (e.maxHp - Math.max(0, e.hp)), 0) + LR.Battle.get().kills * 1000 - window.__dmg0;");
    assert.ok(dmg > 0, 'dégâts de Bruno chez l’hôte : ' + dmg);
    await a.shot(path.join(SHOTS, 'coop-hote.png')); await b.shot(path.join(SHOTS, 'coop-ami.png'));
    step(`Bruno bouge (${Math.round(ax0)} → ${Math.round(ax1)}) et tire : ${Math.round(dmg)} points de dégâts infligés chez l’hôte`);

    // Mort (4.1) : Bruno meurt vraiment, chacun est prévenu ; il attend (rester à côté ne le relève plus) et revient à la vague suivante.
    await a.run("window.__toasts = []; const T = LR.UI.toast; LR.UI.toast = (t, r) => { window.__toasts.push(t); return T(t, r); }; const W = LR.Battle.get(); W.queue.push('scarab'); W.spawnT = 999; const q = LR.Battle.players()[1]; LR.Battle.as(q, () => { q.inv = 0; q.hp = 1; W.shield = 0; W.hyper = 0; q.dashT = 0; LR.Battle.api.hurt(5); }); return 1;");
    await b.until('LR.Battle.player().dead', 'Bruno se voit mort', 5000);
    await b.until(`!${$('coopWait')}.hidden`, 'panneau « Vous êtes mort » chez Bruno', 3000);
    assert.equal(await a.run('return LR.UI.state();'), 'play', 'la partie continue');
    assert.ok((await a.run('return window.__toasts;')).some(t => t === 'Bruno est mort. Il réapparaîtra à la fin de cette vague.'), 'Alice est prévenue');
    await a.run('const q = LR.Battle.players()[1], P = LR.Battle.player(); P.x = q.x; P.alt = q.alt; return 1;'); await sleep(2500);
    assert.ok(await a.run('return LR.Battle.players()[1].dead;'), 'rester à côté ne le relève plus');
    await b.shot(path.join(SHOTS, 'coop-attente.png'));
    await a.run('const W = LR.Battle.get(); W.queue = []; for (const e of W.enemies) e.dead = true; return 1;'); // fin de vague
    await a.until('!LR.Battle.players()[1].dead', 'réapparition à la fin de la vague', 8000);
    await b.until(`!LR.Battle.player().dead && ${$('coopWait')}.hidden`, 'Bruno de retour, panneau retiré', 5000);
    step('Bruno meurt : « Vous êtes mort » chez lui, « Bruno est mort… » chez Alice ; il attend et revient à la vague suivante');

    // Bonus de fin de vague : mêmes propositions chez les deux ; chacun choisit le sien ; la vague suivante attend les deux choix.
    const titles = c => c.run("return [...document.querySelectorAll('#boostList button b')].map(b => b.textContent);");
    await a.until(`${$('boost')}.classList.contains('on')`, 'bonus chez Alice', 8000); await b.until(`${$('boost')}.classList.contains('on')`, 'bonus chez Bruno', 8000);
    const ta = await titles(a), tb = await titles(b); assert.deepEqual(ta, tb, 'mêmes propositions'); assert.equal(ta.length, 3);
    const wave = await a.run('return LR.Battle.get().wave;');
    await a.run("document.querySelectorAll('#boostList button')[0].click(); return 1;");
    await sleep(500);
    assert.ok(await a.run(`return /En attente du choix de Bruno/.test(${$('boostList')}.textContent) && LR.Battle.get().phase === 'break';`), 'Alice attend Bruno');
    await b.run("document.querySelectorAll('#boostList button')[1].click(); return 1;");
    await a.until(`!${$('boost')}.classList.contains('on') && LR.UI.state() === 'play'`, 'reprise chez Alice', 8000);
    await a.until(`LR.Battle.get().wave === ${wave + 1}`, 'vague suivante', 8000);
    const picks = await a.run('const [h, f] = LR.Battle.players(); return { h: h.boostWave, f: f.boostWave, hb: h.boost, fb: f.boost };');
    assert.ok(picks.h === wave && picks.f === wave, JSON.stringify(picks));
    assert.notDeepEqual(picks.hb, picks.fb, 'chacun son bonus');
    step(`bonus de la vague ${wave} : mêmes 3 propositions (${ta.join(', ')}) ; Alice prend « ${ta[0]} », attend Bruno qui prend « ${tb[1]} » ; chacun reçoit le sien, une fois`);

    // Déconnexion PENDANT le choix du bonus : Bruno recharge sa page alors que les deux écrans de bonus sont ouverts.
    // Alice attend ; Bruno revient (REVENIR DANS LA SALLE) et retrouve les MÊMES propositions ; chacun choisit une fois.
    await a.until("LR.UI.state() === 'play'", 'Alice en jeu', 8000);
    await a.run('const W = LR.Battle.get(); W.queue = []; for (const e of W.enemies) e.dead = true; return 1;');
    await a.until(`${$('boost')}.classList.contains('on')`, 'bonus (2) chez Alice', 10000); await b.until(`${$('boost')}.classList.contains('on')`, 'bonus (2) chez Bruno', 10000);
    const wave2 = await a.run('return LR.Battle.get().wave;'), offer2 = await titles(a);
    await b.reload();
    await a.until('LR.Battle.players()[1].away === true', 'Alice voit Bruno parti', 15000);
    assert.ok(await a.run(`return ${$('boost')}.classList.contains('on') && LR.Battle.get().phase === 'break';`), 'Alice n’est pas bloquée hors du choix : elle choisit encore');
    await b.until(`${$('hub')}.classList.contains('on') || ${$('news')}.classList.contains('on')`, 'menu de Bruno', 15000);
    await b.run(`if (${$('news')}.classList.contains('on')) ${$('newsOk')}.click(); LR.P.save.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
    await b.until(`!${$('coopBackIn')}.hidden`, 'bouton REVENIR'); await b.run(`${$('coopBackIn')}.click(); return 1;`);
    await b.until(`${$('boost')}.classList.contains('on')`, 'Bruno retrouve le choix du bonus', 25000);
    assert.deepEqual(await titles(b), offer2, 'mêmes propositions après reconnexion');
    await b.run("document.querySelectorAll('#boostList button')[0].click(); return 1;");
    await sleep(600); assert.ok(await a.run(`return ${$('boost')}.classList.contains('on');`), 'la partie attend encore le choix d’Alice');
    await a.run("document.querySelectorAll('#boostList button')[2].click(); return 1;");
    await a.until(`LR.Battle.get().wave === ${wave2 + 1}`, 'vague suivante après les deux choix', 10000);
    const p2 = await a.run('const [h, f] = LR.Battle.players(); return { h: h.boostWave, f: f.boostWave };');
    assert.ok(p2.h === wave2 && p2.f === wave2, JSON.stringify(p2));
    step(`déconnexion pendant le choix (vague ${wave2}) : Alice attend, Bruno revient et retrouve les 3 mêmes bonus, chacun le sien, une seule fois`);

    // 4.8 : après la vague 100, ATOUTS — mêmes 3 cartes chez les deux, chacun valide le sien, CONTINUER, la vague 101 attend les deux.
    await a.until("LR.UI.state() === 'play'", 'Alice en jeu (atouts)', 8000);
    await a.run('const W = LR.Battle.get(); W.wave = 100; W.queue = []; for (const e of W.enemies) e.dead = true; return 1;');
    const atScreen = c => c.run(`for (let i = 0; i < 120; i++) { if (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); if (${$('boost')}.classList.contains('on') && document.querySelectorAll('#boostList .atout').length === 3) return true; await new Promise(r => setTimeout(r, 100)); } return LR.UI.state() + ' ' + LR.Battle.get().phase + ' ' + LR.Battle.get().wave;`);
    assert.equal(await atScreen(a), true, 'atouts chez Alice'); assert.equal(await atScreen(b), true, 'atouts chez Bruno');
    const ata = await titles(a), atb = await titles(b); assert.deepEqual(ata, atb, 'mêmes atouts proposés');
    await a.run(`document.querySelectorAll('#boostList .atout')[0].click(); ${$('atoutBar')}.querySelector('.primary').click(); await new Promise(r => setTimeout(r, 100)); ${$('atoutBar')}.querySelector('.primary').click(); return 1;`);
    await sleep(500);
    assert.ok(await a.run(`return /En attente du choix de Bruno/.test(${$('atoutBar')}.textContent) && LR.Battle.get().phase === 'break';`), 'Alice prête, elle attend Bruno');
    await b.run(`document.querySelectorAll('#boostList .atout')[1].click(); ${$('atoutBar')}.querySelector('.primary').click(); return 1;`);
    assert.ok(await b.run(`return ${$('boostTitle')}.textContent === 'PRÊT POUR LA VAGUE 101' && ${$('boostList')}.textContent.includes(${JSON.stringify(atb[1])});`), 'Bruno voit son atout dans son équipement');
    await b.run(`${$('atoutBar')}.querySelector('.primary').click(); return 1;`);
    await a.until('LR.Battle.get().wave === 101', 'vague 101 après les deux choix', 10000);
    const at = await a.run('const [h, f] = LR.Battle.players(); return { h: Object.keys(h.boost ? h.boost.at : LR.G.boost.at), f: Object.keys(f.boost.at) };');
    assert.equal(at.h.length, 1); assert.equal(at.f.length, 1); assert.notDeepEqual(at.h, at.f, 'chacun son atout : ' + JSON.stringify(at));
    await b.until(`LR.Battle.players()[0].boost && Object.keys(LR.Battle.players()[0].boost.at).length === 1`, 'Bruno voit les atouts d’Alice', 8000);
    step(`atouts après la vague 100 : mêmes cartes (${ata.join(', ')}) ; Alice « ${ata[0]} », Bruno « ${atb[1]} » ; la vague 101 attend les deux ; chacun voit l’équipement de l’autre`);

    // Bruno recharge sa page : Alice continue seule, puis Bruno revient dans la même partie.
    await b.reload();
    await a.until(`LR.Battle.players()[1].away === true`, 'Alice voit le départ', 15000);
    await b.until(`${$('hub')}.classList.contains('on') || ${$('news')}.classList.contains('on')`, 'menu de Bruno', 15000);
    await b.run(`if (${$('news')}.classList.contains('on')) ${$('newsOk')}.click(); LR.P.save.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
    await b.until(`!${$('coopBackIn')}.hidden`, 'bouton REVENIR');
    await b.run(`${$('coopBackIn')}.click(); return 1;`);
    await b.until("LR.UI.state() === 'play' && LR.Battle.mirror && LR.Battle.players().length === 2", 'Bruno de retour en jeu', 25000);
    await a.until('LR.Battle.players()[1].away === false', 'Alice voit le retour', 10000);
    step('page de Bruno rechargée : Alice continue seule, puis Bruno revient dans la même partie avec REVENIR DANS LA SALLE');

    // Fin commune : tout le monde à terre ; chacun reçoit les éclats de l'équipe.
    const coinsB = await b.run('return LR.P.save.coins;');
    await a.run("window.__mortal = true; LR.Battle.get().coins = 77; for (const p of LR.Battle.players()) LR.Battle.as(p, () => { p.inv = 0; p.hp = 1; }); const W = LR.Battle.get(); W.queue.push('scarab'); for (const p of LR.Battle.players()) W.bullets; return 1;");
    // Si la vague vient de se terminer, l'hôte choisit d'abord le bonus de l'équipe.
    await a.run("if (document.getElementById('boost').classList.contains('on')) document.querySelector('#boostList button').click(); return 1;");
    await a.until("LR.UI.state() === 'play'", 'retour en jeu', 10000);
    await a.run("for (const p of LR.Battle.players()) { p.hp = 0; p.dead = true; } return 1;");
    await a.run("LR.Battle.as(LR.Battle.player(), () => {}); LR.UI.onDeath(); return 1;");
    await a.until(`${$('coop')}.classList.contains('on') && /vague/.test(${$('coopStatus')}.textContent)`, 'fin chez Alice', 15000);
    // Le montant final peut dépasser 77 : des éclats au sol se ramassent encore pendant l'animation de défaite.
    const pot = Number(/\+(\d+) éclats/.exec(await a.run(`return ${$('coopStatus')}.textContent;`))[1]);
    assert.ok(pot >= 77, 'éclats de l’équipe : ' + pot);
    try { await b.until(`${$('coop')}.classList.contains('on') && /\\+${pot} éclats/.test(${$('coopStatus')}.textContent)`, 'fin chez Bruno', 15000); } catch (e) { console.log('DIAG Bruno', JSON.stringify(await b.run(`return { st: LR.UI.state(), coop: ${$('coop')}.classList.contains('on'), txt: ${$('coopStatus')}.textContent, mirror: LR.Battle.mirror, ban: (document.querySelector('#banner') || {}).textContent };`)), 'Alice', JSON.stringify(await a.run(`return { txt: ${$('coopStatus')}.textContent };`))); throw e; }
    assert.equal(await b.run('return LR.P.save.coins;'), coinsB + pot, 'éclats de l’équipe versés à Bruno');
    step(`fin de partie commune : les deux reviennent au salon, chacun reçoit les ${pot} éclats de l’équipe`);

    // L'hôte ferme la salle : l'ami est prévenu.
    await a.run(`${$('coopBack')}.click(); return 1;`);
    await b.until(`/fermé la salle|expiré|quitté/.test(${$('coopStatus')}.textContent)`, 'fermeture signalée', 15000);
    for (let i = 0; i < 50 && room.rooms.size; i++) await sleep(100); // la demande de fermeture peut arriver juste après le message à Bruno
    assert.equal(room.rooms.size, 0, 'salle supprimée du serveur');
    step('Alice ferme la salle : supprimée du serveur, Bruno est prévenu');
    assert.deepEqual(a.errors, []); assert.deepEqual(b.errors, []);
    console.log(`Coop à deux Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { await a.close(); await b.close(); site.close(); room.server.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
