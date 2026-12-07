// Classement mondial (4.8) de bout en bout : le vrai jeu dans un vrai Chrome, les vraies fonctions SQL sur un PostgreSQL jetable.
// Seul le transport HTTP de Supabase est imité. Ne contacte aucun service en ligne. Lancer : node tests/mondial-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const { serve, launch, available, sleep } = require('./chrome.js');
const ROOT = path.join(__dirname, '..'), SUPA = path.join(ROOT, 'supabase');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
if (!fs.existsSync(SUPA) || spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : dossier supabase/ absent ou Docker arrêté.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-mondial-'));
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);
const NAME = 'lumarush-mondial-' + process.pid;
const psql = sql => spawnSync('docker', ['exec', '-i', NAME, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t'], { input: sql, encoding: 'utf8', maxBuffer: 20e6 });
const db = sql => { const r = psql(sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const q = v => { if (v == null) return 'null'; if (typeof v === 'number') return String(v); const tag = '$x' + crypto.randomBytes(6).toString('hex') + '$'; return tag + v + tag; };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), subOf = t => JSON.parse(Buffer.from(t.split('.')[1], 'base64url')).sub;
let mode = 'ok'; // 'panne' : rien n'est traité ; 'perdue' : le serveur enregistre mais la réponse n'arrive pas
function api(req, res) {
  let raw = ''; req.on('data', d => { raw += d; }); req.on('end', () => {
    const reply = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(data === undefined ? '' : JSON.stringify(data)); };
    if (mode === 'panne') return reply(503, {});
    const body = JSON.parse(raw || '{}'), session = id => reply(200, { access_token: `e30.${b64({ sub: id })}.x`, refresh_token: 'ref:' + id, expires_in: 3600 });
    if (req.url.startsWith('/auth/v1/signup')) { const id = crypto.randomUUID(); db(`insert into auth.users values ('${id}')`); return session(id); }
    if (req.url.startsWith('/auth/v1/token')) return session(body.refresh_token.slice(4));
    const fn = req.url.replace('/rest/v1/rpc/', ''); assert.match(fn, /^lr_(world_[a-z]+|set_profile|start_game|submit_score|my_groups)$/);
    const args = Object.entries(body).map(([k, v]) => { assert.match(k, /^p_[a-z]+$/); return `${k} := ${q(v)}`; }).join(', ');
    const call = `select to_json(public.${fn}(${args}));`;
    const r = psql(`set role authenticated;\nselect set_config('request.jwt.claims', '{"sub":"${subOf(req.headers.authorization.slice(7))}"}', false) \\g /dev/null\n${call}`);
    if (r.status !== 0) { const m = /ERROR:\s+(.*)/.exec(r.stderr); return reply(400, { message: m ? m[1].trim() : r.stderr }); }
    if (mode === 'perdue') return reply(502, {});
    const out = r.stdout.trim(); return reply(200, out ? JSON.parse(out) : undefined);
  });
}

(async () => {
  let server, c;
  try {
    execFileSync('docker', ['run', '-d', '--rm', '--name', NAME, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
    for (let i = 0; i < 90 && psql('select 1').status !== 0; i++) await sleep(500);
    const files = ['tests/stub_supabase.sql', ...fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => 'migrations/' + f)];
    db(files.map(f => fs.readFileSync(path.join(SUPA, f), 'utf8')).join('\n'));
    // 60 joueurs déjà classés (scores déjà validés par le serveur), dont un ex aequo plus ancien et un joueur masqué.
    db(`insert into auth.users select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 60) i;
      insert into luma.players select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'Joueur ' || i, 'luma' from generate_series(1, 60) i;
      insert into luma.scores select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'battle', 1000 * i, 0, i, 10 * i, now() - (i || ' minutes')::interval from generate_series(1, 60) i;
      insert into luma.world_opt(user_id, visible, hidden) select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, true, i = 59 from generate_series(1, 60) i;`);
    server = await serve(ROOT); server.api = api;
    server.overrides['js/config.js'] = `window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: '${new URL(server.url).origin}', supabaseKey: 'sb_publishable_testlocal0000' };`;
    c = await launch(); // sans son (--mute-audio dans chrome.js)
    const portrait = () => c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await portrait();
    await c.go(server.url); await sleep(500);
    await c.run("const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.profile.name = 'Testeur'; s.profile.avatar = 'kael'; s.coins = 4321; s.best = 77777; s.seenNews = LR.D.NEWS_ID; LR.P.persist(); return 1;");
    await c.reload(); await sleep(600);
    const rows = `[...document.querySelectorAll('#worldList .world-row')]`;
    const refresh = async () => { await c.until(`!${$('worldBox')}.classList.contains('loading')`, 'fin du chargement', 15000); await c.run(`${$('worldRefresh')}.click(); return 1;`); };
    // 1. Le bouton du menu ouvre directement le classement mondial (aucun compte demandé).
    await c.run(`while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); ${$('worldBtn')}.click(); return 1;`);
    await c.until(`document.getElementById('board').classList.contains('on') && !${$('worldBox')}.hidden`, 'classement mondial ouvert depuis le menu', 8000);
    assert.equal(await c.run(`return document.querySelector('#boardViews .on').textContent;`), 'MONDIAL');
    // 2. RUN vide : message clair, aucune fausse ligne.
    await c.until(`/Personne n’a encore de score RUN/.test(${$('worldList')}.textContent)`, 'RUN vide', 15000);
    assert.equal(await c.run(`return ${rows}.length;`), 0, 'aucun faux joueur');
    assert.match(await c.run(`return ${$('worldMe')}.textContent;`), /pas encore de score RUN classé/);
    step('bouton CLASSEMENT MONDIAL du menu : RUN vide → message clair, aucun faux joueur ; joueur sans score informé');
    // 3. BATTLE : 59 joueurs (1 masqué), page de 50, podium, avatars, égalité.
    await c.run(`[...${$('worldModes')}.querySelectorAll('button')].find(b => b.textContent === 'BATTLE').click(); return 1;`);
    await c.until(`/59 joueurs classés en BATTLE/.test(${$('worldStatus')}.textContent)`, 'BATTLE chargé', 15000);
    const first = await c.run(`const r = ${rows}; return { n: r.length, top: r.slice(0, 4).map(x => x.className), names: r.slice(0, 3).map(x => x.querySelector('.identity b').textContent), av: r.every(x => x.querySelector('.avatar canvas')), page: ${$('worldPage')}.textContent, prev: ${$('worldPrev')}.disabled, next: ${$('worldNext')}.disabled, all: ${$('worldList')}.textContent };`);
    assert.equal(first.n, 50, 'page de 50'); assert.deepEqual(first.names, ['Joueur 60', 'Joueur 58', 'Joueur 57'], 'meilleur en tête, joueur masqué absent');
    assert.ok(first.top[0].includes('top1') && first.top[1].includes('top2') && first.top[2].includes('top3') && !/top/.test(first.top[3]), first.top.join('|'));
    assert.ok(first.av, 'un avatar par ligne'); assert.equal(first.page, 'Page 1 / 2'); assert.ok(first.prev && !first.next);
    assert.ok(!first.all.includes('Joueur 59'), 'joueur masqué par la modération absent');
    step('BATTLE : 59 joueurs (1 masqué), pages de 50, podium distinct (or, argent, bronze), un avatar par ligne');
    // 4.8 : badge LÉGENDE, calculé par le serveur à partir d'un score BATTLE validé de vague ≥ 100 (jamais déclaré par le jeu).
    db(`update luma.scores set wave = 120 where user_id = (select user_id from luma.players where name = 'Joueur 60') and mode = 'battle'`);
    await refresh(); await sleep(150); await c.until(`!${$('worldBox')}.classList.contains('loading')`, 'badge chargé', 15000);
    const lg = await c.run(`return [...document.querySelectorAll('#worldList .world-row')].filter(r => r.querySelector('em.legend')).map(r => r.querySelector('.identity b').textContent);`);
    assert.deepEqual(lg, ['Joueur 60'], 'badge LÉGENDE seulement pour la vague 100 validée');
    await c.shot(path.join(SHOTS, 'mondial-legende.png'));
    db(`update luma.scores set wave = 60 where user_id = (select user_id from luma.players where name = 'Joueur 60') and mode = 'battle'`);
    await refresh(); await sleep(150); await c.until(`!${$('worldBox')}.classList.contains('loading')`, 'classement rechargé', 15000);
    step('badge 👑 LÉGENDE : affiché pour le seul joueur dont la vague 100 est validée par le serveur');
    await c.run(`${$('worldNext')}.click(); return 1;`);
    await c.until(`${rows}.length === 9 && /Page 2 . 2/.test(${$('worldPage')}.textContent)`, 'page 2', 10000);
    assert.equal(await c.run(`return ${rows}[8].querySelector('.ol-place').textContent;`), '59');
    await c.run(`${$('worldPrev')}.click(); return 1;`);
    await c.until(`${rows}.length === 50`, 'retour page 1', 10000);
    step('pagination : page 2 (rangs 51 à 59), retour page 1');
    // 4. Vraie partie classée : identité invitée et profil créés au lancement, ticket, score vérifié par le serveur.
    const sent = await c.run(`LR.Online.begin('battle'); await new Promise(r => setTimeout(r, 2500)); return LR.Online.finish({ mode: 'battle', score: 9000, wave: 2, kills: 12 });`);
    assert.equal(sent && sent.ok, true, JSON.stringify(sent));
    await refresh();
    await c.until(`/60 joueurs classés/.test(${$('worldStatus')}.textContent)`, 'actualisation', 15000);
    const meRow = await c.run(`const r = ${rows}.find(x => x.classList.contains('me')); return { me: ${$('worldMe')}.textContent, cls: ${$('worldMe')}.className, row: r && r.textContent };`);
    assert.match(meRow.me, /^Ta position : \d+e sur 60 · Vague 2$/); assert.ok(meRow.cls.includes('ranked'));
    assert.equal(db(`select name || ':' || avatar from luma.players p join luma.scores s using (user_id) where s.wave = 2 and name = 'Testeur'`), 'Testeur:kael', 'pseudo et avatar du profil existant réutilisés');
    step('vraie partie : profil existant réutilisé (pseudo, avatar), ticket et durée vérifiés ; actualiser → ma position');
    // 5. Score falsifié : refusé par le serveur, jamais affiché.
    const forged = await c.run(`LR.Online.begin('battle'); await new Promise(r => setTimeout(r, 400)); return LR.Online.finish({ mode: 'battle', score: 49000000, wave: 480, kills: 99999 });`);
    assert.equal(forged.ok, false); assert.match(forged.text, /refusé/);
    await refresh(); await c.until(`/60 joueurs classés/.test(${$('worldStatus')}.textContent)`, 'actualisé', 15000);
    assert.equal(await c.run(`return ${rows}[0].querySelector('.identity b').textContent;`), 'Joueur 60', 'le faux score n’est pas en tête');
    assert.equal(db(`select max(wave) from luma.scores`), '60');
    step('score falsifié (vague 480 en 0,4 s) : refusé par le serveur, absent du classement');
    // 6. Égalité : même vague et même score qu'un autre joueur → le premier à l'avoir atteint passe devant.
    db(`update luma.scores set wave = 60, score = 60000, updated_at = now() where user_id = (select user_id from luma.players where name = 'Testeur') and mode = 'battle'`);
    await refresh(); await c.until(`/Ta position : 2e/.test(${$('worldMe')}.textContent)`, 'égalité', 15000);
    assert.deepEqual(await c.run(`return ${rows}.slice(0, 2).map(x => x.querySelector('.identity b').textContent);`), ['Joueur 60', 'Testeur']);
    assert.match(await c.run(`return ${rows}[1].className + ' ' + ${rows}[1].textContent;`), /\bme\b.*top2.*Testeur.*MOI|top2.*\bme\b.*Testeur.*MOI/);
    step('égalité (vague 60, 60 000 pts) : le plus ancien devant ; ma ligne 2e, distinguée « MOI »');
    // 7. Paysage : lisible, sans débordement.
    await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await sleep(400);
    const land = await c.run(`const b = document.getElementById('board'); return { over: b.scrollWidth - b.clientWidth, w: ${rows}[0].getBoundingClientRect().width };`);
    assert.equal(land.over, 0, 'aucun débordement en paysage'); assert.ok(land.w > 300);
    await c.shot(path.join(SHOTS, 'mondial-paysage.png'));
    await portrait(); await sleep(400);
    const port = await c.run(`const b = document.getElementById('board'); return b.scrollWidth - b.clientWidth;`);
    assert.equal(port, 0, 'aucun débordement en portrait');
    await c.shot(path.join(SHOTS, 'mondial-portrait.png'));
    step('portrait 390×844 et paysage 844×390 : aucun débordement');
    // 8. Classement entre amis : toujours accessible séparément.
    await c.run(`[...document.querySelectorAll('#boardViews button')].find(b => b.textContent === 'ENTRE AMIS').click(); return 1;`);
    await c.until(`!${$('onlineBox')}.hidden && ${$('worldBox')}.hidden && /groupe|Défie tes amis|Rejoindre/i.test(${$('onlineBox')}.textContent)`, 'entre amis', 15000);
    step('onglet ENTRE AMIS : classement privé séparé, toujours disponible');
    // 9. Retrait depuis Réglages : appliqué aussitôt, profil et scores gardés pour le jeu.
    await c.run(`LR.UI.go('settings'); await new Promise(r => setTimeout(r, 200)); const k = ${$('worldChk')}; if (!k.checked) throw new Error('case non cochée par défaut'); k.click(); return 1;`);
    await c.until(`/n’apparais plus/.test(${$('worldChkNote')}.textContent)`, 'retrait envoyé', 15000);
    await c.run(`LR.UI.go('board'); await new Promise(r => setTimeout(r, 200)); [...document.querySelectorAll('#boardViews button')].find(b => b.textContent === 'MONDIAL').click(); return 1;`);
    await c.until(`/59 joueurs classés/.test(${$('worldStatus')}.textContent) && /n’apparais pas/.test(${$('worldMe')}.textContent) && !${$('worldOpt')}.checked`, 'retiré', 15000);
    assert.equal(await c.run(`return ${$('worldList')}.textContent.includes('Testeur');`), false);
    assert.equal(db(`select count(*) from luma.scores where user_id = (select user_id from luma.players where name = 'Testeur')`), '1', 'score gardé');
    assert.deepEqual(await c.run('return [LR.P.save.coins, LR.P.save.best, LR.P.save.opts.worldVisible, LR.P.save.opts.worldPending];'), [4321, 77777, false, false], 'sauvegarde intacte');
    step('Réglages → décoché : retiré aussitôt (59 joueurs), score et sauvegarde gardés');
    // 10. Hors ligne, puis serveur indisponible : messages clairs, rien ne plante.
    await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await refresh();
    await c.until(`/Hors ligne/.test(${$('worldStatus')}.textContent) && ${$('worldList')}.textContent === ''`, 'hors ligne', 8000);
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    mode = 'panne';
    await refresh();
    await c.until(`/injoignable|indisponible/.test(${$('worldStatus')}.textContent) && ${$('worldStatus')}.classList.contains('error') && ${$('worldNext')}.disabled`, 'panne', 20000);
    mode = 'ok';
    await refresh(); await c.until(`/59 joueurs classés/.test(${$('worldStatus')}.textContent)`, 'retour du serveur', 15000);
    step('hors ligne puis Supabase indisponible : message clair ; au retour, actualiser recharge');
    // 11. Joueur qui revient dans le classement, puis nouveau joueur : la case cochée par défaut.
    await c.run(`${$('worldOpt')}.click(); return 1;`);
    await c.until(`/60 joueurs classés/.test(${$('worldStatus')}.textContent) && /Ta position : 2e/.test(${$('worldMe')}.textContent)`, 'retour', 15000);
    step('recoché depuis le classement : réapparaît aussitôt à sa place');
    // 12. Nouvel appareil sans identité : refus → aucune identité créée ; accord (par défaut) → identité et profil créés à la 1re partie.
    const users0 = +db('select count(*) from auth.users');
    const none = await c.run(`localStorage.removeItem('luma-online-session'); LR.Online.reset(); LR.P.save.opts.worldVisible = false; LR.Online.begin('run'); return LR.Online.finish({ mode: 'run', score: 100, dist: 10 });`);
    assert.equal(none, null, 'partie non classée'); assert.equal(+db('select count(*) from auth.users'), users0, 'aucune identité créée sans accord');
    const fresh = await c.run(`LR.P.save.opts.worldVisible = true; LR.P.save.profile.name = 'Nouvelle'; LR.Online.begin('run'); await new Promise(r => setTimeout(r, 1500)); return LR.Online.finish({ mode: 'run', score: 300, dist: 30 });`);
    assert.equal(fresh && fresh.ok, true, JSON.stringify(fresh)); assert.equal(+db('select count(*) from auth.users'), users0 + 1);
    assert.equal(db(`select p.name || ':' || s.score from luma.players p join luma.scores s using (user_id) where s.mode = 'run'`), 'Nouvelle:300');
    step('nouvel appareil : retiré → aucune identité ; accord par défaut → identité invitée et profil créés à la 1re partie, sans compte ni mot de passe');
    assert.deepEqual(c.errors, []);
    console.log(`Classement mondial dans Chrome : SUCCÈS · captures dans ${SHOTS}`);
  } finally { if (c) await c.close(); if (server) server.close(); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); }
})().catch(e => { console.error(e.message || e); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); process.exit(1); });
