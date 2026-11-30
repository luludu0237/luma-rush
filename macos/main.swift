// Luma Rush pour macOS : une fenêtre native qui affiche le jeu (embarqué dans l'app) avec le moteur WebKit du système.
// Aucune dépendance. Les sauvegardes (localStorage) sont conservées par WebKit dans le profil de l'app (identifiant com.lumarush.mac).
import Cocoa
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKDownloadDelegate {
    private var window: NSWindow!
    private var web: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()                 // stockage persistant : les sauvegardes survivent aux redémarrages
        config.mediaTypesRequiringUserActionForPlayback = []  // musique et effets sonores du jeu
        config.applicationNameForUserAgent = "LumaRushMac/3.3"  // le jeu sait qu'il tourne dans l'app Mac
        web = WKWebView(frame: .zero, configuration: config)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.allowsMagnification = false
        if #available(macOS 12.0, *) { web.underPageBackgroundColor = Self.background }

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 800),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "Luma Rush"
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.backgroundColor = Self.background
        window.minSize = NSSize(width: 640, height: 420)
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("LumaRushWindow")
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)

        let dir = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
        web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    static let background = NSColor(srgbRed: 7 / 255, green: 2 / 255, blue: 26 / 255, alpha: 1)

    // <input type="file"> : choix du fichier de sauvegarde à importer.
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = false
        panel.canChooseDirectories = false
        panel.begin { completionHandler($0 == .OK ? panel.urls : nil) }
    }

    // Téléchargements (export de la sauvegarde) : on demande où enregistrer le fichier.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? "") {
            NSWorkspace.shared.open(url)  // un lien externe s'ouvre dans le navigateur, pas dans le jeu
            decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        panel.begin { completionHandler($0 == .OK ? panel.url : nil) }
    }

    // Si le moteur web plante, on recharge le jeu (les sauvegardes sont déjà sur disque).
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    private func buildMenu() {
        let main = NSMenu()
        func item(_ title: String, _ action: Selector?, _ key: String, _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: key); i.keyEquivalentModifierMask = mods; return i
        }
        func sub(_ title: String, _ items: [NSMenuItem]) {
            let m = NSMenu(title: title); items.forEach { m.addItem($0) }
            let holder = NSMenuItem(); holder.submenu = m; main.addItem(holder)
        }
        sub("Luma Rush", [
            item("À propos de Luma Rush", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""),
            .separator(),
            item("Masquer Luma Rush", #selector(NSApplication.hide(_:)), "h"),
            item("Quitter Luma Rush", #selector(NSApplication.terminate(_:)), "q"),
        ])
        sub("Édition", [  // copier-coller du code de sauvegarde
            item("Couper", #selector(NSText.cut(_:)), "x"),
            item("Copier", #selector(NSText.copy(_:)), "c"),
            item("Coller", #selector(NSText.paste(_:)), "v"),
            item("Tout sélectionner", #selector(NSText.selectAll(_:)), "a"),
        ])
        sub("Présentation", [item("Plein écran", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        sub("Fenêtre", [
            item("Réduire", #selector(NSWindow.performMiniaturize(_:)), "m"),
            item("Fermer", #selector(NSWindow.performClose(_:)), "w"),
        ])
        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
