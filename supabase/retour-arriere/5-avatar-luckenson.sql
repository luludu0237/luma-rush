-- Retour arrière de 20261209000000_avatar_luckenson.sql : les joueurs à l'avatar Luckenson repassent sur Luma, puis l'ancienne règle revient.
begin;
update luma.players set avatar = 'luma' where avatar = 'luckenson';
alter table luma.players drop constraint if exists players_avatar_check;
alter table luma.players add constraint players_avatar_check
  check (avatar in ('luma','pixel','striker','bastion','kael','volt','nova','ossian','nocturne','spectre'));
commit;
