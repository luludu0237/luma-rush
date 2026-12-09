#!/bin/bash
# Luma Rush — APPLIQUE la migration de récupération progressive sur la NOUVELLE base. ÉCRITURE : uniquement avec l'accord du propriétaire.
# Usage : NOUVELLE_DB_URL='postgresql://postgres.zfhjrlhabdfbhwmaafjx:…@…pooler.supabase.com:5432/postgres' bash 06-appliquer-recuperation.sh
# Exige la structure 4.8 complète (apres-4.8.sql → BILAN true). Une transaction : une erreur n'en laisse rien. Idempotent.
# Refuse l'ancienne base (whnqusvoeplokkhnrihn), quoi qu'il arrive. Ne lit ni n'écrit aucune donnée de joueur.
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; . "$D/transfert/pg.sh"
garde nouvelle NOUVELLE_DB_URL
b() { pgq NOUVELLE_DB_URL -X -tA -F'|' -f - < "$D/verifications/$1" 2>/dev/null | sed -n 's/^BILAN|.*|\([tf]\)$/\1/p'; }
echo "Base cible : $(ident NOUVELLE_DB_URL)"
[ "$(b apres-4.8.sql)" = t ] || { echo "REFUS : structure 4.8 absente ou incomplète (lancer d'abord 00-preparer-nouvelle.sh)."; exit 1; }
[ "$(b apres-recuperation.sql)" = t ] && { echo "DÉJÀ EN PLACE : récupération (BILAN true), rien n'a été modifié."; exit 0; }
pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -1 -o /dev/null -f - < "$D/migrations/20261210000000_recuperation.sql" || { echo "ÉCHEC : migration annulée, rien n'est resté."; exit 1; }
[ "$(b apres-recuperation.sql)" = t ] && [ "$(b apres-4.8.sql)" = t ] && echo "RÉCUPÉRATION EN PLACE : apres-recuperation.sql et apres-4.8.sql → BILAN true." || { echo "ÉCHEC : BILAN false (voir apres-recuperation.sql)."; exit 1; }
