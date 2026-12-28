-- Anchor community backend: friend profiles, friendships, messages, counsellors, reports.
--
-- Privacy rules this schema enforces on the server (row-level security), not just in the app:
--   * Brothers only see brothers, sisters only see sisters (profiles, friendships and messages).
--   * Only the friend name, gender, age group, streak and "checked in today" are online. Progress details,
--     reasons, moods and the private content-type answer never leave the phone.
--   * Nobody can make themselves a counsellor. An admin sets role = 'counsellor' in the dashboard after a check.
--   * Messages can only go between accepted friends, or between a person and a verified counsellor.
-- Paste this whole file into Supabase → SQL Editor → Run (or `supabase db push`).

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  friend_name text unique check (friend_name ~ '^[A-Za-z0-9_.]{3,20}$'),
  g text not null check (g in ('b', 's')),
  age text not null default '18+' check (age in ('under13', 'teen', '18+')),
  streak int not null default 0 check (streak between 0 and 100000),
  checked_in date,
  role text not null default 'user' check (role in ('user', 'counsellor')),
  counsellor_title text,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_friend_name_lower on public.profiles (lower(friend_name));

alter table public.profiles enable row level security;

-- The caller's gender, read with the owner's rights so policies can use it without recursion.
create or replace function public.my_g() returns text
language sql stable security definer set search_path = public as
$$ select g from public.profiles where id = auth.uid() $$;

create or replace function public.is_counsellor(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = uid and role = 'counsellor') $$;

drop policy if exists "see same gender" on public.profiles;
create policy "see same gender" on public.profiles for select to authenticated
  using (id = auth.uid() or g = public.my_g());

drop policy if exists "create own" on public.profiles;
create policy "create own" on public.profiles for insert to authenticated
  with check (id = auth.uid() and role = 'user');

drop policy if exists "edit own" on public.profiles;
create policy "edit own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- People may only change these columns about themselves. Gender and role are fixed (admins change them).
revoke insert, update on public.profiles from authenticated, anon;
grant insert (id, friend_name, g, age, streak, checked_in, last_seen) on public.profiles to authenticated;
grant update (friend_name, age, streak, checked_in, last_seen) on public.profiles to authenticated;

-- ---------- friendships ----------
-- a asked b. status 'pending' until b accepts.
create table if not exists public.friendships (
  a uuid not null references public.profiles (id) on delete cascade,
  b uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a <> b)
);
create unique index if not exists friendships_pair on public.friendships (least(a, b), greatest(a, b));
alter table public.friendships enable row level security;

create or replace function public.same_g(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select (select g from public.profiles where id = x) = (select g from public.profiles where id = y) $$;

drop policy if exists "see own friendships" on public.friendships;
create policy "see own friendships" on public.friendships for select to authenticated
  using (auth.uid() in (a, b));

drop policy if exists "ask a friend" on public.friendships;
create policy "ask a friend" on public.friendships for insert to authenticated
  with check (a = auth.uid() and status = 'pending' and public.same_g(a, b)
    and exists (select 1 from public.profiles where id = auth.uid() and friend_name is not null));

drop policy if exists "accept a request" on public.friendships;
create policy "accept a request" on public.friendships for update to authenticated
  using (b = auth.uid()) with check (b = auth.uid() and status = 'accepted');

drop policy if exists "remove a friend" on public.friendships;
create policy "remove a friend" on public.friendships for delete to authenticated
  using (auth.uid() in (a, b));

revoke update on public.friendships from authenticated, anon;
grant update (status) on public.friendships to authenticated;

create or replace function public.are_friends(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.friendships
     where status = 'accepted' and ((a = x and b = y) or (a = y and b = x))) $$;

-- ---------- messages ----------
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists messages_pair on public.messages (least(sender, receiver), greatest(sender, receiver), created_at desc);
alter table public.messages enable row level security;

drop policy if exists "read own messages" on public.messages;
create policy "read own messages" on public.messages for select to authenticated
  using (auth.uid() in (sender, receiver));

drop policy if exists "send to friend or counsellor" on public.messages;
create policy "send to friend or counsellor" on public.messages for insert to authenticated
  with check (sender = auth.uid() and public.same_g(sender, receiver)
    and (public.are_friends(sender, receiver) or public.is_counsellor(receiver) or public.is_counsellor(sender)));

drop policy if exists "mark as read" on public.messages;
create policy "mark as read" on public.messages for update to authenticated
  using (receiver = auth.uid()) with check (receiver = auth.uid());

revoke update on public.messages from authenticated, anon;
grant update (read_at) on public.messages to authenticated;

-- ---------- reports ----------
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reported uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "file a report" on public.reports;
create policy "file a report" on public.reports for insert to authenticated
  with check (reporter = auth.uid());

-- ---------- one call for the chat list ----------
-- The latest message with each person, plus unread counts.
create or replace function public.my_chats()
returns table (peer uuid, body text, created_at timestamptz, mine boolean, unread int)
language sql stable security invoker set search_path = public as $$
  with m as (
    select case when sender = auth.uid() then receiver else sender end as peer, body, created_at,
           sender = auth.uid() as mine, (receiver = auth.uid() and read_at is null) as un
    from public.messages where auth.uid() in (sender, receiver)
  )
  select distinct on (peer) peer, body, created_at, mine,
         (select count(*)::int from m m2 where m2.peer = m.peer and m2.un) as unread
  from m order by peer, created_at desc
$$;

-- Live updates for new messages and friend requests.
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.friendships;
exception when duplicate_object then null; end $$;
