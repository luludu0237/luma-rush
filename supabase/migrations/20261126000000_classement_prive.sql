-- Luma Rush : classement privé entre amis.
-- Principe : les tables vivent dans un schéma NON exposé par l'API (luma), RLS activé sans aucune politique et sans aucun droit :
-- le navigateur ne peut ni les lire ni les écrire. La seule porte d'entrée est la liste de fonctions ci-dessous,
-- réservées aux joueurs connectés, qui identifient l'appelant uniquement par auth.uid() (jamais par des métadonnées).
-- Script additif : il ne supprime ni ne réinitialise rien.

create schema if not exists luma;
revoke all on schema luma from public, anon, authenticated;

create table luma.players (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (name ~ '^[[:alnum:] _''’-]{3,16}$'),
  avatar text not null check (avatar in ('luma','pixel','striker','bastion','kael','volt','nova','ossian','nocturne','spectre')),
  updated_at timestamptz not null default now()
);
create table luma.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 24),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),
  owner uuid not null references luma.players(user_id) on delete cascade,
  created_at timestamptz not null default now()
);
create table luma.members (
  group_id uuid not null references luma.groups(id) on delete cascade,
  user_id uuid not null references luma.players(user_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index members_user on luma.members(user_id);
-- Meilleur score de chaque joueur, RUN et BATTLE séparés.
create table luma.scores (
  user_id uuid not null references luma.players(user_id) on delete cascade,
  mode text not null check (mode in ('run','battle')),
  score int not null, dist int not null, wave int not null, kills int not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, mode)
);
-- Ticket de partie : émis au début, utilisable une seule fois ; la durée est mesurée par le serveur.
create table luma.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references luma.players(user_id) on delete cascade,
  mode text not null check (mode in ('run','battle')),
  started_at timestamptz not null default now(),
  used boolean not null default false
);
create index tickets_user on luma.tickets(user_id, started_at);
-- Codes d'invitation erronés, pour limiter les essais.
create table luma.bad_codes (user_id uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now());
create index bad_codes_user on luma.bad_codes(user_id, at);

alter table luma.players enable row level security;
alter table luma.groups enable row level security;
alter table luma.members enable row level security;
alter table luma.scores enable row level security;
alter table luma.tickets enable row level security;
alter table luma.bad_codes enable row level security;
revoke all on all tables in schema luma from public, anon, authenticated;

-- ───────────── Outils internes ─────────────
create function luma.uid() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  return auth.uid();
end $$;
create function luma.player() returns uuid language plpgsql stable set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.players where user_id = u) then raise exception 'profil_manquant'; end if;
  return u;
end $$;
create function luma.new_code() returns text language plpgsql volatile set search_path = '' as $$
declare alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea; c text; i int;
begin
  loop
    -- octets aléatoires d'un UUID v4 (positions 6 et 8 exclues : elles portent la version)
    b := uuid_send(gen_random_uuid()); c := '';
    foreach i in array array[0,1,2,3,4,5,9,10,11,12] loop c := c || substr(alphabet, get_byte(b, i) % 32 + 1, 1); end loop;
    exit when not exists (select 1 from luma.groups where code = c);
  end loop;
  return c;
end $$;

-- ───────────── API ─────────────
create function public.lr_set_profile(p_name text, p_avatar text) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into luma.players(user_id, name, avatar) values (luma.uid(), btrim(p_name), p_avatar)
  on conflict (user_id) do update set name = excluded.name, avatar = excluded.avatar, updated_at = now();
exception when check_violation or not_null_violation then raise exception 'profil_invalide';
end $$;

create function public.lr_my_groups() returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', g.id, 'name', g.name, 'code', g.code, 'owner', g.owner = auth.uid(),
    'members', (select count(*) from luma.members x where x.group_id = g.id)) order by m.joined_at), '[]'::json)
  from luma.members m join luma.groups g on g.id = m.group_id where m.user_id = auth.uid()
$$;

create function public.lr_create_group(p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.player(); g uuid; n text := btrim(coalesce(p_name, ''));
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0)); -- les limites ne se contournent pas avec des appels simultanés
  if char_length(n) not between 3 and 24 then raise exception 'nom_invalide'; end if;
  if (select count(*) from luma.groups where owner = u) >= 3 or (select count(*) from luma.members where user_id = u) >= 10 then raise exception 'trop_de_groupes'; end if;
  insert into luma.groups(name, code, owner) values (n, luma.new_code(), u) returning id into g;
  insert into luma.members(group_id, user_id) values (g, u);
  return g;
end $$;

-- Renvoie un résultat au lieu de lever une erreur sur un mauvais code : sinon l'essai raté serait annulé et non compté.
create function public.lr_join_group(p_code text) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.player(); g uuid; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  delete from luma.bad_codes where user_id = u and at < now() - interval '1 day';
  if (select count(*) from luma.bad_codes where user_id = u and at > now() - interval '15 minutes') >= 8 then
    return json_build_object('error', 'trop_d_essais');
  end if;
  select id into g from luma.groups where code = c for update; -- verrou du groupe : la limite de membres tient
  if g is null then
    insert into luma.bad_codes(user_id) values (u);
    return json_build_object('error', 'code_invalide');
  end if;
  if exists (select 1 from luma.members where group_id = g and user_id = u) then return json_build_object('id', g); end if;
  if (select count(*) from luma.members where group_id = g) >= 30 then return json_build_object('error', 'groupe_plein'); end if;
  if (select count(*) from luma.members where user_id = u) >= 10 then return json_build_object('error', 'trop_de_groupes'); end if;
  insert into luma.members(group_id, user_id) values (g, u);
  return json_build_object('id', g);
end $$;

-- Quitter : uniquement soi-même. Si le créateur part, le plus ancien membre prend le relais ; un groupe vide est supprimé.
create function public.lr_leave_group(p_group uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); heir uuid;
begin
  perform 1 from luma.groups where id = p_group for update;
  delete from luma.members where group_id = p_group and user_id = u;
  if not found then raise exception 'pas_membre'; end if;
  select user_id into heir from luma.members where group_id = p_group order by joined_at limit 1;
  if heir is null then delete from luma.groups where id = p_group;
  else update luma.groups set owner = heir where id = p_group and owner = u; end if;
end $$;

-- Réservé au créateur : retirer un intrus, puis changer le code pour qu'il ne puisse pas revenir.
create function public.lr_remove_member(p_group uuid, p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.groups where id = p_group and owner = u) then raise exception 'interdit'; end if;
  if p_user = u then raise exception 'interdit'; end if;
  delete from luma.members where group_id = p_group and user_id = p_user;
  update luma.groups set code = luma.new_code() where id = p_group;
end $$;
create function public.lr_new_code(p_group uuid) returns text language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  update luma.groups set code = luma.new_code() where id = p_group and owner = luma.uid() returning code into c;
  if c is null then raise exception 'interdit'; end if;
  return c;
end $$;

-- Classement d'un groupe : réservé à ses membres.
create function public.lr_board(p_group uuid) returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.members where group_id = p_group and user_id = u) then raise exception 'pas_membre'; end if;
  return (select json_agg(json_build_object('id', p.user_id, 'name', p.name, 'avatar', p.avatar, 'me', p.user_id = u,
      'run', (select json_build_object('score', s.score, 'dist', s.dist) from luma.scores s where s.user_id = p.user_id and s.mode = 'run'),
      'battle', (select json_build_object('score', s.score, 'wave', s.wave, 'kills', s.kills) from luma.scores s where s.user_id = p.user_id and s.mode = 'battle')
    ) order by m.joined_at)
    from luma.members m join luma.players p on p.user_id = m.user_id where m.group_id = p_group);
end $$;

create function public.lr_start_game(p_mode text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.player(); t uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  if p_mode is null or p_mode not in ('run', 'battle') then raise exception 'mode_invalide'; end if;
  delete from luma.tickets where user_id = u and started_at < now() - interval '1 day';
  if (select count(*) from luma.tickets where user_id = u and started_at > now() - interval '1 hour') >= 120 then raise exception 'trop_de_parties'; end if;
  insert into luma.tickets(user_id, mode) values (u, p_mode) returning id into t;
  return t;
end $$;

-- Le score vient du navigateur : on ne lui fait pas confiance. Il doit être possible pour la durée mesurée ici.
-- Cela bloque les scores absurdes, pas un tricheur patient qui reste dans les bornes (le jeu tourne chez le joueur).
create function public.lr_submit_score(p_ticket uuid, p_score int, p_dist int, p_wave int, p_kills int) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.player(); t luma.tickets; secs numeric; plausible boolean; best boolean;
begin
  select * into t from luma.tickets where id = p_ticket and user_id = u for update;
  if t.id is null then raise exception 'ticket_invalide'; end if;
  if t.used then raise exception 'ticket_deja_utilise'; end if;
  update luma.tickets set used = true where id = t.id;
  secs := extract(epoch from now() - t.started_at);
  if p_score is null or p_dist is null or p_wave is null or p_kills is null or least(p_score, p_dist, p_wave, p_kills) < 0 or secs > 7200 then
    plausible := false;
  elsif t.mode = 'run' then -- vitesse maximale du jeu : environ 39 m/s ; points : 10 par mètre, multipliés
    plausible := p_dist <= 40 * secs + 60 and p_score <= least(100000 * secs + 200000, 8000.0 * p_dist + 200000) and p_score <= 500000000 and p_wave = 0;
  else -- au moins quelques secondes par vague
    plausible := p_wave <= secs / 3 + 2 and p_wave <= 500 and p_kills <= 5 * secs + 10 and p_score <= 5000 * secs + 10000 and p_score <= 50000000 and p_dist = 0;
  end if;
  if not plausible then return json_build_object('error', 'score_refuse'); end if; -- sans lever d'erreur : le ticket reste consommé
  insert into luma.scores as s (user_id, mode, score, dist, wave, kills) values (u, t.mode, p_score, p_dist, p_wave, p_kills)
  on conflict (user_id, mode) do update set score = excluded.score, dist = excluded.dist, wave = excluded.wave, kills = excluded.kills, updated_at = now()
    where (excluded.wave, excluded.score) > (s.wave, s.score);
  best := found;
  return json_build_object('best', best);
end $$;

-- Aucune fonction n'est accessible aux visiteurs non connectés ; les outils internes ne sont accessibles à personne.
revoke all on all functions in schema luma from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
