-- Luma Rush — EXPORT DE SECOURS, LECTURE SEULE (si la CLI Supabase n'est pas utilisée). SQL Editor → Run, puis télécharger
-- le résultat (bouton d'export CSV de l'éditeur) et le garder hors du dépôt : il contient pseudos et identifiants invités.
-- Une ligne par table du classement privé : nombre de lignes et contenu complet en JSON. Ne modifie rien.
select 'players' as table_luma, count(*) as lignes, coalesce(json_agg(t), '[]') as contenu from luma.players t
union all select 'groups', count(*), coalesce(json_agg(t), '[]') from luma.groups t
union all select 'members', count(*), coalesce(json_agg(t), '[]') from luma.members t
union all select 'scores', count(*), coalesce(json_agg(t), '[]') from luma.scores t;
