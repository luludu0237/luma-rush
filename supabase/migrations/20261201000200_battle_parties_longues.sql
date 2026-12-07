-- Luma Rush 4.8 : parties BATTLE longues (vagues 100 à 150). Script ADDITIF, non appliqué. À exécuter après
-- 20261126000000_classement_prive.sql (et de préférence avec 20261201000000_classement_general.sql, dont le badge LÉGENDE en dépend).
-- Problème : le serveur refusait tout score de partie de plus de 2 h. Avec le Roi du Néant (vague 100), le mode Extrême
-- (25 boss jusqu'à la vague 150), les écrans d'atouts et les pauses, une vraie partie peut dépasser 2 h : son score était perdu.
-- Changement unique : la durée maximale d'une partie BATTLE passe à 8 h (RUN inchangé : 2 h). Toutes les autres vérifications
-- (ticket à usage unique, vagues par seconde, éliminations, score) sont identiques. Les droits d'exécution existants sont conservés.

create or replace function public.lr_submit_score(p_ticket uuid, p_score int, p_dist int, p_wave int, p_kills int) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.player(); t luma.tickets; secs numeric; plausible boolean; best boolean;
begin
  select * into t from luma.tickets where id = p_ticket and user_id = u for update;
  if t.id is null then raise exception 'ticket_invalide'; end if;
  if t.used then raise exception 'ticket_deja_utilise'; end if;
  update luma.tickets set used = true where id = t.id;
  secs := extract(epoch from now() - t.started_at);
  if p_score is null or p_dist is null or p_wave is null or p_kills is null or least(p_score, p_dist, p_wave, p_kills) < 0 or secs > (case when t.mode = 'battle' then 28800 else 7200 end) then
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
