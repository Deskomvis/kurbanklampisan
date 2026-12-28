-- Portal RW 10 Klampisan — Update Draft Struktur Pengurus RW 10 Periode 2027–2031
-- Kelurahan Kaliancar | Periode 2027–2031
-- Jalankan di Supabase SQL Editor sebagai admin/postgres (tidak mengubah data pengurus RT).

delete from public.rw_officers where scope = 'rw';

insert into public.rw_officers (scope, role_title, name, phone, period, sort_order, notes, status)
values
  -- Pengurus Inti
  ('rw', 'Ketua RW 10', 'Bp. Fatkurohman Tri Hadi, S.M', '', '2027–2031', 1, 'Pengurus Inti (Draft 2027–2031)', 'published'),
  ('rw', 'Sekretaris', 'Bp. Danang Hariyanto, M.Pd', '', '2027–2031', 2, 'Pengurus Inti (Draft 2027–2031)', 'published'),
  ('rw', 'Bendahara', 'Bp. Asih Sudaryanto, S.Kep., Ns', '', '2027–2031', 3, 'Pengurus Inti (Draft 2027–2031)', 'published'),

  -- I. Bidang Keagamaan
  ('rw', 'I. Bidang Keagamaan', 'Bp. H. Gino, S.Pd., S.IP., M.Pd', '', '2027–2031', 4, 'Anggota 1 · Bidang Keagamaan', 'published'),
  ('rw', 'I. Bidang Keagamaan', 'Bp. Gimin, A.Ma', '', '2027–2031', 5, 'Anggota 2 · Bidang Keagamaan', 'published'),
  ('rw', 'I. Bidang Keagamaan', 'Bp. H. Hilman Suyatman', '', '2027–2031', 6, 'Anggota 3 · Bidang Keagamaan', 'published'),
  ('rw', 'I. Bidang Keagamaan', 'Bp. F. Suwardi', '', '2027–2031', 7, 'Anggota 4 · Bidang Keagamaan', 'published'),

  -- II. Bidang Sosial Kemasyarakatan
  ('rw', 'II. Bidang Sosial Kemasyarakatan', 'Bp. Muh Ruri', '+6281329000100', '2027–2031', 8, 'Anggota 1 · Bidang Sosial Kemasyarakatan', 'published'),
  ('rw', 'II. Bidang Sosial Kemasyarakatan', 'Bp. Sunaryo, S.E', '', '2027–2031', 9, 'Anggota 2 · Bidang Sosial Kemasyarakatan', 'published'),

  -- III. Bidang Pemuda, Olahraga dan Digitalisasi
  ('rw', 'III. Bidang Pemuda, Olahraga dan Digitalisasi', 'Bp. Soni Widi Nugroho, S.E., M.M', '', '2027–2031', 10, 'Anggota 1 · Pemuda, Olahraga & Digitalisasi', 'published'),
  ('rw', 'III. Bidang Pemuda, Olahraga dan Digitalisasi', 'Bp. Endar Rismono, S.Kom', '', '2027–2031', 11, 'Anggota 2 · Pemuda, Olahraga & Digitalisasi', 'published'),
  ('rw', 'III. Bidang Pemuda, Olahraga dan Digitalisasi', 'Bp. Rezha Adi Nugroho, S.Pd', '+6285741813147', '2027–2031', 12, 'Anggota 3 · Pemuda, Olahraga & Digitalisasi', 'published'),

  -- IV. Bidang Keamanan, Ketertiban dan Kebersihan
  ('rw', 'IV. Bidang Keamanan, Ketertiban dan Kebersihan', 'Bp. H. Sudarna, S.E., M.M', '', '2027–2031', 13, 'Anggota 1 · Keamanan, Ketertiban & Kebersihan', 'published'),
  ('rw', 'IV. Bidang Keamanan, Ketertiban dan Kebersihan', 'Bp. Yuliadi', '', '2027–2031', 14, 'Anggota 2 · Keamanan, Ketertiban & Kebersihan', 'published'),
  ('rw', 'IV. Bidang Keamanan, Ketertiban dan Kebersihan', 'Bp. Iwan Herdy Prasetyo', '', '2027–2031', 15, 'Anggota 3 · Keamanan, Ketertiban & Kebersihan', 'published');
