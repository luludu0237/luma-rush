# Luma Rush : étude des comptes, du multijoueur et des applications de bureau

Rien de ce document n'est mis en place. Aucun compte n'a été créé, aucune dépense engagée, rien publié. Les chiffres proviennent d'une recherche du 26/11/2026 ; vérifie les pages de tarifs avant de t'engager.

## Pourquoi il n'y a pas encore de comptes, d'amis, de classement mondial ni de multijoueur
- GitHub Pages ne sert que des fichiers : il n'y a ni base de données ni code serveur.
- La synchronisation entre appareils exige un serveur **accessible sur Internet**. Cela suppose de choisir un fournisseur, de créer un compte chez lui (à faire par toi) et de déployer.
- La sécurité (mots de passe, droits d'accès aux sauvegardes, anti-triche) ne s'improvise pas.
- Des boutons « Amis » ou « Multijoueur » sans serveur seraient factices. Ils n'ont donc **pas** été ajoutés.

## Comparaison des solutions de backend

| Critère | Supabase | Cloudflare (Workers + Durable Objects) | Firebase (offre Spark) | PocketBase (auto-hébergé) |
|---|---|---|---|---|
| Comptes (inscription, mot de passe oublié) | Inclus | À construire (le plus risqué) | Inclus | Inclus |
| Base de données | PostgreSQL, droits par ligne (RLS) | SQLite dans les Durable Objects, ou D1 | Firestore | SQLite |
| Temps réel pour les salons | Inclus (plafonds à vérifier) | Très adapté : un objet = un salon qui fait autorité | Base temps réel | Inclus |
| Validation serveur des scores | Fonctions serveur | Natif | À confirmer : les Cloud Functions demandent en général l'offre payante Blaze | Code à écrire |
| Offre gratuite constatée | 500 Mo de base, 50 000 utilisateurs actifs par mois, 5 Go de trafic, 2 projets. **Mise en pause après 7 jours sans activité** | 100 000 requêtes Workers par jour, 5 Go de stockage Durable Objects. Au-delà, les opérations échouent sans facturation | Quotas quotidiens Firestore, base temps réel limitée en connexions (100 d'après la page, à confirmer) | Logiciel gratuit, mais il faut un serveur allumé en permanence |
| Coût possible ensuite | Offre Pro à 25 $/mois | Offre payante si les quotas sont dépassés | Blaze, à l'usage | Location d'un serveur |

Sources : [Supabase, tarifs](https://supabase.com/pricing) · [Cloudflare Durable Objects, limites](https://developers.cloudflare.com/durable-objects/platform/limits) · [Cloudflare Workers, tarifs](https://developers.cloudflare.com/workers/about/pricing) · [Firebase, tarifs](https://firebase.google.com/pricing)

Non vérifié : les plafonds temps réel de Supabase, les limites gratuites de Cloudflare D1 et les quotas exacts de Firebase.

### Recommandation : Supabase
C'est la solution qui demande **le moins de code de sécurité à écrire** : comptes, récupération par e-mail et droits d'accès sont fournis. Son défaut est la mise en pause après 7 jours sans joueur ; le jeu reste alors jouable hors ligne, mais les fonctions en ligne attendent la réactivation.

Si le multijoueur compétitif devient prioritaire, les Durable Objects de Cloudflare conviennent mieux à un serveur qui fait autorité.

### Plan en étapes (chacune livrable et testable)
1. **Comptes et sauvegarde en ligne.** Inscription, connexion, déconnexion, mot de passe oublié.
   - Règle de conflit : on compare progression (XP, parties, date). En cas de doute, le jeu **demande** au joueur et garde une copie des deux.
   - La sauvegarde locale n'est jamais effacée.
   - Les mots de passe restent chez le fournisseur, jamais dans le jeu. Seule la clé publique « anon » figure dans le code, protégée par les droits RLS.
2. **Pièces, achats et récompenses.** Les opérations passent par des fonctions serveur idempotentes. Sinon, le solde reste modifiable par le joueur.
3. **Classements.** Scores envoyés à une fonction serveur qui contrôle leur vraisemblance (durée, distance, score par seconde, fréquence d'envoi). Cela limite la triche sans l'empêcher totalement, puisque le jeu tourne chez le joueur. La photo de profil est l'identifiant d'un personnage : aucune image n'est envoyée.
4. **Amis.** Recherche par pseudo exact, demandes, acceptation, refus, suppression, statut en ligne.
5. **Coopératif.** Salons privés avec code et lien d'invitation, hôte qui simule les ennemis, reconnexion. Le moteur actuel gère **un seul joueur** : il faudra d'abord gérer plusieurs joueurs dans `battle.js`. C'est le plus gros chantier.
6. **Compétitif.** Seulement avec un serveur qui fait autorité.

### Ce qu'il me faut de toi avant de commencer
- Ton choix de fournisseur.
- Un compte et un projet créés **par toi**. Je ne crée pas de compte et ne saisis ni mot de passe ni clé secrète.
- Ton accord avant tout déploiement ou publication.

## Applications de bureau

| | App Mac actuelle (Swift + WebKit) | Tauri 2 | Electron |
|---|---|---|---|
| macOS | **Fonctionne** (environ 2 Mo) | Possible, nécessite la chaîne Rust | Possible, plus lourde (embarque Chromium) |
| Windows | Non | Installeur `.msi` : **sous Windows uniquement**. `.exe` (NSIS) depuis un Mac : possible mais expérimental | Possible |
| Testable ici | Oui | Windows : non (aucune machine Windows) | Windows : non |

Source : [Tauri, installeur Windows](https://v2.tauri.app/distribute/windows-installer/)

**Recommandation**
- **Mac :** garder l'application actuelle.
- **Windows, au plus simple :** une fois le jeu en HTTPS, l'installer depuis Edge ou Chrome (PWA). C'est gratuit et sans signature.
- **Windows, vrai installeur :** Tauri, construit et testé sur un PC Windows.
- **Signature :** un installeur Windows ou une app Mac non signés affichent un avertissement. La supprimer demande des certificats payants.
- **Manettes :** non prises en charge pour l'instant, et aucune manette n'est disponible ici pour les tester.
