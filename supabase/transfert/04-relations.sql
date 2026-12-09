-- Luma Rush — RELATIONS APRÈS IMPORT, LECTURE SEULE. Chaque ligne doit valoir 0 (aucune donnée orpheline).
select 'joueurs sans compte Auth' as controle, count(*) as orphelins from luma.players p where not exists (select 1 from auth.users u where u.id = p.user_id)
union all select 'identités sans compte', count(*) from auth.identities i where not exists (select 1 from auth.users u where u.id = i.user_id)
union all select 'sessions sans compte', count(*) from auth.sessions s where not exists (select 1 from auth.users u where u.id = s.user_id)
union all select 'jetons sans session', count(*) from auth.refresh_tokens t where t.session_id is not null and not exists (select 1 from auth.sessions s where s.id = t.session_id)
union all select 'membres sans groupe', count(*) from luma.members m where not exists (select 1 from luma.groups g where g.id = m.group_id)
union all select 'membres sans joueur', count(*) from luma.members m where not exists (select 1 from luma.players p where p.user_id = m.user_id)
union all select 'groupes sans créateur', count(*) from luma.groups g where not exists (select 1 from auth.users u where u.id = g.owner)
union all select 'scores sans compte', count(*) from luma.scores s where not exists (select 1 from auth.users u where u.id = s.user_id)
union all select 'signalements sans compte', count(*) from luma.reports r where not exists (select 1 from auth.users u where u.id = r.user_id)
union all select 'salles coop sans hôte', count(*) from luma.coop_rooms c where not exists (select 1 from auth.users u where u.id = c.host)
union all select 'séquences en retard', count(*) from (
  select 'auth.refresh_tokens' t, (select coalesce(max(id), 0) from auth.refresh_tokens) mx, (select last_value from auth.refresh_tokens_id_seq) lv
  union all select 'luma.coop_msgs', (select coalesce(max(id), 0) from luma.coop_msgs), (select last_value from luma.coop_msgs_id_seq)) s where lv < mx
order by 1;
