-- RETOUR ARRIÈRE de 20261201000000_classement_general.sql — seulement en cas de problème, et avec ton accord.
-- ⚠ Efface les choix « apparaître / ne pas apparaître » et les masquages de modération (table luma.world_opt).
-- Les scores (luma.scores) ne sont pas touchés. luma.owners et luma.owner() restent si les signalements sont installés.
begin;
drop function if exists public.lr_world_optin(boolean);
drop function if exists public.lr_world_board(text, integer);
drop function if exists public.lr_world_admin(text, integer);
drop function if exists public.lr_world_hide(uuid, boolean);
drop table if exists luma.world_opt;
drop index if exists luma.scores_world;
do $$ begin
  if to_regclass('luma.reports') is null then drop function if exists luma.owner(); drop table if exists luma.owners; end if;
end $$;
commit;
