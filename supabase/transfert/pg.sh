#!/bin/bash
# Outils PostgreSQL via Docker (postgres:17-alpine), sans rien installer. L'adresse de la base est passée par variable
# d'environnement au conteneur : jamais en argument visible, jamais affichée. Usage : source pg.sh ; pgq URL_VAR [args psql…]
PG_IMAGE="${PG_IMAGE:-postgres:17-alpine}"
_pg() { local var="$1" tool="$2"; shift 2; [ -n "${!var:-}" ] || { echo "Variable $var absente" >&2; return 2; }
  docker run --rm -i ${PG_NET:+--network "$PG_NET"} -e "DBURL=${!var}" -e PGOPTIONS="${PGOPTIONS:-}" "$PG_IMAGE" sh -c "$tool \"\$DBURL\" \"\$@\"" _ "$@"; }
pgq() { _pg "$1" psql "${@:2}"; }      # psql
pgd() { _pg "$1" pg_dump "${@:2}"; }   # pg_dump (lecture seule par nature)
hote() { [ -n "${!1:-}" ] && echo "${!1}" | sed -E 's#^[a-z]+://[^@]*@##; s#[:/?].*##'; } # nom d'hôte seulement, sans identifiants
