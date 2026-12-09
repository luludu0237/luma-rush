// Récupération progressive de bout en bout, sans accès propriétaire à l'ancienne base. Deux PostgreSQL jetables (Docker) :
// « ancienne » = la production 4.7 (classement privé 3.0 seulement), « nouvelle » = les 7 migrations. Le vrai client (js/online.js)
// contre les vraies fonctions SQL, exécutées avec le rôle authenticated (droits et RLS réels). Seul le transport HTTP et le serveur
// Auth sont imités (jetons propres à chaque base, rotation des jetons de rafraîchissement). Ne contacte jamais Supabase.
// Lancer : node tests/recuperation-local.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const Net = require('../js/online.js'), R = Net.recovery;
const SUPA = path.join(__dirname, '..', 'supabase');
if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : Docker n’est pas lancé.'); process.exit(2); }

const OLD = 'http://localhost:7001', NEW = 'http://localhost:7002', KEY = 'sb_publishable_testlocal0000';
const DB = { [OLD]: 'lumarush-recup-ancienne-' + process.pid, [NEW]: 'lumarush-recup-nouvelle-' + process.pid };
const psql = (base, sql) => spawnSync('docker', ['exec', '-i', DB[base], 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t'], { input: sql, encoding: 'utf8' });
const val = (base, sql) => { const r = psql(base, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const q = v => { if (v == null) return 'null'; if (typeof v === 'number' || typeof v === 'boolean') return String(v); if (typeof v === 'object') v = JSON.stringify(v); const t = '$x' + crypto.randomBytes(6).toString('hex') + '$'; return t + v + t; };
const ARGS = ['p_name', 'p_avatar', 'p_code', 'p_group', 'p_old_user', 'p_groups', 'p_scores'];

// Serveur Auth imité : chaque base signe ses propres jetons ; un jeton de rafraîchissement ne sert qu'une fois (rotation).
const refresh = new Map(); // jeton → { base, uid }
const log = { signupOld: 0, oldTokenSentToNew: 0, calls: [] };
let setup = true;
const issue = (base, uid) => { const r = 'ref:' + crypto.randomUUID(); refresh.set(r, { base, uid }); return { access_token: `tok:${base}:${uid}`, refresh_token: r, expires_in: 3600 }; };
async function fakeFetch(url, o) {
  const u = new URL(url), base = u.origin, body = JSON.parse(o.body || '{}');
  const reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) });
  log.calls.push(base + u.pathname);
  if (u.pathname === '/auth/v1/signup') {
    if (base === OLD && !setup) { log.signupOld++; return reply(403, { message: 'interdit' }); }
    const id = crypto.randomUUID(); val(base, `insert into auth.users values ('${id}')`); return reply(200, issue(base, id));
  }
  if (u.pathname === '/auth/v1/token') {
    const t = refresh.get(body.refresh_token);
    if (!t || t.base !== base) return reply(400, { error_code: 'refresh_token_not_found' });
    refresh.delete(body.refresh_token); return reply(200, issue(base, t.uid));
  }
  const auth = (o.headers.Authorization || '').replace('Bearer ', '');
  if (base === NEW && auth.startsWith(`tok:${OLD}:`)) log.oldTokenSentToNew++;
  if (!auth.startsWith(`tok:${base}:`)) return reply(401, { message: 'JWT invalide' });
  const id = auth.slice(`tok:${base}:`.length), fn = u.pathname.replace('/rest/v1/rpc/', '');
  assert.match(fn, /^lr_[a-z_]+$/);
  const args = Object.entries(body).map(([k, v]) => { assert.ok(ARGS.includes(k), k); return `${k} := ${q(v)}${/p_groups|p_scores/.test(k) ? '::json' : ''}`; }).join(', ');
  const call = /set_profile|leave_group/.test(fn) ? `select public.${fn}(${args}) \\g /dev/null` : `select to_json(public.${fn}(${args}));`;
  const r = psql(base, `set role authenticated;\nselect set_config('request.jwt.claims', '{"sub":"${id}"}', false) \\g /dev/null\n${call}`);
  if (r.status !== 0) { const m = /ERROR:\s+(.*)/.exec(r.stderr); return reply(400, { message: m ? m[1].trim() : r.stderr }); }
  const out = r.stdout.trim(); return reply(200, out ? JSON.parse(out) : undefined);
}

// Un appareil : son stockage local, sa sauvegarde de jeu (jamais touchée), son client selon la configuration publiée.
const SAVE = JSON.stringify({ coins: 4321, chars: ['luma', 'kael'], best: 99999 });
function device(name) {
  const disk = new Map([['luma-rush-v2', SAVE]]), store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) };
  return { name, disk, store, v47: Net.makeClient({ supabaseUrl: OLD, supabaseKey: KEY }, fakeFetch, store) };
}
const CFG48 = { supabaseUrl: NEW, supabaseKey: KEY, recoverFrom: { supabaseUrl: OLD, supabaseKey: KEY } };
const cur = d => Net.makeClient(CFG48, fakeFetch, d.store);
const old = d => (R.prepare(d.store, OLD), Net.makeClient(Object.assign({}, R.source(CFG48), { noSignup: true }), fakeFetch, d.store, R.keyFor(OLD)));
// Ce que fait l'écran « Récupérer mes données » : lire (ancienne base), garder une copie locale, envoyer, vérifier.
async function collect(d) { const s = await R.collect(old(d)); R.write(d.store, s); return s; }
async function send(d) { const c = cur(d); await c.rpc('lr_set_profile', { p_name: d.name.padEnd(3, '_'), p_avatar: 'luma' }); const s = await R.send(c, R.read(d.store)); R.write(d.store, s); return s; }
const recover = async d => { await collect(d); return send(d); };
// Expiration réelle : jeton d'accès périmé sur l'appareil + jeton de rafraîchissement inconnu du serveur.
const expire = (d, uid) => { for (const k of ['luma-online-session', R.keyFor(OLD)]) { const v = JSON.parse(d.store.getItem(k)); if (v && v.url === OLD) d.store.setItem(k, JSON.stringify(Object.assign(v, { expires_at: 0 }))); }
  refresh.forEach((t, k) => { if (t.base === OLD && (!uid || t.uid === uid)) refresh.delete(k); }); };
const step = label => console.log('  ✓ ' + label);
const OLD_SUM = "select md5(string_agg(t, '|' order by t)) from (select 'p' || user_id || name || avatar t from luma.players union all select 'g' || id || name || code || owner from luma.groups union all select 'm' || group_id || user_id from luma.members union all select 's' || user_id || mode || score || dist || wave || kills from luma.scores union all select 'u' || id from auth.users) x";

(async () => {
  for (const n of Object.values(DB)) execFileSync('docker', ['run', '-d', '--rm', '--pull', 'never', '--name', n, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
  try {
    for (const b of [OLD, NEW]) { let ok = false; for (let i = 0; i < 80 && !ok; i++) { ok = psql(b, 'select 1').status === 0; if (!ok) await new Promise(r => setTimeout(r, 500)); } assert.ok(ok, 'base indisponible'); }
    const read = f => fs.readFileSync(path.join(SUPA, f), 'utf8');
    val(OLD, read('tests/stub_supabase.sql') + read('migrations/20261126000000_classement_prive.sql')); // production 4.7 (3.0)
    const all = fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => 'migrations/' + f);
    val(NEW, read('tests/stub_supabase.sql') + all.map(read).join('\n'));
    step(`ancienne base = classement privé seul ; nouvelle base = ${all.length} migrations`);

    // ── Ancienne base, telle que la 4.7 l'a remplie : vrais appels du client 4.7.
    const [ana, bo, cy, dee, eve, fay1, fay2, gus] = ['Ana', 'Bo', 'Cyrielle', 'Dee', 'Eve', 'Fay', 'Fay', 'Gus'].map(device);
    for (const d of [ana, bo, cy, dee, eve, fay1, fay2]) await d.v47.rpc('lr_set_profile', { p_name: d.name.padEnd(3, '_'), p_avatar: 'nova' });
    const g1 = await ana.v47.rpc('lr_create_group', { p_name: 'Les Rushers' }), g2 = await cy.v47.rpc('lr_create_group', { p_name: 'Duo Cy' });
    const [{ code: c1 }] = await ana.v47.rpc('lr_my_groups'), [{ code: c2 }] = await cy.v47.rpc('lr_my_groups');
    for (const d of [bo, cy, fay1, fay2, eve]) assert.ok(!(await d.v47.rpc('lr_join_group', { p_code: c1 })).error);
    assert.ok(!(await ana.v47.rpc('lr_join_group', { p_code: c2 })).error);
    const uid = d => JSON.parse(d.store.getItem('luma-online-session')).access_token.split(':').pop();
    for (const [d, run, wave] of [[ana, 50000, 31], [bo, 42000, 12], [cy, 61000, 44], [fay1, 9000, 7], [fay2, 9500, 8], [eve, 1000, 2]])
      val(OLD, `insert into luma.scores(user_id, mode, score, dist, wave, kills) values ('${uid(d)}', 'run', ${run}, 800, 0, 0), ('${uid(d)}', 'battle', ${run * 2}, 0, ${wave}, 90)`);
    expire(eve, uid(eve)); // Eve : session expirée
    setup = false;
    const before = val(OLD, OLD_SUM);
    step('7 anciens joueurs 4.7 : 2 groupes (codes ' + c1.slice(0, 3) + '…, ' + c2.slice(0, 3) + '…), scores, Fay sur 2 appareils, session d’Eve expirée');

    // ── Bascule : la 4.8 vise la nouvelle base, avec l'ancienne comme source de récupération.
    assert.ok(R.available(CFG48, ana.store) && !R.available(CFG48, gus.store), 'proposé seulement avec une ancienne session');
    assert.ok(!R.available(Object.assign({}, CFG48, { previousSupabaseUrl: OLD }), bo.store), 'jamais avec la reprise de comptes importés');
    assert.equal(ana.store.getItem('luma-online-session'), null, 'ancienne session rangée à part (jamais présentée à la nouvelle base)');
    step('« Récupérer mes données » proposé aux anciens joueurs seulement ; joueur sans session : rien');

    // Bo (simple membre) revient le premier : groupe recréé avec le MÊME code.
    let s = await recover(bo);
    assert.equal(s.results[g1].status, 'recree'); assert.equal(s.results[g1].code, c1); assert.ok(s.done && s.verified);
    assert.ok(!JSON.stringify(R.read(bo.store)).includes('refresh') && !JSON.stringify(R.read(bo.store)).includes('tok:'), 'copie locale sans jeton');
    assert.ok(!JSON.stringify(s).includes('Cyrielle') && !JSON.stringify(s).includes('61000'), 'aucune donnée d’un autre joueur gardée');
    step('Bo (membre) : groupe recréé avec le même code, vérifié ; copie locale sans jeton ni donnée des autres');
    // Ana a DÉJÀ un compte sur la nouvelle base (elle a joué en 4.8 avant de récupérer).
    await cur(ana).rpc('lr_set_profile', { p_name: 'Ana', p_avatar: 'luma' });
    const anaNew = JSON.parse(ana.store.getItem('luma-online-session')).access_token;
    s = await recover(ana);
    assert.equal(s.results[g1].status, 'rejoint_createur'); assert.equal(s.results[g2].status, 'recree');
    assert.equal(JSON.parse(ana.store.getItem('luma-online-session')).access_token, anaNew, 'compte existant réutilisé');
    s = await recover(cy);
    assert.equal(s.results[g2].status, 'rejoint_createur'); assert.equal(s.results[g1].status, 'rejoint');
    step('Ana (créatrice, compte 4.8 déjà présent) et Cyrielle reprennent chacune la main sur leur groupe');

    // Dee : ancien joueur sans groupe → rien à reprendre, terminé proprement, aucun appel d'écriture inutile.
    s = await recover(dee);
    assert.ok(s.done && s.empty && s.groups.length === 0 && !R.available(CFG48, dee.store));
    step('Dee (ancien joueur sans groupe) : rien à reprendre, terminé, plus proposé');
    // Fay, appareil 1 : lecture puis interruption (fermeture du jeu) ; l'ancienne base devient injoignable ; reprise depuis la copie locale.
    await collect(fay1);
    for (const d of [ana, bo, cy, dee, fay1, fay2]) expire(d); // plus aucune session valable sur l'ancienne base
    assert.ok(R.available(CFG48, fay1.store), 'récupération commencée : toujours proposée');
    s = await send(fay1); assert.equal(s.results[g1].status, 'rejoint');
    s = await send(fay1); assert.equal(s.results[g1].status, 'deja');
    assert.ok(!R.available(CFG48, fay1.store), 'terminée : plus proposée');
    step('Fay : interruption après la lecture, reprise depuis la copie locale sans l’ancienne base ; relance sans doublon');
    // Fay, appareil 2 (autre identité 4.7) : session devenue invalide → message clair, rien de créé nulle part.
    await assert.rejects(collect(fay2), e => e.code === 'session_perdue');
    await assert.rejects(collect(eve), e => e.code === 'session_perdue');
    assert.equal(log.signupOld, 0, 'aucun compte créé sur l’ancienne base');
    step('Eve (session expirée) et Fay appareil 2 : « ancienne connexion plus valable », aucun compte créé sur l’ancienne base');
    // Relance complète d'Ana : aucun doublon.
    await send(ana);
    assert.equal(val(NEW, `select count(*) from luma.groups where code in ('${c1}', '${c2}')`), '2');
    assert.equal(val(NEW, "select count(*) from luma.legacy_groups"), '2');
    assert.equal(val(NEW, `select string_agg(p.name, ',' order by p.name) from luma.members m join luma.players p using (user_id) join luma.groups g on g.id = m.group_id where g.code = '${c1}'`), 'Ana,Bo_,Cyrielle,Fay');
    assert.equal(val(NEW, `select string_agg(p.name, ',' order by p.name) from luma.groups g join luma.players p on p.user_id = g.owner where g.code in ('${c1}', '${c2}')`), 'Ana,Cyrielle');
    step('nouvelle base : 2 groupes, mêmes codes, mêmes créateurs ; membres revenus : Ana, Bo, Cyrielle, Fay (Eve et Fay 2 : session expirée)');

    // Classement : anciens scores visibles à part, aucun mêlé aux scores vérifiés.
    const board = await cur(bo).rpc('lr_board', { p_group: (await cur(bo).rpc('lr_my_groups')).find(g => g.code === c1).id });
    const cyRow = board.find(r => r.name === 'Cyrielle');
    assert.equal(cyRow.ancien.run.score, 61000); assert.equal(cyRow.ancien.battle.wave, 44); assert.equal(cyRow.run, null);
    assert.equal(val(NEW, 'select count(*) from luma.scores'), '0', 'aucun ancien score parmi les scores vérifiés');
    step('classement : anciens records affichés « non vérifiés », séparés des scores validés (0 mélangé)');

    // Sécurité : RLS et fuites.
    await assert.rejects(cur(dee).rpc('lr_board', { p_group: board[0] && (await cur(bo).rpc('lr_my_groups'))[0].id }), e => /pas_membre/.test(e.message) || e.code === 'pas_membre');
    assert.notEqual(psql(NEW, "set role authenticated; select * from luma.legacy_scores").status, 0, 'table de reprise fermée');
    assert.equal(log.oldTokenSentToNew, 0, 'aucun jeton de l’ancienne base envoyé à la nouvelle');
    assert.equal(val(OLD, OLD_SUM), before, 'ancienne base inchangée');
    for (const d of [ana, bo, cy, dee, eve, fay1, fay2, gus]) assert.equal(d.store.getItem('luma-rush-v2'), SAVE, d.name + ' : sauvegarde de jeu intacte');
    step('RLS : non-membre refusé, tables fermées ; aucun jeton ancien envoyé ; ancienne base identique ; 8 sauvegardes de jeu intactes');

    // Retour arrière de la migration : les groupes restent, les anciens scores et le journal disparaissent, le classement marche.
    val(NEW, read('retour-arriere/6-recuperation.sql'));
    assert.equal(val(NEW, `select count(*) from luma.members m join luma.groups g on g.id = m.group_id where g.code = '${c1}'`), '4');
    const after = await cur(bo).rpc('lr_board', { p_group: (await cur(bo).rpc('lr_my_groups')).find(g => g.code === c1).id });
    assert.ok(after.length === 4 && !('ancien' in after[0]));
    step('retour arrière : groupes et membres gardés, scores anciens retirés, classement fonctionnel');
    console.log('Récupération progressive (local, deux bases) : SUCCÈS');
  } finally {
    for (const n of Object.values(DB)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' });
  }
})().catch(e => { console.error('ÉCHEC :', e.message || e); for (const n of Object.values(DB)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' }); process.exit(1); });
