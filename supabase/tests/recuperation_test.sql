-- Récupération progressive (migration 20261210000000) : groupes repris par code, sans doublon ; scores anciens à part, non vérifiés.
reset role;
insert into auth.users values ('00000000-0000-0000-0000-000000000006'), ('00000000-0000-0000-0000-000000000007'), ('00000000-0000-0000-0000-000000000008'), ('00000000-0000-0000-0000-000000000009');
-- Un groupe NORMAL de la nouvelle base, pour vérifier qu'on ne s'y rattache jamais par erreur.
set role authenticated; select t_as('9'); select lr_set_profile('Neuf', 'luma');
insert into public.t_vars select 'gneuf', lr_create_group('Groupe neuf');
reset role; insert into public.t_vars select 'codeneuf', code from luma.groups where id = (select v from public.t_vars where k = 'gneuf')::uuid;

-- 6 : simple membre de l'ancien groupe A, revient le premier → groupe recréé avec le MÊME code, il en est créateur provisoire.
set role authenticated; select t_as('6'); select lr_set_profile('Six', 'kael');
insert into public.t_vars select 'r6', lr_recover('10000000-0000-0000-0000-0000000000a6',
  '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Les anciens","code":"ABCDEFGHJK","owner":false},
    {"old_id":"20000000-0000-0000-0000-00000000000b","name":"Bande B","code":"BBBBBBBBBB","owner":false}]',
  '{"run":{"score":5000,"dist":700},"battle":{"score":9000,"wave":14,"kills":120}}')::text;
select t_ok((select v from public.t_vars where k = 'r6')::json->'groups'->0->>'status' = 'recree', 'groupe A recréé');
select t_ok((select v from public.t_vars where k = 'r6')::json->'groups'->0->>'code' = 'ABCDEFGHJK', 'même code conservé');
select t_ok(((select v from public.t_vars where k = 'r6')::json->>'scores')::int = 2 and not ((select v from public.t_vars where k = 'r6')::json->>'verifies')::boolean, '2 anciens scores repris, non vérifiés');
-- Relance : aucun doublon.
select t_ok((lr_recover('10000000-0000-0000-0000-0000000000a6', '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Les anciens","code":"ABCDEFGHJK","owner":false}]', null)->'groups'->0->>'status') = 'deja', 'relance : déjà membre');
reset role;
select t_ok((select count(*) from luma.groups where code = 'ABCDEFGHJK') = 1 and (select count(*) from luma.legacy_groups) = 2, 'un seul groupe A, deux groupes repris');
select t_ok((select count(*) from luma.scores where user_id = '00000000-0000-0000-0000-000000000006') = 0, 'aucun score ancien dans les scores validés');

-- 7 : créateur déclaré du groupe A, revient ensuite → rejoint et reprend la main (une seule fois).
set role authenticated; select t_as('7'); select lr_set_profile('Sept', 'nova');
insert into public.t_vars select 'r7', lr_recover('10000000-0000-0000-0000-0000000000a7',
  '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Nom modifié","code":"abcde-fghjk","owner":true}]', '{"run":{"score":7000,"dist":900}}')::text;
select t_ok((select v from public.t_vars where k = 'r7')::json->'groups'->0->>'status' = 'rejoint_createur', 'le créateur revient et reprend la main');
reset role;
select t_ok((select owner from luma.groups where code = 'ABCDEFGHJK') = '00000000-0000-0000-0000-000000000007', 'créateur = 7');
select t_ok((select name from luma.groups where code = 'ABCDEFGHJK') = 'Les anciens', 'nom du premier retour gardé');

-- 8 : connaît l'identifiant du groupe A mais PAS son code → refusé (compté comme mauvais code) ; prétend aussi être créateur.
set role authenticated; select t_as('8'); select lr_set_profile('Huit', 'volt');
select t_ok(lr_recover('10000000-0000-0000-0000-0000000000a8', '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Les anciens","code":"ZZZZZZZZZZ","owner":true}]', null)->'groups'->0->>'status' = 'refuse', 'mauvais code refusé');
-- … essaie de se rattacher au groupe NEUF via son code : un nouveau groupe est créé, jamais de rattachement à un groupe étranger.
select t_ok(lr_recover('10000000-0000-0000-0000-0000000000a8', json_build_array(json_build_object('old_id', '20000000-0000-0000-0000-00000000000c', 'name', 'Pirate', 'code', (select v from public.t_vars where k = 'codeneuf'), 'owner', true)), null)->'groups'->0->>'status' = 'nouveau_code', 'code déjà pris : nouveau groupe, nouveau code');
reset role;
select t_ok(not exists (select 1 from luma.members where group_id = (select v from public.t_vars where k = 'gneuf')::uuid and user_id = '00000000-0000-0000-0000-000000000008'), 'pas d’accès au groupe neuf');
select t_ok((select owner from luma.groups where code = 'ABCDEFGHJK') = '00000000-0000-0000-0000-000000000007', 'créateur inchangé après la fausse déclaration');
-- 8 réutilise l'ANCIENNE identité de 6 : ses scores ne sont pas repris une seconde fois.
set role authenticated; select t_as('8');
select t_ok((lr_recover('10000000-0000-0000-0000-0000000000a6', null, '{"run":{"score":999999,"dist":1}}')->>'scores_refuses')::boolean, 'ancienne identité déjà reprise : scores refusés');
reset role;
select t_ok(not exists (select 1 from luma.legacy_scores where user_id = '00000000-0000-0000-0000-000000000008'), 'aucun score volé');

reset role; insert into public.t_vars select 'gA', id from luma.groups where code = 'ABCDEFGHJK';
-- Classement : l'ancien score apparaît séparément (« ancien »), le classement validé est inchangé.
set role authenticated; select t_as('7');
select t_ok((select (x->'ancien'->'run'->>'score')::int from json_array_elements(lr_board((select v from public.t_vars where k = 'gA')::uuid)) x where x->>'name' = 'Six') = 5000
  and (select x->'run' from json_array_elements(lr_board((select v from public.t_vars where k = 'gA')::uuid)) x where x->>'name' = 'Six')::text = 'null', 'ancien score visible à part');
-- Sécurité : aucune lecture directe des tables de reprise ; visiteurs refusés ; un non-membre ne voit rien.
select t_denied('select * from luma.legacy_scores', 'permission denied');
select t_denied('select * from luma.recoveries', 'permission denied');
set role authenticated; select t_as('9');
select t_denied($$select public.lr_board((select v from public.t_vars where k = 'gA')::uuid)$$, 'pas_membre');
select t_denied($$select public.lr_board('00000000-0000-0000-0000-000000000000')$$, 'pas_membre');
set role anon; select t_as('');
select t_denied($$select public.lr_recover('10000000-0000-0000-0000-000000000000', null, null)$$, 'permission denied');
-- Limites : 11 groupes refusés en bloc ; trop d'essais après 8 mauvais codes.
set role authenticated; select t_as('8');
select t_denied($$select public.lr_recover('10000000-0000-0000-0000-0000000000a8', (select json_agg(json_build_object('old_id', gen_random_uuid(), 'name', 'Groupe ' || i, 'code', 'CCCCCCCCC' || i, 'owner', false)) from generate_series(2, 9) i cross join generate_series(1, 2) j), null)$$, 'donnees_invalides');
do $$ begin for i in 1..8 loop perform public.lr_recover('10000000-0000-0000-0000-0000000000a8', '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Les anciens","code":"YYYYYYYYYY","owner":false}]', null); end loop; end $$;
select t_ok(lr_recover('10000000-0000-0000-0000-0000000000a8', '[{"old_id":"20000000-0000-0000-0000-00000000000a","name":"Les anciens","code":"ABCDEFGHJK","owner":false}]', null)->'groups'->0->>'status' = 'trop_d_essais', 'essais limités même avec le bon code');
reset role;
select 'TOUS LES TESTS SQL REUSSIS (récupération progressive)';
