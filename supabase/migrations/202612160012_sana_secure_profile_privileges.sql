-- SANA SUDAN: lock down verified badge fields and verification receipt ownership.
-- Existing profile RLS permits users to update their own row; column grants must
-- ensure that this does not let a member set verified_until directly.

begin;

-- Profile creation is performed by the trusted auth.users trigger.
-- Members only need to update the non-privileged profile fields used by the app.
revoke insert, update on table public.profiles from public, anon, authenticated;
grant update (username, display_name, bio, avatar_url, cover_url, profile_visibility, updated_at)
  on table public.profiles to authenticated;

-- A member may attach only an object stored inside their own private folder.
drop policy if exists "Users attach receipt to own pending request" on public.verification_requests;
create policy "Users attach receipt to own pending request"
  on public.verification_requests
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and status = 'pending'
    and receipt_path is null
  )
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and receipt_path is not null
    and (storage.foldername(receipt_path))[1] = (select auth.uid())::text
  );

commit;
