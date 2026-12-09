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
AUTH="alter table auth.users add column is_anonymous boolean not null default true, add column created_at timestamptz not null default now(), add column encrypted_password text,
  add column email_confirmed_at timestamptz, add column phone_confirmed_at timestamptz,
  add column confirmed_at timestamptz generated always as (least(email_confirmed_at, phone_confirmed_at)) stored; -- colonnes générées comme sur Supabase
create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, provider text not null,
  identity_data jsonb not null default '{}', email text generated always as (lower(identity_data->>'email')) stored);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table auth.refresh_tokens (id bigserial primary key, token text unique, user_id uuid references auth.users(id) on delete cascade, session_id uuid references auth.sessions(id) on delete cascade, revoked boolean not null default false);"
# Ancienne : prod imitée (toutes les migrations). Nouvelle : vierge comme zfhjrlhabdfbhwmaafjx, préparée plus bas par 00-preparer-nouvelle.sh.
{ cat "$DIR/tests/stub_supabase.sql"; echo "$AUTH"; cat "$M/20261126000000_classement_prive.sql" "$M/20261201000000_classement_general.sql" \
    "$M/20261201000200_battle_parties_longues.sql" "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql" "$M/20261209000000_avatar_luckenson.sql"; } | Q "$A" -o /dev/null 2>/dev/null
{ cat "$DIR/tests/stub_supabase.sql"; echo "$AUTH"; } | Q "$B" -o /dev/null 2>/dev/null
# Données de l'ancienne base : 40 joueurs invités (sessions et jetons), 1 compte avec mot de passe (empreinte), groupes, scores,
# tickets, classement mondial, propriétaire, signalements (notification déjà « demandée »), une salle coop.
Q "$A" -o /dev/null <<'SQL'
insert into auth.users(id, created_at) select ('00000000-0000-0000-0005-' || lpad(i::text, 12, '0'))::uuid, now() - (i || ' days')::interval from generate_series(1, 40) i;
insert into auth.users(id, is_anonymous, encrypted_password) values ('00000000-0000-0000-0006-000000000001', false, '$2a$10$empreinte.bcrypt.de.test.jamais.un.vrai.mot.de.passe.');
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0006-000000000001';
insert into auth.identities(user_id, provider, identity_data) values ('00000000-0000-0000-0006-000000000001', 'email', '{"email":"Test@Exemple.fr"}');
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
insert into luma.coop_msgs(code, to_user, type) select 'ABCDE', '00000000-0000-0000-0005-000000000001', 'arrivee' from generate_series(1, 4);
SQL
U() { echo "postgresql://postgres:t@$1:5432/postgres"; }
export PG_NET="$NET"
echo "0. Garde-fous d'identité (Project Reference, sans connexion)"
( . "$T/pg.sh"
  X='postgresql://postgres.whnqusvoeplokkhnrihn:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres'; Y='postgresql://postgres.zfhjrlhabdfbhwmaafjx:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres'
  Z='postgresql://postgres:x@db.zfhjrlhabdfbhwmaafjx.supabase.co:5432/postgres'
  [ "$(ident X)" = whnqusvoeplokkhnrihn ] && [ "$(ident Y)" = zfhjrlhabdfbhwmaafjx ] && [ "$(ident Z)" = zfhjrlhabdfbhwmaafjx ] || { echo "ECHEC ident"; exit 1; }
  NOUVELLE_DB_URL=$X; garde nouvelle NOUVELLE_DB_URL >/dev/null && { echo "ECHEC : ancienne acceptée comme nouvelle"; exit 1; }
  ANCIENNE_DB_URL=$Y; garde ancienne ANCIENNE_DB_URL >/dev/null && { echo "ECHEC : nouvelle acceptée comme ancienne"; exit 1; }
  NOUVELLE_DB_URL=$Y; garde nouvelle NOUVELLE_DB_URL >/dev/null || { echo "ECHEC : bonne base refusée"; exit 1; }
  W='postgresql://postgres.abcdefghijklmnopqrst:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres'; NOUVELLE_DB_URL=$W; garde nouvelle NOUVELLE_DB_URL >/dev/null && { echo "ECHEC : projet inconnu accepté"; exit 1; }
  exit 0 ) || exit 1
grep -q "REFUS : NOUVELLE_DB_URL désigne l'ANCIENNE" <<<"$(NOUVELLE_DB_URL='postgresql://postgres.whnqusvoeplokkhnrihn:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres' bash "$T/00-preparer-nouvelle.sh" 2>&1 || true)" || { echo "ECHEC : 00 sur l'ancienne non refusé"; exit 1; }
echo "   OK : même hôte de pooler mais projets distingués ; l'ancienne refusée comme cible d'écriture ; projet inconnu refusé"
echo "0 bis. Préparation de la nouvelle base vierge (6 migrations), puis relance idempotente"
NOUVELLE_DB_URL=$(U "$B") bash "$T/00-preparer-nouvelle.sh" | tail -1 | grep -q 'NOUVELLE BASE PRÊTE' || { echo "ECHEC : préparation"; exit 1; }
NOUVELLE_DB_URL=$(U "$B") bash "$T/00-preparer-nouvelle.sh" | tail -1 | grep -q 'DÉJÀ PRÊTE' || { echo "ECHEC : relance de la préparation"; exit 1; }
echo "   OK : BILAN true, relance sans effet"
echo "1. Export (lecture seule) de l'ancienne base"
ANCIENNE_DB_URL=$(U "$A") bash "$T/01-exporter-ancienne.sh" "$OUT/export" >/dev/null
[ "$(stat -f '%Lp' "$OUT/export/auth.sql")" = 600 ] || { echo "ECHEC : auth.sql lisible par d'autres"; exit 1; }
grep -q '0000-0006-000000000001' "$OUT/export/auth.sql" || { echo "ECHEC : comptes Auth absents de l'export"; exit 1; }
echo "   OK : export complet, auth.sql protégé (600)"
echo "2. Garde-fou : même base refusée"
if grep -q 'REFUS : ancienne et nouvelle adresse' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$A") bash "$T/02-importer-nouvelle.sh" "$OUT/export" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC"; exit 1; fi
echo "3. Garde-fou : export altéré refusé"
cp -R "$OUT/export" "$OUT/altere"; echo "-- modifié" >> "$OUT/altere/donnees-luma.sql"
if grep -q 'REFUS : export altéré' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/altere" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC"; exit 1; fi
echo "4. Import dans la nouvelle base"
ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" | tail -1 | grep -q 'TRANSFERT VÉRIFIÉ' || { echo "ECHEC : import"; exit 1; }
echo "   OK : mêmes lignes et mêmes empreintes MD5 pour les 12 tables"
R=$(Q "$B" -A -t -c "select (select count(*) from luma.reports where notif = 'demandee') || '|' || (select count(*) from auth.refresh_tokens) || '|' || (select string_agg(m.user_id::text, ',' order by m.user_id) = (select string_agg(user_id::text, ',' order by user_id) from luma.members) from luma.members m join auth.users u on u.id = m.user_id)")
[ "$R" = "3|41|true" ] || { echo "ECHEC : contrôles après import ($R)"; exit 1; }
echo "   OK : notifications non renvoyées, 41 jetons de session conservés, membres reliés aux mêmes UUID"
R=$(Q "$B" -A -t -c "select (select encrypted_password from auth.users where not is_anonymous) = '\$2a\$10\$empreinte.bcrypt.de.test.jamais.un.vrai.mot.de.passe.' and (select email from auth.identities) = 'test@exemple.fr' and (select confirmed_at is not null from auth.users where not is_anonymous)")
[ "$R" = t ] || { echo "ECHEC : empreinte, identité ou colonne générée ($R)"; exit 1; }
grep -qv ' | 0$' "$OUT/export/relations-nouvelle.txt" && { echo "ECHEC : relations orphelines"; exit 1; }
Q "$B" -o /dev/null -c "insert into auth.refresh_tokens(token, user_id) values ('nouveau-apres-import', '00000000-0000-0000-0005-000000000001'); insert into luma.coop_msgs(code, to_user, type) values ('ABCDE', '00000000-0000-0000-0005-000000000001', 'arrivee'); delete from auth.refresh_tokens where token = 'nouveau-apres-import'; delete from luma.coop_msgs where id = (select max(id) from luma.coop_msgs);"
echo "   OK : empreinte de mot de passe identique (jamais en clair), identité et colonnes générées recalculées, 11 contrôles de relations à 0, séquences à jour"
echo "5. Idempotence : relancer l'import ne refait rien ; une base différente est refusée"
ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" | tail -1 | grep -q 'DÉJÀ IMPORTÉ' || { echo "ECHEC : relance"; exit 1; }
Q "$B" -o /dev/null -c "insert into auth.users(id) values ('00000000-0000-0000-0009-000000000001')"
if grep -q 'REFUS : la nouvelle base contient déjà' <<<"$(ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" 2>&1 || true)"; then echo "   OK"; else echo "ECHEC : base différente acceptée"; exit 1; fi
Q "$B" -o /dev/null -c "delete from auth.users where id = '00000000-0000-0000-0009-000000000001'"
echo "6. Le jeu fonctionne sur la nouvelle base avec les identités importées"
Q "$B" -o /dev/null -c "set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"00000000-0000-0000-0005-000000000007\"}', false);
  do \$\$ begin if (public.lr_world_board('battle')->'me'->>'wave')::int <> 12 then raise exception 'ECHEC : score du joueur 7 introuvable'; end if; end \$\$;"
echo "   OK : le joueur 7 retrouve sa vague 12 au classement mondial"
echo "7. Retour arrière de la nouvelle base (05), puis ré-import complet"
if grep -q 'REFUS : confirmation absente' <<<"$(NOUVELLE_DB_URL=$(U "$B") bash "$T/05-vider-nouvelle.sh" 2>&1 || true)"; then :; else echo "ECHEC : vidage sans confirmation"; exit 1; fi
CONFIRMER="VIDER-$(echo "$(U "$B")" | sed -E 's#^[a-z]+://[^@]*@##')" NOUVELLE_DB_URL=$(U "$B") bash "$T/05-vider-nouvelle.sh" >/dev/null
[ "$(Q "$B" -A -t -c 'select count(*) from auth.users')" = 0 ] || { echo "ECHEC : vidage"; exit 1; }
ANCIENNE_DB_URL=$(U "$A") NOUVELLE_DB_URL=$(U "$B") bash "$T/02-importer-nouvelle.sh" "$OUT/export" | tail -1 | grep -q 'TRANSFERT VÉRIFIÉ' || { echo "ECHEC : ré-import"; exit 1; }
echo "   OK : vidage refusé sans confirmation, base vidée avec, ré-import vérifié"
R=$(Q "$A" -A -F' | ' -t -f - < "$T/03-comparer.sql" | md5)
[ "$R" = "$(cat "$OUT/export/comptes.txt" | md5)" ] || { echo "ECHEC : l'ancienne base a changé"; exit 1; }
echo "8. OK : l'ancienne base est restée identique du début à la fin (empreintes des 12 tables)"
echo "9. Récupération progressive : refus de l'ancienne base, application, relance, retour arrière (sans OUI : refus), réapplication"
grep -q "REFUS : NOUVELLE_DB_URL désigne l'ANCIENNE" <<<"$(NOUVELLE_DB_URL='postgresql://postgres.whnqusvoeplokkhnrihn:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres' bash "$T/06-appliquer-recuperation.sh" 2>&1 || true)" || { echo "ECHEC : 06 sur l'ancienne"; exit 1; }
grep -q "REFUS : NOUVELLE_DB_URL désigne l'ANCIENNE" <<<"$(NOUVELLE_DB_URL='postgresql://postgres.whnqusvoeplokkhnrihn:x@aws-0-eu-west-1.pooler.supabase.com:5432/postgres' bash "$T/07-retirer-recuperation.sh" OUI 2>&1 || true)" || { echo "ECHEC : 07 sur l'ancienne"; exit 1; }
AV=$(Q "$B" -A -F' | ' -t -f - < "$T/03-comparer.sql" | md5)
NOUVELLE_DB_URL=$(U "$B") bash "$T/06-appliquer-recuperation.sh" | tail -1 | grep -q 'RÉCUPÉRATION EN PLACE' || { echo "ECHEC : application"; exit 1; }
NOUVELLE_DB_URL=$(U "$B") bash "$T/06-appliquer-recuperation.sh" | tail -1 | grep -q 'DÉJÀ EN PLACE' || { echo "ECHEC : relance"; exit 1; }
[ "$(Q "$B" -A -F' | ' -t -f - < "$T/03-comparer.sql" | md5)" = "$AV" ] || { echo "ECHEC : données importées modifiées par la migration"; exit 1; }
grep -q 'REFUS : confirmation manquante' <<<"$(NOUVELLE_DB_URL=$(U "$B") bash "$T/07-retirer-recuperation.sh" 2>&1 || true)" || { echo "ECHEC : retrait sans OUI"; exit 1; }
NOUVELLE_DB_URL=$(U "$B") bash "$T/07-retirer-recuperation.sh" OUI | tail -1 | grep -q 'RÉCUPÉRATION RETIRÉE' || { echo "ECHEC : retrait"; exit 1; }
[ "$(Q "$B" -A -F' | ' -t -f - < "$T/03-comparer.sql" | md5)" = "$AV" ] || { echo "ECHEC : données importées modifiées par le retour arrière"; exit 1; }
NOUVELLE_DB_URL=$(U "$B") bash "$T/06-appliquer-recuperation.sh" | tail -1 | grep -q 'RÉCUPÉRATION EN PLACE' || { echo "ECHEC : réapplication"; exit 1; }
echo "   OK : ancienne base refusée par 06 et 07 ; données importées identiques (empreintes) après application, relance, retour arrière et réapplication"
echo "Transfert ancienne → nouvelle base : SUCCÈS (local)"
