#!/bin/bash
# Outils PostgreSQL via Docker (postgres:17-alpine), sans rien installer. L'adresse de la base est passée par variable
# d'environnement au conteneur : jamais en argument visible, jamais affichée. Usage : source pg.sh ; pgq URL_VAR [args psql…]
PG_IMAGE="${PG_IMAGE:-postgres:17-alpine}"
# Les deux projets du jeu (Project Reference). Jamais l'un pour l'autre : voir garde().
ANCIENNE_REF=whnqusvoeplokkhnrihn
NOUVELLE_REF=zfhjrlhabdfbhwmaafjx
_pg() { local var="$1" tool="$2"; shift 2; [ -n "${!var:-}" ] || { echo "Variable $var absente" >&2; return 2; }
  docker run --rm -i ${PG_NET:+--network "$PG_NET"} -e "DBURL=${!var}" -e PGOPTIONS="${PGOPTIONS:-}" "$PG_IMAGE" sh -c "$tool \"\$DBURL\" \"\$@\"" _ "$@"; }
pgq() { _pg "$1" psql "${@:2}"; }      # psql
pgd() { _pg "$1" pg_dump "${@:2}"; }   # pg_dump (lecture seule par nature)
hote() { [ -n "${!1:-}" ] && echo "${!1}" | sed -E 's#^[a-z]+://[^@]*@##; s#[:/?].*##'; } # nom d'hôte seulement, sans identifiants
# Identité d'une base, sans secret : la Project Reference Supabase (utilisateur « postgres.<ref> » du pooler ou hôte « db.<ref>.supabase.co »),
# sinon hôte:port/base (bases locales de test). Deux projets d'une même région partagent l'hôte du pooler : seule la référence les distingue.
ident() {
  local u="${!1:-}" r
  r=$(echo "$u" | sed -nE 's#^[a-z]+://postgres\.([a-z0-9]{20})[:@].*#\1#p'); [ -n "$r" ] && { echo "$r"; return; }
  r=$(echo "$u" | sed -nE 's#^[a-z]+://[^@]*@db\.([a-z0-9]{20})\.supabase\.co.*#\1#p'); [ -n "$r" ] && { echo "$r"; return; }
  echo "$u" | sed -E 's#^[a-z]+://[^@]*@##; s#\?.*##'
}
# garde ROLE VAR : refuse une adresse qui n'est pas la bonne base pour ce rôle (« ancienne » ou « nouvelle »).
garde() {
  local role="$1" id; id=$(ident "$2")
  [ -n "$id" ] || { echo "REFUS : adresse $2 absente ou illisible."; return 1; }
  case "$role:$id" in
    ancienne:$NOUVELLE_REF) echo "REFUS : $2 désigne la NOUVELLE base ($NOUVELLE_REF)."; return 1 ;;
    nouvelle:$ANCIENNE_REF) echo "REFUS : $2 désigne l'ANCIENNE base ($ANCIENNE_REF) : elle ne doit jamais être modifiée."; return 1 ;;
  esac
  if echo "${!2}" | grep -q 'supabase'; then
    local want; [ "$role" = ancienne ] && want=$ANCIENNE_REF || want=$NOUVELLE_REF
    [ "$id" = "$want" ] || { echo "REFUS : $2 désigne le projet « $id », pas $want."; return 1; }
  fi
}
