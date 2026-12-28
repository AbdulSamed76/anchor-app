-- Problem reports from the app (a game that cannot start, a screen that crashed), so they can be fixed without a
-- cable to the phone. No user id, no email, no progress: only where it happened, the error text, and the app and
-- Android versions. People can add reports but nobody can read them through the app; read them in the dashboard.
create table if not exists public.problems (
  id bigint generated always as identity primary key,
  place text not null check (char_length(place) <= 80),
  message text check (char_length(message) <= 2000),
  detail text check (char_length(detail) <= 4000),
  app_version text check (char_length(app_version) <= 40),
  device text check (char_length(device) <= 120),
  created_at timestamptz not null default now()
);
alter table public.problems enable row level security;
drop policy if exists "add a problem" on public.problems;
create policy "add a problem" on public.problems for insert to anon, authenticated with check (true);
grant insert (place, message, detail, app_version, device) on public.problems to anon, authenticated;
