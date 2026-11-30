// Jouer avec ses amis — invitation par lien, état d'envoi du score. Le parcours serveur complet : node tests/online-local.js
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./helpers.js');
const Net = require('../js/online.js');

t('lien d’invitation : aller-retour du code, anciens paramètres remplacés', () => {
  const url = Net.inviteUrl('https://luludu0237.github.io/luma-rush/?groupe=VIEUXCODE2#x', 'ABCDEFGH23');
  assert.equal(url, 'https://luludu0237.github.io/luma-rush/?groupe=ABCDEFGH23');
  assert.equal(Net.codeFromSearch(new URL(url).search), 'ABCDEFGH23');
  assert.equal(Net.codeFromSearch('?a=1&groupe=abcde-fgh23'), 'ABCDEFGH23');
});
t('lien d’invitation : tout code mal formé ou hostile est ignoré', () => {
  for (const bad of ['', '?groupe=', '?groupe=court', '?groupe=ABCDEFGH2345', '?groupe=<script>alert(1)</script>', '?groupe=%E0%A4%A', '?groupe=ABCDEFGHIO', '?autre=ABCDEFGH23']) assert.equal(Net.codeFromSearch(bad), null, bad);
});
t('lien d’invitation : le jeu ne rejoint jamais seul et retire le code de l’adresse', () => {
  const ui = read('js/ui.js'), online = read('js/online.js');
  assert.ok(/history\.replaceState\(null, '', location\.pathname\)/.test(ui));
  assert.equal((online.match(/rpc\('lr_join_group'/g) || []).length, 1, 'un seul appel, derrière le bouton REJOINDRE');
});
t('fin de partie : le joueur sait ce qu’est devenu son score', () => {
  assert.ok(Net.outcome({ best: true }).ok && /nouveau record/.test(Net.outcome({ best: true }).text));
  assert.ok(Net.outcome({ best: false }).ok);
  assert.equal(Net.outcome(undefined).ok, false); assert.match(Net.outcome(undefined).text, /gardé/);
  assert.equal(Net.outcome({ error: 'score_refuse' }).text, Net.MESSAGES.score_refuse);
  assert.equal(Net.outcome({ error: 'inconnu' }).ok, false);
});
t('envoi : chaque réponse est rattachée à sa partie', async () => {
  const disk = new Map(), store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) };
  disk.set('luma-online-session', JSON.stringify({ url: 'http://localhost:1', access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 1e7 }));
  const c = Net.makeClient({ supabaseUrl: 'http://localhost:1', supabaseKey: 'sb_publishable_testlocal0000' }, async (u, o) => ({ ok: true, status: 200, text: async () => JSON.stringify({ best: JSON.parse(o.body).p_ticket === 'b' }) }), store);
  c.queue({ p_ticket: 'a' }); c.queue({ p_ticket: 'b' });
  const out = await c.flush();
  assert.deepEqual(out, [{ best: false }, { best: true }]); assert.deepEqual(out.map(r => r.ticket), ['a', 'b']);
});
