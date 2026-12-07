-- Luma Rush : classement MONDIAL (tous les joueurs). Script ADDITIF, à exécuter UNE fois par le propriétaire, après
-- 20261126000000_classement_prive.sql (seule migration nécessaire avant celle-ci ; la migration des signalements reste facultative).
-- Il ne crée aucun nouveau score : il relit les meilleurs scores déjà protégés par le classement entre amis (luma.scores : ticket de
-- partie à usage unique, durée mesurée par le serveur, bornes de vraisemblance). Rien n'est supprimé ni modifié dans les tables existantes.
-- Tout joueur ayant un profil y apparaît par défaut (décision 4.1) ; il peut s'en retirer à tout moment (Réglages), aussitôt appliqué.
-- Limite honnête : sans compte confirmé, l'identité est l'identité invitée de l'appareil ; un tricheur patient peut encore produire un
-- score vraisemblable. Le propriétaire peut masquer un joueur (modération).

create table luma.world_opt (
  user_id uuid primary key references luma.players(user_id) on delete cascade,
  visible boolean not null default true, -- false : le joueur s'est retiré du classement
  hidden boolean not null default false,  -- masqué par le propriétaire (modération)
  updated_at timestamptz not null default now()
);
alter table luma.world_opt enable row level security;
revoke all on luma.world_opt from public, anon, authenticated;
-- Ordre du classement : lecture rapide même avec beaucoup de joueurs.
create index if not exists scores_world on luma.scores(mode, wave desc, score desc, updated_at);

-- Propriétaire (modération). Même définition que la migration des signalements, qui peut être appliquée avant ou après celle-ci.
create table if not exists luma.owners (user_id uuid primary key references auth.users(id) on delete cascade);
alter table luma.owners enable row level security;
revoke all on luma.owners from public, anon, authenticated;
create or replace function luma.owner() returns void language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from luma.owners where user_id = luma.uid()) then raise exception 'interdit'; end if;
end $$;

-- Apparaître ou non dans le classement mondial (le profil du classement entre amis est requis : pseudo filtré par le jeu).
create function public.lr_world_optin(p_visible boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.players where user_id = u) then raise exception 'profil_requis'; end if;
  insert into luma.world_opt(user_id, visible) values (u, coalesce(p_visible, true))
  on conflict (user_id) do update set visible = excluded.visible, updated_at = now();
end $$;

-- Une page de 50 lignes et la position de l'appelant. Égalités : à résultat égal, le premier à l'avoir atteint passe devant.
-- BATTLE : vague d'abord, puis score. RUN : score. Aucun identifiant de joueur n'est renvoyé.
-- 4.8 : « legend » (badge LÉGENDE, vague 100) est calculé ici, à partir du seul meilleur score BATTLE déjà validé par le serveur
-- (ticket, durée mesurée, bornes) : vague ≥ 100. Aucune fonction ne permet au jeu de le déclarer lui-même.
create function public.lr_world_board(p_mode text, p_page int default 0) returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := luma.uid(); pg int := greatest(0, least(coalesce(p_page, 0), 200));
begin
  if p_mode is null or p_mode not in ('run', 'battle') then raise exception 'mode_invalide'; end if;
  return (with ranked as (
      select s.user_id, p.name, p.avatar, s.score, s.dist, s.wave, s.kills, s.updated_at,
        exists (select 1 from luma.scores l where l.user_id = s.user_id and l.mode = 'battle' and l.wave >= 100) as legend,
        row_number() over (order by case when p_mode = 'battle' then s.wave else 0 end desc, s.score desc, s.updated_at asc, s.user_id) as rank
      from luma.scores s join luma.players p on p.user_id = s.user_id left join luma.world_opt o on o.user_id = s.user_id
      where s.mode = p_mode and coalesce(o.visible, true) and not coalesce(o.hidden, false))
    select json_build_object(
      'total', (select count(*) from ranked),
      'size', 50,
      'rows', coalesce((select json_agg(json_build_object('rank', rank, 'name', name, 'avatar', avatar, 'score', score, 'dist', dist, 'wave', wave, 'kills', kills, 'legend', legend, 'me', user_id = u) order by rank)
        from ranked where rank > pg * 50 and rank <= pg * 50 + 50), '[]'::json),
      'me', (select json_build_object('rank', rank, 'score', score, 'dist', dist, 'wave', wave, 'legend', legend) from ranked where user_id = u),
      'scored', exists (select 1 from luma.scores where user_id = u and mode = p_mode),
      'hidden', coalesce((select hidden from luma.world_opt where user_id = u), false),
      'visible', coalesce((select visible from luma.world_opt where user_id = u), true)));
end $$;

-- Modération : le propriétaire voit les identifiants (jamais les joueurs), masque ou réaffiche un joueur.
create function public.lr_world_admin(p_mode text, p_page int default 0) returns json language plpgsql stable security definer set search_path = '' as $$
declare pg int := greatest(0, least(coalesce(p_page, 0), 200));
begin
  perform luma.owner();
  if p_mode is null or p_mode not in ('run', 'battle') then raise exception 'mode_invalide'; end if;
  return coalesce((select json_agg(r) from (
    select s.user_id as id, p.name, s.score, s.dist, s.wave, coalesce(o.visible, true) as visible, coalesce(o.hidden, false) as hidden
    from luma.scores s join luma.players p on p.user_id = s.user_id left join luma.world_opt o on o.user_id = s.user_id
    where s.mode = p_mode
    order by case when p_mode = 'battle' then s.wave else 0 end desc, s.score desc, s.updated_at asc, s.user_id
    offset pg * 100 limit 100) r), '[]'::json);
end $$;
create function public.lr_world_hide(p_user uuid, p_hidden boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform luma.owner();
  if not exists (select 1 from luma.players where user_id = p_user) then raise exception 'joueur_inconnu'; end if;
  insert into luma.world_opt(user_id, hidden) values (p_user, coalesce(p_hidden, true))
  on conflict (user_id) do update set hidden = excluded.hidden, updated_at = now();
end $$;

-- Permissions minimales : outils internes accessibles à personne, fonctions du classement aux seuls joueurs connectés.
revoke all on all functions in schema luma from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_world%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
