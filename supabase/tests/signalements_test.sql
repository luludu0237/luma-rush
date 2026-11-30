-- Signalements (après rls_test.sql, qui fournit t_as, t_denied, t_ok). Le coffre et l'envoi HTTP de Supabase sont imités.
reset role;
delete from luma.reports;
insert into auth.users select ('00000000-0000-0000-0000-0000000001' || lpad(i::text, 2, '0'))::uuid from generate_series(1, 1) i;

set role anon;
select t_denied('select public.lr_report(''bug'', ''battle'', ''Un message'', ''Zed'', ''3.6'', ''iPhone'')', 'permission denied');
select t_denied('select public.lr_reports_list()', 'permission denied');
reset role; set role authenticated;
select t_as('a');
select t_denied('select * from luma.reports', 'permission denied');
select t_denied('insert into luma.owners values (auth.uid())', 'permission denied');
select t_denied('select public.lr_report(''bug'', ''battle'', ''abc'', ''Alice'', ''3.6'', ''iPhone'')', 'signalement_invalide');
select t_denied('select public.lr_report(''pirate'', ''battle'', ''Un message'', ''Alice'', ''3.6'', ''iPhone'')', 'signalement_invalide');
select t_denied('select public.lr_report(''note'', ''battle'', '''', ''Alice'', ''3.6'', ''iPhone'')', 'signalement_invalide');
select t_denied('select public.lr_report(''bug'', ''battle'', ''Un message'', ''Alice'', ''3.6'', ''iPhone'', null, ''data:text/html;base64,PGI+'')', 'capture_refusee');
select t_denied('select public.lr_report(''bug'', ''battle'', ''Un message'', ''Alice'', ''3.6'', ''iPhone'', null, ''data:image/jpeg;base64,AA" onerror="x'')', 'capture_refusee');
select t_denied(format('select public.lr_report(''bug'', ''battle'', ''Un message'', ''Alice'', ''3.6'', ''iPhone'', null, %L)', 'data:image/jpeg;base64,' || repeat('A', 300000)), 'capture_refusee');

-- Sans coffre ni envoi HTTP : le signalement est quand même reçu.
insert into public.t_vars select 'r1', public.lr_report('bug', 'battle', 'Écrire à jean.dupont@example.org ou au 06 12 34 56 78, vague 12 bloquée', 'Alice', '3.6.0', 'iPhone · Safari · 390×844', null, 'data:image/jpeg;base64,AAAA') ->> 'id';
select t_ok((lr_report('bug', 'battle', 'Écrire à jean.dupont@example.org ou au 06 12 34 56 78, vague 12 bloquée', 'Alice', '3.6.0', 'iPhone')->>'duplicate')::boolean, 'renvoi du même message : confirmé sans doublon');
reset role;
select t_ok((select count(*) = 1 and bool_and(notif = 'non_configuree') from luma.reports), 'un seul signalement, notification non configurée');
select t_ok((select message = 'Écrire à [adresse masquée] ou au [numéro masqué], vague 12 bloquée' from luma.reports), 'adresse et numéro masqués');

-- Coffre et envoi imités.
create schema vault; create table vault.decrypted_secrets (name text primary key, decrypted_secret text);
insert into vault.decrypted_secrets values ('lr_telegram_token', 'JETON-FICTIF'), ('lr_telegram_chat', '42');
create schema net; create table net.calls (url text, body jsonb);
create function net.http_post(url text, body jsonb default '{}') returns bigint language sql as $$ insert into net.calls values (url, body); select 1::bigint $$;
set role authenticated; select t_as('a');
select t_ok((lr_report('note', 'run', '', 'Alice', '3.6.0', 'Mac', 4)->>'id') is not null, 'note sans texte acceptée');
select t_ok((lr_report('suggestion', 'aventure', 'Un monde sous-marin', 'Alice', '3.6.0', 'Mac')->>'id') is not null, 'suggestion acceptée');
select t_denied('select public.lr_report(''avis'', ''autre'', ''Quatrième message'', ''Alice'', ''3.6'', ''Mac'')', 'trop_de_signalements');
select t_denied('select public.lr_reports_list()', 'interdit');
select t_denied(format('select public.lr_report_shot(%L)', (select v from t_vars where k = 'r1')), 'interdit');
select t_denied(format('select public.lr_report_update(%L, ''corrige'', ''mineur'', '''')', (select v from t_vars where k = 'r1')), 'interdit');
select t_denied('select net.calls from net.calls', 'permission denied');
select t_denied('select * from vault.decrypted_secrets', 'permission denied');
reset role;
select t_ok((select count(*) = 2 and bool_and(url = 'https://api.telegram.org/botJETON-FICTIF/sendMessage' and body->>'chat_id' = '42' and body->>'text' like 'Luma Rush · %Pseudo : Alice%Version : 3.6.0%') from net.calls), 'notification demandée avec pseudo, date, type, mode, version');
-- Envoi en panne : le signalement reste enregistré.
create or replace function net.http_post(url text, body jsonb default '{}') returns bigint language plpgsql as $$ begin raise exception 'panne'; end $$;
set role authenticated; select t_as('b');
select t_ok((lr_report('bug', 'multi', 'La salle ne s’ouvre pas', 'Bob', '3.6.0', 'Android')->>'id') is not null, 'panne de notification : signalement reçu');
reset role;
select t_ok((select notif = 'erreur' from luma.reports where name = 'Bob'), 'panne notée');

-- Gestion : réservée au propriétaire.
insert into luma.owners values ('00000000-0000-0000-0000-00000000000e');
set role authenticated; select t_as('e');
select t_ok(json_array_length(lr_reports_list()->'reports') = 4, 'le propriétaire voit tout');
select t_ok(not (lr_reports_list()::text like '%user_id%' or lr_reports_list()::text like '%00000000000a%'), 'aucune identité de joueur dans la liste');
select t_ok(lr_report_shot((select v::uuid from t_vars where k = 'r1')) = 'data:image/jpeg;base64,AAAA', 'capture lisible par le propriétaire');
select lr_report_update((select v::uuid from t_vars where k = 'r1'), 'corrige', 'bloquant', 'Vague 12');
select t_ok(json_array_length(lr_reports_list('corrige')->'reports') = 1 and lr_reports_list()->'topics'->0->>'topic' = 'Vague 12', 'corrigé et regroupé par sujet');
select t_denied(format('select public.lr_report_update(%L, ''supprime'', ''mineur'', '''')', (select v from t_vars where k = 'r1')), 'check');
reset role;
-- Plafond global.
insert into luma.reports(user_id, kind, mode, name, message, version, device) select '00000000-0000-0000-0000-00000000000c', 'avis', 'autre', 'x', 'remplissage ' || i, 'v', 'd' from generate_series(1, 200) i;
set role authenticated; select t_as('b');
select t_denied('select public.lr_report(''avis'', ''autre'', ''Encore un message'', ''Bob'', ''3.6'', ''Mac'')', 'trop_de_signalements');
reset role;
select 'TOUS LES TESTS SQL REUSSIS (signalements)';
