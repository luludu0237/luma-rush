// Comptes — protections vérifiables sans serveur. Le comportement réel : node tests/accounts-server.js et accounts-chrome.js
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { L, read, load } = require('./helpers.js');
const A = require('../js/account.js');
const mem = () => { const d = new Map(); return { d, getItem: k => d.get(k) ?? null, setItem: (k, v) => d.set(k, v), removeItem: k => d.delete(k) }; };
const PUB = 'sb_publishable_testlocal0000';
const make = cfg => A.makeClient(Object.assign({ supabaseUrl: 'https://exemple.supabase.co', supabaseKey: PUB, accounts: true }, cfg), async () => { throw new Error('aucun appel attendu'); }, mem());

t('configuration publiée : comptes désactivés tant que le serveur n’est pas prêt', () => {
  const LR = load('js/config.js', {});
  assert.equal(LR.CONFIG.accounts, false);
  assert.equal(make(LR.CONFIG).configured, false);
});
t('configuration refusée : clé secrète, ou mot de passe envoyé en clair (HTTP) hors de la machine de test', async () => {
  const service = 'x.' + Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url') + '.y';
  for (const bad of [{ supabaseKey: 'sb_secret_abcdefghijkl' }, { supabaseKey: service }, { supabaseUrl: 'http://exemple.supabase.co' }, { accounts: 'true' }]) assert.equal(make(bad).configured, false, JSON.stringify(bad));
  assert.equal(make().configured, true); assert.equal(make({ supabaseUrl: 'http://127.0.0.1:5000' }).configured, true);
  await assert.rejects(make({ accounts: false }).signIn('a@b.fr', 'motdepasse-123'), e => e.code === 'base_absente');
});
t('saisies invalides arrêtées avant tout envoi', async () => {
  const c = make();
  for (const [p, code] of [[c.signUp('pas-un-mail', 'motdepasse-123', 'x'), 'email_invalide'], [c.signUp('a@b.fr', 'court', 'x'), 'mdp_court'], [c.recover('a@b'), 'email_invalide'], [c.signIn('a@b.fr', ''), 'mdp_court']]) await assert.rejects(p, e => e.code === code, code);
});
t('lien d’e-mail : session, récupération, erreur ; une adresse ordinaire est ignorée', () => {
  assert.equal(A.parseAuthHash(''), null); assert.equal(A.parseAuthHash('#boutique'), null);
  assert.equal(A.parseAuthHash('#access_token=a&refresh_token=b&type=recovery').type, 'recovery');
  assert.equal(A.parseAuthHash('#access_token=a&refresh_token=b&type=signup').type, 'signup');
  assert.equal(A.parseAuthHash('#access_token=a').error, 'lien_expire');
  assert.equal(A.parseAuthHash('#error=access_denied&error_code=otp_expired').error, 'lien_expire');
});
t('empreinte : insensible aux réglages d’appareil, à l’ordre et aux champs du jour ; sensible à la progression', () => {
  const s = L.sanitize({ coins: 10, chars: ['luma', 'kael', 'pixel'] }), base = A.fingerprint(A.cloudData(s));
  const same = L.sanitize(JSON.parse(JSON.stringify(s)));
  Object.assign(same, { lang: 'en', rev: 99, daily: { key: 'x', tasks: [] }, saveId: 'autre-identifiant' }); same.opts.sfxVol = 0; same.chars.reverse();
  assert.equal(A.fingerprint(A.cloudData(same)), base);
  for (const patch of [{ coins: 11 }, { best: 5 }, { chars: ['luma'], vault: undefined }]) assert.notEqual(A.fingerprint(A.cloudData(Object.assign(L.sanitize(JSON.parse(JSON.stringify(s))), patch))), base, JSON.stringify(patch));
});
t('envoi : ni réglages d’appareil ni partie en cours', () => {
  const s = L.sanitize({ coins: 1 }); s.resume = { v: 1 };
  const data = A.cloudData(s);
  for (const k of A.DEVICE_KEYS) assert.ok(!(k in data), k);
});
t('le jeu n’enregistre jamais le mot de passe', () => {
  for (const f of ['js/account.js', 'js/account-ui.js']) assert.ok(!/setItem\([^)]*[Pp]assword|save\.[a-zA-Z]*[Pp]assword|write\([^)]*password/.test(read(f)), f);
});
