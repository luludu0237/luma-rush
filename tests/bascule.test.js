'use strict';
// Bascule vers une nouvelle base Supabase : un joueur garde son identité (pas de nouveau compte invité) si ses comptes ont été transférés.
const test = require('node:test');
const assert = require('node:assert');
const Net = require('../js/online.js');

const KEY = 'sb_publishable_testlocal0000', OLD = 'https://ancienne.supabase.co', NEW = 'https://nouvelle.supabase.co';
function setup(cfg, { refuse = false, down = false, data: given } = {}) {
  const data = given || new Map(), store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  // Session enregistrée par le jeu sur l'ancienne base, jeton d'accès encore « valide » pour l'appareil.
  if (!given) data.set('luma-online-session', JSON.stringify({ url: OLD, access_token: 'acces-ancien', refresh_token: 'jeton-ancien', expires_at: Date.now() + 3600e3 }));
  const calls = [];
  const fake = async (url, o) => {
    const body = JSON.parse(o.body || '{}'); calls.push({ url, body, auth: o.headers.Authorization });
    if (down) throw new TypeError('Failed to fetch'); // panne réseau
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

test('panne réseau pendant la bascule : la session de l’ancienne base est gardée, aucun nouveau compte, reprise au retour du réseau', async () => {
  const net = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD }, { down: true });
  await assert.rejects(net.c.rpc('lr_world_board', { p_mode: 'battle' }), e => e.code === 'reseau');
  assert.strictEqual(JSON.parse(net.data.get('luma-online-session')).refresh_token, 'jeton-ancien');
  const back = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD }, { data: net.data });
  await back.c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(!back.calls.some(x => x.url.includes('/signup')) && back.calls.some(x => x.body.refresh_token === 'jeton-ancien'));
});

test('session étrangère (autre projet) : jamais envoyée, nouveau compte sur la bonne base', async () => {
  const data = new Map([['luma-online-session', JSON.stringify({ url: 'https://autre.supabase.co', access_token: 'acces-etranger', refresh_token: 'jeton-etranger', expires_at: Date.now() + 3600e3 })]]);
  const { c, calls } = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD }, { data });
  await c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(calls.every(x => x.url.startsWith(NEW) && x.auth !== 'Bearer acces-etranger' && x.body.refresh_token !== 'jeton-etranger'));
  assert.ok(calls.some(x => x.url.includes('/signup')));
});

test('retour arrière : configuration remise sur l’ancienne base → le joueur retrouve sa session d’origine (pas de nouveau compte)', async () => {
  const go = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD });
  await go.c.rpc('lr_world_board', { p_mode: 'battle' }); // bascule faite
  const back = setup({ supabaseUrl: OLD }, { data: go.data }); // ancienne configuration remise
  await back.c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(!back.calls.some(x => x.url.includes('/signup')), 'aucun nouveau compte');
  assert.ok(back.calls.every(x => x.url.startsWith(OLD)) && back.calls.some(x => x.auth === 'Bearer acces-ancien'), 'session d’origine sur l’ancienne base');
  const again = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD }, { data: go.data }); // et nouvelle bascule ensuite
  await again.c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.ok(!again.calls.some(x => x.url.includes('/signup')) && again.calls.some(x => x.auth === 'Bearer acces-repris'), 'session de la nouvelle base retrouvée');
});

test('session gardée mais refusée : effacée une seule fois, puis nouveau compte (aucune boucle)', async () => {
  const go = setup({ supabaseUrl: NEW, previousSupabaseUrl: OLD });
  await go.c.rpc('lr_world_board', { p_mode: 'battle' });
  const k = 'luma-online-session@' + OLD, kept = JSON.parse(go.data.get(k)); kept.expires_at = 0; go.data.set(k, JSON.stringify(kept)); // jeton d'accès expiré : rafraîchissement obligatoire
  const back = setup({ supabaseUrl: OLD }, { data: go.data, refuse: true });
  await assert.rejects(back.c.rpc('lr_world_board', { p_mode: 'battle' }), e => e.code === 'session_perdue');
  await back.c.rpc('lr_world_board', { p_mode: 'battle' });
  await back.c.rpc('lr_world_board', { p_mode: 'battle' });
  assert.strictEqual(back.calls.filter(x => x.url.includes('grant_type=refresh_token')).length, 1, 'un seul essai de la session refusée');
  assert.strictEqual(back.calls.filter(x => x.url.includes('/signup')).length, 1);
});
