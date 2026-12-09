-- 4.8 : l'avatar Luckenson est accepté (migration 20261209000000), un avatar inconnu reste refusé.
select t_as('a');
select lr_set_profile('Testeur', 'luckenson');
select t_ok((select avatar from luma.players where user_id = '00000000-0000-0000-0000-00000000000a') = 'luckenson', 'avatar Luckenson accepté');
do $$ begin perform public.lr_set_profile('Testeur', 'inconnu'); raise exception 'ECHEC : avatar inconnu accepté'; exception when others then if sqlerrm <> 'profil_invalide' then raise; end if; end $$;
reset role;
select 'TOUS LES TESTS SQL REUSSIS (avatar Luckenson)';
