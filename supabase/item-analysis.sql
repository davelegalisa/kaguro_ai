-- KaGuro AI: let teachers save Item Analysis & MPS reports in My Library.
-- Paste all of this into Supabase → SQL Editor → Run. (The same SQL is at the end of schema.sql.)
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
