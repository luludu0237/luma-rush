-- Luma Rush 4.8 — VÉRIFICATION PRÉALABLE, LECTURE SEULE. À coller dans Supabase → SQL Editor, puis Run.
-- Une seule requête SELECT : elle ne lit que le catalogue PostgreSQL et quatre compteurs. Elle ne crée, ne modifie et ne supprime rien.
-- Résultat attendu avant les migrations 4.8 : toutes les lignes « ok = true », et la dernière ligne « BILAN » à true.
-- Une ligne à false : NE RIEN APPLIQUER, me transmettre le résultat (aucune donnée personnelle n'y figure, seulement des compteurs).
with f(sig) as (values
  ('luma.uid()'), ('luma.player()'), ('public.lr_start_game(text)'), ('public.lr_submit_score(uuid,integer,integer,integer,integer)')),
new_objects(name) as (values
  ('luma.world_opt'), ('luma.coop_rooms'), ('luma.coop_msgs'), ('luma.reports'), ('luma.scores_world')),
new_funcs(name) as (values
  ('lr_world_optin'), ('lr_world_board'), ('lr_world_admin'), ('lr_world_hide'),
  ('lr_coop_create'), ('lr_coop_join'), ('lr_coop_send'), ('lr_coop_poll'), ('lr_coop_close'),
  ('lr_report'), ('lr_reports_list'), ('lr_report_shot'), ('lr_report_update')),
luma_tables as (select c.oid, c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'luma' and c.relkind = 'r'),
checks(etape, verification, attendu, trouve, ok) as (
  -- A. Prérequis : le classement privé (20261126000000) est en place, tel que dans le dépôt.
  select 'A1', 'schéma luma présent', 'oui', case when to_regnamespace('luma') is null then 'non' else 'oui' end, to_regnamespace('luma') is not null
  union all select 'A2', 'tables du classement privé', 'players groups members scores tickets bad_codes',
    coalesce((select string_agg(t, ' ') from unnest(array['players','groups','members','scores','tickets','bad_codes']) t where to_regclass('luma.' || t) is not null), ''),
    (select bool_and(to_regclass('luma.' || t) is not null) from unnest(array['players','groups','members','scores','tickets','bad_codes']) t)
  union all select 'A3', 'fonctions utilisées par les migrations', '4 présentes',
    (select count(*) filter (where to_regprocedure(sig) is not null) || ' présentes' from f), (select bool_and(to_regprocedure(sig) is not null) from f)
  union all select 'A4', 'lr_submit_score d''origine (limite 2 h)', 'secs > 7200',
    coalesce((select case when prosrc like '%secs > 7200%' then 'secs > 7200' when prosrc like '%28800%' then 'déjà 8 h' else 'autre version' end from pg_proc where oid = to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)')), 'absente'),
    coalesce((select prosrc like '%secs > 7200%' from pg_proc where oid = to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)')), false)
  union all select 'A5', 'table auth.users (Supabase Auth)', 'oui', case when to_regclass('auth.users') is null then 'non' else 'oui' end, to_regclass('auth.users') is not null
  union all select 'A6', 'gen_random_uuid disponible', 'oui', case when to_regprocedure('gen_random_uuid()') is null then 'non' else 'oui' end, to_regprocedure('gen_random_uuid()') is not null
  -- B. Sécurité actuelle : RLS partout, aucune politique, rien d'ouvert aux visiteurs.
  union all select 'B1', 'RLS activé sur toutes les tables luma', 'toutes',
    (select count(*) filter (where relrowsecurity) || '/' || count(*) from luma_tables), (select coalesce(bool_and(relrowsecurity), false) from luma_tables)
  union all select 'B2', 'politiques RLS dans luma (accès par fonctions seulement)', '0',
    (select count(*)::text from pg_policies where schemaname = 'luma'), (select count(*) = 0 from pg_policies where schemaname = 'luma')
  union all select 'B3', 'schéma luma fermé à anon et authenticated', 'fermé',
    case when has_schema_privilege('anon', 'luma', 'usage') or has_schema_privilege('authenticated', 'luma', 'usage') then 'ouvert' else 'fermé' end,
    not (has_schema_privilege('anon', 'luma', 'usage') or has_schema_privilege('authenticated', 'luma', 'usage'))
  union all select 'B4', 'aucun droit direct sur les tables luma', '0',
    (select count(*)::text from luma_tables t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete')),
    (select count(*) = 0 from luma_tables t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete'))
  union all select 'B5', 'lr_submit_score : joueurs connectés oui, visiteurs non', 'authenticated oui, anon non',
    case when to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)') is null then 'absente' else
      'authenticated ' || case when has_function_privilege('authenticated', 'public.lr_submit_score(uuid,integer,integer,integer,integer)', 'execute') then 'oui' else 'non' end ||
      ', anon ' || case when has_function_privilege('anon', 'public.lr_submit_score(uuid,integer,integer,integer,integer)', 'execute') then 'oui' else 'non' end end,
    coalesce(has_function_privilege('authenticated', to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)'), 'execute')
      and not has_function_privilege('anon', to_regprocedure('public.lr_submit_score(uuid,integer,integer,integer,integer)'), 'execute'), false)
  -- C. Pas de conflit : rien de ce que créent les 4 migrations n'existe déjà (sinon : déjà appliquée, ou objet homonyme).
  union all select 'C1', 'tables et index créés par la 4.8 absents', 'aucun',
    coalesce((select string_agg(name, ' ') from new_objects where to_regclass(name) is not null), 'aucun'), (select bool_and(to_regclass(name) is null) from new_objects)
  union all select 'C2', 'fonctions lr_* créées par la 4.8 absentes', 'aucune',
    coalesce((select string_agg(distinct p.proname, ' ') from pg_proc p join new_funcs n on n.name = p.proname), 'aucune'),
    not exists (select 1 from pg_proc p join new_funcs n on n.name = p.proname)
  union all select 'C3', 'fonctions internes créées par la 4.8 absentes', 'aucune',
    coalesce((select string_agg(p.proname, ' ') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'luma' and p.proname in ('coop_sweep', 'coop_room', 'clean', 'notify_report')), 'aucune'),
    not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'luma' and p.proname in ('coop_sweep', 'coop_room', 'clean', 'notify_report'))
  union all select 'C4', 'luma.owners / luma.owner() (créés « si absents » : sans conflit)', 'information',
    case when to_regclass('luma.owners') is null then 'absente' else 'présente' end || ' / ' || case when to_regprocedure('luma.owner()') is null then 'absente' else 'présente' end, true
  -- D. Informations (jamais bloquantes) : à noter avant / après, pour vérifier qu'aucune donnée n'a disparu.
  union all select 'D1', 'version PostgreSQL', 'information', current_setting('server_version'), true
  union all select 'D2', 'joueurs / scores / tickets / groupes', 'information',
    (select count(*) from luma.players) || ' / ' || (select count(*) from luma.scores) || ' / ' || (select count(*) from luma.tickets) || ' / ' || (select count(*) from luma.groups), true
  union all select 'D3', 'meilleure vague BATTLE enregistrée', 'information', coalesce((select max(wave)::text from luma.scores where mode = 'battle'), 'aucune'), true
  union all select 'D4', 'extensions pg_net / vault (Telegram, facultatif)', 'information',
    case when exists (select 1 from pg_extension where extname = 'pg_net') then 'pg_net oui' else 'pg_net non' end || ' / ' ||
    case when exists (select 1 from pg_extension where extname = 'supabase_vault') then 'vault oui' else 'vault non' end, true
)
select * from (select * from checks
union all select 'BILAN', 'tout est prêt pour les migrations 4.8', 'true', (select bool_and(ok)::text from checks), (select bool_and(ok) from checks)) r
order by etape = 'BILAN', etape;
