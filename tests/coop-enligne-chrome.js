// Coop EN LIGNE de bout en bout, en local : le vrai jeu dans DEUX Chrome (sans son), la salle passe par les vraies
// fonctions SQL de la migration 20261201000100 (PostgreSQL jetable, seul le transport HTTP de Supabase est imité),
// puis la liaison directe WebRTC. Ne contacte aucun service en ligne (le STUN public n'est pas nécessaire sur un même appareil).
// Ce test prouve le parcours du jeu ; il ne remplace PAS l'essai réel depuis deux réseaux différents.
// Lancer : node tests/coop-enligne-chrome.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const { serve, launch, available, sleep } = require('./chrome.js');
const ROOT = path.join(__dirname, '..'), SUPA = path.join(ROOT, 'supabase');
if (!available()) { console.log('Non exécuté : Google Chrome absent.'); process.exit(2); }
if (!fs.existsSync(SUPA) || spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) { console.log('Non exécuté : dossier supabase/ absent ou Docker arrêté.'); process.exit(2); }
const $ = id => `document.getElementById('${id}')`, step = s => console.log('  ✓ ' + s);
const NAME = 'lumarush-coopnet-' + process.pid, RTC = ['--disable-features=WebRtcHideLocalIpsWithMdns'];
const psql = sql => spawnSync('docker', ['exec', '-i', NAME, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t'], { input: sql, encoding: 'utf8', maxBuffer: 20e6 });
const db = sql => { const r = psql(sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const q = v => { if (v == null) return 'null'; if (typeof v === 'number') return String(v); if (typeof v === 'object') v = JSON.stringify(v); const tag = '$x' + crypto.randomBytes(6).toString('hex') + '$'; return tag + v + tag; };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), subOf = t => JSON.parse(Buffer.from(t.split('.')[1], 'base64url')).sub;
const calls = {};
function api(req, res) {
  let raw = ''; req.on('data', d => { raw += d; }); req.on('end', () => {
    const reply = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(data === undefined ? '' : JSON.stringify(data)); };
    const body = JSON.parse(raw || '{}'), session = id => reply(200, { access_token: `e30.${b64({ sub: id })}.x`, refresh_token: 'ref:' + id, expires_in: 3600 });
    if (req.url.startsWith('/auth/v1/signup')) { const id = crypto.randomUUID(); db(`insert into auth.users values ('${id}')`); return session(id); }
    if (req.url.startsWith('/auth/v1/token')) return session(body.refresh_token.slice(4));
    const fn = req.url.replace('/rest/v1/rpc/', ''); assert.match(fn, /^lr_[a-z_]+$/); calls[fn] = (calls[fn] || 0) + 1;
    const args = Object.entries(body).map(([k, v]) => { assert.match(k, /^p_[a-z]+$/); return `${k} := ${q(v)}`; }).join(', ');
    const r = psql(`set role authenticated;\nselect set_config('request.jwt.claims', '{"sub":"${subOf(req.headers.authorization.slice(7))}"}', false) \\g /dev/null\nselect to_json(public.${fn}(${args}));`);
    if (r.status !== 0) { const m = /ERROR:\s+(.*)/.exec(r.stderr); return reply(400, { message: m ? m[1].trim() : r.stderr }); }
    const out = r.stdout.trim(); return reply(200, out ? JSON.parse(out) : undefined);
  });
}

(async () => {
  let site, a, b;
  try {
    execFileSync('docker', ['run', '-d', '--rm', '--pull', 'never', '--name', NAME, '-e', 'POSTGRES_PASSWORD=test', 'postgres:17-alpine'], { stdio: 'ignore' });
    for (let i = 0; i < 90 && psql('select 1').status !== 0; i++) await sleep(500);
    const files = ['tests/stub_supabase.sql', ...fs.readdirSync(path.join(SUPA, 'migrations')).sort().map(f => 'migrations/' + f)];
    db(files.map(f => fs.readFileSync(path.join(SUPA, f), 'utf8')).join('\n'));
    site = await serve(ROOT); site.api = api;
    site.overrides['js/config.js'] = `window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: '${new URL(site.url).origin}', supabaseKey: 'sb_publishable_testlocal0000' };`;
    a = await launch(false, RTC); b = await launch(false, RTC);
    const url = site.url; // comme le site publié : aucun serveur de salle à côté du jeu → salles en ligne choisies seules
    const setup = async (c, name, char, weapon) => {
      await c.send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await c.go(url);
      await c.until(`${$('onboard')}.classList.contains('on')`, 'pseudo ' + name);
      await c.run(`${$('obName')}.value = '${name}'; ${$('obOk')}.click(); return 1;`);
      await c.until(`!${$('tuto')}.hidden`, 'tutoriel'); await c.run(`${$('tutoSkip')}.click(); while (${$('reveal')}.classList.contains('on')) ${$('rvOk')}.click(); return 1;`);
      await c.run(`const s = LR.P.save; s.char = '${char}'; s.weapon = '${weapon}'; s.chars = LR.D.CHARACTERS.map(x => x.id); s.weapons = LR.D.WEAPONS.map(x => x.id); s.opts.tutoBattle = true; LR.P.persist(); ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
      await c.until(`${$('coop')}.classList.contains('on')`, 'écran coop ' + name);
    };
    await setup(a, 'Alice', 'luma', 'blaster'); await setup(b, 'Bruno', 'nova', 'smg');
    await a.run(`${$('coopCreate')}.click(); return 1;`);
    await a.until(`${$('coopCodeShow')}.textContent.length === 5`, 'code de salle (serveur)', 20000);
    const code = await a.run(`return ${$('coopCodeShow')}.textContent;`);
    assert.equal(db(`select count(*) from luma.coop_rooms where code = '${code}'`), '1', 'salle créée côté serveur');
    await b.run(`${$('coopCode')}.value = '${code.toLowerCase()}'; ${$('coopJoin')}.click(); return 1;`);
    const linked = c => c.until(`document.querySelectorAll('.coop-card b').length === 2 && !/Connexion directe|Salle ouverte/.test(${$('coopStatus')}.textContent)`, 'liaison directe', 30000);
    await linked(a); await linked(b);
    assert.ok(await a.run('return !!(LR.Coop && true);'));
    step(`salle ${code} créée sur le serveur, rejointe avec le code en minuscules ; liaison directe WebRTC établie (signalisation : ${calls.lr_coop_poll || 0} relevés SQL)`);

    await a.run(`${$('coopReady')}.click(); return 1;`); await b.run(`${$('coopReady')}.click(); return 1;`);
    await a.until(`!${$('coopGo')}.disabled`, 'tout le monde prêt', 10000);
    await a.run(`${$('coopGo')}.click(); return 1;`);
    await a.until("LR.UI.state() === 'play'", 'partie Alice', 15000); await b.until("LR.UI.state() === 'play' && LR.Battle.mirror", 'partie Bruno', 15000);
    await a.run("window.__god = setInterval(() => { for (const p of LR.Battle.players()) if (!p.dead) { p.inv = 5; p.hp = p.maxHp; } }, 100); return 1;");
    await a.until("LR.Battle.get().enemies.filter(e => !e.dead).length >= 2", 'ennemis', 20000); await sleep(700);
    const ids = await a.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();"), seen = await b.run("return LR.Battle.get().enemies.map(e => e.id).sort().join();");
    const common = ids.split(',').filter(x => seen.split(',').includes(x)).length;
    assert.ok(common >= ids.split(',').length - 1, `ennemis communs : ${ids} / ${seen}`);
    const ax0 = await a.run('return LR.Battle.players()[1].x;');
    await b.run('LR.Battle.setStick(-1, 0); return 1;'); await sleep(700); await b.run('LR.Battle.setStick(0, 0); return 1;'); await sleep(300);
    const ax1 = await a.run('return LR.Battle.players()[1].x;');
    assert.ok(ax1 < ax0 - 60, `Bruno bouge chez l’hôte ${Math.round(ax0)} → ${Math.round(ax1)}`);
    await a.run("const P = LR.Battle.player(); P.x = 40; window.__d0 = LR.Battle.get().enemies.reduce((s, e) => s + (e.maxHp - Math.max(0, e.hp)), 0) + LR.Battle.get().kills * 1000; const W = LR.Battle.get(), q = LR.Battle.players()[1]; for (const e of W.enemies) if (!e.dead) { e.x = q.x + 120; e.alt = 0; } return 1;");
    await b.run('LR.Battle.pressAttack(); return 1;'); await sleep(1500); await b.run('LR.Battle.releaseAttack(); return 1;');
    const dmg = await a.run("return LR.Battle.get().enemies.reduce((s, e) => s + (e.maxHp - Math.max(0, e.hp)), 0) + LR.Battle.get().kills * 1000 - window.__d0;");
    assert.ok(dmg > 0, 'dégâts de Bruno chez l’hôte : ' + dmg);
    step(`partie lancée : mêmes ennemis (${common}), Bruno bouge et tire chez l’hôte (${Math.round(dmg)} dégâts)`);

    // Coupure : Bruno recharge sa page, puis revient dans la même partie avec REVENIR DANS LA SALLE.
    await b.reload();
    await a.until('LR.Battle.players()[1].away === true', 'Alice voit le départ', 20000);
    await b.until(`${$('hub')}.classList.contains('on') || ${$('news')}.classList.contains('on')`, 'menu de Bruno', 15000);
    await b.run(`if (${$('news')}.classList.contains('on')) ${$('newsOk')}.click(); LR.P.save.opts.tutoBattle = true; ${$('battleBtn')}.click(); await new Promise(r => setTimeout(r, 200)); ${$('friendsBtn')}.click(); return 1;`);
    await b.until(`!${$('coopBackIn')}.hidden`, 'bouton REVENIR'); await b.run(`${$('coopBackIn')}.click(); return 1;`);
    await b.until("LR.UI.state() === 'play' && LR.Battle.mirror && LR.Battle.players().length === 2", 'Bruno de retour en jeu', 40000);
    await a.until('LR.Battle.players()[1].away === false', 'Alice voit le retour', 15000);
    step('coupure : Bruno recharge sa page, Alice continue ; Bruno revient dans la même partie (nouvelle liaison négociée par le serveur)');

    // L'hôte quitte : la salle est fermée sur le serveur.
    await a.run("LR.Battle.get().phase = 'done'; return 1;");
    await a.run(`LR.UI.go && LR.UI.go('coop'); ${$('coopBack')}.click(); return 1;`);
    for (let i = 0; i < 60 && db(`select count(*) from luma.coop_rooms where code = '${code}'`) !== '0'; i++) await sleep(200);
    assert.equal(db(`select count(*) from luma.coop_rooms where code = '${code}'`), '0', 'salle fermée sur le serveur');
    step('Alice ferme la salle : supprimée côté serveur');
    assert.deepEqual(a.errors, []); assert.deepEqual(b.errors, []);
    console.log('Coop en ligne (local, deux Chrome) : SUCCÈS — essai réel entre deux réseaux encore à faire');
  } finally { if (a) await a.close(); if (b) await b.close(); if (site) site.close(); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); }
})().catch(e => { console.error(e.message || e); spawnSync('docker', ['rm', '-f', NAME], { stdio: 'ignore' }); process.exit(1); });
