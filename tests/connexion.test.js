// Fonctionnement d'origine (version publiée) : ni compte ni mot de passe. La progression reste sur l'appareil, et le
// classement entre amis garde l'identité invitée créée auparavant.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execSync } = require('node:child_process');
const { ROOT, read } = require('./helpers.js');
const published = file => execSync(`git show main:${file}`, { cwd: ROOT }).toString();

test('aucun système de compte : ni fichiers, ni écrans, ni champs d’adresse ou de mot de passe', () => {
  for (const f of ['js/account.js', 'js/account-ui.js']) assert.equal(fs.existsSync(path.join(ROOT, f)), false, f);
  const page = read('index.html'), cache = read('sw.js');
  assert.ok(!/account(-ui)?\.js|id="(account|accountBtn|accountBox|accountBack|settingsAccountBtn)"|obAccount|type="(password|email)"/.test(page));
  // Le texte d'origine des réglages reste : il explique qu'il n'y a pas de compte et renvoie au transfert.
  assert.ok(page.includes('id="accountInfo">Aucun compte en ligne pour le moment') && published('index.html').includes('Aucun compte en ligne pour le moment'));
  assert.ok(!/account(-ui)?\.js/.test(cache));
  const code = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'lang-en.js').map(f => read('js/' + f)).join('\n');
  assert.ok(!/auth\/v1\/(recover|resend|verify|user\b)|grant_type=password|type: 'password'/.test(code), 'aucun appel de compte');
  // Configuration 4.9 : nouvelle base + récupération depuis l'ancienne ; uniquement des clés publishable, jamais de clé secrète.
  const cfg = read('js/config.js');
  assert.ok(!/sb_secret_|eyJ[A-Za-z0-9_-]{20,}/.test(cfg), 'aucune clé secrète dans la configuration');
  assert.match(cfg, /supabaseKey: 'sb_publishable_[\w-]+'/); assert.ok(/recoverFrom: \{ supabaseUrl: 'https:\/\/whnqusvoeplokkhnrihn\.supabase\.co'/.test(cfg), 'récupération depuis l\'ancienne base');
  assert.ok(/coopMaintenance: true/.test(cfg), 'COOP en maintenance tant que l\'utilisateur ne l\'a pas rouverte');
});

// Faux serveur et faux stockage : seuls les appels réellement émis par le client sont observés.
function world() {
  const disk = new Map(), calls = [];
  const store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: k => disk.delete(k) };
  let n = 0;
  const fetchFn = async (url, o) => {
    const route = url.replace(/^https:\/\/[^/]+/, ''); calls.push({ route, body: JSON.parse(o.body), auth: o.headers.Authorization || null });
    const data = route.startsWith('/auth/v1/') ? { access_token: 'acces-' + ++n, refresh_token: 'refresh-' + n, expires_in: 3600 } : [];
    return { ok: true, status: 200, text: async () => JSON.stringify(data) };
  };
  return { disk, calls, store, fetchFn };
}
const CFG = { supabaseUrl: 'https://exemple.supabase.co', supabaseKey: 'sb_publishable_abcdefghijklmnop' };

test('classement entre amis : l’identité invitée créée par la version publiée est reprise, jamais remplacée', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-ami-'));
  try {
    fs.writeFileSync(path.join(dir, 'online.js'), published('js/online.js'));
    const Old = require(path.join(dir, 'online.js')), New = require('../js/online.js');
    const w = world();
    await Old.makeClient(CFG, w.fetchFn, w.store).rpc('lr_my_groups', {});
    assert.deepEqual(w.calls.map(c => c.route), ['/auth/v1/signup', '/rest/v1/rpc/lr_my_groups']);
    assert.deepEqual(w.calls[0].body, {}, 'inscription anonyme : aucune donnée personnelle');
    const identity = w.disk.get('luma-online-session');
    // Mise à jour du jeu : même stockage, nouveau code.
    w.calls.length = 0;
    await New.makeClient(CFG, w.fetchFn, w.store).rpc('lr_my_groups', {});
    assert.deepEqual(w.calls.map(c => c.route), ['/rest/v1/rpc/lr_my_groups'], 'aucune nouvelle inscription');
    assert.equal(w.calls[0].auth, 'Bearer acces-1'); assert.equal(w.disk.get('luma-online-session'), identity);
    // Jeton expiré : rafraîchi avec celui de la version publiée, toujours sans nouvelle identité.
    const s = JSON.parse(identity); s.expires_at = 0; w.store.setItem('luma-online-session', JSON.stringify(s)); w.calls.length = 0;
    await New.makeClient(CFG, w.fetchFn, w.store).rpc('lr_my_groups', {});
    assert.equal(w.calls[0].route, '/auth/v1/token?grant_type=refresh_token'); assert.deepEqual(w.calls[0].body, { refresh_token: 'refresh-1' });
    assert.ok(!w.calls.some(c => c.route === '/auth/v1/signup'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('l’identité invitée n’est jamais exportée avec la sauvegarde ni touchée par un transfert', () => {
  const L = require('../js/data.js');
  assert.ok(!L.exportJson(L.freshSave()).includes('luma-online'));
  assert.ok(!/luma-online/.test(read('js/transfer.js')) && !/luma-online/.test(read('js/progress.js')));
});
