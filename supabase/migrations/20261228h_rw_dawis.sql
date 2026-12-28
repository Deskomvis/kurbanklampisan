-- Dasa Wisma: kelompok, anggota keluarga, dan data usaha tiap anggota
create table if not exists public.rw_dawis (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  name text not null,
  leader_name text not null default '',
  members jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.rw_dawis enable row level security;

drop policy if exists "Publik baca dawis" on public.rw_dawis;
create policy "Publik baca dawis"
  on public.rw_dawis for select using (true);

drop policy if exists "Pengurus kelola dawis scope sendiri" on public.rw_dawis;
create policy "Pengurus kelola dawis scope sendiri"
  on public.rw_dawis for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));
