# Audit de la nouvelle Supabase — 09/12/2026 (lecture seule)

Fait depuis le tableau de bord (session du navigateur), avec deux requêtes SELECT seulement (`audit-nouvelle.sql` et une requête de droits Auth).
Rien n'a été modifié. L'éditeur SQL garde deux brouillons privés « Untitled query » (non enregistrés, sans effet sur la base).

| Point | Constat |
|---|---|
| Project Reference | **`zfhjrlhabdfbhwmaafjx`** confirmé (URL du tableau de bord et `https://zfhjrlhabdfbhwmaafjx.supabase.co`), nom « luma-rush-production » |
| Organisation / offre | ton organisation personnelle, Free, calcul Nano, eu-west-1 (Irlande), état Healthy |
| PostgreSQL | 17.12 (les tests locaux utilisent `postgres:17-alpine`) |
| Extensions | pg_stat_statements 1.11, pgcrypto 1.3, plpgsql, supabase_vault 0.3.2, uuid-ossp 1.1 ; **pg_net absent** |
| Schémas | auth, extensions, graphql, graphql_public, pgbouncer, public, realtime, storage, vault ; **pas de `luma`** |
| Tables / fonctions / déclencheurs / politiques du jeu | aucun (base vierge, « No migrations ») |
| Auth | 0 compte, 0 identité, 0 session ; `auth.users` : 35 colonnes, 85 migrations Auth ; colonnes générées : `users.confirmed_at`, `identities.email` |
| Droits pour l'import | le rôle `postgres` peut lire et insérer dans `auth.users`, `auth.identities`, `auth.sessions`, `auth.refresh_tokens` ; aucun déclencheur sur ces tables |
| Inscriptions | « Allow new users to sign up » : activé ; **« Allow anonymous sign-ins » : DÉSACTIVÉ** |
| Sauvegardes | « No backups » (offre Free : pas de sauvegarde quotidienne, d'où l'export par script) |

## Conséquences
1. **Connexions anonymes à activer** (Authentication → Sign In / Providers) avant la bascule : sans elles, un nouveau joueur ne peut pas
   jouer en ligne. Réglage du projet : **à faire par toi ou avec ton accord explicite**.
2. **pg_net absent** : les signalements fonctionnent (enregistrés en base), mais sans notification Telegram (`notif = 'non_configuree'`).
   Pour Telegram : activer l'extension pg_net et ranger `lr_telegram_token` / `lr_telegram_chat` dans Vault (facultatif, avec ton accord).
3. Base vierge : les 5 migrations (classement privé + les 4 de la 4.8) s'appliquent depuis zéro, dans l'ordre de `supabase/transfert/00-preparer-nouvelle.sh`.

## Ancienne Supabase
`https://supabase.com/dashboard/project/whnqusvoeplokkhnrihn` → **« You do not have access to this project »** (403) avec la session actuelle.
Organisations visibles : ton organisation personnelle (1 projet : la nouvelle base) et « watchfr » (1 projet, en pause, sans rapport).
