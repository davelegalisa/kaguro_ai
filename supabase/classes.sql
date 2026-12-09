-- KaGuro AI: My Classes (class list, class records, SF2 attendance, SF9 report cards).
-- Paste all of this into Supabase → SQL Editor → Run. (The same SQL is at the end of schema.sql.)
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
