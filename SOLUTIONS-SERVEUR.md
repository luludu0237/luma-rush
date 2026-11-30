# Ce qui demande un serveur : solutions préparées, rien d'engagé

Aucune dépense, aucune migration exécutée, aucune donnée envoyée. Complète `CONCEPTION-COMPTES.md`.

## 1. Pseudo unique et filtre fiable
**Aujourd'hui** : filtre et limite de 7 jours sur l'appareil, contournables en modifiant le jeu ou sa sauvegarde.
Les noms reçus du serveur sont masqués à l'écran. Le serveur vérifie seulement le format.

| Besoin | Solution | Contrainte |
|---|---|---|
| Filtre non contournable | Migration **additive** : liste de mots dans une table du schéma `luma`, contrôle dans `lr_set_profile` et à la création d'un groupe | Migration à exécuter par vous, après essai sur la base jetable |
| Pseudo unique | Index unique sur le pseudo normalisé | N'a de sens qu'avec des comptes durables (décision en attente). Les comptes invités « Coursier » créeraient des conflits |
| 7 jours réels | Date du dernier changement contrôlée par le serveur | Même dépendance |
| Modération | Signalement et masquage manuel | Il faut quelqu'un pour traiter les signalements |

La migration du filtre peut se faire avant les comptes. Je ne l'ai pas écrite : vous n'avez pas encore donné votre accord.

## 2. Partie en direct entre amis
Le jeu actuel compare des scores ; il n'y a pas de partie commune.

| Option | Effort | Coût | Limites |
|---|---|---|---|
| **Défi à parcours identique** (même tirage pour tous, joué quand on veut) | Moyen : rendre le hasard du jeu reproductible ; une petite migration | Offre gratuite actuelle | Pas de présence en direct |
| **Fantôme de l'ami** (voir sa course en transparence) | Moyen à élevé : enregistrer et rejouer les actions | Gratuit au début, stockage à surveiller | RUN seulement au départ |
| **Coopératif en direct** | Très élevé : le moteur ne gère qu'un joueur ; salons, latence, reconnexion | Temps réel Supabase ou Cloudflare, quotas à vérifier | Sensible au réseau mobile, triche plus complexe |

**Recommandation** : le défi à parcours identique. Il donne la sensation de jouer ensemble sans serveur en direct.

## 3. Ce que seul un vrai appareil peut confirmer
1. Réglages → **Afficher les images par seconde**, jouer 2 minutes en BATTLE puis en RUN, noter la ligne affichée.
   Le message de l'écran « Avis » joint alors la dernière mesure.
2. Refaire avec le mode économie d'énergie : environ 30 i/s attendues, **sans** image devenue floue.
3. Joystick : le tenir pendant l'apparition ou la disparition de la barre de Safari, et pendant le décompte après une pause.
4. Menu : aucun élément coupé, avec votre pseudo et avec la taille de texte agrandie dans les réglages iOS.
5. BATTLE en portrait : l'arène resserrée reste-t-elle confortable ?
6. Amis, avec deux téléphones : lien d'invitation, rejoindre, jouer, voir les deux scores. Cela écrit dans le vrai projet Supabase.
