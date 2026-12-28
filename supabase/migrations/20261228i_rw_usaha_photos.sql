-- Penyimpanan foto usaha warga: publik boleh lihat, hanya pengurus RT ybs / RW yang unggah
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('usaha-photos', 'usaha-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Pengurus unggah foto usaha" on storage.objects;
create policy "Pengurus unggah foto usaha"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'usaha-photos'
    and public.can_manage_rw_scope((storage.foldername(name))[1])
  );
