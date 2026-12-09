#!/bin/bash
# Tests SQL sur un PostgreSQL jetable (image Docker locale), sans toucher à Supabase. Usage : bash supabase/tests/run.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
NAME="lumarush-sqltest-$$"
docker run -d --rm --name "$NAME" -e POSTGRES_PASSWORD=test postgres:17-alpine >/dev/null
trap 'docker rm -f "$NAME" >/dev/null 2>&1' EXIT
for _ in $(seq 1 60); do docker exec "$NAME" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; perl -e 'select(undef,undef,undef,0.5)'; done
cat "$DIR/tests/stub_supabase.sql" "$DIR"/migrations/*.sql "$DIR/tests/rls_test.sql" "$DIR/tests/signalements_test.sql" "$DIR/tests/general_coop_test.sql" "$DIR/tests/parties_longues_test.sql" "$DIR/tests/avatar_test.sql" "$DIR/tests/recuperation_test.sql" \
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
  "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql" "$M/20261209000000_avatar_luckenson.sql" "$M/20261210000000_recuperation.sql" "$DIR/tests/rls_test.sql" "$DIR/tests/signalements_test.sql" "$DIR/tests/general_coop_test.sql" "$DIR/tests/parties_longues_test.sql" "$DIR/tests/avatar_test.sql" "$DIR/tests/recuperation_test.sql" \
  | sed '/^create role/d' | docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d conseille -v ON_ERROR_STOP=1 -q -o /dev/null 2>&1 | sed -n '/ERROR/p;/ECHEC/p'
echo "Ordre conseillé (général, parties longues, salles, signalements) + tous les tests : OK"
# Répétition de la mise en production : base « comme la prod » (classement privé + données), vérification préalable,
# 4 migrations dans l'ordre conseillé, contrôle après, puis retour arrière complet : schéma et données identiques au départ.
docker exec "$NAME" psql -h 127.0.0.1 -U postgres -q -c 'create database repetition' >/dev/null
P() { docker exec -i "$NAME" psql -h 127.0.0.1 -U postgres -d repetition -v ON_ERROR_STOP=1 -q "$@"; }
bilan() { P -tA -F'|' < "$1" | sed -n 's/^BILAN|.*|\([tf]\)$/\1/p'; }
{ sed '/^create role/d' "$DIR/tests/stub_supabase.sql"; cat "$M/20261126000000_classement_prive.sql"; } | P -o /dev/null
P -o /dev/null -c "insert into auth.users select ('00000000-0000-0000-0002-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 30) i;
  insert into luma.players(user_id, name, avatar) select id, 'Prod' || right(id::text, 3), 'luma' from auth.users where id::text like '00000000-0000-0000-0002-%';
  insert into luma.scores(user_id, mode, score, dist, wave, kills) select user_id, 'battle', 1000, 0, 12, 40 from luma.players;
  alter table auth.users add column if not exists is_anonymous boolean not null default true, add column if not exists created_at timestamptz not null default now();
  insert into auth.users(id, created_at) values ('00000000-0000-0000-0003-000000000001', '2026-11-26'), ('00000000-0000-0000-0003-000000000002', '2026-11-26'), ('00000000-0000-0000-0003-000000000003', '2026-12-05');
  insert into luma.players(user_id, name, avatar) values ('00000000-0000-0000-0003-000000000001', 'Test Alice', 'luma'), ('00000000-0000-0000-0003-000000000002', 'Test Bob', 'kael'), ('00000000-0000-0000-0003-000000000003', 'Test Dan', 'nova');
  insert into luma.scores(user_id, mode, score, dist, wave, kills) select user_id, 'battle', 900, 0, 9, 30 from luma.players where name like 'Test %';"
V="$DIR/verifications"; R="$DIR/retour-arriere"; TMPD=$(mktemp -d)
[ "$(bilan "$V/avant-4.8.sql")" = t ] || { echo "ECHEC : vérification préalable sur une base comme la prod"; P < "$V/avant-4.8.sql"; exit 1; }
dump() { docker exec "$NAME" pg_dump -h 127.0.0.1 -U postgres -d repetition -s -n luma -n public | grep -Ev '^(--|\\(un)?restrict )' | sed '/^$/d'; } # \restrict : jeton aléatoire de pg_dump
data() { P -tA -c "select count(*), sum(score), sum(wave) from luma.scores; select count(*) from luma.players;"; }
dump > "$TMPD/avant.sql"; D0=$(data)
cat "$M/20261201000000_classement_general.sql" "$M/20261201000200_battle_parties_longues.sql" "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql" | P -o /dev/null
[ "$(bilan "$V/avant-4.8.sql")" = f ] || { echo "ECHEC : la vérification préalable ne voit pas les migrations déjà appliquées"; exit 1; }
[ "$(bilan "$V/apres-4.8.sql")" = t ] || { echo "ECHEC : contrôle après migrations"; P < "$V/apres-4.8.sql"; exit 1; }
[ "$(data)" = "$D0" ] || { echo "ECHEC : données modifiées par les migrations"; exit 1; }
P -o /dev/null < "$DIR/production/masquer-comptes-de-test.sql"
[ "$(P -tA -c "select string_agg(p.name, ',' order by p.name) from luma.world_opt o join luma.players p using (user_id) where o.hidden")" = "Test Alice,Test Bob" ] \
  || { echo "ECHEC : masquage des comptes de test (seuls les comptes de test du 26/11 doivent être masqués)"; exit 1; }
P -o /dev/null -c "delete from luma.world_opt"
cat "$R/4-signalements.sql" "$R/3-salles-coop.sql" "$R/2-battle-parties-longues.sql" "$R/1-classement-general.sql" | P -o /dev/null 2>&1 | grep -v NOTICE || true
[ "$(bilan "$V/avant-4.8.sql")" = t ] || { echo "ECHEC : retour arrière incomplet"; P < "$V/avant-4.8.sql"; exit 1; }
[ "$(data)" = "$D0" ] || { echo "ECHEC : données modifiées par le retour arrière"; exit 1; }
dump > "$TMPD/apres.sql"; diff "$TMPD/avant.sql" "$TMPD/apres.sql" > "$TMPD/schema.diff" || { echo "ECHEC : schéma différent après retour arrière"; head -30 "$TMPD/schema.diff"; exit 1; }
echo "Répétition de la mise en production : vérification préalable, 4 migrations, contrôle après, retour arrière (schéma et données identiques) : OK"
echo "Tests SQL : SUCCÈS"
