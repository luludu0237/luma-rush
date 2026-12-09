-- Luma Rush — vérification après 20261210000000_recuperation.sql (LECTURE SEULE). Dernière ligne : BILAN … true attendu.
with t as (select c.oid, c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'luma' and c.relkind = 'r' and c.relname in ('legacy_groups', 'legacy_scores', 'recoveries')),
f as (select to_regprocedure('public.lr_recover(uuid,json,json)') p),
chk(id, label, attendu, obtenu, ok) as (
  select 'R1', 'tables de reprise présentes', '3', (select count(*)::text from t), (select count(*) = 3 from t)
  union all select 'R2', 'RLS active, sans politique', 'oui', (select bool_and(relrowsecurity)::text from t),
    (select coalesce(bool_and(relrowsecurity), false) from t) and not exists (select 1 from pg_policies where schemaname = 'luma' and tablename in ('legacy_groups', 'legacy_scores', 'recoveries'))
  union all select 'R3', 'aucun accès direct (anon, authenticated)', '0',
    (select count(*)::text from t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete')),
    (select count(*) = 0 from t cross join (values ('anon'), ('authenticated')) r(role) where has_table_privilege(r.role, t.oid, 'select,insert,update,delete'))
  union all select 'R4', 'lr_recover : SECURITY DEFINER, search_path figé', 'oui',
    (select (prosecdef and proconfig @> array['search_path=""'])::text from pg_proc, f where oid = f.p), coalesce((select prosecdef and proconfig @> array['search_path=""'] from pg_proc, f where oid = f.p), false)
  union all select 'R5', 'lr_recover : visiteurs refusés, joueurs autorisés', 'oui',
    (select (not has_function_privilege('anon', p, 'execute') and has_function_privilege('authenticated', p, 'execute'))::text from f),
    coalesce((select not has_function_privilege('anon', p, 'execute') and has_function_privilege('authenticated', p, 'execute') from f), false)
  union all select 'R6', 'lr_board renvoie « ancien », mêmes droits', 'oui',
    (select (pg_get_functiondef('public.lr_board(uuid)'::regprocedure) like '%''ancien''%' and not has_function_privilege('anon', 'public.lr_board(uuid)', 'execute'))::text),
    (select pg_get_functiondef('public.lr_board(uuid)'::regprocedure) like '%''ancien''%' and not has_function_privilege('anon', 'public.lr_board(uuid)', 'execute'))
)
select id, label, attendu, obtenu, ok from chk
union all select 'BILAN', 'récupération en place', 'true', (select bool_and(ok)::text from chk), (select bool_and(ok) from chk);
