// Mise à jour SANS RÉINSTALLATION depuis chaque version réellement publiée (2.7, 3.0 à 3.3, 3.6, 4.1 à 4.7), dans le vrai Chrome,
// sans son, en téléphone émulé : l'ancienne version est installée (service worker actif) avec la progression d'un joueur,
// puis la nouvelle version est publiée à la même adresse. Le joueur ouvre simplement son jeu : aucune action, aucun
// rechargement manuel. On vérifie qu'il arrive seul sur la nouvelle version, avec sa progression intacte.
// Depuis la 4.5, la version installée propose la mise à jour (barre METTRE À JOUR) : le test appuie une fois sur ce bouton, comme le joueur.
// Lancer : node tests/maj-anciennes-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execSync } = require('node:child_process');
const { serve, launch, available, sleep } = require('./chrome.js');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
const ROOT = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-maj-'));
const NEW = require('../js/data.js').VERSION;
// Versions publiées : 2.7 (ancien historique, « Publish Luma Rush »), puis la branche main = GitHub Pages (dernier commit de chaque version).
const PUBLISHED = [['2.7', '8744fad'], ['3.0', '999c774'], ['3.1', '1d899cf'], ['3.2', 'ce775b1'], ['3.3', '39f8055'], ['3.6', '14e4770'], ['4.1', 'a62c9e0'],
  ['4.2', '378ef0c'], ['4.3', 'b194e00'], ['4.4', '23f216c'], ['4.4.1', '08361fe'], ['4.5', '7749f7d'], ['4.6', '7e48ba9'], ['4.7', '3a4bcf3'], ['4.9', '162489b']];
const work = path.join(tmp, 'nouvelle');
fs.mkdirSync(work);
for (const n of ['index.html', 'sw.js', 'manifest.webmanifest', 'js', 'css', 'assets', 'icons']) fs.cpSync(path.join(ROOT, n), path.join(work, n), { recursive: true });

// Progression écrite PAR l'ancienne version elle-même (ses propres personnages, skins et armes), puis relue après la mise à jour.
const SEED = `const s = LR.P.save, D = LR.D, pick = (list, own) => (list || []).map(x => x.id).filter(id => !own.includes(id)).slice(0, 2);
  s.coins = 4321; s.xp = 9000; s.best = 12345; s.bestDist = 900; s.bestWave = 14; s.stats.games = 40;
  s.chars = s.chars.concat(pick(D.CHARACTERS, s.chars)); s.skins = s.skins.concat(pick(D.SKINS, s.skins)); s.weapons = s.weapons.concat(pick(D.WEAPONS, s.weapons));
  s.profile = Object.assign(s.profile || {}, { name: 'Ancien' }); s.flags.pseudoChosen = true;
  if (s.opts) Object.assign(s.opts, { sfxVol: 0.3, musicVol: 0.2, shake: false }); // réglages modifiés par le joueur
  if (D.ITEMS && Array.isArray(s.items)) s.items = s.items.concat(D.ITEMS.slice(0, 2).map(x => x.id).filter(id => !s.items.includes(id)));
  LR.P.persist(); return JSON.parse(localStorage.getItem('luma-rush-v2'));`;
const READ = "return JSON.parse(localStorage.getItem('luma-rush-v2'));";
// Pendant qu'une page se recharge seule, une évaluation en cours peut rester sans réponse : chaque essai est borné.
const quick = (c, expr) => Promise.race([c.run(`return (${expr});`), sleep(2000).then(() => { throw new Error('page en rechargement'); })]);
async function poll(c, expr, label, ms) { const end = Date.now() + ms; let last; while (Date.now() < end) { try { last = await quick(c, expr); if (last) return last; } catch (e) { last = e.message; } await sleep(250); } throw new Error(`Délai dépassé : ${label} (${last})`); }

(async () => {
  for (const [label, rev] of PUBLISHED) {
    const old = path.join(tmp, label);
    fs.mkdirSync(old); execSync(`git archive ${rev} | tar -x -C "${old}"`, { cwd: ROOT });
    const server = await serve(old), c = await launch();
    try {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      // 1. L'ancienne version installée, contrôlée par son service worker, avec une vraie progression.
      await c.go(server.url);
      await c.run('await navigator.serviceWorker.ready; return 1;');
      await c.reload(); await c.until('!!navigator.serviceWorker.controller', 'ancienne version contrôlée ' + label);
      const before = await c.run(SEED);
      const oldCache = await c.run("return (await caches.keys()).filter(k => k.startsWith('luma-rush-')).join();");
      assert.ok(new RegExp('luma-rush-' + label.replace('.', '\\.')).test(oldCache), oldCache);
      // 2. La nouvelle version est publiée à la même adresse ; le joueur rouvre son jeu (une seule ouverture).
      server.root = work;
      await c.send('Page.reload'); await sleep(500); // l'ouverture du jeu, comme chaque jour
      const first = await poll(c, "document.readyState === 'complete' && window.LR && LR.UI && LR.P && (LR.D.VERSION || 'ancienne')", 'jeu ouvert', 30000);
      // Ancienne page encore servie à l'ouverture : on la marque, puis on attend que le jeu passe SEUL à la nouvelle version.
      if (first !== NEW) await quick(c, 'window.__ancienne = true').catch(() => {});
      // 4.5 et plus : l'ancienne page affiche METTRE À JOUR ; un seul appui (le joueur), jamais pendant une partie.
      const tap = "(() => { const b = document.getElementById('updateBar'), k = document.getElementById('updateBtn'); if (window.__ancienne && b && !b.hidden && k && !window.__appui) { window.__appui = 1; k.click(); } return 1; })()";
      await poll(c, `${tap} && !window.__ancienne && document.readyState === 'complete' && window.LR && LR.D && LR.D.VERSION === '${NEW}' && !!LR.P`, `${label} → ${NEW} sans rechargement manuel`, 60000);
      const how = first === NEW ? 'nouvelle version dès l’ouverture' : 'nouvelle version après l’ouverture (automatique, ou un appui sur METTRE À JOUR depuis la 4.5)';
      await sleep(600);
      const after = await c.run(READ);
      const caches = await c.run("return (await caches.keys()).filter(k => k.startsWith('luma-rush-')).join();");
      // 3. Progression intacte : chiffres, personnages, skins, armes, pseudo ; copie d'avant mise à jour conservée.
      for (const k of ['coins', 'xp', 'best', 'bestDist', 'bestWave']) assert.ok(after[k] >= before[k], `${label} : ${k} ${before[k]} → ${after[k]}`);
      assert.equal(after.stats.games, before.stats.games, label + ' : parties jouées');
      for (const k of ['chars', 'skins', 'weapons']) for (const id of before[k]) assert.ok(after[k].includes(id), `${label} : ${k} ${id} conservé`);
      assert.equal(after.profile.name, 'Ancien', label + ' : pseudo');
      if (before.opts) for (const k of ['sfxVol', 'musicVol', 'shake']) if (k in before.opts) assert.equal(after.opts[k], before.opts[k], `${label} : réglage ${k}`);
      for (const id of before.items || []) assert.ok(after.items.includes(id), `${label} : relique ${id} conservée`);
      const copy = await c.run(`return localStorage.getItem('luma-rush-v2-avant-${NEW}');`);
      assert.ok(copy && JSON.parse(copy).coins === 4321, label + ' : copie d’avant mise à jour');
      assert.equal(caches, 'luma-rush-' + NEW.replace(/\.0$/, ''), label + ' : ancien cache remplacé');
      assert.deepEqual(c.errors.filter(x => !/favicon/.test(x)), [], label + ' : aucune erreur');
      console.log(`  ✓ ${label} → ${NEW} : ${how}, ${before.chars.length} personnages, ${before.skins.length} skins, ${before.weapons.length} armes, ${(before.items || []).length} reliques, scores et réglages, ${after.coins} éclats conservés ; copie de secours ; cache ${caches}`);
    } finally { await c.close(); server.close(); }
  }
  console.log('Mise à jour depuis les versions publiées : SUCCÈS (sans son, sans réinstallation)');
})().catch(e => { console.error(e.message || e); process.exit(1); });
