/* Luma Rush — catalogue de contenu + logique pure (sans DOM). Chargé par le jeu et par test.js (Node). */
'use strict';
(function (root) {
  const I = typeof module !== 'undefined' && module.exports ? require('./input-core.js') : root.LR.I;
  const XD = typeof module !== 'undefined' && module.exports ? require('./extreme-data.js') : root.LR.XD; // 4.8 : vagues 100 à 150
  const VERSION = '4.9.0';

  // ───────────── Profil : pseudo et photo (un personnage existant, aucune image importée) ─────────────
  // Page « Luma Rush a évolué ! », affichée une seule fois par version.
  // Écran de bienvenue. Il réapparaît seulement quand NEWS_ID change : à modifier pour une mise à jour IMPORTANTE,
  // pas pour une petite correction. N'y décrire que ce qui est réellement disponible dans cette version.
  const NEWS_ID = '4.9-confins';
  // 4.7 : historique complet, un groupe par version (le plus récent ouvert, les autres repliés).
  // N'y mettre que ce qui est réellement livré : pas la coop EN LIGNE tant qu'elle n'est pas active en ligne.
  const NEWS_GROUPS = ['Version 4.9 — Cinq nouveaux mondes, boss en cinématique et menus simplifiés', 'Version 4.8 — Le Roi du Néant, le mode Extrême et le classement mondial', 'Version 4.7 — Dernières finitions', 'Version 4.6 — ROOKY et la Comète', 'Version 4.5 — Mise à jour sans réinstaller', 'Version 4.4 — Luckenson et les armes', 'Version 4.3 — Mondes et boss redessinés', 'Version 4.2 — Combats plus lisibles', 'Version 4.1 — Coop à deux', 'Version 4.0 — Quatre mondes et l’Aventure', 'Versions 3.4 à 3.6 — Le jeu s’enrichit', 'Versions 3.0 à 3.3'];
  const NEWS = [
    { g: 0, icon: 'confins:diablotin:fly0', title: 'Mondes 7 à 11', text: 'Vagues 61 à 150 : l’Enfer ardent, les Abysses, la Forêt maudite, les Cieux brisés et la Dimension oubliée. Chaque monde a son décor, trois ennemis à lui, deux mini-boss et un boss en trois phases ; les quatre premiers ont leur musique, l’Oublié a la sienne pendant son combat.' },
    { g: 0, icon: 'rpg:57', title: 'Cinq nouveaux boss', text: 'Le Seigneur des cendres (vague 70), le Léviathan (80), l’Arbre-mère corrompu (90), l’Archonte des cieux (95) et l’Oublié (125). La première victoire contre chacun donne un skin exclusif.' },
    { g: 0, icon: 'rpg:46', title: 'BATTLE : les pièces reviennent au sol', text: 'Les ennemis vaincus lâchent de nouveau leurs pièces : elles volent vers toi, et celles qui restent sont ramassées en fin de vague. Les vagues sont plus fournies au fil des mondes, mieux réparties entre ennemis au sol et volants. Les boss des vagues 110 à 150 donnent une prime en plus.' },
    { g: 0, icon: 'rpg:57', title: 'Boss en cinématique', text: 'Les boss de monde, le Roi du Néant et l’Œil de la faille entrent en scène avec leur propre cinématique (un toucher la passe). À partir du monde 5, ils résistent bien davantage, même quand tu accélères les vagues, et un seul coup ne saute plus de phase.' },
    { g: 0, icon: 'rpg:40', title: 'Reliques et compétences', text: 'Jusqu’à 5 reliques : emplacements gagnés aux niveaux 12, 25, 35 et 45, ou achetés plus tôt, dans une collection en grille plus claire. 5e compétence au niveau 30. À la préparation, un toucher équipe ou retire une compétence, sans passer par MODIFIER.' },
    { g: 0, icon: 'rpg:19', title: 'Menus simplifiés', text: 'L’accueil garde une entrée par fonction : RUN, BATTLE, EASY MODE (sans boss), AVENTURE, CLASSEMENTS (mondial, entre amis, cet appareil), NOUVEAUTÉS, BOUTIQUE, PROFIL, COLLECTION (personnages, skins et thèmes) et SUCCÈS. La difficulté du RUN se choisit à la préparation, et l’avis se donne dans les réglages.' },
    { g: 0, icon: 'rpg:46', title: 'Tirs plus percutants', text: 'Chaque tir a plus d’impact : éclat blanc à la bouche du canon, étincelles qui rebondissent à l’impact et petite secousse pour les armes lourdes. Tout se coupe avec les réglages d’effets réduits.' },
    { g: 0, icon: 'confins:diablotin:fly0', title: 'Vagues plus fournies', text: 'En BATTLE, le nombre d’ennemis continue de monter après la vague 20, avec un meilleur mélange d’ennemis au sol et volants (jamais plus de la moitié de volants à l’écran).' },
    { g: 0, icon: 'rpg:19', title: 'Confort sur mobile', text: 'Nouveau réglage « Taille des menus » (85 à 130 %), séparé de la taille du HUD en partie. En RUN sur téléphone en paysage, ton personnage n’est plus caché sous le bouton GLISSE.' },
    { g: 0, icon: 'rpg:35', title: 'Coop : reliques et compétences', text: 'En coop à deux, les 5 emplacements de relique de chaque joueur sont transmis à l’ami, et la 5e compétence fonctionne comme en solo. La COOP est temporairement en maintenance : elle revient bientôt.' },
    { g: 0, icon: 'rpg:6', title: 'Accélérer les vagues', text: 'En BATTLE, commence directement à une vague que tu as déjà atteinte, contre des éclats : le prix exact s’affiche avant de payer. Les atouts des vagues sautées sont choisis pour toi ; la partie compte dans un record à part.' },
    { g: 1, icon: 'rpg:57', title: 'Vague 100 : le Roi du Néant', text: 'Un nouveau boss final t’attend à la vague 100 : cinématique, arène et musique propres, trois phases différentes. Le vaincre donne le succès LÉGENDE DE LUMA, un titre et une récompense mythique. Le Néant de la vague 50 ne change pas.' },
    { g: 1, icon: 'rpg:46', title: 'Mode Extrême : vagues 101 à 150', text: 'Après le Roi, la partie continue : une règle annoncée sur chaque vague impaire, et 25 nouveaux boss (un toutes les deux vagues), chacun avec sa silhouette et sa mécanique, présentée avant le combat. Récompenses aux vagues 110, 120, 130, 140 et 150.' },
    { g: 1, icon: 'rpg:6', title: 'Atouts', text: 'À partir de la vague 100, trois atouts au choix après chaque vague : de commun à mythique, avec niveaux, synergies, comparaison avant / après, une recommandation et l’écran MES ATOUTS (aussi en pause). Ils sont gardés quand tu reprends ta partie.' },
    { g: 1, icon: 'rpg:46', title: 'Paliers toutes les 10 vagues', text: 'Les vagues 10 à 90 ont chacune leur épreuve : vague parfaite récompensée, renforts, pluie d’étoiles, garde d’élite, survie contre la montre, boss éveillé, arène dangereuse et épreuve finale. Jamais de blocage ni de pénalité, et tout est partagé en coop.' },
    { g: 1, icon: 'rpg:57', title: 'Mondes 5 et 6 : Faille et Abîme', text: 'Vagues 41 à 60 : la Faille corrompue puis l’Abîme du Néant, six nouveaux ennemis, quatre mini-boss et un nouveau boss, la Trame du vide, chacun avec son décor et sa musique.' },
    { g: 1, icon: 'rpg:35', title: 'Coop : réanimation', text: 'En coop, reste près de ton ami à terre pendant 3 secondes pour le relever. Chacun choisit ses propres atouts et voit ceux de l’autre.' },
    { g: 1, icon: 'rpg:33', title: 'Classement mondial', text: 'Bouton CLASSEMENTS au menu, onglet MONDIAL : compare-toi à tous les joueurs, en RUN (meilleur score) et en BATTLE (meilleure vague, puis score). Podium, ta position, pages et actualisation.' },
    { g: 1, icon: 'rpg:19', title: 'Scores vérifiés', text: 'Seuls les scores vérifiés par le serveur entrent au classement, à partir de tes prochaines parties RUN et BATTLE (pas en EASY ni en HARDCORE). Les joueurs abusifs peuvent être masqués.' },
    { g: 1, icon: 'rpg:40', title: 'Ton choix, sans compte', text: 'Aucun compte ni mot de passe : ton pseudo et ton avatar suffisent. Tu y apparais par défaut ; décoche « Apparaître dans le classement » sous le classement mondial pour ne plus y apparaître. Ta progression et le classement entre amis ne changent pas.' },
    { g: 2, icon: 'vody', title: 'Vomissement bien visible', text: 'Trop de Vody ? L’écran redevient net pendant le malaise : trois haut-le-cœur animés, éclaboussures, flaque et une réplique. Le flou revient ensuite, en douceur.' },
    { g: 2, icon: 'rooky:attentif', title: 'Compte à rebours de ROOKY', text: 'Sous tes cœurs : le temps exact avant la prochaine onde de ROOKY, « PRÊT » quand il attend un ennemi, et un éclat quand il attaque.' },
    { g: 2, icon: 'rpg:19', title: 'Portrait plus net', text: 'En portrait, l’annonce d’une nouvelle zone ne chevauche plus la bannière de vague.' },
    { g: 2, icon: 'rpg:33', title: 'Toutes les nouveautés', text: 'Cette rubrique présente désormais l’historique complet, version par version.' },
    { g: 3, icon: 'rooky:attentif', title: 'ROOKY, compagnon légendaire', text: 'En finissant l’Aventure, le chat roux du créateur te suit en BATTLE : son onde de choc frappe et repousse les ennemis. Améliore-le : il change d’apparence en 4 stades.' },
    { g: 3, icon: 'wpn:comet', title: 'Comète du Créateur', text: 'Arme mythique de fin d’Aventure : sa comète marque la cible, explose en nova et libère des éclats qui traquent les autres ennemis.' },
    { g: 3, icon: 'vody', title: 'Canette de Vody', text: 'Réservée à Luckenson (touche V) : vitesse +35 % pendant 60 s… mais doucement : trop de Vody brouille la vue, puis c’est le malaise.' },
    { g: 3, icon: 'vody', title: 'Vody : compte à rebours et parfums', text: 'Le temps restant du boost s’affiche en direct sous tes cœurs, et chaque nouvelle canette a sa couleur (5 parfums).' },
    { g: 3, icon: 'rooky:attentif', title: 'Attaques de ROOKY électrisantes', text: 'Avant chaque onde, ROOKY se charge et bondit ; arcs électriques autour des ennemis touchés, impacts et nouveaux sons.' },
    { g: 3, icon: 'rpg:29', title: '4e compétence au niveau 20', text: 'Un quatrième emplacement de compétence, acquis d’office pour les joueurs déjà au niveau 20.' },
    { g: 3, icon: 'gun:3,2', title: '2 armes au niveau 40', text: 'Emporte deux armes en BATTLE et change en pleine partie (bouton ⇄ ou touche dédiée), en solo comme en coop.' },
    { g: 3, icon: 'rpg:70', title: 'Luckenson mieux animé', text: 'Saut en plusieurs temps (préparation, impulsion, chute, atterrissage), vraie glissade jambe tendue et relevé progressif.' },
    { g: 3, icon: 'rpg:19', title: 'Commandes et réglages', text: 'Clavier : touche 4 pour la 4e compétence, une touche pour changer d’arme et V pour la Vody, visibles dans Réglages → Personnaliser les touches. Tes touches personnalisées sont gardées. Au tactile, les boutons ⇄ et VODY n’apparaissent que si tu peux t’en servir.' },
    { g: 4, icon: 'rpg:40', title: 'Mise à jour en un geste', text: 'À l’ouverture, le jeu détecte la nouvelle version et propose METTRE À JOUR. Aucune réinstallation : progression, personnages, armes, reliques, scores et réglages sont gardés. Les versions 2.7 à 3.3 se mettent à jour d’elles-mêmes.' },
    { g: 4, icon: 'rpg:33', title: 'COOP en paysage', text: 'Le salon et la partie à deux s’affichent aussi en paysage sur téléphone.' },
    { g: 4, icon: 'rpg:19', title: 'Corrections et mobile', text: 'Boutons et menus revus en portrait et en paysage, commandes plus sûres, et de nombreux bugs corrigés.' },
    { g: 5, icon: 'rpg:25', title: 'Luckenson, le créateur', text: 'Débloqué en finissant l’Aventure, jouable partout : plus de dégâts et des compétences qui reviennent plus vite.' },
    { g: 5, icon: 'rpg:29', title: 'PARE-FEU et ROLLBACK', text: 'PARE-FEU : un coup bloqué toutes les 15 s. ROLLBACK : une seconde vie, une fois par partie, en BATTLE comme en RUN.' },
    { g: 5, icon: 'gun:3,4', title: '15 armes redessinées', text: 'Un modèle détaillé pour chaque arme, identique dans les menus et en combat ; chaque tir part du canon, avec ses impacts et la maîtrise visible.' },
    { g: 5, icon: 'rpg:70', title: 'Animations', text: 'Course, glissade, saut, chute et atterrissage : le personnage se couche vraiment en glissant, replie les jambes en sautant et amortit sa chute.' },
    { g: 5, icon: 'rpg:61', title: 'Visée automatique', text: 'Au clavier comme au tactile : le héros vise l’ennemi le plus proche, même derrière lui, garde sa cible et ne tire plus dans le vide.' },
    { g: 5, icon: 'rpg:46', title: 'Jetpacks visibles', text: 'Le jetpack se voit dans le dos de chaque personnage, avec sa flamme, en BATTLE comme en RUN.' },
    { g: 6, icon: 'volcan:obsidien:guard', title: 'Les 4 mondes refaits', text: 'Forêt, Volcan, Banquise et Manoir gagnent des plans de décor animés : volcan en éruption, aurore boréale, galerie hantée…' },
    { g: 6, icon: 'rpg:57', title: 'Boss améliorés', text: 'Sept boss redessinés avec leurs poses et leur propre mort ; tous entrent en scène et ont leurs effets signature.' },
    { g: 6, icon: 'rpg:50', title: 'Skins animés', text: 'Les skins deviennent de vraies tenues ; ▶ APERÇU les montre animés, avec une apparition spéciale pour les légendaires et mythiques.' },
    { g: 7, icon: 'gun:2,3', title: 'Chaque arme a son style', text: 'Projectile, éclair de tir et impact propres à chaque arme ; la maîtrise se voit sur l’arme.' },
    { g: 7, icon: 'v:cryo', title: 'Compétences animées', text: 'Chaque compétence a son effet visible quand tu la lances.' },
    { g: 7, icon: 'rpg:19', title: 'Réglage des effets visuels', text: 'Réglages → Effets visuels : Complets, Réduits ou Minimum, pour les téléphones plus modestes.' },
    { g: 7, icon: 'rpg:33', title: 'Bonus de vague en coop', text: 'En coop, chacun choisit son bonus entre les vagues, et la partie attend les deux joueurs.' },
    { g: 8, icon: 'rpg:33', title: 'Coop à deux améliorée', text: 'Salon de préparation avec PRÊT, chacun son équipement et son bonus entre les vagues, retour dans la salle après une coupure.' },
    { g: 8, icon: 'rpg:57', title: 'Aventure : chapitres 2 à 4', text: 'La Forêt, le Volcan, la Banquise et le Manoir, trois boss inédits et un épilogue. En la finissant, tu débloques Luckenson, jouable partout.' },
    { g: 8, icon: 'v:cryo', title: '2 nouvelles compétences', text: 'Onde de givre (fige les ennemis proches) et Puits gravitationnel (aspire les ennemis au sol), en boutique.' },
    { g: 8, icon: 'rpg:19', title: 'Tutoriels à revoir', text: 'Réglages → Aide : relance le tutoriel du BATTLE MODE ou du RUN quand tu veux.' },
    { g: 9, icon: 'rpg:57', title: 'Jusqu’à la vague 100', text: 'Faille instable à la vague 25, réveil du Néant à la 50, Nuit de la faille dès la 75, combat final à la 100. Après la 40, les mondes reviennent en cycles renforcés.' },
    { g: 9, icon: 'rpg:57', title: 'Mode Aventure', text: 'Le Dernier Commit : une histoire avec cinématiques et dialogues, à jouer chapitre par chapitre.' },
    { g: 9, icon: 'gun:4,3', title: '4 armes à mécanique propre', text: 'Semeur de mines, Canon à charge, Marteau sismique et Rayon prisme : chacun se joue différemment.' },
    { g: 9, icon: 'gun:3,1', title: 'Maîtrise des armes', text: 'En boutique, chaque arme possédée gagne jusqu’à 3 niveaux de maîtrise : +8 % de dégâts par niveau.' },
    { g: 9, icon: 'rpg:40', title: 'Reliques repensées', text: 'Fiches détaillées, comparaison avec ton équipement, synergies gagnées ou perdues et équipement automatique.' },
    { g: 9, icon: 'rpg:61', title: 'Confort mobile', text: 'Joystick flottant (il se place sous ton doigt), flèches vers les ennemis hors écran et icônes des effets subis. Réglables dans Réglages → Commandes tactiles.' },
    { g: 9, icon: 'rpg:19', title: 'Réduire l’obscurité', text: 'Nouveau réglage d’affichage pour éclaircir les mondes les plus sombres.' },
    { g: 9, icon: 'rpg:57', title: 'Records de l’appareil', text: 'Tes meilleurs résultats par personnage, par monde et ton historique de parties.' },
    { g: 10, icon: 'gun:2,3', title: 'Combats plus intenses', text: 'Séries d’éliminations, vagues parfaites, paliers, conseils entre les vagues, mode HARDCORE et nouvelles arènes toutes les 10 vagues.' },
    { g: 10, icon: 'gun:4,5', title: 'Nouvelles armes et synergies', text: 'Canon à givre, Arc voltaïque, Disque boomerang et Mortier à gravité ; certains personnages ont une synergie avec une arme.' },
    { g: 10, icon: 'rpg:57', title: 'Sauvegarder et quitter', text: 'BATTLE et RUN se reprennent plus tard, même après avoir fermé le jeu.' },
    { g: 10, icon: 'rpg:19', title: 'Sauvegarde en un code', text: 'Réglages : « Copier mon code de sauvegarde », puis « Restaurer avec un code » sur n’importe quel appareil.' },
    { g: 10, icon: 'rpg:33', title: 'Français et anglais', text: 'Tout le jeu est disponible dans les deux langues, avec des menus et un tutoriel revus.' },
    { g: 10, icon: 'rpg:40', title: 'Succès et titres', text: 'Chaque succès donne un titre à afficher sur ton profil ; des indices guident vers les secrets.' },
    { g: 10, icon: 'rpg:19', title: 'Réglages pratiques', text: 'Taille des boutons, vibrations, compteur d’images par seconde, et réglages accessibles depuis la pause.' },
    { g: 10, icon: 'rpg:50', title: 'Skin Stickman et nouveau thème', text: 'Un skin Stickman et un thème de menu original.' },
    { g: 11, icon: 'rpg:40', title: 'Mode EASY et Pack 7 vies', text: 'Un mode plus tranquille, sans boss, avec des vies en réserve.' },
    { g: 11, icon: 'rpg:33', title: 'Classement entre amis', text: 'Crée un groupe, invite tes amis avec un code et comparez vos scores RUN et BATTLE.' },
    { g: 11, icon: 'rpg:19', title: 'Commandes à ton goût', text: 'Touches du clavier et boutons tactiles personnalisables, quatre façons de jouer au RUN au toucher.' },
  ];
  const DEFAULT_NAME = 'Coursier';
  // 3 à 16 caractères : lettres (accents compris), chiffres, espace, _ - ’. Renvoie null si invalide.
  function cleanName(v) {
    if (typeof v !== 'string') return null;
    const s = v.normalize('NFC').replace(/\s+/g, ' ').trim();
    return /^[\p{L}\p{N} _'’-]{3,16}$/u.test(s) ? s : null;
  }

  // Filtre du pseudo, appliqué à la saisie (jamais à une sauvegarde existante, pour ne rien modifier sans le joueur).
  // PARTS : refusés même au milieu d'un mot. WORDS : refusés seulement en mot entier (« Ashitaka », « Pénélope » restent possibles).
  // shortcut: liste locale courte et contournable ; le contrôle définitif (et l'unicité) devra se faire sur le serveur des comptes.
  const BANNED_PARTS = ['connard', 'connasse', 'conasse', 'salope', 'salopard', 'encule', 'enfoire', 'putain', 'batard', 'niquer', 'pouffiasse', 'petasse', 'enculer', 'hitler', 'nigger', 'nigga', 'negre', 'fuck', 'bitch', 'asshole', 'faggot', 'motherf', 'whore'];
  const BANNED_WORDS = ['con', 'cul', 'pd', 'fdp', 'ntm', 'tg', 'pute', 'bite', 'bit', 'nique', 'merde', 'chatte', 'couille', 'couilles', 'nazi', 'shit', 'cunt', 'dick', 'sex', 'porn', 'porno', 'viol'].filter(w => w !== 'bit');
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
  const MORE_PARTS = ['salaud', 'pedophil', 'pedofil', 'nazisme', 'fachiste', 'suceur', 'suceuse', 'branleur', 'branleuse', 'trouducul', 'fuk', 'fucc', 'cocksuck', 'wanker', 'slut', 'pussy', 'raped', 'rapist', 'siegheil'];
  const MORE_WORDS = ['fck', 'wtf', 'kkk', 'pedo', 'pede', 'tapette', 'gouine', 'bougnoule', 'youpin', 'chinetoque', 'cretin', 'abruti', 'debile', 'trisomique', 'suicide', 'rape', 'anus', 'penis', 'vagin', 'zob', 'chier', 'fion'];
  // Noms qui feraient passer un joueur pour l'équipe du jeu.
  const RESERVED = ['admin', 'administrateur', 'moderateur', 'modo', 'moderator', 'lumarush', 'support', 'officiel', 'official', 'staff', 'systeme', 'system'];
  function isInsult(name) {
    const plain = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); // NFKD ramène aussi les lettres « pleine largeur »
    const leet = plain.replace(/[01345789]/g, c => LEET[c]);
    for (const v of [plain, leet, plain.replace(/ph/g, 'f'), leet.replace(/ph/g, 'f')]) {
      const words = v.split(/[^a-z]+/).filter(Boolean), glued = words.join(''), squeezed = glued.replace(/(.)\1+/g, '$1');
      if (words.concat(glued, squeezed).some(w => BANNED_WORDS.includes(w) || MORE_WORDS.includes(w))) return true;
      if (BANNED_PARTS.concat(MORE_PARTS).some(p => glued.includes(p) || squeezed.includes(p))) return true;
    }
    return false;
  }
  // Pseudo proposé par le joueur : { ok, name } ou { ok: false, reason }.
  function checkName(v) {
    const name = cleanName(v);
    if (!name) return { ok: false, reason: '3 à 16 caractères : lettres, chiffres, espace, tiret, apostrophe.' };
    if (name.toLowerCase() === DEFAULT_NAME.toLowerCase()) return { ok: false, reason: 'Choisis ton propre pseudo.' };
    // Alphabet latin seulement : bloque les lettres d'autres alphabets qui imitent les nôtres pour contourner le filtre.
    if (!/^[\p{Script=Latin}\p{Nd} _'’-]+$/u.test(name)) return { ok: false, reason: 'Utilise des lettres latines, des chiffres, espace, tiret ou apostrophe.' };
    if ((name.match(/\p{L}/gu) || []).length < 2) return { ok: false, reason: 'Au moins 2 lettres.' };
    if ((name.match(/\p{Nd}/gu) || []).length >= 6) return { ok: false, reason: 'Pas de numéro de téléphone ni de longue suite de chiffres.' };
    if (RESERVED.includes(name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, ''))) return { ok: false, reason: 'Ce pseudo est réservé.' };
    if (isInsult(name)) return { ok: false, reason: 'Ce pseudo n’est pas autorisé.' };
    return { ok: true, name };
  }
  // Affichage d'un nom venu d'ailleurs (serveur) : le serveur ne filtre pas, le jeu masque.
  const safeName = (v, fallback) => (typeof v === 'string' && v.trim() && !isInsult(v) ? v : fallback);

  // ───────────── Physique & course ─────────────
  const GRAVITY = 2600, JUMP_V = 900, DBL_V = 760, RISE_CUT = 2.2;
  const SPEED_BASE = 380, SPEED_MAX = 820, UNITS_PER_M = 40, PTS_PER_M = 10;
  const BOSS_EVERY = 10000; // points entre deux boss en RUN MODE
  // EASY : le Run sans boss. La vitesse monte plus lentement (jamais sous la vitesse de départ : les obstacles restent franchissables),
  // les obstacles sont plus espacés et les gains sont réduits.
  const EASY = { ramp: 0.6, gap: 1.2, gains: 0.5 };
  // RUN : trois difficultés. HARDCORE accélère plus tôt, rapproche un peu les obstacles (jamais sous la portée d'un saut) et paie davantage.
  const DIFFICULTIES = {
    easy: { name: 'EASY', ramp: EASY.ramp, gap: EASY.gap, gains: EASY.gains, aggr: 1 },
    normal: { name: 'NORMAL', ramp: 1, gap: 1, gains: 1, aggr: 1 },
    hard: { name: 'HARDCORE', ramp: 1.5, gap: 0.96, gains: 1.5, aggr: 1.2 },
  };
  const SECRET_BOSS = { scale: 0.8, aggr: 1 };
  // Jeton x2 : acheté avec des éclats gagnés en jouant, utilisé à la fin de la partie de son choix. Double les éclats ramassés, jamais le score.
  const BOOST = { price: 250, max: 20 };
  // Filet : un petit gain garanti si la partie a été réellement jouée (50 m en RUN, 3 ennemis en BATTLE).
  const CONSOLATION = { coins: 10, dist: 50, kills: 3 };
  // Pack de vies, en éclats gagnés en jouant. Utilisable en EASY seulement : les classements RUN et BATTLE ne s'achètent pas.
  const LIFE_PACK = { lives: 7, price: 700, max: 14, perGame: 3 };

  // Obstacles : dessin (w,h), altitude du bas (y), hitbox [dx, dy, w, h]. bob = amplitude de va-et-vient vertical.
  const OT = {
    spike:   { w: 30, h: 42, y: 0, box: [8, 0, 14, 34] },
    block:   { w: 40, h: 44, y: 0, box: [4, 0, 32, 40] },
    totem:   { w: 40, h: 86, y: 0, box: [4, 0, 32, 82] },
    droneLo: { w: 48, h: 26, y: 36, box: [6, 2, 36, 22], slide: true },
    droneHi: { w: 48, h: 26, y: 150, box: [6, 2, 36, 22] },
    laser:   { w: 20, h: 1400, y: 34, box: [4, 0, 12, 1400], slide: true },
    crawler: { w: 36, h: 26, y: 0, box: [5, 0, 26, 22], vx: 150 },
    rock:    { w: 36, h: 28, y: 0, box: [6, 0, 24, 24] },
    saw:     { w: 34, h: 34, y: 8, box: [6, 6, 22, 22], bob: 60 },       // scie orbitale : monte et descend
    skel:    { w: 34, h: 48, y: 0, box: [9, 0, 16, 40], vx: 70 },        // squelette de faille (sprite)
    bat:     { w: 40, h: 26, y: 48, box: [8, 4, 24, 16], slide: true, vx: 60, wave: 14 }, // chauve-souris (sprite)
  };
  const PBOX = { stand: [-13, 2, 26, 42], slide: [-21, 2, 40, 20] };

  // ───────────── Raretés ─────────────
  const RARITY = {
    common:    { name: 'Commun', color: '#b9c2dc', order: 0, value: 60 },
    rare:      { name: 'Rare', color: '#3ea8ff', order: 1, value: 150 },
    epic:      { name: 'Épique', color: '#b65cff', order: 2, value: 400 },
    legendary: { name: 'Légendaire', color: '#ffb13e', order: 3, value: 1000 },
    mythic:    { name: 'Mythique', color: '#ff3e8a', order: 4, value: 3000 },
  };
  const RARITIES = Object.keys(RARITY);
  // Probabilités affichées au joueur (en %).
  const LOOT_TABLES = {
    capsule: { common: 50, rare: 32, epic: 13, legendary: 4.5, mythic: 0.5 },
    boss:    { rare: 55, epic: 30, legendary: 12, mythic: 3 },
    rare:    { rare: 70, epic: 24, legendary: 5.5, mythic: 0.5 },
    epic:    { epic: 80, legendary: 18, mythic: 2 },
    legendary: { legendary: 92, mythic: 8 },
    mythic:  { mythic: 100 },
  };

  // ───────────── Personnages ─────────────
  // kind 'vector' = dessiné par le code ; 'sprite' = planche d'images fournie. attack : 'ranged' (arme) ou 'melee'.
  const CHARACTERS = [
    { id: 'luma', name: 'Luma', rarity: 'common', kind: 'vector', price: 0, attack: 'ranged', hp: 5, speed: 1,
      desc: 'Coursier de lumière, fidèle depuis la première course.', perk: { id: 'cd', val: 0.1, text: 'Polyvalent : recharge des compétences −10 %' },
      col: { body: '#6ff7ff', body2: '#2b6bff', glow: '#3ef2ff' } },
    { id: 'pixel', name: 'Pixel', rarity: 'common', kind: 'vector', price: 600, attack: 'ranged', hp: 5, speed: 1,
      desc: 'Un vieux robot 8-bit qui refuse la retraite.', perk: { id: 'retro', val: 0.1, text: 'Rétro : cadence d’attaque +10 %' },
      col: { body: '#7dff8a', body2: '#1f8f4a', glow: '#7dff8a' } },
    { id: 'striker', name: 'Striker', rarity: 'rare', kind: 'sprite', sprite: 'striker', price: 1500, attack: 'melee', hp: 6, speed: 1.1,
      desc: 'Lame rapide à l’écharpe de feu. Frappe avant qu’on la voie.', perk: { id: 'agile', val: 0.2, text: 'Agile : double saut +20 %, esquive rechargée 30 % plus vite' },
      col: { glow: '#ff7a3e' } },
    { id: 'bastion', name: 'Bastion', rarity: 'rare', kind: 'vector', price: 1800, attack: 'ranged', hp: 5, speed: 0.9,
      desc: 'Un mur blindé sur deux jambes. Lent, mais il encaisse.', perk: { id: 'tank', val: 0.4, text: 'Résistant : +2 PV, bouclier +40 %' },
      col: { body: '#c9d2e8', body2: '#4a5578', glow: '#8fb2ff' } },
    { id: 'kael', name: 'Kael', rarity: 'epic', kind: 'vector', price: 3000, attack: 'melee', hp: 5, speed: 1,
      desc: 'Rōnin cybernétique à la lame de plasma, maître du combo en trois coups.', perk: { id: 'blade', val: 0.25, text: 'Combattant : +1 PV, dégâts de mêlée +25 %' },
      col: { body: '#e6ecff', body2: '#2e2460', glow: '#c77dff', visor: '#0b0618', eye: '#7df9ff' } },
    { id: 'volt', name: 'Volt', rarity: 'epic', kind: 'vector', price: null, req: { level: 8 }, attack: 'ranged', hp: 5, speed: 1,
      desc: 'Sphère d’ingénierie toujours suivie de son mini-drone.', perk: { id: 'drone', val: 1, text: 'Technologique : drone personnel permanent' },
      col: { body: '#ffe14d', body2: '#ff8a1e', glow: '#ffd34d' } },
    { id: 'nova', name: 'Nova', rarity: 'legendary', kind: 'vector', price: 6000, req: { level: 15 }, attack: 'ranged', hp: 5, speed: 1.05,
      desc: 'Une étoile qui a choisi de courir. Son énergie brûle tout.', perk: { id: 'power', val: 0.35, text: 'Offensive : attaque et laser +35 %' },
      col: { body: '#ffffff', body2: '#ff5df0', glow: '#ff9df5' } },
    { id: 'ossian', name: 'Ossian', rarity: 'legendary', kind: 'sprite', sprite: 'skel', price: null, req: { boss: 'roios' }, attack: 'melee', hp: 5, speed: 1,
      desc: 'Un squelette de faille libéré par la chute du Roi-Os.', perk: { id: 'undying', val: 1, text: 'Immortel : une seconde chance gratuite par partie' },
      col: { glow: '#d8e2ff' } },
    { id: 'nocturne', name: 'Nocturne', rarity: 'mythic', kind: 'sprite', sprite: 'bat', price: null, req: { boss: 'nuee' }, attack: 'ranged', hp: 5, speed: 1.2,
      desc: 'Héritière de la Nuée. Ne touche presque jamais le sol.', perk: { id: 'flight', val: 1, text: 'Vol : un saut aérien supplémentaire' },
      col: { glow: '#b18cff', tint: '#c9a6ff' } },
    { id: 'spectre', name: 'Spectre', rarity: 'mythic', kind: 'vector', price: null, req: { secret: 'konami' }, secret: true, attack: 'ranged', hp: 5, speed: 1,
      desc: 'Personne ne sait d’où il vient. Certains disent : d’un vieux code.', perk: { id: 'phase', val: 0.2, text: 'Spectral : esquive rechargée 20 % plus vite, traînée spectrale' },
      col: { body: '#e9f2ff', body2: '#7c8cff', glow: '#bcd0ff' } },
    // Récompense de l'Aventure : le héros du « Dernier Commit », jouable partout une fois l'Aventure terminée.
    { id: 'luckenson', name: 'Luckenson', rarity: 'mythic', kind: 'hero', price: null, req: { adventure: 'fork' }, attack: 'ranged', hp: 6, speed: 1.05,
      // 4.4 : inspiré de la solidité de Bastion sans la copier — pas de PV en plus ni de lenteur, mais un pare-feu qui se recharge
      // et une seconde vie (« Rollback ») une fois par partie. Dégâts +12 % (au lieu de +15 %) pour compenser.
      desc: 'Le créateur de Luma Rush, revenu de la faille avec tous ses fragments. Il connaît le code du jeu : il en profite.', perk: { id: 'createur', val: 0.12, text: 'Créateur : dégâts +12 %, recharge −10 % · PARE-FEU : bloque un coup toutes les 15 s · ROLLBACK : revient une fois par partie' },
      col: { body: '#2b2b33', body2: '#e8e8ee', glow: '#4dffb8' } },
  ];

  // Style de jeu de chaque personnage, et type de relique avec lequel il a le plus d'affinité (+30 % sur cette relique).
  const STYLES = {
    luma: ['Polyvalent', 'cd'], pixel: ['Tireur', 'coins'], striker: ['Duelliste', 'speed'], bastion: ['Rempart', 'shield'], kael: ['Bretteur', 'dmg'],
    volt: ['Technicien', 'cd'], nova: ['Offensif', 'dmg'], ossian: ['Increvable', 'hp'], nocturne: ['Voltigeur', 'speed'], spectre: ['Insaisissable', 'xp'], luckenson: ['Créateur', 'dmg'],
  };
  const AFFINITY_BONUS = 0.3;
  // Synergies : deux reliques complémentaires, ou un personnage à distance avec son arme favorite.
  const RELIC_SYNERGIES = [
    { id: 'arsenal', name: 'Arsenal', effs: ['dmg', 'dmg'], text: 'Dégâts +6 %', apply: m => { m.dmg += 0.06; } },
    { id: 'colosse', name: 'Colosse', effs: ['dmg', 'hp'], text: '+1 PV en Battle', apply: m => { m.hp += 1; } },
    { id: 'duelliste', name: 'Duelliste', effs: ['dmg', 'speed'], text: 'Dégâts de mêlée +10 %', apply: m => { m.melee *= 1.1; } },
    { id: 'forteresse', name: 'Forteresse', effs: ['hp', 'shield'], text: 'Durée du bouclier +20 %', apply: m => { m.shieldDur *= 1.2; } },
    { id: 'gardien', name: 'Mage gardien', effs: ['cd', 'shield'], text: 'Recharge des compétences −6 %', apply: m => { m.cdMult *= 0.94; } },
    { id: 'tempo', name: 'Tempo', effs: ['cd', 'speed'], text: 'Cadence d’attaque +8 %', apply: m => { m.rate *= 1.08; } },
    { id: 'tresor', name: 'Chasseur de trésors', effs: ['coins', 'xp'], text: 'Éclats et expérience +6 %', apply: m => { m.coins += 0.06; m.xp += 0.06; } },
  ];
  const WEAPON_SYNERGIES = [
    { id: 'luma_blaster', name: 'Fidèle compagnon', char: 'luma', weapons: ['blaster'], text: 'Dégâts de l’arme +12 %', apply: m => { m.weaponDmg += 0.12; } },
    { id: 'pixel_smg', name: 'Salve 8-bit', char: 'pixel', weapons: ['smg'], text: 'Dégâts de l’arme +15 %', apply: m => { m.weaponDmg += 0.15; } },
    { id: 'bastion_frost', name: 'Glacier', char: 'bastion', weapons: ['frost'], text: 'Le givre dure 1 s de plus', apply: m => { m.slowBonus += 1; } },
    { id: 'volt_arc', name: 'Surtension', char: 'volt', weapons: ['voltarc'], text: 'La foudre rebondit une fois de plus', apply: m => { m.chainBonus += 1; } },
    { id: 'nova_blast', name: 'Supernova', char: 'nova', weapons: ['mortar', 'rocket'], text: 'Rayon d’explosion +25 %', apply: m => { m.splashK *= 1.25; } },
    { id: 'nocturne_disc', name: 'Aile tranchante', char: 'nocturne', weapons: ['disc'], text: 'Dégâts de l’arme +18 %', apply: m => { m.weaponDmg += 0.18; } },
    { id: 'spectre_rail', name: 'Tir fantôme', char: 'spectre', weapons: ['railgun', 'laser'], text: 'Dégâts de l’arme +12 %', apply: m => { m.weaponDmg += 0.12; } },
    // 4.0 : une synergie pour chaque nouvelle arme.
    { id: 'bastion_mines', name: 'Champ de mines', char: 'bastion', weapons: ['mines'], text: 'Une mine de plus en même temps', apply: m => { m.mineBonus += 1; } },
    { id: 'luma_charge', name: 'Pleine charge', char: 'luma', weapons: ['charge'], text: 'Charge 25 % plus rapide', apply: m => { m.rate *= 1.25; } },
    { id: 'volt_quake', name: 'Réplique', char: 'volt', weapons: ['quake'], text: 'Étourdissement +0,3 s', apply: m => { m.stunBonus += 0.3; } },
    { id: 'pixel_prism', name: 'Pixel parfait', char: 'pixel', weapons: ['prism'], text: 'Dégâts de l’arme +12 %', apply: m => { m.weaponDmg += 0.12; } },
  ];

  // ───────────── Skins (palettes applicables à tout personnage) ─────────────
  const SKINS = [
    { id: 'default', name: 'Original', rarity: 'common', price: 0, style: 'Original' },
    { id: 'braise', name: 'Braise', rarity: 'rare', price: 300, style: 'Démon de braise', pal: { body: '#ffc14d', body2: '#ff3e5e', glow: '#ff8a3e' }, fx: 'fire' },
    { id: 'menthe', name: 'Menthe', rarity: 'common', price: 600, style: 'Druide', pal: { body: '#9dffc8', body2: '#13a383', glow: '#4dffb0' } },
    { id: 'glace', name: 'Glace', rarity: 'rare', price: null, req: { level: 6 }, style: 'Chevalier de givre', pal: { body: '#e6fbff', body2: '#5fb8ff', glow: '#9fe6ff' }, fx: 'ice' },
    { id: 'cyber', name: 'Cyberpunk', rarity: 'epic', price: 900, style: 'Guerrier futuriste', pal: { body: '#ff3ea5', body2: '#2a1460', glow: '#3ef2ff' } },
    { id: 'neant', name: 'Néant', rarity: 'epic', price: 1200, style: 'Assassin de l’ombre', pal: { body: '#4a2b80', body2: '#130829', glow: '#a66bff', eye: '#e0b8ff' } },
    { id: 'aurum', name: 'Aurum', rarity: 'legendary', price: 2500, style: 'Paladin doré', pal: { body: '#fff1a8', body2: '#d0901a', glow: '#ffd34d' }, fx: 'gold' },
    { id: 'galaxie', name: 'Galaxie', rarity: 'legendary', price: null, req: { level: 30 }, style: 'Mage cosmique', pal: { body: '#6b4dff', body2: '#14063a', glow: '#c79bff' }, fx: 'stars' },
    { id: 'prisme', name: 'Prisme', rarity: 'legendary', price: 4000, style: 'Couronne prisme', rainbow: true },
    { id: 'fantome', name: 'Fantôme', rarity: 'epic', price: null, req: { secret: 'egg' }, secret: true, style: 'Spectre enchaîné', pal: { body: '#f2f7ff', body2: '#9fb4d9', glow: '#e6f0ff' }, ghost: true },
    { id: 'retro', name: '8-bit', rarity: 'rare', price: null, req: { secret: 'word' }, secret: true, style: 'Héros 8-bit', pal: { body: '#9bbc0f', body2: '#306230', glow: '#8bac0f' } },
    // Stickman : silhouette en bâtons dessinée par le jeu. Cosmétique ; le décor et le style général ne changent pas.
    { id: 'stickman', name: 'Stickman', rarity: 'rare', price: 800, style: 'Combattant', stick: true, pal: { body: '#ffffff', body2: '#c9d2ff', glow: '#3ef2ff' } },
    // 4.9 : tenues pensées pour Luckenson (veste = body2, pantalon = body, détails = glow) ; elles habillent aussi les autres personnages.
    { id: 'immacule', name: 'Tenue immaculée', rarity: 'epic', price: 2500, style: 'Tenue de Luckenson', pal: { body: '#1b1b21', body2: '#f2efe6', glow: '#ffd34d' } },
    { id: 'streetrouge', name: 'Streetwear rouge', rarity: 'rare', price: 1200, style: 'Tenue de Luckenson', pal: { body: '#e9e5da', body2: '#a3122a', glow: '#ff3e6c' } },
    { id: 'camonuit', name: 'Camouflage nuit', rarity: 'rare', price: 1500, style: 'Tenue de Luckenson', pal: { body: '#4a5a3a', body2: '#1e2a1a', glow: '#9dff8a' } },
    { id: 'createur', name: 'Tenue du créateur', rarity: 'legendary', price: 6000, style: 'Tenue de Luckenson', pal: { body: '#14102a', body2: '#3a1f8a', glow: '#3ef2ff' } },
    // Exclusifs aux boss (50 % de chance à chaque victoire).
    { id: 'chrome', name: 'Chrome Oméga', rarity: 'epic', boss: 'omega', style: 'Samouraï d’acier', pal: { body: '#e8eef8', body2: '#5a6a8a', glow: '#ff3e6c' } },
    { id: 'omegared', name: 'Œil Rouge', rarity: 'legendary', boss: 'omega', style: 'Chevalier maudit', pal: { body: '#ff5a6e', body2: '#3a0614', glow: '#ff2e4c' } },
    { id: 'ivoire', name: 'Os d’ivoire', rarity: 'epic', boss: 'roios', style: 'Roi squelette', pal: { body: '#fff8e6', body2: '#b8a67a', glow: '#fff1c2' } },
    { id: 'sepulcre', name: 'Sépulcre', rarity: 'legendary', boss: 'roios', style: 'Nécromancien', pal: { body: '#5c6b5a', body2: '#1a2418', glow: '#9dff8a' } },
    { id: 'encre', name: 'Nuit d’encre', rarity: 'epic', boss: 'nuee', style: 'Démon de la nuit', pal: { body: '#3b2a66', body2: '#0b0618', glow: '#8f6bff' } },
    { id: 'lune', name: 'Lune pâle', rarity: 'legendary', boss: 'nuee', style: 'Prêtresse lunaire', pal: { body: '#f6f0ff', body2: '#8d84b8', glow: '#ffffff' } },
    { id: 'lave', name: 'Lave vive', rarity: 'epic', boss: 'magma', style: 'Golem de lave', pal: { body: '#ffb13e', body2: '#a01d00', glow: '#ff6a1e' }, fx: 'fire' },
    { id: 'obsidienne', name: 'Obsidienne', rarity: 'legendary', boss: 'magma', style: 'Seigneur d’obsidienne', pal: { body: '#2b2233', body2: '#05030a', glow: '#ff5a1e' } },
    { id: 'eclipse', name: 'Éclipse', rarity: 'legendary', boss: 'eclipse', style: 'Gardien de l’éclipse', pal: { body: '#1a1030', body2: '#000000', glow: '#ffd34d' } },
    { id: 'aurore', name: 'Aurore prismatique', rarity: 'mythic', boss: 'eclipse', style: 'Ange de l’aurore', rainbow: true },
    { id: 'abysse', name: 'Abysse', rarity: 'mythic', boss: 'neant', style: 'Démon des abysses', pal: { body: '#0b0b14', body2: '#000000', glow: '#ff3e8a' } },
    // 4.9 : un skin exclusif par boss des mondes 7 à 11, garanti à la première victoire.
    { id: 'cendres', name: 'Cendre royale', rarity: 'legendary', boss: 'seigneur', style: 'Seigneur des cendres', pal: { body: '#3a1a12', body2: '#120402', glow: '#ff6a1f' }, fx: 'fire' },
    { id: 'maree', name: 'Marée noire', rarity: 'legendary', boss: 'leviathan', style: 'Plongeur des abysses', pal: { body: '#16405a', body2: '#020814', glow: '#3ef2ff' } },
    { id: 'seve', name: 'Sève maudite', rarity: 'legendary', boss: 'arbremere', style: 'Druide corrompu', pal: { body: '#4a7a2a', body2: '#1a1006', glow: '#ff5df0' } },
    { id: 'seraphin', name: 'Séraphin d’or', rarity: 'mythic', boss: 'archonte', style: 'Gardien céleste', pal: { body: '#f4f4ff', body2: '#c89a1a', glow: '#ffd34d' }, fx: 'gold' },
    { id: 'oubli', name: 'Voile de l’oubli', rarity: 'mythic', boss: 'oublie', style: 'Voyageur oublié', pal: { body: '#1a0430', body2: '#05000a', glow: '#ff5df0' }, fx: 'stars' },
  ];

  // ───────────── Compétences actives ─────────────
  // dur en s, cd en s. up = amélioration permanente liée.
  const SKILLS = [
    { id: 'jetpack', name: 'Jetpack', price: 800, icon: 'v:jetpack', dur: 3, cd: 22, up: 'jetpack', desc: 'Vole quelques secondes au-dessus des obstacles et des attaques au sol.' },
    { id: 'shield', name: 'Bouclier', price: 0, icon: 'rpg:25', dur: 4, cd: 20, up: 'shield', desc: 'Bulle qui absorbe les collisions et les attaques pendant sa durée.' },
    { id: 'hyper', name: 'Hypervitesse', price: 1000, icon: 'v:hyper', dur: 3, cd: 26, up: 'cd', desc: 'Accélère et pulvérise les dangers traversés.' },
    { id: 'laser', name: 'Laser', price: 900, icon: 'gun:2,3', dur: 0.7, cd: 14, up: 'laser', desc: 'Rayon d’énergie droit devant : détruit obstacles et ennemis.' },
    { id: 'bomb', name: 'Bombe énergétique', price: 1100, icon: 'gun:1,2', dur: 0, cd: 24, up: 'laser', desc: 'Onde de choc qui frappe tout autour de toi.' },
    { id: 'magnet', name: 'Aimant', price: 500, icon: 'v:magnet', dur: 8, cd: 20, up: 'magnet', desc: 'Attire les éclats et bonus proches.' },
    { id: 'second', name: 'Seconde chance', price: 1500, icon: 'gun:0,0', dur: 0, cd: 0, uses: 1, passive: true, desc: 'Survis une fois à un coup fatal (1 fois par partie, automatique).' },
    { id: 'drone', name: 'Drone protecteur', price: 1300, icon: 'v:drone', dur: 12, cd: 30, up: 'drone', desc: 'Un drone t’accompagne et tire sur les dangers.' },
    // 4.1 : contrôle de foule (absent jusque-là : rien ne figeait ni ne regroupait les ennemis).
    { id: 'cryo', name: 'Onde de givre', price: 1200, icon: 'v:cryo', dur: 2, cd: 24, up: 'laser', desc: 'Fige les ennemis proches 2 s, puis les ralentit ; efface les tirs ennemis autour de toi. Un boss retarde son attaque.' },
    { id: 'vortex', name: 'Puits gravitationnel', price: 1400, icon: 'v:vortex', dur: 3, cd: 26, up: 'laser', desc: 'Un tourbillon devant toi aspire les ennemis au sol et les blesse pendant 3 s : idéal avec les armes à explosion.' },
  ];
  const UPGRADES = [
    { id: 'shield', name: 'Bouclier longue durée', desc: '+0,8 s de bouclier par niveau', max: 5, base: 220 },
    { id: 'jetpack', name: 'Réservoir de jetpack', desc: '+0,5 s de vol par niveau', max: 5, base: 220 },
    { id: 'laser', name: 'Cristal de laser', desc: '+20 % de puissance laser et bombe par niveau', max: 5, base: 260 },
    { id: 'magnet', name: 'Bobine d’aimant', desc: '+40 de portée et +1 s par niveau', max: 5, base: 200 },
    { id: 'drone', name: 'Processeur de drone', desc: '+15 % de cadence et de dégâts par niveau', max: 5, base: 260 },
    { id: 'coins', name: 'Prospecteur', desc: '+5 % d’éclats gagnés par niveau', max: 5, base: 300 },
    { id: 'cd', name: 'Surcadençage', desc: '−5 % de temps de recharge par niveau', max: 5, base: 320 },
  ];
  // Maîtrise d'une arme possédée : +8 % de dégâts de l'arme par niveau.
  const MASTERY = { max: 3, step: 0.08, prices: [500, 1100, 2000] };
  const upgradePrice = (id, lvl) => { const u = UPGRADES.find(x => x.id === id); return u && lvl < u.max ? Math.round(u.base * Math.pow(1.8, lvl) / 10) * 10 : null; };

  // ───────────── Armes (BATTLE, personnages à distance) — icônes du pack d'armes ─────────────
  const WEAPONS = [
    { id: 'blaster', name: 'Blaster néon', rarity: 'common', price: 0, icon: [5, 2], dmg: 12, rate: 0.24, speed: 950, desc: 'Fiable, équilibré.' },
    { id: 'smg', name: 'Mitraillette pulse', rarity: 'rare', price: 900, icon: [2, 2], dmg: 5.5, rate: 0.085, speed: 1000, spread: 0.08, desc: 'Cadence infernale, faibles dégâts.' },
    { id: 'revolver', name: 'Revolver lourd', rarity: 'rare', price: 1000, icon: [1, 0], dmg: 34, rate: 0.6, speed: 1200, desc: 'Lent mais chaque balle compte.' },
    { id: 'shotgun', name: 'Fusil à dispersion', rarity: 'epic', price: 1300, icon: [3, 0], dmg: 8, rate: 0.7, speed: 850, pellets: 5, spread: 0.35, desc: 'Cinq plombs : dévastateur de près.' },
    { id: 'laser', name: 'Pistolet laser', rarity: 'epic', price: 1700, icon: [2, 3], dmg: 16, rate: 0.3, speed: 1500, pierce: 2, desc: 'Traverse deux ennemis.' },
    { id: 'railgun', name: 'Railgun', rarity: 'legendary', price: 2600, icon: [3, 2], dmg: 70, rate: 1.0, speed: 2200, pierce: 99, desc: 'Transperce toute la ligne.' },
    { id: 'rocket', name: 'Lance-roquettes', rarity: 'legendary', price: 2400, icon: [4, 0], dmg: 48, rate: 0.95, speed: 650, splash: 80, desc: 'Explosion de zone.' },
    // 3.5 : chaque nouvelle arme apporte une mécanique que les autres n'ont pas. shot = apparence du projectile.
    { id: 'frost', name: 'Canon à givre', rarity: 'rare', price: 1400, icon: [4, 5], dmg: 10, rate: 0.2, speed: 820, slow: 1.6, shot: 'frost', col: '#9fe6ff', desc: 'Givre les ennemis : ils agissent 45 % plus lentement pendant 1,6 s. Les boss résistent.' },
    { id: 'voltarc', name: 'Arc voltaïque', rarity: 'epic', price: 1900, icon: [3, 4], dmg: 17, rate: 0.42, speed: 900, chain: 2, shot: 'volt', col: '#ffe14d', desc: 'La foudre rebondit sur 2 ennemis proches (60 % des dégâts).' },
    { id: 'disc', name: 'Disque boomerang', rarity: 'epic', price: 2100, icon: [0, 4], dmg: 24, rate: 0.8, speed: 720, boomer: 0.38, pierce: 99, shot: 'disc', col: '#4dffb8', desc: 'Traverse les ennemis puis revient : chacun peut être touché à l’aller et au retour.' },
    // 4.0 : quatre façons de jouer de plus. mine : mines au sol · charge : tir à charger · quake : onde au sol · focus : dégâts qui montent sur la même cible.
    { id: 'mines', name: 'Semeur de mines', rarity: 'rare', price: 1500, icon: [4, 3], dmg: 46, rate: 0.75, speed: 0, mine: 4, splash: 75, shot: 'mine', col: '#ff5d8a', desc: 'Lance une mine sous l’ennemi le plus proche : elle s’arme, explose à son passage et bondit sur les volants qui passent au-dessus. 4 mines à la fois.' },
    { id: 'charge', name: 'Canon à charge', rarity: 'epic', price: 2000, icon: [3, 1], dmg: 14, rate: 0.3, speed: 1300, charge: 1, shot: 'charge', col: '#7df9ff', desc: 'Maintiens pour charger, relâche pour tirer : jusqu’à 4,5 fois plus de dégâts, et la charge complète traverse tout.' },
    { id: 'quake', name: 'Marteau sismique', rarity: 'epic', price: 2200, icon: [4, 1], dmg: 30, rate: 0.7, speed: 620, quake: 0.6, pierce: 99, shot: 'quake', col: '#ffb14d', desc: 'Une onde court au sol, traverse les ennemis et les étourdit 0,6 s. Contre un volant, elle part en tir direct, sans étourdir.' },
    { id: 'prism', name: 'Rayon prisme', rarity: 'legendary', price: 2800, icon: [2, 4], dmg: 5, rate: 0.12, speed: 1600, focus: 1, shot: 'prism', col: '#ff9df5', desc: 'Plus tu restes sur la même cible, plus il brûle : jusqu’à 2 fois les dégâts. Changer de cible remet à zéro.' },
    { id: 'mortar', name: 'Mortier à gravité', rarity: 'legendary', price: 2700, icon: [4, 2], dmg: 52, rate: 1.15, speed: 520, lob: 1100, splash: 95, shot: 'mortar', col: '#c77dff', desc: 'Tir en cloche qui retombe et explose : atteint ce qui est en contrebas ou derrière une file.' },
    // 4.6 : arme mythique, récompense de l'Aventure. Seule arme à retardement et à tête chercheuse : la comète marque sa
    // cible ; 0,5 s plus tard la marque explose en nova (50 % des dégâts autour) et libère 3 éclats qui traquent d'autres ennemis.
    { id: 'comet', name: 'Comète du Créateur', rarity: 'mythic', price: null, req: { adventure: 'fork' }, icon: [5, 4], dmg: 42, rate: 0.62, speed: 780, sigil: 0.5, shards: 3, shot: 'comet', col: '#ffe27a',
      desc: 'Marque sa cible d’un sceau stellaire : 0,5 s plus tard, nova (50 % des dégâts autour) et 3 éclats qui traquent d’autres ennemis (25 % chacun).' },
  ];

  // ───────────── Objets rares (icônes du pack RPG 16x16, index = ligne*8 + colonne) ─────────────
  const ITEM_DEFS = [
    ['Lame du coursier', 'c', 'dmg'], ['Épée du gardien', 'r', 'dmg'], ['Rapière d’argent', 'c', 'dmg'], ['Cimeterre des dunes', 'r', 'dmg'],
    ['Lame de braise', 'e', 'dmg'], ['Épée d’émeraude', 'e', 'dmg'], ['Lame solaire', 'l', 'dmg'], ['Excalumen', 'm', 'dmg'],
    ['Lance de patrouille', 'c', 'dmg'], ['Lance au ruban', 'r', 'speed'], ['Trident des abysses', 'e', 'dmg'], ['Grande lame', 'r', 'dmg'],
    ['Hachette', 'c', 'dmg'], ['Hache double', 'r', 'dmg'], ['Pioche de mineur', 'c', 'coins'], ['Hallebarde lunaire', 'e', 'dmg'],
    ['Arc de chasse', 'c', 'speed'], ['Arbalète', 'r', 'dmg'], ['Arc long', 'c', 'speed'], ['Arc runique', 'e', 'cd'],
    ['Bâton noueux', 'c', 'cd'], ['Bâton de lierre', 'r', 'cd'], ['Crosse dorée', 'l', 'cd'], ['Sceptre de rubis', 'l', 'xp'],
    ['Bouclier de bois', 'c', 'shield'], ['Pavois d’acier', 'r', 'shield'], ['Rondache de bronze', 'c', 'hp'], ['Égide dorée', 'l', 'shield'],
    ['Fiole écarlate', 'c', 'hp'], ['Élixir de vie', 'r', 'hp'], ['Fiole d’azur', 'c', 'cd'], ['Potion de mana', 'r', 'cd'],
    ['Pendentif saphir', 'r', 'coins'], ['Collier étoilé', 'e', 'xp'], ['Collier de croc', 'c', 'dmg'], ['Amulette du crâne', 'e', 'dmg'],
    ['Parchemin de givre', 'r', 'cd'], ['Parchemin de feu', 'r', 'dmg'], ['Carte au trésor', 'e', 'coins'], ['Pierre runique', 'e', 'xp'],
    ['Anneau d’or', 'r', 'coins'], ['Anneau saphir', 'e', 'cd'], ['Anneau de rubis', 'e', 'dmg'], ['Anneau d’émeraude', 'l', 'xp'],
    ['Heaume de garde', 'c', 'hp'], ['Heaume nasal', 'r', 'hp'], ['Heaume du croisé', 'e', 'hp'], ['Heaume cornu', 'l', 'hp'],
    ['Bottes de cuir', 'c', 'speed'], ['Solerets d’acier', 'r', 'speed'], ['Bottes ailées', 'l', 'speed'], ['Bottes de voyage', 'c', 'speed'],
    ['Chapeau d’oracle', 'r', 'xp'], ['Chapeau d’archimage', 'e', 'xp'], ['Diadème', 'l', 'coins'], ['Capuche d’ombre', 'e', 'speed'],
    ['Pagne tressé', 'c', 'hp'], ['Plastron', 'r', 'hp'], ['Armure cornue', 'e', 'hp'], ['Armure dorée', 'm', 'hp'],
    ['Gant de cuir', 'c', 'dmg'], ['Gant de combat', 'r', 'dmg'], ['Gantelet', 'r', 'shield'], ['Gantelet d’acier', 'e', 'shield'],
    ['Pomme croquante', 'c', 'hp'], ['Fromage affiné', 'c', 'coins'], ['Œuf au plat', 'c', 'xp'], ['Part de tarte', 'c', 'hp'],
    ['Clé de bronze', 'r', 'coins'], ['Clé d’argent', 'e', 'coins'], ['Bougie éternelle', 'l', 'cd'], ['Calice des failles', 'm', 'coins'],
  ];
  const RCODE = { c: 'common', r: 'rare', e: 'epic', l: 'legendary', m: 'mythic' };
  const EFFECT = {
    dmg: { text: v => `Dégâts +${v} %`, vals: [4, 7, 11, 16, 25] },
    speed: { text: v => `Vitesse en Battle +${v} %`, vals: [3, 5, 8, 12, 18] },
    coins: { text: v => `Éclats gagnés +${v} %`, vals: [3, 5, 8, 12, 20] },
    xp: { text: v => `Expérience +${v} %`, vals: [4, 7, 11, 16, 25] },
    cd: { text: v => `Recharge des compétences −${v} %`, vals: [3, 5, 8, 12, 18] },
    shield: { text: v => `Durée du bouclier +${v} %`, vals: [8, 14, 22, 32, 50] },
    hp: { text: v => `+${v} PV en Battle`, vals: [1, 1, 2, 2, 3] },
  };
  const ITEMS = ITEM_DEFS.map(([name, r, eff], i) => {
    const rarity = RCODE[r], val = EFFECT[eff].vals[RARITY[rarity].order];
    return { id: 'i' + i, idx: i, name, rarity, eff, val, effText: EFFECT[eff].text(val) };
  });

  // ───────────── Thèmes ─────────────
  // zones : 4 palettes [ciel haut, ciel milieu, horizon, sol, accent]. sky : style du décor. amb : particules d'ambiance.
  const THEMES = [
    { id: 'cyber', name: 'Cyberpunk', price: 0, sky: 'city', amb: null, music: 0, accent: '#3ef2ff', desc: 'La ville néon originelle.',
      zones: [['Crépuscule néon', '#070220', '#2b0b52', '#8a2a7a', '#140630', '#3ef2ff'], ['Aurore glacée', '#010c1c', '#06324f', '#138a8a', '#03131f', '#8cff6d'],
        ['Fournaise', '#120306', '#4d0f1c', '#c2551d', '#1a0508', '#ffd34d'], ['Abysse électrique', '#02021a', '#0c1266', '#4a35c4', '#05031f', '#ff5df0']] },
    { id: 'ice', name: 'Monde glacé', price: 800, sky: 'ice', amb: 'snow', music: 1, accent: '#9fe6ff', desc: 'Glaciers, aurores et neige qui tombe.',
      zones: [['Banquise', '#020a1a', '#0d3358', '#5fa9c9', '#0a1a2c', '#9fe6ff'], ['Aurore boréale', '#010814', '#063a3a', '#1fb39a', '#04161a', '#7dffcf'],
        ['Nuit polaire', '#000814', '#0a1440', '#3a4d9a', '#050a1c', '#c9d8ff'], ['Cristal', '#08061a', '#2a1a5a', '#8a7ad9', '#0c0820', '#e6dcff']] },
    { id: 'volcano', name: 'Monde volcanique', price: 1200, sky: 'volcano', amb: 'embers', music: 2, accent: '#ff8a3e', desc: 'Roche en fusion et pluie de braises.',
      zones: [['Coulée', '#0d0202', '#3d0a06', '#b8380f', '#160403', '#ff8a3e'], ['Cendres', '#0a0808', '#2e2420', '#7a4a32', '#120c0a', '#ffb13e'],
        ['Cœur ardent', '#140000', '#5a0a00', '#ff4a0a', '#1c0300', '#ffd34d'], ['Obsidienne', '#050208', '#1a0a20', '#5a1a3a', '#0a0410', '#ff5a8a']] },
    { id: 'galaxy', name: 'Galaxie', price: null, req: { level: 4 }, sky: 'galaxy', amb: 'stars', music: 3, accent: '#c79bff', desc: 'Nébuleuses et astéroïdes flottants.',
      zones: [['Nébuleuse', '#05010f', '#1f0a3d', '#6b2a8a', '#0a0418', '#c79bff'], ['Bras spiral', '#01030f', '#0a1f4a', '#2a6ab0', '#03081a', '#7dd3ff'],
        ['Supernova', '#0f0208', '#3d0a2a', '#d94a7a', '#14040c', '#ffd34d'], ['Vide', '#000000', '#060614', '#1a1a3a', '#030308', '#ffffff']] },
    { id: 'forest', name: 'Forêt magique', price: null, req: { level: 10 }, sky: 'forest', amb: 'fireflies', music: 4, accent: '#8cff6d', desc: 'Arbres géants, champignons et lucioles.',
      zones: [['Sous-bois', '#020a06', '#0a2a1a', '#2a7a4a', '#06140a', '#8cff6d'], ['Clairière', '#03081a', '#1a2a5a', '#5a8a6a', '#08140c', '#ffe14d'],
        ['Brume', '#06080c', '#1c2a2a', '#5a7a7a', '#0a1010', '#c9fff0'], ['Lune des fées', '#0a0418', '#2a1450', '#8a5ac9', '#0c0818', '#ff9df5']] },
    { id: 'future', name: 'Univers futuriste', price: null, req: { boss: 'omega' }, sky: 'future', amb: null, music: 5, accent: '#ffffff', desc: 'Mégastructures blanches et anneaux orbitaux.',
      zones: [['Station', '#050a14', '#16304a', '#6aa0c9', '#0a121c', '#ffffff'], ['Orbite', '#000408', '#08203a', '#3a7ab0', '#040a12', '#7df9ff'],
        ['Solaris', '#0a0a10', '#3a2a1a', '#d9a05a', '#120e0a', '#ffd34d'], ['Hyperespace', '#04001a', '#1a0a5a', '#5a3ad9', '#08041c', '#ff5df0']] },
  ];

  // ───────────── Boss ─────────────
  // weight : chance relative d'apparition ; minKills : nombre de boss déjà vaincus requis ; first : récompense spéciale au premier kill.
  const BOSSES = [
    { id: 'omega', name: 'SENTINELLE OMÉGA', title: 'Gardienne de la piste', weight: 10, minKills: 0, hp: 1000, runHp: 12, col: '#ff3e6c', col2: '#3ef2ff',
      first: { theme: 'future' }, coins: 450, lore: 'Une IA de sécurité devenue folle depuis l’ouverture des failles.' },
    { id: 'roios', name: 'ROI-OS', title: 'Souverain des cryptes', weight: 10, minKills: 1, hp: 1200, runHp: 14, col: '#e8e0c8', col2: '#9dff8a',
      first: { char: 'ossian' }, coins: 550, lore: 'Le roi d’un royaume oublié, traîné dans le monde néon par une faille.' },
    { id: 'nuee', name: 'NUÉE NOCTURNE', title: 'Reine des chauves-souris', weight: 9, minKills: 2, hp: 1150, runHp: 14, col: '#b18cff', col2: '#ff3e8a',
      first: { char: 'nocturne' }, coins: 600, lore: 'Mille ailes, un seul cri. Elle éteint les villes qu’elle survole.' },
    { id: 'magma', name: 'COLOSSE MAGMA', title: 'Cœur du volcan', weight: 8, minKills: 3, hp: 1650, runHp: 16, col: '#ff8a3e', col2: '#ffd34d',
      first: { loot: 'epic' }, coins: 700, lore: 'Un golem de roche en fusion. Chaque pas fait trembler la piste.' },
    { id: 'eclipse', name: 'PRISME ÉCLIPSE', title: 'Entité rare', weight: 2, minKills: 3, hp: 1500, runHp: 16, col: '#ffd34d', col2: '#ff5df0', rare: true,
      first: { loot: 'legendary' }, coins: 1000, lore: 'Une entité cristalline qu’on n’aperçoit qu’une fois sur des dizaines.' },
    // Boss des mondes : poids nul (jamais tirés au sort). Déclarés ici pour que la sauvegarde conserve leurs victoires.
    { id: 'racines', name: 'GARDIEN DES RACINES', title: 'Cœur de la forêt', weight: 0, minKills: 0, hp: 1250, runHp: 14, col: '#8cc653', col2: '#ffb13e', world: true,
      first: { loot: 'legendary' }, coins: 600, lore: 'La forêt l’a fait pousser pour garder ce que la faille voulait lui voler.' },
    { id: 'colosse', name: 'COLOSSE DE LAVE', title: 'Gardien du cratère', weight: 0, minKills: 0, hp: 1700, runHp: 16, col: '#ff6a1f', col2: '#ffd34d', world: true,
      first: { loot: 'legendary' }, coins: 800, lore: 'La faille a réveillé la montagne ; elle s’est levée pour la refermer, et n’a jamais su s’arrêter.' },
    { id: 'titan', name: 'TITAN DU GIVRE', title: 'Gardien du col', weight: 0, minKills: 0, hp: 2000, runHp: 18, col: '#7df9ff', col2: '#ffffff', world: true,
      first: { loot: 'legendary' }, coins: 1000, lore: 'Endormi sous la banquise depuis le premier hiver ; la faille l’a réveillé en plein rêve.' },
    { id: 'roiombres', name: 'ROI DES OMBRES', title: 'Maître du manoir', weight: 0, minKills: 0, hp: 2900, runHp: 20, col: '#b44dff', col2: '#ff5df0', world: true,
      first: { loot: 'mythic' }, coins: 1300, lore: 'Il a éteint chaque lumière du manoir pour ne plus voir ce qu’il avait perdu.' },
    // Lot 6 (4.8) : boss du monde 6, l'Abîme du Néant (vague 60).
    { id: 'trame', name: 'LA TRAME DU VIDE', title: 'Gardienne de l’abîme', weight: 0, minKills: 0, hp: 3300, runHp: 22, col: '#7df9ff', col2: '#b44dff', world: true,
      first: { loot: 'mythic' }, coins: 1500, lore: 'Elle recoud le Néant avec les fils de chaque course abandonnée.' },
    // 4.9 : boss des mondes 7 à 11 (vagues 70, 80, 90, 95 et 125). Premier combat gagné : un skin exclusif garanti (récompense unique du monde).
    { id: 'seigneur', name: 'LE SEIGNEUR DES CENDRES', title: 'Maître de la forteresse', weight: 0, minKills: 0, hp: 3600, runHp: 22, col: '#ff6a1f', col2: '#ffd34d', world: true,
      first: { skin: 'cendres', loot: 'mythic' }, coins: 1700, lore: 'Il a forgé sa couronne dans la lave qui coulait par la première faille.' },
    { id: 'leviathan', name: 'LE LÉVIATHAN', title: 'Souverain des abysses', weight: 0, minKills: 0, hp: 3900, runHp: 24, col: '#3ef2ff', col2: '#4dffb8', world: true,
      first: { skin: 'maree', loot: 'mythic' }, coins: 1900, lore: 'Il dormait sous la cité engloutie. Les failles ont fait trembler son lit.' },
    { id: 'arbremere', name: 'L’ARBRE-MÈRE CORROMPU', title: 'Cœur de la forêt maudite', weight: 0, minKills: 0, hp: 4200, runHp: 24, col: '#8cd25a', col2: '#ff5df0', world: true,
      first: { skin: 'seve', loot: 'mythic' }, coins: 2100, lore: 'La sœur du Gardien des Racines. Le Néant a coulé dans sa sève.' },
    { id: 'archonte', name: 'L’ARCHONTE DES CIEUX', title: 'Gardien des îles brisées', weight: 0, minKills: 0, hp: 4500, runHp: 26, col: '#ffd34d', col2: '#ffffff', world: true,
      first: { skin: 'seraphin', loot: 'mythic' }, coins: 2400, lore: 'Il veille sur ce qui reste du ciel depuis que le Roi du Néant l’a brisé.' },
    { id: 'oublie', name: 'L’OUBLIÉ', title: 'Ce qui reste quand tout s’efface', weight: 0, minKills: 0, hp: 5000, runHp: 28, col: '#ff5df0', col2: '#7df9ff', world: true,
      first: { skin: 'oubli', loot: 'mythic' }, coins: 3500, lore: 'Chaque niveau effacé, chaque idée abandonnée a fini ici. Il se souvient de tout.' },
    { id: 'mac', name: 'LE MAC POSSÉDÉ', title: 'Ton propre ordinateur', weight: 0, minKills: 0, hp: 1100, runHp: 14, col: '#4dffb8', col2: '#c7ccd4', world: true,
      first: { loot: 'legendary' }, coins: 500, lore: 'Il a vu chaque ligne de Luma Rush s’écrire. La faille lui a donné une voix.' },
    // Boss exclusifs des chapitres 2, 3 et 4 de l'Aventure (dessins et attaques : js/aventure-boss.js).
    { id: 'elagueuse', name: 'L’ÉLAGUEUSE', title: 'Machine du Fork', weight: 0, minKills: 0, hp: 1500, runHp: 14, col: '#8cc653', col2: '#e0a23a', world: true,
      first: { loot: 'legendary' }, coins: 600, lore: 'Elle coupe tout ce qui pousse dans la Forêt : chaque arbre est une ligne de ton code.' },
    { id: 'compilateur', name: 'LE COMPILATEUR', title: 'Fournaise du Fork', weight: 0, minKills: 0, hp: 1900, runHp: 16, col: '#ff8a3e', col2: '#3a2a2e', world: true,
      first: { loot: 'legendary' }, coins: 700, lore: 'Il transforme le code du Volcan en armes. Chaque erreur de compilation le rend plus chaud.' },
    { id: 'fork', name: 'LE FORK', title: 'L’autre version de ton code', weight: 0, minKills: 0, hp: 2600, runHp: 18, col: '#ff2e4c', col2: '#1a1424', world: true,
      first: { loot: 'mythic' }, coins: 1000, lore: 'Une copie de Luma Rush qui a continué sans toi. C’est lui qui a écrit ouvrirLaFaille().' },
    { id: 'neant', name: 'LE NÉANT', title: '???', weight: 0, minKills: 0, hp: 2000, runHp: 18, col: '#ff3e8a', col2: '#ffffff', secret: true,
      first: { loot: 'mythic' }, coins: 1500, lore: 'Ton reflet, nourri par chaque course perdue.' },
  ];

  // ───────────── Ennemis du BATTLE MODE ─────────────
  // cost : budget de vague ; from : vague d'apparition ; fly : volant.
  const ENEMIES = {
    scarab:  { name: 'Scarabot', hp: 20, speed: 230, dmg: 1, cost: 1, from: 1, w: 34, h: 24, coins: 2, score: 100, desc: 'Petit robot rapide' },
    bat:     { name: 'Chauve-souris de faille', hp: 16, speed: 170, dmg: 1, cost: 1, from: 1, w: 30, h: 22, fly: true, coins: 2, score: 100, desc: 'Volante, imprévisible' },
    skel:    { name: 'Squelette de faille', hp: 60, speed: 85, dmg: 1, cost: 2, from: 2, w: 26, h: 46, coins: 4, score: 250, desc: 'Résistant, frappe au contact' },
    bomber:  { name: 'Kamikaze', hp: 26, speed: 170, dmg: 2, cost: 2, from: 3, w: 30, h: 30, coins: 3, score: 200, desc: 'Explose près de toi' },
    drone:   { name: 'Drone tireur', hp: 32, speed: 120, dmg: 1, cost: 2, from: 4, w: 44, h: 24, fly: true, coins: 4, score: 250, desc: 'Tire à distance' },
    turret:  { name: 'Pylône sniper', hp: 50, speed: 0, dmg: 1, cost: 3, from: 6, w: 30, h: 44, coins: 5, score: 350, desc: 'Laser chargé, à esquiver en sautant' },
    golem:   { name: 'Golem blindé', hp: 170, speed: 60, dmg: 2, cost: 4, from: 7, w: 44, h: 56, coins: 8, score: 600, desc: 'Très résistant, fonce sur toi' },
    goldbat: { name: 'Chauve-souris dorée', hp: 30, speed: 260, dmg: 0, cost: 0, from: 2, w: 30, h: 22, fly: true, coins: 40, score: 800, desc: 'Rare : fuit, mais rapporte gros', rare: true },
  };
  const MINIBOSSES = {
    captain: { name: 'Capitaine Os', base: 'skel', hp: 420, scale: 2, speed: 95, dmg: 2, coins: 60, score: 3000 },
    alpha:   { name: 'Golem Alpha', base: 'golem', hp: 650, scale: 1.5, speed: 70, dmg: 2, coins: 80, score: 4000 },
  };
  const WAVE_BOOSTS = [
    { id: 'power', name: 'Puissance', text: 'Dégâts +20 %', icon: 'rpg:6' },
    { id: 'rate', name: 'Frénésie', text: 'Cadence d’attaque +15 %', icon: 'rpg:61' },
    { id: 'vital', name: 'Vitalité', text: '+1 PV max et soin', icon: 'rpg:29' },
    { id: 'heal', name: 'Soin complet', text: 'Tous les PV restaurés', icon: 'gun:2,1' },
    { id: 'swift', name: 'Vélocité', text: 'Vitesse +12 %', icon: 'rpg:50' },
    { id: 'focus', name: 'Concentration', text: 'Recharge des compétences −15 %', icon: 'rpg:70' },
    { id: 'crit', name: 'Œil de lynx', text: '15 % de coups critiques (x2)', icon: 'rpg:19' },
    { id: 'leech', name: 'Vampirisme', text: '+1 PV tous les 20 ennemis', icon: 'rpg:35' },
    { id: 'greed', name: 'Cupidité', text: 'Éclats +25 % cette partie', icon: 'rpg:40' },
  ];

  // Avant : « Puissance » et « Frénésie » se multipliaient sans fin (dix choix = ×6,2 dégâts, ×4 cadence).
  // Désormais ils s'ajoutent et s'arrêtent à un plafond ; le joueur doit diversifier.
  const BOOST_CAPS = { dmg: 2.5, rate: 1.75, speed: 1.36, cd: 0.55, crit: 0.6, extraHp: 5 };

  // ───────────── Missions, quotidien, hebdo, succès, niveaux ─────────────
  const MISSIONS = [
    { id: 'coins', scope: 'run', stat: 'coins', goals: [25, 50, 90, 150], text: n => `Ramasse ${n} éclats en une partie` },
    { id: 'dist', scope: 'run', stat: 'dist', goals: [300, 700, 1300, 2200, 3500], text: n => `Parcours ${n} m en une partie` },
    { id: 'near', scope: 'run', stat: 'near', goals: [2, 5, 9], text: n => `Réussis ${n} frôlements en une partie` },
    { id: 'jumps', scope: 'total', stat: 'jumps', goals: [40, 100, 220], text: n => `Saute ${n} fois` },
    { id: 'slides', scope: 'total', stat: 'slideUnder', goals: [8, 20, 45], text: n => `Glisse sous ${n} obstacles` },
    { id: 'powers', scope: 'total', stat: 'powers', goals: [3, 7, 14], text: n => `Attrape ${n} bonus` },
    { id: 'events', scope: 'total', stat: 'events', goals: [1, 3, 6], text: n => `Survis à ${n} événement${n > 1 ? 's' : ''}` },
    { id: 'smash', scope: 'total', stat: 'smash', goals: [3, 8, 16], text: n => `Pulvérise ${n} obstacles` },
    { id: 'dbl', scope: 'total', stat: 'doubleJumps', goals: [15, 40, 90], text: n => `Fais ${n} doubles sauts` },
    { id: 'games', scope: 'total', stat: 'games', goals: [3, 8, 15], text: n => `Termine ${n} parties` },
    { id: 'boss', scope: 'total', stat: 'bosses', goals: [1, 2, 4], text: n => `Bats ${n} boss` },
    { id: 'kills', scope: 'total', stat: 'kills', goals: [30, 80, 200], text: n => `Élimine ${n} ennemis en Battle` },
    { id: 'wave', scope: 'run', stat: 'wave', goals: [3, 6, 10], text: n => `Atteins la vague ${n} en Battle` },
    { id: 'skills', scope: 'total', stat: 'skillsUsed', goals: [5, 15, 30], text: n => `Utilise ${n} compétences` },
  ];
  const DAILY = [
    { id: 'd_dist', stat: 'dist', goals: [1500, 3000], reward: [90, 160], text: n => `Parcours ${n} m` },
    { id: 'd_coins', stat: 'coins', goals: [100, 220], reward: [80, 150], text: n => `Ramasse ${n} éclats` },
    { id: 'd_kills', stat: 'kills', goals: [30, 70], reward: [90, 170], text: n => `Élimine ${n} ennemis` },
    { id: 'd_waves', stat: 'wavesCleared', goals: [5, 10], reward: [90, 170], text: n => `Termine ${n} vagues` },
    { id: 'd_skills', stat: 'skillsUsed', goals: [5, 12], reward: [70, 130], text: n => `Utilise ${n} compétences` },
    { id: 'd_near', stat: 'near', goals: [5, 12], reward: [80, 150], text: n => `Réussis ${n} frôlements` },
    { id: 'd_games', stat: 'games', goals: [3, 6], reward: [60, 120], text: n => `Termine ${n} parties` },
    { id: 'd_boss', stat: 'bosses', goals: [1, 2], reward: [150, 300], text: n => `Bats ${n} boss` },
  ];
  const topScore = s => Math.max(s.best, (s.hard || {}).best || 0), topDist = s => Math.max(s.bestDist, (s.hard || {}).bestDist || 0);
  const CONFINS = ['seigneur', 'leviathan', 'arbremere', 'archonte', 'oublie']; // 4.9 : boss des mondes 7 à 11
  const ACHIEVEMENTS = [
    { id: 'first_boss', name: 'Premier sang de faille', desc: 'Battre son premier boss', test: s => s.stats.bosses >= 1, reward: { coins: 300, xp: 200 } },
    { id: 'score10k', name: 'Cinq chiffres', desc: 'Atteindre 10 000 points en Run', test: s => topScore(s) >= 10000, reward: { coins: 200 } },
    { id: 'score50k', name: 'Légende de la piste', desc: 'Atteindre 50 000 points en Run', test: s => topScore(s) >= 50000, reward: { coins: 800, loot: 'epic' } },
    { id: 'dist5k', name: 'Marathon', desc: 'Parcourir 5 000 m en une partie', test: s => topDist(s) >= 5000, reward: { coins: 600 } },
    { id: 'wave10', name: 'Survivant', desc: 'Atteindre la vague 10 en Battle', test: s => s.bestWave >= 10, reward: { coins: 500 } },
    { id: 'wave50', name: 'Éveil', desc: 'Atteindre la vague 50 en Battle', test: s => s.bestWave >= 50, reward: { coins: 2000, loot: 'legendary' } },
    { id: 'wave100', name: 'Centurion de la faille', desc: 'Atteindre la vague 100 en Battle', test: s => s.bestWave >= 100, reward: { coins: 6000, loot: 'mythic' } },
    { id: 'waves20', name: 'Gladiateur', desc: 'Terminer 20 vagues au total', test: s => s.stats.wavesCleared >= 20, reward: { coins: 300 } },
    { id: 'coins1k', name: 'Pluie d’éclats', desc: 'Collecter 1 000 éclats au total', test: s => s.stats.coinsEarned >= 1000, reward: { coins: 150 } },
    { id: 'coins10k', name: 'Fortune néon', desc: 'Collecter 10 000 éclats au total', test: s => s.stats.coinsEarned >= 10000, reward: { coins: 600, loot: 'rare' } },
    { id: 'chars3', name: 'Petite équipe', desc: 'Débloquer 3 personnages', test: s => s.chars.length >= 3, reward: { coins: 200 } },
    { id: 'chars10', name: 'Collectionneur', desc: 'Débloquer 10 personnages', test: s => s.chars.length >= 10, reward: { coins: 2000, loot: 'legendary' } },
    { id: 'noshield', name: 'Sans filet', desc: 'Parcourir 1 000 m sans aucun bouclier', test: s => !!s.flags.noshield, reward: { coins: 300 } },
    { id: 'boss_nohit', name: 'Intouchable', desc: 'Battre un boss sans subir de dégâts', test: s => !!s.flags.bossNoHit, reward: { coins: 600, loot: 'rare' } },
    { id: 'bosses10', name: 'Chasseur de failles', desc: 'Vaincre 10 boss', test: s => s.stats.bosses >= 10, reward: { coins: 1000, loot: 'epic' } },
    { id: 'near50', name: 'Frôleur', desc: '50 frôlements au total', test: s => s.stats.near >= 50, reward: { coins: 200 } },
    { id: 'kills500', name: 'Exterminateur', desc: 'Éliminer 500 ennemis', test: s => s.stats.kills >= 500, reward: { coins: 500 } },
    { id: 'elites25', name: 'Tueur d’élites', desc: 'Éliminer 25 élites', test: s => s.stats.elites >= 25, reward: { coins: 400 } },
    { id: 'level10', name: 'Vétéran', desc: 'Atteindre le niveau 10', test: s => levelInfo(s.xp).level >= 10, reward: { coins: 500 } },
    { id: 'level25', name: 'Maître des failles', desc: 'Atteindre le niveau 25', test: s => levelInfo(s.xp).level >= 25, reward: { coins: 1500, loot: 'legendary' } },
    { id: 'games50', name: 'Accro', desc: 'Jouer 50 parties', test: s => s.stats.games >= 50, reward: { coins: 300 } },
    { id: 'items20', name: 'Antiquaire', desc: 'Posséder 20 objets différents', test: s => s.items.length >= 20, reward: { coins: 400 } },
    { id: 'mythic', name: 'Mythe vivant', desc: 'Obtenir un objet mythique', test: s => s.items.some(id => (ITEMS.find(i => i.id === id) || {}).rarity === 'mythic'), reward: { coins: 500 } },
    { id: 'themes', name: 'Globe-trotteur', desc: 'Posséder tous les thèmes', test: s => THEMES.every(t => s.themes.includes(t.id)), reward: { coins: 600 } },
    { id: 'egg', name: 'Curieux', desc: 'Trouver l’œuf doré', secret: true, test: s => !!s.flags.egg, reward: { coins: 250 } },
    { id: 'konami', name: 'Vieux réflexes', desc: 'Entrer un très vieux code au menu', secret: true, test: s => !!s.flags.konami, reward: { coins: 200 } },
    { id: 'word', name: 'Il connaît mon nom', desc: 'Écrire le nom du héros au menu', secret: true, test: s => !!s.flags.word, reward: { coins: 150 } },
    { id: 'room', name: 'La salle cachée', desc: 'Trouver la salle cachée', secret: true, test: s => !!s.flags.room, reward: { coins: 500 } },
    { id: 'neant', name: 'Face au Néant', desc: 'Vaincre le Néant', secret: true, test: s => (s.bosses.neant || {}).kills > 0, reward: { coins: 1000 } },
    { id: 'eclipse_ev', name: 'Éclipse dorée', desc: 'Vivre l’éclipse dorée en Run', secret: true, test: s => !!s.flags.eclipse, reward: { coins: 300 } },
    // 4.9 : mondes 7 à 11.
    { id: 'confins', name: 'Conquérant des confins', desc: 'Vaincre les boss des mondes 7 à 11 (Seigneur des cendres, Léviathan, Arbre-mère, Archonte, l’Oublié)', test: s => CONFINS.every(id => (s.bosses[id] || {}).kills > 0), reward: { coins: 3000, loot: 'legendary' } },
  ];
  // Chaque succès débloque un titre affichable sur le profil. Les succès déjà obtenus donnent le leur sans rien refaire.
  const TITLES = {
    confins: 'Voyageur des confins',
    first_boss: 'Briseur de faille', score10k: 'Cinq Chiffres', score50k: 'Légende de la piste', dist5k: 'Marathonien néon', wave10: 'Dernier Debout', wave50: 'Éveillé', wave100: 'Cent vagues', waves20: 'Gladiateur',
    coins1k: 'Glaneur d’éclats', coins10k: 'Fortune Néon', chars3: 'Chef de bande', chars10: 'Grand Collectionneur', noshield: 'Sans Filet', boss_nohit: 'Intouchable',
    bosses10: 'Chasseur de failles', near50: 'Frôleur', kills500: 'Exterminateur', elites25: 'Tueur d’élites', level10: 'Vétéran de la faille', level25: 'Maître des failles',
    games50: 'Infatigable', items20: 'Antiquaire', mythic: 'Mythe Vivant', themes: 'Globe-trotteur', egg: 'Dénicheur', konami: 'Vieille École', word: 'Confident de Luma',
    room: 'Passe-Muraille', neant: 'Vainqueur du Néant', eclipse_ev: 'Témoin de l’Éclipse',
  };
  // Indices des succès secrets : assez pour donner envie de chercher, sans livrer la solution.
  const HINTS = {
    egg: 'Quelque chose brille parfois très haut au-dessus de la piste.', konami: 'Au menu, les joueurs d’autrefois connaissent la combinaison.', word: 'Au menu, appelle le héros par son nom.',
    room: 'Le logo en sait plus qu’il n’en a l’air.', neant: 'Ce qui dort derrière la porte cachée peut être vaincu.', eclipse_ev: 'Pendant une course, le ciel devient très rarement doré.',
  };
  const LEVEL_REWARDS = {
    2: { coins: 150 }, 3: { skill: 'magnet' }, 4: { theme: 'galaxy' }, 5: { coins: 200, note: '3e emplacement de compétence' },
    6: { skin: 'glace' }, 7: { loot: 'rare' }, 8: { char: 'volt' }, 10: { theme: 'forest', loot: 'epic' },
    12: { skill: 'drone', note: '2e emplacement de relique' }, 15: { coins: 500, note: 'Nova disponible en boutique' }, 18: { loot: 'epic' },
    20: { weapon: 'railgun', coins: 800, note: '4e emplacement de compétence' }, 25: { loot: 'legendary', note: '3e emplacement de relique' }, 30: { skin: 'galaxie', note: '5e emplacement de compétence' }, 35: { loot: 'legendary', coins: 1500, note: '4e emplacement de relique' },
    40: { loot: 'mythic', note: '2e emplacement d’arme' }, 45: { coins: 735, note: '5e emplacement de relique' }, 50: { coins: 5000 },
  };
  const levelReward = L => LEVEL_REWARDS[L] || { coins: 60 + 15 * L };
  const MAX_LEVEL = 50;
  const xpNeed = L => Math.round(100 * Math.pow(L, 1.5));
  function levelInfo(xp) {
    let L = 1, rest = Math.max(0, xp | 0);
    while (L < MAX_LEVEL && rest >= xpNeed(L)) { rest -= xpNeed(L); L++; }
    return { level: L, cur: rest, need: L < MAX_LEVEL ? xpNeed(L) : 0 };
  }
  // Emplacements calculés depuis l'XP (qui ne baisse jamais) : un joueur déjà au-delà du palier les a d'office, sans rien stocker.
  const skillSlots = save => { const l = levelInfo(save.xp).level; return l >= 30 ? 5 : l >= 20 ? 4 : l >= 5 ? 3 : 2; }; // 4.9 : 5e au niveau 30
  const weaponSlots = save => (levelInfo(save.xp).level >= 40 ? 2 : 1);

  // ───────────── 4.6 : ROOKY, compagnon légendaire (débloqué en finissant l'Aventure) ─────────────
  // Onde de choc circulaire autour du joueur toutes les 8 s quand un ennemi est à portée : dégâts et recul.
  // Deux améliorations (portée r, puissance d), 4 niveaux chacune ; leur total fixe son stade visuel (0 à 3).
  const ROOKY = { req: { adventure: 'fork' }, max: 4, prices: [600, 1200, 2000, 3200], cd: 8,
    radius: lv => 110 + 22 * lv, dmg: lv => Math.round(30 * (1 + 0.3 * lv)), push: lv => 70 + 12 * lv,
    stage: (r, d) => { const t = (r || 0) + (d || 0); return t >= 7 ? 3 : t >= 4 ? 2 : t >= 2 ? 1 : 0; } };
  const rookyOn = save => !!(save.rooky && save.rooky.on !== false && save.adventure && save.adventure.done && save.adventure.done.fork);
  // 4.9 : jusqu'à 5 emplacements de reliques. Chacun s'obtient au niveau indiqué, ou s'achète plus tôt (dans l'ordre).
  // relicBuy = nombre d'emplacements achetés au-delà du premier ; il ne baisse jamais (sanitize).
  const RELIC_SLOTS = [null, { level: 12, price: 2000 }, { level: 25, price: 6000 }, { level: 35, price: 15000 }, { level: 45, price: 30000 }];
  const relicSlots = save => { const l = levelInfo(save.xp).level; return Math.min(5, Math.max(1 + (save.relicBuy || 0), RELIC_SLOTS.filter(r => r && l >= r.level).length + 1)); };

  // ───────────── Ressources graphiques livrées et leur licence (vérifiées sur les pages d'origine) ─────────────
  // path : préfixe dans assets/. commercial : l'usage commercial est autorisé par le texte de la licence.
  const ASSET_CREDITS = [
    { path: 'characters/striker/', name: 'Striker (Cyberpunk Character Pack)', author: 'oco', url: 'https://oco.itch.io/cyberpunk-character-pack',
      license: 'Page de l’auteur : usage commercial et modification autorisés, revente des fichiers seuls interdite. Crédit facultatif.', commercial: true },
    { path: 'enemies/', name: 'Dark Fantasy Monsters (démo) : squelette, chauve-souris', author: 'jfranci_px', url: null,
      license: 'License.txt de l’archive : usage commercial et modification autorisés, redistribution des fichiers seuls interdite. Crédit apprécié.', commercial: true },
    { path: 'items/rpg-items.png', name: '16x16 RPG Item Pack', author: 'Alex’s Assets', url: 'https://alexs-assets.itch.io/16x16-rpg-item-pack',
      license: 'Creative Commons Zero v1.0 (CC0) : domaine public.', commercial: true },
    { path: 'items/guns.png', name: '16x16 Micro Pixel Art Gun Pack', author: 'AystarGames', url: 'https://aystargames.itch.io/16x16-micro-pixel-art-gun-pack',
      license: 'CC0 : domaine public.', commercial: true },
  ];

  // ───────────── Hasard reproductible ─────────────
  function mulberry(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function weekKey(d) { // semaine ISO
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return t.getUTCFullYear() + '-S' + Math.ceil(((t - y0) / 86400000 + 1) / 7);
  }

  // 4.8 : Roi du Néant (vague 100), 25 boss des vagues 102 à 150, succès, titres et skin. Jamais tirés au hasard (weight 0).
  BOSSES.push({ id: XD.ROI.id, name: XD.ROI.name, title: XD.ROI.title, weight: 0, minKills: 0, hp: XD.ROI.hp, runHp: 30, col: XD.ROI.col, col2: XD.ROI.col2,
    first: XD.ROI.first, coins: XD.ROI.coins, lore: XD.ROI.lore, extreme: 'roi' });
  for (const b of XD.BOSSES) BOSSES.push({ id: 'x_' + b.id, name: b.name, title: b.title, weight: 0, minKills: 0, hp: XD.bossHp(b.wave, 1), runHp: 30, col: b.col, col2: b.col2,
    first: { loot: b.wave % 10 === 0 ? 'mythic' : 'legendary' }, coins: 1500 + (b.wave - 100) * 60, lore: b.mech, extreme: b.id, wave: b.wave });
  for (const a of XD.ACHIEVEMENTS) { ACHIEVEMENTS.push({ id: a.id, name: a.name, desc: a.desc, test: a.test, reward: a.reward }); TITLES[a.id] = a.title; }
  SKINS.push(XD.SKIN);

  // ───────────── Règles de jeu pures ─────────────
  const L = {
    GRAVITY, JUMP_V, DBL_V, RISE_CUT, SPEED_BASE, SPEED_MAX, UNITS_PER_M, PTS_PER_M, BOSS_EVERY, EASY, LIFE_PACK, OT, PBOX, MISSIONS,
    VERSION, NEWS, NEWS_ID, NEWS_GROUPS, TITLES, HINTS, DEFAULT_NAME, ASSET_CREDITS, RARITY, RARITIES, LOOT_TABLES, CHARACTERS, SKINS, SKILLS, UPGRADES, WEAPONS, ITEMS, EFFECT, THEMES, BOSSES, ENEMIES, MINIBOSSES,
    MASTERY, WAVE_BOOSTS, DAILY, ACHIEVEMENTS, LEVEL_REWARDS, MAX_LEVEL, levelReward, xpNeed, levelInfo, skillSlots, weaponSlots, relicSlots, RELIC_SLOTS, ROOKY, rookyOn,
    STYLES, AFFINITY_BONUS, RELIC_SYNERGIES, WEAPON_SYNERGIES, mulberry, hashStr, dayKey, weekKey, upgradePrice, DIFFICULTIES, SECRET_BOSS, BOOST, CONSOLATION,
    consolation: sum => ((sum.mode === 'run' ? sum.dist >= CONSOLATION.dist : sum.kills >= CONSOLATION.kills) ? Math.max(0, CONSOLATION.coins - sum.coins) : 0),
    // Palier de vitesse : un cran tous les +20 % par rapport à la vitesse de départ.
    speedTier: d => Math.floor((SPEED_BASE + (SPEED_MAX - SPEED_BASE) * (1 - Math.exp(-d / 60000))) / SPEED_BASE * 5 - 5 + 1e-9),
    speedAt: d => SPEED_BASE + (SPEED_MAX - SPEED_BASE) * (1 - Math.exp(-d / 60000)),
    // Écart entre deux motifs : jamais moins que la portée d'un saut complet + une marge de réaction.
    gapFor: (speed, meters, r) => speed * (0.85 + r * 0.75) * Math.max(0.72, 1 - meters / 6000) + 140,
    overlap: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
    rankFor: completed => 1 + Math.floor(completed / 3),
    makeMission(rank, rnd, activeIds) {
      const pool = MISSIONS.filter(m => !activeIds.includes(m.id));
      const def = (pool.length ? pool : MISSIONS)[Math.floor(rnd() * (pool.length || MISSIONS.length))];
      const tier = Math.min(def.goals.length - 1, Math.floor((rank - 1) / 2) + (rnd() < 0.3 ? 1 : 0));
      return { id: def.id, goal: def.goals[tier], progress: 0, reward: 50 + tier * 50 + rank * 10, done: false };
    },
  };
  const byId = (list, id) => list.find(x => x.id === id);
  L.byId = byId;

  // Effets cumulés : personnage + améliorations + reliques. Utilisé par les deux modes.
  // relics et weaponId permettent d'évaluer un équipement sans le mettre sur la sauvegarde (conseils, comparaison).
  L.mods = function (save, charId, relics, weaponId) {
    const ch = byId(CHARACTERS, charId) || CHARACTERS[0], up = id => save.upgrades[id] || 0, m = { dmg: 0, speed: 0, coins: 0, xp: 0, cd: 0, shield: 0, hp: 0 };
    const affinity = (STYLES[ch.id] || [])[1], equipped = [];
    for (const rid of relics || save.relics) {
      const it = rid && byId(ITEMS, rid);
      if (!it || !save.items.includes(rid)) continue;
      equipped.push(it);
      m[it.eff] += L.relicVal(it, ch.id);
    }
    const p = ch.perk, is = id => p.id === id;
    const out = {
      ch, affinity,
      hp: ch.hp + m.hp + (is('tank') ? 2 : 0) + (is('blade') ? 1 : 0),
      dmg: 1 + m.dmg / 100 + (is('power') || is('createur') ? p.val : 0),
      melee: is('blade') ? 1 + p.val : 1,
      speed: ch.speed * (1 + m.speed / 100),
      rate: is('retro') ? 1 + p.val : 1,
      coins: 1 + 0.05 * up('coins') + m.coins / 100,
      xp: 1 + m.xp / 100,
      cdMult: (1 - 0.05 * up('cd')) * (1 - m.cd / 100) * (is('cd') ? 1 - p.val : 1) * (is('createur') ? 0.9 : 1),
      firewall: is('createur') ? 15 : 0, // secondes entre deux coups bloqués (BATTLE)
      rollback: is('createur') ? 1 : 0, // seconde vie, une fois par partie
      shieldDur: (1 + m.shield / 100) * (is('tank') ? 1 + p.val : 1),
      laser: (1 + 0.2 * up('laser')) * (is('power') ? 1 + p.val : 1),
      magnetR: 240 + 40 * up('magnet'),
      droneRate: 1 + 0.15 * up('drone'),
      dblBoost: is('agile') ? 1 + p.val : 1,
      dashCd: is('agile') ? 0.7 : is('phase') ? 1 - p.val : 1,
      airJumps: is('flight') ? 2 : 1,
      freeSecond: is('undying'),
      permaDrone: is('drone'),
      // Bonus propres à l'arme (BATTLE seulement) : sans effet en RUN.
      weaponDmg: 1 + MASTERY.step * ((save.wlv || {})[weaponId || save.weapon] || 0), chainBonus: 0, slowBonus: 0, splashK: 1, stunBonus: 0, mineBonus: 0,
      synergies: [],
    };
    for (const syn of L.activeSynergies(ch.id, equipped, weaponId || save.weapon)) { syn.apply(out); out.synergies.push(syn.id); }
    out.cdMult = Math.max(0.5, out.cdMult);
    return out;
  };
  L.relicVal = (it, charId) => ((STYLES[charId] || [])[1] === it.eff ? Math.round(it.val * (1 + AFFINITY_BONUS)) : it.val);
  const pairMatches = (effs, have) => { const left = have.slice(); return effs.every(e => { const i = left.indexOf(e); if (i < 0) return false; left.splice(i, 1); return true; }); };
  L.activeSynergies = (charId, equippedItems, weaponId) => {
    const ch = byId(CHARACTERS, charId) || CHARACTERS[0], effs = equippedItems.map(i => i.eff);
    return RELIC_SYNERGIES.filter(s => pairMatches(s.effs, effs))
      .concat(ch.attack === 'ranged' ? WEAPON_SYNERGIES.filter(s => s.char === ch.id && s.weapons.includes(weaponId)) : []);
  };
  L.skillStats = function (save, id, mods) {
    const s = byId(SKILLS, id), up = k => save.upgrades[k] || 0;
    let dur = s.dur;
    if (id === 'jetpack') dur += 0.5 * up('jetpack');
    if (id === 'shield') dur = (dur + 0.8 * up('shield')) * mods.shieldDur;
    if (id === 'magnet') dur += up('magnet');
    return { dur, cd: s.cd * mods.cdMult, uses: s.uses || 0 };
  };

  // Conditions de déblocage.
  L.reqMet = function (save, req) {
    if (!req) return true;
    if (req.level && levelInfo(save.xp).level < req.level) return false;
    if (req.boss && !((save.bosses[req.boss] || {}).kills > 0)) return false;
    if (req.secret && !save.flags[req.secret]) return false;
    if (req.adventure && !(save.adventure && save.adventure.done && save.adventure.done[req.adventure])) return false;
    return true;
  };
  L.reqText = function (req) {
    if (!req) return '';
    if (req.level) return `Niveau ${req.level}`;
    if (req.boss) return `Vaincre ${byId(BOSSES, req.boss).name}`;
    if (req.secret) return 'Secret à découvrir';
    if (req.adventure) return 'Terminer l’Aventure';
    return '';
  };
  const KINDS = { char: ['chars', CHARACTERS], skill: ['skills', SKILLS], weapon: ['weapons', WEAPONS], skin: ['skins', SKINS], theme: ['themes', THEMES], item: ['items', ITEMS] };
  L.owns = (save, kind, id) => (kind === 'upgrade' ? false : save[KINDS[kind][0]].includes(id));
  L.priceOf = function (save, kind, id) {
    if (kind === 'upgrade') return upgradePrice(id, save.upgrades[id] || 0);
    if (kind === 'mastery') { const lv = (save.wlv || {})[id] || 0; return save.weapons.includes(id) && lv < MASTERY.max ? MASTERY.prices[lv] : null; }
    if (kind === 'capsule') return 450;
    if (kind === 'rooky') { const lv = (save.rooky || {})[id] || 0; return (id === 'r' || id === 'd') && lv < ROOKY.max ? ROOKY.prices[lv] : null; }
    if (kind === 'lifepack') return LIFE_PACK.price;
    if (kind === 'boost') return BOOST.price;
    if (kind === 'relicslot') { const n = relicSlots(save); return n < 5 ? RELIC_SLOTS[n].price : null; }
    const def = byId(KINDS[kind][1], id);
    return def && def.price != null && !def.boss ? def.price : null;
  };
  // Achat atomique : soit tout réussit (débit + attribution), soit rien ne change.
  L.buy = function (save, kind, id, rng) {
    if (kind === 'lifepack' && save.lives + LIFE_PACK.lives > LIFE_PACK.max) return { ok: false, reason: 'Réserve de vies pleine' };
    if (kind === 'boost' && save.boosts >= BOOST.max) return { ok: false, reason: 'Réserve de jetons pleine' };
    if (kind === 'mastery' && !save.weapons.includes(id)) return { ok: false, reason: 'Arme non possédée' };
    if (kind === 'rooky' && !L.reqMet(save, ROOKY.req)) return { ok: false, reason: L.reqText(ROOKY.req) };
    if (kind !== 'upgrade' && kind !== 'capsule' && kind !== 'lifepack' && kind !== 'boost' && kind !== 'mastery' && kind !== 'rooky' && kind !== 'relicslot') {
      const def = byId(KINDS[kind][1], id);
      if (!def) return { ok: false, reason: 'Objet inconnu' };
      if (L.owns(save, kind, id)) return { ok: false, reason: 'Déjà possédé' };
      if (!L.reqMet(save, def.req)) return { ok: false, reason: L.reqText(def.req) };
    }
    const price = L.priceOf(save, kind, id);
    if (price == null) return { ok: false, reason: kind === 'upgrade' || kind === 'mastery' ? 'Niveau max' : 'Non achetable' };
    if (save.coins < price) return { ok: false, reason: 'Pas assez d’éclats' };
    let got = null;
    if (kind === 'capsule') got = L.rollItem(save, rng || Math.random, LOOT_TABLES.capsule);
    save.coins -= price;
    if (kind === 'upgrade') save.upgrades[id] = (save.upgrades[id] || 0) + 1;
    else if (kind === 'mastery') save.wlv = Object.assign({}, save.wlv, { [id]: (save.wlv && save.wlv[id] || 0) + 1 });
    else if (kind === 'rooky') save.rooky = Object.assign({}, save.rooky, { [id]: (save.rooky[id] || 0) + 1 });
    else if (kind === 'capsule') applyLoot(save, got);
    else if (kind === 'lifepack') save.lives += LIFE_PACK.lives;
    else if (kind === 'boost') save.boosts += 1;
    else if (kind === 'relicslot') save.relicBuy = relicSlots(save); // l'emplacement suivant (n+1) : relicBuy = n
    else save[KINDS[kind][0]].push(id);
    return { ok: true, price, got };
  };

  // Consomme une vie de la réserve, dans la limite autorisée par partie.
  // Aide discrète : compte les défaites de suite au même endroit (même mode, même difficulté, même tranche de 250 m ou même vague).
  L.noteDefeat = function (save, sum) {
    const diff = sum.easy ? 'easy' : sum.hard ? 'hard' : 'normal';
    const key = sum.mode === 'run' ? `run:${diff}:${Math.floor(sum.dist / 250)}` : `battle:${sum.wave}`;
    save.fail = save.fail && save.fail.key === key ? { key, n: save.fail.n + 1 } : { key, n: 1 };
    if (save.fail.n < 3) return null;
    if (sum.mode === 'battle') return 'Astuce : ESQUIVE te rend invulnérable un instant. Les plateformes permettent de souffler.';
    return sum.easy ? 'Coup de pouce : ta prochaine partie EASY commence avec un bouclier.' : 'Astuce : maintiens SAUT pour aller plus haut, et garde le double saut pour la fin.';
  };
  // En EASY seulement (hors classements) : bouclier offert après 3 défaites au même endroit.
  L.assistReady = save => !!save.fail && save.fail.n >= 3 && save.fail.key.startsWith('run:easy:');
  L.shareText = sum => `Luma Rush · ${sum.mode === 'run' ? `${Math.floor(sum.score).toLocaleString('fr-FR')} points · ${sum.dist} m${sum.easy ? ' (EASY)' : sum.hard ? ' (HARDCORE)' : ''}` : `vague ${sum.wave} · ${sum.kills} ennemis`} — à toi de faire mieux !`;
  // Calendrier des jours de jeu : les 7 paliers du cycle en cours.
  L.streakWeek = count => { const first = count - ((Math.max(1, count) - 1) % 7); return Array.from({ length: 7 }, (_, i) => Object.assign({ day: i + 1, current: first + i === count, past: first + i < count }, L.streakReward(first + i))); };
  L.useLife = function (save, usedThisGame) {
    if (usedThisGame >= LIFE_PACK.perGame || !(save.lives > 0)) return false;
    save.lives--;
    return true;
  };

  // Butin : rareté tirée selon la table, puis un objet NON possédé de cette rareté ; sinon compensation en éclats.
  L.rollRarity = function (rng, table) {
    const tot = Object.values(table).reduce((a, b) => a + b, 0);
    let k = rng() * tot;
    for (const r of RARITIES) if (table[r] && (k -= table[r]) <= 0) return r;
    return RARITIES.filter(r => table[r]).pop();
  };
  L.rollItem = function (save, rng, table) {
    const rarity = L.rollRarity(rng, table), pool = ITEMS.filter(i => i.rarity === rarity && !save.items.includes(i.id));
    if (!pool.length) return { kind: 'coins', rarity, amount: RARITY[rarity].value, dupe: true };
    return { kind: 'item', rarity, id: pool[Math.floor(rng() * pool.length)].id };
  };
  function applyLoot(save, got) {
    if (got.kind === 'item') { if (!save.items.includes(got.id)) save.items.push(got.id); }
    else save.coins += got.amount;
  }
  // Skin exclusif de boss : 50 % de chance ; jamais de doublon (si tous possédés → éclats).
  L.rollBossSkin = function (save, bossId, rng) {
    if (rng() >= 0.5) return null;
    const pool = SKINS.filter(s => s.boss === bossId && !save.skins.includes(s.id));
    if (!pool.length) return { kind: 'coins', rarity: 'epic', amount: 250, dupe: true };
    return { kind: 'skin', id: pool[Math.floor(rng() * pool.length)].id };
  };

  // Attribution idempotente d'un lot de récompenses. claimId déjà vu → rien n'est crédité deux fois.
  L.grant = function (save, bundle, claimId, rng) {
    if (claimId) { if (save.claimed.includes(claimId)) return null; save.claimed.push(claimId); if (save.claimed.length > 400) save.claimed.splice(0, save.claimed.length - 400); }
    rng = rng || Math.random;
    const out = [];
    const add = (kind, id) => {
      if (!L.owns(save, kind, id)) { save[KINDS[kind][0]].push(id); out.push({ kind, id }); return; }
      const amount = Math.max(100, Math.round((L.priceOf(save, kind, id) || 400) / 2)); // déjà possédé : compensation
      save.coins += amount; out.push({ kind: 'coins', amount, dupe: true });
    };
    if (bundle.coins) { save.coins += bundle.coins; save.stats.coinsEarned += bundle.coins; out.push({ kind: 'coins', amount: bundle.coins }); }
    if (bundle.char) add('char', bundle.char);
    if (bundle.skin) add('skin', bundle.skin);
    if (bundle.theme) add('theme', bundle.theme);
    if (bundle.skill) add('skill', bundle.skill);
    if (bundle.weapon) add('weapon', bundle.weapon);
    if (bundle.loot) { const got = L.rollItem(save, rng, LOOT_TABLES[bundle.loot]); applyLoot(save, got); out.push(got); }
    if (bundle.bossSkin) { const got = L.rollBossSkin(save, bundle.bossSkin, rng); if (got) { if (got.kind === 'skin') save.skins.push(got.id); else save.coins += got.amount; out.push(got); } }
    if (bundle.xp) out.push(...L.addXp(save, bundle.xp, rng));
    return out;
  };
  // Ajoute de l'XP et crédite chaque palier une seule fois.
  L.addXp = function (save, xp, rng) {
    save.xp += Math.max(0, Math.round(xp));
    const lvl = levelInfo(save.xp).level, out = [{ kind: 'xp', amount: Math.round(xp) }];
    while (save.levelClaimed < lvl) {
      save.levelClaimed++;
      const got = L.grant(save, levelReward(save.levelClaimed), 'lvl:' + save.levelClaimed, rng);
      out.push({ kind: 'level', level: save.levelClaimed, got: got || [] });
    }
    return out;
  };
  // ───────────── Reprise d'un BATTLE : état au DÉBUT de la vague en cours ─────────────
  // shortcut: seul le BATTLE se reprend (frontières de vague nettes) ; la course RUN est continue, la reprendre
  // demanderait d'enregistrer tout le terrain.
  const finite = (v, max = 1e9) => (Number.isFinite(v) && v >= 0 ? Math.min(max, v) : 0);
  L.cleanCheckpoint = function (c) {
    if (!isObj(c) || c.v !== 1 || !isObj(c.game) || typeof c.game.id !== 'string') return null;
    const b = c.run || c.battle;
    if (!isObj(b) || !byId(CHARACTERS, b.char)) return null;
    if (c.run) return isObj(b.sum) && isObj(b.keep) && b.sum.mode === 'run' && Number.isFinite(b.keep.dist) && b.keep.dist >= 0 ? c : null;
    if (!(finite(b.wave) >= 1) || !isObj(b.boost) || !(finite(b.maxHp, 60) >= 1) || !(finite(b.hp, 60) >= 1)) return null;
    return c;
  };
  L.checkpointSummary = c => (c.run ? Object.assign({}, c.run.sum) : ({ mode: 'battle', score: finite(c.battle.score), wave: finite(c.battle.wave), kills: finite(c.battle.kills), coins: finite(c.battle.coins), greed: !!c.battle.boost.greed, bosses: finite(c.battle.bossCount), perfect: finite(c.battle.perfect), rankStart: finite(c.battle.rankStart) || 1 }));
  // Progression comparable de deux sauvegardes : sert à ne jamais remplacer une copie de secours par moins avancé.
  L.progressScore = s => (isObj(s) ? finite(s.xp) + finite(isObj(s.stats) ? s.stats.games : 0) * 10 + (Array.isArray(s.chars) ? s.chars.length : 0) * 50 + (Array.isArray(s.items) ? s.items.length : 0) * 20 : -1);

  // Titre affiché : celui choisi s'il est bien débloqué, sinon rien (le titre de niveau est alors utilisé).
  L.titleOf = save => (save.title && save.ach[save.title] && TITLES[save.title]) || '';
  L.unlockedTitles = save => ACHIEVEMENTS.filter(a => save.ach[a.id] && TITLES[a.id]).map(a => ({ id: a.id, title: TITLES[a.id] }));
  L.checkAchievements = function (save, rng) {
    const out = [];
    for (const a of ACHIEVEMENTS) {
      if (save.ach[a.id] || !a.test(save)) continue;
      save.ach[a.id] = Date.now();
      out.push({ kind: 'ach', id: a.id, got: L.grant(save, a.reward, 'ach:' + a.id, rng) || [] });
    }
    return out;
  };

  L.BOOST_CAPS = BOOST_CAPS;
  L.newBoost = () => ({ dmg: 1, rate: 1, speed: 1, cd: 1, crit: 0, leech: 0, greed: false, at: {} }); // at : atouts des vagues 100 à 150 (4.8)
  const round = v => Math.round(v * 1000) / 1000;
  // Applique un bonus à { boost, hp, maxHp, baseHp }. Utilisé par le jeu ET par les recommandations.
  L.applyBoost = (id, s) => {
    const b = s.boost, C = BOOST_CAPS;
    if (id === 'power') b.dmg = Math.min(C.dmg, round(b.dmg + 0.2));
    else if (id === 'rate') b.rate = Math.min(C.rate, round(b.rate + 0.15));
    else if (id === 'vital') { if (s.maxHp < s.baseHp + C.extraHp) s.maxHp++; s.hp = Math.min(s.maxHp, s.hp + 1); }
    else if (id === 'heal') s.hp = s.maxHp;
    else if (id === 'swift') b.speed = Math.min(C.speed, round(b.speed + 0.12));
    else if (id === 'focus') b.cd = Math.max(C.cd, round(b.cd * 0.85));
    else if (id === 'crit') b.crit = Math.min(C.crit, round(b.crit + 0.15));
    else if (id === 'leech') b.leech = 1;
    else if (id === 'greed') b.greed = true;
    return s;
  };
  // Un bonus qui n'apporterait plus rien n'est plus proposé (le soin reste toujours possible).
  L.boostMaxed = (id, s) => {
    const b = s.boost, C = BOOST_CAPS;
    return (id === 'power' && b.dmg >= C.dmg) || (id === 'rate' && b.rate >= C.rate) || (id === 'swift' && b.speed >= C.speed) || (id === 'focus' && b.cd <= C.cd) ||
      (id === 'crit' && b.crit >= C.crit) || (id === 'leech' && !!b.leech) || (id === 'greed' && !!b.greed) || (id === 'vital' && s.maxHp >= s.baseHp + C.extraHp && s.hp >= s.maxHp);
  };
  L.offerBoosts = (s, rng) => { const pool = WAVE_BOOSTS.filter(x => !L.boostMaxed(x.id, s)), out = []; while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]); return out; };

  // Paliers de vagues : une seule fois chacun, enregistrés dans la sauvegarde.
  L.MILESTONES = { 10: { coins: 300, loot: 'rare' }, 15: { weapon: 'mortar' }, 20: { coins: 600, loot: 'epic' }, 25: { coins: 800, loot: 'epic' }, 30: { coins: 1200, loot: 'legendary' },
    50: { coins: 3000, loot: 'legendary' }, 75: { coins: 5000, loot: 'legendary' }, 100: { coins: 10000, loot: 'mythic' }, ...XD.MILESTONES };
  L.XD = XD;
  // 4.0 : grands événements du BATTLE (la vague 10 est le premier : le Gardien des Racines).
  L.WAVE_EVENTS = {
    // Lot 3 (4.8) : paliers toutes les 10 vagues, sur le combat du boss de monde (voir PALIERS.md). Rien de bloquant : bonus en plus, pas de pénalité.
    10: { id: 'epreuve', palier: true, title: 'ÉPREUVE DU GARDIEN', sub: 'Vaincs le boss sans être touché : bonus de vague parfaite doublé', perfectX: 2 },
    20: { id: 'renfort', palier: true, title: 'RENFORT', sub: 'Un mini-boss du monde accompagne le boss', escort: { kind: 'mini', n: 1 } },
    30: { id: 'meteo', palier: true, title: 'PLUIE D’ÉTOILES', sub: 'Des colonnes d’énergie annoncées tombent : bouge !', zones: 4.5 },
    40: { id: 'elites', palier: true, title: 'GARDE D’ÉLITE', sub: 'Deux élites du monde escortent le boss', escort: { kind: 'elite', n: 2 } },
    60: { id: 'survie', palier: true, title: 'CONTRE LA MONTRE', sub: 'Boss vaincu en moins de 90 s : bonus (aucune pénalité)', chrono: 90, bonus: 600 },
    70: { id: 'eveille', palier: true, title: 'BOSS ÉVEILLÉ', sub: 'Nouvelle cadence : le boss attaque plus souvent', aggr: 1.2 },
    80: { id: 'arene', palier: true, title: 'ARÈNE DANGEREUSE', sub: 'Le sol se dérobe sans cesse : reste en mouvement', zones: 2.5 },
    90: { id: 'finale', palier: true, title: 'ÉPREUVE FINALE', sub: 'Boss renforcé, deux élites, colonnes d’énergie · sans être touché : bonus doublé',
      hp: 1.2, aggr: 1.1, escort: { kind: 'elite', n: 2 }, zones: 4, perfectX: 2 },
    25: { id: 'faille', title: 'FAILLE INSTABLE', sub: 'Un ancien boss arrive avec son escorte' },
    50: { id: 'eveil', title: 'LE NÉANT S’ÉVEILLE', sub: 'Événement majeur : affronte ton reflet', boss: 'neant', hp: 1.2, aggr: 1.1 },
    75: { id: 'nuit', title: 'NUIT DE LA FAILLE', sub: 'Désormais : ennemis plus rapides, plus d’élites' },
    100: { id: 'final', title: 'VAGUE 100', sub: 'Le Roi du Néant', boss: 'roi', hp: 1.7, aggr: 1.2, roi: true,
      cine: ['La faille se déchire…', 'Une couronne d’ombre flotte au-dessus de l’arène.', 'Le Roi du Néant : « Cent vagues… et te voilà à genoux devant mon trône. »', 'Le Roi du Néant : « Le Néant que tu as vaincu n’était que mon reflet. »', 'Le Roi du Néant : « Approche. Que la faille se souvienne de ta chute. »', 'DERNIER COMBAT'] },
  };
  // À partir de la vague 75 (Nuit de la faille) : ennemis 12 % plus rapides et plus d'élites.
  L.NIGHT_FROM = 75;
  L.nightSpeed = wave => (wave >= L.NIGHT_FROM ? 1.12 : 1);
  // ───── Records de l'appareil (4.0) ─────
  // Note une partie terminée : historique (30 dernières) et meilleur résultat du personnage (RUN : score ; BATTLE : vague).
  L.noteGame = (save, mode, sum, char, day) => {
    save.history = (save.history || []).concat([{ m: mode, s: Math.floor(sum.score || 0), w: sum.wave || 0, d: sum.dist || 0, c: char, t: day }]).slice(-30);
    const b = (save.charBest = save.charBest || {})[char] || (save.charBest[char] = { run: 0, battle: 0 });
    if (mode === 'run') b.run = Math.max(b.run, Math.floor(sum.score || 0));
    if (mode === 'battle') b.battle = Math.max(b.battle, sum.wave || 0);
  };
  // Progression dans chaque monde du BATTLE : vagues atteintes (sur 10) et boss battu.
  L.worldRecords = (save, worlds) => worlds.map(w => ({ id: w.id, name: w.name, from: w.from, to: w.to,
    reached: Math.max(0, Math.min(w.to - w.from + 1, save.bestWave - w.from + 1)), boss: !!(save.bosses[w.boss] && save.bosses[w.boss].kills > 0) }));
  // 4.9 : accélérer les vagues (BATTLE solo). Une vague n'est proposée que si le joueur l'a déjà atteinte sans aide (bestWave) ;
  // le prix est payé une fois, au lancement réel de la partie. La partie est « assistée » : record à part, hors classements.
  L.WAVE_SKIP = { 20: 2000, 30: 5000, 40: 7500, 50: 10000, 60: 13000, 75: 20000, 100: 40000 };
  L.skipOptions = save => Object.entries(L.WAVE_SKIP).map(([w, price]) => ({ wave: +w, price, locked: (save.bestWave || 0) < +w, afford: (save.coins || 0) >= price }));
  L.skipPrice = (save, wave) => { const o = L.skipOptions(save).find(x => x.wave === wave); return o && !o.locked ? o.price : null; };
  L.BOSS_ENC_CAP = 20;
  L.BOSS_TROPHY = { 110: 2000, 120: 3000, 130: 4000, 140: 5000, 150: 15000 };
  L.milestone = (save, wave) => { const r = L.MILESTONES[wave], k = 'palier' + wave; if (!r || save.flags[k]) return null; save.flags[k] = true; return r; };
  // Vague terminée sans le moindre coup reçu.
  L.perfectBonus = wave => 10 + 2 * wave;
  L.battleGrade = (wave, perfect) => { const p = wave + perfect * 0.5; return p >= 25 ? 'S' : p >= 15 ? 'A' : p >= 8 ? 'B' : 'C'; };

  // Boss : choix pondéré parmi ceux débloqués ; difficulté croissante mais plafonnée.
  L.pickBoss = function (save, rng) {
    const total = save.stats.bosses, pool = BOSSES.filter(b => b.weight > 0 && total >= b.minKills);
    if (total === 0) return byId(BOSSES, 'omega');
    let k = rng() * pool.reduce((a, b) => a + b.weight, 0);
    for (const b of pool) if ((k -= b.weight) <= 0) return b;
    return pool[0];
  };
  // Difficulté progressive : les PV montent peu (plafond ×1,8) ; c'est surtout la cadence des attaques qui augmente (plafond ×1,6).
  L.bossScale = (encounter, level) => Math.min(1.8, 1 + 0.12 * encounter + 0.008 * level);
  L.bossAggression = (encounter, level) => Math.min(1.45, 1 + 0.07 * encounter + 0.005 * level);
  // wave (BATTLE seulement, 4.9) : le multiplicateur de rencontre est plafonné à x4 (20 boss) pour éviter l'inflation des vagues 101-150,
  // et les boss des vagues 110, 120, 130, 140 et 150 versent une prime (à chaque victoire). Le RUN appelle sans wave : inchangé.
  L.bossReward = function (boss, save, encounter, wave) {
    const first = !((save.bosses[boss.id] || {}).kills > 0), enc = wave ? Math.min(encounter, L.BOSS_ENC_CAP) : encounter;
    const bundle = { coins: Math.round(boss.coins * (1 + 0.15 * enc)) + ((wave && boss.wave === wave && L.BOSS_TROPHY[wave]) || 0), loot: 'boss', bossSkin: boss.id, xp: 300 + 60 * encounter };
    if (first && boss.first) Object.assign(bundle, boss.first);
    return bundle;
  };

  // Composition d'une vague (budget croissant, ennemis débloqués progressivement).
  // pool : ennemis propres au monde en cours ; sans lui, les ennemis d'origine selon la vague.
  const waveBudget = wave => Math.min(64, 5 + Math.round(wave * 2.6)) + Math.round(Math.max(0, wave - 20) * 0.6);
  L.waveBudget = waveBudget;
  // Ennemis présents en même temps : 10 au plus jusqu'à la vague 40, puis un de plus toutes les 30 vagues (13 à la 130).
  L.aliveCap = wave => Math.min(4 + Math.floor(wave / 2), 10 + Math.floor(Math.max(0, wave - 40) / 30));
  L.waveList = function (wave, rng, pool) {
    if (wave % 5 === 0 && !(wave > XD.FROM && wave <= XD.LAST)) return []; // 101-150 : les boss sont sur les vagues paires
    // Budget : comme avant jusqu'à la vague 20, puis il continue de monter, plus doucement (4.9 finition : plus de pression
    // au fil des mondes, sans vague interminable). Volants plafonnés à 40 % des unités : le tirage uniforme par type
    // donnait jusqu'à 66 % de volants dans les mondes qui en ont deux sur trois.
    let budget = waveBudget(wave), fly = 0;
    const types = pool ? pool.filter(k => wave >= (ENEMIES[k].from || 1)) : Object.keys(ENEMIES).filter(k => !ENEMIES[k].world && ENEMIES[k].cost > 0 && wave >= ENEMIES[k].from), list = [];
    while (budget > 0) {
      let ok = types.filter(k => ENEMIES[k].cost <= budget);
      if (!ok.length) break;
      const ground = ok.filter(k => !ENEMIES[k].fly);
      if (ground.length && fly + 1 > 0.4 * (list.length + 1)) ok = ground;
      const k = ok[Math.floor(rng() * ok.length)]; list.push(k); budget -= ENEMIES[k].cost; if (ENEMIES[k].fly) fly++;
    }
    if (!pool && wave >= 2 && rng() < 0.25) list.push('goldbat');
    return list;
  };
  L.miniBossFor = wave => (wave % 5 === 3 ? (Math.floor(wave / 5) % 2 ? 'alpha' : 'captain') : null);
  // Vagues 5, 15, 25 et 35 : les boss d'origine reviennent en mini-boss, moins résistants, moins vifs et moins violents.
  L.LESSER_BOSS = { hp: 0.55, aggr: 0.8 };
  L.isLesserBossWave = wave => wave % 10 === 5 && wave <= 35;
  L.eliteChance = wave => Math.min(0.25, 0.02 + wave * 0.012) + (wave >= 75 ? 0.06 : 0);
  // PV des ennemis : comme avant jusqu'à la vague 8, puis de plus en plus résistants (plafond ×12).
  L.enemyScale = wave => Math.min(12, 1 + 0.09 * (wave - 1) + 0.005 * Math.max(0, wave - 8) ** 2);
  // Dégâts subis : +1 à partir de la vague 15, +2 à partir de la vague 29 (toutes sources, boss compris).
  L.damageBonus = wave => Math.min(2, Math.max(0, Math.floor((wave - 1) / 14)));
  // Boss du BATTLE : identiques pour les deux premiers, puis nettement plus résistants (plafond ×5).
  // 4.9 finition : après la vague 50 (monde 5 et suivants), le plafond monte doucement (×5,5 à la 70, ×6,25 à la 100, ×7,5 à la 150).
  L.battleBossScale = (encounter, level, wave = 0) => Math.min(5 + Math.max(0, wave - 50) / 40, L.bossScale(encounter, level) + 0.55 * Math.max(0, encounter - 1));
  // Rencontres de boss « attendues » à une vague : une partie accélérée (ou la version ADMIN) ne retombe plus sur des boss
  // calibrés pour un début de partie. Avant, la vague 70 atteinte en accélérant donnait le Seigneur des cendres à ×1,4.
  L.bossEncounters = (wave, beaten) => Math.max(beaten || 0, Math.floor((Math.min(wave, 100) - 1) / 5));

  // Défis du jour / de la semaine, tirés de façon reproductible à partir de la date.
  L.makeTasks = function (key, count, weekly) {
    const rng = mulberry(hashStr(key)), pool = DAILY.slice(), out = [];
    for (let i = 0; i < count && pool.length; i++) {
      const d = pool.splice(Math.floor(rng() * pool.length), 1)[0], hard = rng() < 0.4 ? 1 : 0, k = weekly ? 6 : 1;
      out.push({ id: d.id, goal: d.goals[hard] * k, reward: d.reward[hard] * (weekly ? 4 : 1), progress: 0, done: false });
    }
    return out;
  };
  L.taskText = t => byId(DAILY, t.id).text(t.goal);
  L.taskStat = t => byId(DAILY, t.id).stat;
  L.streakReward = n => ({ coins: 40 * Math.min(7, n), loot: n % 7 === 0 ? 'rare' : undefined });

  // Classement local : top 10 par mode.
  L.submitScore = function (save, mode, entry) {
    const list = mode === 'easy' || mode === 'hard' ? save[mode].board : save.board[mode], key = mode === 'battle' ? 'wave' : 'score';
    list.push(entry); list.sort((a, b) => b[key] - a[key] || (b.score || 0) - (a.score || 0)); list.splice(10);
    return list.indexOf(entry);
  };

  // ───────────── Sauvegarde : format v2, migration v1, nettoyage ─────────────
  const STAT_KEYS = ['games', 'runs', 'battles', 'playTime', 'coinsEarned', 'bosses', 'wavesCleared', 'kills', 'elites', 'near', 'dist', 'skillsUsed', 'jumps', 'secrets'];
  L.freshSave = function () {
    return {
      v: 2, coins: 0, xp: 0, levelClaimed: 1, best: 0, bestDist: 0, bestWave: 0, completed: 0, missions: [],
      chars: ['luma'], char: 'luma', skins: ['default'], skinByChar: {}, skills: ['shield'], loadout: ['shield', null, null],
      upgrades: {}, wlv: {}, adventure: { done: {} }, history: [], charBest: {}, weapons: ['blaster'], weapon: 'blaster', weapon2: null, rooky: { r: 0, d: 0, on: true }, items: [], relics: [null, null], themes: ['cyber'], theme: 'cyber',
      ach: {}, flags: {}, bosses: {}, claimed: [], stats: Object.fromEntries(STAT_KEYS.map(k => [k, 0])),
      saveId: '', rev: 0, resume: null, lives: 0, lang: '', nameChangedAt: 0, title: '', boosts: 0, fail: null, difficulty: 'normal', assisted: { bestWave: 0, games: 0 }, easy: { best: 0, bestDist: 0, board: [] }, hard: { best: 0, bestDist: 0, board: [] }, daily: null, weekly: null, streak: { last: '', count: 0, claimed: '' }, board: { run: [], battle: [] }, sfx: true, music: true,
      profile: { name: DEFAULT_NAME, avatar: 'luma' }, keys: I.defaultKeys(), keyLabels: {}, touch: { portrait: {}, landscape: {} }, runControls: 'buttons',
      opts: { sfxVol: 0.8, musicVol: 0.6, quality: 'auto', shake: true, vibrate: true, btnScale: 1, menuScale: 1, uiScale: 1, uiX: 0, uiY: 0, perf: false, assist: true, floatStick: true, softDark: false, fx: 'full', worldVisible: true, tutoBattle: false },
    };
  };
  // Photo de profil : tout personnage non secret, ou secret déjà débloqué.
  L.avatarAllowed = (save, id) => { const c = byId(CHARACTERS, id); return !!c && (!c.secret || save.chars.includes(id)); };
  L.cleanName = cleanName;
  // Fluidité sur une fenêtre de temps : durées d'images en ms → images/s, 95e centile et part des images en retard (> 25 ms).
  L.frameStats = list => {
    if (!list.length) return { fps: 0, p95: 0, slow: 0 };
    const total = list.reduce((a, b) => a + b, 0), sorted = list.slice().sort((a, b) => a - b);
    return { fps: Math.round((1000 * list.length) / total), p95: Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]), slow: Math.round((100 * list.filter(x => x > 25).length) / list.length) };
  };
  // Quand faut-il redessiner ? Jeu figé (pause, bonus, récompense) : seulement si quelque chose a changé.
  // Écrans de menu autres que l'accueil : une image sur deux suffit pour le décor derrière le panneau.
  L.shouldDraw = o => {
    if (o.state === 'pause' || o.state === 'modal') return o.key !== o.lastKey || o.flash > 0 || o.shake > 0;
    return !(o.state === 'menu' && o.screen !== 'hub' && o.frame % 2);
  };
  // Fenêtre « Nouveautés » : une seule fois par version, et jamais pour un joueur qui découvre le jeu.
  L.isReturning = save => save.stats.games > 0 || save.xp > 0 || save.coins > 0 || save.chars.length > 1;
  L.takeNews = function (save) {
    if (save.seenNews === NEWS_ID) return false;
    const returning = save.stats.games > 0;
    save.seenNews = NEWS_ID;
    return returning;
  };
  L.checkName = checkName;
  L.safeName = safeName;
  L.isInsult = v => isInsult(String(v || ''));
  // Un changement de pseudo tous les 7 jours. Le premier choix et la photo restent libres.
  // shortcut: contrôle sur l'appareil, contournable ; la vraie limite viendra avec les comptes (heure du serveur).
  L.NAME_COOLDOWN = 7 * 86400000;
  L.nameWait = (save, now) => { const left = (save.nameChangedAt || 0) + L.NAME_COOLDOWN - now; return left > 0 && left <= L.NAME_COOLDOWN ? Math.ceil(left / 86400000) : 0; };

  // ───────────── Tutoriel interactif : chaque étape est validée par le geste réel du joueur ─────────────
  L.TUTORIAL = [
    { key: 'jump', title: 'Saute', touch: 'Touche le bouton SAUT.', keys: 'Appuie sur la touche de saut.', done: (p) => !p.onGround },
    { key: 'double', title: 'Double saut', touch: 'En l’air, touche SAUT une 2ᵉ fois.', keys: 'En l’air, appuie encore sur saut.', done: (p, airJumps) => !p.onGround && p.air < airJumps },
    { key: 'slide', title: 'Glisse', touch: 'Touche GLISSE.', keys: 'Appuie sur la touche de glissade.', done: p => !!p.sliding },
  ];

  // ───────────── Avis du joueur : version texte à copier ou partager (envoi en ligne : js/feedback.js) ─────────────
  L.feedbackText = o => [`Luma Rush — ${({ avis: 'Avis', amelioration: 'Amélioration', suggestion: 'Idée', note: 'Note' })[o.type] || 'Bug'}${o.rating ? ` ${o.rating}/5` : ''}${o.mode ? ` · ${o.mode}` : ''}`, `Pseudo : ${o.name}`, `Version : ${VERSION}`, `Appareil : ${o.device}`, '', String(o.text || '').trim().slice(0, 1500)].join('\n');
  L.deviceLabel = (ua, w, h, touchPoints) => {
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Appareil';
    const nav = /LumaRushMac/.test(ua) ? 'app Mac' : /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'navigateur';
    return `${os} · ${nav} · ${Math.round(w)}×${Math.round(h)}`; // pas d’identifiant : ni modèle précis, ni adresse, ni agent complet
  };

  // ───────────── Succès : catégorie, niveau (bronze, argent, or) et progression ─────────────
  const ACH_PROGRESS = {
    confins: [s => CONFINS.filter(id => (s.bosses[id] || {}).kills > 0).length, 5],
    first_boss: [s => s.stats.bosses, 1], score10k: [s => topScore(s), 10000], score50k: [s => topScore(s), 50000], dist5k: [s => topDist(s), 5000], wave10: [s => s.bestWave, 10], wave50: [s => s.bestWave, 50], wave100: [s => s.bestWave, 100],
    waves20: [s => s.stats.wavesCleared, 20], coins1k: [s => s.stats.coinsEarned, 1000], coins10k: [s => s.stats.coinsEarned, 10000], chars3: [s => s.chars.length, 3], chars10: [s => s.chars.length, 10],
    bosses10: [s => s.stats.bosses, 10], near50: [s => s.stats.near, 50], kills500: [s => s.stats.kills, 500], elites25: [s => s.stats.elites, 25], level10: [s => levelInfo(s.xp).level, 10],
    level25: [s => levelInfo(s.xp).level, 25], games50: [s => s.stats.games, 50], items20: [s => s.items.length, 20], themes: [s => THEMES.filter(t => s.themes.includes(t.id)).length, THEMES.length],
  };
  L.ACH_CATEGORIES = [['run', 'Course'], ['battle', 'Combat'], ['collection', 'Collection'], ['progress', 'Progression'], ['secret', 'Secrets']];
  const ACH_CAT = { confins: 'battle', score10k: 'run', score50k: 'run', dist5k: 'run', noshield: 'run', near50: 'run', wave10: 'battle', wave50: 'battle', wave100: 'battle', waves20: 'battle', kills500: 'battle', elites25: 'battle',
    first_boss: 'battle', boss_nohit: 'battle', bosses10: 'battle', chars3: 'collection', chars10: 'collection', items20: 'collection', mythic: 'collection', themes: 'collection' };
  L.achInfo = (a, save) => {
    const r = a.reward, tier = r.loot === 'epic' || r.loot === 'legendary' || r.coins >= 800 ? 'gold' : r.loot || r.coins >= 400 ? 'silver' : 'bronze';
    const p = ACH_PROGRESS[a.id], done = !!save.ach[a.id], goal = p ? p[1] : 1;
    return { cat: a.secret ? 'secret' : ACH_CAT[a.id] || 'progress', tier, goal, cur: done ? goal : p ? Math.min(goal, Math.max(0, Math.floor(p[0](save) || 0))) : 0, done };
  };

  // Ancienne sauvegarde (v1) → v2. Le score passe à 10 points par mètre, donc l'ancien record est ×10.
  L.migrateV1 = function (v1) {
    const s = L.freshSave();
    if (!v1 || typeof v1 !== 'object') return s;
    const num = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
    s.coins = num(v1.coins); s.best = num(v1.best) * PTS_PER_M; s.bestDist = num(v1.bestDist); s.completed = num(v1.completed);
    s.missions = Array.isArray(v1.missions) ? v1.missions : [];
    const map = id => (id === 'luma' ? 'default' : id);
    if (Array.isArray(v1.skins)) for (const id of v1.skins.map(map)) if (byId(SKINS, id) && !s.skins.includes(id)) s.skins.push(id);
    if (v1.skin && s.skins.includes(map(v1.skin))) s.skinByChar.luma = map(v1.skin);
    s.sfx = v1.sfx !== false; s.music = v1.music !== false;
    s.flags.migratedV1 = true;
    return s;
  };
  // ───────────── Coffre : rien de ce que le joueur possède ne se perd en ouvrant une autre version ─────────────
  // La version 3.3 retire des listes les identifiants qu'elle ne connaît pas, mais conserve les champs inconnus :
  // le coffre les garde donc à part, et les versions suivantes les remettent à leur place. Seul « Effacer » le vide.
  const OWNED = ['chars', 'skins', 'skills', 'weapons', 'themes', 'items'];
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const count = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
  L.syncVault = function (s) {
    const old = isObj(s.vault) ? s.vault : {}, v = Object.assign({}, old);
    for (const k of OWNED) v[k] = [...new Set([].concat(Array.isArray(s[k]) ? s[k] : [], Array.isArray(old[k]) ? old[k] : []).filter(id => typeof id === 'string' && id.length <= 40))].slice(0, 500);
    v.upgrades = Object.assign({}, isObj(old.upgrades) ? old.upgrades : {});
    for (const [id, n] of Object.entries(isObj(s.upgrades) ? s.upgrades : {})) v.upgrades[id] = Math.max(count(v.upgrades[id]), count(n));
    v.bosses = Object.assign({}, isObj(old.bosses) ? old.bosses : {});
    for (const [id, b] of Object.entries(isObj(s.bosses) ? s.bosses : {})) if (isObj(b)) { const p = isObj(v.bosses[id]) ? v.bosses[id] : {}; v.bosses[id] = { kills: Math.max(count(p.kills), count(b.kills)), seen: Math.max(count(p.seen), count(b.seen)) }; }
    s.vault = v;
    return s;
  };

  // Remet chaque champ dans un état valide sans jamais effacer de progression légitime.
  L.sanitize = function (raw) {
    const s = Object.assign(L.freshSave(), raw && typeof raw === 'object' ? raw : {});
    // Copie des listes d'origine avant tout filtrage, puis restitution depuis le coffre.
    L.syncVault(s);
    for (const k of OWNED) s[k] = s.vault[k].slice();
    s.upgrades = Object.assign({}, s.vault.upgrades);
    s.bosses = JSON.parse(JSON.stringify(s.vault.bosses));
    const num = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
    for (const k of ['coins', 'xp', 'best', 'bestDist', 'bestWave', 'completed']) s[k] = num(s[k]);
    s.levelClaimed = Math.max(1, num(s.levelClaimed));
    s.lives = Math.min(LIFE_PACK.max, num(s.lives));
    { const a = isObj(s.assisted) ? s.assisted : {}; s.assisted = { bestWave: num(a.bestWave), games: num(a.games) }; } // 4.9 : records des parties accélérées, à part
    for (const k of ['easy', 'hard']) { const x = isObj(s[k]) ? s[k] : {}; s[k] = { best: num(x.best), bestDist: num(x.bestDist), board: (Array.isArray(x.board) ? x.board : []).filter(isObj).slice(0, 10) }; }
    s.nameChangedAt = num(s.nameChangedAt);
    s.saveId = typeof s.saveId === 'string' && /^[a-z0-9-]{8,48}$/.test(s.saveId) ? s.saveId : '';
    s.rev = num(s.rev);
    s.resume = L.cleanCheckpoint(s.resume);
    s.lang = s.lang === 'fr' || s.lang === 'en' ? s.lang : '';
    s.boosts = Math.min(BOOST.max, num(s.boosts));
    s.title = typeof s.title === 'string' ? s.title.slice(0, 40) : '';
    s.fail = isObj(s.fail) && typeof s.fail.key === 'string' && num(s.fail.n) ? { key: s.fail.key.slice(0, 40), n: num(s.fail.n) } : null;
    s.difficulty = ['normal', 'hard', 'easy'].includes(s.difficulty) ? s.difficulty : 'normal';
    const ids = (arr, list) => [...new Set((Array.isArray(arr) ? arr : []).filter(id => byId(list, id)))];
    s.chars = ids(s.chars, CHARACTERS); if (!s.chars.includes('luma')) s.chars.unshift('luma');
    s.skins = ids(s.skins, SKINS); if (!s.skins.includes('default')) s.skins.unshift('default');
    s.skills = ids(s.skills, SKILLS); if (!s.skills.includes('shield')) s.skills.unshift('shield');
    s.weapons = ids(s.weapons, WEAPONS); if (!s.weapons.includes('blaster')) s.weapons.unshift('blaster');
    s.themes = ids(s.themes, THEMES); if (!s.themes.includes('cyber')) s.themes.unshift('cyber');
    s.items = ids(s.items, ITEMS);
    if (!s.chars.includes(s.char)) s.char = 'luma';
    if (!s.weapons.includes(s.weapon)) s.weapon = 'blaster';
    if (!s.weapons.includes(s.weapon2) || s.weapon2 === s.weapon) s.weapon2 = null; // 2e arme (niveau 40)
    const rk = isObj(s.rooky) ? s.rooky : {}; // ROOKY : niveaux achetés, toujours gardés (bornés)
    s.rooky = Object.assign({}, rk, { r: Math.min(ROOKY.max, num(rk.r)), d: Math.min(ROOKY.max, num(rk.d)), on: rk.on !== false });
    if (!s.themes.includes(s.theme)) s.theme = 'cyber';
    const sbc = s.skinByChar && typeof s.skinByChar === 'object' ? s.skinByChar : {};
    s.skinByChar = {}; for (const c in sbc) if (s.chars.includes(c) && s.skins.includes(sbc[c])) s.skinByChar[c] = sbc[c];
    const lo = Array.isArray(s.loadout) ? s.loadout.slice(0, 5) : [];
    s.loadout = [0, 1, 2, 3, 4].map(i => (s.skills.includes(lo[i]) && lo.indexOf(lo[i]) === i ? lo[i] : null));
    const rl = Array.isArray(s.relics) ? s.relics : [];
    s.relicBuy = Math.max(0, Math.min(4, Math.floor(+s.relicBuy) || 0));
    s.relics = [0, 1, 2, 3, 4].map(i => (s.items.includes(rl[i]) && rl.indexOf(rl[i]) === i ? rl[i] : null));
    const up = s.upgrades && typeof s.upgrades === 'object' ? s.upgrades : {};
    s.upgrades = {}; for (const u of UPGRADES) if (up[u.id]) s.upgrades[u.id] = Math.min(u.max, num(up[u.id]));
    const wl = isObj(s.wlv) ? s.wlv : {}; // une version plus récente peut avoir d'autres armes : leurs niveaux sont gardés
    s.wlv = {}; for (const [id, n] of Object.entries(wl)) if (id.length <= 40 && num(n)) s.wlv[id] = Math.min(MASTERY.max, num(n));
    // Historique (30 dernières parties) et meilleurs résultats par personnage : uniquement des nombres bornés.
    const MODES = ['run', 'hard', 'battle', 'easy'];
    s.history = (Array.isArray(s.history) ? s.history : []).filter(h => isObj(h) && MODES.includes(h.m) && typeof h.c === 'string')
      .map(h => ({ m: h.m, s: num(h.s), w: num(h.w), d: num(h.d), c: h.c.slice(0, 20), t: String(h.t || '').slice(0, 10) })).slice(-30);
    const cb = isObj(s.charBest) ? s.charBest : {};
    s.charBest = {}; for (const [id, v] of Object.entries(cb)) if (id.length <= 20 && isObj(v)) s.charBest[id] = { run: num(v.run), battle: num(v.battle) };
    // Aventure : niveaux terminés (booléens) ; ceux d'une version plus récente sont gardés.
    const adv = isObj(s.adventure) && isObj(s.adventure.done) ? s.adventure.done : {};
    s.adventure = { done: Object.fromEntries(Object.entries(adv).filter(([k, v]) => k.length <= 40 && v === true)) };
    const st = s.stats && typeof s.stats === 'object' ? s.stats : {};
    s.stats = Object.assign({}, st, Object.fromEntries(STAT_KEYS.map(k => [k, num(st[k])]))); // compteurs inconnus conservés
    for (const k of ['ach', 'flags', 'bosses']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    for (const b in s.bosses) { const v = s.bosses[b]; if (!byId(BOSSES, b) || !v || typeof v !== 'object') delete s.bosses[b]; else s.bosses[b] = { kills: num(v.kills), seen: num(v.seen) }; }
    s.claimed = Array.isArray(s.claimed) ? s.claimed.filter(x => typeof x === 'string').slice(-400) : [];
    s.missions = (Array.isArray(s.missions) ? s.missions : []).filter(m => m && byId(MISSIONS, m.id) && +m.goal > 0).slice(0, 3)
      .map(m => ({ id: m.id, goal: +m.goal, progress: +m.progress || 0, reward: +m.reward || 50, done: !!m.done }));
    const brd = s.board && typeof s.board === 'object' ? s.board : {};
    s.board = { run: (Array.isArray(brd.run) ? brd.run : []).slice(0, 10), battle: (Array.isArray(brd.battle) ? brd.battle : []).slice(0, 10) };
    if (!s.streak || typeof s.streak !== 'object') s.streak = { last: '', count: 0, claimed: '' };
    const pr = s.profile && typeof s.profile === 'object' ? s.profile : {};
    s.profile = { name: cleanName(pr.name) || DEFAULT_NAME, avatar: L.avatarAllowed(s, pr.avatar) ? pr.avatar : 'luma' };
    s.keys = I.sanitizeKeys(s.keys);
    const kl = s.keyLabels && typeof s.keyLabels === 'object' ? s.keyLabels : {};
    s.keyLabels = Object.fromEntries(Object.entries(kl).filter(([c, v]) => /^[A-Za-z0-9]{1,20}$/.test(c) && typeof v === 'string' && v.length <= 3));
    s.touch = I.sanitizeTouch(s.touch);
    // Commandes du RUN. 2.8 enregistrait « tap » d'office : on passe aux deux boutons, en gardant « zones » (choix volontaire).
    const rc = raw && raw.runControls;
    s.runControls = ['buttons', 'tap', 'zones', 'swipe'].includes(rc) ? rc : raw && raw.runTouch === 'zones' ? 'zones' : 'buttons';
    delete s.runTouch;
    const o = s.opts && typeof s.opts === 'object' ? s.opts : {}, vol = (v, d) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
    const bound = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, +v)) : d); // 4.9 : AFFICHAGE borné, jamais hors écran
    s.opts = { ...o, menuScale: bound(o.menuScale, 0.85, 1.3, 1), uiScale: bound(o.uiScale, 0.8, 1.2, 1), uiX: bound(o.uiX, 0, 40, 0), uiY: bound(o.uiY, 0, 40, 0), fx: ['full', 'reduced', 'min'].includes(o.fx) ? o.fx : 'full', softDark: o.softDark === true, worldVisible: o.worldVisible !== false, worldPending: o.worldPending === true, tutoBattle: o.tutoBattle === true, assist: o.assist !== false, floatStick: o.floatStick !== false, perf: o.perf === true, vibrate: o.vibrate !== false, btnScale: Number.isFinite(o.btnScale) ? Math.min(1.2, Math.max(0.85, o.btnScale)) : 1, sfxVol: vol(o.sfxVol, 0.8), musicVol: vol(o.musicVol, 0.6), quality: ['auto', 'high', 'low'].includes(o.quality) ? o.quality : 'auto', shake: o.shake !== false };
    s.sfx = s.sfx !== false; s.music = s.music !== false; s.v = Math.max(2, num(s.v));
    return s;
  };
  // Transfert de sauvegarde entre appareils : fichier JSON ou code (le même JSON en base64).
  // La partie en cours ne se transfère pas : l'importer ailleurs permettrait de la rejouer plusieurs fois.
  // sum : empreinte de contrôle (js/transfer.js), ignorée par les anciennes versions du jeu.
  L.exportJson = save => {
    const data = Object.assign({}, save, { resume: null }), text = JSON.stringify(data);
    let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return JSON.stringify({ app: 'luma-rush', v: 2, date: new Date().toISOString(), sum: (h >>> 0).toString(16).padStart(8, '0'), save: data });
  };
  L.encodeSave = save => { const b = new TextEncoder().encode(L.exportJson(save)); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
  L.decodeSave = function (text) {
    text = String(text == null ? '' : text).trim();
    if (!text) throw new Error('Aucun code à importer');
    let json = text;
    if (text[0] !== '{') {
      let bin;
      try { bin = atob(text.replace(/\s+/g, '')); } catch (e) { throw new Error('Code illisible'); }
      json = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    }
    let obj;
    try { obj = JSON.parse(json); } catch (e) { throw new Error('Code illisible'); }
    if (!obj || obj.app !== 'luma-rush' || !obj.save || typeof obj.save !== 'object') throw new Error('Ce n’est pas une sauvegarde Luma Rush');
    return L.sanitize(obj.save); // données externes : toujours nettoyées
  };
  L.refillMissions = function (s) {
    s.missions = s.missions.filter(m => !m.done);
    while (s.missions.length < 3) s.missions.push(L.makeMission(L.rankFor(s.completed), Math.random, s.missions.map(m => m.id)));
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.LR = Object.assign(root.LR || {}, { D: L });
})(this);
