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
commit;
