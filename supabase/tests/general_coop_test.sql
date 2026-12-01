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
select t_ok((lr_world_board('battle')->>'visible')::boolean = false, 'personne n’apparaît sans son accord');
select t_ok(json_array_length(lr_world_board('battle')->'rows') = 0, 'classement vide tant que personne n’a accepté');
select lr_world_optin(true);
select t_as('b'); select lr_world_optin(true);
select t_as('c'); select lr_world_optin(true);
select t_as('d'); select t_denied('select public.lr_world_optin(true)', 'profil_requis');
select t_as('a');
select t_ok((select string_agg(r->>'name' || ':' || (r->>'rank'), ',') from json_array_elements(lr_world_board('battle')->'rows') r) = 'Chloé:1,Bob_é:2,Alice:3', 'BATTLE : vague d’abord ; égalité départagée par l’ancienneté ; Eve (sans accord) absente');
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
select 'TOUS LES TESTS SQL REUSSIS (classement général, salles de coop)';
