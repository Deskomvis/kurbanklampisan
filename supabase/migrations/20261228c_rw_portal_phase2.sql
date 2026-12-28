-- Portal RW 10 Klampisan — Tahap 2: Operasional Warga
-- Tabel: Arsip Dokumen, Jadwal Ronda & Absensi, Inventaris & Peminjaman Aset, Forum & Pengaduan Warga

-- 12. Arsip Dokumen (surat masuk/keluar, notulen rapat, SK, laporan)
create table if not exists public.rw_documents (
  id uuid primary key default gen_random_uuid(),
  scope text not null, -- 'rw' atau id unit RT ('rt-01', 'rt-02', ...)
  category text not null check (category in ('Surat Masuk', 'Surat Keluar', 'Notulen Rapat', 'SK / Peraturan', 'Laporan')),
  doc_number text not null default '',
  title text not null,
  doc_date date not null default current_date,
  sender_or_target text not null default '',
  summary text not null default '',
  file_url text,
  status text not null default 'published' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

-- 13. Jadwal Ronda & Absensi Kehadiran
create table if not exists public.rw_patrol_schedules (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  day_of_week text not null check (day_of_week in ('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')),
  post_name text not null,
  schedule_date date not null default current_date,
  members jsonb not null default '[]'::jsonb,
  notes text,
  updated_at timestamptz not null default now()
);

-- 14. Inventaris Aset RW & RT
create table if not exists public.rw_inventory_items (
  id uuid primary key default gen_random_uuid(),
  scope text not null, -- 'rw' atau id unit RT
  name text not null,
  category text not null check (category in ('Tenda & Terpal', 'Kursi & Meja', 'Sound System', 'Peralatan Masak', 'Lainnya')),
  total_qty integer not null default 1 check (total_qty >= 0),
  available_qty integer not null default 1 check (available_qty >= 0),
  condition text not null default 'Baik' check (condition in ('Baik', 'Perlu Perbaikan', 'Rusak')),
  location text not null default '',
  notes text,
  updated_at timestamptz not null default now()
);

-- 15. Peminjaman Aset
create table if not exists public.rw_asset_loans (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.rw_inventory_items(id) on delete set null,
  asset_name text not null,
  rt_id text not null references public.rw_units(id) on delete cascade,
  borrower_name text not null,
  borrower_phone text not null default '',
  quantity integer not null default 1 check (quantity >= 1),
  borrow_date date not null default current_date,
  return_date date not null default current_date,
  purpose text not null default '',
  status text not null default 'menunggu' check (status in ('menunggu', 'dipinjam', 'dikembalikan', 'ditolak')),
  updated_at timestamptz not null default now()
);

-- 16. Forum & Pengaduan Lingkungan
create table if not exists public.rw_citizen_reports (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  type text not null default 'Pengaduan' check (type in ('Pengaduan', 'Usulan', 'Diskusi')),
  category text not null default 'Umum' check (category in ('Infrastruktur', 'Kebersihan', 'Keamanan', 'Sosial', 'Umum')),
  title text not null,
  description text not null,
  reporter_name text not null,
  reporter_phone text,
  location text,
  status text not null default 'baru' check (status in ('baru', 'diproses', 'selesai')),
  response text,
  responded_by text,
  responded_at timestamptz,
  votes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.rw_documents enable row level security;
alter table public.rw_patrol_schedules enable row level security;
alter table public.rw_inventory_items enable row level security;
alter table public.rw_asset_loans enable row level security;
alter table public.rw_citizen_reports enable row level security;

-- Policy: rw_documents
drop policy if exists "Publik baca arsip published" on public.rw_documents;
create policy "Publik baca arsip published"
  on public.rw_documents for select
  using (status = 'published' or public.can_manage_rw_scope(scope));
drop policy if exists "Pengurus kelola arsip scope sendiri" on public.rw_documents;
create policy "Pengurus kelola arsip scope sendiri"
  on public.rw_documents for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Policy: rw_patrol_schedules
drop policy if exists "Publik baca jadwal ronda" on public.rw_patrol_schedules;
create policy "Publik baca jadwal ronda"
  on public.rw_patrol_schedules for select using (true);
drop policy if exists "Pengurus kelola jadwal ronda scope sendiri" on public.rw_patrol_schedules;
create policy "Pengurus kelola jadwal ronda scope sendiri"
  on public.rw_patrol_schedules for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_inventory_items
drop policy if exists "Publik baca daftar inventaris" on public.rw_inventory_items;
create policy "Publik baca daftar inventaris"
  on public.rw_inventory_items for select using (true);
drop policy if exists "Pengurus kelola inventaris scope sendiri" on public.rw_inventory_items;
create policy "Pengurus kelola inventaris scope sendiri"
  on public.rw_inventory_items for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Policy: rw_asset_loans
drop policy if exists "Publik ajukan pinjaman aset berstatus menunggu" on public.rw_asset_loans;
create policy "Publik ajukan pinjaman aset berstatus menunggu"
  on public.rw_asset_loans for insert
  with check (status = 'menunggu');
drop policy if exists "Pengurus kelola pinjaman scope sendiri" on public.rw_asset_loans;
create policy "Pengurus kelola pinjaman scope sendiri"
  on public.rw_asset_loans for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_citizen_reports
drop policy if exists "Publik baca forum dan pengaduan" on public.rw_citizen_reports;
create policy "Publik baca forum dan pengaduan"
  on public.rw_citizen_reports for select using (true);
drop policy if exists "Publik kirim pengaduan berstatus baru" on public.rw_citizen_reports;
create policy "Publik kirim pengaduan berstatus baru"
  on public.rw_citizen_reports for insert
  with check (status = 'baru');
drop policy if exists "Pengurus tanggapi dan kelola pengaduan scope sendiri" on public.rw_citizen_reports;
create policy "Pengurus tanggapi dan kelola pengaduan scope sendiri"
  on public.rw_citizen_reports for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));
