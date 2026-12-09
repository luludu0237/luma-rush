#!/bin/bash
# Luma Rush — IMPORT DANS LA NOUVELLE BASE (ÉCRITURE : seulement avec l'accord du propriétaire). L'ancienne base n'est que LUE.
# Usage : ANCIENNE_DB_URL='…' NOUVELLE_DB_URL='…' bash 02-importer-nouvelle.sh <dossier d'export>
# Garde-fous : les deux adresses doivent désigner les bons projets (Project Reference) et être différentes ; export intact (SHA-256) ;
# structure 4.8 en place (00-preparer-nouvelle.sh). Tout est importé en UNE transaction : en cas d'erreur, rien n'est écrit.
# Idempotent : si la nouvelle base contient déjà exactement l'export, rien n'est refait (« DÉJÀ IMPORTÉ ») ; si elle contient
# autre chose, refus (pas de fusion silencieuse). Notification Telegram des signalements coupée pendant l'import.
# Rapport : comptes.txt (ancienne, à l'export), comptes-nouvelle.txt, relations-nouvelle.txt, RAPPORT-IMPORT.txt dans le dossier d'export.
set -euo pipefail
H="$(dirname "$0")"; . "$H/pg.sh"
IN="${1:?dossier d’export}"
garde ancienne ANCIENNE_DB_URL; garde nouvelle NOUVELLE_DB_URL
[ "$(ident ANCIENNE_DB_URL)" != "$(ident NOUVELLE_DB_URL)" ] || { echo "REFUS : ancienne et nouvelle adresse désignent la même base."; exit 1; }
(cd "$IN" && shasum -a 256 -c --quiet SHA256SUMS) || { echo "REFUS : export altéré (SHA-256)."; exit 1; }
compare() { pgq NOUVELLE_DB_URL -X -A -F' | ' -t -f - < "$H/03-comparer.sql" > "$IN/comptes-nouvelle.txt"; diff -q "$IN/comptes.txt" "$IN/comptes-nouvelle.txt" >/dev/null; }
relations() { pgq NOUVELLE_DB_URL -X -A -F' | ' -t -f - < "$H/04-relations.sql" > "$IN/relations-nouvelle.txt"; ! grep -qv ' | 0$' "$IN/relations-nouvelle.txt"; }
rapport() { { echo "Import $(date '+%d/%m/%Y %H:%M') · ancienne $(ident ANCIENNE_DB_URL) → nouvelle $(ident NOUVELLE_DB_URL) · $1"; echo; echo "Tables (ancienne à l'export | nouvelle) :";
  paste -d'\n' <(sed -E 's/ · [0-9a-f]{32}/ (empreinte)/' "$IN/comptes.txt") <(sed -E 's/ · [0-9a-f]{32}/ (empreinte)/; s/^/  → /' "$IN/comptes-nouvelle.txt") 2>/dev/null
  echo; echo "Relations (0 attendu partout) :"; cat "$IN/relations-nouvelle.txt" 2>/dev/null; } > "$IN/RAPPORT-IMPORT.txt"; }
Q_CHECK="select (to_regclass('luma.players') is not null and to_regclass('luma.world_opt') is not null and to_regclass('luma.reports') is not null and to_regclass('luma.coop_rooms') is not null)::text || '|' || (select count(*) from luma.players)::text || '|' || (select count(*) from auth.users)::text"
CHECK=$(pgq NOUVELLE_DB_URL -X -A -t -c "$Q_CHECK" 2>/dev/null || echo "false|-1|-1")
[ "${CHECK%%|*}" = true ] || { echo "REFUS : la nouvelle base n'a pas la structure 4.8 (lancer 00-preparer-nouvelle.sh d'abord)."; exit 1; }
if [ "$(echo "$CHECK" | cut -d'|' -f2)" != 0 ] || [ "$(echo "$CHECK" | cut -d'|' -f3)" != 0 ]; then
  if compare && relations; then rapport "DÉJÀ IMPORTÉ"; echo "DÉJÀ IMPORTÉ : la nouvelle base contient exactement l'export (mêmes lignes, mêmes empreintes). Rien n'a été refait."; exit 0; fi
  echo "REFUS : la nouvelle base contient déjà des comptes ou des joueurs différents de l'export (aucune fusion automatique)."; exit 1
fi
echo "Import vers $(ident NOUVELLE_DB_URL)…"
{ echo "begin;"
  echo "alter table luma.reports disable trigger reports_notify;"
  cat "$IN/auth.sql" "$IN/donnees-luma.sql" | grep -Ev '^(SET|SELECT pg_catalog\.set_config|\\(un)?restrict )'
  echo "alter table luma.reports enable trigger reports_notify;"
  echo "commit;"; } | pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -o /dev/null
ok=0; compare || ok=1; relations || ok=$((ok + 2))
case $ok in
  0) rapport "TRANSFERT VÉRIFIÉ"; echo "TRANSFERT VÉRIFIÉ : mêmes lignes et mêmes empreintes dans les deux bases, aucune relation orpheline. Rapport : $IN/RAPPORT-IMPORT.txt" ;;
  *) rapport "ÉCART ($ok)"; echo "ÉCART après import (1 = contenu, 2 = relations, 3 = les deux) : voir $IN/RAPPORT-IMPORT.txt"
     diff "$IN/comptes.txt" "$IN/comptes-nouvelle.txt" | sed -E 's/ · [0-9a-f]{32}//' || true; grep -v ' | 0$' "$IN/relations-nouvelle.txt" || true; exit 1 ;;
esac
