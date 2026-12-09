#!/bin/bash
# Luma Rush — RETOUR ARRIÈRE D'UN IMPORT : vide les données importées dans la NOUVELLE base (structure gardée). DESTRUCTIF.
# Ne s'exécute qu'avec CONFIRMER=VIDER-zfhjrlhabdfbhwmaafjx, et jamais sur l'ancienne base (garde + vérification du nom du projet).
# À utiliser seulement avec l'accord explicite du propriétaire, AVANT la bascule du jeu (après, de nouveaux joueurs seraient effacés).
# Usage : CONFIRMER=VIDER-zfhjrlhabdfbhwmaafjx NOUVELLE_DB_URL='…' bash 05-vider-nouvelle.sh
set -euo pipefail
. "$(dirname "$0")/pg.sh"
garde nouvelle NOUVELLE_DB_URL
want="VIDER-$(ident NOUVELLE_DB_URL)"
[ "${CONFIRMER:-}" = "$want" ] || { echo "REFUS : confirmation absente (CONFIRMER=$want)."; exit 1; }
pgq NOUVELLE_DB_URL -X -q -v ON_ERROR_STOP=1 -o /dev/null <<'SQL'
begin;
-- Ordre sûr : les suppressions dans auth.users emportent en cascade identités, sessions, jetons et toutes les données luma.
delete from luma.coop_msgs; delete from luma.coop_rooms; delete from luma.reports; delete from luma.owners; delete from luma.world_opt;
delete from luma.tickets; delete from luma.bad_codes; delete from luma.scores; delete from luma.members; delete from luma.groups; delete from luma.players;
delete from auth.refresh_tokens; delete from auth.sessions; delete from auth.identities; delete from auth.users;
commit;
SQL
echo "Nouvelle base vidée ($(ident NOUVELLE_DB_URL)) : structure 4.8 conservée, 0 compte. L'ancienne base n'a pas été touchée."
