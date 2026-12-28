-- Portal RW 10 Klampisan — Migrasi Lanjutan (5 Tabel Tahap 1 MVP)
-- Aman dijalankan karena hanya membuat tabel yang belum ada (tidak menyentuh 6 tabel awal).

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

-- Policy: rw_residents
drop policy if exists "Pengurus baca & kelola data warga scope sendiri" on public.rw_residents;
create policy "Pengurus baca & kelola data warga scope sendiri"
  on public.rw_residents for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

drop policy if exists "Publik dapat daftar warga berstatus pending via undangan" on public.rw_residents;
create policy "Publik dapat daftar warga berstatus pending via undangan"
  on public.rw_residents for insert
  with check (status = 'pending');

-- Policy: rw_dues_bills
drop policy if exists "Pengurus kelola iuran scope sendiri" on public.rw_dues_bills;
create policy "Pengurus kelola iuran scope sendiri"
  on public.rw_dues_bills for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_letters
drop policy if exists "Publik dapat ajukan surat berstatus menunggu_rt" on public.rw_letters;
create policy "Publik dapat ajukan surat berstatus menunggu_rt"
  on public.rw_letters for insert
  with check (status = 'menunggu_rt');

drop policy if exists "Pengurus baca & kelola surat scope sendiri" on public.rw_letters;
create policy "Pengurus baca & kelola surat scope sendiri"
  on public.rw_letters for select
  using (public.can_manage_rw_scope(rt_id));

drop policy if exists "Pengurus update surat scope sendiri" on public.rw_letters;
create policy "Pengurus update surat scope sendiri"
  on public.rw_letters for update
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

drop policy if exists "Admin RW hapus surat" on public.rw_letters;
create policy "Admin RW hapus surat"
  on public.rw_letters for delete
  using (public.current_rw_role() = 'rw_admin');

-- Policy: rw_sos_alerts
drop policy if exists "Publik dapat kirim SOS aktif" on public.rw_sos_alerts;
create policy "Publik dapat kirim SOS aktif"
  on public.rw_sos_alerts for insert
  with check (status = 'aktif');

drop policy if exists "Pengurus baca & tangani SOS scope sendiri" on public.rw_sos_alerts;
create policy "Pengurus baca & tangani SOS scope sendiri"
  on public.rw_sos_alerts for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Policy: rw_invite_links
drop policy if exists "Publik baca undangan aktif" on public.rw_invite_links;
create policy "Publik baca undangan aktif"
  on public.rw_invite_links for select
  using (active = true or public.can_manage_rw_scope(rt_id));

drop policy if exists "Pengurus kelola undangan scope sendiri" on public.rw_invite_links;
create policy "Pengurus kelola undangan scope sendiri"
  on public.rw_invite_links for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));

-- Seed kode undangan awal RT 01 & RT 02
insert into public.rw_invite_links (rt_id, code, label)
values
  ('rt-01', 'KLAMPISAN-RT01', 'Undangan Resmi Warga RT 01'),
  ('rt-02', 'KLAMPISAN-RT02', 'Undangan Resmi Warga RT 02')
on conflict (code) do nothing;
