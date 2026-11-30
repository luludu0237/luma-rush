// Vrai serveur Supabase local et jetable, pour tester les comptes : PostgreSQL + GoTrue (Supabase Auth) + PostgREST,
// avec les images Docker DÉJÀ présentes (aucun téléchargement). Seuls la passerelle d'API (à la place de Kong) et la
// boîte e-mail (les vrais messages du serveur sont capturés ici, rien ne sort de la machine) sont écrits ici.
// Aucun contact avec le projet Supabase en ligne.
'use strict';
const http = require('node:http'), net = require('node:net'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), MIGRATIONS = path.join(ROOT, 'supabase', 'migrations');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const imageId = name => docker('images', '--format', '{{.ID}} {{.Repository}}:{{.Tag}}').split('\n').find(l => l.includes(name))?.split(' ')[0];

function unavailable() {
  if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) return 'Docker n’est pas lancé.';
  if (!imageId('postgres:17-alpine') || !imageId('supabase/gotrue') || !imageId('supabase/postgrest')) return 'Images Docker nécessaires absentes (aucun téléchargement automatique).';
  if (!fs.existsSync(MIGRATIONS)) return 'Dossier supabase/ absent.';
  return null;
}

const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const jwt = (payload, secret) => { const body = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(payload); return body + '.' + crypto.createHmac('sha256', secret).update(body).digest('base64url'); };

// Boîte e-mail : un serveur SMTP minimal qui garde les messages envoyés par GoTrue.
function mailbox() {
  const mails = [];
  const server = net.createServer(sock => {
    let data = false, buf = '', to = '', body = '';
    sock.write('220 boite-locale\r\n');
    sock.on('data', chunk => {
      buf += chunk.toString('utf8');
      let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (data) {
          if (line === '.') { data = false; mails.push({ to, raw: body }); body = ''; sock.write('250 ok\r\n'); }
          else body += (line.startsWith('..') ? line.slice(1) : line) + '\n';
        } else if (/^(EHLO|HELO)/i.test(line)) sock.write('250 boite-locale\r\n');
        else if (/^RCPT TO/i.test(line)) { to = /<([^>]*)>/.exec(line)?.[1] || ''; sock.write('250 ok\r\n'); }
        else if (/^DATA/i.test(line)) { data = true; sock.write('354 envoyez\r\n'); }
        else if (/^QUIT/i.test(line)) { sock.write('221 fin\r\n'); sock.end(); }
        else sock.write('250 ok\r\n');
      }
    });
    sock.on('error', () => {});
  });
  const decode = raw => raw.replace(/=\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, '&');
  // Attend le prochain message pour cette adresse et renvoie son lien de vérification.
  const link = async (to, after = 0, ms = 15000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const found = mails.slice(after).filter(m => m.to === to).pop();
      if (found) { const url = /href="([^"]*\/auth\/v1\/verify[^"]*)"/.exec(decode(found.raw))?.[1]; if (url) return url; }
      await sleep(100);
    }
    throw new Error('aucun e-mail reçu pour ' + to);
  };
  return new Promise(ok => server.listen(0, '0.0.0.0', () => ok({ port: server.address().port, mails, link, count: () => mails.length, close: () => server.close() })));
}

// siteUrl : adresse du jeu, vers laquelle les liens des e-mails renvoient.
async function start({ siteUrl, log = () => {} }) {
  const id = 'lumarush-comptes-' + process.pid + '-' + crypto.randomBytes(3).toString('hex'), network = id + '-reseau';
  const names = { db: id + '-db', auth: id + '-auth', rest: id + '-rest' };
  const secret = crypto.randomBytes(32).toString('hex'), pw = crypto.randomBytes(12).toString('hex'); // jetables
  const anonKey = jwt({ role: 'anon', iss: 'local', exp: Math.floor(Date.now() / 1000) + 7200 }, secret);
  const mail = await mailbox();
  const ports = {};
  const gateway = { offline: false };
  const proxy = http.createServer((req, res) => {
    // Noms en minuscules : ils remplacent ceux du serveur au lieu de s'y ajouter (un doublon est refusé par le navigateur).
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS' };
    if (gateway.offline) { req.socket.destroy(); return; }
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    const m = /^\/(auth|rest)\/v1(\/.*)$/.exec(req.url);
    if (!m) { res.writeHead(404, cors); res.end(); return; }
    const isLink = m[1] === 'auth' && m[2].startsWith('/verify') && req.method === 'GET';
    if (!isLink && req.headers.apikey !== anonKey) { res.writeHead(401, cors); res.end('{"message":"cle manquante"}'); return; }
    const headers = Object.assign({}, req.headers, { host: 'localhost' });
    if (m[1] === 'rest' && !headers.authorization) headers.authorization = 'Bearer ' + anonKey;
    const up = http.request({ host: '127.0.0.1', port: ports[m[1]], path: m[2], method: req.method, headers }, r => {
      const out = Object.assign({}, r.headers, cors); delete out['access-control-allow-credentials'];
      res.writeHead(r.statusCode, out); r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502, cors); res.end(); });
    req.pipe(up);
  });
  await new Promise(ok => proxy.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + proxy.address().port;

  const psql = (sql, extra = []) => spawnSync('docker', ['exec', '-i', names.db, 'psql', '-h', '127.0.0.1', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t', ...extra], { input: sql, encoding: 'utf8' });
  const sql = q => { const r = psql(q); if (r.status !== 0) throw new Error(r.stderr); return r.stdout.trim(); };
  const stop = () => { for (const n of Object.values(names)) spawnSync('docker', ['rm', '-f', n], { stdio: 'ignore' }); spawnSync('docker', ['network', 'rm', network], { stdio: 'ignore' }); proxy.closeAllConnections(); proxy.close(); mail.close(); };
  const hostPort = (name, p) => +docker('port', name, String(p)).split('\n')[0].split(':').pop();
  const waitHttp = async (port, p, label) => { for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://127.0.0.1:${port}${p}`)).status < 500) return; } catch (e) { /* pas encore prêt */ } await sleep(500); } throw new Error(label + ' ne répond pas :\n' + spawnSync('docker', ['logs', '--tail', '30', names[label]], { encoding: 'utf8' }).stdout); };

  try {
    docker('network', 'create', network);
    docker('run', '-d', '--pull', 'never', '--name', names.db, '--network', network, '--network-alias', 'db', '-e', 'POSTGRES_PASSWORD=' + pw, imageId('postgres:17-alpine'));
    let ready = false;
    for (let i = 0; i < 120 && !ready; i++) { ready = psql('select 1').status === 0; if (!ready) await sleep(500); }
    if (!ready) throw new Error('base indisponible');
    // Rôles et schéma comme sur un projet Supabase neuf.
    sql(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
      create role authenticator login noinherit password '${pw}'; grant anon, authenticated, service_role to authenticator;
      create role supabase_auth_admin login createrole noinherit password '${pw}';
      create schema auth authorization supabase_auth_admin; alter role supabase_auth_admin set search_path = auth; grant create on database postgres to supabase_auth_admin;
      grant usage on schema public to anon, authenticated;
      alter default privileges in schema public grant execute on functions to anon, authenticated;
      alter default privileges in schema public grant all on tables to anon, authenticated;`);
    const env = {
      GOTRUE_DB_DRIVER: 'postgres', DATABASE_URL: `postgres://supabase_auth_admin:${pw}@db:5432/postgres`, GOTRUE_DB_NAMESPACE: 'auth',
      GOTRUE_API_HOST: '0.0.0.0', PORT: '9999', API_EXTERNAL_URL: url + '/auth/v1', GOTRUE_SITE_URL: siteUrl, GOTRUE_URI_ALLOW_LIST: siteUrl + '**',
      GOTRUE_JWT_SECRET: secret, GOTRUE_JWT_EXP: '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role', GOTRUE_JWT_ISSUER: url + '/auth/v1',
      GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true', GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'false', GOTRUE_PASSWORD_MIN_LENGTH: '8',
      GOTRUE_SMTP_HOST: 'host.docker.internal', GOTRUE_SMTP_PORT: String(mail.port), GOTRUE_SMTP_ADMIN_EMAIL: 'jeu@luma.test', GOTRUE_SMTP_MAX_FREQUENCY: '1s', GOTRUE_RATE_LIMIT_EMAIL_SENT: '1000',
      GOTRUE_MAILER_URLPATHS_CONFIRMATION: '/auth/v1/verify', GOTRUE_MAILER_URLPATHS_RECOVERY: '/auth/v1/verify', GOTRUE_MAILER_URLPATHS_EMAIL_CHANGE: '/auth/v1/verify',
    };
    docker('run', '-d', '--pull', 'never', '--name', names.auth, '--network', network, '--add-host', 'host.docker.internal:host-gateway', '-p', '127.0.0.1::9999', ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), imageId('supabase/gotrue'));
    ports.auth = hostPort(names.auth, 9999);
    await waitHttp(ports.auth, '/health', 'auth');
    log('serveur d’authentification Supabase (GoTrue) prêt');
    // auth.uid() / auth.jwt() lisent les revendications que PostgREST transmet, comme sur Supabase.
    sql(`create or replace function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid $$;
      create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
      grant usage on schema auth to anon, authenticated; grant execute on function auth.uid(), auth.jwt() to anon, authenticated;`);
    sql(fs.readdirSync(MIGRATIONS).sort().map(f => fs.readFileSync(path.join(MIGRATIONS, f), 'utf8')).join('\n'));
    log('migrations du jeu appliquées sur la base jetable');
    docker('run', '-d', '--pull', 'never', '--name', names.rest, '--network', network, '-p', '127.0.0.1::3000',
      '-e', `PGRST_DB_URI=postgres://authenticator:${pw}@db:5432/postgres`, '-e', 'PGRST_DB_SCHEMAS=public', '-e', 'PGRST_DB_ANON_ROLE=anon', '-e', 'PGRST_JWT_SECRET=' + secret, '-e', 'PGRST_JWT_AUD=authenticated', imageId('supabase/postgrest'));
    ports.rest = hostPort(names.rest, 3000);
    await waitHttp(ports.rest, '/', 'rest');
    log('API de données (PostgREST) prête');
  } catch (e) { stop(); throw e; }
  return { url, anonKey, mail, sql, stop, gateway, jwt: p => jwt(p, secret) };
}
module.exports = { start, unavailable, sleep };
