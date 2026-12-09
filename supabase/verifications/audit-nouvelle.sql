-- Luma Rush — AUDIT D'UNE BASE SUPABASE, LECTURE SEULE (une seule requête SELECT, ne modifie rien).
-- À coller dans SQL Editor. Résultat : une ligne JSON (version, extensions, schémas, objets du jeu, RLS, droits, Auth).
select jsonb_pretty(jsonb_build_object(
  'base', current_database(),
  'postgres', current_setting('server_version'),
  'extensions', (select jsonb_agg(extname || ' ' || extversion order by extname) from pg_extension),
  'schemas', (select jsonb_agg(nspname order by nspname) from pg_namespace where nspname not like 'pg\_%' and nspname <> 'information_schema'),
  'schema_luma', to_regnamespace('luma') is not null,
  'tables_luma', (select jsonb_agg(jsonb_build_object('table', c.relname, 'rls', c.relrowsecurity, 'lignes_estimees', c.reltuples::bigint,
      'colonnes', (select count(*) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
      'contraintes', (select count(*) from pg_constraint k where k.conrelid = c.oid),
      'index', (select count(*) from pg_index i where i.indrelid = c.oid)) order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'luma' and c.relkind = 'r'),
  'tables_public', (select jsonb_agg(c.relname || case when c.relrowsecurity then ' (RLS)' else ' (SANS RLS)' end order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'),
  'fonctions_public', (select jsonb_agg(jsonb_build_object('nom', p.proname, 'secdef', p.prosecdef, 'search_path', array_to_string(p.proconfig, ','),
      'anon', has_function_privilege('anon', p.oid, 'execute'), 'authenticated', has_function_privilege('authenticated', p.oid, 'execute')) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'),
  'declencheurs', (select jsonb_agg(n.nspname || '.' || c.relname || ' : ' || t.tgname order by 1)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where not t.tgisinternal and n.nspname in ('public', 'luma')),
  'politiques', (select jsonb_agg(schemaname || '.' || tablename || ' : ' || policyname order by 1) from pg_policies where schemaname in ('public', 'luma')),
  'droits_directs_tables_luma', (select count(*) from information_schema.role_table_grants where table_schema = 'luma' and grantee in ('anon', 'authenticated')),
  'usage_schema_luma', jsonb_build_object('anon', case when to_regnamespace('luma') is null then null else has_schema_privilege('anon', 'luma', 'usage') end,
    'authenticated', case when to_regnamespace('luma') is null then null else has_schema_privilege('authenticated', 'luma', 'usage') end),
  'auth_users', (select count(*) from auth.users),
  'auth_anonymes', (select count(*) from auth.users where is_anonymous),
  'auth_identites', (select count(*) from auth.identities),
  'auth_sessions', (select count(*) from auth.sessions),
  'auth_colonnes_users', (select count(*) from information_schema.columns where table_schema = 'auth' and table_name = 'users'),
  'auth_migrations', (select count(*) from auth.schema_migrations),
  'pg_net', exists (select 1 from pg_extension where extname = 'pg_net'),
  'vault', to_regnamespace('vault') is not null
)) as audit;
