#!/bin/bash
# Tests SQL sur un PostgreSQL jetable (image Docker locale), sans toucher à Supabase. Usage : bash supabase/tests/run.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
NAME="lumarush-sqltest-$$"
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=test postgres:17-alpine >/dev/null
trap 'docker rm -f "$NAME" >/dev/null 2>&1' EXIT
for _ in $(seq 1 60); do docker exec "$NAME" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; perl -e 'select(undef,undef,undef,0.5)'; done
cat "$DIR/tests/stub_supabase.sql" "$DIR"/migrations/*.sql "$DIR/tests/rls_test.sql" "$DIR/tests/signalements_test.sql" "$DIR/tests/general_coop_test.sql" \
  | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n 's/.*NOTICE:  //p;/ERROR/p;/REUSSIS/p'
# Ordre de la production : classement privé, puis classement mondial seul, puis (plus tard) les signalements.
docker exec "$NAME" psql -h 127.0.0.1 -U postgres -q -c 'create database seul' >/dev/null
{ sed '/^create role/d' "$DIR/tests/stub_supabase.sql"; cat "$DIR/migrations/20261126000000_classement_prive.sql" "$DIR/migrations/20261201000000_classement_general.sql" "$DIR/tests/mondial_seul_test.sql" "$DIR/migrations/20261130000000_signalements.sql"; } \
  | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d seul -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n '/ERROR/p'
echo "Classement mondial appliqué seul, puis signalements : OK"
echo "Tests SQL : SUCCÈS"
