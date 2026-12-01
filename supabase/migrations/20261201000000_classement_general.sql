-- Luma Rush : classement général (tous les joueurs). Script ADDITIF, non appliqué : à exécuter par le propriétaire.
-- Il réutilise les meilleurs scores déjà protégés par le classement entre amis (luma.scores : ticket de partie à usage
-- unique, durée mesurée par le serveur, bornes de vraisemblance). Tout joueur ayant un profil y apparaît par défaut (4.1) ;
-- il peut s'en retirer à tout moment (Réglages), et son choix s'applique aussitôt.
-- Limite honnête : sans compte confirmé, l'identité est l'identité invitée de l'appareil ; un tricheur patient peut
-- encore produire un score vraisemblable. Le classement est donc annoncé « non garanti » et le propriétaire peut masquer un joueur.

create table luma.world_opt (
  user_id uuid primary key references luma.players(user_id) on delete cascade,
  visible boolean not null default true, -- false : le joueur s'est retiré du classement
  hidden boolean not null default false,  -- masqué par le propriétaire (modération)
  updated_at timestamptz not null default now()
);
alter table luma.world_opt enable row level security;
revoke all on luma.world_opt from public, anon, authenticated;

-- Apparaître ou non dans le classement général (le profil du classement entre amis est requis : pseudo filtré).
create function public.lr_world_optin(p_visible boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.players where user_id = u) then raise exception 'profil_requis'; end if;
  insert into luma.world_opt(user_id, visible) values (u, coalesce(p_visible, true))
  on conflict (user_id) do update set visible = excluded.visible, updated_at = now();
end $$;

-- Une page de 50 lignes et la position de l'appelant. Égalités : à score égal, le premier à l'avoir atteint passe devant.
-- BATTLE : vague d'abord, puis score. RUN : score.
create function public.lr_world_board(p_mode text, p_page int default 0) returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := luma.uid(); pg int := greatest(0, least(coalesce(p_page, 0), 200));
begin
  if p_mode not in ('run', 'battle') then raise exception 'mode_invalide'; end if;
  return (with ranked as (
      select s.user_id, p.name, p.avatar, s.score, s.dist, s.wave, s.kills, s.updated_at,
        row_number() over (order by case when p_mode = 'battle' then s.wave else 0 end desc, s.score desc, s.updated_at asc, s.user_id) as rank
      from luma.scores s join luma.players p on p.user_id = s.user_id left join luma.world_opt o on o.user_id = s.user_id
      where s.mode = p_mode and coalesce(o.visible, true) and not coalesce(o.hidden, false))
    select json_build_object(
      'total', (select count(*) from ranked),
      'rows', coalesce((select json_agg(json_build_object('rank', rank, 'name', name, 'avatar', avatar, 'score', score, 'dist', dist, 'wave', wave, 'kills', kills, 'me', user_id = u) order by rank)
        from ranked where rank > pg * 50 and rank <= pg * 50 + 50), '[]'::json),
      'me', (select json_build_object('rank', rank, 'score', score, 'wave', wave) from ranked where user_id = u),
      'visible', coalesce((select visible from luma.world_opt where user_id = u), true)));
end $$;

-- Modération : le propriétaire (luma.owners, migration des signalements) masque ou réaffiche un joueur.
create function public.lr_world_hide(p_user uuid, p_hidden boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform luma.owner();
  insert into luma.world_opt(user_id, hidden) values (p_user, coalesce(p_hidden, true))
  on conflict (user_id) do update set hidden = excluded.hidden, updated_at = now();
end $$;

revoke all on all functions in schema luma from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_world%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
