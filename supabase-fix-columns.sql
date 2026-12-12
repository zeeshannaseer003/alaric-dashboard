-- Run in Supabase SQL Editor (safe: adds missing columns only, no data drop)

alter table public.profiles
  add column if not exists bio text,
  add column if not exists tier text,
  add column if not exists verify_requested boolean default false,
  add column if not exists photo text;

alter table public.posts
  add column if not exists image text;

-- Optional: ensure admin account stays admin
update public.profiles
set role = 'admin', status = 'approved', verify_requested = false
where email = 'zeeshannaseer003@gmail.com';
