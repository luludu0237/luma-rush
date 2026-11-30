'use strict';
// Avis et signalements : « envoyé » uniquement sur confirmation du serveur, identité séparée du classement.
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../js/feedback.js'), Net = require('../js/online.js');
const tr = require('../js/i18n.js').makeTranslator(require('../js/lang-en.js'));
const draft = { kind: 'bug', mode: 'battle', message: 'La vague 12 reste bloquée', rating: 0, name: 'Lulu', version: '3.6.0', device: 'iPhone', shot: null };
const reply = (status, data) => ({ ok: status < 300, status, text: async () => (typeof data === 'string' ? data : JSON.stringify(data)) });
function client(report, configured = true) {
  const disk = new Map(), calls = [];
  const store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) };
  const fetchFn = async (url, o) => {
    calls.push({ url, body: JSON.parse(o.body) });
    return url.includes('/auth/') ? reply(200, { access_token: 'a', refresh_token: 'r', expires_in: 3600 }) : report();
  };
  const cfg = configured ? { supabaseUrl: 'http://localhost:1', supabaseKey: 'sb_publishable_testlocal0000' } : { supabaseUrl: '', supabaseKey: '' };
  return { c: Net.makeClient(cfg, fetchFn, store, F.SESSION), disk, calls };
}

test('confirmation du serveur : référence affichée, seules les informations prévues partent', async () => {
  const x = client(() => reply(200, { id: 'abcdef12-0000-4000-8000-000000000000' }));
  const r = await F.send(x.c, draft);
  assert.deepEqual([r.ok, r.ref], [true, 'ABCDEF12']); assert.equal(tr(r.text), 'Received by the server ✓ Reference ABCDEF12');
  assert.deepEqual(Object.keys(x.calls.at(-1).body).sort(), ['p_device', 'p_kind', 'p_message', 'p_mode', 'p_name', 'p_rating', 'p_shot', 'p_version']);
  assert.deepEqual([...x.disk.keys()], ['luma-report-session'], 'le classement entre amis n’est pas touché');
});

test('sans confirmation, jamais « reçu »', async () => {
  const cases = {
    'réponse vide': () => reply(200, ''), 'réponse sans référence': () => reply(200, { ok: true }), 'page HTML': () => reply(200, '<html>portail Wi-Fi</html>'),
    'référence invalide': () => reply(200, { id: 'oui' }), 'panne serveur': () => reply(503, {}), 'réseau coupé': () => { throw new Error('hors ligne'); },
    'limite': () => reply(400, { message: 'trop_de_signalements' }), 'base absente': () => reply(404, { code: 'PGRST202' }), 'aucune réponse': () => new Promise(() => {}),
  };
  for (const [name, answer] of Object.entries(cases)) {
    const r = await F.send(client(answer).c, draft, 50);
    assert.equal(r.ok, false, name); assert.ok(!/Bien reçu|✓/.test(r.text), name); assert.notEqual(tr(r.text), r.text, 'traduit : ' + name);
  }
  assert.equal((await F.send(client(cases['base absente']).c, draft)).text, F.MESSAGES.absent);
  assert.equal((await F.send(client(cases.limite).c, draft)).text, F.MESSAGES.trop_de_signalements);
  const off = client(null, false), r = await F.send(off.c, draft);
  assert.deepEqual([r.ok, r.code, off.calls.length], [false, 'absent', 0], 'non configuré : aucune requête');
});

test('contrôle avant envoi', () => {
  assert.ok(F.problem({ kind: 'bug', message: '  ok ' })); assert.equal(F.problem(draft), null);
  assert.ok(F.problem({ kind: 'note', rating: 0, message: 'super jeu' })); assert.equal(F.problem({ kind: 'note', rating: 5, message: '' }), null);
});
