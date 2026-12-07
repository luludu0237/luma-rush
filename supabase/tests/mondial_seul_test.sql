-- Cas de la production : seule la migration du classement privé est en place, puis celle du classement mondial (sans les signalements).
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a');
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a"}', false);
select lr_set_profile('Alice', 'luma');
do $$ begin if (public.lr_world_board('run')->>'total')::int <> 0 then raise exception 'classement vide attendu'; end if; end $$;
do $$ begin perform public.lr_world_admin('run'); raise exception 'AURAIT DU ECHOUER'; exception when others then if sqlerrm <> 'interdit' then raise; end if; end $$;
reset role;
-- (run.sh applique ensuite la migration des signalements sur cette même base.)
