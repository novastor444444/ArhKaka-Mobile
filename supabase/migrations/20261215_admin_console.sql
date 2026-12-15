-- ArhKaka admin console foundation: roles, feedback, remote settings, pages and groups.
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','moderator')),
  created_at timestamptz not null default now()
);
create table if not exists public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('suggestion','complaint','bug')),
  subject text not null check (char_length(subject) between 2 and 160),
  message text not null check (char_length(message) between 5 and 5000),
  status text not null default 'new' check (status in ('new','reviewing','resolved','closed')),
  admin_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);
create or replace function public.is_arhkaka_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.admin_roles ar where ar.user_id = auth.uid());
$$;
alter table public.admin_roles enable row level security;
alter table public.user_feedback enable row level security;
alter table public.app_settings enable row level security;
alter table public.pages enable row level security;
alter table public.groups enable row level security;
drop policy if exists "Users submit own feedback" on public.user_feedback;
create policy "Users submit own feedback" on public.user_feedback for insert to authenticated with check (auth.uid()=user_id);
drop policy if exists "Users read own feedback or admins read all" on public.user_feedback;
create policy "Users read own feedback or admins read all" on public.user_feedback for select to authenticated using (auth.uid()=user_id or public.is_arhkaka_admin());
drop policy if exists "Admins update feedback" on public.user_feedback;
create policy "Admins update feedback" on public.user_feedback for update to authenticated using (public.is_arhkaka_admin()) with check (public.is_arhkaka_admin());
drop policy if exists "Admins read roles" on public.admin_roles;
create policy "Admins read roles" on public.admin_roles for select to authenticated using (public.is_arhkaka_admin() or auth.uid()=user_id);
drop policy if exists "Admins manage settings" on public.app_settings;
create policy "Admins manage settings" on public.app_settings for all to authenticated using (public.is_arhkaka_admin()) with check (public.is_arhkaka_admin());
drop policy if exists "Public pages readable" on public.pages;
create policy "Public pages readable" on public.pages for select to authenticated using (is_public or owner_id=auth.uid() or public.is_arhkaka_admin());
drop policy if exists "Owners manage pages" on public.pages;
create policy "Owners manage pages" on public.pages for all to authenticated using (owner_id=auth.uid() or public.is_arhkaka_admin()) with check (owner_id=auth.uid() or public.is_arhkaka_admin());
drop policy if exists "Public groups readable" on public.groups;
create policy "Public groups readable" on public.groups for select to authenticated using (is_public or owner_id=auth.uid() or public.is_arhkaka_admin());
drop policy if exists "Owners manage groups" on public.groups;
create policy "Owners manage groups" on public.groups for all to authenticated using (owner_id=auth.uid() or public.is_arhkaka_admin()) with check (owner_id=auth.uid() or public.is_arhkaka_admin());
