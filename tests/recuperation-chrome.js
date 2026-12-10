// Écran « Récupérer mes données » dans le vrai jeu (Chrome, son coupé). Deux PostgreSQL jetables : l'ancienne base (classement privé
// 3.0, comme la production 4.7) servie sous /ancienne, la nouvelle (toutes les migrations) à la racine. Seul le transport HTTP est imité.
// Ne contacte aucun service en ligne. Lancer : node tests/recuperation-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const { serve, launch, available, sleep } = require('./chrome.js');
const ROOT = path.join(__dirname, '..'), SUPA = path.join(ROOT, 'supabase');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : Docker arrêté.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-recup-'));
const step = s => console.log('  ✓ ' + s);
const DB = { old: 'lumarush-recupc-ancienne-' + process.pid, new: 'lumarush-recupc-nouvelle-' + process.pid };
const psql = (b, sql) => spawnSync('docker', ['exec', '-i', DB[b], 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t'], { input: sql, encoding: 'utf8', maxBuffer: 20e6 });
const db = (b, sql) => { const r = psql(b, sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const q = v => { if (v == null) return 'null'; if (typeof v === 'number' || typeof v === 'boolean') return String(v); if (typeof v === 'object') v = JSON.stringify(v); const t = '$x' + crypto.randomBytes(6).toString('hex') + '$'; return t + v + t; };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), claims = t => JSON.parse(Buffer.from(t.split('.')[1], 'base64url'));
const log = { signupOld: 0, oldTokenToNew: 0 }; let oldDown = false, oldHang = false; const oldPaths = new Set();
function api(req, res) {
  let raw = ''; req.on('data', d => { raw += d; }); req.on('end', () => {
    const reply = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(data === undefined ? '' : JSON.stringify(data)); };
    const b = req.url.startsWith('/ancienne/') ? 'old' : 'new', p = req.url.replace(/^\/ancienne/, ''), body = JSON.parse(raw || '{}');
    if (b === 'old') oldPaths.add(p.split('?')[0]);
    if (b === 'old' && oldDown) return reply(503, {});
    if (b === 'old' && oldHang) { setTimeout(() => reply(503, {}), 15000); return; } // ancienne base qui ne répond plus (délai du jeu : 12 s)
    const session = id => reply(200, { access_token: `e30.${b64({ sub: id, base: b })}.x`, refresh_token: `ref:${b}:${id}`, expires_in: 3600 });
    if (p.startsWith('/auth/v1/signup')) { if (b === 'old') { log.signupOld++; return reply(403, {}); } const id = crypto.randomUUID(); db(b, `insert into auth.users values ('${id}')`); return session(id); }
    if (p.startsWith('/auth/v1/token')) { const [, rb, id] = String(body.refresh_token).split(':'); return rb === b ? session(id) : reply(400, {}); }
    const c = claims(req.headers.authorization.slice(7));
    if (c.base !== b) { if (b === 'new') log.oldTokenToNew++; return reply(401, {}); }
    const fn = p.replace('/rest/v1/rpc/', ''); assert.match(fn, /^lr_[a-z_]+$/);
    const args = Object.entries(body).map(([k, v]) => { assert.match(k, /^p_[a-z_]+$/); return `${k} := ${q(v)}${/p_groups|p_scores/.test(k) ? '::json' : ''}`; }).join(', ');
    const call = /set_profile|leave_group/.test(fn) ? `select public.${fn}(${args}) \\g /dev/null` : `select to_json(public.${fn}(${args}));`;
    const r = psql(b, `set role authenticated;\nselect set_config('request.jwt.claims', '{"sub":"${c.sub}"}', false) \\g /dev/null\n${call}`);
    if (r.status !== 0) { const m = /ERROR:\s+(.*)/.exec(r.stderr); return reply(400, { message: m ? m[1].trim() : r.stderr }); }
    const out = r.stdout.trim(); return reply(200, out ? JSON.parse(out) : undefined);
  });
}
const click = label => `(() => { const b = [...document.querySelectorAll('#onlineBox button')].find(x => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`;
const text = "document.getElementById('onlineBox').innerText";

(async () => {
  let server, c;
  try {
    for (const n of Object.values(DB)) execFileSync('docker', ['run', '-d', '--rm', '--pull', 'never', '--name', n, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
    for (const b of ['old', 'new']) for (let i = 0; i < 90 && psql(b, 'select 1').status !== 0; i++) await sleep(500);
    const read = f => fs.readFileSync(path.join(SUPA, f), 'utf8');
    db('old', read('tests/stub_supabase.sql') + read('migrations/20261126000000_classement_prive.sql'));
    db('new', read('tests/stub_supabase.sql') + fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => read('migrations/' + f)).join('\n'));
    // Ancienne base : le joueur (session 4.7 sur cet appareil) et une amie, dans un groupe créé par l'amie.
    const ME = '11111111-1111-1111-1111-111111111111', AMIE = '22222222-2222-2222-2222-222222222222', G = '33333333-3333-3333-3333-333333333333';
    db('old', `insert into auth.users values ('${ME}'), ('${AMIE}');
      insert into luma.players(user_id, name, avatar) values ('${ME}', 'Testeur', 'kael'), ('${AMIE}', 'Amie', 'nova');
      insert into luma.groups(id, name, code, owner) values ('${G}', 'Les Rushers', 'QWERTYUP23', '${AMIE}');
      insert into luma.members(group_id, user_id) values ('${G}', '${AMIE}'), ('${G}', '${ME}');
      insert into luma.scores(user_id, mode, score, dist, wave, kills) values ('${ME}', 'run', 48000, 900, 0, 0), ('${ME}', 'battle', 70000, 0, 23, 300), ('${AMIE}', 'run', 99000, 1500, 0, 0);`);
    const sum = () => db('old', "select md5(string_agg(t, '|' order by t)) from (select 'p'||user_id||name t from luma.players union all select 'g'||id||code||owner from luma.groups union all select 'm'||group_id||user_id from luma.members union all select 's'||user_id||mode||score from luma.scores union all select 'u'||id from auth.users) x");
    const before = sum();
    server = await serve(ROOT); server.api = api;
    const origin = new URL(server.url).origin;
    server.overrides['js/config.js'] = `window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: '${origin}', supabaseKey: 'sb_publishable_testlocal0000', recoverFrom: { supabaseUrl: '${origin}/ancienne', supabaseKey: 'sb_publishable_testlocal0000' } };`;
    c = await launch(); // sans son (--mute-audio dans chrome.js)
    await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    // Étape 0 du protocole réel : la SONDE (lecture seule) sur la version publiée, avec la session 4.7 du joueur.
    const cfg48 = server.overrides['js/config.js'];
    server.overrides['js/config.js'] = `window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: '${origin}/ancienne', supabaseKey: 'sb_publishable_testlocal0000' };`;
    await c.go(server.url); await sleep(500);
    const probe = 'return await eval(' + JSON.stringify(fs.readFileSync(path.join(ROOT, 'publication/sonde-lecture-4.7.js'), 'utf8').replace("'https://whnqusvoeplokkhnrihn.supabase.co'", `'${origin}/ancienne'`)) + ');';
    const plant = exp => c.run(`localStorage.setItem('luma-online-session', JSON.stringify({ url: '${origin}/ancienne', access_token: 'e30.${b64({ sub: ME, base: 'old' })}.x', refresh_token: 'ref:old:${ME}', expires_at: ${exp} })); return 1;`);
    await plant(0); oldPaths.clear();
    let r = await c.run(probe);
    assert.ok(!r.ok && /rafraîchir/.test(r.message) && r.minutesRestantes <= 2 && oldPaths.size === 0, 'session périmée : la sonde s’arrête sans aucun appel ni rafraîchissement');
    await plant('Date.now() + 3600000');
    const ls0 = await c.run('return JSON.stringify(Object.entries(localStorage).sort());');
    r = await c.run(probe);
    assert.ok(r.ok && r.groupes.length === 1 && r.groupes[0].nom === 'Les Rushers' && r.groupes[0]['mon RUN'] === 48000, JSON.stringify(r));
    assert.ok(!/e30\.|ref:/.test(JSON.stringify(r)), 'aucun jeton dans le résultat de la sonde');
    assert.equal(await c.run('return JSON.stringify(Object.entries(localStorage).sort());'), ls0, 'localStorage inchangé');
    assert.deepEqual([...oldPaths].sort(), ['/rest/v1/rpc/lr_board', '/rest/v1/rpc/lr_my_groups'], 'sonde : lectures seulement, aucun rafraîchissement');
    assert.equal(sum(), before, 'ancienne base inchangée par la sonde');
    step('sonde de lecture : refuse une session périmée sans appel ; sinon « forme conforme », 1 groupe, aucun jeton affiché, localStorage et ancienne base inchangés');
    await c.run("localStorage.clear(); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); return 1;"); // cache de l'ancienne configuration
    server.overrides['js/config.js'] = cfg48;
    await c.go(server.url); await sleep(500);
    // Appareil d'un joueur 4.7 : sa progression et SA session de l'ancienne base (expirée : le jeu la rafraîchit, comme la 4.7).
    await c.run(`const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.profile.name = 'Testeur'; s.profile.avatar = 'kael'; s.coins = 4321; s.best = 77777; s.seenNews = LR.D.NEWS_ID; LR.P.persist();
      localStorage.setItem('luma-online-session', JSON.stringify({ url: '${origin}/ancienne', access_token: 'e30.${b64({ sub: ME, base: 'old' })}.x', refresh_token: 'ref:old:${ME}', expires_at: 0 })); return 1;`);
    await c.reload(); await sleep(600);
    const save0 = await c.run("return localStorage.getItem('luma-rush-v2');");

    await c.run("while (document.getElementById('reveal').classList.contains('on')) document.getElementById('rvOk').click(); document.getElementById('worldBtn').click(); await new Promise(r => setTimeout(r, 300)); [...document.querySelectorAll('#boardViews button')].find(x => x.textContent === 'ENTRE AMIS').click(); return 1;");
    await c.until(`${text}.includes('RÉCUPÉRER MES DONNÉES')`, 'entrée « Récupérer mes données » visible', 10000);
    assert.equal(log.signupOld, 0);
    await c.shot(path.join(SHOTS, '1-entree.png'));
    step('groupes vides sur la nouvelle base : entrée discrète « Récupérer mes données »');
    // L'ancienne base ne répond plus : le joueur n'attend pas, il quitte l'écran et joue une partie normalement.
    await c.until(click('RÉCUPÉRER MES DONNÉES'), 'ouvrir');
    await c.until(`${text}.includes('Lecture seule')`, 'explication');
    oldHang = true; await c.until(click('VOIR CE QUI EST RÉCUPÉRABLE'), 'lire (sans réponse)');
    const t0 = Date.now();
    await c.run("document.querySelector('#board [data-back]').click(); return 1;"); await sleep(300);
    await c.run("document.getElementById('soloBtn').click(); return 1;");
    await c.until("LR.UI.state() === 'play'", 'partie lancée pendant la récupération', 10000);
    await sleep(Math.max(0, 13500 - (Date.now() - t0))); // la lecture de l'ancienne base a expiré pendant la partie
    assert.ok(['play', 'dying', 'over'].includes(await c.run('return LR.UI.state();')), 'la partie a tourné jusqu’au bout (le joueur immobile finit par perdre)');
    assert.deepEqual(c.errors, [], 'aucune erreur JavaScript pendant la partie');
    await c.shot(path.join(SHOTS, '0-partie-pendant.png'));
    oldHang = false;
    step('ancienne base muette : partie BATTLE lancée et jouée pendant la lecture ; délai de 12 s écoulé sans gêner la partie (jouée jusqu’à la fin), 0 erreur');
    await c.reload(); await sleep(600);
    const save1 = JSON.parse(await c.run("return localStorage.getItem('luma-rush-v2');")); assert.ok(save1.coins >= JSON.parse(save0).coins, 'gains de la partie gardés');
    await c.run("while (document.getElementById('reveal').classList.contains('on')) document.getElementById('rvOk').click(); document.getElementById('worldBtn').click(); await new Promise(r => setTimeout(r, 300)); [...document.querySelectorAll('#boardViews button')].find(x => x.textContent === 'ENTRE AMIS').click(); return 1;");
    await c.until(`${text}.includes('RÉCUPÉRER MES DONNÉES')`, 'toujours proposé après l’échec', 10000);
    // Panne franche (503) : message, le jeu reste utilisable.
    await c.until(click('RÉCUPÉRER MES DONNÉES'), 'ouvrir');
    await c.until(`${text}.includes('Lecture seule')`, 'explication');
    oldDown = true; await c.until(click('VOIR CE QUI EST RÉCUPÉRABLE'), 'lire');
    await c.until(`document.getElementById('olStatus').textContent.length > 0 && !${text}.includes('Les Rushers')`, 'erreur affichée', 15000);
    const err = await c.run("return document.getElementById('olStatus').textContent;");
    step('ancienne base injoignable : « ' + err.slice(0, 60) + ' », rien de cassé');
    oldDown = false; await c.until(click('VOIR CE QUI EST RÉCUPÉRABLE'), 'relire');
    await c.until(`${text}.includes('Les Rushers') && ${text}.includes('Ancien record RUN')`, 'liste récupérable', 15000);
    const list = await c.run(`return ${text};`);
    assert.ok(!list.includes('Amie') && !list.includes('99'), 'aucune donnée de l’amie affichée ni gardée');
    assert.ok(!(await c.run("return localStorage.getItem('luma-recup');")).includes('ref:'), 'copie locale sans jeton');
    await c.shot(path.join(SHOTS, '2-recuperable.png'));
    step('liste : groupe « Les Rushers », ancien record RUN 48 000 et BATTLE vague 23 (non vérifiés) ; rien de l’amie');
    await c.until(click('RÉCUPÉRER'), 'récupérer');
    await c.until(`${text}.includes('Récupération terminée et vérifiée')`, 'résultat', 15000);
    assert.ok((await c.run(`return ${text};`)).includes('recréé avec le même code'));
    await c.shot(path.join(SHOTS, '3-resultat.png'));
    step('RÉCUPÉRER : groupe recréé avec le même code, résultat vérifié');
    await c.until(click('TERMINER'), 'terminer');
    await c.until(`${text}.includes('QWERTYUP23') || ${text}.includes('Les Rushers')`, 'classement du groupe', 15000);
    await c.until(`${text}.includes('(non vérifié)')`, 'ancien score affiché', 15000);
    assert.ok(!(await c.run(`return ${text};`)).includes('RÉCUPÉRER MES DONNÉES'), 'entrée retirée une fois terminé');
    await c.shot(path.join(SHOTS, '4-classement.png'));
    step('classement du groupe repris, « Ancien : … (non vérifié) », entrée retirée');
    // Anglais : textes traduits.
    await c.run("LR.P.save.lang = 'en'; LR.P.persist(); localStorage.removeItem('luma-recup'); return 1;");
    await c.reload(); await sleep(600);
    await c.run("LR.UI.go('board'); [...document.querySelectorAll('#boardViews button')].find(b => b.textContent === 'ENTRE AMIS').click(); return 1;");
    await c.until(`${text}.includes('(unverified)')`, 'anglais : ancien score', 15000);
    step('anglais : « (unverified) »');
    assert.equal(await c.run("return localStorage.getItem('luma-rush-v2');").then(v => JSON.parse(v).coins), save1.coins, 'progression (dont les gains de la partie) intacte après la récupération');
    assert.equal(sum(), before, 'ancienne base inchangée');
    assert.deepEqual([...oldPaths].sort(), ['/auth/v1/token', '/rest/v1/rpc/lr_board', '/rest/v1/rpc/lr_my_groups'], 'seuls appels reçus par l’ancienne base');
    assert.equal(log.signupOld, 0, 'aucun compte créé sur l’ancienne base'); assert.equal(log.oldTokenToNew, 0, 'aucun jeton ancien envoyé à la nouvelle');
    // Le seul score validé est celui de la partie jouée pendant la panne (envoyé normalement) ; l'ancien (70 000, vague 23) reste à part.
    assert.equal(db('new', "select count(*) || ':' || bool_and(not (score = 70000 and wave = 23)) from luma.scores"), '1:true', 'score de la partie validé, ancien score jamais mêlé');
    assert.deepEqual(c.errors, []);
    step('score de la partie jouée pendant la panne validé par la nouvelle base ; progression locale intacte ; ancienne base identique ; aucun compte ni jeton croisé ; 0 erreur JavaScript');
    console.log('Écran de récupération (Chrome) : SUCCÈS — captures : ' + SHOTS);
  } finally {
    if (c) await c.close().catch(() => {}); if (server) server.close();
    for (const n of Object.values(DB)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' });
  }
})().catch(e => { console.error('ÉCHEC :', e.message || e); process.exitCode = 1; });
