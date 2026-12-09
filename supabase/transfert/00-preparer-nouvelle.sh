#!/bin/bash
# Luma Rush — PRÉPARATION DE LA NOUVELLE BASE (structure seulement, aucune donnée de joueur). ÉCRITURE : avec l'accord du propriétaire.
# Usage : NOUVELLE_DB_URL='postgresql://postgres.zfhjrlhabdfbhwmaafjx:…@…pooler.supabase.com:5432/postgres' bash 00-preparer-nouvelle.sh
# Applique les 6 migrations dans l'ordre (chacune en une transaction : une erreur n'en laisse rien), puis exige BILAN true à apres-4.8.sql.
# Idempotent : une base déjà prête (BILAN true) n'est pas touchée ; une base à moitié migrée est refusée (à examiner à la main).
# Refuse l'ancienne base (whnqusvoeplokkhnrihn), quoi qu'il arrive.
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; . "$D/transfert/pg.sh"
garde nouvelle NOUVELLE_DB_URL
MIG=(20261126000000_classement_prive 20261201000000_classement_general 20261201000200_battle_parties_longues 20261201000100_salles_coop 20261130000000_signalements 20261209000000_avatar_luckenson)
bilan() { pgq NOUVELLE_DB_URL -X -tA -F'|' -f - < "$D/verifications/apres-4.8.sql" 2>/dev/null | sed -n 's/^BILAN|.*|\([tf]\)$/\1/p'; }
echo "Base cible : $(ident NOUVELLE_DB_URL)"
etat=$(pgq NOUVELLE_DB_URL -X -tA -c "select (to_regnamespace('luma') is not null)::text" 2>/dev/null) || { echo "REFUS : connexion impossible."; exit 1; }
if [ "$etat" = true ]; then
  [ "$(bilan)" = t ] && { echo "DÉJÀ PRÊTE : structure 4.8 en place (BILAN true), rien n'a été modifié."; exit 0; }
  echo "REFUS : le schéma luma existe mais la structure 4.8 est incomplète. Examiner avec apres-4.8.sql avant toute action."; exit 1
fi
for m in "${MIG[@]}"; do
  pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -1 -o /dev/null -f - < "$D/migrations/$m.sql" || { echo "ÉCHEC : $m (annulée, rien de cette migration n'est resté)."; exit 1; }
  echo "  appliquée : $m"
done
[ "$(bilan)" = t ] && echo "NOUVELLE BASE PRÊTE : apres-4.8.sql → BILAN true." || { echo "ÉCHEC : BILAN false après les migrations (voir apres-4.8.sql)."; exit 1; }
