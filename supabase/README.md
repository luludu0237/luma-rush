# Classement privé — mise en place (offre gratuite Supabase)

1. Sur [supabase.com](https://supabase.com), créer un **nouveau projet** (plan Free), réservé à Luma Rush.
2. **Authentication → Sign In / Providers** : activer **Allow anonymous sign-ins**. Laisser le CAPTCHA désactivé (le jeu ne le gère pas).
3. **SQL Editor** : coller tout le contenu de `migrations/20261126000000_classement_prive.sql`, puis **Run**, une seule fois. Le script ajoute des objets et ne supprime rien.
4. **Project Settings → API** (ou bouton **Connect**) : copier l'**URL du projet** et la clé **publishable** (`sb_publishable_…`, ou l'ancienne clé `anon`) dans `js/config.js`.

Ces deux valeurs sont publiques. **Ne jamais** copier la clé `secret` / `service_role` ni le mot de passe de la base : le jeu refuse une clé secrète, et un test échoue si elle est dans `js/config.js`.

Une partie de plus de 2 heures n'est pas classée (8 h en BATTLE après la migration `20261201000200_battle_parties_longues.sql`).

## Sécurité
- Tables dans le schéma `luma`, non exposé par l'API : RLS activé, aucune politique ni droit direct.
- Tout passe par 10 fonctions `lr_*` réservées aux joueurs connectés, qui identifient le joueur par son jeton (`auth.uid()`).
- Classement lisible par les seuls membres ; retrait d'un membre et changement de code réservés au créateur.
- Code d'invitation de 10 caractères, 8 codes erronés maximum par quart d'heure et par compte. Supabase limite aussi la création de comptes invités par adresse IP.
- Un score exige un ticket à usage unique et doit être possible pour la durée mesurée par le serveur. **Limite** : le jeu tourne dans le navigateur, un tricheur patient peut envoyer un faux score qui reste dans ces bornes.

## À savoir
- Le compte est « invité » : il vit dans le navigateur. Effacer les données du site, ou jouer sur un autre appareil, crée un nouveau joueur (rejoindre à nouveau avec le code). Le transfert de sauvegarde ne transfère pas ce compte.
- Seules les parties commencées après la création ou l'arrivée dans un groupe sont envoyées.
- Un projet Free inactif pendant environ une semaine est mis en pause : le réactiver depuis le tableau de bord.

## Tests
`bash supabase/tests/run.sh` (Docker) vérifie les droits et les règles sur un PostgreSQL jetable, jamais sur Supabase.

# Avis et signalements — mise en service (par toi, quand tu le décideras)

Rien n’est appliqué en ligne pour l’instant : tant que ces étapes ne sont pas faites, le jeu répond « La réception en ligne n’est pas encore activée » et n’affiche jamais « reçu ».

1. **SQL Editor** : coller `migrations/20261130000000_signalements.sql`, puis **Run**, une seule fois (après la migration du classement). Elle ajoute 2 tables et 4 fonctions, sans rien supprimer.
2. **Devenir propriétaire** : ouvrir `gestion.html` sur l’appareil qui servira à lire les messages. La page affiche la ligne `insert into luma.owners …` à exécuter une fois. L’identité vit dans ce navigateur : si tu effaces ses données, refais cette étape.
3. **Notification Telegram (facultative)** :
   - sur Telegram, créer un robot avec **@BotFather** et lui envoyer un premier message (un robot Luma Rush distinct de tes autres robots) ;
   - activer l’extension **pg_net** (Database → Extensions) ;
   - dans Supabase **Vault**, créer deux secrets : `lr_telegram_token` (jeton du robot) et `lr_telegram_chat` (ton identifiant de conversation).
   Ne colle jamais le jeton dans le jeu, dans le dépôt ni dans une discussion.
4. Envoyer un message d’essai depuis le jeu et vérifier qu’il arrive dans la page de gestion et sur Telegram.

**Protections** : lecture réservée au propriétaire ; identité des joueurs jamais renvoyée ; e-mails et longs numéros masqués (pas le contenu des captures) ; 3 messages par 10 min et 10 par jour par identité ; plafonds globaux de 200 messages et 40 captures par jour.

**Limites** : les identités invitées peuvent être recréées, les plafonds globaux sont donc la vraie barrière (un abuseur peut les remplir et bloquer les vrais messages pour la journée). « Notification demandée » signifie mise en file, pas livrée. pg_net garde temporairement l’adresse appelée, jeton compris, dans un schéma interne non exposé. Les captures occupent la base gratuite (500 Mo) : au pire environ 12 Mo par jour ; aucune suppression automatique. Testé sur PostgreSQL jetable avec coffre et envoi imités : jamais sur Supabase ni sur Telegram réels.

# Mise à jour 4.8 — migrations à appliquer (seulement avec ton accord, une par une)
Toutes sont **additives** : elles n'effacent ni ne modifient aucun score, profil ou sauvegarde. Chacune se colle entière dans
**SQL Editor**, puis **Run**, une seule fois. En cas d'erreur pendant un script, ne pas le relancer : exécuter `verifications/avant-4.8.sql` et
`verifications/apres-4.8.sql` pour voir ce qui est en place, puis, si besoin, le script de `retour-arriere/` correspondant. Prérequis pour toutes : `20261126000000_classement_prive.sql` (déjà en production). Ordre indifférent entre elles
(vérifié sur une base locale dans trois ordres différents, plus une répétition complète avec retour arrière : `bash supabase/tests/run.sh`).
Procédure complète (sauvegarde, vérifications, retour arrière, publication) : `PRODUCTION-4.8.md`.

| Ordre conseillé | Fichier | Ajoute | Vérification après Run (lecture seule) |
|---|---|---|---|
| 1 | `20261201000000_classement_general.sql` | table `luma.world_opt`, un index, `lr_world_board/optin/admin/hide` (badge LÉGENDE calculé ici) | `select proname from pg_proc where proname like 'lr\_world%';` → 4 lignes |
| 2 | `20261201000200_battle_parties_longues.sql` | remplace seulement la limite de durée de `lr_submit_score` : BATTLE 8 h au lieu de 2 h (RUN inchangé) | `select prosrc like '%28800%' from pg_proc where proname = 'lr_submit_score';` → `true` |
| 3 | `20261201000100_salles_coop.sql` | tables `luma.coop_rooms`, `luma.coop_msgs`, `lr_coop_create/join/send/poll/close` | `select proname from pg_proc where proname like 'lr\_coop%';` → 5 lignes |
| 4 | `20261130000000_signalements.sql` | table `luma.reports`, `luma.owners`, `lr_report*` (voir la section ci-dessus) | `select proname from pg_proc where proname like 'lr\_report%';` → 4 lignes |

Après la n° 1 : ouvrir `gestion.html` pour la modération (devenir propriétaire, comme pour les signalements).
Si un script répond « already exists » : il a déjà été appliqué ; ne rien relancer, vérifier avec la requête de la dernière colonne.
