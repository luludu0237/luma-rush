-- Classement général et salles de coop en ligne (après rls_test.sql et signalements_test.sql : t_as, t_ok, t_denied, profils a, b, c, e ; e propriétaire).
reset role;
delete from luma.scores;
-- Scores déjà validés par le serveur (tickets, durée, bornes) : on les pose directement pour tester l'ordre.
insert into luma.scores(user_id, mode, score, dist, wave, kills, updated_at) values
  ('00000000-0000-0000-0000-00000000000a', 'battle', 900, 0, 12, 50, now()),
  ('00000000-0000-0000-0000-00000000000b', 'battle', 900, 0, 12, 40, now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000000c', 'battle', 100, 0, 20, 90, now()),
  ('00000000-0000-0000-0000-00000000000e', 'battle', 99999, 0, 99, 900, now()),
  ('00000000-0000-0000-0000-00000000000a', 'run', 5000, 300, 0, 0, now());
insert into auth.users values ('00000000-0000-0000-0000-00000000000d');

set role anon;
select t_denied('select public.lr_world_board(''battle'')', 'permission denied');
reset role; set role authenticated;
select t_as('a');
select t_ok((lr_world_board('battle')->>'visible')::boolean = true, 'inscrit par défaut');
select t_ok(json_array_length(lr_world_board('battle')->'rows') = 4, 'tous les joueurs avec un profil apparaissent par défaut');
select t_as('e'); select lr_world_optin(false); -- Eve se retire
select t_as('d'); select t_denied('select public.lr_world_optin(true)', 'profil_requis');
select t_as('a');
select t_ok((select string_agg(r->>'name' || ':' || (r->>'rank'), ',') from json_array_elements(lr_world_board('battle')->'rows') r) = 'Chloé:1,Bob_é:2,Alice:3', 'BATTLE : vague d’abord ; égalité départagée par l’ancienneté ; Eve (retirée) absente aussitôt');
select t_ok((lr_world_board('battle')->'me'->>'rank')::int = 3 and (lr_world_board('battle')->>'total')::int = 3, 'ma position et le total');
select t_ok((select bool_or((r->>'me')::boolean) from json_array_elements(lr_world_board('battle')->'rows') r), 'ma ligne est signalée');
select t_ok(json_array_length(lr_world_board('run')->'rows') = 1, 'RUN séparé du BATTLE');
select t_ok(json_array_length(lr_world_board('battle', 1)->'rows') = 0, 'page suivante vide');
select t_denied('select public.lr_world_board(''triche'')', 'mode_invalide');
select t_ok(not (lr_world_board('battle')::text like '%-0000-%'), 'aucun identifiant de joueur dans la réponse');
-- Modération : réservée au propriétaire.
select t_denied('select public.lr_world_hide(''00000000-0000-0000-0000-00000000000c'', true)', 'interdit');
select t_as('e'); select lr_world_hide('00000000-0000-0000-0000-00000000000c', true);
select t_as('a');
select t_ok((select string_agg(r->>'name', ',') from json_array_elements(lr_world_board('battle')->'rows') r) = 'Bob_é,Alice', 'joueur masqué par le propriétaire');
select lr_world_optin(false);
select t_ok((select string_agg(r->>'name', ',') from json_array_elements(lr_world_board('battle')->'rows') r) = 'Bob_é' and json_typeof(lr_world_board('battle')->'me') = 'null', 'retrait à tout moment');

-- 4.8 : champs ajoutés, modération par l'administrateur, accès direct interdit.
select t_as('b');
select t_ok((lr_world_board('battle')->>'scored')::boolean and not (lr_world_board('run')->>'scored')::boolean, 'le jeu sait si j’ai un score dans ce mode');
select t_ok((lr_world_board('battle')->>'size')::int = 50, 'taille de page annoncée');
select t_as('c'); select t_ok((lr_world_board('battle')->>'hidden')::boolean, 'un joueur masqué le sait (pas de faux espoir)');
select t_denied('select public.lr_world_admin(''battle'')', 'interdit');
select t_denied('select * from luma.world_opt', 'permission denied');
select t_denied('select * from luma.scores', 'permission denied');
select t_denied('update luma.scores set score = 1', 'permission denied');
select t_denied('insert into luma.world_opt(user_id, hidden) values (auth.uid(), false)', 'permission denied');
select t_as('e');
select t_ok(json_array_length(lr_world_admin('battle')) = 4 and lr_world_admin('battle')::text like '%-0000-%', 'le propriétaire voit tous les joueurs (masqués compris) avec leur identifiant');
select t_denied('select public.lr_world_hide(''00000000-0000-0000-0000-0000000000ff'', true)', 'joueur_inconnu');
select lr_world_hide('00000000-0000-0000-0000-00000000000c', false);
select t_as('c'); select t_ok(not (lr_world_board('battle')->>'hidden')::boolean and (lr_world_board('battle')->'me'->>'rank')::int = 1, 'réaffiché par le propriétaire');
-- Un score falsifié (impossible pour la durée mesurée par le serveur) n'entre jamais au classement mondial.
select t_as('c'); insert into t_vars select 'tw', lr_start_game('run');
select t_ok(lr_submit_score((select v from t_vars where k = 'tw')::uuid, 99999999, 99999, 0, 0)->>'error' = 'score_refuse', 'score falsifié refusé');
select t_ok(lr_world_board('run')::text not like '%99999999%' and json_typeof(lr_world_board('run')->'me') = 'null' and not (lr_world_board('run')->>'scored')::boolean, 'il n’apparaît pas au classement mondial');
-- Personne ne peut modifier le score d'un autre : rejouer le ticket d'Alice est refusé.
select t_as('a'); insert into t_vars select 'tw2', lr_start_game('run');
select t_as('c'); select t_denied(format('select public.lr_submit_score(%L, 10, 1, 0, 0)', (select v from t_vars where k = 'tw2')), 'ticket_invalide');
-- Pagination et égalités sur 120 joueurs (RUN) : 3 pages, rangs continus, à score égal le plus ancien devant.
reset role;
insert into auth.users select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 120) i;
insert into luma.players(user_id, name, avatar) select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'Joueur' || i, 'luma' from generate_series(1, 120) i;
insert into luma.scores(user_id, mode, score, dist, wave, kills, updated_at)
  select ('00000000-0000-0000-0001-' || lpad(i::text, 12, '0'))::uuid, 'run', 1000 * (i / 2), 10, 0, 0, now() - make_interval(secs => i) from generate_series(1, 120) i;
set role authenticated; select t_as('a'); select lr_world_optin(true); -- Alice revient
select t_ok((lr_world_board('run')->>'total')::int = 121, '121 joueurs classés en RUN');
select t_ok(json_array_length(lr_world_board('run', 0)->'rows') = 50 and json_array_length(lr_world_board('run', 1)->'rows') = 50 and json_array_length(lr_world_board('run', 2)->'rows') = 21, 'pages de 50, 50 et 21');
select t_ok((lr_world_board('run', 1)->'rows'->0->>'rank')::int = 51 and (lr_world_board('run', 2)->'rows'->20->>'rank')::int = 121, 'rangs continus d’une page à l’autre');
select t_ok(lr_world_board('run')->'rows'->0->>'name' = 'Joueur120' and lr_world_board('run')->'rows'->1->>'name' = 'Joueur119' and lr_world_board('run')->'rows'->2->>'name' = 'Joueur118', 'égalité (59 000) : Joueur119, plus ancien, passe devant Joueur118');
select t_ok(lr_world_board('run')->'me'->>'rank' is not null and (lr_world_board('run')->'me'->>'score')::int = 5000, 'ma position au-delà de la première page');
select t_ok(json_array_length(lr_world_board('run', 9999)->'rows') = 0, 'page hors limites bornée, sans erreur');
-- Badge LÉGENDE (vague 100) : déduit des seuls scores BATTLE validés par le serveur, jamais d'une déclaration du jeu.
select t_ok(not exists (select 1 from json_array_elements(lr_world_board('battle')->'rows') r where (r->>'legend')::boolean), 'aucune légende sans vague 100 validée (Eve : 99)');
reset role; update luma.scores set wave = 100 where user_id = '00000000-0000-0000-0000-00000000000c' and mode = 'battle';
set role authenticated; select t_as('a');
select t_ok((select bool_and(((r->>'legend')::boolean) = (r->>'name' = 'Chloé')) and count(*) filter (where (r->>'legend')::boolean) = 1 from json_array_elements(lr_world_board('battle')->'rows') r), 'seule Chloé (vague 100 validée) porte le badge');
select t_ok(not (lr_world_board('run')->'me'->>'legend')::boolean, 'Alice, sans vague 100 validée, n’a pas le badge (RUN aussi)');
select t_as('c'); select t_ok((lr_world_board('battle')->'me'->>'legend')::boolean, 'Chloé voit son badge dans sa position');
select t_ok(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_%' and pg_get_function_arguments(p.oid) ilike '%legend%'), 'aucune fonction ne reçoit de badge venu du jeu');
reset role; update luma.scores set wave = 20 where user_id = '00000000-0000-0000-0000-00000000000c' and mode = 'battle';
set role authenticated;

-- Salles de coop en ligne.
select t_as('a'); insert into public.t_vars select 'salle', lr_coop_create();
select t_ok((select v ~ '^[A-HJ-NP-Z2-9]{5}$' from t_vars where k = 'salle'), 'code lisible de 5 caractères');
select t_as('b'); select t_ok(lr_coop_join(lower((select v from t_vars where k = 'salle'))) = 'i', 'l’ami rejoint (code en minuscules)');
select t_as('a'); select t_ok(lr_coop_poll((select v from t_vars where k = 'salle'))->'messages'->0->>'type' = 'arrivee', 'l’hôte apprend l’arrivée');
select lr_coop_send((select v from t_vars where k = 'salle'), 'offre', '{"sdp":"x"}');
select t_as('b');
select t_ok(lr_coop_poll((select v from t_vars where k = 'salle'))->'messages'->0->'data'->>'sdp' = 'x', 'message acheminé à l’autre joueur');
select t_ok(json_array_length(lr_coop_poll((select v from t_vars where k = 'salle'))->'messages') = 0, 'rendu une seule fois');
select t_denied(format('select public.lr_coop_send(%L, ''ice'', %L)', (select v from t_vars where k = 'salle'), json_build_object('x', repeat('a', 17000))), 'trop_gros');
select t_as('c');
select t_denied(format('select public.lr_coop_join(%L)', (select v from t_vars where k = 'salle')), 'salle_pleine');
select t_denied(format('select public.lr_coop_send(%L, ''ice'', null)', (select v from t_vars where k = 'salle')), 'interdit');
select t_denied(format('select public.lr_coop_poll(%L)', (select v from t_vars where k = 'salle')), 'interdit');
-- Retour de l'ami (même appareil) : l'hôte est prévenu pour relancer la liaison.
select t_as('b'); select lr_coop_join((select v from t_vars where k = 'salle'));
select t_as('a'); select t_ok(lr_coop_poll((select v from t_vars where k = 'salle'))->'messages'->0->>'type' = 'arrivee', 'retour signalé à l’hôte');
select t_as('b'); select t_denied(format('select public.lr_coop_close(%L)', (select v from t_vars where k = 'salle')), 'interdit');
select t_as('a'); select lr_coop_close((select v from t_vars where k = 'salle'));
select t_as('b'); select t_denied(format('select public.lr_coop_poll(%L)', (select v from t_vars where k = 'salle')), 'salle_introuvable');
select t_denied('select * from luma.coop_msgs', 'permission denied');
reset role;
-- Salles abandonnées : nettoyées.
insert into luma.coop_rooms(code, host, seen_at) values ('ZZZZZ', '00000000-0000-0000-0000-00000000000a', now() - interval '20 minutes');
select luma.coop_sweep();
select t_ok(not exists (select 1 from luma.coop_rooms where code = 'ZZZZZ'), 'salle inactive supprimée');
insert into luma.coop_rooms(code, host, created_at, seen_at) values ('YYYYY', '00000000-0000-0000-0000-00000000000a', now() - interval '2 hours', now());
select luma.coop_sweep();
select t_ok(exists (select 1 from luma.coop_rooms where code = 'YYYYY'), 'partie longue (2 h) toujours active : salle gardée');
select 'TOUS LES TESTS SQL REUSSIS (classement mondial, salles de coop)';
