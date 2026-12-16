-- ArhKaka core social migration (safe additive migration)
-- Run after supabase/schema.sql in Supabase SQL Editor.
begin;

-- Profile privacy and discoverability
alter table public.profiles
  add column if not exists city text,
  add column if not exists country text,
  add column if not exists cover_url text,
  add column if not exists profile_visibility text not null default 'public'
    check (profile_visibility in ('public','friends','private'));

-- Post audience and edit tracking
alter table public.posts
  add column if not exists audience text not null default 'public'
    check (audience in ('public','friends','private')),
  add column if not exists updated_at timestamptz not null default now();

create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists posts_user_created_idx on public.posts(user_id, created_at desc);
create index if not exists comments_post_created_idx on public.comments(post_id, created_at);
create index if not exists friend_requests_receiver_status_idx on public.friend_requests(receiver_id,status);

-- Multiple media items per post (private bucket policies are below)
create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  media_type text not null check (media_type in ('image','video')),
  mime_type text,
  byte_size bigint check (byte_size is null or byte_size >= 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique(post_id, storage_path)
);
create index if not exists post_media_post_idx on public.post_media(post_id,position);

-- Accepted friendships are stored symmetrically in one row.
create table if not exists public.friendships (
  user_low uuid not null references public.profiles(id) on delete cascade,
  user_high uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_low,user_high),
  check(user_low < user_high)
);

-- One-way follows
create table if not exists public.followers (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(follower_id,followed_id),
  check(follower_id <> followed_id)
);
create index if not exists followers_followed_idx on public.followers(followed_id);

-- Direct conversations; group-ready membership structure.
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'direct' check (kind in ('direct','group')),
  title text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  primary key(conversation_id,user_id)
);
create index if not exists conversation_members_user_idx on public.conversation_members(user_id);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text check (body is null or char_length(body) <= 10000),
  media_path text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  check (nullif(trim(coalesce(body,'')), '') is not null or media_path is not null)
);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id,created_at desc);

-- In-app notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('friend_request','friend_accepted','follow','like','comment','reply','message','admin','security')),
  entity_id uuid,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_created_idx on public.notifications(recipient_id,created_at desc);

-- Blocks and reports
create table if not exists public.blocked_users (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(blocker_id,blocked_id),
  check(blocker_id <> blocked_id)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check(target_type in ('user','post','comment','group','page')),
  target_id uuid not null,
  reason text not null,
  details text,
  status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create index if not exists reports_status_created_idx on public.reports(status,created_at);

-- RLS for new tables
alter table public.post_media enable row level security;
alter table public.friendships enable row level security;
alter table public.followers enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.blocked_users enable row level security;
alter table public.reports enable row level security;

-- Replace overly broad post visibility policy with audience-aware access.
drop policy if exists "Posts readable by signed-in users" on public.posts;
create policy "Posts visible according to audience" on public.posts
for select to authenticated using (
  user_id = auth.uid()
  or audience = 'public'
  or (audience = 'friends' and exists (
    select 1 from public.friendships f
    where (f.user_low = auth.uid() and f.user_high = posts.user_id)
       or (f.user_high = auth.uid() and f.user_low = posts.user_id)
  ))
);

-- Media metadata follows the visibility of its parent post.
create policy "Post media follows post visibility" on public.post_media
for select to authenticated using (
  exists(select 1 from public.posts p where p.id = post_id)
);
create policy "Owners add post media" on public.post_media
for insert to authenticated with check (
  owner_id = auth.uid()
  and exists(select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())
);
create policy "Owners remove post media" on public.post_media
for delete to authenticated using (owner_id = auth.uid());

create policy "Users read own friendship edges" on public.friendships
for select to authenticated using (auth.uid() = user_low or auth.uid() = user_high);
create policy "Users read follows" on public.followers
for select to authenticated using (auth.uid() = follower_id or auth.uid() = followed_id);
create policy "Users follow others" on public.followers
for insert to authenticated with check (auth.uid() = follower_id);
create policy "Users unfollow themselves" on public.followers
for delete to authenticated using (auth.uid() = follower_id);

create or replace function public.is_conversation_member(target_conversation uuid, target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation and cm.user_id = target_user
  );
$$;
create or replace function public.is_conversation_creator(target_conversation uuid, target_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(
    select 1 from public.conversations c
    where c.id = target_conversation and c.created_by = target_user
  );
$$;

create policy "Conversation members can view conversations" on public.conversations
for select to authenticated using (public.is_conversation_member(id, auth.uid()));
create policy "Signed-in users create conversations" on public.conversations
for insert to authenticated with check (created_by = auth.uid());
create policy "Members can view membership" on public.conversation_members
for select to authenticated using (public.is_conversation_member(conversation_id, auth.uid()));
create policy "Conversation creator adds members" on public.conversation_members
for insert to authenticated with check (
  public.is_conversation_creator(conversation_id, auth.uid())
  or user_id = auth.uid()
);
create policy "Members update own read marker" on public.conversation_members
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Members read messages" on public.messages
for select to authenticated using (public.is_conversation_member(conversation_id, auth.uid()));
create policy "Members send messages as themselves" on public.messages
for insert to authenticated with check (
  sender_id = auth.uid() and public.is_conversation_member(conversation_id, auth.uid())
);
create policy "Senders edit own messages" on public.messages
for update to authenticated using (sender_id = auth.uid()) with check (sender_id = auth.uid());

create policy "Users read own notifications" on public.notifications
for select to authenticated using (recipient_id = auth.uid());
create policy "Users mark own notifications read" on public.notifications
for update to authenticated using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create policy "Users manage blocks they create" on public.blocked_users
for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "Users submit reports" on public.reports
for insert to authenticated with check (reporter_id = auth.uid());
create policy "Users view reports they submitted" on public.reports
for select to authenticated using (reporter_id = auth.uid());

-- Materialize an accepted request as a friendship edge.
create or replace function public.materialize_accepted_friendship()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    insert into public.friendships(user_low,user_high)
    values (least(new.sender_id,new.receiver_id), greatest(new.sender_id,new.receiver_id))
    on conflict do nothing;
    insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
    values (new.sender_id,new.receiver_id,'friend_accepted',new.id,'تم قبول طلب الصداقة.');
  end if;
  return new;
end;
$$;
drop trigger if exists friend_request_accepted on public.friend_requests;
create trigger friend_request_accepted
after update of status on public.friend_requests
for each row execute function public.materialize_accepted_friendship();

-- Ensure the public schema tables are available to the authenticated API role.
grant select, insert, update, delete on public.post_media, public.friendships, public.followers,
  public.conversations, public.conversation_members, public.messages, public.notifications,
  public.blocked_users, public.reports to authenticated;

commit;
