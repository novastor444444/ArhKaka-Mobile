-- SANA SUDAN: secure administrator bootstrap and moderation RPCs.
-- The administrator is granted by matching the verified auth account email.
create table if not exists public.sana_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.sana_admins enable row level security;
drop policy if exists "Admins can read own admin grant" on public.sana_admins;
create policy "Admins can read own admin grant"
  on public.sana_admins for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_sana_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.sana_admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_sana_admin() from public;
grant execute on function public.is_sana_admin() to authenticated;

create or replace function public.grant_sana_admin_for_owner_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'safwan.almustafa@gmail.com' then
    insert into public.sana_admins(user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists sana_admin_bootstrap on auth.users;
create trigger sana_admin_bootstrap
  after insert on auth.users
  for each row execute function public.grant_sana_admin_for_owner_email();

-- Also grant the role immediately if the owner account already exists.
insert into public.sana_admins(user_id)
select id from auth.users
where lower(email) = 'safwan.almustafa@gmail.com'
on conflict (user_id) do nothing;

create or replace function public.admin_delete_post(p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.sana_admins a
    where a.user_id = (select auth.uid())
  ) then
    raise exception 'غير مصرح: صلاحية المدير مطلوبة';
  end if;

  delete from public.posts where id = p_post_id;
  return found;
end;
$$;

revoke all on function public.admin_delete_post(uuid) from public;
grant execute on function public.admin_delete_post(uuid) to authenticated;
