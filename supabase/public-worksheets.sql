-- KaGuro AI: public worksheet pages.
-- Lets anyone (even without an account) see worksheet NAMES, so the folders can appear in Google.
-- The files themselves stay private: downloading still needs a KaGuro account.
-- Paste all of this into Supabase → SQL Editor → Run. (The same SQL is at the end of schema.sql.)
-- Run supabase/worksheets.sql first. Safe to run more than once.

drop policy if exists "Anyone can browse worksheets" on public.worksheets;
create policy "Anyone can browse worksheets" on public.worksheets
  for select to anon using (true);

-- Visitors who aren't logged in may read only these columns (not the file location or who uploaded it).
revoke all on public.worksheets from anon;
grant select (id, grade_level, subject, term, title, file_name, file_size, mime_type, created_at) on public.worksheets to anon;

-- Should show how many worksheets the public folders will list:
select count(*) as "Worksheets on the public pages" from public.worksheets;
