-- 4.8 : une vraie partie BATTLE jusqu'à la vague 150 peut durer plus de 2 h (migration 20261201000200).
select t_as('a'); insert into public.t_vars select 'long1', lr_start_game('battle');
insert into public.t_vars select 'long2', lr_start_game('run');
insert into public.t_vars select 'long3', lr_start_game('battle');
reset role;
update luma.tickets set started_at = now() - interval '3 hours' where id in ((select v from public.t_vars where k = 'long1')::uuid, (select v from public.t_vars where k = 'long2')::uuid);
update luma.tickets set started_at = now() - interval '9 hours' where id = (select v from public.t_vars where k = 'long3')::uuid;
select t_as('a');
select t_ok(lr_submit_score((select v from public.t_vars where k = 'long1')::uuid, 400000, 0, 120, 900)->>'error' is null, 'BATTLE de 3 h (vague 120) accepté');
select t_ok(lr_submit_score((select v from public.t_vars where k = 'long2')::uuid, 1000, 100, 0, 0)->>'error' = 'score_refuse', 'RUN de 3 h toujours refusé');
select t_ok(lr_submit_score((select v from public.t_vars where k = 'long3')::uuid, 500000, 0, 130, 900)->>'error' = 'score_refuse', 'BATTLE de plus de 8 h refusé');
reset role;
select t_ok((select wave from luma.scores where user_id = '00000000-0000-0000-0000-00000000000a' and mode = 'battle') = 120, 'vague 120 enregistrée');
select 'TOUS LES TESTS SQL REUSSIS (parties BATTLE longues)';
