-- RETOUR ARRIÈRE de 20261130000000_signalements.sql — seulement en cas de problème, et avec ton accord.
-- ⚠ Efface définitivement les avis et signalements reçus (table luma.reports) : les exporter d'abord (voir PRODUCTION-4.8.md).
-- N'enlève luma.owners et luma.owner() que si le classement mondial (luma.world_opt) n'est pas installé : il s'en sert aussi.
begin;
drop trigger if exists reports_notify on luma.reports;
drop function if exists public.lr_report(text, text, text, text, text, text, integer, text);
drop function if exists public.lr_reports_list(text);
drop function if exists public.lr_report_shot(uuid);
drop function if exists public.lr_report_update(uuid, text, text, text);
drop function if exists luma.notify_report();
drop table if exists luma.reports;
drop function if exists luma.clean(text, integer);
do $$ begin
  if to_regclass('luma.world_opt') is null then drop function if exists luma.owner(); drop table if exists luma.owners; end if;
end $$;
commit;
