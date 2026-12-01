begin;

create or replace function public.training_user_has_history(p_user_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.training_sessions where user_id = p_user_id)
    or exists (select 1 from public.attempts where user_id = p_user_id)
    or exists (select 1 from public.quiz_questions where user_id = p_user_id);
$$;

revoke all on function public.training_user_has_history(uuid) from public, anon, authenticated;

drop function if exists public.admin_list_training_users();
drop function if exists public.admin_delete_unused_training_user(uuid, text);
drop function if exists public.training_user_can_be_deleted(uuid, public.app_role, timestamptz);

create function public.admin_list_training_users()
returns table (id uuid, display_name text, role public.app_role, active boolean, email text, has_training_history boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.display_name, p.role, p.active, u.email::text,
    public.training_user_has_history(p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
  where (select public.is_admin())
  order by lower(p.display_name), p.id;
$$;

revoke all on function public.admin_list_training_users() from public, anon;
grant execute on function public.admin_list_training_users() to authenticated;

create or replace function public.admin_delete_training_user(
  p_user_id uuid, p_expected_email text, p_confirm_history boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := auth.uid();
  account_email text;
begin
  if not public.is_admin() or p_user_id = actor_id then
    raise exception 'An active admin can only delete another account' using errcode = '42501';
  end if;

  -- Lock both users in the same order for concurrent requests. The profile locks
  -- also prevent training inserts from racing with the history check and deletion.
  perform u.id from auth.users u
  where u.id in (actor_id, p_user_id) order by u.id for update;
  perform p.id from public.profiles p
  where p.id in (actor_id, p_user_id) order by p.id for update;

  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select u.email::text into account_email
  from auth.users u join public.profiles p on p.id = u.id
  where u.id = p_user_id;

  if not found or nullif(account_email, '') is distinct from p_expected_email then
    return 'account_changed';
  end if;

  if p_confirm_history is not true and public.training_user_has_history(p_user_id) then
    return 'history_changed';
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

revoke all on function public.admin_delete_training_user(uuid, text, boolean) from public, anon;
grant execute on function public.admin_delete_training_user(uuid, text, boolean) to authenticated;

commit;
