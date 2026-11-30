// Banc d'essai : charge le jeu dans WebKit (le moteur de Safari et de l'app Mac), sans fenêtre visible, et exécute des vérifications.
// Non livré dans l'application. Usage :
//   swiftc -O tools/webkit_selftest.swift -o /tmp/luma_webkit_test && /tmp/luma_webkit_test "dist/Luma Rush.app/Contents/Resources/web" [largeur hauteur]
import Cocoa
import WebKit

let args = CommandLine.arguments
let dir = URL(fileURLWithPath: args.count > 1 ? args[1] : "dist/Luma Rush.app/Contents/Resources/web", isDirectory: true)
let width = args.count > 3 ? Double(args[2]) ?? 1280 : 1280, height = args.count > 3 ? Double(args[3]) ?? 800 : 800

let script = """
const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 60 && Object.keys(LR.E.IMG).length + LR.E.assetErrors.length < 17; i++) await sleep(100);
out.userAgent = navigator.userAgent;
out.images = Object.keys(LR.E.IMG).length; out.imageErrors = LR.E.assetErrors;
out.previousRunMarker = localStorage.getItem('luma-selftest');
localStorage.setItem('luma-selftest', new Date().toISOString());
out.saveWritten = !!localStorage.getItem('luma-rush-v2');
out.css = ['inset: 0', 'backdrop-filter: blur(2px)', '-webkit-backdrop-filter: blur(2px)', 'color: color-mix(in srgb, red 50%, blue)'].map(c => c + ' → ' + CSS.supports(c));
out.webAudio = !!(window.AudioContext || window.webkitAudioContext);
const D = LR.D, P = LR.P, s = P.save;
const before = JSON.stringify(s);
s.coins = 5000; const buy = D.buy(s, 'skill', 'laser'); out.purchase = buy.ok && s.coins === 4100 && s.skills.includes('laser');
out.transfer = D.decodeSave(D.encodeSave(s)).coins === 4100;
const errors = [];
const time = (fn, n) => { const t0 = performance.now(); for (let i = 0; i < n; i++) fn(); return (performance.now() - t0) / n; };
// RUN : 90 s de jeu simulé avec un boss, rendu complet à chaque image
s.loadout = ['shield', 'laser', null];
document.getElementById('runBtn').click(); await sleep(50); document.getElementById('startBtn').click(); await sleep(50);
const R = LR.Run.get(); let frames = 0;
const runFrame = () => { R.grace = 999; LR.Run.update(1 / 120); LR.Run.update(1 / 120); LR.Run.render(LR.E.ctx); frames++; if (frames === 300) R.score = R.nextBoss; if (frames % 600 === 0) { LR.G.slots[1].cd = 0; LR.Run.useSkill(1); } };
try { out.runMsPerFrame = +time(runFrame, 5400).toFixed(2); } catch (e) { errors.push('RUN ' + e); }
out.run = { dist: Math.round(R.dist / 40), bossesBeaten: R.bossCount, boss: R.boss && R.boss.id };
// BATTLE : 90 s simulées avec un personnage de mêlée, vagues et boss
s.char = 'striker'; if (!s.chars.includes('striker')) s.chars.push('striker');
LR.UI.onDeath(); await sleep(1300);
document.getElementById('resMenuBtn').click(); await sleep(50);
document.getElementById('battleBtn').click(); await sleep(50); document.getElementById('startBtn').click(); await sleep(50);
const Bt = LR.Battle, W = Bt.get(); let bf = 0;
const battleFrame = () => {
  W.shield = 999; Bt.input.attack = true; const PL = Bt.player();
  const tgt = W.boss && W.boss.state === 'fight' ? W.boss : W.enemies.filter(e => !e.dead)[0];
  Bt.input.left = Bt.input.right = false; if (tgt) { const d = tgt.x - PL.x; if (Math.abs(d) > 50 || Math.sign(d) !== PL.facing) { Bt.input.right = d > 0; Bt.input.left = d < 0; } }
  Bt.update(1 / 120); Bt.update(1 / 120); Bt.render(LR.E.ctx); bf++;
  if (Bt.needsBoost()) { Bt.pickBoost(Bt.offerBoosts()[0].id); if (W.wave === 1) W.wave = 4; }
};
try { out.battleMsPerFrame = +time(battleFrame, 5400).toFixed(2); } catch (e) { errors.push('BATTLE ' + e); }
out.battle = { wave: W.wave, kills: W.kills, bossesBeaten: W.bossCount };
out.canvas = [LR.E.cvs.width, LR.E.cvs.height];
out.errors = errors;
// remet la sauvegarde de test dans son état d'origine
const orig = JSON.parse(before); for (const k of Object.keys(s)) delete s[k]; Object.assign(s, orig); P.persist();
return JSON.stringify(out, null, 1);
"""

final class Runner: NSObject, WKNavigationDelegate {
    let window: NSWindow, web: WKWebView
    override init() {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.applicationNameForUserAgent = "LumaRushMac/selftest"
        cfg.mediaTypesRequiringUserActionForPlayback = []
        window = NSWindow(contentRect: NSRect(x: -10000, y: -10000, width: width, height: height), styleMask: [.borderless], backing: .buffered, defer: false)
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: height), configuration: cfg)
        super.init()
        window.contentView = web
        web.navigationDelegate = self
        window.orderBack(nil)
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .success(let v): print(v as? String ?? "\(String(describing: v))"); exit(0)
            case .failure(let e): print("ÉCHEC JS : \(e)"); exit(1)
            }
        }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { print("ÉCHEC chargement : \(error)"); exit(1) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { print("ÉCHEC chargement : \(error)"); exit(1) }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)  // aucune icône dans le Dock, aucune fenêtre visible
let runner = Runner()
DispatchQueue.main.asyncAfter(deadline: .now() + 240) { print("ÉCHEC : délai dépassé"); exit(2) }
app.run()
