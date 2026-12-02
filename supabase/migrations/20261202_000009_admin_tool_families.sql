begin;

create or replace function public.admin_save_tool_family(
  p_id uuid, p_version timestamptz, p_name text, p_assignments jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  saved_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if coalesce(char_length(btrim(p_name)), 0) not between 1 and 200
     or jsonb_typeof(p_assignments) is distinct from 'array'
     or (p_id is null) <> (p_version is null) then
    raise exception 'Enter a family name and check the selected tools' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_assignments) as a(tool_id uuid, family_id uuid, selected boolean)
    group by a.tool_id
    having a.tool_id is null or count(*) > 1
      or bool_or(a.selected is null or (not a.selected and (p_id is null or a.family_id is distinct from p_id)))
  ) then
    raise exception 'Check the selected tools' using errcode = '22023';
  end if;

  -- Prevent a tool edit or another family save from changing membership while it is checked and replaced.
  lock table public.tools in share row exclusive mode;

  if exists (
    select 1
    from jsonb_to_recordset(p_assignments) as a(tool_id uuid, family_id uuid, selected boolean)
    left join public.tools t on t.id = a.tool_id
    where t.id is null or t.family_id is distinct from a.family_id
  ) or exists (
    select 1 from public.tools t
    where t.family_id = p_id and not exists (
      select 1
      from jsonb_to_recordset(p_assignments) as a(tool_id uuid)
      where a.tool_id = t.id
    )
  ) then
    raise exception 'Tool assignments changed. Reopen the family before saving again' using errcode = '40001';
  end if;

  if p_id is null then
    insert into public.tool_families (name)
    values (btrim(p_name))
    returning id into saved_id;
  else
    update public.tool_families
    set name = btrim(p_name),
        updated_at = greatest(clock_timestamp(), updated_at + interval '1 microsecond')
    where id = p_id and updated_at = p_version
    returning id into saved_id;

    if saved_id is null then
      raise exception 'This family changed. Reopen it before saving again' using errcode = '40001';
    end if;
  end if;

  update public.tools t
  set family_id = case when a.selected then saved_id end,
      updated_at = greatest(clock_timestamp(), t.updated_at + interval '1 microsecond')
  from jsonb_to_recordset(p_assignments) as a(tool_id uuid, selected boolean)
  where t.id = a.tool_id and t.family_id is distinct from (case when a.selected then saved_id end);

  return saved_id;
end;
$$;

revoke all on function public.admin_save_tool_family(uuid, timestamptz, text, jsonb) from public, anon;
grant execute on function public.admin_save_tool_family(uuid, timestamptz, text, jsonb) to authenticated;

commit;
