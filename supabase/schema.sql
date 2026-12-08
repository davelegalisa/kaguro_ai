-- KaGuro AI database setup
-- Run once in Supabase: SQL Editor → New query → paste everything → Run.
-- Safe to run again: it skips or replaces what already exists.

-- 1. Teacher profiles (one row per account) ------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  school_name text,
  school_head text,
  division text,
  region text,
  plan text not null default 'free' check (plan in ('pending', 'beta', 'free', 'pro')),
  created_at timestamptz not null default now()
);

-- 2. Saved lesson plans, assessments, and slides ---------------------------
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('assessment', 'lesson_plan', 'slides', 'unpacking')),
  title text not null,
  grade_level text,
  subject text,
  language text,
  input jsonb not null default '{}'::jsonb,
  content jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resources_user_updated on public.resources (user_id, updated_at desc);

-- 3. Generation log (counts toward the monthly limit) ----------------------
create table if not exists public.generations (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists generations_user_created on public.generations (user_id, created_at);

-- 4. Row Level Security: every teacher sees only their own rows ------------
alter table public.profiles enable row level security;
alter table public.resources enable row level security;
alter table public.generations enable row level security;

drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Teachers may edit their school details, but never their own plan.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, school_name, school_head, division, region) on public.profiles to authenticated;

drop policy if exists "Read own resources" on public.resources;
create policy "Read own resources" on public.resources
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add own resources" on public.resources;
create policy "Add own resources" on public.resources
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Edit own resources" on public.resources;
create policy "Edit own resources" on public.resources
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own resources" on public.resources;
create policy "Delete own resources" on public.resources
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Usage can be read and added, but never edited or erased by teachers.
drop policy if exists "Read own generations" on public.generations;
create policy "Read own generations" on public.generations
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Log own generations" on public.generations;
create policy "Log own generations" on public.generations
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- 5. Create a profile automatically when someone signs up ------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. Keep updated_at current when a resource is edited ---------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists resources_touch_updated on public.resources;
create trigger resources_touch_updated
  before update on public.resources
  for each row execute procedure public.touch_updated_at();


-- ---------- Reports ("Report a problem" button) ----------
-- Teachers can send reports. Nobody can read them through the app; you read them in the Supabase Table Editor.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  resource_type text not null,
  title text,
  reason text not null,
  details text,
  content jsonb,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "Teachers can send reports" on public.reports;
create policy "Teachers can send reports" on public.reports
  for insert to authenticated with check (user_id = auth.uid());
