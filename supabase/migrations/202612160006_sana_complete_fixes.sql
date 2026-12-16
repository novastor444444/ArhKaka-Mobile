-- SANA SUDAN consolidated database setup. Run once in Supabase SQL Editor.
begin;

-- SANA SUDAN: consolidated setup for administrator access, stories/reactions, saved posts, and profile photos.
-- If the administrator account uses a different email, replace safwan.almustafa@gmail.com in the bootstrap trigger below before running.
-- SANA SUDAN: secure administrator bootstrap and moderation RPCs.
-- The administrator is granted by matching the verified auth account email.
create table if not exists public.sana_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.sana_admins enable row level security;
drop policy if exists "Admins can read own admin grant" on public.sana_admins;
create policy "Admins can read own admin grant"
  on public.sana_admins for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_sana_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sana_admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_sana_admin() from public;
grant execute on function public.is_sana_admin() to authenticated;

create or replace function public.grant_sana_admin_for_owner_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'safwan.almustafa@gmail.com' then
    insert into public.sana_admins(user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists sana_admin_bootstrap on auth.users;
create trigger sana_admin_bootstrap
  after insert on auth.users
  for each row execute function public.grant_sana_admin_for_owner_email();

-- Also grant the role immediately if the owner account already exists.
insert into public.sana_admins(user_id)
select id from auth.users
where lower(email) = 'safwan.almustafa@gmail.com'
on conflict (user_id) do nothing;

create or replace function public.admin_delete_post(p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.sana_admins a
    where a.user_id = (select auth.uid())
  ) then
    raise exception 'غير مصرح: صلاحية المدير مطلوبة';
  end if;

  delete from public.posts where id = p_post_id;
  return found;
end;
$$;

revoke all on function public.admin_delete_post(uuid) from public;
grant execute on function public.admin_delete_post(uuid) to authenticated;


-- SANA SUDAN engagement repair: stories visibility and one source of truth for reactions.
-- Stories table and authenticated access.
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null check (media_type in ('image','video')),
  caption text check (caption is null or char_length(caption) <= 500),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index if not exists stories_active_created_idx
  on public.stories(expires_at, created_at desc);
alter table public.stories enable row level security;
drop policy if exists "SANA users read active stories" on public.stories;
create policy "SANA users read active stories" on public.stories
  for select to authenticated using (expires_at > now());
drop policy if exists "SANA users publish own stories" on public.stories;
create policy "SANA users publish own stories" on public.stories
  for insert to authenticated
  with check (user_id = auth.uid() and expires_at > now() and expires_at <= now() + interval '25 hours');
drop policy if exists "SANA users delete own stories" on public.stories;
create policy "SANA users delete own stories" on public.stories
  for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.stories to authenticated;

-- Ensure the private media bucket and story-specific object policies exist.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('arhkaka-media', 'arhkaka-media', false, 104857600,
  array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "SANA users upload story media" on storage.objects;
create policy "SANA users upload story media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'arhkaka-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] = 'stories'
  );
drop policy if exists "SANA users read active story media" on storage.objects;
create policy "SANA users read active story media" on storage.objects
  for select to authenticated using (
    bucket_id = 'arhkaka-media'
    and exists (
      select 1 from public.stories s
      where s.storage_path = name and s.expires_at > now()
    )
  );
drop policy if exists "SANA users delete own story media" on storage.objects;
create policy "SANA users delete own story media" on storage.objects
  for delete to authenticated using (
    bucket_id = 'arhkaka-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (storage.foldername(name))[2] = 'stories'
  );

-- Use one table for every reaction type (Like, Love, Haha, Angry, Sad).
create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('heart','laugh','angry','cry','like')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_reactions_post_type_idx
  on public.post_reactions(post_id, reaction_type);
alter table public.post_reactions enable row level security;
drop policy if exists "Visible post reactions are readable" on public.post_reactions;
create policy "Visible post reactions are readable" on public.post_reactions
  for select to authenticated using (
    exists (select 1 from public.posts p where p.id = post_id)
  );
drop policy if exists "Users add their own post reactions" on public.post_reactions;
create policy "Users add their own post reactions" on public.post_reactions
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users update their own post reactions" on public.post_reactions;
create policy "Users update their own post reactions" on public.post_reactions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Users remove their own post reactions" on public.post_reactions;
create policy "Users remove their own post reactions" on public.post_reactions
  for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.post_reactions to authenticated;

-- Preserve old likes by migrating them into the unified reactions table.
insert into public.post_reactions(post_id, user_id, reaction_type)
select post_id, user_id, 'like' from public.likes
on conflict (post_id, user_id) do nothing;
delete from public.likes;

-- Enable live updates for reactions when the standard Supabase publication exists.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'post_reactions'
     ) then
    alter publication supabase_realtime add table public.post_reactions;
  end if;
end $$;

-- SANA SUDAN 1.3.1: saved-post persistence and public profile images.
create table if not exists public.saved_posts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.saved_posts enable row level security;
drop policy if exists "Users manage their saved posts" on public.saved_posts;
drop policy if exists "SANA users manage own saved posts" on public.saved_posts;
create policy "SANA users manage own saved posts" on public.saved_posts
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.saved_posts to authenticated;

-- Separate public bucket for profile pictures only. Do not make arhkaka-media public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sana-avatars', 'sana-avatars', true, 12582912,
  array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "SANA profile images are publicly readable" on storage.objects;
create policy "SANA profile images are publicly readable" on storage.objects
for select to public using (bucket_id = 'sana-avatars');

drop policy if exists "SANA users upload own profile images" on storage.objects;
create policy "SANA users upload own profile images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'sana-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "SANA users update own profile images" on storage.objects;
create policy "SANA users update own profile images" on storage.objects
for update to authenticated using (
  bucket_id = 'sana-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
) with check (
  bucket_id = 'sana-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "SANA users delete own profile images" on storage.objects;
create policy "SANA users delete own profile images" on storage.objects
for delete to authenticated using (
  bucket_id = 'sana-avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);


commit;
