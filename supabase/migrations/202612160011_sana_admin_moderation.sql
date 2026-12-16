-- SANA SUDAN: complete the admin console's safe moderation permissions.
-- Renumbered to 202612160011 to avoid a duplicate Supabase migration version.
-- Run once after 202612160001_sana_admin.sql and the core social migration.
begin;

-- The RLS policy still limits each administrator to their own grant row.
grant select on public.sana_admins to authenticated;

-- Keep the legacy admin console policies in sync with the new verified owner
-- grant, so the same authorized owner can manage feedback, pages, groups,
-- and application settings without creating a second administrator identity.
create or replace function public.is_arhkaka_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $sana_admin$
  select
    exists (select 1 from public.admin_roles ar where ar.user_id = (select auth.uid()))
    or exists (select 1 from public.sana_admins sa where sa.user_id = (select auth.uid()));
$sana_admin$;
revoke all on function public.is_arhkaka_admin() from public;
grant execute on function public.is_arhkaka_admin() to authenticated;

grant select, insert, update on public.user_feedback to authenticated;

-- Administrators may inspect all posts, including non-public posts, in the
-- moderation console. Ordinary users retain the existing audience policies.
drop policy if exists "SANA admins read all posts" on public.posts;
create policy "SANA admins read all posts"
  on public.posts for select to authenticated
  using (public.is_sana_admin());

-- Give the admin console access to submitted reports and their status only.
drop policy if exists "SANA admins read all reports" on public.reports;
create policy "SANA admins read all reports"
  on public.reports for select to authenticated
  using (public.is_sana_admin());

drop policy if exists "SANA admins update report status" on public.reports;
create policy "SANA admins update report status"
  on public.reports for update to authenticated
  using (public.is_sana_admin())
  with check (
    public.is_sana_admin()
    and status in ('open','reviewing','resolved','dismissed')
  );

grant select, update on public.reports to authenticated;

-- A story must belong to its uploader, point into that user's own stories
-- folder, and have a real future expiry no more than 24 hours away.
drop policy if exists "SANA users publish own stories" on public.stories;
create policy "SANA users publish own stories"
  on public.stories for insert to authenticated
  with check (
    user_id = auth.uid()
    and storage_path like (auth.uid()::text || '/stories/%')
    and expires_at > now()
    and expires_at <= now() + interval '24 hours 5 minutes'
  );

commit;
