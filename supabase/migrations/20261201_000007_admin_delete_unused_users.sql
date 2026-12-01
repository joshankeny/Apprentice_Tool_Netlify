begin;

create or replace function public.training_user_can_be_deleted(
  p_user_id uuid, p_role public.app_role, p_last_sign_in_at timestamptz
)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_role = 'learner' and p_last_sign_in_at is null
    and not exists (select 1 from auth.sessions where user_id = p_user_id)
    and not exists (select 1 from public.training_sessions where user_id = p_user_id)
    and not exists (select 1 from public.attempts where user_id = p_user_id)
    and not exists (select 1 from public.quiz_questions where user_id = p_user_id);
$$;

revoke all on function public.training_user_can_be_deleted(uuid, public.app_role, timestamptz)
  from public, anon, authenticated;

drop function public.admin_list_training_users();

create function public.admin_list_training_users()
returns table (id uuid, display_name text, role public.app_role, active boolean, email text, can_delete boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.role, p.active, u.email::text,
    public.training_user_can_be_deleted(p.id, p.role, u.last_sign_in_at)
  from public.profiles p
  join auth.users u on u.id = p.id
  where (select public.is_admin())
  order by lower(p.display_name), p.id;
$$;

revoke all on function public.admin_list_training_users() from public, anon;
grant execute on function public.admin_list_training_users() to authenticated;

create or replace function public.admin_delete_unused_training_user(p_user_id uuid, p_expected_email text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_email text;
  last_sign_in timestamptz;
  account_role public.app_role;
begin
  if not public.is_admin() or p_user_id = auth.uid() then
    raise exception 'An active admin can only delete another account' using errcode = '42501';
  end if;

  -- Lock the account and profile before checking eligibility. Sign-ins and
  -- training inserts must finish first or wait until the deletion completes.
  select u.email::text, u.last_sign_in_at into account_email, last_sign_in
  from auth.users u where u.id = p_user_id for update;

  if not found or nullif(account_email, '') is distinct from p_expected_email then
    return 'account_changed';
  end if;

  select p.role into account_role
  from public.profiles p where p.id = p_user_id for update;

  if not found then
    return 'account_changed';
  end if;

  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if not public.training_user_can_be_deleted(p_user_id, account_role, last_sign_in) then
    return 'ineligible';
  end if;

  if exists (select 1 from storage.objects where owner_id = p_user_id::text) then
    return 'owns_files';
  end if;

  delete from auth.users where id = p_user_id;
  if not found then
    return 'account_changed';
  end if;
  return 'deleted';
end;
$$;

revoke all on function public.admin_delete_unused_training_user(uuid, text) from public, anon;
grant execute on function public.admin_delete_unused_training_user(uuid, text) to authenticated;

commit;
