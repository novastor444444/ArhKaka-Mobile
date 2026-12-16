create or replace function public.admin_revoke_verified_badge(p_user_id uuid, p_note text default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_count integer;
begin
 if not public.is_sana_admin() then raise exception 'غير مصرح: صلاحية المدير مطلوبة'; end if;
 update public.profiles set verified_until=null where id=p_user_id;
 update public.verification_requests
 set status='expired', verified_until=null, admin_note=coalesce(p_note,'تم سحب علامة التوثيق بواسطة الإدارة'), reviewed_at=now(), reviewed_by=(select auth.uid())
 where user_id=p_user_id and status='approved' and verified_until>now();
 get diagnostics v_count = row_count;
 return v_count > 0;
end;
$$;
revoke all on function public.admin_revoke_verified_badge(uuid,text) from public;
grant execute on function public.admin_revoke_verified_badge(uuid,text) to authenticated;
