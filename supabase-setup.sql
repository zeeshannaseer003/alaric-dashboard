-- Run in Supabase SQL Editor

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target text,
  detail text,
  created_at timestamptz default now()
);
alter table public.activity_logs enable row level security;
drop policy if exists "activity_all" on public.activity_logs;
create policy "activity_all" on public.activity_logs for all to authenticated using (true) with check (true);
create index if not exists activity_logs_created_idx on public.activity_logs (created_at desc);
