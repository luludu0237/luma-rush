-- Retours des joueurs et signalements de bugs. Ajoute des objets au schéma « luma » ; ne supprime et ne modifie rien.
-- À exécuter après la migration du classement. Lecture réservée au propriétaire (table luma.owners).
create table luma.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade, -- identité invitée : sert aux limites anti-abus, jamais affichée
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('bug','avis','amelioration','suggestion','note')),
  mode text not null check (mode in ('aventure','battle','multi','run','autre')),
  rating smallint check (rating between 1 and 5),
  name text not null,
  message text not null,
  version text not null,
  device text not null,
  shot text,
  status text not null default 'nouveau' check (status in ('nouveau','en_cours','corrige','ecarte')),
  severity text not null default 'a_trier' check (severity in ('a_trier','mineur','genant','bloquant')),
  topic text not null default '', -- sujet choisi par le propriétaire pour regrouper les bugs récurrents
  notif text not null default 'non_configuree' check (notif in ('non_configuree','demandee','erreur'))
);
create index reports_user on luma.reports(user_id, created_at);
create index reports_date on luma.reports(created_at);
create table if not exists luma.owners (user_id uuid primary key references auth.users(id) on delete cascade);
alter table luma.reports enable row level security;
alter table luma.owners enable row level security;
revoke all on luma.reports, luma.owners from public, anon, authenticated;

-- Texte libre : on retire les caractères de contrôle et on masque adresses e-mail et longs numéros (téléphone, carte).
create function luma.clean(p text, p_max int) returns text language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(p, ''),
    '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}', '[adresse masquée]', 'g'),
    '\+?[0-9]([ .-]?[0-9]){8,}', '[numéro masqué]', 'g'),
    '[\x01-\x09\x0b-\x1f\x7f]', ' ', 'g')), p_max)
$$;

-- Notification au propriétaire par Telegram (facultative). Le jeton du robot est lu dans le coffre du serveur (Vault) :
-- il n'est jamais dans le jeu ni dans le dépôt. Un échec de notification ne fait jamais perdre le signalement.
create function luma.notify_report() returns trigger language plpgsql security definer set search_path = '' as $$
declare token text; chat text; msg text;
begin
  begin
    execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into token using 'lr_telegram_token';
    execute 'select decrypted_secret from vault.decrypted_secrets where name = $1' into chat using 'lr_telegram_chat';
    if token is not null and chat is not null then
      msg := concat_ws(E'\n',
        'Luma Rush · ' || new.kind || ' · ' || new.mode || coalesce(' · ' || new.rating || '/5', ''),
        'Pseudo : ' || new.name,
        'Date : ' || to_char(new.created_at at time zone 'Europe/Paris', 'DD/MM/YYYY HH24:MI'),
        'Version : ' || new.version || ' · ' || new.device,
        'Capture : ' || case when new.shot is null then 'non' else 'oui (page de gestion)' end,
        '', left(new.message, 900));
      execute 'select net.http_post(url := $1, body := $2)'
        using 'https://api.telegram.org/bot' || token || '/sendMessage', jsonb_build_object('chat_id', chat, 'text', msg);
      new.notif := 'demandee'; -- mise en file : la livraison par Telegram n'est pas confirmée ici
    end if;
  exception
    when invalid_schema_name or undefined_table or undefined_function then new.notif := 'non_configuree';
    when others then new.notif := 'erreur';
  end;
  return new;
end $$;
create trigger reports_notify before insert on luma.reports for each row execute function luma.notify_report();

create function public.lr_report(p_kind text, p_mode text, p_message text, p_name text, p_version text, p_device text, p_rating int default null, p_shot text default null)
returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := luma.uid(); m text := luma.clean(p_message, 1500); found_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('lr_report', 0)); -- les limites ne se contournent pas avec des appels simultanés
  if p_kind is null or p_kind not in ('bug','avis','amelioration','suggestion','note') or p_mode is null or p_mode not in ('aventure','battle','multi','run','autre') then raise exception 'signalement_invalide'; end if;
  if (p_kind = 'note' and (p_rating is null or p_rating not between 1 and 5)) or (p_kind <> 'note' and char_length(m) < 5) then raise exception 'signalement_invalide'; end if;
  if p_shot is not null and (char_length(p_shot) > 300000 or p_shot !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then raise exception 'capture_refusee'; end if;
  -- Renvoi du même message (réponse perdue en route) : on confirme l'original sans créer de doublon.
  select id into found_id from luma.reports where user_id = u and kind = p_kind and message = m and rating is not distinct from (case when p_kind = 'note' then p_rating end)
    and created_at > now() - interval '1 day' limit 1;
  if found_id is not null then return json_build_object('id', found_id, 'duplicate', true); end if;
  if (select count(*) from luma.reports where user_id = u and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from luma.reports where user_id = u and created_at > now() - interval '1 day') >= 10 then raise exception 'trop_de_signalements'; end if;
  -- Les identités invitées sont faciles à recréer : plafonds globaux pour protéger la base gratuite et ton téléphone.
  if (select count(*) from luma.reports where created_at > now() - interval '1 day') >= 200
     or (p_shot is not null and (select count(*) from luma.reports where shot is not null and created_at > now() - interval '1 day') >= 40) then raise exception 'trop_de_signalements'; end if;
  insert into luma.reports(user_id, kind, mode, rating, name, message, version, device, shot)
  values (u, p_kind, p_mode, case when p_kind = 'note' then p_rating end, coalesce(nullif(luma.clean(p_name, 24), ''), 'Joueur'), m,
    luma.clean(p_version, 20), luma.clean(p_device, 160), p_shot) returning id into found_id;
  return json_build_object('id', found_id, 'duplicate', false);
end $$;

create or replace function luma.owner() returns void language plpgsql stable set search_path = '' as $$
begin
  if not exists (select 1 from luma.owners where user_id = luma.uid()) then raise exception 'interdit'; end if;
end $$;

create function public.lr_reports_list(p_status text default null) returns json language plpgsql security definer set search_path = '' as $$
begin
  perform luma.owner();
  return json_build_object(
    'reports', (select coalesce(json_agg(r order by r.created_at desc), '[]'::json) from (
      select id, created_at, kind, mode, rating, name, message, version, device, status, severity, topic, notif, shot is not null as has_shot
      from luma.reports where p_status is null or status = p_status order by created_at desc limit 200) r),
    'topics', (select coalesce(json_agg(t order by t.total desc, t.topic), '[]'::json) from (
      select topic, count(*) as total, count(*) filter (where status in ('nouveau','en_cours')) as open from luma.reports where topic <> '' group by topic) t));
end $$;

create function public.lr_report_shot(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
begin
  perform luma.owner();
  return (select shot from luma.reports where id = p_id);
end $$;

create function public.lr_report_update(p_id uuid, p_status text, p_severity text, p_topic text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform luma.owner();
  update luma.reports set status = p_status, severity = p_severity, topic = luma.clean(p_topic, 60) where id = p_id;
  if not found then raise exception 'introuvable'; end if;
end $$;

-- Comme pour le classement : rien pour les visiteurs, outils internes pour personne.
revoke all on all functions in schema luma from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'lr\_report%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
