-- Kosongkan seluruh nomor telepon publik (belum ada yang valid)
update public.rw_officers set phone = '', updated_at = now() where phone <> '';
update public.rw_units set contact_phone = '', updated_at = now() where contact_phone <> '';

select
  (select count(*) from public.rw_officers where phone <> '') as nomor_pengurus,
  (select count(*) from public.rw_units where contact_phone <> '') as nomor_rt;
