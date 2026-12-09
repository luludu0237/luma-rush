/* Luma Rush — configuration « NOUVELLE BASE SANS TRANSFERT » + récupération progressive (PRÉPARÉE, NON ACTIVE).
   À utiliser seulement si l'ancienne base ne peut pas être transférée (pas d'accès propriétaire). Voir publication/PLAN-RECUPERATION-PROGRESSIVE.md.
   Pré-requis : migration supabase/migrations/20261210000000_recuperation.sql appliquée sur la nouvelle base (avec accord).
   - supabaseKey : clé « publishable » du projet zfhjrlhabdfbhwmaafjx. Jamais de clé secret / service_role.
   - recoverFrom.supabaseKey : la clé publique DÉJÀ publiée dans js/config.js actuel (celle que la 4.7 utilise) ; rien de nouveau n'est exposé.
   - PAS de previousSupabaseUrl : les identités ne sont pas transférées ; chaque joueur reprend ses données lui-même. */
'use strict';
(function (LR) {
  LR.CONFIG = {
    supabaseUrl: 'https://zfhjrlhabdfbhwmaafjx.supabase.co',
    supabaseKey: 'A_REMPLIR_cle_publishable_du_nouveau_projet',
    recoverFrom: { supabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co', supabaseKey: 'A_REMPLIR_cle_publique_actuelle_de_js_config' },
  };
})(window.LR = window.LR || {});
