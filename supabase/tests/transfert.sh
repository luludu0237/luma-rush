#!/bin/bash
# Test du TRANSFERT ancienne → nouvelle base, entièrement local (deux PostgreSQL jetables dans Docker, jamais Supabase).
# Usage : bash supabase/tests/transfert.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"; T="$DIR/transfert"; M="$DIR/migrations"
NET="lr-transfert-$$"; A="lr-ancienne-$$"; B="lr-nouvelle-$$"; OUT=$(mktemp -d)
cleanup() { docker rm -f "$A" "$B" >/dev/null 2>&1; docker network rm "$NET" >/dev/null 2>&1; rm -rf "$OUT"; }
trap cleanup EXIT
docker network create "$NET" >/dev/null
for c in "$A" "$B"; do docker run -d --rm --name "$c" --network "$NET" -e POSTGRES_PASSWORD=t postgres:17-alpine >/dev/null; done
for c in "$A" "$B"; do for _ in $(seq 1 60); do docker exec "$c" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done; done
Q() { docker exec -i "$1" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q -X "${@:2}"; }
# Imitation du schéma Auth de Supabase (colonnes utiles au jeu) + toutes les migrations, sur les deux bases.
AUTH="alter table auth.users add column is_anonymous boolean not null default true, add column created_at timestamptz not null default now(), add column encrypted_password text;
create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, provider text not null);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table auth.refresh_tokens (id bigserial primary key, token text unique, user_id uuid references auth.users(id) on delete cascade, session_id uuid references auth.sessions(id) on delete cascade, revoked boolean not null default false);"
for c in "$A" "$B"; do
  { cat "$DIR/tests/stub_supabase.sql"; echo "$AUTH"; cat "$M/20261126000000_classement_prive.sql" "$M/20261201000000_classement_general.sql" \
      "$M/20261201000200_battle_parties_longues.sql" "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql"; } | Q "$c" -o /dev/null 2>/dev/null
done
# Données de l'ancienne base : 40 joueurs invités (sessions et jetons), 1 compte avec mot de passe (empreinte), groupes, scores,
# tickets, classement mondial, propriétaire, signalements (notification déjà « demandée »), une salle coop.
Q "$A" -o /dev/null <<'SQL'
insert into auth.users(id, created_at) select ('00000000-0000-0000-0005-' || lpad(i::text, 12, '0'))::uuid, now() - (i || ' days')::interval from generate_series(1, 40) i;
insert into auth.users(id, is_anonymous, encrypted_password) values ('00000000-0000-0000-0006-000000000001', false, '$2a$10$empreinte.bcrypt.de.test.jamais.un.vrai.mot.de.passe.');
insert into auth.identities(user_id, provider) values ('00000000-0000-0000-0006-000000000001', 'email');
insert into auth.sessions(id, user_id) select gen_random_uuid(), id from auth.users;
insert into auth.refresh_tokens(token, user_id, session_id) select substr(md5(s.id::text), 1, 12), s.user_id, s.id from auth.sessions s;
insert into luma.players(user_id, name, avatar) select id, 'Joueur' || right(id::text, 2), (array['luma','kael','nova','volt'])[1 + (right(id::text, 2)::int % 4)] from auth.users where is_anonymous;
insert into luma.groups(id, name, code, owner) values ('00000000-0000-0000-0007-000000000001', 'Les amis', 'ABCDEFGHJK', '00000000-0000-0000-0005-000000000001');
insert into luma.members(group_id, user_id) select '00000000-0000-0000-0007-000000000001', user_id from luma.players limit 12;
insert into luma.scores(user_id, mode, score, dist, wave, kills) select user_id, 'battle', 1000 + right(user_id::text, 2)::int * 37, 0, 5 + right(user_id::text, 2)::int, 40 from luma.players;
insert into luma.scores(user_id, mode, score, dist, wave, kills) select user_id, 'run', 5000, 700, 0, 0 from luma.players limit 20;
insert into luma.tickets(user_id, mode) select user_id, 'battle' from luma.players limit 5;
insert into luma.world_opt(user_id, visible, hidden) values ('00000000-0000-0000-0005-000000000003', false, false), ('00000000-0000-0000-0005-000000000004', true, true);
insert into luma.owners values ('00000000-0000-0000-0006-000000000001');
alter table luma.reports disable trigger reports_notify;
insert into luma.reports(user_id, kind, mode, name, message, version, device, notif) select id, 'bug', 'battle', 'Joueur', 'Message ' || i, '4.8.0', 'test', 'demandee'
  from (select id, row_number() over () i from auth.users limit 3) u;
alter table luma.reports enable trigger reports_notify;
insert into luma.coop_rooms(code, host) values ('ABCDE', '00000000-0000-0000-0005-000000000001');
SQL
U() { echo "postgresql://postgres:t@$1:5432/postgres"; }
export PG_NET="$NET"
echo "1. Export (lecture seule) de l'ancienne base"
ANCIENNE_DB_URL=$(U "$A") bash "$T/01-exporter-ancienne.sh" "$OUT/export" >/dev/null
[ "$(stat -f '%Lp' "$OUT/export/auth.sql")" = 600 ] || { echo "ECHEC : auth.sql lisible par d'autres"; exit 1; }
grep -q '0000-0006-000000000001' "$OUT/export/auth.sql" || { echo "ECHEC : comptes Auth absents de l'export"; exit 1; }
echo "   OK : export complet, auth.sql protégé (600)"
echo "2. Garde-fou : même hôte refusé"
if grep -q 'REFUS : ancienne et nouvelle' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$A") bash "$T/02-importer-nouvelle.sh" "$OUT/export" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC"; exit 1; fi
echo "3. Garde-fou : export altéré refusé"
cp -R "$OUT/export" "$OUT/altere"; echo "-- modifié" >> "$OUT/altere/donnees-luma.sql"
if grep -q 'REFUS : export altéré' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/altere" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC"; exit 1; fi
echo "4. Import dans la nouvelle base"
ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" | tail -1 | grep -q 'TRANSFERT VÉRIFIÉ' || { echo "ECHEC : import"; exit 1; }
echo "   OK : mêmes lignes et mêmes empreintes MD5 pour les 12 tables"
R=$(Q "$B" -A -t -c "select (select count(*) from luma.reports where notif = 'demandee') || '|' || (select count(*) from auth.refresh_tokens) || '|' || (select string_agg(m.user_id::text, ',' order by m.user_id) = (select string_agg(user_id::text, ',' order by user_id) from luma.members) from luma.members m join auth.users u on u.id = m.user_id)")
[ "$R" = "3|41|true" ] || { echo "ECHEC : contrôles après import ($R)"; exit 1; }
echo "   OK : notifications non renvoyées, 41 jetons de session conservés, membres reliés aux mêmes UUID"
echo "5. Garde-fou : second import refusé (joueurs déjà présents)"
if grep -q 'REFUS : la nouvelle base contient déjà' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC"; exit 1; fi
echo "6. Le jeu fonctionne sur la nouvelle base avec les identités importées"
Q "$B" -o /dev/null -c "set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"00000000-0000-0000-0005-000000000007\"}', false);
  do \$\$ begin if (public.lr_world_board('battle')->'me'->>'wave')::int <> 12 then raise exception 'ECHEC : score du joueur 7 introuvable'; end if; end \$\$;"
echo "   OK : le joueur 7 retrouve sa vague 12 au classement mondial"
echo "Transfert ancienne → nouvelle base : SUCCÈS (local)"
