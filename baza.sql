-- Kalendarz życia: jedna tabela, każdy wiersz to jeden wpis.
-- Wklej całość w Supabase > SQL Editor i naciśnij Run. Można uruchomić ponownie bez szkody.
create table if not exists public.docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path       text not null,
  data       jsonb not null,
  type       text generated always as (data->>'type') stored,
  date       text generated always as (data->>'date') stored,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);

-- Bez logowania nie widać nic, po zalogowaniu tylko własne wiersze.
alter table public.docs enable row level security;
revoke all on public.docs from anon;
grant select, insert, update, delete on public.docs to authenticated;

drop policy if exists "tylko wlasne wpisy" on public.docs;
create policy "tylko wlasne wpisy" on public.docs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
