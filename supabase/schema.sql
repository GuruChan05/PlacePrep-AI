-- Run in Supabase SQL Editor on a new project.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  role text not null default 'student' check (role in ('student','coordinator')),
  department text,
  year_of_study integer,
  created_at timestamptz default now()
);

create table if not exists public.drives (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  job_role text not null,
  description text,
  eligibility text,
  package text,
  application_deadline date,
  status text not null default 'open' check (status in ('open','closed')),
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  drive_id uuid not null references public.drives(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied','shortlisted','selected','rejected')),
  applied_at timestamptz default now(),
  unique(student_id, drive_id)
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_path text,
  match_score numeric(5,2),
  matched_skills text[],
  missing_skills text[],
  uploaded_at timestamptz default now()
);

create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  interview_type text,
  score numeric(5,2),
  feedback text,
  transcript text,
  created_at timestamptz default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name','Student'), new.email, 'student');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_coordinator()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'coordinator');
$$;

alter table public.profiles enable row level security;
alter table public.drives enable row level security;
alter table public.applications enable row level security;
alter table public.resumes enable row level security;
alter table public.interviews enable row level security;

drop policy if exists "profile select own or coordinator" on public.profiles;
create policy "profile select own or coordinator" on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_coordinator());
drop policy if exists "profile insert own student" on public.profiles;
create policy "profile insert own student" on public.profiles for insert to authenticated
with check (id = (select auth.uid()) and role = 'student');
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()) and role = 'student');

drop policy if exists "drives readable by authenticated" on public.drives;
create policy "drives readable by authenticated" on public.drives for select to authenticated using (true);
drop policy if exists "coordinators manage drives" on public.drives;
create policy "coordinators manage drives" on public.drives for all to authenticated
using (public.is_coordinator()) with check (public.is_coordinator());

drop policy if exists "applications select own or coordinator" on public.applications;
create policy "applications select own or coordinator" on public.applications for select to authenticated
using (student_id = (select auth.uid()) or public.is_coordinator());
drop policy if exists "students apply to open drives" on public.applications;
create policy "students apply to open drives" on public.applications for insert to authenticated
with check (student_id = (select auth.uid()) and exists(select 1 from public.drives where id=drive_id and status='open'));
drop policy if exists "coordinators update applications" on public.applications;
create policy "coordinators update applications" on public.applications for update to authenticated
using (public.is_coordinator()) with check (public.is_coordinator());

drop policy if exists "resumes select own or coordinator" on public.resumes;
create policy "resumes select own or coordinator" on public.resumes for select to authenticated
using (student_id = (select auth.uid()) or public.is_coordinator());
drop policy if exists "students manage own resumes" on public.resumes;
create policy "students manage own resumes" on public.resumes for all to authenticated
using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

drop policy if exists "interviews select own or coordinator" on public.interviews;
create policy "interviews select own or coordinator" on public.interviews for select to authenticated
using (student_id = (select auth.uid()) or public.is_coordinator());
drop policy if exists "students manage own interviews" on public.interviews;
create policy "students manage own interviews" on public.interviews for all to authenticated
using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- Coordinator role must be assigned by a trusted admin, not through public signup.
-- After creating the coordinator account, an administrator can run:
-- update public.profiles set role='coordinator' where email='coordinator@yourcollege.edu';
