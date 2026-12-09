-- Luma Rush 4.8 — RÉCUPÉRATION PROGRESSIVE depuis l'ancienne base (sans accès propriétaire à celle-ci).
-- Chaque joueur relit, avec SA session de l'ancienne base, ce que la 4.7 lui montrait déjà (ses groupes : nom, code ; son meilleur
-- score dans ces groupes), puis l'envoie ici par lr_recover. Le serveur ne peut pas vérifier ces données auprès de l'ancienne base :
--  · groupes : la connaissance du CODE donne le droit d'entrer, exactement comme lr_join_group dans l'ancienne base. Un groupe repris
--    garde son code s'il est libre, sinon reçoit un nouveau code ; les membres suivants le rejoignent avec le même code (aucun doublon).
--  · scores : rangés à part (luma.legacy_scores), affichés « ancien, non vérifié », jamais mêlés aux scores validés (luma.scores).
-- Idempotent : relancer lr_recover ne crée ni groupe ni score en double. Une seule transaction par appel.
-- Additive : aucune table existante modifiée ; lr_board renvoie en plus « ancien » pour chaque membre. Retour : retour-arriere/6-recuperation.sql.

create table if not exists luma.legacy_groups (
  old_id uuid primary key,                 -- identifiant du groupe dans l'ancienne base (vu par ses membres)
  group_id uuid not null references luma.groups(id) on delete cascade,
  code text not null check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),  -- code de l'ancienne base : seul sésame pour s'y rattacher
  owner_claimed boolean not null default false, -- le créateur déclaré de l'ancien groupe est déjà revenu
  created_at timestamptz not null default now()
);
create index if not exists legacy_groups_group on luma.legacy_groups(group_id);

create table if not exists luma.legacy_scores (
  user_id uuid not null references luma.players(user_id) on delete cascade,
  mode text not null check (mode in ('run', 'battle')),
  score bigint not null check (score between 0 and 1000000000),
  dist bigint not null default 0 check (dist between 0 and 100000000),
  wave int not null default 0 check (wave between 0 and 10000),
  kills int not null default 0 check (kills between 0 and 10000000),
  old_user uuid not null,                  -- identité invitée de l'ancienne base (jamais affichée)
  recovered_at timestamptz not null default now(),
  primary key (user_id, mode),
  unique (old_user, mode)                  -- une ancienne identité ne nourrit qu'un seul compte
);

-- Journal sans donnée sensible : qui a récupéré, quand, combien (ni code, ni nom, ni jeton).
create table if not exists luma.recoveries (
  user_id uuid primary key references luma.players(user_id) on delete cascade,
  old_user uuid not null unique,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  runs int not null default 1,
  groups int not null default 0,
  scores int not null default 0
);

alter table luma.legacy_groups enable row level security;
alter table luma.legacy_scores enable row level security;
alter table luma.recoveries enable row level security;
revoke all on luma.legacy_groups, luma.legacy_scores, luma.recoveries from public, anon, authenticated;

-- p_groups : [{ "old_id": uuid, "name": text, "code": text, "owner": bool }] (10 au plus, comme la limite de l'ancienne base)
-- p_scores : { "run": { "score", "dist" }, "battle": { "score", "wave", "kills" } } (chaque mode facultatif)
create or replace function public.lr_recover(p_old_user uuid, p_groups json, p_scores json) returns json
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := luma.player(); g json; oid uuid; nm text; cd text; own boolean; lg luma.legacy_groups; gid uuid; st text;
  out_groups jsonb := '[]'::jsonb; nscores int := 0; m text; sc json; other uuid; blocked boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 0));
  if p_old_user is null then raise exception 'donnees_invalides'; end if;
  if p_groups is not null and json_typeof(p_groups) <> 'array' then raise exception 'donnees_invalides'; end if;
  if json_array_length(coalesce(p_groups, '[]'::json)) > 10 then raise exception 'donnees_invalides'; end if;
  -- Une ancienne identité déjà reprise par un AUTRE compte : ses scores ne sont pas repris une seconde fois.
  select user_id into other from luma.recoveries where old_user = p_old_user and user_id <> u;
  delete from luma.bad_codes where user_id = u and at < now() - interval '1 day';
  blocked := (select count(*) from luma.bad_codes where user_id = u and at > now() - interval '15 minutes') >= 8;

  for g in select * from json_array_elements(coalesce(p_groups, '[]'::json)) loop
    st := null; gid := null;
    begin
      oid := (g->>'old_id')::uuid;
    exception when others then oid := null;
    end;
    nm := btrim(coalesce(g->>'name', ''));
    cd := upper(regexp_replace(coalesce(g->>'code', ''), '[^A-Za-z0-9]', '', 'g'));
    own := coalesce((g->>'owner')::boolean, false);
    if oid is null or cd !~ '^[A-HJ-NP-Z2-9]{10}$' or char_length(nm) not between 3 and 24 then st := 'invalide';
    elsif blocked then st := 'trop_d_essais';
    else
      perform pg_advisory_xact_lock(hashtextextended(oid::text, 1)); -- deux membres en même temps : un seul groupe recréé
      select * into lg from luma.legacy_groups where old_id = oid;
      if found then
        if lg.code <> cd then
          insert into luma.bad_codes(user_id) values (u); st := 'refuse';   -- identifiant connu mais mauvais code : comme un mauvais code
        elsif exists (select 1 from luma.members where group_id = lg.group_id and user_id = u) then
          gid := lg.group_id; st := 'deja';
        elsif (select count(*) from luma.members where group_id = lg.group_id) >= 30 then st := 'groupe_plein';
        elsif (select count(*) from luma.members where user_id = u) >= 10 then st := 'trop_de_groupes';
        else
          insert into luma.members(group_id, user_id) values (lg.group_id, u); gid := lg.group_id; st := 'rejoint';
        end if;
        -- Le créateur déclaré de l'ancien groupe reprend la main s'il revient après un simple membre (une seule fois).
        if gid is not null and own and not lg.owner_claimed then
          update luma.groups set owner = u where id = gid;
          update luma.legacy_groups set owner_claimed = true where old_id = oid;
          if st = 'rejoint' then st := 'rejoint_createur'; end if;
        end if;
      elsif (select count(*) from luma.groups where owner = u) >= 3 or (select count(*) from luma.members where user_id = u) >= 10 then
        st := 'trop_de_groupes';
      else
        if exists (select 1 from luma.groups where code = cd) then   -- code déjà pris ici : jamais de rattachement à un groupe étranger
          insert into luma.groups(name, code, owner) values (nm, luma.new_code(), u) returning id into gid; st := 'nouveau_code';
        else
          insert into luma.groups(name, code, owner) values (nm, cd, u) returning id into gid; st := 'recree';
        end if;
        insert into luma.members(group_id, user_id) values (gid, u);
        insert into luma.legacy_groups(old_id, group_id, code, owner_claimed) values (oid, gid, cd, own);
      end if;
    end if;
    out_groups := out_groups || jsonb_build_array(jsonb_build_object('old_id', oid, 'status', st, 'id', gid,
      'code', (select code from luma.groups where id = gid)));
  end loop;

  if other is null and p_scores is not null and json_typeof(p_scores) = 'object' then
    for m in select unnest(array['run', 'battle']) loop
      sc := p_scores->m;
      if sc is not null and json_typeof(sc) = 'object' and (sc->>'score') ~ '^\d{1,10}$' then
        begin
          insert into luma.legacy_scores(user_id, mode, score, dist, wave, kills, old_user)
          values (u, m, (sc->>'score')::bigint, coalesce((sc->>'dist')::bigint, 0), coalesce((sc->>'wave')::int, 0), coalesce((sc->>'kills')::int, 0), p_old_user)
          on conflict (user_id, mode) do update set score = greatest(luma.legacy_scores.score, excluded.score),
            dist = greatest(luma.legacy_scores.dist, excluded.dist), wave = greatest(luma.legacy_scores.wave, excluded.wave),
            kills = greatest(luma.legacy_scores.kills, excluded.kills)
            where luma.legacy_scores.old_user = excluded.old_user;
          nscores := nscores + 1;
        exception when check_violation or invalid_text_representation or numeric_value_out_of_range or unique_violation then null; -- valeur hors bornes : ignorée
        end;
      end if;
    end loop;
  end if;

  if other is null then
    insert into luma.recoveries(user_id, old_user, groups, scores)
    values (u, p_old_user, (select count(*) from jsonb_array_elements(out_groups) x where x->>'id' is not null), nscores)
    on conflict (user_id) do update set last_at = now(), runs = luma.recoveries.runs + 1,
      groups = excluded.groups, scores = greatest(luma.recoveries.scores, excluded.scores)
      where luma.recoveries.old_user = excluded.old_user;
  end if;
  return json_build_object('groups', out_groups, 'scores', nscores, 'scores_refuses', other is not null, 'verifies', false);
end $$;

-- Classement d'un groupe : identique à 3.0, plus « ancien » (score repris, NON vérifié) pour chaque membre.
create or replace function public.lr_board(p_group uuid) returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.members where group_id = p_group and user_id = u) then raise exception 'pas_membre'; end if;
  return (select json_agg(json_build_object('id', p.user_id, 'name', p.name, 'avatar', p.avatar, 'me', p.user_id = u,
      'run', (select json_build_object('score', s.score, 'dist', s.dist) from luma.scores s where s.user_id = p.user_id and s.mode = 'run'),
      'battle', (select json_build_object('score', s.score, 'wave', s.wave, 'kills', s.kills) from luma.scores s where s.user_id = p.user_id and s.mode = 'battle'),
      'ancien', (select json_object_agg(l.mode, json_build_object('score', l.score, 'dist', l.dist, 'wave', l.wave, 'kills', l.kills)) from luma.legacy_scores l where l.user_id = p.user_id)
    ) order by m.joined_at)
    from luma.members m join luma.players p on p.user_id = m.user_id where m.group_id = p_group);
end $$;

revoke all on function public.lr_recover(uuid, json, json) from public, anon;
grant execute on function public.lr_recover(uuid, json, json) to authenticated;
revoke all on function public.lr_board(uuid) from public, anon;
grant execute on function public.lr_board(uuid) to authenticated;
