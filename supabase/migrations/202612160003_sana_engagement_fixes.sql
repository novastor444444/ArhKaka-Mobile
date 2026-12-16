-- SANA SUDAN engagement repair: stories visibility and one source of truth for reactions.
begin;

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

commit;
