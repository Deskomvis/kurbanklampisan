-- Portal RW 10 Klampisan — Tetapkan Hak Akses Admin RW 10, RT 01, dan RT 02
-- Jalankan di Supabase SQL Editor (otomatis mengambil UUID dari auth.users berdasarkan email).

insert into public.rw_user_roles (user_id, role, rt_id, display_name, is_verified)
select
  u.id,
  v.role,
  v.rt_id,
  v.display_name,
  true
from auth.users u
join (
  values
    ('adminrw10@klampisan.com', 'rw_admin', null::text, 'Admin RW 10 Klampisan'),
    ('adminrt01@klampisan.com', 'rt_admin', 'rt-01', 'Admin RT 01 Klampisan'),
    ('adminrt02@klampisan.com', 'rt_admin', 'rt-02', 'Admin RT 02 Klampisan')
) as v(email, role, rt_id, display_name)
  on lower(u.email) = lower(v.email)
on conflict (user_id) do update set
  role = excluded.role,
  rt_id = excluded.rt_id,
  display_name = excluded.display_name,
  is_verified = true,
  updated_at = now();

-- Cek hasil penetapan role
select u.email, r.role, r.rt_id, r.display_name, r.is_verified
from public.rw_user_roles r
join auth.users u on u.id = r.user_id
order by r.role, r.rt_id nulls first;
