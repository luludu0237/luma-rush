// Version de test ADMIN : jamais dans le jeu publié ; la version générée est hors ligne, sans service worker, avec sa propre sauvegarde.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const { build } = require('../tools/admin.js');

test('le jeu publié ne charge ni le panneau ni le drapeau ADMIN', () => {
  for (const f of ['index.html', 'sw.js', 'gestion.html']) { assert.ok(!/admin\.js|LR_ADMIN/.test(read(f)), f); }
  assert.ok(!/LR_ADMIN\s*=/.test(read('js/config.js')));
  assert.match(read('js/admin.js'), /if \(window\.LR_ADMIN !== true\) return;/);
});
test('version générée : drapeau avant tout script, panneau après la sauvegarde, configuration vide, pas de manifeste', () => {
  const out = build(fs.mkdtempSync(path.join(os.tmpdir(), 'lr-admin-'))), html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*>/g)].map(m => m[0]);
  assert.equal(scripts[0], '<script>'); assert.ok(html.indexOf('window.LR_ADMIN = true;') < html.indexOf('src="js/'));
  assert.ok(html.indexOf('js/admin.js') > html.indexOf('js/progress.js') && html.indexOf('js/admin.js') < html.indexOf('js/ui.js'));
  assert.ok(!/rel="manifest"/.test(html)); assert.ok(!fs.existsSync(path.join(out, 'sw.js')));
  assert.match(fs.readFileSync(path.join(out, 'js/config.js'), 'utf8'), /supabaseUrl: "", supabaseKey: ""/);
});
test('sauvegarde : clés propres à la version ADMIN, service worker jamais enregistré', () => {
  assert.match(read('js/progress.js'), /window\.LR_ADMIN === true \? 'luma-rush-admin' : 'luma-rush'/);
  assert.ok(!/'luma-rush-v2/.test(read('js/progress.js')), 'aucune clé écrite en dur');
  assert.match(read('js/update.js'), /window\.LR_ADMIN !== true/);
});
