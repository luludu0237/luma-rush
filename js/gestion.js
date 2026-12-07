/* Luma Rush — gestion des signalements (propriétaire uniquement : le serveur refuse tous les autres).
   Tout texte reçu des joueurs est affiché avec textContent : jamais interprété comme du HTML. */
'use strict';
(() => {
  const F = LR.Feedback, client = LR.Online.separate(F.SESSION), $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const STATUS = { nouveau: 'Nouveau', en_cours: 'En cours', corrige: 'Corrigé', ecarte: 'Écarté' };
  const SEVERITY = { a_trier: 'À trier', mineur: 'Mineur', genant: 'Gênant', bloquant: 'Bloquant' };
  const NOTIF = { demandee: 'notification demandée', non_configuree: 'notification non configurée', erreur: 'notification en échec' };
  const select = (map, value, label) => { const s = el('select'); s.setAttribute('aria-label', label); for (const [k, v] of Object.entries(map)) { const o = el('option', v); o.value = k; s.append(o); } s.value = value; return s; };
  for (const [id, map] of [['fStatus', STATUS], ['fKind', F.KINDS]]) for (const [k, v] of [['', 'Tous'], ...Object.entries(map)]) { const o = el('option', v); o.value = k; $(id).append(o); }

  // Identifiant de cet appareil, à inscrire une fois comme propriétaire.
  function uid() {
    try { const t = JSON.parse(localStorage.getItem(F.SESSION)).access_token; return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch (e) { return null; }
  }
  function card(r) {
    const a = el('article', null, r.severity);
    a.append(el('b', `${F.KINDS[r.kind] || r.kind} · ${F.MODES[r.mode] || r.mode}${r.rating ? ` · ${r.rating}/5` : ''}`));
    a.append(el('div', null));
    a.lastChild.append(el('small', `${r.name} · ${new Date(r.created_at).toLocaleString('fr-FR')} · version ${r.version} · ${r.device} · ${NOTIF[r.notif] || r.notif}`));
    if (r.message) a.append(el('p', r.message));
    const status = select(STATUS, r.status, 'Statut'), severity = select(SEVERITY, r.severity, 'Gravité'), topic = el('input'), save = el('button', 'Enregistrer');
    topic.value = r.topic; topic.maxLength = 60; topic.placeholder = 'Sujet (regroupe les bugs récurrents)'; topic.setAttribute('aria-label', 'Sujet'); topic.setAttribute('list', 'knownTopics');
    save.onclick = async () => {
      save.disabled = true;
      try { await client.rpc('lr_report_update', { p_id: r.id, p_status: status.value, p_severity: severity.value, p_topic: topic.value }); await load(); }
      catch (e) { save.disabled = false; $('state').textContent = 'Enregistrement impossible : ' + e.message; }
    };
    const row = el('div', null, 'row'); row.append(status, severity, topic, save);
    if (r.has_shot) {
      const show = el('button', 'Voir la capture');
      show.onclick = async () => {
        const data = await client.rpc('lr_report_shot', { p_id: r.id }).catch(() => null);
        if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data || '')) { $('state').textContent = 'Capture illisible.'; return; }
        const img = el('img'); img.alt = 'Capture envoyée par le joueur'; img.src = data; a.append(img); show.remove();
      };
      row.append(show);
    }
    a.append(row);
    return a;
  }
  async function load() {
    $('owner').textContent = ''; $('list').textContent = ''; $('topics').textContent = '';
    if (!client.configured) { $('state').textContent = 'Aucun serveur configuré dans js/config.js.'; return; }
    let data;
    try { data = await client.rpc('lr_reports_list', { p_status: $('fStatus').value || null }); }
    catch (e) {
      if (e.code !== 'interdit') { $('state').textContent = e.code === 'base_absente' ? 'La table des signalements n’est pas encore installée (voir supabase/README.md).' : 'Lecture impossible : ' + e.message; return; }
      $('state').textContent = 'Cet appareil n’est pas propriétaire. Dans Supabase → SQL Editor, exécute une seule fois, puis actualise :';
      $('owner').append(el('code', `insert into luma.owners values ('${uid()}');`));
      $('filters').hidden = false; return;
    }
    $('filters').hidden = false;
    const kind = $('fKind').value, rows = data.reports.filter(r => !kind || r.kind === kind);
    $('state').textContent = `${rows.length} message(s) affiché(s) (200 plus récents au maximum).`;
    const known = el('datalist'); known.id = 'knownTopics';
    if (data.topics.length) $('topics').append(el('h2', 'Sujets récurrents'));
    for (const t of data.topics) { $('topics').append(el('div', `${t.topic} : ${t.total} signalement(s), ${t.open} non résolu(s)`)); const o = el('option'); o.value = t.topic; known.append(o); }
    $('topics').append(known);
    for (const r of rows) $('list').append(card(r));
  }
  // Classement mondial : masquer ou réafficher un joueur (pseudo abusif, score suspect). Le joueur n'est jamais supprimé.
  async function loadWorld() {
    $('wList').textContent = '';
    if (!client.configured) return;
    const m = $('wMode').value;
    let rows;
    try { rows = await client.rpc('lr_world_admin', { p_mode: m, p_page: 0 }); }
    catch (e) {
      $('wState').textContent = e.code === 'interdit' ? 'Cet appareil n’est pas propriétaire. Dans Supabase → SQL Editor, exécute une seule fois, puis actualise :' : e.code === 'base_absente' ? 'Classement mondial non installé (supabase/README.md).' : 'Lecture impossible : ' + e.message;
      if (e.code === 'interdit') $('wList').append(el('code', `insert into luma.owners values ('${uid()}') on conflict do nothing;`));
      return;
    }
    $('wState').textContent = `${rows.length} joueur(s) classé(s) affiché(s) (100 premiers, masqués compris).`;
    rows.forEach((r, i) => {
      const a = el('article', null, r.hidden ? 'bloquant' : ''), b = el('button', r.hidden ? 'Réafficher' : 'Masquer');
      a.append(el('b', `${i + 1}. ${r.name}`), el('small', ` · ${m === 'battle' ? 'vague ' + r.wave + ' · ' : ''}${r.score} pts${m === 'run' ? ' · ' + r.dist + ' m' : ''}${r.hidden ? ' · MASQUÉ' : ''}${r.visible ? '' : ' · retiré par le joueur'}`));
      b.onclick = async () => {
        b.disabled = true;
        try { await client.rpc('lr_world_hide', { p_user: r.id, p_hidden: !r.hidden }); await loadWorld(); }
        catch (e) { b.disabled = false; $('wState').textContent = 'Modification impossible : ' + e.message; }
      };
      const row = el('div', null, 'row'); row.append(b); a.append(row); $('wList').append(a);
    });
  }
  $('wReload').onclick = loadWorld; $('wMode').onchange = loadWorld;
  loadWorld();
  $('reload').onclick = load; $('fStatus').onchange = load; $('fKind').onchange = load;
  load();
})();
