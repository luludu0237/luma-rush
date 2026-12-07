#!/bin/bash
# Tests SQL sur un PostgreSQL jetable (image Docker locale), sans toucher à Supabase. Usage : bash supabase/tests/run.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
NAME="lumarush-sqltest-$$"
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=test postgres:17-alpine >/dev/null
trap 'docker rm -f "$NAME" >/dev/null 2>&1' EXIT
for _ in $(seq 1 60); do docker exec "$NAME" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; perl -e 'select(undef,undef,undef,0.5)'; done
cat "$DIR/tests/stub_supabase.sql" "$DIR"/migrations/*.sql "$DIR/tests/rls_test.sql" "$DIR/tests/signalements_test.sql" "$DIR/tests/general_coop_test.sql" "$DIR/tests/parties_longues_test.sql" \
  | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n 's/.*NOTICE:  //p;/ERROR/p;/REUSSIS/p'
# Ordre de la production : classement privé, puis classement mondial seul, puis (plus tard) les signalements.
docker exec "$NAME" psql -h 127.0.0.1 -U postgres -q -c 'create database seul' >/dev/null
{ sed '/^create role/d' "$DIR/tests/stub_supabase.sql"; cat "$DIR/migrations/20261126000000_classement_prive.sql" "$DIR/migrations/20261201000000_classement_general.sql" "$DIR/tests/mondial_seul_test.sql" "$DIR/migrations/20261130000000_signalements.sql"; } \
  | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d seul -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n '/ERROR/p'
echo "Classement mondial appliqué seul, puis signalements : OK"
# Autre ordre possible en production : salles de coop d'abord, seules, puis parties longues, classement mondial et signalements.
docker exec "$NAME" psql -h 127.0.0.1 -U postgres -q -c 'create database ordre2' >/dev/null
{ sed '/^create role/d' "$DIR/tests/stub_supabase.sql"; cat "$DIR/migrations/20261126000000_classement_prive.sql" "$DIR/migrations/20261201000100_salles_coop.sql" "$DIR/migrations/20261201000200_battle_parties_longues.sql" "$DIR/migrations/20261201000000_classement_general.sql" "$DIR/migrations/20261130000000_signalements.sql"; } \
  | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d ordre2 -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n '/ERROR/p'
echo "Salles de coop seules, puis parties longues, classement mondial et signalements : OK"
# Ordre conseillé pour la production (supabase/README.md), avec TOUS les tests rejoués dessus.
docker exec "$NAME" psql -h 127.0.0.1 -U postgres -q -c 'create database conseille' >/dev/null
M="$DIR/migrations"
cat "$DIR/tests/stub_supabase.sql" "$M/20261126000000_classement_prive.sql" "$M/20261201000000_classement_general.sql" "$M/20261201000200_battle_parties_longues.sql" \
  "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql" "$DIR/tests/rls_test.sql" "$DIR/tests/signalements_test.sql" "$DIR/tests/general_coop_test.sql" "$DIR/tests/parties_longues_test.sql" \
  | sed '/^create role/d' | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d conseille -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n '/ERROR/p;/ECHEC/p'
echo "Ordre conseillé (général, parties longues, salles, signalements) + tous les tests : OK"
echo "Tests SQL : SUCCÈS"
