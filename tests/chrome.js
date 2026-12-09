// Pilote minimal du vrai Chrome (protocole DevTools) et petit serveur local jetable. Aucune dépendance.
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawn } = require('node:child_process');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Sert un dossier interchangeable à la même adresse, avec le même cache de 10 minutes que GitHub Pages.
function serve(initial) {
  // overrides : fichiers remplacés à la volée (par exemple la configuration d'un serveur de test).
  // Configuration vide TOUJOURS par défaut : un test ne peut jamais joindre une vraie base (production ancienne ou nouvelle).
  // Les tests qui ont besoin d'un serveur la remplacent par leur faux serveur local (overrides['js/config.js']).
  const state = { root: initial, offline: false, overrides: { 'js/config.js': 'window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: "", supabaseKey: "" };' } };
  const server = http.createServer((req, res) => {
    if (state.offline) { req.socket.destroy(); return; }
    if (state.api && req.method === 'POST') { state.api(req, res); return; }
    let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/luma-rush\/?/, '');
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    if (state.overrides[rel] !== undefined) { res.writeHead(200, { 'Content-Type': TYPES[path.extname(rel)], 'Cache-Control': 'no-store' }); res.end(state.overrides[rel]); return; }
    const file = path.join(state.root, path.normalize(rel));
    if (!file.startsWith(state.root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(Object.assign(state, { url: `http://127.0.0.1:${server.address().port}/luma-rush/`, close: () => { server.closeAllConnections(); server.close(); } }))));
}

// keep : dossier de profil conservé d'un lancement à l'autre (pour vérifier qu'une sauvegarde survit à la fermeture).
// extra : options supplémentaires de Chrome (ex. WebRTC en local pour la coop).
async function launch(keep, extra = []) {
  const profile = keep || fs.mkdtempSync(path.join(os.tmpdir(), 'luma-chrome-'));
  if (keep) fs.rmSync(path.join(profile, 'DevToolsActivePort'), { force: true });
  // --mute-audio : tous les scénarios tournent SANS SON (musique, effets, alertes) ; le système audio du jeu reste intact.
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--mute-audio', ...extra, 'about:blank'], { stdio: 'ignore' });
  // Test interrompu (Ctrl+C, arrêt du processus) : Chrome s'arrête aussi. Un Chrome orphelin a ralenti puis fait échouer des scénarios.
  const stop = () => { try { proc.kill(); } catch (e) { /* déjà arrêté */ } };
  const onSig = () => { stop(); process.exit(130); };
  process.once('exit', stop); process.once('SIGINT', onSig); process.once('SIGTERM', onSig);
  const unhook = () => { process.off('exit', stop); process.off('SIGINT', onSig); process.off('SIGTERM', onSig); }; // retirés à la fermeture : pas d'écouteurs en trop
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  let target;
  for (let i = 0; i < 50 && !target; i++) { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); if (!target) await sleep(100); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const waiting = new Map(), errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { const [ok, ko] = waiting.get(m.id); waiting.delete(m.id); if (m.error) ko(new Error(m.error.message)); else ok(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((ok, ko) => { const n = ++id; waiting.set(n, [ok, ko]); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  const run = async expression => {
    const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expr, label, ms = 20000) => {
    const end = Date.now() + ms; let last;
    while (Date.now() < end) { try { last = await run(`return (${expr});`); if (last) return last; } catch (e) { last = e.message; } await sleep(150); }
    throw new Error(`Délai dépassé : ${label} (dernier résultat : ${last})`);
  };
  const ready = () => until("document.readyState === 'complete' && !!(window.LR && LR.UI && LR.P)", 'jeu chargé');
  const go = async url => { await send('Page.navigate', { url }); await sleep(300); await ready(); };
  const reload = async () => { await run('window.__old = true; return 1;'); await send('Page.reload'); await sleep(300); await until('!window.__old', 'rechargement'); await ready(); };
  const shot = async file => fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const close = async () => { unhook(); try { ws.close(); } catch (e) { /* déjà fermé */ } proc.kill(); await sleep(400); if (!keep) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };
  // Fermeture normale de Chrome (comme quand le joueur quitte l'application).
  const quit = async () => { const gone = new Promise(r => proc.once('exit', r)); send('Browser.close').catch(() => {}); await gone; };
  return { send, run, until, ready, go, reload, shot, close, quit, errors, sleep };
}
module.exports = { serve, launch, sleep, available: () => fs.existsSync(CHROME) };
