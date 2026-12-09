-- Retour arrière de 20261210000000_recuperation.sql. Les GROUPES repris restent (ce sont des groupes ordinaires, avec leurs membres) :
-- rien de ce que les joueurs ont rejoint n'est supprimé. Seuls disparaissent les scores anciens (non vérifiés) et le journal.
begin;
drop function if exists public.lr_recover(uuid, json, json);
create or replace function public.lr_board(p_group uuid) returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := luma.uid();
begin
  if not exists (select 1 from luma.members where group_id = p_group and user_id = u) then raise exception 'pas_membre'; end if;
  return (select json_agg(json_build_object('id', p.user_id, 'name', p.name, 'avatar', p.avatar, 'me', p.user_id = u,
      'run', (select json_build_object('score', s.score, 'dist', s.dist) from luma.scores s where s.user_id = p.user_id and s.mode = 'run'),
      'battle', (select json_build_object('score', s.score, 'wave', s.wave, 'kills', s.kills) from luma.scores s where s.user_id = p.user_id and s.mode = 'battle')
    ) order by m.joined_at)
    from luma.members m join luma.players p on p.user_id = m.user_id where m.group_id = p_group);
end $$;
drop table if exists luma.legacy_scores, luma.recoveries, luma.legacy_groups;
commit;
