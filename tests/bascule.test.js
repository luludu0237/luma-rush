'use strict';
// Bascule vers une nouvelle base Supabase : un joueur garde son identité (pas de nouveau compte invité) si ses comptes ont été transférés.
const test = require('node:test');
const assert = require('node:assert');
const Net = require('../js/online.js');

const KEY = 'sb_publishable_testlocal0000', OLD = 'https://ancienne.supabase.co', NEW = 'https://nouvelle.supabase.co';
function setup(cfg, { refuse = false } = {}) {
  const data = new Map(), store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  // Session enregistrée par le jeu sur l'ancienne base, jeton d'accès encore « valide » pour l'appareil.
  data.set('luma-online-session', JSON.stringify({ url: OLD, access_token: 'acces-ancien', refresh_token: 'jeton-ancien', expires_at: Date.now() + 3600e3 }));
  const calls = [];
  const fake = async (url, o) => {
    const body = JSON.parse(o.body || '{}'); calls.push({ url, body, auth: o.headers.Authorization });
    const reply = (status, d) => ({ ok: status < 300, status, text: async () => JSON.stringify(d) });
    if (url.includes('/signup')) return reply(200, { access_token: 'acces-nouveau-compte', refresh_token: 'r-neuf', expires_in: 3600 });
    if (url.includes('grant_type=refresh_token')) return refuse ? reply(400, { error_code: 'refresh_token_not_found' }) : reply(200, { access_token: 'acces-repris', refresh_token: 'jeton-repris', expires_in: 3600 });
    return reply(200, { ok: true });
  };
  return { c: Net.makeClient(Object.assign({ supabaseKey: KEY }, cfg), fake, store), calls, data };
}

test('bascule : la session de l’ancienne base est reprise sur la nouvelle (même joueur, aucun nouveau compte)', async () => {
  const { c, calls, data } = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD });
  await c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(!calls.some(x => x.url.includes('/signup')), 'aucun nouveau compte invité');
  const ref = calls.find(x => x.url.includes('grant_type=refresh_token'));
  assert.ok(ref && ref.url.startsWith(NEW) && ref.body.refresh_token === 'jeton-ancien', 'jeton de l’ancienne base rafraîchi sur la NOUVELLE');
  assert.ok(!calls.some(x => x.url.startsWith(OLD)), 'plus aucun appel à l’ancienne base');
  assert.ok(!calls.some(x => x.auth === 'Bearer acces-ancien'), 'le jeton d’accès de l’ancienne base n’est jamais envoyé à la nouvelle');
  const s = JSON.parse(data.get('luma-online-session'));
  assert.deepStrictEqual([s.url, s.refresh_token], [NEW, 'jeton-repris']);
});

test('bascule : jeton non transféré → comportement actuel (session effacée, nouveau compte au prochain appel)', async () => {
  const { c, calls } = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD }, { refuse: true });
  await assert.rejects(c.rpc('lr_world_board', { p_mode: 'battle' }), e => e.code === 'session_perdue');
  await c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.strictEqual(calls.filter(x => x.url.includes('/signup')).length, 1);
});

test('sans bascule configurée : rien ne change (une session d’une autre base est ignorée)', async () => {
  const { c, calls } = setup({ supabaseUrl: NEW });
  await c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(calls.some(x => x.url.includes('/signup')) && !calls.some(x => x.url.includes('grant_type=refresh_token')));
});

test('même base : la session est utilisée telle quelle, sans rafraîchissement inutile', async () => {
  const { c, calls } = setup({ supabaseUrl: OLD, previousSupabaseUrl: OLD });
  await c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.deepStrictEqual(calls.map(x => x.auth), ['Bearer acces-ancien']);
});
