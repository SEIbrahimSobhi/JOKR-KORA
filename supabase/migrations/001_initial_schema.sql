-- JOKR KORA initial schema (safer starter revision). Apply ONCE in Supabase SQL Editor.
create extension if not exists pgcrypto;

create type public.app_role as enum ('user','owner');
create type public.match_status as enum ('open','full','closed','cancelled','completed');
create type public.participant_status as enum ('starter','waitlist','close_friend','extra_request','withdrawn');
create type public.report_status as enum ('open','reviewing','resolved','dismissed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_url text,
  preferred_language text not null default 'ar' check (preferred_language in ('ar','en')),
  theme text not null default 'dark' check (theme in ('dark','light','system')),
  role public.app_role not null default 'user',
  banned_until timestamptz,
  ban_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  created_by uuid references public.profiles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id),
  venue_id uuid references public.venues(id),
  venue_name text not null,
  title text not null,
  starts_at timestamptz not null,
  registration_deadline timestamptz,
  home_team_size int not null default 6 check (home_team_size between 1 and 30),
  away_team_size int not null default 6 check (away_team_size between 1 and 30),
  status public.match_status not null default 'open',
  invite_token text not null unique default encode(gen_random_bytes(18),'hex'),
  visibility text not null default 'everyone' check (visibility in ('everyone','selected','organizer_only')),
  waitlist_auto_promote boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.match_assistants (
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  can_manage_participants boolean not null default false,
  can_manage_waitlist boolean not null default false,
  can_moderate_chat boolean not null default false,
  created_at timestamptz not null default now(),
  primary key(match_id,user_id)
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 80),
  phone text,
  status public.participant_status not null default 'starter',
  added_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(match_id,user_id)
);
create index participants_match_status_created on public.participants(match_id,status,created_at);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  reported_user_id uuid references public.profiles(id),
  match_id uuid references public.matches(id) on delete set null,
  message_id uuid,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.app_releases (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  minimum_supported_version text not null,
  force_update boolean not null default false,
  release_notes text,
  download_url text,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,display_name)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Owner status is assigned manually by the project operator in a trusted SQL session.
-- Never expose a client-side function that lets a user set their own role.

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='owner');
$$;

alter table public.profiles enable row level security;
alter table public.venues enable row level security;
alter table public.matches enable row level security;
alter table public.match_assistants enable row level security;
alter table public.participants enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_releases enable row level security;

-- Users may read their own profile; the owner can review profiles.
create policy "profiles readable by owner or self" on public.profiles for select to authenticated
using (id=auth.uid() or public.is_owner());

-- Restrict profile edits to non-privileged preference fields only.
-- This prevents users from changing their own ban state or role.
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url, preferred_language, theme) on public.profiles to authenticated;
create policy "users update own profile preferences" on public.profiles for update to authenticated
using (id=auth.uid() and role='user') with check (id=auth.uid() and role='user');

create policy "venues visible to everyone" on public.venues for select using (is_active or public.is_owner());
create policy "owner manages venues" on public.venues for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "matches visible to organizer or owner" on public.matches for select to authenticated using (
  organizer_id=auth.uid() or public.is_owner()
);
create policy "organizer creates matches" on public.matches for insert to authenticated with check (organizer_id=auth.uid() and not exists(select 1 from public.profiles p where p.id=auth.uid() and p.banned_until>now()));
create policy "organizer or owner updates matches" on public.matches for update to authenticated using (organizer_id=auth.uid() or public.is_owner()) with check (organizer_id=auth.uid() or public.is_owner());
create policy "organizer or owner deletes matches" on public.matches for delete to authenticated using (organizer_id=auth.uid() or public.is_owner());

create policy "assistant records visible to match parties" on public.match_assistants for select to authenticated using (user_id=auth.uid() or public.is_owner() or exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()));
create policy "organizer manages assistants" on public.match_assistants for all to authenticated using (exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner()) with check (exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner());

create policy "participants readable by match organizer and owner" on public.participants for select to authenticated using (
  public.is_owner() or exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid())
  or user_id=auth.uid()
);
create policy "participant insert by self or organizer" on public.participants for insert to authenticated with check (
  (user_id=auth.uid()) or exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner()
);
create policy "organizer manages participants" on public.participants for update to authenticated using (
  exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner()
) with check (
  exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner()
);
create policy "organizer removes participants" on public.participants for delete to authenticated using (
  exists(select 1 from public.matches m where m.id=match_id and m.organizer_id=auth.uid()) or public.is_owner()
);

create policy "reporter creates report" on public.reports for insert to authenticated with check (reporter_id=auth.uid());
create policy "reporter sees own report" on public.reports for select to authenticated using (reporter_id=auth.uid() or public.is_owner());
create policy "owner reviews reports" on public.reports for update to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "owner reads audit log" on public.audit_logs for select to authenticated using (public.is_owner());
create policy "signed in can write audit events" on public.audit_logs for insert to authenticated with check (actor_id=auth.uid());
create policy "owner reads releases" on public.app_releases for select using (true);
create policy "owner manages releases" on public.app_releases for all to authenticated using (public.is_owner()) with check (public.is_owner());

insert into public.venues(name) values ('ملعب أبو قلب'),('ملعب الجديد')
on conflict do nothing;

-- Capacity-safe participant registration should be implemented as a SECURITY DEFINER RPC
-- before public invite links are enabled. Do not rely on client-side capacity checks alone.
