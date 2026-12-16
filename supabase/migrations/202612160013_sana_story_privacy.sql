-- SANA SUDAN: make story visibility follow the owner's profile privacy.
begin;

drop policy if exists "SANA users read active stories" on public.stories;
create policy "SANA users read active stories"
  on public.stories
  for select to authenticated
  using (
    expires_at > now()
    and (
      user_id = (select auth.uid())
      or coalesce(public.is_sana_admin(), false)
      or exists (
        select 1
        from public.profiles owner_profile
        where owner_profile.id = stories.user_id
          and (
            owner_profile.profile_visibility = 'public'
            or (
              owner_profile.profile_visibility = 'friends'
              and exists (
                select 1
                from public.friendships f
                where (f.user_low = (select auth.uid()) and f.user_high = stories.user_id)
                   or (f.user_high = (select auth.uid()) and f.user_low = stories.user_id)
              )
            )
          )
      )
    )
  );

-- Storage reads inherit the story table's RLS visibility, so signed URLs
-- cannot be issued for an expired or private story by an unrelated member.
drop policy if exists "SANA users read active story media" on storage.objects;
create policy "SANA users read active story media"
  on storage.objects
  for select to authenticated
  using (
    bucket_id = 'arhkaka-media'
    and exists (
      select 1
      from public.stories s
      where s.storage_path = name
        and s.expires_at > now()
    )
  );

commit;
