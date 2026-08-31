-- Robot-installed parts and one atomic movement primitive for every inventory location.
create type public.inventory_location_type as enum ('stock', 'member', 'robot', 'discarded');

alter type public.inventory_event_type add value if not exists 'move';
alter type public.inventory_event_type add value if not exists 'discard';

create table public.robot_parts (
  robot_id uuid not null references public.projects(id) on delete restrict,
  item_id uuid not null references public.inventory_items(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  updated_at timestamptz not null default now(),
  primary key (robot_id, item_id)
);

create index robot_parts_item_idx on public.robot_parts(item_id);

alter table public.inventory_events
  add column source_type public.inventory_location_type,
  add column source_id uuid,
  add column destination_type public.inventory_location_type,
  add column destination_id uuid,
  add constraint inventory_events_source_shape check (
    (source_type is null and source_id is null) or
    (source_type = 'stock' and source_id is null) or
    (source_type in ('member', 'robot') and source_id is not null)
  ),
  add constraint inventory_events_destination_shape check (
    (destination_type is null and destination_id is null) or
    (destination_type in ('stock', 'discarded') and destination_id is null) or
    (destination_type in ('member', 'robot') and destination_id is not null)
  );

alter table public.robot_parts enable row level security;
grant select on public.robot_parts to authenticated;

create policy robot_parts_read on public.robot_parts
  for select to authenticated
  using (private.is_active_member());

create or replace function public.move_inventory_part(
  p_item_id uuid,
  p_quantity integer,
  p_source_type public.inventory_location_type,
  p_source_id uuid,
  p_destination_type public.inventory_location_type,
  p_destination_id uuid,
  p_reason text
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  item_row public.inventory_items%rowtype;
  source_quantity integer;
  destination_status public.project_status;
begin
  if not private.is_active_member() then raise exception 'ACCOUNT_INACTIVE'; end if;
  if p_quantity is null or p_quantity <= 0 then raise exception 'INVALID_QUANTITY'; end if;
  if p_source_type is null or p_destination_type is null or p_source_type = 'discarded' then
    raise exception 'INVALID_LOCATION';
  end if;
  if (p_source_type = 'stock' and p_source_id is not null)
    or (p_source_type in ('member', 'robot') and p_source_id is null)
    or (p_destination_type in ('stock', 'discarded') and p_destination_id is not null)
    or (p_destination_type in ('member', 'robot') and p_destination_id is null) then
    raise exception 'INVALID_LOCATION';
  end if;
  if p_source_type = p_destination_type and p_source_id is not distinct from p_destination_id then
    raise exception 'SAME_LOCATION';
  end if;
  if p_source_type = 'member' and p_source_id <> caller_id and not private.is_admin() then
    raise exception 'FORBIDDEN';
  end if;
  if p_destination_type = 'member' and p_destination_id <> caller_id then
    raise exception 'FORBIDDEN';
  end if;
  if p_destination_type = 'discarded' and not private.is_admin() then
    raise exception 'FORBIDDEN';
  end if;

  select * into item_row from public.inventory_items where id = p_item_id for update;
  if item_row.id is null then raise exception 'ITEM_NOT_FOUND'; end if;
  if item_row.is_archived then raise exception 'ITEM_ARCHIVED'; end if;

  if p_destination_type = 'robot' then
    select status into destination_status from public.projects where id = p_destination_id;
    if destination_status is null then raise exception 'ROBOT_NOT_FOUND'; end if;
    if destination_status = 'archived' then raise exception 'ROBOT_ARCHIVED'; end if;
  end if;

  case p_source_type
    when 'stock' then
      if item_row.available_quantity < p_quantity then raise exception 'INSUFFICIENT_SOURCE'; end if;
      update public.inventory_items
        set available_quantity = available_quantity - p_quantity
        where id = p_item_id;
    when 'member' then
      select quantity into source_quantity
        from public.item_custody
        where item_id = p_item_id and user_id = p_source_id
        for update;
      if source_quantity is null or source_quantity < p_quantity then raise exception 'INSUFFICIENT_SOURCE'; end if;
      if source_quantity = p_quantity then
        delete from public.item_custody where item_id = p_item_id and user_id = p_source_id;
      else
        update public.item_custody
          set quantity = quantity - p_quantity, updated_at = now()
          where item_id = p_item_id and user_id = p_source_id;
      end if;
    when 'robot' then
      select quantity into source_quantity
        from public.robot_parts
        where item_id = p_item_id and robot_id = p_source_id
        for update;
      if source_quantity is null or source_quantity < p_quantity then raise exception 'INSUFFICIENT_SOURCE'; end if;
      if source_quantity = p_quantity then
        delete from public.robot_parts where item_id = p_item_id and robot_id = p_source_id;
      else
        update public.robot_parts
          set quantity = quantity - p_quantity, updated_at = now()
          where item_id = p_item_id and robot_id = p_source_id;
      end if;
    else
      raise exception 'INVALID_LOCATION';
  end case;

  case p_destination_type
    when 'stock' then
      update public.inventory_items
        set available_quantity = available_quantity + p_quantity
        where id = p_item_id;
    when 'member' then
      insert into public.item_custody(item_id, user_id, quantity)
        values(p_item_id, p_destination_id, p_quantity)
        on conflict(item_id, user_id) do update
          set quantity = public.item_custody.quantity + excluded.quantity, updated_at = now();
    when 'robot' then
      insert into public.robot_parts(robot_id, item_id, quantity)
        values(p_destination_id, p_item_id, p_quantity)
        on conflict(robot_id, item_id) do update
          set quantity = public.robot_parts.quantity + excluded.quantity, updated_at = now();
    when 'discarded' then
      update public.inventory_items
        set total_quantity = total_quantity - p_quantity
        where id = p_item_id;
    else
      raise exception 'INVALID_LOCATION';
  end case;

  insert into public.inventory_events(
    item_id,
    event_type,
    quantity,
    total_before,
    total_after,
    actor_id,
    reason,
    source_type,
    source_id,
    destination_type,
    destination_id
  ) values (
    p_item_id,
    case when p_destination_type = 'discarded' then 'discard'::public.inventory_event_type else 'move'::public.inventory_event_type end,
    p_quantity,
    case when p_destination_type = 'discarded' then item_row.total_quantity else null end,
    case when p_destination_type = 'discarded' then item_row.total_quantity - p_quantity else null end,
    caller_id,
    nullif(trim(p_reason), ''),
    p_source_type,
    p_source_id,
    p_destination_type,
    p_destination_id
  );
end;
$$;

create or replace function public.archive_inventory_item(p_item_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if exists(select 1 from public.item_custody where item_id = p_item_id)
    or exists(select 1 from public.robot_parts where item_id = p_item_id) then
    raise exception 'OUTSTANDING_CUSTODY';
  end if;
  update public.inventory_items set is_archived = true where id = p_item_id;
end;
$$;

create or replace function public.set_project_status(p_project_id uuid, p_status public.project_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_status = 'completed' and exists(
    select 1 from public.project_tasks where project_id = p_project_id and archived_at is null and status <> 'done'
  ) then
    raise exception 'PROJECT_HAS_OPEN_TASKS';
  end if;
  if p_status = 'archived' and exists(select 1 from public.robot_parts where robot_id = p_project_id) then
    raise exception 'ROBOT_HAS_PARTS';
  end if;
  update public.projects set status = p_status where id = p_project_id;
end;
$$;

-- Supabase grants new public functions to API roles through default privileges.
-- Remove anonymous access explicitly; the RPC also performs its own member checks.
revoke all on function public.move_inventory_part(uuid, integer, public.inventory_location_type, uuid, public.inventory_location_type, uuid, text) from public, anon;
grant execute on function public.move_inventory_part(uuid, integer, public.inventory_location_type, uuid, public.inventory_location_type, uuid, text) to authenticated;

-- Tighten the existing dashboard RPC too. Its original migration revoked PUBLIC,
-- but Supabase's explicit anon default grant remains unless it is named here.
revoke execute on function public.get_dashboard_snapshot() from anon;
