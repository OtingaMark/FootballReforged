-- Football Reforged: initial data model
-- Run this in the Supabase SQL Editor after creating a project.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.fixtures (
  id text primary key,
  league text not null,
  home_team text not null,
  away_team text not null,
  kickoff_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','live','finished','cancelled')),
  home_score integer,
  away_score integer,
  created_at timestamptz not null default now()
);

create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  fixture_id text not null,
  home_score integer not null check (home_score between 0 and 20),
  away_score integer not null check (away_score between 0 and 20),
  points integer not null default 0,
  submitted_at timestamptz not null default now(),
  unique (user_id, fixture_id)
);

alter table public.profiles enable row level security;
alter table public.fixtures enable row level security;
alter table public.predictions enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Members can create their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Members can update their own profile" on public.profiles for update using (auth.uid() = id);

create policy "Fixtures are publicly readable" on public.fixtures for select using (true);
create policy "Members can read their own predictions" on public.predictions for select using (auth.uid() = user_id);
create policy "Members can submit their own predictions" on public.predictions for insert with check (auth.uid() = user_id);
create policy "Members can update their own predictions" on public.predictions for update using (auth.uid() = user_id);

-- Profiles are created automatically after signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
