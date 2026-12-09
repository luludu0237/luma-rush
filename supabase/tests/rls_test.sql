-- Tests de sécurité et de fonctionnement (après stub_supabase.sql puis la migration). Toute assertion fausse arrête psql.
\set ON_ERROR_STOP on
set client_min_messages = notice;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'), ('00000000-0000-0000-0000-00000000000c'), ('00000000-0000-0000-0000-00000000000e');
create function public.t_as(p text) returns void language sql as $$ select set_config('request.jwt.claims', case when p = '' then '' else json_build_object('sub', '00000000-0000-0000-0000-00000000000' || p, 'user_metadata', json_build_object('role','owner','group','*'))::text end, false) $$;
-- Réussit seulement si la requête échoue avec le message attendu.
create function public.t_denied(sql text, expected text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then
    if sqlerrm not like '%' || expected || '%' then raise exception 'mauvaise erreur pour « % » : %', sql, sqlerrm; end if; return;
  end;
  raise exception 'AURAIT DU ECHOUER : %', sql;
end $$;
create function public.t_ok(cond boolean, label text) returns void language plpgsql as $$ begin if cond is not true then raise exception 'ECHEC : %', label; end if; raise notice 'ok  %', label; end $$;
grant execute on function public.t_as(text), public.t_denied(text, text), public.t_ok(boolean, text) to anon, authenticated;
create table public.t_vars (k text primary key, v text);  grant all on public.t_vars to authenticated;

-- Structure : RLS partout, aucun droit direct, aucune fonction ouverte aux visiteurs.
select t_ok((select count(*) = case when to_regclass('luma.recoveries') is null then 11 else 14 end and bool_and(relrowsecurity) from pg_class c join pg_namespace n on n.oid = relnamespace where nspname = 'luma' and relkind = 'r'), 'RLS actif sur toutes les tables (11, ou 14 avec la récupération)');
select t_ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = relnamespace where nspname = 'luma' and relkind = 'r' and (has_table_privilege('authenticated', c.oid, 'select,insert,update,delete') or has_table_privilege('anon', c.oid, 'select,insert,update,delete'))), 'aucun droit direct sur les tables');
select t_ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = pronamespace where nspname = 'public' and proname like 'lr\_%' and has_function_privilege('anon', p.oid, 'execute')), 'aucune fonction du jeu accessible sans connexion');
select t_ok((select count(*) = case when to_regprocedure('public.lr_recover(uuid,json,json)') is null then 23 else 24 end and bool_and(prosecdef and proconfig::text like '%search_path=%') from pg_proc p join pg_namespace n on n.oid = pronamespace where nspname = 'public' and proname like 'lr\_%'), '23 fonctions (24 avec la récupération), search_path figé');

set role anon;
select t_denied('select public.lr_my_groups()', 'permission denied');
select t_denied('select * from luma.scores', 'permission denied');
reset role; set role authenticated;
select t_as('');
select t_denied('select public.lr_set_profile(''Anonyme'', ''luma'')', 'non_connecte');

-- Profils
select t_as('a'); select lr_set_profile('Alice', 'striker');
select t_denied('select public.lr_set_profile(''<b>x</b>'', ''luma'')', 'profil_invalide');
select t_denied('select public.lr_set_profile(''Alice'', ''photo.png'')', 'profil_invalide');
select t_as('b'); select lr_set_profile('Bob_é', 'nova');
select t_as('c'); select lr_set_profile('Chloé', 'kael');
select t_as('e'); select t_denied('select public.lr_create_group(''Sans profil'')', 'profil_manquant');
select lr_set_profile('Eve', 'luma');

-- Groupe et invitation
select t_as('a'); insert into t_vars select 'g', lr_create_group('Les failles');
insert into t_vars select 'code', lr_my_groups()->0->>'code';
select t_ok((select v ~ '^[A-HJ-NP-Z2-9]{10}$' from t_vars where k = 'code'), 'code d’invitation de 10 caractères');
select t_as('b'); select t_ok((lr_join_group((select lower(substr(v,1,5) || '-' || substr(v,6)) from t_vars where k = 'code'))->>'id') = (select v from t_vars where k = 'g'), 'Bob rejoint (minuscules et tiret acceptés)');
select t_ok(lr_join_group((select v from t_vars where k = 'code'))->>'id' is not null and (lr_my_groups()->0->>'members')::int = 2, 'rejoindre deux fois ne crée pas de doublon');
select t_ok((lr_my_groups()->0->>'owner')::boolean is false, 'Bob n’est pas créateur, malgré ses métadonnées');

-- Lecture réservée aux membres
select t_as('e');
select t_ok(lr_my_groups()::text = '[]', 'Eve ne voit aucun groupe');
select t_denied(format('select public.lr_board(%L)', (select v from t_vars where k = 'g')), 'pas_membre');
select t_denied(format('select public.lr_new_code(%L)', (select v from t_vars where k = 'g')), 'interdit');
select t_denied(format('select public.lr_remove_member(%L, %L)', (select v from t_vars where k = 'g'), '00000000-0000-0000-0000-00000000000b'), 'interdit');
select t_denied(format('select public.lr_leave_group(%L)', (select v from t_vars where k = 'g')), 'pas_membre');
select t_denied('select * from luma.groups', 'permission denied');
select t_denied('update luma.scores set score = 999999', 'permission denied');
select t_denied('insert into luma.members select id, auth.uid() from luma.groups', 'permission denied');
select t_denied('select luma.new_code()', 'permission denied');

-- Essais de codes limités à 8 par quart d'heure
do $$ begin for i in 1..8 loop perform t_ok(lr_join_group('ZZZZZZZZZZ')->>'error' = 'code_invalide', 'essai raté ' || i); end loop; end $$;
select t_ok(lr_join_group((select v from t_vars where k = 'code'))->>'error' = 'trop_d_essais', 'au 9e essai, même le bon code est refusé');

-- Scores : ticket à usage unique, durée mesurée par le serveur, séparation RUN / BATTLE
select t_as('a'); insert into t_vars select 'ta', lr_start_game('run');
select t_as('b'); select t_denied(format('select public.lr_submit_score(%L, 100, 10, 0, 0)', (select v from t_vars where k = 'ta')), 'ticket_invalide');
insert into t_vars select 'tb', lr_start_game('battle');
select t_denied('select public.lr_start_game(''autre'')', 'mode_invalide');
reset role; update luma.tickets set started_at = now() - interval '100 seconds'; set role authenticated;
select t_as('a'); select t_ok((lr_submit_score((select v::uuid from t_vars where k = 'ta'), 24000, 1800, 0, 0)->>'best')::boolean, 'score RUN plausible accepté');
select t_denied(format('select public.lr_submit_score(%L, 25000, 1800, 0, 0)', (select v from t_vars where k = 'ta')), 'ticket_deja_utilise');
insert into t_vars select 'ta2', lr_start_game('run');
select t_as('e'); insert into t_vars select 'tv', lr_start_game('run');
reset role; update luma.tickets set started_at = now() - interval '600 seconds' where not used and mode = 'run' and id = (select v::uuid from public.t_vars where k = 'tv'); set role authenticated;
select t_ok(lr_submit_score((select v::uuid from t_vars where k = 'tv'), 15000000, 10000, 0, 0)->>'error' is null, 'score d’un joueur très avancé (rang élevé) accepté');
select t_as('a');
select t_ok(lr_submit_score((select v::uuid from t_vars where k = 'ta2'), 49000000, 200000, 0, 0)->>'error' = 'score_refuse', 'score impossible refusé');
select t_denied(format('select public.lr_submit_score(%L, 10, 1, 0, 0)', (select v from t_vars where k = 'ta2')), 'ticket_deja_utilise');
insert into t_vars select 'ta3', lr_start_game('run');
reset role; update luma.tickets set started_at = now() - interval '100 seconds' where not used; set role authenticated;
select t_ok((lr_submit_score((select v::uuid from t_vars where k = 'ta3'), 9000, 700, 0, 0)->>'best')::boolean is false, 'un moins bon score ne remplace pas le record');
select t_as('b'); select t_ok((lr_submit_score((select v::uuid from t_vars where k = 'tb'), 15000, 0, 7, 60)->>'best')::boolean, 'score BATTLE accepté');
insert into t_vars select 'tb2', lr_start_game('battle');
select t_ok(lr_submit_score((select v::uuid from t_vars where k = 'tb2'), 100, 0, 400, 1)->>'error' = 'score_refuse', 'vague impossible refusée');
insert into t_vars select 'tn', lr_start_game('run');
select t_ok(lr_submit_score((select v::uuid from t_vars where k = 'tn'), -5, 0, 0, 0)->>'error' = 'score_refuse', 'valeurs négatives refusées');

create temp table board as select r from json_array_elements(lr_board((select v::uuid from t_vars where k = 'g'))) r;
select t_ok((select count(*) = 2 from board), 'le classement contient les 2 membres');
select t_ok((select r->'run'->>'score' = '24000' and r->>'avatar' = 'striker' and r->'battle'->>'score' is null from board where r->>'name' = 'Alice'), 'Alice : RUN seulement, avatar correct');
select t_ok((select r->'battle'->>'wave' = '7' and r->'run'->>'score' is null and (r->>'me')::boolean from board where r->>'name' = 'Bob_é'), 'Bob : BATTLE seulement, reconnu comme « moi »');

-- Membres : retrait réservé au créateur, nouveau code, départ et transmission
select t_denied(format('select public.lr_remove_member(%L, %L)', (select v from t_vars where k = 'g'), '00000000-0000-0000-0000-00000000000a'), 'interdit');
select t_as('c'); select t_ok(lr_join_group((select v from t_vars where k = 'code'))->>'id' is not null, 'Chloé rejoint');
select t_as('a'); select lr_remove_member((select v::uuid from t_vars where k = 'g'), '00000000-0000-0000-0000-00000000000c');
select t_as('c'); select t_denied(format('select public.lr_board(%L)', (select v from t_vars where k = 'g')), 'pas_membre');
select t_ok(lr_join_group((select v from t_vars where k = 'code'))->>'error' = 'code_invalide', 'après retrait, l’ancien code ne marche plus');
select t_as('a'); select lr_leave_group((select v::uuid from t_vars where k = 'g'));
select t_denied(format('select public.lr_board(%L)', (select v from t_vars where k = 'g')), 'pas_membre');
select t_as('b'); select t_ok((lr_my_groups()->0->>'owner')::boolean, 'le créateur parti, Bob reprend le groupe');
select lr_leave_group((select v::uuid from t_vars where k = 'g'));
reset role; select t_ok((select count(*) = 0 from luma.groups), 'groupe vide supprimé');
select t_ok((select count(*) = 3 from luma.scores), 'les scores des joueurs sont conservés');
select 'TOUS LES TESTS SQL REUSSIS';
