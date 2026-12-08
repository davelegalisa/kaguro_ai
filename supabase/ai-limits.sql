-- KaGuro AI: AI free-limit tracking. Paste all of this into Supabase → SQL Editor → Run.
-- (The same SQL is at the end of schema.sql.) Safe to run more than once; the secret stays the same.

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
