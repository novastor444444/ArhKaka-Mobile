-- Tighten verification approval: only pending requests with uploaded receipts can be approved.
create or replace function public.admin_review_verification_request(p_request_id uuid, p_approve boolean, p_note text default null)
returns table(request_id uuid, new_status text, verified_until timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_user_id uuid; v_until timestamptz; v_status text; v_receipt text; v_current text;
begin
 if not public.is_sana_admin() then raise exception 'غير مصرح: صلاحية المدير مطلوبة'; end if;
 select user_id, receipt_path, status into v_user_id, v_receipt, v_current
 from public.verification_requests where id=p_request_id for update;
 if v_user_id is null then raise exception 'طلب التوثيق غير موجود'; end if;
 if v_current <> 'pending' then raise exception 'تمت مراجعة هذا الطلب مسبقاً'; end if;
 if v_receipt is null then raise exception 'لا يمكن الموافقة قبل إرفاق إشعار الدفع'; end if;
 if p_approve then
  v_until := now() + interval '1 year';
  v_status := 'approved';
  update public.profiles set verified_until=v_until where id=v_user_id;
 else
  v_until := null;
  v_status := 'rejected';
 end if;
 update public.verification_requests
 set status=v_status, admin_note=p_note, reviewed_at=now(), reviewed_by=(select auth.uid()), verified_until=v_until
 where id=p_request_id;
 return query select p_request_id,v_status,v_until;
end;
$$;
revoke all on function public.admin_review_verification_request(uuid,boolean,text) from public;
grant execute on function public.admin_review_verification_request(uuid,boolean,text) to authenticated;

create or replace function public.admin_revoke_verified_badge(p_user_id uuid, p_note text default null)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
 if not public.is_sana_admin() then raise exception 'غير مصرح: صلاحية المدير مطلوبة'; end if;
 update public.profiles set verified_until=null where id=p_user_id;
 update public.verification_requests
 set status='expired', admin_note=coalesce(p_note,'تم سحب علامة التوثيق بواسطة الإدارة'), reviewed_at=now(), reviewed_by=(select auth.uid())
 where user_id=p_user_id and status='approved' and verified_until>now();
 return found;
end;
$$;
revoke all on function public.admin_revoke_verified_badge(uuid,text) from public;
grant execute on function public.admin_revoke_verified_badge(uuid,text) to authenticated;
