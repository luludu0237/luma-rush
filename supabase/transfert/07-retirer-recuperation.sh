#!/bin/bash
# Luma Rush — RETOUR ARRIÈRE de la migration de récupération sur la NOUVELLE base. ÉCRITURE : uniquement avec l'accord du propriétaire.
# Usage : NOUVELLE_DB_URL='…zfhjrlhabdfbhwmaafjx…' bash 07-retirer-recuperation.sh OUI
# Retire lr_recover, les 3 tables de reprise (anciens scores non vérifiés, journal) et rend à lr_board sa forme d'origine.
# Les groupes repris et leurs membres RESTENT (ce sont des groupes ordinaires). Refuse l'ancienne base. Sans « OUI » : rien n'est fait.
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; . "$D/transfert/pg.sh"
garde nouvelle NOUVELLE_DB_URL
[ "${1:-}" = OUI ] || { echo "REFUS : confirmation manquante (ajouter OUI). Rien n'a été modifié."; exit 1; }
echo "Base cible : $(ident NOUVELLE_DB_URL)"
pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -o /dev/null -f - < "$D/retour-arriere/6-recuperation.sql" || { echo "ÉCHEC : retour arrière annulé."; exit 1; }
bil=$(pgq NOUVELLE_DB_URL -X -tA -F'|' -f - < "$D/verifications/apres-4.8.sql" 2>/dev/null | sed -n 's/^BILAN|.*|\([tf]\)$/\1/p')
[ "$bil" = t ] && echo "RÉCUPÉRATION RETIRÉE : structure 4.8 intacte (BILAN true)." || { echo "ÉCHEC : apres-4.8.sql → BILAN false."; exit 1; }
