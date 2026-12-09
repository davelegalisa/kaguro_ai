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
  type text not null check (type in ('assessment', 'lesson_plan', 'slides', 'unpacking', 'item_analysis')),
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

-- ---------- AI free-limit tracking ("AI to use" buttons) ----------
-- When an AI's limit runs out, the server records until when, and the Generate form greys that AI out.
-- Anyone can read the times. Only the server can change them: it must send the secret stored below.
create schema if not exists private;
create table if not exists private.app_secrets (
  name text primary key,
  value text not null
);
insert into private.app_secrets (name, value)
values ('ai_limits', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

create table if not exists public.ai_limits (
  engine text primary key,
  blocked_until timestamptz not null
);
-- Any short lowercase AI name (gemini, groq, openrouter, zai, ...), so new AIs need no SQL change.
alter table public.ai_limits drop constraint if exists ai_limits_engine_check;
alter table public.ai_limits add constraint ai_limits_engine_check check (engine ~ '^[a-z][a-z0-9_-]{1,29}$');
alter table public.ai_limits enable row level security;
drop policy if exists "Anyone can see AI limits" on public.ai_limits;
create policy "Anyone can see AI limits" on public.ai_limits for select to anon, authenticated using (true);
revoke insert, update, delete on public.ai_limits from anon, authenticated;

create or replace function public.set_ai_limit(p_engine text, p_until timestamptz, p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or p_secret <> (select value from private.app_secrets where name = 'ai_limits') then
    raise exception 'not allowed';
  end if;
  if p_engine is null or p_engine !~ '^[a-z][a-z0-9_-]{1,29}$' then
    raise exception 'unknown AI';
  end if;
  insert into public.ai_limits (engine, blocked_until)
  values (p_engine, least(p_until, now() + interval '25 hours'))
  on conflict (engine) do update set blocked_until = excluded.blocked_until;
end;
$$;
revoke all on function public.set_ai_limit(text, timestamptz, text) from public, anon;
grant execute on function public.set_ai_limit(text, timestamptz, text) to authenticated;

-- Copy the value this shows into Vercel as AI_LIMITS_SECRET.
select value as "AI_LIMITS_SECRET" from private.app_secrets where name = 'ai_limits';

-- ---------- Worksheets section (also in worksheets.sql) ----------
-- Admin-uploaded files in folders: grade level → subject → term. Teachers browse and download.

-- ---------- Admins ----------
-- People listed here can upload and delete worksheets. Add yourself with the last statement below.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies: the list can't be read or changed through the app, only here in the SQL Editor.

-- True when the person logged in is an admin. The app uses it to show the Upload and Delete buttons.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------- Worksheet list ----------
create table if not exists public.worksheets (
  id uuid primary key default gen_random_uuid(),
  grade_level text not null,
  subject text not null,
  term text not null check (term in ('First Term', 'Second Term', 'Third Term')),
  title text not null check (char_length(title) between 1 and 200),
  file_path text not null unique,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists worksheets_folder_idx on public.worksheets (grade_level, subject, term);
alter table public.worksheets enable row level security;

drop policy if exists "Teachers can see worksheets" on public.worksheets;
create policy "Teachers can see worksheets" on public.worksheets
  for select to authenticated using (true);
drop policy if exists "Admins can add worksheets" on public.worksheets;
create policy "Admins can add worksheets" on public.worksheets
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admins can rename worksheets" on public.worksheets;
create policy "Admins can rename worksheets" on public.worksheets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins can delete worksheets" on public.worksheets;
create policy "Admins can delete worksheets" on public.worksheets
  for delete to authenticated using (public.is_admin());

-- ---------- File storage ----------
-- A private bucket: files open only through short-lived download links for logged-in teachers.
-- Up to 25 MB per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'worksheets', 'worksheets', false, 26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Teachers can download worksheets" on storage.objects;
create policy "Teachers can download worksheets" on storage.objects
  for select to authenticated using (bucket_id = 'worksheets');
drop policy if exists "Admins can upload worksheets" on storage.objects;
create policy "Admins can upload worksheets" on storage.objects
  for insert to authenticated with check (bucket_id = 'worksheets' and public.is_admin());
drop policy if exists "Admins can replace worksheets" on storage.objects;
create policy "Admins can replace worksheets" on storage.objects
  for update to authenticated using (bucket_id = 'worksheets' and public.is_admin());
drop policy if exists "Admins can delete worksheet files" on storage.objects;
create policy "Admins can delete worksheet files" on storage.objects
  for delete to authenticated using (bucket_id = 'worksheets' and public.is_admin());

-- ---------- Make yourself an admin ----------
-- Change the email to the one you log in to KaGuro AI with, then run. Running it again does no harm.
insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('PUT-YOUR-LOGIN-EMAIL-HERE')
on conflict (user_id) do nothing;

-- Shows who the admins are (should list your email).
select u.email as "KaGuro admins" from public.admins a join auth.users u on u.id = a.user_id;

-- ============================================================================
-- KaGuro AI: let teachers save Item Analysis & MPS reports in My Library.
-- (Also in supabase/item-analysis.sql, for projects set up before this was added.)
-- Safe to run more than once. Nothing is deleted; it only widens the list of allowed types.

do $$
declare c record;
begin
  -- Remove the old rule on resources.type, whatever it is named.
  for c in
    select conname from pg_constraint
    where conrelid = 'public.resources'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%type%'
  loop
    execute format('alter table public.resources drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.resources add constraint resources_type_check
  check (type in ('assessment', 'lesson_plan', 'slides', 'unpacking', 'item_analysis'));

-- Should list item_analysis among the allowed types:
select pg_get_constraintdef(oid) as "Allowed saved-work types"
from pg_constraint where conrelid = 'public.resources'::regclass and conname = 'resources_type_check';

-- ============================================================================
-- KaGuro AI: My Classes (class list, class records, SF2 attendance, SF9 report cards).
-- (Also in supabase/classes.sql, for projects set up before this was added.)
-- Safe to run more than once. Each teacher sees only their own classes.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  school_year text not null check (char_length(school_year) between 4 and 20),
  grade_level text not null check (char_length(grade_level) between 1 and 40),
  section text not null check (char_length(section) between 1 and 80),
  -- Learners, subjects, scores, attendance and core values, kept together so every form stays in step.
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 2000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists classes_user_updated on public.classes (user_id, updated_at desc);

alter table public.classes enable row level security;

drop policy if exists "Read own classes" on public.classes;
create policy "Read own classes" on public.classes
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add own classes" on public.classes;
create policy "Add own classes" on public.classes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Edit own classes" on public.classes;
create policy "Edit own classes" on public.classes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own classes" on public.classes;
create policy "Delete own classes" on public.classes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Keep updated_at current (uses the same helper as saved resources).
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists classes_touch_updated on public.classes;
create trigger classes_touch_updated
  before update on public.classes
  for each row execute procedure public.touch_updated_at();

-- Should show 0 (or the number of classes already made):
select count(*) as "Classes so far" from public.classes;

-- ============================================================================
-- KaGuro AI: public worksheet pages.
-- Lets anyone (even without an account) see worksheet NAMES, so the folders can appear in Google.
-- The files themselves stay private: downloading still needs a KaGuro account.
-- (Also in supabase/public-worksheets.sql, for projects set up before this was added.)

drop policy if exists "Anyone can browse worksheets" on public.worksheets;
create policy "Anyone can browse worksheets" on public.worksheets
  for select to anon using (true);

-- Visitors who aren't logged in may read only these columns (not the file location or who uploaded it).
revoke all on public.worksheets from anon;
grant select (id, grade_level, subject, term, title, file_name, file_size, mime_type, created_at) on public.worksheets to anon;

-- Should show how many worksheets the public folders will list:
select count(*) as "Worksheets on the public pages" from public.worksheets;
