-- Newer Supabase projects give no table access by default. Grant signed-in people exactly what the app uses;
-- row-level security still decides which rows they can touch. Anonymous (not signed in) gets nothing.
grant usage on schema public to authenticated;

grant select on public.profiles to authenticated;
-- insert/update on profiles are column-limited (see the first migration).

grant select, insert, delete on public.friendships to authenticated;
-- update on friendships is limited to the status column (see the first migration).

grant select, insert on public.messages to authenticated;
grant usage, select on all sequences in schema public to authenticated;
-- update on messages is limited to read_at (see the first migration).

grant insert on public.reports to authenticated;

revoke all on public.profiles, public.friendships, public.messages, public.reports from anon;
