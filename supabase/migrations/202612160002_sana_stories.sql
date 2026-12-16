-- SANA SUDAN stories: real user-uploaded image/video stories with 24-hour expiry.
begin;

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
create policy "SANA users read active stories"
  on public.stories for select to authenticated
  using (expires_at > now());

drop policy if exists "SANA users publish own stories" on public.stories;
create policy "SANA users publish own stories"
  on public.stories for insert to authenticated
  with check (user_id = auth.uid() and expires_at <= now() + interval '25 hours');

drop policy if exists "SANA users delete own stories" on public.stories;
create policy "SANA users delete own stories"
  on public.stories for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on public.stories to authenticated;

drop policy if exists "SANA users read active story media" on storage.objects;
create policy "SANA users read active story media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'arhkaka-media'
    and exists (
      select 1 from public.stories s
      where s.storage_path = name and s.expires_at > now()
    )
  );

commit;
