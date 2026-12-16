-- SANA SUDAN: annual blue verification badge requests.
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique default ('SANA-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  user_email text not null,
  reason text not null,
  receipt_path text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired')),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  verified_until timestamptz
);
create index if not exists verification_requests_user_idx on public.verification_requests(user_id, created_at desc);
create index if not exists verification_requests_status_idx on public.verification_requests(status, created_at desc);
alter table public.verification_requests enable row level security;
drop policy if exists "Users create own verification requests" on public.verification_requests;
create policy "Users create own verification requests" on public.verification_requests
 for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending' and receipt_path is null);
drop policy if exists "Users read own verification requests" on public.verification_requests;
create policy "Users read own verification requests" on public.verification_requests
 for select to authenticated using (user_id = (select auth.uid()) or public.is_sana_admin());
drop policy if exists "Users attach receipt to own pending request" on public.verification_requests;
create policy "Users attach receipt to own pending request" on public.verification_requests
 for update to authenticated using (user_id = (select auth.uid()) and status = 'pending' and receipt_path is null)
 with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists "Users delete own incomplete verification request" on public.verification_requests;
create policy "Users delete own incomplete verification request" on public.verification_requests
 for delete to authenticated using (user_id = (select auth.uid()) and status = 'pending' and receipt_path is null);

alter table public.profiles add column if not exists verified_until timestamptz;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('sana-verification-receipts','sana-verification-receipts',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false, file_size_limit=10485760, allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Users upload own verification receipts" on storage.objects;
create policy "Users upload own verification receipts" on storage.objects
 for insert to authenticated with check (
  bucket_id='sana-verification-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 );
drop policy if exists "Admins read verification receipts" on storage.objects;
create policy "Admins read verification receipts" on storage.objects
 for select to authenticated using (bucket_id='sana-verification-receipts' and public.is_sana_admin());
drop policy if exists "Users delete own verification receipts" on storage.objects;
create policy "Users delete own verification receipts" on storage.objects
 for delete to authenticated using (
  bucket_id='sana-verification-receipts' and (storage.foldername(name))[1]=(select auth.uid())::text
 );

create or replace function public.admin_review_verification_request(p_request_id uuid, p_approve boolean, p_note text default null)
returns table(request_id uuid, new_status text, verified_until timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_user_id uuid; v_until timestamptz; v_status text;
begin
 if not public.is_sana_admin() then raise exception 'غير مصرح: صلاحية المدير مطلوبة'; end if;
 select user_id into v_user_id from public.verification_requests where id=p_request_id for update;
 if v_user_id is null then raise exception 'طلب التوثيق غير موجود'; end if;
 if p_approve then
  v_until := now() + interval '1 year';
  v_status := 'approved';
  update public.profiles set verified_until=v_until where id=v_user_id;
 else
  v_until := null;
  v_status := 'rejected';
  update public.profiles set verified_until=null where id=v_user_id and (verified_until is null or verified_until <= now());
 end if;
 update public.verification_requests
 set status=v_status, admin_note=p_note, reviewed_at=now(), reviewed_by=(select auth.uid()), verified_until=v_until
 where id=p_request_id;
 return query select p_request_id,v_status,v_until;
end;
$$;
revoke all on function public.admin_review_verification_request(uuid,boolean,text) from public;
grant execute on function public.admin_review_verification_request(uuid,boolean,text) to authenticated;
