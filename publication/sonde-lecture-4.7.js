/* Luma Rush — SONDE DE LECTURE (récupération progressive, étape 0). LECTURE SEULE. N'affiche, ne copie et n'envoie AUCUN jeton.
   But : vérifier, avec TA session 4.7, ce que la récupération lira sur l'ancienne base (forme réelle des données), avant toute migration.
   Mode d'emploi : publication/INSTRUCTIONS-SONDE.md. Ouvre le jeu publié (4.7) SANS toucher à CLASSEMENT ni lancer de partie
   (ces gestes écrivent sur le serveur), puis colle tout ce fichier dans la console de la page.
   Ce que fait la sonde : 2 sortes d'appels en lecture (lr_my_groups, lr_board : fonctions STABLE, incapables d'écrire), avec la session
   déjà présente. Elle ne rafraîchit PAS la session (aucune rotation de jeton), ne crée aucun compte, n'écrit rien dans localStorage. */
(async () => {
  const ATTENDU = 'https://whnqusvoeplokkhnrihn.supabase.co';
  const BASE = String((window.LR && LR.CONFIG && LR.CONFIG.supabaseUrl) || '').replace(/\/+$/, ''), KEY = LR.CONFIG && LR.CONFIG.supabaseKey;
  let pend = 0; try { pend = (JSON.parse(localStorage.getItem('luma-online-pending')) || []).length; } catch (e) { /* illisible */ }
  const out = { ok: false, base: BASE, version: (window.LR && LR.D && LR.D.VERSION) || '?', scoresEnAttente: pend, verifications: [], groupes: [] };
  const fin = msg => { out.message = msg; console.log('[sonde] ' + msg + ` · version ${out.version} · scores en attente : ${out.scoresEnAttente}`); console.table(out.verifications); if (out.groupes.length) console.table(out.groupes); return out; };
  if (BASE !== ATTENDU) return fin('Arrêt : cette page ne vise pas l’ancienne base (' + BASE + ').');
  let s = null; try { s = JSON.parse(localStorage.getItem('luma-online-session')); } catch (e) { /* illisible */ }
  if (!s || s.url !== BASE || !s.access_token) return fin('Aucune session 4.7 sur cet appareil : rien ne serait récupérable ici.');
  const reste = Math.round((s.expires_at - Date.now()) / 60000);
  out.minutesRestantes = reste;
  if (!(reste > 2)) return fin(`Arrêt sans aucun appel : ta session est à rafraîchir (${reste > 0 ? 'expire dans moins de 3 min' : 'expirée depuis ' + -reste + ' min'}). La sonde ne la rafraîchit pas. Session présente : oui.`);
  const call = async (fn, args) => {
    const r = await fetch(BASE + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    const t = await r.text(); if (!r.ok) throw new Error(fn + ' : HTTP ' + r.status); return t ? JSON.parse(t) : null;
  };
  const check = (nom, ok) => { out.verifications.push({ verification: nom, resultat: ok ? 'OK' : 'NON CONFORME' }); return ok; };
  const avant = JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]));
  try {
    const groups = await call('lr_my_groups');
    check('lr_my_groups renvoie une liste', Array.isArray(groups));
    for (const g of groups || []) {
      check(`groupe ${out.groupes.length + 1} : id, nom, code, owner, members`, typeof g.id === 'string' && typeof g.name === 'string' && /^[A-HJ-NP-Z2-9]{10}$/.test(g.code) && typeof g.owner === 'boolean' && Number.isInteger(g.members));
      const rows = await call('lr_board', { p_group: g.id }), mine = Array.isArray(rows) && rows.find(r => r.me === true);
      check(`groupe ${out.groupes.length + 1} : ma ligne (me, id, run, battle)`, !!mine && typeof mine.id === 'string' && 'run' in mine && 'battle' in mine);
      out.groupes.push({ nom: g.name, membres: g.members, createur: g.owner ? 'oui' : 'non', 'mon RUN': mine && mine.run ? mine.run.score : '—', 'ma vague BATTLE': mine && mine.battle ? mine.battle.wave : '—' });
    }
    check('localStorage inchangé par la sonde', JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])) === avant);
    out.ok = out.verifications.every(v => v.resultat === 'OK');
    return fin(out.ok ? `Forme conforme : ${out.groupes.length} groupe(s) récupérable(s). Rien n’a été modifié.` : 'Forme NON conforme : ne pas lancer la récupération, me transmettre ce tableau (il ne contient aucun jeton).');
  } catch (e) { return fin('Lecture impossible (' + e.message + '). Rien n’a été modifié.'); }
})();
