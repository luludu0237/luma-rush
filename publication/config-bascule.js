/* Luma Rush — configuration de BASCULE vers la nouvelle Supabase (PRÉPARÉE, NON ACTIVE).
   Étape 10 de publication/LISEZMOI.md : remplacer le contenu de js/config.js par ce fichier, après l'import vérifié et avec ton accord.
   Clé : la clé « publishable » du projet zfhjrlhabdfbhwmaafjx (Project Settings → API Keys). Jamais de clé secret / service_role.
   Retour arrière : remettre l'ancien js/config.js (git show main:js/config.js) ; le jeu retrouve alors la session d'origine
   de chaque joueur (tests/bascule.test.js, « retour arrière »). */
'use strict';
(function (LR) {
  LR.CONFIG = {
    supabaseUrl: 'https://zfhjrlhabdfbhwmaafjx.supabase.co',
    supabaseKey: 'A_REMPLIR_cle_publishable_du_nouveau_projet',
    previousSupabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co', // reprise des identités transférées
  };
})(window.LR = window.LR || {});
