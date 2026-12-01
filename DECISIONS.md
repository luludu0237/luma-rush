# Luma Rush — décisions en attente

## État au 01/12/2026 (phase finale 4.0) — ce qui attend ta réponse
1. **ROOKY** : aperçu envoyé (`js/art/rooky.js` : assis boudeur, patte tendue, patte devant la bouche, en boule ; portraits boudeur, attentif, endormi). Toujours **non intégré** : l'Aventure (4 chapitres) est complète sans lui ; il pourra devenir un allié ou un boss quand tu l'auras validé.
2. **Pack 7 vies** : toujours en jeu, inchangé. Trois remplacements possibles détaillés ci-dessous (section 1) ; ma recommandation reste **C (Ralenti du temps)**. Rien n'est supprimé sans ton accord.
3. **Deuxième secret** : proposition « La faille à contretemps » (section 2), non intégrée.
4. **Classement général** (4.1 : inscription par défaut, retrait dans Réglages) : prêt mais **non activé**. Migration additive `supabase/migrations/20261201000000_classement_general.sql` (participation volontaire, masquage par le propriétaire, pages de 50, égalités départagées par l'antériorité), testée sur base jetable et avec le vrai client. Limite : sans compte confirmé, l'identité reste l'identité invitée (annoncé « non garanti »). À appliquer par toi si tu l'acceptes ; sans elle, l'onglet MONDIAL l'explique honnêtement.
5. **Coop entre réseaux différents** : migration additive `20261201000100_salles_coop.sql` (salles en ligne avec code, 500 salles et 200 messages au plus, nettoyage automatique) prête et testée, **non appliquée**. Entre certains réseaux (4G, Wi-Fi d'école), il faudra aussi un relais TURN (compte à créer par toi, par exemple Cloudflare) à renseigner dans `LR.CONFIG.coopIce`. Rien n'est créé.
6. **Signalements en ligne** : migration `20261130000000_signalements.sql` et Telegram facultatif, à appliquer par toi (voir `supabase/README.md`).

Rien de ce qui suit n'est implémenté.

## 1. Remplacer le Pack 7 vies

**Aujourd'hui** : 700 éclats pour 7 vies, soit 100 par vie ; EASY seulement, 3 par partie, 14 en réserve.

**À savoir** : le jeu vend déjà les compétences **Bouclier** (offerte) et **Aimant** (500, permanente). Une alternative « bouclier » ou « aimant » doit donc être différente, sinon elle fait doublon.

| | A. Bouclier de départ | B. Super-aimant de départ | C. Ralenti du temps |
|---|---|---|---|
| Effet | Absorbe le 1er coup de la partie | 20 s d'aimant à large portée au départ | Compétence : 3 s à 60 % de la vitesse, recharge 30 s |
| Forme | Charge consommable | Charge consommable | Achat unique, améliorable (+0,3 s par niveau, 5 niveaux) |
| Prix proposé | 120 la charge, 500 les 5 | 90 la charge, 375 les 5 | 1 200, puis le barème des améliorations |
| Limite | 1 par partie, 15 en réserve | 1 par partie, 15 en réserve | 1 emplacement de compétence |
| Où | **EASY seulement** | Tous les modes RUN | Tous les modes, comme les autres compétences |
| Classements | Aucun effet (EASY non classé) | Faible : rapporte surtout des éclats, mais les éclats donnent aussi des points | Réel : aide au score, au même titre que les compétences actuelles |
| Économie | Dépense régulière, proche du pack actuel | Risque : se rembourse seul, donc inflation d'éclats | Grosse dépense unique, puis plus rien |
| Intérêt de jeu | Simple, rassurant | Agréable mais peu stratégique | Le plus nouveau et le plus amusant à maîtriser |

**Recommandation : C**, parce qu'elle apporte une vraie mécanique. En contrepartie, la dépense régulière disparaît ; si vous voulez la garder, choisissez **A**.

**Vies déjà achetées** (dans les 3 cas) : remboursement de 100 éclats par vie restante, une seule fois, avec un message. Le champ `lives` reste dans la sauvegarde pour qu'une ancienne version ne casse rien.

Les prix sont des propositions : je n'ai aucune mesure des gains réels des joueurs.

## 2. Deuxième Easter Egg : « La faille à contretemps »

- **Indice** : dans le bestiaire, la description d'un boss vaincu 3 fois finit par « …il écoute le rythme de la ville. »
- **Déclencheur** : au menu, toucher le personnage de l'avatar **4 fois en rythme** avec la musique du menu (tolérance large, retour visuel à chaque temps réussi). Au clavier : touche R en rythme.
- **Récompense** : une course unique « Contretemps » où les obstacles arrivent sur le rythme de la musique ; au bout de 60 s, un skin **Métronome** et un succès secret.
- **Difficulté** : exigeante mais apprenable. La course est jouable sans le son grâce à des repères visuels sur chaque temps.
- Aucun effet sur les records ni les classements.

## 3. Réception des avis des joueurs

Aujourd'hui, l'écran « Avis » prépare le message et le joueur le partage ou le copie. Rien n'est envoyé automatiquement.

| Option | Pour | Contre |
|---|---|---|
| Formulaire hébergé (Tally, Google Forms) : un lien ouvert avec le message copié | Gratuit, sans code serveur | Service tiers, ses conditions s'appliquent |
| Table Supabase avec envoi limité | Tout au même endroit | Anti-abus et modération à écrire, migration à faire |
| Tickets GitHub | Gratuit, suivi intégré | Exige un compte GitHub, messages publics |
| Adresse e-mail dédiée | Simple | Adresse visible dans le code public, donc spam |

**Recommandation** : formulaire hébergé, avec un compte créé par vous.

## 4. Autres accords nécessaires
- Comptes et classement mondial : voir `CONCEPTION-COMPTES.md`.
- Aventure : voir `CONCEPTION-AVENTURE.md`.
- Applications et notifications : voir `DISTRIBUTION.md`.
- Tout push, déploiement ou publication.
- Le **PDF du nouveau logo** est absent du projet : le logo et les icônes n'ont pas été changés.
