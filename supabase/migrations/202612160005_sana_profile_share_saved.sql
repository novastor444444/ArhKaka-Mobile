-- SANA SUDAN 1.3.1: saved-post persistence and public profile images.
begin;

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
