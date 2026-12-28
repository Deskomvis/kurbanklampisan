-- Portal RW 10 Klampisan — Skema Database & Row Level Security (RLS)
-- Jalankan migrasi ini di project Supabase aktif Anda saat siap pindah dari mode lokal ke Supabase live.

create extension if not exists "pgcrypto";

-- 1. Tabel Unit RT (Multi-RT dalam 1 RW)
create table if not exists public.rw_units (
  id text primary key, -- contoh: 'rt-01', 'rt-02'
  code text not null unique, -- contoh: 'RT 01'
  name text not null,
  leader_name text not null default '',
  contact_phone text not null default '',
  households_count integer not null default 0 check (households_count >= 0),
  residents_count integer not null default 0 check (residents_count >= 0),
  description text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. Tabel Peran Pengguna (terhubung ke auth.users Supabase)
create table if not exists public.rw_user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('rw_admin', 'rt_admin', 'bendahara', 'sekretaris', 'warga')),
  rt_id text references public.rw_units(id) on delete set null,
  display_name text not null default '',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper functions untuk kebijakan RLS
create or replace function public.current_rw_role()
returns text language sql stable security definer as $$
  select role from public.rw_user_roles
  where user_id = auth.uid() and is_verified = true
  limit 1;
$$;

create or replace function public.current_rw_rt_id()
returns text language sql stable security definer as $$
  select rt_id from public.rw_user_roles
  where user_id = auth.uid() and is_verified = true
  limit 1;
$$;

create or replace function public.can_manage_rw_scope(target_scope text)
returns boolean language sql stable security definer as $$
  select
    case
      when public.current_rw_role() = 'rw_admin' then true
      when public.current_rw_role() in ('rt_admin', 'bendahara', 'sekretaris')
           and public.current_rw_rt_id() = target_scope then true
      else false
    end;
$$;

-- 3. Struktur Kepengurusan RW & RT
create table if not exists public.rw_officers (
  id uuid primary key default gen_random_uuid(),
  scope text not null, -- 'rw' atau id unit RT ('rt-01', 'rt-02', ...)
  role_title text not null,
  name text not null,
  phone text not null default '',
  period text not null default '2024–2029',
  sort_order integer not null default 1,
  notes text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

-- 4. Transparansi Keuangan RW & RT
create table if not exists public.rw_finances (
  id uuid primary key default gen_random_uuid(),
  scope text not null, -- 'rw' atau id unit RT
  tx_date date not null default current_date,
  type text not null check (type in ('pemasukan', 'pengeluaran')),
  category text not null,
  description text not null,
  amount bigint not null check (amount >= 0),
  recorded_by text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

-- 5. Aktivitas / Kabar Warga RW & RT
create table if not exists public.rw_activities (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  title text not null,
  category text not null check (category in ('Kegiatan', 'Sosial', 'Pembangunan', 'Agenda')),
  activity_date date not null default current_date,
  location text not null default '',
  author text not null default '',
  summary text not null,
  image_url text,
  link text,
  likes integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

-- 6. Pengumuman RW & RT
create table if not exists public.rw_announcements (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  target_scope text not null default 'all', -- 'all' atau id unit RT
  letter_number text not null default '',
  title text not null,
  published_date date not null default current_date,
  priority text not null check (priority in ('Sangat Penting', 'Penting', 'Himbauan')),
  excerpt text not null,
  pinned boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  updated_at timestamptz not null default now()
);

-- Aktifkan Row Level Security di seluruh tabel
alter table public.rw_units enable row level security;
alter table public.rw_user_roles enable row level security;
alter table public.rw_officers enable row level security;
alter table public.rw_finances enable row level security;
alter table public.rw_activities enable row level security;
alter table public.rw_announcements enable row level security;

-- Policy: rw_units
create policy "Publik dapat membaca unit RT"
  on public.rw_units for select using (true);
create policy "Admin RW kelola semua unit RT"
  on public.rw_units for all
  using (public.current_rw_role() = 'rw_admin')
  with check (public.current_rw_role() = 'rw_admin');
create policy "Admin RT ubah profil RT sendiri"
  on public.rw_units for update
  using (public.can_manage_rw_scope(id))
  with check (public.can_manage_rw_scope(id));

-- Policy: rw_user_roles
create policy "User baca perannya sendiri"
  on public.rw_user_roles for select
  using (user_id = auth.uid() or public.current_rw_role() = 'rw_admin');
create policy "Admin RW kelola peran pengguna"
  on public.rw_user_roles for all
  using (public.current_rw_role() = 'rw_admin')
  with check (public.current_rw_role() = 'rw_admin');

-- Policy: rw_officers
create policy "Publik baca pengurus published"
  on public.rw_officers for select
  using (status = 'published' or public.can_manage_rw_scope(scope));
create policy "Pengurus kelola scope masing-masing (officers)"
  on public.rw_officers for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Policy: rw_finances
create policy "Publik baca keuangan published"
  on public.rw_finances for select
  using (status = 'published' or public.can_manage_rw_scope(scope));
create policy "Pengurus kelola scope masing-masing (finances)"
  on public.rw_finances for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Policy: rw_activities
create policy "Publik baca aktivitas published"
  on public.rw_activities for select
  using (status = 'published' or public.can_manage_rw_scope(scope));
create policy "Pengurus kelola scope masing-masing (activities)"
  on public.rw_activities for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Policy: rw_announcements
create policy "Publik baca pengumuman published"
  on public.rw_announcements for select
  using (status = 'published' or public.can_manage_rw_scope(scope));
create policy "Pengurus kelola scope masing-masing (announcements)"
  on public.rw_announcements for all
  using (public.can_manage_rw_scope(scope))
  with check (public.can_manage_rw_scope(scope));

-- Seed awal RT 01 dan RT 02 RW 10 Klampisan
insert into public.rw_units (id, code, name, leader_name, contact_phone, households_count, residents_count, description)
values
  ('rt-01', 'RT 01', 'RT 01 / RW 10 Klampisan', 'Bp. Parjan', '+6285712345678', 68, 245, 'Area Masjid Istiqomah, lapangan voli, RS Fitri Candra, dan eks Terminal Induk.'),
  ('rt-02', 'RT 02', 'RT 02 / RW 10 Klampisan', 'Bp. Tukimo', '+6281298765432', 54, 198, 'Area Masjid Ringin Agung, Junior Modern School / PAUD, dan area barat Klampisan.')
on conflict (id) do nothing;

-- =========================================================================
-- TAHAP 1 MVP: Data Warga, Iuran & Tunggakan, Surat Digital, SOS, Undangan
-- =========================================================================

-- 7. Data Warga & KK (privat per RT, tidak dibuka untuk anon)
create table if not exists public.rw_residents (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  family_card_no text not null,
  head_of_family text not null,
  full_name text not null,
  nik_last4 text not null default '',
  address text not null default '',
  phone text not null default '',
  member_count integer not null default 1 check (member_count >= 1),
  status text not null default 'pending' check (status in ('pending', 'verified')),
  notes text,
  updated_at timestamptz not null default now()
);

-- 8. Tagihan Iuran & Pantau Tunggakan
create table if not exists public.rw_dues_bills (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  resident_id uuid references public.rw_residents(id) on delete set null,
  family_name text not null,
  period text not null,
  title text not null,
  amount bigint not null check (amount >= 0),
  due_date date not null,
  status text not null default 'belum_bayar' check (status in ('belum_bayar', 'menunggu_verifikasi', 'lunas')),
  payment_method text check (payment_method in ('QRIS', 'Transfer', 'Tunai')),
  paid_at date,
  reference_note text,
  updated_at timestamptz not null default now()
);

-- 9. Surat Digital Berjenjang (RT -> RW)
create table if not exists public.rw_letters (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  letter_number text not null default '',
  letter_type text not null,
  applicant_name text not null,
  nik_last4 text not null default '',
  address text not null default '',
  phone text not null default '',
  purpose text not null,
  status text not null default 'menunggu_rt' check (status in ('menunggu_rt', 'menunggu_rw', 'selesai', 'ditolak')),
  rt_approved_by text,
  rt_approved_at timestamptz,
  rw_approved_by text,
  rw_approved_at timestamptz,
  rejection_reason text,
  verification_code text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Tombol Darurat (SOS)
create table if not exists public.rw_sos_alerts (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  reporter_name text not null,
  reporter_phone text not null default '',
  category text not null check (category in ('Keamanan', 'Medis / Kesehatan', 'Kebakaran', 'Bencana Alam', 'Lainnya')),
  location text not null,
  notes text not null default '',
  status text not null default 'aktif' check (status in ('aktif', 'ditangani', 'selesai')),
  handled_by text,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Link Undangan Warga per RT
create table if not exists public.rw_invite_links (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  code text not null unique,
  label text not null,
  active boolean not null default true,
  used_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.rw_residents enable row level security;
alter table public.rw_dues_bills enable row level security;
alter table public.rw_letters enable row level security;
alter table public.rw_sos_alerts enable row level security;
alter table public.rw_invite_links enable row level security;

-- Policy: rw_residents (hanya pengurus RT sendiri & RW admin)
create policy "Pengurus baca & kelola data warga scope sendiri"
  on public.rw_residents for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));
create policy "Publik dapat daftar warga berstatus pending via undangan"
  on public.rw_residents for insert
  with check (status = 'pending');

-- Policy: rw_dues_bills
create policy "Pengurus kelola iuran scope sendiri"
  on public.rw_dues_bills for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_letters
create policy "Publik dapat ajukan surat berstatus menunggu_rt"
  on public.rw_letters for insert
  with check (status = 'menunggu_rt');
create policy "Pengurus baca & kelola surat scope sendiri"
  on public.rw_letters for select
  using (public.can_manage_rw_scope(rt_id));
create policy "Pengurus update surat scope sendiri"
  on public.rw_letters for update
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));
create policy "Admin RW hapus surat"
  on public.rw_letters for delete
  using (public.current_rw_role() = 'rw_admin');

-- Policy: rw_sos_alerts
create policy "Publik dapat kirim SOS aktif"
  on public.rw_sos_alerts for insert
  with check (status = 'aktif');
create policy "Pengurus baca & tangani SOS scope sendiri"
  on public.rw_sos_alerts for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_invite_links
create policy "Publik baca undangan aktif"
  on public.rw_invite_links for select
  using (active = true or public.can_manage_rw_scope(rt_id));
create policy "Pengurus kelola undangan scope sendiri"
  on public.rw_invite_links for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

insert into public.rw_invite_links (rt_id, code, label)
values
  ('rt-01', 'KLAMPISAN-RT01', 'Undangan Resmi Warga RT 01'),
  ('rt-02', 'KLAMPISAN-RT02', 'Undangan Resmi Warga RT 02')
on conflict (code) do nothing;

