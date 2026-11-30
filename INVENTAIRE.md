# Luma Rush — inventaire et licences des ressources

## Licences vérifiées
Vérification faite le 26/11/2026, sur la page d'origine de chaque pack (ou sur la licence fournie dans l'archive).

| Ressource | Auteur / source | Licence constatée | Usage commercial | Statut dans le jeu |
|---|---|---|---|---|
| Striker | oco — [Cyberpunk Character Pack](https://oco.itch.io/cyberpunk-character-pack) | Texte de la page : usage commercial et modification autorisés, revente des fichiers seuls interdite, crédit facultatif | ✅ Oui | **Conservé** |
| Squelette, chauve-souris | jfranci_px — Dark Fantasy Monsters Demo | `License.txt` de l'archive : usage commercial et modification autorisés, redistribution des fichiers seuls interdite | ✅ Oui | **Conservé** |
| 72 objets 16×16 | Alex's Assets — [16x16 RPG Item Pack](https://alexs-assets.itch.io/16x16-rpg-item-pack) | CC0 1.0 (domaine public) | ✅ Oui | **Conservé** |
| 33 icônes d'armes | AystarGames — [16x16 Micro Pixel Art Gun Pack](https://aystargames.itch.io/16x16-micro-pixel-art-gun-pack) | CC0 | ✅ Oui | **Conservé** |
| Héros (ancien Kael) | Ozzbit Games — [Fantasy Character](https://ozzbit-games.itch.io/fantasy-character), version gratuite | « Personal, non-commercial projects only », crédit obligatoire. Les versions Pro et Deluxe, payantes, autorisent le commercial. | ❌ Non (version gratuite) | **Remplacé** par un Kael original vectoriel |
| Pixel UI pack 3 | bdragon1727 — [Basic Pixel Health bar and Scroll bar](https://bdragon1727.itch.io/basic-pixel-health-bar-and-scroll-bar) | Gratuit pour les jeux non commerciaux. Usage commercial seulement contre contribution (montant libre). Redistribution interdite. | ⚠️ Seulement après contribution | **Remplacé** par des cœurs, gemmes et emblèmes originaux (SVG) |

Aucune autorisation n'a été supposée : les statuts ci-dessus reprennent le texte des pages et des licences. Les deux fichiers retirés sont archivés dans `backup/ressources-retirees/`. La version qui les utilisait est conservée intacte dans `backup/v2-avant-licences/`.

Le test `node test.js` échoue si un fichier de `assets/` n'est pas couvert par une licence commerciale enregistrée dans `ASSET_CREDITS` (`js/data.js`).

## Reçu et classé
6 archives et 2 images isolées, soit **143 fichiers, tous classés**.

Doublons écartés :
- `Pixel UI pack 3` .rar et .zip sont identiques.
- Les 72 `Item__NN.png` reprennent `Sheet.png`.
- Les planches séparées du héros reprennent la planche complète.

Non utilisés par choix de conception (vue de profil, redondance) :
- vues de face et de dos des monstres ;
- variantes d'attaque de Striker ;
- 21 icônes d'armes redondantes.

## Livré dans `assets/` (17 fichiers, 92 Ko, tout en local)
- `characters/striker/` : 7 animations (idle, course, saut, dash, coup reçu, mort, attaque).
- `enemies/skeleton/`, `enemies/bat/` : 4 animations chacun. Ils servent d'obstacles, d'ennemis, de mini-boss, des boss Roi-Os et Nuée Nocturne, et des personnages Ossian et Nocturne.
- `items/rpg-items.png` : les 72 reliques à collectionner, plus des icônes.
- `items/guns.png` : 7 armes, 4 objets ramassables, le corps de l'ennemi kamikaze et des icônes de compétences.

## Créé pour le jeu (original, dessiné par le code)
- **Personnages :** 7 personnages vectoriels, dont **Kael** (rōnin cybernétique à lame de plasma).
- **Boss :** Oméga, Magma, Éclipse et le Néant.
- **Ennemis vectoriels :** Scarabot, drone, pylône, golem.
- **Univers :** 6 thèmes.
- **Interface :** cœurs, gemmes et emblèmes.
- **Son :** sons et musiques synthétisés.

## Mise à jour des ressources
`tools/import_assets.py` recopie les ressources conservées depuis les packs extraits. Pour un nouveau personnage-sprite :
1. compléter `FILES` et `SPR` dans `js/engine.js` ;
2. ajouter une entrée dans `CHARACTERS` (`js/data.js`) ;
3. enregistrer sa licence dans `ASSET_CREDITS`.
