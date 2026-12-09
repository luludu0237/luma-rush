// 4.9 dans le vrai Chrome (sans son, configuration vide) : la page profil affiche les compteurs réellement enregistrés,
// exactement ceux de la sauvegarde (aucune valeur estimée), y compris le record accéléré et l'Aventure.
// Lancer : node tests/profil-stats-chrome.js
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), os = require('node:os'), fs = require('node:fs');
const { serve, launch, available } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-shots-'));
const $ = id => `document.getElementById('${id}')`;

(async () => {
  const server = await serve(path.join(__dirname, '..')), c = await launch();
  server.overrides['js/config.js'] = 'window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: "", supabaseKey: "" };';
  try {
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await c.go(server.url);
    await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo');
    await c.run(`${$('obName')}.value = 'Testeur'; ${$('obOk')}.click(); return 1;`);
    await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); return 1;`);
    await c.run(`const s = LR.P.save; Object.assign(s.stats, { games: 12, runs: 7, battles: 5, wavesCleared: 321, elites: 44, dist: 12345.6, skillsUsed: 88, jumps: 999, secrets: 2 });
      s.hard.best = 4567; s.assisted = { bestWave: 64, games: 1 }; LR.P.persist(); return 1;`);
    await c.run(`${$('profileBtn')}.click(); return 1;`); await c.until(`${$('pfStats')}.children.length > 10`, 'page profil');
    const cells = await c.run(`const o = {}; for (const id of ['pfStats', 'pfRecords']) for (const d of document.getElementById(id).children) o[d.querySelector('span').textContent] = d.querySelector('b').textContent; return o;`);
    const n = s => s.replace(/\s/g, '');
    assert.equal(cells['Parties RUN'], '7'); assert.equal(cells['Parties BATTLE'], '5'); assert.equal(n(cells['Vagues terminées']), '321');
    assert.equal(cells['Élites éliminées'], '44'); assert.equal(n(cells['Distance totale']), '12346m'); assert.equal(cells['Compétences utilisées'], '88');
    assert.equal(n(cells['Sauts']), '999'); assert.equal(cells['Secrets trouvés'], '2'); assert.equal(n(cells['Record HARDCORE']), '4567');
    assert.equal(cells['Vague en partie accélérée'], '64'); assert.match(cells['Aventure'], /^0\/\d+ niveaux$/);
    assert.equal(Object.keys(cells).filter(k => /victoire|taux/i.test(k)).length, 0, 'aucune statistique inventée');
    await new Promise(r => setTimeout(r, 800)); await c.shot(path.join(SHOTS, 'profil-stats.png'));
    assert.deepEqual(c.errors, []);
    console.log('  ✓ profil : ' + Object.keys(cells).length + ' valeurs, toutes conformes à la sauvegarde · capture : ' + SHOTS);
  } catch (e) {
    console.error('ÉCHEC :', e.message); if (c.errors.length) console.error('Erreurs JS :', c.errors.slice(0, 5));
    process.exitCode = 1;
  } finally { await c.quit(); server.close(); }
})();
