-- Luma Rush — COMPARAISON ANCIENNE / NOUVELLE BASE, LECTURE SEULE. À lancer sur les deux bases : les lignes doivent être identiques.
-- Pour chaque table : nombre de lignes et empreinte MD5 du contenu trié (tables absentes : « absente »).
select t as table_, case when to_regclass(t) is null then 'absente' else
  (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %s', t), false, true, '')))[1]::text || ' lignes · ' ||
  (xpath('/row/h/text()', query_to_xml(format('select md5(coalesce(string_agg(x::text, ''|'' order by x::text), '''')) as h from %s x', t), false, true, '')))[1]::text
  end as contenu
from unnest(array['auth.users', 'luma.players', 'luma.groups', 'luma.members', 'luma.scores', 'luma.tickets', 'luma.bad_codes',
                  'luma.world_opt', 'luma.owners', 'luma.reports', 'luma.coop_rooms', 'luma.coop_msgs']) t
order by 1;
