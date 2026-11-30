/* Luma Rush — envoi des avis et signalements. Règle : « envoyé » ne s'affiche que si le serveur renvoie la référence enregistrée. */
'use strict';
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  // Identité propre aux signalements : envoyer un avis n'inscrit pas le joueur au classement entre amis.
  const SESSION = 'luma-report-session';
  const KINDS = { bug: 'Bug', avis: 'Avis', amelioration: 'Amélioration', suggestion: 'Idée', note: 'Note' };
  const MODES = { battle: 'Battle', run: 'RUN', aventure: 'Aventure', multi: 'Multijoueur', autre: 'Autre' };
  const SHOT_MAX = 290000;
  const MESSAGES = {
    absent: 'La réception en ligne n’est pas encore activée. Rien n’a été envoyé : copie ou partage ton message.',
    incertain: 'Le serveur n’a pas confirmé la réception. Ton message est conservé : réessaie, il ne sera pas compté deux fois.',
    trop_de_signalements: 'Trop de messages en peu de temps. Réessaie plus tard : ton texte est conservé.',
    signalement_invalide: 'Message refusé par le serveur : écris au moins 5 caractères.',
    capture_refusee: 'Capture refusée par le serveur. Retire-la puis réessaie.',
    anonyme_desactive: 'La réception en ligne n’est pas encore activée. Rien n’a été envoyé : copie ou partage ton message.',
  };
  const fail = code => ({ ok: false, code, text: MESSAGES[code] || MESSAGES.incertain });
  // Contrôle avant envoi (le serveur revérifie tout) : null si le message est envoyable.
  function problem(d) {
    if (d.kind === 'note') return d.rating >= 1 && d.rating <= 5 ? null : 'Choisis une note de 1 à 5';
    return String(d.message || '').trim().length >= 5 ? null : 'Écris d’abord ton message';
  }
  async function send(client, d, wait = 15000) {
    if (!client.configured) return fail('absent');
    let timer;
    try {
      const r = await Promise.race([
        client.rpc('lr_report', { p_kind: d.kind, p_mode: d.mode, p_message: String(d.message || '').trim().slice(0, 1500), p_name: d.name, p_version: d.version, p_device: String(d.device).slice(0, 160),
          p_rating: d.kind === 'note' ? d.rating : null, p_shot: d.shot || null }),
        new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new Error('delai'), { code: 'incertain' })), wait); }),
      ]);
      if (!r || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(r.id)) return fail('incertain');
      const ref = r.id.slice(0, 8).toUpperCase();
      return { ok: true, ref, text: `Bien reçu par le serveur ✓ Référence ${ref}` };
    } catch (e) { return fail(e.code === 'base_absente' ? 'absent' : e.code); } finally { clearTimeout(timer); }
  }
  // Capture réduite et réencodée sur l'appareil : plus légère, et sans les métadonnées de la photo (lieu, appareil).
  async function shrink(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas');
      for (const [side, q] of [[1280, 0.72], [1024, 0.66], [800, 0.6], [640, 0.5]]) {
        const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', q);
        if (data.length <= SHOT_MAX) return data;
      }
      return null;
    } catch (e) { return null; } finally { URL.revokeObjectURL(url); }
  }
  const api = { SESSION, KINDS, MODES, SHOT_MAX, MESSAGES, problem, send, shrink };
  if (node) module.exports = api;
  else (root.LR = root.LR || {}).Feedback = api;
})(typeof window !== 'undefined' ? window : globalThis);
