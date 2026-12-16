-- Sana Sudan: five reaction types per user and post.
begin;
create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('heart','laugh','angry','cry','like')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(post_id,user_id)
);
create index if not exists post_reactions_post_type_idx
  on public.post_reactions(post_id,reaction_type);
alter table public.post_reactions enable row level security;
drop policy if exists "Visible post reactions are readable" on public.post_reactions;
create policy "Visible post reactions are readable" on public.post_reactions
for select to authenticated using (
  exists(select 1 from public.posts p where p.id=post_id)
);
drop policy if exists "Users add their own post reactions" on public.post_reactions;
create policy "Users add their own post reactions" on public.post_reactions
for insert to authenticated with check (user_id=auth.uid());
drop policy if exists "Users update their own post reactions" on public.post_reactions;
create policy "Users update their own post reactions" on public.post_reactions
for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists "Users remove their own post reactions" on public.post_reactions;
create policy "Users remove their own post reactions" on public.post_reactions
for delete to authenticated using (user_id=auth.uid());
grant select,insert,update,delete on public.post_reactions to authenticated;

-- Notify the post owner when another member reacts.
create or replace function public.notify_post_reaction()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  recipient uuid;
  actor_name text;
  reaction_label text;
begin
  select p.user_id into recipient from public.posts p where p.id=new.post_id;
  if recipient is not null and recipient <> new.user_id then
    select coalesce(pr.display_name,'عضو سَنا سودان') into actor_name from public.profiles pr where pr.id=new.user_id;
    reaction_label := case new.reaction_type
      when 'heart' then '❤️'
      when 'laugh' then '😂'
      when 'angry' then '😡'
      when 'cry' then '😢'
      else '👍'
    end;
    insert into public.notifications(recipient_id,actor_id,kind,entity_id,body)
    values(recipient,new.user_id,'like',new.post_id,coalesce(actor_name,'عضو') || ' تفاعل مع منشورك ' || reaction_label);
  end if;
  return new;
end;
$$;
drop trigger if exists notify_post_reaction_insert on public.post_reactions;
create trigger notify_post_reaction_insert after insert or update on public.post_reactions
for each row execute function public.notify_post_reaction();

-- Enable realtime delivery when the Supabase project uses the standard publication.
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='post_reactions') then
    alter publication supabase_realtime add table public.post_reactions;
  end if;
end $$;
commit;
