// 4.8 : classement mondial — appels au serveur, sauvegardes, rubrique NOUVEAUTÉS, entrée du menu.
'use strict';
const { test: t } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { L } = require('./helpers.js');
const O = require('../js/online.js');
const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const store = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const CFG = { supabaseUrl: 'https://exemple.supabase.co', supabaseKey: 'sb_publishable_testlocal0000' };

t('le client lit le classement mondial et envoie le choix du joueur, avec son jeton (jamais sans compte invité)', async () => {
  const calls = [];
  const fetchFn = async (url, o) => {
    calls.push({ url, body: JSON.parse(o.body), auth: o.headers.Authorization });
    const out = url.includes('/auth/v1/signup') ? { access_token: 'tok', refresh_token: 'ref', expires_in: 3600 } : url.endsWith('lr_world_board') ? { total: 0, rows: [], me: null, visible: true } : null;
    return { ok: true, status: 200, text: async () => (out ? JSON.stringify(out) : '') };
  };
  const c = O.makeClient(CFG, fetchFn, store());
  const r = await O.world.board(c, 'battle', 2);
  assert.equal(r.total, 0);
  await O.world.optin(c, 0);
  assert.equal(calls[0].url, CFG.supabaseUrl + '/auth/v1/signup');
  assert.deepEqual(calls.slice(1).map(x => [x.url.split('/rpc/')[1], JSON.stringify(x.body), x.auth]),
    [['lr_world_board', '{"p_mode":"battle","p_page":2}', 'Bearer tok'], ['lr_world_optin', '{"p_visible":false}', 'Bearer tok']]);
});

t('serveur sans classement mondial (migration absente) : erreur reconnue, jamais présentée comme un classement vide', async () => {
  const fetchFn = async url => url.includes('signup')
    ? { ok: true, status: 200, text: async () => JSON.stringify({ access_token: 't', refresh_token: 'r', expires_in: 3600 }) }
    : { ok: false, status: 404, text: async () => JSON.stringify({ code: 'PGRST202', message: 'Could not find the function' }) };
  await assert.rejects(O.world.board(O.makeClient(CFG, fetchFn, store()), 'run'), e => e.code === 'base_absente');
  const down = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(O.world.board(O.makeClient(CFG, down, store()), 'run'), e => e.code === 'reseau');
});

t('sauvegardes : choix du classement gardé, inscrit par défaut, ancienne sauvegarde sans ce réglage intacte', () => {
  const old = L.freshSave(); delete old.opts.worldVisible; delete old.opts.worldPending; old.coins = 4321; old.best = 98765;
  const s = L.sanitize(JSON.parse(JSON.stringify(old)));
  assert.equal(s.opts.worldVisible, true); assert.equal(s.opts.worldPending, false); assert.equal(s.coins, 4321); assert.equal(s.best, 98765);
  const out = L.freshSave(); out.opts.worldVisible = false; out.opts.worldPending = true;
  const k = L.sanitize(JSON.parse(JSON.stringify(out)));
  assert.equal(k.opts.worldVisible, false, 'un retrait n’est jamais annulé par une mise à jour'); assert.equal(k.opts.worldPending, true, 'retrait encore à envoyer : gardé');
});

t('NOUVEAUTÉS 4.8 : Roi du Néant, mode Extrême, atouts et classement mondial, version et cache changés, la coop en ligne toujours pas annoncée', () => {
  assert.equal(L.VERSION, '4.9.1'); assert.equal(L.NEWS_ID, '4.9-confins'); assert.match(L.NEWS_GROUPS[0], /^Version 4\.9 — /); // 4.9 : version locale exacte
  const g48 = L.NEWS_GROUPS.findIndex(g => /^Version 4\.8 — .*classement mondial$/.test(g)); assert.ok(g48 >= 0); assert.match(L.NEWS_GROUPS[g48 + 1], /^Version 4\.7/);
  const g0 = L.NEWS.filter(n => n.g === g48).map(n => n.title + ' ' + n.text).join(' ');
  for (const w of [/CLASSEMENTS/, /MONDIAL/, /RUN/, /BATTLE/, /Apparaître dans le classement/, /vérifiés par le serveur/, /Roi du Néant/, /vagues 101 à 150/, /atouts/, /réanimation/i]) assert.match(g0, w);
  assert.ok(L.NEWS.every(n => n.g >= 0 && n.g < L.NEWS_GROUPS.length));
  assert.ok(!/coop en ligne|entre deux réseaux/i.test(L.NEWS.map(n => n.title + n.text).join(' ')));
  assert.ok(read('sw.js').includes(`const VERSION = 'luma-rush-${L.VERSION.replace(/\.0$/, '')}'`));
  assert.ok(!/\?v=4\.7"/.test(read('index.html')), 'aucun fichier resté en 4.7');
});

t('menu : une seule entrée CLASSEMENTS (mondial, entre amis, appareil en onglets), réglage de participation présent', () => {
  const html = read('index.html');
  assert.match(html, /<button id="worldBtn" class="nav-world">[\s\S]*?CLASSEMENTS<\/button>/);
  assert.ok(!html.includes('data-go="board"') && !html.includes('id="groupBoardBtn"') && !html.includes('id="worldChk"'), '4.9 : plus de doublons vers les classements');
  for (const id of ['worldModes', 'worldMe', 'worldStatus', 'worldList', 'worldPrev', 'worldNext', 'worldPage', 'worldRefresh', 'worldOpt', 'onlineBox']) assert.ok(html.includes(`id="${id}"`), id);
  const ui = read('js/ui.js');
  assert.match(ui, /\[\['world', 'MONDIAL'\], \['online', 'ENTRE AMIS'\], \['local', 'CET APPAREIL'\]\]/);
  assert.match(ui, /\$\('worldBtn'\)\.onclick = \(\) => \{ boardView = 'world'; go\('board'\); \}/);
  assert.match(ui, /D\.safeName\(row\.name, 'Joueur'\)/, 'pseudos venus du serveur filtrés à l’affichage');
});

t('sécurité : migration additive, aucune table ouverte, fonctions réservées aux joueurs connectés, aucun identifiant renvoyé aux joueurs', () => {
  const sql = read('supabase/migrations/20261201000000_classement_general.sql');
  assert.ok(!/\b(drop|truncate|delete from|alter table luma\.scores|alter table luma\.players)\b/i.test(sql), 'rien n’est supprimé ni modifié');
  assert.match(sql, /revoke all on luma\.world_opt from public, anon, authenticated/);
  assert.match(sql, /grant execute on function %s to authenticated/); assert.ok(!/grant[^;]*\banon\b/i.test(sql.replace(/revoke[^;]*;/g, '')));
  assert.equal((sql.match(/security definer set search_path = ''/g) || []).length, 4, '4 fonctions publiques, search_path figé');
  const board = sql.slice(sql.indexOf('public.lr_world_board'), sql.indexOf('public.lr_world_admin'));
  assert.ok(!/'id'|user_id', /.test(board.split("json_build_object('rank'")[1].split(')')[0]), 'aucun identifiant de joueur dans une ligne');
  assert.match(sql.slice(sql.indexOf('public.lr_world_admin')), /perform luma\.owner\(\)/);
});
