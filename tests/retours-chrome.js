// Avis et signalements de bout en bout : le vrai jeu dans un vrai Chrome, les vraies fonctions SQL sur un PostgreSQL jetable.
// Seuls le transport HTTP de Supabase, son coffre et l'envoi vers Telegram sont imités. Ne contacte aucun service en ligne.
// Lancer : node tests/retours-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const { serve, launch, available, sleep } = require('./chrome.js');
const ROOT = path.join(__dirname, '..'), SUPA = path.join(ROOT, 'supabase');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
if (!fs.existsSync(SUPA) || spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : dossier supabase/ absent ou Docker arrêté.'); process.exit(2); }
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-retours-'));
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);
const NAME = 'lumarush-retours-' + process.pid;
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
    const fn = req.url.replace('/rest/v1/rpc/', ''); assert.match(fn, /^lr_(report|world)[a-z_]*$/); // 4.8 : la gestion lit aussi la modération du classement mondial
    const args = Object.entries(body).map(([k, v]) => { assert.match(k, /^p_[a-z]+$/); return `${k} := ${q(v)}`; }).join(', ');
    const call = fn === 'lr_report_update' ? `select public.${fn}(${args}) \\g /dev/null` : `select to_json(public.${fn}(${args}));`;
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
    db(files.map(f => fs.readFileSync(path.join(SUPA, f), 'utf8')).join('\n') + `
      create schema vault; create table vault.decrypted_secrets (name text primary key, decrypted_secret text);
      insert into vault.decrypted_secrets values ('lr_telegram_token', 'JETON-FICTIF'), ('lr_telegram_chat', '42');
      create schema net; create table net.calls (url text, body jsonb);
      create function net.http_post(url text, body jsonb default '{}') returns bigint language sql as $f$ insert into net.calls values (url, body); select 1::bigint $f$;`);
    server = await serve(ROOT); server.api = api;
    server.overrides['js/config.js'] = `window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: '${new URL(server.url).origin}', supabaseKey: 'sb_publishable_testlocal0000' };`;
    c = await launch();
    const size = async (w, h) => { await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await c.send('Emulation.setTouchEmulationEnabled', { enabled: true }); await sleep(300); };
    const tap = async id => { const p = await c.run(`const e = ${$(id)}; e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 150)); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, libre: top === e || e.contains(top), top: top && (top.id || top.className) };`);
      assert.ok(p.libre, id + ' recouvert par ' + p.top);
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 1 }] }); await sleep(60); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400); };
    const write = text => c.run(`${$('fbText')}.value = ${JSON.stringify(text)}; return 1;`);
    const send = async () => { await tap('fbSend'); await c.until(`!/Envoi en cours|^$/.test(${$('fbStatus')}.textContent)`, 'réponse', 20000); return c.run(`return { status: ${$('fbStatus')}.textContent, text: ${$('fbText')}.value };`); };
    const count = () => Number(db('select count(*) from luma.reports'));

    await size(390, 844); await c.go(server.url); await sleep(500);
    await c.run("const s = LR.P.save; s.flags.pseudoChosen = true; s.flags.pseudoOk = true; s.stats.games = 3; s.profile.name = 'Testeur'; s.seenNews = LR.D.NEWS_ID; LR.P.persist(); return 1;");
    await c.go(server.url); await sleep(700);
    await c.run("LR.UI.go('settings'); return 1;"); await sleep(300); // 4.9 : AVIS est dans Réglages > Aide
    await tap('feedbackBtn');
    assert.equal(await c.run(`return ${$('fbTabs')}.querySelector('.on').textContent;`), 'MON AVIS');
    await c.run(`[...${$('fbTabs')}.children].find(b => b.textContent === 'SIGNALER UN BUG').click(); return 1;`);

    mode = 'panne'; await write('La vague 12 reste bloquée');
    let r = await send();
    assert.match(r.status, /n’a pas confirmé|Rien n’a été envoyé|Connexion/); assert.ok(!/Bien reçu/.test(r.status)); assert.equal(r.text, 'La vague 12 reste bloquée'); assert.equal(count(), 0);
    step('serveur en panne : pas de « reçu », texte conservé, rien en base');

    mode = 'ok';
    const picture = path.join(SHOTS, 'capture-source.png'); await c.shot(picture);
    const { root } = await c.send('DOM.getDocument'); const { nodeId } = await c.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#fbShot' });
    await c.send('DOM.setFileInputFiles', { nodeId, files: [picture] }); await c.until(`!${$('fbShotView')}.hidden`, 'aperçu de la capture', 10000);
    await c.shot(path.join(SHOTS, 'retours-1-portrait.png'));
    r = await send();
    assert.match(r.status, /^Bien reçu par le serveur ✓ Référence [0-9A-F]{8}$/); assert.equal(r.text, ''); assert.equal(count(), 1);
    const row = db("select left(shot, 23) || '|' || length(shot) || '|' || kind || '|' || mode || '|' || name || '|' || version || '|' || notif from luma.reports").split('|');
    assert.equal(row[0], 'data:image/jpeg;base64,'); assert.ok(Number(row[1]) <= 290000); assert.deepEqual(row.slice(2), ['bug', 'run', 'Testeur', await c.run('return LR.D.VERSION;'), 'demandee']);
    assert.equal(db("select count(*) from net.calls where body->>'text' like '%Pseudo : Testeur%' and body->>'text' like '%vague 12%'"), '1');
    assert.ok(await c.run(`return ${$('fbShotView')}.hidden;`));
    step(`envoi confirmé avec capture réduite (${Math.round(row[1] / 1024)} Ko) ; notification mise en file (Telegram imité)`);

    mode = 'perdue'; await write('<img src=x onerror="window.pwned=1"> bouton invisible');
    r = await send(); assert.ok(!/Bien reçu/.test(r.status)); assert.notEqual(r.text, ''); assert.equal(count(), 2);
    mode = 'ok'; r = await send(); assert.match(r.status, /Bien reçu/); assert.equal(count(), 2);
    step('réponse perdue : pas de « reçu », puis le renvoi est confirmé sans doublon');
    assert.deepEqual(await c.run("return [localStorage.getItem('luma-online-session'), !!localStorage.getItem('luma-report-session')];"), [null, true]);
    step('le classement entre amis n’est pas touché');

    await size(844, 390); await write('Essai en paysage');
    assert.ok(await c.run('return document.documentElement.scrollWidth <= innerWidth + 1;'));
    await c.run(`[...${$('fbTabs')}.children].find(b => b.textContent === 'NOTER LE JEU').click(); ${$('fbStars')}.children[3].click(); return 1;`);
    await c.shot(path.join(SHOTS, 'retours-2-paysage.png'));
    r = await send(); assert.match(r.status, /Bien reçu/); assert.equal(db("select rating from luma.reports where kind = 'note'"), '4');
    await write('Un quatrième message');
    await c.run(`[...${$('fbTabs')}.children].find(b => b.textContent === 'MON AVIS').click(); return 1;`);
    r = await send(); assert.match(r.status, /Trop de messages/); assert.equal(r.text, 'Un quatrième message'); assert.equal(count(), 3);
    step('paysage : note envoyée ; limite anti-abus expliquée au joueur, texte conservé');

    await size(390, 844); await c.send('Page.navigate', { url: server.url + 'gestion.html' }); await sleep(800); await c.until(`/propriétaire/.test(${$('state')}.textContent)`, 'accès refusé', 10000);
    const sql = await c.run("return document.querySelector('#owner code').textContent;");
    assert.match(sql, /^insert into luma\.owners values \('[0-9a-f-]{36}'\);$/); assert.equal(await c.run(`return ${$('list')}.children.length;`), 0);
    step('page de gestion : aucun signalement avant l’inscription comme propriétaire');
    db(sql); await tap('reload'); await c.until(`${$('list')}.children.length === 3`, 'liste', 10000);
    assert.deepEqual(await c.run(`return [window.pwned === undefined, document.querySelectorAll('#list img').length, ${$('list')}.textContent.includes('<img src=x'), /[0-9a-f]{8}-[0-9a-f]{4}-/.test(${$('list')}.textContent)];`), [true, 0, true, false]);
    step('message piégé affiché comme du texte ; aucun identifiant de joueur affiché');
    await c.run(`const a = [...${$('list')}.children].find(x => x.textContent.includes('vague 12')); const [st, sev] = a.querySelectorAll('select'); st.value = 'corrige'; sev.value = 'bloquant'; a.querySelector('input').value = 'Vague bloquée'; [...a.querySelectorAll('button')].find(b => b.textContent === 'Enregistrer').click(); return 1;`);
    await c.until(`/Vague bloquée : 1 signalement\\(s\\), 0 non résolu/.test(${$('topics')}.textContent)`, 'sujet', 10000);
    assert.equal(db("select status || ' ' || severity from luma.reports where topic = 'Vague bloquée'"), 'corrige bloquant');
    await c.run(`[...document.querySelectorAll('#list button')].find(b => b.textContent === 'Voir la capture').click(); return 1;`);
    await c.until("document.querySelector('#list img') && document.querySelector('#list img').naturalWidth > 0", 'capture', 10000);
    await c.shot(path.join(SHOTS, 'retours-3-gestion.png'));
    step('gestion : gravité, « corrigé », sujet récurrent et capture');
    assert.deepEqual(c.errors, []);
    console.log('Avis et signalements : SUCCÈS · captures dans ' + SHOTS);
  } finally {
    if (c) await c.quit(); if (server) server.close(); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' });
  }
})().catch(e => { console.error(e); process.exit(1); });
