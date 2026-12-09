// Version de test ADMIN (tools/admin.js) dans le vrai Chrome, écran de téléphone 390×844, sans son, hors ligne.
// Parcourt le panneau : chaque monde 7 à 11, chaque boss lancé directement puis vaincu (skin exclusif gagné), vague choisie,
// ennemi qui apparaît, skin équipé, réinitialisation. Vérifie que la VRAIE sauvegarde (luma-rush-*) reste identique à l'octet près
// et qu'aucune requête ne part vers un serveur. Lancer : node tests/admin-chrome.js
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const { serve, launch, available } = require('./chrome.js');
const { build } = require('../tools/admin.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-admin-'));
const OUT = build(fs.mkdtempSync(path.join(os.tmpdir(), 'luma-admin-build-')));
const step = s => console.log('  ✓ ' + s);
const click = id => `(() => { const b = document.getElementById('${id}'); if (!b || b.disabled) return false; b.click(); return true; })()`;
const pauseAdmin = `(() => { document.getElementById('pauseBtn').click(); return true; })()`;
const visible = "!document.getElementById('adminBtn').hidden && getComputedStyle(document.getElementById('adminBtn')).display !== 'none'";
const byText = t => `(() => { const b = [...document.querySelectorAll('#adminPanel button')].find(x => x.textContent.includes(${JSON.stringify(t)})); if (!b) return false; b.click(); return true; })()`;
const SNAP = "JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('luma-rush') && !k.startsWith('luma-rush-admin') || k.includes('supabase') || k.startsWith('sb-')).sort().map(k => [k, localStorage.getItem(k)]))";

(async () => {
  const server = await serve(OUT), c = await launch(), posts = [];
  server.api = (req, res) => { posts.push(req.url); res.writeHead(500); res.end(); };
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    // « Vraie » sauvegarde du joueur sur le même navigateur : elle ne doit jamais bouger.
    await c.go(server.url);
    await c.run(`localStorage.clear(); localStorage.setItem('luma-rush-v2', JSON.stringify({ marque: 'VRAIE-SAUVEGARDE', coins: 42, ach: { first_boss: 1 } })); localStorage.setItem('luma-rush-v2-backup', 'copie'); localStorage.setItem('sb-session', 'jeton-temoin'); return 1;`);
    await c.go(server.url);
    const before = await c.run('return ' + SNAP);
    await c.until("document.getElementById('adminBtn') && LR.UI.state() === 'menu' && document.getElementById('hub').classList.contains('on')", 'menu et bouton ADMIN, sans pseudo ni nouveautés');
    assert.equal(await c.run("return LR.P.save.profile.name"), 'Admin');
    assert.equal(await c.run("return navigator.serviceWorker ? navigator.serviceWorker.controller : null"), null);
    await c.run(`return ${click('adminBtn')}`);
    assert.ok(await c.run("return document.getElementById('adminPanel').classList.contains('on')"));
    const box = await c.run("const r = document.getElementById('adminPanel').getBoundingClientRect(); return [r.left, r.right, innerWidth]");
    assert.ok(box[0] >= 0 && box[1] <= box[2], 'panneau dans l’écran');
    await c.shot(path.join(SHOTS, 'admin-panneau.png'));
    step('panneau ADMIN ouvert sur téléphone (390×844), sauvegarde de test prête');

    const worlds = await c.run("return [...document.querySelectorAll('#adminWorld option')].map(o => o.value)");
    assert.deepEqual(worlds, ['enfer', 'abysses', 'maudite', 'cieux', 'oubliee']);
    for (const id of worlds) {
      await c.run(`const s = document.getElementById('adminWorld'); s.value = '${id}'; s.dispatchEvent(new Event('change')); return 1;`);
      const w = await c.run(`const w = LR.Worlds.list().find(x => x.id === '${id}'); return { boss: w.boss, wave: w.bossWave || w.to, skin: LR.D.byId(LR.D.BOSSES, w.boss).first.skin }`);
      assert.ok(!(await c.run(`return LR.P.save.skins.includes('${w.skin}')`)), `${w.skin} à gagner`);
      await c.run(`return ${click('adminBoss')}`);
      await c.until(`LR.UI.state() === 'play' && LR.Battle.get().boss && LR.Battle.get().boss.id === '${w.boss}'`, `boss ${w.boss}`, 20000);
      assert.equal(await c.run('return LR.Battle.get().wave'), w.wave);
      assert.equal(await c.run('return ' + visible), false, 'bouton ADMIN caché pendant le jeu');
      await c.run(`return ${pauseAdmin}`); await c.until(`LR.UI.state() === 'pause' && ${visible}`, 'ADMIN visible à la pause');
      await c.run(`return ${click('adminBtn')}`); await c.run(`return ${click('adminKill')}`);
      await c.until(`LR.P.save.skins.includes('${w.skin}')`, `skin ${w.skin} gagné`, 20000);
      if (id === 'oubliee') await c.shot(path.join(SHOTS, 'admin-oublie.png'));
      await c.run(`return ${pauseAdmin}`); await c.until(`LR.UI.state() === 'pause'`, 'pause'); await c.run(`return ${click('adminBtn')}`); await c.run(`return ${byText('RETOUR AU MENU')}`);
      await c.until("LR.UI.state() === 'menu'", 'retour menu');
      step(`monde ${7 + worlds.indexOf(id)} : boss ${w.boss} lancé à la vague ${w.wave}, vaincu, skin ${w.skin} obtenu`);
    }
    // Vague choisie + ennemi.
    await c.run(`const s = document.getElementById('adminWorld'); s.value = 'abysses'; s.dispatchEvent(new Event('change')); document.getElementById('adminWave').value = 77; return ${click('adminBtn')} && ${click('adminLaunch')};`);
    await c.until("LR.UI.state() === 'play' && LR.Battle.get().wave === 77", 'vague 77 choisie', 20000);
    await c.run(`return ${pauseAdmin}`); await c.until(`LR.UI.state() === 'pause'`, 'pause'); await c.run(`return ${click('adminBtn')} && ${byText('requin')}`);
    await c.until("LR.Battle.get().enemies.some(e => e.type === 'requin')", 'requin apparu');
    assert.equal(await c.run('return LR.Battle.get().wave'), 77, 'la partie en cours continue (pas de relance)');
    step('vague 77 lancée directement, ennemi « requin » apparu sur demande');
    await c.run(`return ${pauseAdmin}`); await c.until(`LR.UI.state() === 'pause'`, 'pause'); await c.run(`return ${click('adminBtn')} && ${byText('RETOUR AU MENU')}`);
    // Skin.
    await c.run(`document.getElementById('adminChar').value = 'luckenson'; document.getElementById('adminSkin').value = 'oubli'; return ${click('adminEquip')};`);
    assert.equal(await c.run("return LR.P.save.char + '/' + LR.P.save.skinByChar.luckenson"), 'luckenson/oubli');
    step('skin « Oubli » équipé sur Luckenson');
    assert.ok((await c.run("return document.getElementById('adminRewards').textContent")).includes('obtenu ✓'));
    // Réinitialisation (deux touches).
    await c.run(`return ${click('adminReset')}`); await c.run(`return ${click('adminReset')}`);
    await c.until("window.LR && LR.P && LR.UI && LR.UI.state() === 'menu' && document.getElementById('adminBtn')", 'rechargé', 20000);
    assert.equal(await c.run("return LR.Admin.EXCLUSIFS.filter(s => LR.P.save.skins.includes(s)).length"), 0);
    assert.equal(await c.run("return Object.keys(LR.P.save.bosses).filter(k => LR.P.save.bosses[k].kills).length"), 0);
    step('réinitialisation : sauvegarde de test remise à zéro');

    assert.equal(await c.run('return ' + SNAP), before, 'la vraie sauvegarde n’a pas changé');
    assert.deepEqual(posts, [], 'aucune requête serveur');
    assert.deepEqual(c.errors, []);
    step('vraie sauvegarde identique à l’octet près, aucune requête serveur, aucune erreur JS');
    console.log(`Version de test ADMIN : SUCCÈS · captures : ${SHOTS}`);
  } catch (e) {
    console.error('ÉCHEC :', e.message); if (c.errors.length) console.error('Erreurs JS :', c.errors.slice(0, 5));
    process.exitCode = 1;
  } finally { await c.quit(); server.close(); }
})();
