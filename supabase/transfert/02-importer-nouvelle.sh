#!/bin/bash
# Luma Rush — IMPORT DANS LA NOUVELLE BASE (ÉCRITURE : seulement avec l'accord du propriétaire).
# Usage : ANCIENNE_DB_URL='…' NOUVELLE_DB_URL='…' bash 02-importer-nouvelle.sh <dossier d'export>
# Garde-fous : refuse si les deux adresses désignent le même hôte, si l'export est altéré (SHA-256), si la structure 4.8 n'est pas
# en place, ou si la nouvelle base contient déjà des joueurs. Tout est importé en UNE transaction : en cas d'erreur, rien n'est écrit.
# La notification Telegram des signalements est coupée pendant l'import (sinon un message par ancien signalement).
set -euo pipefail
. "$(dirname "$0")/pg.sh"
IN="${1:?dossier d’export}"
[ "$(hote ANCIENNE_DB_URL)" != "$(hote NOUVELLE_DB_URL)" ] || { echo "REFUS : ancienne et nouvelle base sur le même hôte."; exit 1; }
(cd "$IN" && shasum -a 256 -c --quiet SHA256SUMS) || { echo "REFUS : export altéré (SHA-256)."; exit 1; }
Q_CHECK="select (to_regclass('luma.players') is not null and to_regclass('luma.world_opt') is not null and to_regclass('luma.reports') is not null and to_regclass('luma.coop_rooms') is not null)::text || '|' || (select count(*) from luma.players)::text"
CHECK=$(pgq NOUVELLE_DB_URL -X -A -t -c "$Q_CHECK" 2>/dev/null || echo "false|-1")
[ "${CHECK%%|*}" = true ] || { echo "REFUS : la nouvelle base n'a pas la structure 4.8 (appliquer les migrations d'abord)."; exit 1; }
[ "$(echo "$CHECK" | cut -d'|' -f2)" = 0 ] || { echo "REFUS : la nouvelle base contient déjà des joueurs."; exit 1; }
echo "Import vers l'hôte $(hote NOUVELLE_DB_URL)…"
{ echo "begin;"
  echo "alter table luma.reports disable trigger reports_notify;"
  cat "$IN/auth.sql" "$IN/donnees-luma.sql" | grep -Ev '^(SET|SELECT pg_catalog\.set_config|\\(un)?restrict )'
  echo "alter table luma.reports enable trigger reports_notify;"
  echo "commit;"; } | pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -o /dev/null
pgq NOUVELLE_DB_URL -X -A -F' | ' -t -f - < "$(dirname "$0")/03-comparer.sql" > "$IN/comptes-nouvelle.txt"
if diff -q "$IN/comptes.txt" "$IN/comptes-nouvelle.txt" >/dev/null; then echo "TRANSFERT VÉRIFIÉ : mêmes lignes et mêmes empreintes dans les deux bases."
else echo "ÉCART entre les bases :"; diff "$IN/comptes.txt" "$IN/comptes-nouvelle.txt" | sed -E 's/ · [0-9a-f]{32}//'; exit 1; fi
