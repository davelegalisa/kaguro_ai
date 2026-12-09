-- KaGuro AI: Worksheets section. Paste all of this into Supabase → SQL Editor → Run.
-- (The same SQL is at the end of schema.sql.) Safe to run more than once.
--
-- Worksheets are files (PDF, Word, PowerPoint, Excel, or pictures) that an admin uploads into folders:
-- grade level → subject → term. Every logged-in teacher can browse and download them.
-- Only admins can upload, rename, or delete.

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
