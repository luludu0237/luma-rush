-- Luma Rush : salles de coop EN LIGNE (pour jouer entre deux réseaux différents). Script ADDITIF, non appliqué.
-- Même rôle que le serveur local tools/salle.js : se retrouver avec un code et échanger les messages de connexion
-- WebRTC (quelques dizaines par partie). Le jeu lui-même passe ensuite en direct entre les deux appareils.
-- L'identité est celle de l'appareil (connexion invitée) : revenir dans sa salle après une coupure ne demande pas de clé.
-- Entre certains réseaux (4G, Wi-Fi d'école), la liaison directe échoue sans relais TURN : à configurer à part (voir PLAN-4.0.md).

create table luma.coop_rooms (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{5}$'),
  host uuid not null references auth.users(id) on delete cascade,
  guest uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create table luma.coop_msgs (
  id bigserial primary key,
  code text not null references luma.coop_rooms(code) on delete cascade,
  to_user uuid not null,
  type text not null check (char_length(type) between 1 and 20),
  data jsonb,
  created_at timestamptz not null default now()
);
create index coop_msgs_box on luma.coop_msgs(code, to_user, id);
alter table luma.coop_rooms enable row level security;
alter table luma.coop_msgs enable row level security;
revoke all on luma.coop_rooms, luma.coop_msgs from public, anon, authenticated;

-- Salles inactives : supprimées après 10 min sans activité (12 h au plus). Une partie en cours interroge la salle
-- régulièrement : elle n'est jamais supprimée en plein jeu, même après la vague 100.
create function luma.coop_sweep() returns void language sql set search_path = '' as $$
  delete from luma.coop_rooms where seen_at < now() - interval '10 minutes' or created_at < now() - interval '12 hours';
$$;
create function luma.coop_room(p_code text) returns luma.coop_rooms language plpgsql set search_path = '' as $$
declare r luma.coop_rooms;
begin
  perform luma.coop_sweep();
  select * into r from luma.coop_rooms where code = upper(p_code) for update;
  if r.code is null then raise exception 'salle_introuvable'; end if;
  update luma.coop_rooms set seen_at = now() where code = r.code;
  return r;
end $$;

create function public.lr_coop_create() returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); c text; alpha text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  perform luma.coop_sweep();
  delete from luma.coop_rooms where host = u; -- une seule salle ouverte par hôte
  if (select count(*) from luma.coop_rooms) >= 500 then raise exception 'plein'; end if;
  loop
    c := (select string_agg(substr(alpha, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 5));
    exit when not exists (select 1 from luma.coop_rooms where code = c);
  end loop;
  insert into luma.coop_rooms(code, host) values (c, u);
  return c;
end $$;

-- Rejoindre, ou revenir (même appareil) : l'autre joueur est prévenu et relance la liaison directe.
create function public.lr_coop_join(p_code text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); r luma.coop_rooms := luma.coop_room(p_code); other uuid;
begin
  if r.host <> u and r.guest is not null and r.guest <> u then raise exception 'salle_pleine'; end if;
  if r.host <> u and r.guest is null then update luma.coop_rooms set guest = u where code = r.code; r.guest := u; end if;
  other := case when u = r.host then r.guest else r.host end;
  delete from luma.coop_msgs where code = r.code and to_user = u;
  if other is not null then insert into luma.coop_msgs(code, to_user, type) values (r.code, other, 'arrivee'); end if;
  return case when u = r.host then 'h' else 'i' end;
end $$;

create function public.lr_coop_send(p_code text, p_type text, p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); r luma.coop_rooms := luma.coop_room(p_code); other uuid;
begin
  if u not in (r.host, coalesce(r.guest, r.host)) then raise exception 'interdit'; end if;
  other := case when u = r.host then r.guest else r.host end;
  if other is null then raise exception 'seul'; end if;
  if octet_length(coalesce(p_data::text, '')) > 16000 then raise exception 'trop_gros'; end if;
  if (select count(*) from luma.coop_msgs where code = r.code and to_user = other) >= 200 then raise exception 'trop_de_messages'; end if;
  insert into luma.coop_msgs(code, to_user, type, data) values (r.code, other, left(p_type, 20), p_data);
end $$;

-- Relever ses messages : ils sont rendus une seule fois, dans l'ordre.
create function public.lr_coop_poll(p_code text) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); r luma.coop_rooms := luma.coop_room(p_code); out json;
begin
  if u not in (r.host, coalesce(r.guest, r.host)) then raise exception 'interdit'; end if;
  with gone as (delete from luma.coop_msgs where code = r.code and to_user = u returning id, type, data)
  select coalesce(json_agg(json_build_object('type', type, 'data', data) order by id), '[]'::json) into out from gone;
  return json_build_object('messages', out, 'players', 1 + (r.guest is not null)::int);
end $$;

create function public.lr_coop_close(p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  delete from luma.coop_rooms where code = upper(p_code) and host = u;
  if not found then raise exception 'interdit'; end if;
end $$;

revoke all on all functions in schema luma from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_coop%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
