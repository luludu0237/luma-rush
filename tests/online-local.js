// Parcours « jouer avec ses amis » de bout en bout : le vrai client (js/online.js) contre les vraies fonctions SQL,
// sur un PostgreSQL jetable (Docker). Ne contacte jamais Supabase. Lancer : node tests/online-local.js
// Seul le transport HTTP de Supabase est imité. Nécessite le dossier local supabase/ et l'image postgres:17-alpine.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const Net = require('../js/online.js');
const SUPA = path.join(__dirname, '..', 'supabase');
if (!fs.existsSync(SUPA)) { console.log('Ignoré : dossier supabase/ absent.'); process.exit(0); }

const NAME = 'lumarush-e2e-' + process.pid;
const psql = (sql, extra = []) => spawnSync('docker', ['exec', '-i', NAME, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t', ...extra], { input: sql, encoding: 'utf8' });
const q = v => { if (v == null) return 'null'; if (typeof v === 'number' || typeof v === 'boolean') return String(v); if (typeof v === 'object') v = JSON.stringify(v); const tag = '$x' + crypto.randomBytes(6).toString('hex') + '$'; return tag + v + tag; };
const ARGS = ['p_name', 'p_avatar', 'p_code', 'p_group', 'p_user', 'p_mode', 'p_ticket', 'p_score', 'p_dist', 'p_wave', 'p_kills', 'p_visible', 'p_page', 'p_type', 'p_data'];

let offline = false;
async function fakeFetch(url, o) {
  if (offline) throw new Error('réseau coupé');
  const u = new URL(url), body = JSON.parse(o.body || '{}'), reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) });
  const session = id => reply(200, { access_token: 'tok:' + id, refresh_token: 'ref:' + id, expires_in: 3600 });
  if (u.pathname === '/auth/v1/signup') { const id = crypto.randomUUID(); assert.equal(psql(`insert into auth.users values ('${id}')`).status, 0); return session(id); }
  if (u.pathname === '/auth/v1/token') return session(body.refresh_token.slice(4));
  const fn = u.pathname.replace('/rest/v1/rpc/', '');
  assert.match(fn, /^lr_[a-z_]+$/);
  const id = (o.headers.Authorization || '').replace('Bearer tok:', '');
  const args = Object.entries(body).map(([k, v]) => { assert.ok(ARGS.includes(k), k); return `${k} := ${q(v)}`; }).join(', ');
  const r = psql(`set role authenticated;\nselect set_config('request.jwt.claims', '{"sub":"${id}"}', false) \\g /dev/null\nselect to_json(public.${fn}(${args}));`.replace(`select to_json(public.${fn}(${args}));`, /leave_group|set_profile|remove_member/.test(fn) ? `select public.${fn}(${args}) \\g /dev/null` : `select to_json(public.${fn}(${args}));`));
  if (r.status !== 0) { const m = /ERROR:\s+(.*)/.exec(r.stderr); return reply(400, { message: m ? m[1].trim() : r.stderr }); }
  const out = r.stdout.trim();
  return reply(200, out ? JSON.parse(out) : undefined);
}

const player = () => {
  const disk = new Map(), store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) };
  return Net.makeClient({ supabaseUrl: 'http://localhost:1', supabaseKey: 'sb_publishable_testlocal0000' }, fakeFetch, store);
};
const step = label => console.log('  ✓ ' + label);

if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : Docker n’est pas lancé.'); process.exit(2); }

(async () => {
  execFileSync('docker', ['run', '-d', '--rm', '--pull', 'never', '--name', NAME, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
  try {
    let ready = false;
    for (let i = 0; i < 80 && !ready; i++) { ready = psql('select 1').status === 0; if (!ready) await new Promise(r => setTimeout(r, 500)); }
    assert.ok(ready, 'base de test indisponible');
    const files = ['tests/stub_supabase.sql', ...fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => 'migrations/' + f)];
    const init = psql(files.map(f => fs.readFileSync(path.join(SUPA, f), 'utf8')).join('\n'));
    assert.equal(init.status, 0, init.stderr);

    const ana = player(), bo = player();
    assert.ok(ana.configured && !ana.session(), 'aucun compte avant la première action');
    for (const [c, name] of [[ana, 'Anaïs'], [bo, 'L’Éclair_2']]) await c.rpc('lr_set_profile', { p_name: name, p_avatar: 'luma' });
    step('deux comptes invités et profils (accents, apostrophe, tiret bas)');
    const gid = await ana.rpc('lr_create_group', { p_name: 'Les Rushers' });
    const [group] = await ana.rpc('lr_my_groups');
    assert.equal(group.id, gid); assert.match(group.code, /^[A-Z2-9]{10}$/); assert.equal(group.owner, true);
    step('groupe créé, code d’invitation reçu');
    const spaced = group.code.slice(0, 5).toLowerCase() + ' - ' + group.code.slice(5);
    assert.equal((await bo.rpc('lr_join_group', { p_code: spaced })).id, gid);
    assert.equal((await bo.rpc('lr_join_group', { p_code: 'ZZZZZZZZZZ' })).error, 'code_invalide');
    step('l’ami rejoint (code recopié avec espaces et minuscules) ; un faux code est refusé');

    // Ce que fait le jeu pour chaque partie : ticket au début, score mis en file puis envoyé.
    const game = async (c, mode, s) => { const t = await c.rpc('lr_start_game', { p_mode: mode }); psql(`update luma.tickets set started_at = now() - interval '90 seconds' where id = '${t}'`); c.queue({ p_ticket: t, p_score: s.score, p_dist: s.dist || 0, p_wave: s.wave || 0, p_kills: s.kills || 0 }); return c.flush(); };
    assert.deepEqual((await game(bo, 'battle', { score: 12000, wave: 6, kills: 40 })).map(r => r.best), [true]);
    assert.deepEqual((await game(ana, 'run', { score: 8000, dist: 700 })).map(r => r.best), [true]);
    let rows = await ana.rpc('lr_board', { p_group: gid });
    assert.equal(rows.length, 2); assert.equal(Net.rank(rows, 'battle')[0].name, 'L’Éclair_2'); assert.equal(Net.rank(rows, 'run')[0].name, 'Anaïs');
    step('les scores BATTLE et RUN de chacun apparaissent dans le classement de l’autre');

    const t = await bo.rpc('lr_start_game', { p_mode: 'battle' }); psql(`update luma.tickets set started_at = now() - interval '90 seconds' where id = '${t}'`);
    bo.queue({ p_ticket: t, p_score: 15000, p_dist: 0, p_wave: 8, p_kills: 55 });
    offline = true; assert.deepEqual(await bo.flush(), []); assert.equal(bo.waiting(), 1);
    await assert.rejects(bo.rpc('lr_board', { p_group: gid }), e => e.code === 'reseau'); assert.ok(bo.session(), 'la panne ne déconnecte pas');
    offline = false; assert.deepEqual((await bo.flush()).map(r => r.best), [true]); assert.equal(bo.waiting(), 0);
    step('coupure réseau : score gardé puis envoyé au retour, identité conservée');
    await bo.rpc('lr_leave_group', { p_group: gid });
    await assert.rejects(bo.rpc('lr_board', { p_group: gid }), e => e.code === 'pas_membre');
    step('départ du groupe : accès retiré');
    // Classement général (migration 20261201000000) : inscrit par défaut (4.1), retrait possible ; scores vérifiés par le serveur.
    assert.equal((await Net.world.board(ana, 'battle')).rows.length, 1, 'inscrit par défaut, sans rien demander');
    assert.equal((await Net.world.board(ana, 'battle')).visible, true);
    let wb = await Net.world.board(ana, 'battle');
    assert.deepEqual(wb.rows.map(r => [r.rank, r.name, r.wave]), [[1, 'L’Éclair_2', 8]]); assert.equal(wb.me, null, 'Anaïs n’a pas de score BATTLE');
    assert.deepEqual((await Net.world.board(ana, 'run')).me.rank, 1);
    // Score falsifié : vague 60 en 2 secondes de partie. Le serveur le refuse ; le classement ne bouge pas.
    const tf = await ana.rpc('lr_start_game', { p_mode: 'battle' }); psql(`update luma.tickets set started_at = now() - interval '2 seconds' where id = '${tf}'`);
    ana.queue({ p_ticket: tf, p_score: 999999, p_dist: 0, p_wave: 60, p_kills: 900 }); await ana.flush();
    wb = await Net.world.board(bo, 'battle');
    assert.deepEqual(wb.rows.map(r => r.name), ['L’Éclair_2'], 'score impossible refusé par le serveur'); assert.equal(wb.me.rank, 1);
    await Net.world.optin(bo, false);
    assert.equal((await Net.world.board(ana, 'battle')).rows.length, 0, 'retrait immédiat');
    step('classement général : inscrit par défaut, ordre et position, score falsifié refusé, retrait immédiat');
    // Salles de coop EN LIGNE (migration 20261201000100) : le vrai client de salle contre les vraies fonctions SQL.
    const Co = require('../js/coop.js');
    const hostRoom = await Co.roomOnline(ana).create(), guestRoom = await Co.roomOnline(bo).join(hostRoom.code.toLowerCase());
    assert.equal(guestRoom.id, 'i'); assert.deepEqual((await hostRoom.poll()).messages, [{ type: 'arrivee', data: null }]);
    await hostRoom.send('offre', { sdp: 'v=0' });
    assert.deepEqual((await guestRoom.poll()).messages, [{ type: 'offre', data: { sdp: 'v=0' } }]);
    await guestRoom.rejoin(hostRoom.code); assert.equal((await hostRoom.poll()).messages[0].type, 'arrivee', 'retour de l’ami signalé');
    await hostRoom.close(); await assert.rejects(guestRoom.poll(), e => e.code === 'salle_introuvable');
    step('salles de coop en ligne : créer, rejoindre, échanger, revenir, fermer (même interface que la salle locale)');
    console.log('Parcours « jouer avec ses amis » : SUCCÈS (base locale jetable)');
  } finally { spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); }
})().catch(e => { console.error(e); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); process.exit(1); });
