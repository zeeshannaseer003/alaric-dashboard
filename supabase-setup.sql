-- ============================================================
-- Alaric Health — FULL schema (SQL Editor ONLY)
-- WARNING: This DROPS existing Alaric tables and their data.
-- Do NOT paste "supabase secrets" or CLI commands here.
-- ============================================================

-- ---------- drop old (order matters for FKs) ----------
drop table if exists public.likes cascade;
drop table if exists public.comments cascade;
drop table if exists public.posts cascade;
drop table if exists public.chat_messages cascade;
drop table if exists public.activity_logs cascade;
drop table if exists public.notifications cascade;
drop table if exists public.email_outbox cascade;
drop table if exists public.profiles cascade;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  first_name text,
  last_name text,
  specialty text,
  role text not null default 'member',
  status text not null default 'pending',
  tier text default null,
  photo text,
  created_at timestamptz default now()
);

-- ---------- community ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  visibility text not null default 'members',
  created_at timestamptz default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz default now()
);

-- ---------- admin / ops ----------
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target text,
  detail text,
  created_at timestamptz default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  meta jsonb default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz default now()
);

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  body text not null,
  status text default 'pending',
  error text,
  created_at timestamptz default now(),
  sent_at timestamptz
);

-- ---------- indexes ----------
create index profiles_status_idx on public.profiles (status);
create index profiles_role_idx on public.profiles (role);
create index posts_created_idx on public.posts (created_at desc);
create index comments_post_idx on public.comments (post_id);
create index chat_created_idx on public.chat_messages (created_at desc);
create index activity_logs_created_idx on public.activity_logs (created_at desc);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.chat_messages enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.email_outbox enable row level security;

create policy "profiles_all" on public.profiles
  for all to authenticated using (true) with check (true);

create policy "posts_all" on public.posts
  for all to authenticated using (true) with check (true);

create policy "comments_all" on public.comments
  for all to authenticated using (true) with check (true);

create policy "likes_all" on public.likes
  for all to authenticated using (true) with check (true);

create policy "chat_all" on public.chat_messages
  for all to authenticated using (true) with check (true);

create policy "activity_all" on public.activity_logs
  for all to authenticated using (true) with check (true);

create policy "notifications_select_own" on public.notifications
  for select to authenticated using (auth.uid() = user_id);

create policy "notifications_update_own" on public.notifications
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notifications_insert_auth" on public.notifications
  for insert to authenticated with check (true);

-- ---------- optional: auto profile on auth signup ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, specialty, role, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'specialty', ''),
    'member',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
