"""Copie les ressources retenues (licences compatibles usage commercial, voir ASSET_CREDITS dans js/data.js) depuis les packs extraits vers assets/ (noms propres, sans doublons).
Usage : python3 -I tools/import_assets.py <dossier_des_packs_extraits> <racine_du_jeu>
"""
import os, shutil, sys

src, dst = sys.argv[1], sys.argv[2]
COPY = {
    # Personnages jouables
    'Striker_rar/Striker/spr_StrikerIdle_strip.png': 'characters/striker/idle.png',
    'Striker_rar/Striker/spr_StrikerRun_strip.png': 'characters/striker/run.png',
    'Striker_rar/Striker/spr_StrikerJump_strip.png': 'characters/striker/jump.png',
    'Striker_rar/Striker/spr_StrikerDash_strip.png': 'characters/striker/dash.png',
    'Striker_rar/Striker/spr_StrikerGetHit_strip.png': 'characters/striker/hit.png',
    'Striker_rar/Striker/spr_StrikerDeath_strip.png': 'characters/striker/death.png',
    'Striker_rar/Striker/spr_StrikerSlash_stripWithEffect.png': 'characters/striker/slash.png',
    # Ennemis (vue de profil uniquement : le jeu est en vue latérale)
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Skeleton/SkeletonIdleSide.png': 'enemies/skeleton/idle.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Skeleton/SkeletonMoveSide.png': 'enemies/skeleton/move.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Skeleton/SkeletonAttackSide.png': 'enemies/skeleton/attack.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Skeleton/SkeletonDeathSide.png': 'enemies/skeleton/death.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Bat/BatIdleSide.png': 'enemies/bat/idle.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Bat/BatMoveSide.png': 'enemies/bat/move.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Bat/BatAttackSide.png': 'enemies/bat/attack.png',
    'DarkFantasyMonstersDemo_zip/DarkFantasyMonstersDemo/Bat/BatDeathSide.png': 'enemies/bat/death.png',
    # Objets, armes, interface
    '16x16_RPG_Item_Pack_zip/16x16 RPG Item Pack/Sheet.png': 'items/rpg-items.png',
    '16x16_micro_pixel_art_gun_pack.png': 'items/guns.png',
}
for a, b in COPY.items():
    out = os.path.join(dst, 'assets', b)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    shutil.copyfile(os.path.join(src, a), out)
    print('copié', b)
