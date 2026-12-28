-- Pergantian Ketua RT: RT 01 = Bp. Andy Baroto, RT 02 = Bp. Sukiyat
update public.rw_units set leader_name = 'Bp. Andy Baroto', updated_at = now() where id = 'rt-01';
update public.rw_units set leader_name = 'Bp. Sukiyat', updated_at = now() where id = 'rt-02';

update public.rw_officers set name = 'Bp. Andy Baroto', updated_at = now()
  where scope = 'rt-01' and role_title ilike 'Ketua RT%';
update public.rw_officers set name = 'Bp. Sukiyat', updated_at = now()
  where scope = 'rt-02' and role_title ilike 'Ketua RT%';

update public.rw_user_roles set display_name = 'Bp. Andy Baroto (Ketua RT 01)', updated_at = now()
  where role = 'rt_admin' and rt_id = 'rt-01';
update public.rw_user_roles set display_name = 'Bp. Sukiyat (Ketua RT 02)', updated_at = now()
  where role = 'rt_admin' and rt_id = 'rt-02';

select id, leader_name from public.rw_units order by id;
