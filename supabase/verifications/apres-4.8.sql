-- Luma Rush 4.8 — CONTRÔLE APRÈS MIGRATIONS, LECTURE SEULE. SQL Editor → Run, après les 4 migrations.
-- Une seule requête SELECT : catalogue PostgreSQL et compteurs. Attendu : toutes les lignes « ok = true », BILAN à true.
-- Comparer la ligne D2 avec celle de avant-4.8.sql : joueurs, scores et groupes ne doivent pas avoir diminué.
with fn(sig) as (values
  ('public.lr_world_optin(boolean)'), ('public.lr_world_board(text,integer)'), ('public.lr_world_admin(text,integer)'), ('public.lr_world_hide(uuid,boolean)'),
  ('public.lr_coop_create()'), ('public.lr_coop_join(text)'), ('public.lr_coop_send(text,text,jsonb)'), ('public.lr_coop_poll(text)'), ('public.lr_coop_close(text)'),
  ('public.lr_report(text,text,text,text,text,text,integer,text)'), ('public.lr_reports_list(text)'), ('public.lr_report_shot(uuid)'), ('public.lr_report_update(uuid,text,text,text)'),
  ('public.lr_submit_score(uuid,integer,integer,integer,integer)')),
luma_tables as (select c.oid, c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'luma' and c.relkind = 'r'),
checks(etape, verification, attendu, trouve, ok) as (
  select 'A1', 'nouvelles tables', 'world_opt coop_rooms coop_msgs reports owners',
    coalesce((select string_agg(t, ' ') from unnest(array['world_opt','coop_rooms','coop_msgs','reports','owners']) t where to_regclass('luma.' || t) is not null), ''),
    (select bool_and(to_regclass('luma.' || t) is not null) from unnest(array['world_opt','coop_rooms','coop_msgs','reports','owners']) t)
  union all select 'A2', 'fonctions du jeu (13 nouvelles + lr_submit_score)', '14 présentes',
    (select count(*) filter (where to_regprocedure(sig) is not null) || ' présentes' from fn), (select bool_and(to_regprocedure(sig) is not null) from fn)
  union all select 'A3', 'limite BATTLE 8 h, RUN 2 h', '28800 / 7200',
    coalesce((select case when prosrc like '%28800 else 7200%' then '28800 / 7200' else 'non modifiée' end from pg_proc where oid = to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)')), 'absente'),
    coalesce((select prosrc like '%28800 else 7200%' from pg_proc where oid = to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)')), false)
  union all select 'A4', 'index du classement mondial', 'luma.scores_world', coalesce(to_regclass('luma.scores_world')::text, 'absent'), to_regclass('luma.scores_world') is not null
  union all select 'A5', 'déclencheur de notification des signalements', 'reports_notify',
    coalesce((select tgname::text from pg_trigger where tgname = 'reports_notify' and tgrelid = to_regclass('luma.reports')), 'absent'),
    exists (select 1 from pg_trigger where tgname = 'reports_notify' and tgrelid = to_regclass('luma.reports'))
  union all select 'B1', 'RLS activé sur toutes les tables luma', 'toutes',
    (select count(*) filter (where relrowsecurity) || '/' || count(*) from luma_tables), (select coalesce(bool_and(relrowsecurity), false) from luma_tables)
  union all select 'B2', 'politiques RLS dans luma', '0', (select count(*)::text from pg_policies where schemaname = 'luma'), (select count(*) = 0 from pg_policies where schemaname = 'luma')
  union all select 'B3', 'aucun droit direct sur les tables luma', '0',
    (select count(*)::text from luma_tables t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete')),
    (select count(*) = 0 from luma_tables t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete'))
  union all select 'B4', 'fonctions du jeu : visiteurs (anon) refusés', '0 ouverte',
    (select count(*) || ' ouverte(s)' from fn where to_regprocedure(sig) is not null and has_function_privilege('anon', to_regprocedure(sig), 'execute')),
    (select count(*) = 0 from fn where to_regprocedure(sig) is not null and has_function_privilege('anon', to_regprocedure(sig), 'execute'))
  union all select 'B5', 'fonctions du jeu : joueurs connectés autorisés', '14',
    (select count(*)::text from fn where to_regprocedure(sig) is not null and has_function_privilege('authenticated', to_regprocedure(sig), 'execute')),
    (select count(*) = 14 from fn where to_regprocedure(sig) is not null and has_function_privilege('authenticated', to_regprocedure(sig), 'execute'))
  union all select 'B6', 'fonctions internes luma fermées aux joueurs', '0 ouverte',
    (select count(*) || ' ouverte(s)' from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'luma'
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
    not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'luma'
      and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')))
  union all select 'B7', 'fonctions lr_* en SECURITY DEFINER avec search_path vide', 'toutes',
    (select count(*) filter (where p.prosecdef and p.proconfig @> array['search_path=""']) || '/' || count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_%'),
    (select bool_and(p.prosecdef and p.proconfig @> array['search_path=""']) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_%')
  union all select 'D2', 'joueurs / scores / tickets / groupes (comparer avec avant)', 'information',
    (select count(*) from luma.players) || ' / ' || (select count(*) from luma.scores) || ' / ' || (select count(*) from luma.tickets) || ' / ' || (select count(*) from luma.groups), true
)
select * from (select * from checks
union all select 'BILAN', 'migrations 4.8 en place et sécurisées', 'true', (select bool_and(ok)::text from checks), (select bool_and(ok) from checks)) r
order by etape = 'BILAN', etape;
