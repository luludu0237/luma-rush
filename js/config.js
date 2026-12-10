/* Luma Rush 4.9 — configuration PUBLIQUE de production (nouvelle base) + récupération progressive depuis l'ancienne base.
   Seules l'URL et la clé « publishable » vont ici (faites pour être visibles ; la base est protégée par les règles du serveur).
   NE JAMAIS mettre de clé « secret » ou « service_role ».
   - recoverFrom : l'ANCIENNE base, en lecture seule avec la propre session de chaque joueur (jamais écrite, aucune inscription).
   - coopMaintenance : la COOP en ligne est fermée temporairement (retirer la ligne pour la rouvrir). */
'use strict';
(function (LR) {
  LR.CONFIG = {
    supabaseUrl: 'https://zfhjrlhabdfbhwmaafjx.supabase.co',
    supabaseKey: 'sb_publishable_-ZNMlMjWi0btPJ987YpXyA_w8HgqCnj',
    recoverFrom: { supabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co', supabaseKey: 'sb_publishable_qAxrWqQEIR7WkUGMeckKXg_LinRqVZf' },
    coopMaintenance: true,
  };
})(window.LR = window.LR || {});
