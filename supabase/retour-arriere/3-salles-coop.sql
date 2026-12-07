-- RETOUR ARRIÈRE de 20261201000100_salles_coop.sql — seulement en cas de problème, et avec ton accord.
-- Les salles ne contiennent que des messages de connexion temporaires : rien d'important n'est perdu, mais les parties
-- coop en ligne en cours sont coupées. Le jeu affiche alors que la coop en ligne n'est pas disponible.
begin;
drop function if exists public.lr_coop_create();
drop function if exists public.lr_coop_join(text);
drop function if exists public.lr_coop_send(text, text, jsonb);
drop function if exists public.lr_coop_poll(text);
drop function if exists public.lr_coop_close(text);
drop function if exists luma.coop_room(text);
drop function if exists luma.coop_sweep();
drop table if exists luma.coop_msgs;
drop table if exists luma.coop_rooms;
commit;
