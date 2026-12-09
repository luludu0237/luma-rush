-- Luma Rush 4.8 — l'avatar Luckenson (11e personnage) est accepté par le serveur.
-- Avant : le jeu proposait Luckenson comme avatar mais lr_set_profile le refusait (« profil_invalide »), ce qui bloquait le profil
-- en ligne, la création et l'entrée dans un groupe. Structure seulement, aucune donnée modifiée ; rejouable sans erreur.
alter table luma.players drop constraint if exists players_avatar_check;
alter table luma.players add constraint players_avatar_check
  check (avatar in ('luma','pixel','striker','bastion','kael','volt','nova','ossian','nocturne','spectre','luckenson'));
