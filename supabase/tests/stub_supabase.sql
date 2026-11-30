-- Imite l'essentiel de Supabase sur un PostgreSQL vierge (tests locaux uniquement, ne jamais exécuter sur Supabase).
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- Comme Supabase : tout nouvel objet de « public » est ouvert par défaut ; la migration doit le refermer elle-même.
alter default privileges in schema public grant execute on functions to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
