-- Applications to become an Anchor counsellor. Anyone signed in (18+) can apply once; the Anchor team reads the
-- applications in the dashboard, checks the qualification and the reference, and approves by:
--   1. update public.counsellor_applications set status = 'approved' where id = <id>;
--   2. update public.profiles set role = 'counsellor', counsellor_title = '<e.g. Ustadh · Islamic counsellor>' where id = <user_id>;
-- Nobody can approve themselves: `status` cannot be written from the app, and profiles.role stays admin-only.
-- An applicant sees only their own application. Nobody else in the app can read applications.
create table if not exists public.counsellor_applications (
  id bigint generated always as identity primary key,
  user_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 3 and 80),
  g text not null check (g in ('b', 's')),
  phone text not null check (char_length(phone) between 6 and 30),
  email text check (char_length(email) <= 120),
  city text check (char_length(city) <= 60),
  kind text not null check (kind in ('islamic', 'mental_health', 'both')),
  qualification text not null check (char_length(qualification) between 10 and 600),
  experience text check (char_length(experience) <= 1200),
  languages text check (char_length(languages) <= 120),
  hours text check (char_length(hours) <= 120),
  reference text not null check (char_length(reference) between 5 and 300),
  agreed boolean not null check (agreed),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.counsellor_applications enable row level security;

drop policy if exists "see my application" on public.counsellor_applications;
create policy "see my application" on public.counsellor_applications for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "send my application" on public.counsellor_applications;
create policy "send my application" on public.counsellor_applications for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

-- While it is still waiting, the applicant may correct it.
drop policy if exists "fix my waiting application" on public.counsellor_applications;
create policy "fix my waiting application" on public.counsellor_applications for update to authenticated
  using (user_id = (select auth.uid()) and status = 'pending')
  with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "withdraw my application" on public.counsellor_applications;
create policy "withdraw my application" on public.counsellor_applications for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.counsellor_applications from anon, authenticated;
grant select, delete on public.counsellor_applications to authenticated;
grant insert (full_name, g, phone, email, city, kind, qualification, experience, languages, hours, reference, agreed)
  on public.counsellor_applications to authenticated;
grant update (full_name, phone, email, city, kind, qualification, experience, languages, hours, reference, agreed, updated_at)
  on public.counsellor_applications to authenticated;
