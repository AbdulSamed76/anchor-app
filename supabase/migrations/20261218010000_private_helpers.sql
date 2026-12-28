-- Move the rule helpers out of the API: functions in `public` can be called by anyone over /rest/v1/rpc,
-- which would let someone probe other people's gender or friendships. The `private` schema is not exposed.
-- Also wraps auth.uid() in (select ...) so policies evaluate it once per query, not once per row.

create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.my_g() returns text
language sql stable security definer set search_path = public as
$$ select g from public.profiles where id = (select auth.uid()) $$;

create or replace function private.is_counsellor(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = uid and role = 'counsellor') $$;

create or replace function private.same_g(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select (select g from public.profiles where id = x) = (select g from public.profiles where id = y) $$;

create or replace function private.are_friends(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.friendships
     where status = 'accepted' and ((a = x and b = y) or (a = y and b = x))) $$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- profiles
drop policy if exists "see same gender" on public.profiles;
create policy "see same gender" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or g = (select private.my_g()));
drop policy if exists "create own" on public.profiles;
create policy "create own" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role = 'user');
drop policy if exists "edit own" on public.profiles;
create policy "edit own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- friendships
drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships for select to authenticated
  using ((select auth.uid()) in (a, b));
drop policy if exists "ask a friend" on public.friendships;
create policy "ask a friend" on public.friendships for insert to authenticated
  with check (a = (select auth.uid()) and status = 'pending' and private.same_g(a, b)
    and exists (select 1 from public.profiles where id = (select auth.uid()) and friend_name is not null));
drop policy if exists "accept a request" on public.friendships;
create policy "accept a request" on public.friendships for update to authenticated
  using (b = (select auth.uid())) with check (b = (select auth.uid()) and status = 'accepted');
drop policy if exists "remove a friend" on public.friendships;
create policy "remove a friend" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (a, b));

-- messages
drop policy if exists "read own messages" on public.messages;
create policy "read own messages" on public.messages for select to authenticated
  using ((select auth.uid()) in (sender, receiver));
drop policy if exists "send to friend or counsellor" on public.messages;
create policy "send to friend or counsellor" on public.messages for insert to authenticated
  with check (sender = (select auth.uid()) and private.same_g(sender, receiver)
    and (private.are_friends(sender, receiver) or private.is_counsellor(receiver) or private.is_counsellor(sender)));
drop policy if exists "mark as read" on public.messages;
create policy "mark as read" on public.messages for update to authenticated
  using (receiver = (select auth.uid())) with check (receiver = (select auth.uid()));

-- reports
drop policy if exists "file a report" on public.reports;
create policy "file a report" on public.reports for insert to authenticated
  with check (reporter = (select auth.uid()));

drop function if exists public.my_g();
drop function if exists public.is_counsellor(uuid);
drop function if exists public.same_g(uuid, uuid);
drop function if exists public.are_friends(uuid, uuid);

-- my_chats() is meant to be called by signed-in people only.
revoke execute on function public.my_chats() from public, anon;
grant execute on function public.my_chats() to authenticated;
