// Génère la version de TEST ADMIN de Luma Rush dans dist/admin/ (dossier exclu de git). Jamais à publier comme jeu.
// - drapeau window.LR_ADMIN avant tout script : sauvegarde à part (luma-rush-admin-*), pas de service worker ;
// - panneau js/admin.js chargé juste après la sauvegarde ;
// - configuration en ligne VIDE : aucun classement, aucun serveur, aucune base joignable.
// Lancer : node tools/admin.js
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'dist', 'admin');

function build(out = OUT) {
  fs.rmSync(out, { recursive: true, force: true });
  for (const dir of ['js', 'css', 'assets', 'icons']) fs.cpSync(path.join(ROOT, dir), path.join(out, dir), { recursive: true });
  fs.writeFileSync(path.join(out, 'js', 'config.js'), 'window.LR = window.LR || {}; LR.CONFIG = { supabaseUrl: "", supabaseKey: "" }; // version de test ADMIN : hors ligne\n');
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const first = html.indexOf('<script'), prog = '<script src="js/progress.js?v=4.9.1"></script>';
  if (first < 0 || !html.includes(prog)) throw new Error('index.html : points d’insertion introuvables');
  html = html.slice(0, first) + '<script>window.LR_ADMIN = true;</script>\n' + html.slice(first);
  html = html.replace(prog, prog + '\n<script src="js/admin.js"></script>').replace(/(src|href)="([^"?]+)\?v=[^"]*"/g, '$1="$2"');
  // Pas d'écrans de démarrage ni de grandes icônes d'installation : la version de test ne s'installe pas.
  for (const f of fs.readdirSync(path.join(out, 'icons'))) if (!['favicon-32.png', 'apple-touch-icon.png'].includes(f)) fs.rmSync(path.join(out, 'icons', f));
  html = html.replace(/<link rel="apple-touch-startup-image"[^>]*>\n?/g, '');
  html = html.replace(/<link rel="manifest"[^>]*>/, '').replace(/<title>[^<]*<\/title>/, '<title>Luma Rush 4.9 · ADMIN (test)</title>\n<meta name="claude:search" content="Version de test du jeu d’action néon Luma Rush, avec un panneau de test pour lancer des mondes, des boss et des vagues. Jeu de plateforme et de combat en pixel art, sur fond sombre aux couleurs néon.">');
  fs.writeFileSync(path.join(out, 'index.html'), html);
  return out;
}
module.exports = { build };
if (require.main === module) console.log('Version de test ADMIN : ' + build());
