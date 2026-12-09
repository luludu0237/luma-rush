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
const log = { signupOld: 0, oldTokenSentToNew: 0, calls: [], oldPaths: new Set() };
let setup = true, oldMode = 'ok'; // oldMode : 'ok', 'reseau' (injoignable), '503' (en panne), '401' (clé refusée)
const issue = (base, uid) => { const r = 'ref:' + crypto.randomUUID(); refresh.set(r, { base, uid }); return { access_token: `tok:${base}:${uid}`, refresh_token: r, expires_in: 3600 }; };
async function fakeFetch(url, o) {
  const u = new URL(url), base = u.origin, body = JSON.parse(o.body || '{}');
  const reply = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) });
  log.calls.push(base + u.pathname);
  if (base === OLD && !setup) {
    log.oldPaths.add(u.pathname);
    if (oldMode === 'reseau') throw new TypeError('fetch failed');
    if (oldMode === '503') return reply(503, {});
    if (oldMode === '401') return reply(401, { message: 'Invalid API key' });
  }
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
// Empreinte de CHAQUE table (schémas luma et auth) et de chaque fonction existante (définition + droits).
const tables = b => val(b, "select string_agg(schemaname || '.' || tablename, ' ' order by 1) from pg_tables where schemaname in ('luma', 'auth')").split(' ');
const sums = (b, list) => Object.fromEntries((list || tables(b)).map(t => [t, val(b, `select count(*) || ':' || coalesce(md5(string_agg(x::text, '|' order by x::text)), '-') from ${t} x`)]));
const funcs = (b, skip) => val(b, `select count(*) || ':' || md5(string_agg(p.oid::regprocedure::text || pg_get_functiondef(p.oid) || coalesce(p.proacl::text, ''), '§' order by p.oid::regprocedure::text)) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'luma') and p.prokind = 'f' and p.proname not in ('lr_recover', ${skip.map(x => `'${x}'`).join(', ') || "''"})`);
const staleLocal = d => { const k = R.keyFor(OLD), v = JSON.parse(d.store.getItem(k)); d.store.setItem(k, JSON.stringify(Object.assign(v, { expires_at: 0 }))); };

(async () => {
  for (const n of Object.values(DB)) execFileSync('docker', ['run', '-d', '--rm', '--pull', 'never', '--name', n, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
  try {
    for (const b of [OLD, NEW]) { let ok = false; for (let i = 0; i < 80 && !ok; i++) { ok = psql(b, 'select 1').status === 0; if (!ok) await new Promise(r => setTimeout(r, 500)); } assert.ok(ok, 'base indisponible'); }
    const read = f => fs.readFileSync(path.join(SUPA, f), 'utf8');
    val(OLD, read('tests/stub_supabase.sql') + read('migrations/20261126000000_classement_prive.sql')); // production 4.7 (3.0)
    const MIG = 'migrations/20261210000000_recuperation.sql';
    const all = fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => 'migrations/' + f), prior = all.filter(f => f !== MIG);
    assert.equal(prior.length, all.length - 1);
    val(NEW, read('tests/stub_supabase.sql') + prior.map(read).join('\n'));
    // Nouvelle base déjà PEUPLÉE avant la migration : joueurs 4.8, groupe, scores validés, classement mondial, signalement.
    const z = [1, 2].map(i => { const disk = new Map(), store = { getItem: k => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: k => disk.delete(k) }; return Net.makeClient({ supabaseUrl: NEW, supabaseKey: KEY }, fakeFetch, store); });
    for (const [i, c] of z.entries()) await c.rpc('lr_set_profile', { p_name: 'Déjà_48_' + i, p_avatar: 'luma' });
    await z[0].rpc('lr_create_group', { p_name: 'Groupe 4.8' }); await z[1].rpc('lr_join_group', { p_code: (await z[0].rpc('lr_my_groups'))[0].code });
    val(NEW, `insert into luma.scores(user_id, mode, score, dist, wave, kills) select user_id, 'battle', 5000, 0, 9, 40 from luma.players;
      insert into luma.world_opt(user_id, visible, hidden) select user_id, true, false from luma.players;
      insert into luma.bad_codes(user_id) select user_id from luma.players limit 1;`);
    const pre = sums(NEW), preKeep = funcs(NEW, ['lr_board']), preAll = funcs(NEW, []);
    assert.ok(Object.values(pre).filter(v => !v.startsWith('0:')).length >= 6, 'base de départ réellement peuplée');
    val(NEW, read(MIG));
    assert.deepEqual(sums(NEW, Object.keys(pre)), pre, 'aucune donnée existante modifiée');
    assert.equal(funcs(NEW, ['lr_board']), preKeep, 'aucune autre fonction ni droit existant modifié');
    val(NEW, read(MIG)); // relance : idempotente
    assert.deepEqual(sums(NEW, Object.keys(pre)), pre); assert.equal(funcs(NEW, ['lr_board']), preKeep);
    assert.equal(val(NEW, "select has_function_privilege('anon', 'public.lr_board(uuid)', 'execute') or has_function_privilege('anon', 'public.lr_recover(uuid,json,json)', 'execute')"), 'f');
    assert.equal(val(NEW, "select has_function_privilege('authenticated', 'public.lr_board(uuid)', 'execute') and has_function_privilege('authenticated', 'public.lr_recover(uuid,json,json)', 'execute')"), 't');
    assert.deepEqual(tables(NEW).filter(t => !(t in pre)).sort(), ['luma.legacy_groups', 'luma.legacy_scores', 'luma.recoveries']);
    step(`migration sur une base peuplée : ${Object.keys(pre).length} tables existantes identiques (empreinte ligne à ligne), autres fonctions et droits identiques, relance sans effet, 3 tables ajoutées`);
    step(`ancienne base = classement privé seul ; nouvelle base = ${all.length} migrations`);

    // ── Ancienne base, telle que la 4.7 l'a remplie : vrais appels du client 4.7.
    const [ana, bo, cy, dee, eve, fay1, fay2, gus, hana] = ['Ana', 'Bo', 'Cyrielle', 'Dee', 'Eve', 'Fay', 'Fay', 'Gus', 'Hana'].map(device);
    for (const d of [ana, bo, cy, dee, eve, fay1, fay2, hana]) await d.v47.rpc('lr_set_profile', { p_name: d.name.padEnd(3, '_'), p_avatar: 'nova' });
    const g1 = await ana.v47.rpc('lr_create_group', { p_name: 'Les Rushers' }), g2 = await cy.v47.rpc('lr_create_group', { p_name: 'Duo Cy' });
    const [{ code: c1 }] = await ana.v47.rpc('lr_my_groups'), [{ code: c2 }] = await cy.v47.rpc('lr_my_groups');
    for (const d of [bo, cy, fay1, fay2, eve, hana]) assert.ok(!(await d.v47.rpc('lr_join_group', { p_code: c1 })).error);
    assert.ok(!(await ana.v47.rpc('lr_join_group', { p_code: c2 })).error);
    const uid = d => JSON.parse(d.store.getItem('luma-online-session')).access_token.split(':').pop();
    for (const [d, run, wave] of [[ana, 50000, 31], [bo, 42000, 12], [cy, 61000, 44], [fay1, 9000, 7], [fay2, 9500, 8], [eve, 1000, 2]])
      val(OLD, `insert into luma.scores(user_id, mode, score, dist, wave, kills) values ('${uid(d)}', 'run', ${run}, 800, 0, 0), ('${uid(d)}', 'battle', ${run * 2}, 0, ${wave}, 90)`);
    expire(eve, uid(eve)); // Eve : session expirée
    setup = false;
    const before = sums(OLD);
    assert.equal(val(OLD, "select string_agg(provolatile::text, '') from pg_proc where proname in ('lr_my_groups', 'lr_board')"), 'ss', 'fonctions lues : STABLE (aucune écriture possible)');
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

    // Restauration de js/config.js (configuration 4.7) APRÈS une récupération : Bo retrouve son identité d'origine, puis la 4.8 la sienne.
    const boNew = cur(bo).session().access_token, boOldId = JSON.parse(bo.store.getItem(R.keyFor(OLD))).access_token.split(':').pop();
    staleLocal(bo); // jeton à rafraîchir : chemin le plus exigeant
    const v47 = Net.makeClient({ supabaseUrl: OLD, supabaseKey: KEY }, fakeFetch, bo.store);
    assert.equal((await v47.rpc('lr_my_groups'))[0].code, c1); assert.equal(v47.session().access_token.split(':').pop(), boOldId);
    assert.ok((await cur(bo).rpc('lr_my_groups')).some(g => g.code === c1)); assert.equal(cur(bo).session().access_token.split(':')[2], boNew.split(':')[2]);
    step('config.js remis en 4.7 : Bo retrouve son identité et son groupe d’origine ; remis en 4.8 : sa nouvelle identité, sans rien perdre');

    // Ancienne base inaccessible (réseau coupé, panne 503, clé refusée 401) : message, session gardée, jeu en ligne normal sur la nouvelle base.
    R.prepare(hana.store, OLD); staleLocal(hana);
    for (const [m, code] of [['reseau', 'reseau'], ['503', 'reseau'], ['401', 'ancien_refus']]) {
      oldMode = m;
      await assert.rejects(collect(hana), e => e.code === code, m);
      assert.ok(JSON.parse(hana.store.getItem(R.keyFor(OLD))).refresh_token && R.available(CFG48, hana.store), m + ' : session gardée');
    }
    await cur(hana).rpc('lr_set_profile', { p_name: 'Hana', p_avatar: 'luma' });
    await cur(hana).rpc('lr_create_group', { p_name: 'Pendant la panne' });
    assert.equal((await cur(hana).rpc('lr_my_groups')).length, 1);
    oldMode = 'ok';
    s = await recover(hana); assert.equal(s.results[g1].status, 'rejoint'); assert.ok(s.done);
    step('ancienne base injoignable, en panne (503) ou clé refusée (401) : message clair, session gardée ; classement 4.8 utilisable pendant ce temps ; récupération réussie au retour');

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
    assert.equal(val(NEW, `select string_agg(p.name, ',' order by p.name) from luma.members m join luma.players p using (user_id) join luma.groups g on g.id = m.group_id where g.code = '${c1}'`), 'Ana,Bo_,Cyrielle,Fay,Hana');
    assert.equal(val(NEW, `select string_agg(p.name, ',' order by p.name) from luma.groups g join luma.players p on p.user_id = g.owner where g.code in ('${c1}', '${c2}')`), 'Ana,Cyrielle');
    step('nouvelle base : 2 groupes, mêmes codes, mêmes créateurs ; membres revenus : Ana, Bo, Cyrielle, Fay, Hana (Eve et Fay 2 : session expirée)');

    // Classement : anciens scores visibles à part, aucun mêlé aux scores vérifiés.
    const board = await cur(bo).rpc('lr_board', { p_group: (await cur(bo).rpc('lr_my_groups')).find(g => g.code === c1).id });
    const cyRow = board.find(r => r.name === 'Cyrielle');
    assert.equal(cyRow.ancien.run.score, 61000); assert.equal(cyRow.ancien.battle.wave, 44); assert.equal(cyRow.run, null);
    assert.equal(val(NEW, 'select count(*) from luma.scores s join luma.legacy_scores l using (user_id)') + '/' + val(NEW, 'select count(*) from luma.scores'), '0/2', 'aucun ancien score parmi les scores vérifiés');
    step('classement : anciens records affichés « non vérifiés », séparés des scores validés (0 mélangé)');

    // Sécurité : RLS et fuites.
    await assert.rejects(cur(dee).rpc('lr_board', { p_group: board[0] && (await cur(bo).rpc('lr_my_groups'))[0].id }), e => /pas_membre/.test(e.message) || e.code === 'pas_membre');
    assert.notEqual(psql(NEW, "set role authenticated; select * from luma.legacy_scores").status, 0, 'table de reprise fermée');
    assert.equal(log.oldTokenSentToNew, 0, 'aucun jeton de l’ancienne base envoyé à la nouvelle');
    assert.deepEqual(sums(OLD), before, 'ancienne base inchangée (toutes les tables, ligne à ligne)');
    assert.deepEqual([...log.oldPaths].sort(), ['/auth/v1/token', '/rest/v1/rpc/lr_board', '/rest/v1/rpc/lr_my_groups'], 'seuls appels reçus par l’ancienne base');
    for (const d of [ana, bo, cy, dee, eve, fay1, fay2, gus, hana]) assert.equal(d.store.getItem('luma-rush-v2'), SAVE, d.name + ' : sauvegarde de jeu intacte');
    step('RLS : non-membre refusé, tables fermées ; aucun jeton ancien envoyé ; ancienne base identique ; 9 sauvegardes de jeu intactes ; ancienne base : uniquement lr_my_groups, lr_board et le rafraîchissement de session');

    // Retour arrière de la migration : les groupes restent, les anciens scores et le journal disparaissent, le classement marche.
    const preRb = sums(NEW, Object.keys(pre));
    val(NEW, read('retour-arriere/6-recuperation.sql'));
    assert.deepEqual(sums(NEW, Object.keys(pre)), preRb, 'retour arrière : aucune donnée existante modifiée');
    assert.equal(funcs(NEW, []), preAll, 'retour arrière : fonctions et droits identiques à avant la migration');
    assert.deepEqual(tables(NEW).sort(), Object.keys(pre).sort(), 'retour arrière : 3 tables retirées, rien d’autre');
    assert.equal(val(NEW, `select count(*) from luma.members m join luma.groups g on g.id = m.group_id where g.code = '${c1}'`), '5');
    const after = await cur(bo).rpc('lr_board', { p_group: (await cur(bo).rpc('lr_my_groups')).find(g => g.code === c1).id });
    assert.ok(after.length === 5 && !('ancien' in after[0]));
    step('retour arrière : données existantes et fonctions identiques à avant, groupes repris gardés, anciens scores retirés, classement fonctionnel');
    val(NEW, read(MIG)); assert.equal(val(NEW, 'select count(*) from luma.legacy_scores'), '0');
    step('réapplication après retour arrière : possible ; anciens scores à renvoyer (non automatique)');
    console.log('Récupération progressive (local, deux bases) : SUCCÈS');
  } finally {
    for (const n of Object.values(DB)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' });
  }
})().catch(e => { console.error('ÉCHEC :', e.message || e); for (const n of Object.values(DB)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' }); process.exit(1); });
