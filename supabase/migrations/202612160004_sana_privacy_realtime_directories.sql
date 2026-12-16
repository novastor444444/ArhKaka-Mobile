-- SANA SUDAN 1.2.6: enforce profile privacy, enable directory membership and live chat.
begin;

-- Profile privacy is enforced by RLS, not merely displayed in the client.
drop policy if exists "Profiles readable by signed-in users" on public.profiles;
drop policy if exists "SANA profiles visible by privacy" on public.profiles;
create policy "SANA profiles visible by privacy" on public.profiles
for select to authenticated using (
  id = (select auth.uid())
  or coalesce(public.is_arhkaka_admin(), false)
  or profile_visibility = 'public'
  or (
    profile_visibility = 'friends'
    and exists (
      select 1 from public.friendships f
      where (f.user_low = (select auth.uid()) and f.user_high = profiles.id)
         or (f.user_high = (select auth.uid()) and f.user_low = profiles.id)
    )
  )
);

-- A public post is not public if its author's profile is friends-only/private.
drop policy if exists "Posts visible according to audience" on public.posts;
create policy "Posts visible according to audience" on public.posts
for select to authenticated using (
  user_id = (select auth.uid())
  or coalesce(public.is_arhkaka_admin(), false)
  or (
    audience = 'public'
    and exists (
      select 1 from public.profiles pr
      where pr.id = posts.user_id and pr.profile_visibility = 'public'
    )
  )
  or (
    audience in ('public','friends')
    and exists (
      select 1 from public.profiles pr
      where pr.id = posts.user_id and pr.profile_visibility = 'friends'
    )
    and exists (
      select 1 from public.friendships f
      where (f.user_low = (select auth.uid()) and f.user_high = posts.user_id)
         or (f.user_high = (select auth.uid()) and f.user_low = posts.user_id)
    )
  )
  or (
    audience = 'friends'
    and exists (
      select 1 from public.profiles pr
      where pr.id = posts.user_id and pr.profile_visibility in ('public','friends')
    )
    and exists (
      select 1 from public.friendships f
      where (f.user_low = (select auth.uid()) and f.user_high = posts.user_id)
         or (f.user_high = (select auth.uid()) and f.user_low = posts.user_id)
    )
  )
);

-- Comments, likes and reactions inherit post visibility too; otherwise their
-- standalone tables could leak activity attached to a private post.
drop policy if exists "Comments readable by signed-in users" on public.comments;
drop policy if exists "SANA comments follow post visibility" on public.comments;
create policy "SANA comments follow post visibility" on public.comments
for select to authenticated using (
  exists(select 1 from public.posts p where p.id=comments.post_id)
);
drop policy if exists "Users create own comments" on public.comments;
drop policy if exists "Users create comments on visible posts" on public.comments;
create policy "Users create comments on visible posts" on public.comments
for insert to authenticated with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.posts p where p.id=comments.post_id)
);

drop policy if exists "Likes readable by signed-in users" on public.likes;
drop policy if exists "SANA likes follow post visibility" on public.likes;
create policy "SANA likes follow post visibility" on public.likes
for select to authenticated using (
  exists(select 1 from public.posts p where p.id=likes.post_id)
);
drop policy if exists "Users manage own likes" on public.likes;
drop policy if exists "Users like visible posts" on public.likes;
drop policy if exists "Users remove own likes" on public.likes;
create policy "Users like visible posts" on public.likes
for insert to authenticated with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.posts p where p.id=likes.post_id)
);
create policy "Users remove own likes" on public.likes
for delete to authenticated using (user_id=(select auth.uid()));

drop policy if exists "Visible post reactions are readable" on public.post_reactions;
create policy "Visible post reactions are readable" on public.post_reactions
for select to authenticated using (
  exists(select 1 from public.posts p where p.id=post_reactions.post_id)
);
drop policy if exists "Users add their own post reactions" on public.post_reactions;
create policy "Users add reactions to visible posts" on public.post_reactions
for insert to authenticated with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.posts p where p.id=post_reactions.post_id)
);
drop policy if exists "Users update their own post reactions" on public.post_reactions;
create policy "Users update reactions on visible posts" on public.post_reactions
for update to authenticated using (
  user_id=(select auth.uid())
  and exists(select 1 from public.posts p where p.id=post_reactions.post_id)
) with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.posts p where p.id=post_reactions.post_id)
);

-- Page and group membership is stored as real account relationships.
create table if not exists public.page_members (
  page_id uuid not null references public.pages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(page_id,user_id)
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
alter table public.page_members enable row level security;
alter table public.group_members enable row level security;

drop policy if exists "SANA page members readable" on public.page_members;
create policy "SANA page members readable" on public.page_members
for select to authenticated using (
  exists(select 1 from public.pages p where p.id=page_id and (p.is_public or p.owner_id=(select auth.uid()) or public.is_arhkaka_admin()))
);
drop policy if exists "SANA users join public pages" on public.page_members;
create policy "SANA users join public pages" on public.page_members
for insert to authenticated with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.pages p where p.id=page_id and p.is_public)
);
drop policy if exists "SANA users leave pages" on public.page_members;
create policy "SANA users leave pages" on public.page_members
for delete to authenticated using (user_id=(select auth.uid()));

drop policy if exists "SANA group members readable" on public.group_members;
create policy "SANA group members readable" on public.group_members
for select to authenticated using (
  exists(select 1 from public.groups g where g.id=group_id and (g.is_public or g.owner_id=(select auth.uid()) or public.is_arhkaka_admin()))
);
drop policy if exists "SANA users join public groups" on public.group_members;
create policy "SANA users join public groups" on public.group_members
for insert to authenticated with check (
  user_id=(select auth.uid())
  and exists(select 1 from public.groups g where g.id=group_id and g.is_public)
);
drop policy if exists "SANA users leave groups" on public.group_members;
create policy "SANA users leave groups" on public.group_members
for delete to authenticated using (user_id=(select auth.uid()));

-- The creator is automatically registered as the first page/group member.
create or replace function public.sana_add_directory_owner()
returns trigger language plpgsql security definer set search_path = ''
as $sana_directory$
begin
  if tg_table_name='pages' then
    insert into public.page_members(page_id,user_id) values(new.id,new.owner_id) on conflict do nothing;
  elsif tg_table_name='groups' then
    insert into public.group_members(group_id,user_id) values(new.id,new.owner_id) on conflict do nothing;
  end if;
  return new;
end;
$sana_directory$;
drop trigger if exists sana_page_owner_member on public.pages;
create trigger sana_page_owner_member after insert on public.pages
for each row execute function public.sana_add_directory_owner();
drop trigger if exists sana_group_owner_member on public.groups;
create trigger sana_group_owner_member after insert on public.groups
for each row execute function public.sana_add_directory_owner();

insert into public.page_members(page_id,user_id)
select id,owner_id from public.pages on conflict do nothing;
insert into public.group_members(group_id,user_id)
select id,owner_id from public.groups on conflict do nothing;

grant select,insert,delete on public.page_members,public.group_members to authenticated;

-- Enable Supabase Realtime for messages and in-app notifications.
do $sana_realtime$
declare t text;
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach t in array array['messages','notifications','conversations'] loop
      if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
        execute format('alter publication supabase_realtime add table public.%I',t);
      end if;
    end loop;
  end if;
end;
$sana_realtime$;

commit;
