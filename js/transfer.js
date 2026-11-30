// Transfert d'une sauvegarde entre deux appareils, sur le système d'origine (fichier ou code, sans serveur ni compte).
// Module pur : lecture vérifiée, comparaison des deux progressions et empreinte de contrôle.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const D = node ? require('./data.js') : root.LR.D;

  // Empreinte courte (FNV-1a) : détecte un fichier abîmé ou modifié par erreur. Ce n'est pas une protection contre la triche.
  function checksum(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }
  const version = v => String(v || '0').split('.').map(n => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = version(a), y = version(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

  // Lit un fichier ou un code et le contrôle AVANT toute modification. Lève une erreur lisible si quelque chose cloche.
  function read(text) {
    const save = D.decodeSave(text); // format et nettoyage des données externes (déjà en place depuis l'origine)
    let json = String(text).trim();
    if (json[0] !== '{') json = new TextDecoder().decode(Uint8Array.from(atob(json.replace(/\s+/g, '')), c => c.charCodeAt(0)));
    const obj = JSON.parse(json);
    if (obj.sum && obj.sum !== checksum(JSON.stringify(obj.save))) throw new Error('Fichier abîmé : recommence l’envoi depuis l’autre appareil');
    if (obj.save.appVersion && newer(obj.save.appVersion, D.VERSION)) throw new Error('Sauvegarde d’une version plus récente : mets d’abord le jeu à jour sur cet appareil');
    return { save, date: typeof obj.date === 'string' ? obj.date : null, checked: !!obj.sum };
  }

  const keys = o => Object.keys(o || {});
  const total = (o, f) => Object.values(o || {}).reduce((a, v) => a + (Number(f ? f(v) : v) || 0), 0);
  // [libellé, valeur, compte comme progression]
  const NUMBERS = [
    ['Niveau', s => D.levelInfo(s.xp).level, true], ['XP', s => s.xp, true], ['Éclats', s => s.coins, true],
    ['Record RUN', s => s.best, true], ['Meilleure distance', s => s.bestDist, true], ['Meilleure vague', s => s.bestWave, true],
    ['Record EASY', s => (s.easy || {}).best || 0, true], ['Record HARDCORE', s => (s.hard || {}).best || 0, true],
    ['Parties jouées', s => (s.stats || {}).games || 0, true], ['Missions accomplies', s => s.completed, true],
    ['Boss vaincus', s => total(s.bosses, b => b.kills), true], ['Améliorations', s => total(s.upgrades), true],
    ['Jetons', s => s.boosts, false], ['Vies EASY', s => s.lives, false],
  ];
  const SETS = [
    ['Personnages', s => s.chars], ['Apparences', s => s.skins], ['Armes', s => s.weapons], ['Compétences', s => s.skills],
    ['Reliques et objets', s => s.items], ['Thèmes', s => s.themes], ['Succès', s => keys(s.ach)],
  ];
  // Compare la progression de cet appareil (here) à celle reçue (there). Rien n'est fusionné : le joueur choisit.
  // verdict : 'identique', 'avance' (rien n'est perdu), 'recul' (on ne fait que perdre), 'conflit' (gains et pertes).
  function compare(here, there) {
    const rows = []; let lost = false, gained = false;
    for (const [label, get, counts] of NUMBERS) {
      const a = Number(get(here)) || 0, b = Number(get(there)) || 0;
      const row = { label, here: a, there: b, lost: counts && b < a, gained: counts && b > a };
      lost = lost || row.lost; gained = gained || row.gained; rows.push(row);
    }
    for (const [label, get] of SETS) {
      const a = get(here) || [], b = get(there) || [], missing = a.filter(id => !b.includes(id)), extra = b.filter(id => !a.includes(id));
      const row = { label, here: a.length, there: b.length, lost: missing.length > 0, gained: extra.length > 0, missing: missing.length };
      lost = lost || row.lost; gained = gained || row.gained; rows.push(row);
    }
    return { rows, verdict: lost && gained ? 'conflit' : lost ? 'recul' : gained ? 'avance' : 'identique' };
  }
  const fileName = save => `luma-rush-sauvegarde-niveau-${D.levelInfo(save.xp).level}.json`;

  const api = { checksum, read, compare, fileName, newer };
  if (node) module.exports = api;
  else (root.LR = root.LR || {}).Transfer = api;
})(typeof window !== 'undefined' ? window : globalThis);
