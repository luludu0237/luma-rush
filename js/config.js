/* Luma Rush — configuration PUBLIQUE du classement en ligne (Supabase : Project Settings → API).
   Seules l'URL du projet et la clé « publishable » (ou « anon ») vont ici : elles sont faites pour être visibles,
   la base est protégée par les règles du serveur. NE JAMAIS mettre de clé « secret » ou « service_role ». */
'use strict';
(function (LR) {
  LR.CONFIG = { accounts: false, supabaseUrl: 'https://whnqusvoeplokkhnrihn.supabase.co', supabaseKey: 'sb_publishable_qAxrWqQEIR7WkUGMeckKXg_LinRqVZf' };
})(window.LR = window.LR || {});
// accounts : mettre true SEULEMENT après avoir appliqué la migration « comptes » et réglé l'authentification par e-mail
// sur le projet Supabase (voir ACTIVATION-COMPTES.md). Tant que c'est false, aucun écran de compte n'apparaît.
