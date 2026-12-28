-- Fasilitas umum per RT
create table if not exists public.rw_facilities (
  id uuid primary key default gen_random_uuid(),
  rt_id text not null references public.rw_units(id) on delete cascade,
  category text not null,
  name text not null,
  updated_at timestamptz not null default now()
);

alter table public.rw_facilities enable row level security;

drop policy if exists "Publik baca fasilitas" on public.rw_facilities;
create policy "Publik baca fasilitas"
  on public.rw_facilities for select using (true);

drop policy if exists "Pengurus kelola fasilitas scope sendiri" on public.rw_facilities;
create policy "Pengurus kelola fasilitas scope sendiri"
  on public.rw_facilities for all
  using (public.can_manage_rw_scope(rt_id))
  with check (public.can_manage_rw_scope(rt_id));
