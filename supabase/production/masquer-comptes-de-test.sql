-- Luma Rush 4.8 — MASQUER LES COMPTES DE TEST du classement mondial. ÉCRITURE en production : seulement avec ton accord,
-- APRÈS la migration 20261201000000_classement_general.sql. Ne supprime rien : comptes et scores restent, ils ne sont plus
-- affichés au classement mondial (réversible : même requête avec « false »). Le classement entre amis n'est pas concerné.
-- Filtre prudent : comptes invités uniquement, pseudo exact « Test … » (relevé du 26/11/2026), créés avant le 1er décembre 2026.
begin;
insert into luma.world_opt(user_id, hidden)
select p.user_id, true
from luma.players p join auth.users u on u.id = p.user_id
where u.is_anonymous and u.created_at < '2026-12-01'
  and p.name in ('Test Alice', 'Test Bob', 'Test Eve', 'Test Carla', 'Test Dan', 'Test Site')
on conflict (user_id) do update set hidden = true, updated_at = now();
commit;
-- Contrôle (lecture) : attendu 9 d'après le relevé du 26/11 (8 comptes + « Test Site »).
select count(*) as comptes_de_test_masques from luma.world_opt o join luma.players p on p.user_id = o.user_id where o.hidden and p.name like 'Test %';
