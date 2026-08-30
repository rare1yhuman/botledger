-- BotLedger: private, single-team inventory custody and build tracking.
create extension if not exists pgcrypto;

create type public.user_role as enum ('admin', 'member');
create type public.project_status as enum ('active', 'completed', 'archived');
create type public.task_status as enum ('todo', 'in_progress', 'done');
create type public.inventory_event_type as enum ('created', 'adjusted', 'checkout', 'return');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (char_length(display_name) between 2 and 100),
  role public.user_role not null default 'member',
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  sku text unique,
  category text,
  storage_location text,
  notes text,
  total_quantity integer not null default 0 check (total_quantity >= 0),
  available_quantity integer not null default 0 check (available_quantity >= 0 and available_quantity <= total_quantity),
  low_stock_threshold integer not null default 0 check (low_stock_threshold >= 0),
  is_archived boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.item_custody (
  item_id uuid not null references public.inventory_items(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  updated_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

create table public.inventory_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete restrict,
  event_type public.inventory_event_type not null,
  quantity integer not null check (quantity >= 0),
  total_before integer,
  total_after integer,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  holder_id uuid references public.profiles(id) on delete restrict,
  reason text,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  description text,
  status public.project_status not null default 'active',
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  title text not null check (char_length(title) between 2 and 160),
  description text,
  status public.task_status not null default 'todo',
  assignee_id uuid references public.profiles(id) on delete set null,
  due_date date,
  archived_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  updated_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  body text not null check (char_length(body) between 2 and 3000),
  progress_snapshot integer not null check (progress_snapshot between 0 and 100),
  completed_task_snapshot integer not null check (completed_task_snapshot >= 0),
  total_task_snapshot integer not null check (total_task_snapshot >= 0),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index inventory_items_active_name_idx on public.inventory_items(is_archived, name);
create index item_custody_user_idx on public.item_custody(user_id) where quantity > 0;
create index inventory_events_item_created_idx on public.inventory_events(item_id, created_at desc);
create index projects_status_updated_idx on public.projects(status, updated_at desc);
create index project_tasks_project_status_idx on public.project_tasks(project_id, status) where archived_at is null;
create index project_updates_project_created_idx on public.project_updates(project_id, created_at desc) where deleted_at is null;

create schema if not exists private;
revoke all on schema private from public;

create or replace function private.is_active_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and is_active);
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = (select auth.uid()) and is_active and role = 'admin');
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_active_member() to authenticated;
grant execute on function private.is_admin() to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  requested_role public.user_role;
begin
  requested_role := case when new.raw_app_meta_data ->> 'role' = 'admin' then 'admin'::public.user_role else 'member'::public.user_role end;
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)), requested_role);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger inventory_items_touch before update on public.inventory_items for each row execute function private.touch_updated_at();
create trigger projects_touch before update on public.projects for each row execute function private.touch_updated_at();
create trigger project_tasks_touch before update on public.project_tasks for each row execute function private.touch_updated_at();
create trigger project_updates_touch before update on public.project_updates for each row execute function private.touch_updated_at();

create or replace function private.log_new_inventory_item()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.inventory_events(item_id, event_type, quantity, total_before, total_after, actor_id, reason)
  values(new.id, 'created', new.total_quantity, 0, new.total_quantity, (select auth.uid()), 'Initial stock');
  return new;
end;
$$;

create trigger inventory_item_created after insert on public.inventory_items for each row execute function private.log_new_inventory_item();

alter table public.profiles enable row level security;
alter table public.inventory_items enable row level security;
alter table public.item_custody enable row level security;
alter table public.inventory_events enable row level security;
alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;
alter table public.project_updates enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.inventory_items, public.item_custody, public.inventory_events, public.projects, public.project_tasks, public.project_updates to authenticated;
grant update (must_change_password) on public.profiles to authenticated;
grant insert (name, sku, category, storage_location, notes, total_quantity, available_quantity, low_stock_threshold) on public.inventory_items to authenticated;
grant insert (name, description, created_by) on public.projects to authenticated;
grant update (name, description, updated_at) on public.projects to authenticated;
grant insert (project_id, title, description, status, assignee_id, due_date, created_by, updated_by) on public.project_tasks to authenticated;
grant update (title, description, status, assignee_id, due_date, updated_by, updated_at) on public.project_tasks to authenticated;
grant update (body, deleted_at, updated_at) on public.project_updates to authenticated;

create policy profiles_read on public.profiles for select to authenticated using (private.is_active_member());
create policy profile_complete_setup on public.profiles for update to authenticated using (id = (select auth.uid()) and private.is_active_member()) with check (id = (select auth.uid()) and private.is_active_member());
create policy inventory_read on public.inventory_items for select to authenticated using (private.is_active_member());
create policy inventory_admin_insert on public.inventory_items for insert to authenticated with check (private.is_admin() and available_quantity = total_quantity);
create policy custody_read on public.item_custody for select to authenticated using (private.is_active_member());
create policy inventory_events_read on public.inventory_events for select to authenticated using (private.is_active_member());
create policy projects_read on public.projects for select to authenticated using (private.is_active_member());
create policy projects_admin_insert on public.projects for insert to authenticated with check (private.is_admin());
create policy projects_admin_update on public.projects for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy tasks_read on public.project_tasks for select to authenticated using (private.is_active_member());
create policy tasks_member_insert on public.project_tasks for insert to authenticated with check (
  private.is_active_member() and created_by = (select auth.uid()) and updated_by = (select auth.uid()) and
  exists(select 1 from public.projects p where p.id = project_id and p.status = 'active')
);
create policy tasks_member_update on public.project_tasks for update to authenticated using (
  private.is_active_member() and exists(select 1 from public.projects p where p.id = project_id and p.status = 'active')
) with check (
  private.is_active_member() and updated_by = (select auth.uid()) and
  exists(select 1 from public.projects p where p.id = project_id and p.status = 'active')
);
create policy updates_read on public.project_updates for select to authenticated using (private.is_active_member());
create policy updates_author_update on public.project_updates for update to authenticated using (
  private.is_active_member() and (author_id = (select auth.uid()) or private.is_admin())
) with check (
  private.is_active_member() and (author_id = (select auth.uid()) or private.is_admin())
);

create or replace function public.checkout_items(p_lines jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare line_count integer;
begin
  if not private.is_active_member() then raise exception 'ACCOUNT_INACTIVE'; end if;
  if jsonb_typeof(p_lines) <> 'array' then raise exception 'INVALID_LINES'; end if;
  line_count := jsonb_array_length(p_lines);
  if line_count < 1 or line_count > 25 then raise exception 'INVALID_LINES'; end if;
  if (select count(distinct x."itemId") from jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer)) <> line_count then raise exception 'DUPLICATE_ITEM'; end if;
  if exists(select 1 from jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer) where quantity <= 0) then raise exception 'INVALID_QUANTITY'; end if;

  perform i.id from public.inventory_items i
  join jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer) on x."itemId" = i.id
  order by i.id for update of i;

  if (select count(*) from public.inventory_items i join jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer) on x."itemId" = i.id where not i.is_archived and i.available_quantity >= x.quantity) <> line_count then
    raise exception 'OUT_OF_STOCK';
  end if;

  update public.inventory_items i set available_quantity = i.available_quantity - x.quantity
  from jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer) where i.id = x."itemId";

  insert into public.item_custody(item_id, user_id, quantity)
  select x."itemId", (select auth.uid()), x.quantity from jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer)
  on conflict(item_id, user_id) do update set quantity = public.item_custody.quantity + excluded.quantity, updated_at = now();

  insert into public.inventory_events(item_id, event_type, quantity, actor_id, holder_id)
  select x."itemId", 'checkout', x.quantity, (select auth.uid()), (select auth.uid()) from jsonb_to_recordset(p_lines) x("itemId" uuid, quantity integer);
end;
$$;

create or replace function private.perform_return(p_holder_id uuid, p_item_id uuid, p_quantity integer)
returns void language plpgsql security definer set search_path = '' as $$
declare held integer;
begin
  if p_quantity <= 0 then raise exception 'INVALID_QUANTITY'; end if;
  perform id from public.inventory_items where id = p_item_id for update;
  select quantity into held from public.item_custody where item_id = p_item_id and user_id = p_holder_id for update;
  if held is null or held < p_quantity then raise exception 'INSUFFICIENT_CUSTODY'; end if;
  if held = p_quantity then delete from public.item_custody where item_id = p_item_id and user_id = p_holder_id;
  else update public.item_custody set quantity = quantity - p_quantity, updated_at = now() where item_id = p_item_id and user_id = p_holder_id;
  end if;
  update public.inventory_items set available_quantity = available_quantity + p_quantity where id = p_item_id;
  insert into public.inventory_events(item_id, event_type, quantity, actor_id, holder_id)
  values(p_item_id, 'return', p_quantity, (select auth.uid()), p_holder_id);
end;
$$;

create or replace function public.return_item(p_item_id uuid, p_quantity integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_active_member() then raise exception 'ACCOUNT_INACTIVE'; end if;
  perform private.perform_return((select auth.uid()), p_item_id, p_quantity);
end;
$$;

create or replace function public.admin_return_item(p_holder_id uuid, p_item_id uuid, p_quantity integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  perform private.perform_return(p_holder_id, p_item_id, p_quantity);
end;
$$;

create or replace function public.admin_update_inventory_item(
  p_item_id uuid, p_name text, p_sku text, p_category text, p_storage_location text, p_notes text,
  p_new_total integer, p_low_stock_threshold integer, p_reason text
) returns void language plpgsql security definer set search_path = '' as $$
declare old_total integer; old_available integer; outstanding integer;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  select total_quantity, available_quantity into old_total, old_available from public.inventory_items where id = p_item_id for update;
  if old_total is null then raise exception 'ITEM_NOT_FOUND'; end if;
  outstanding := old_total - old_available;
  if p_new_total < outstanding or p_new_total < 0 then raise exception 'OUTSTANDING_CUSTODY'; end if;
  update public.inventory_items set name = trim(p_name), sku = nullif(trim(p_sku), ''), category = nullif(trim(p_category), ''),
    storage_location = nullif(trim(p_storage_location), ''), notes = nullif(trim(p_notes), ''), total_quantity = p_new_total,
    available_quantity = p_new_total - outstanding, low_stock_threshold = p_low_stock_threshold where id = p_item_id;
  if p_new_total <> old_total then
    insert into public.inventory_events(item_id, event_type, quantity, total_before, total_after, actor_id, reason)
    values(p_item_id, 'adjusted', abs(p_new_total - old_total), old_total, p_new_total, (select auth.uid()), nullif(trim(p_reason), ''));
  end if;
end;
$$;

create or replace function public.archive_inventory_item(p_item_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if exists(select 1 from public.item_custody where item_id = p_item_id) then raise exception 'OUTSTANDING_CUSTODY'; end if;
  update public.inventory_items set is_archived = true where id = p_item_id;
end;
$$;

create or replace function public.archive_project_task(p_task_id uuid, p_project_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if not exists(select 1 from public.projects where id = p_project_id and status = 'active') then raise exception 'PROJECT_NOT_ACTIVE'; end if;
  update public.project_tasks set archived_at = now(), updated_by = (select auth.uid()) where id = p_task_id and project_id = p_project_id;
end;
$$;

create or replace function public.set_project_status(p_project_id uuid, p_status public.project_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_status = 'completed' and exists(select 1 from public.project_tasks where project_id = p_project_id and archived_at is null and status <> 'done') then
    raise exception 'PROJECT_HAS_OPEN_TASKS';
  end if;
  update public.projects set status = p_status where id = p_project_id;
end;
$$;

create or replace function public.create_project_update(p_project_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare total_tasks integer; done_tasks integer; snapshot integer; new_id uuid;
begin
  if not private.is_active_member() then raise exception 'ACCOUNT_INACTIVE'; end if;
  if not exists(select 1 from public.projects where id = p_project_id and status = 'active') then raise exception 'PROJECT_NOT_ACTIVE'; end if;
  select count(*), count(*) filter(where status = 'done') into total_tasks, done_tasks from public.project_tasks where project_id = p_project_id and archived_at is null;
  snapshot := case when total_tasks = 0 then 0 else round(done_tasks::numeric / total_tasks * 100)::integer end;
  insert into public.project_updates(project_id, author_id, body, progress_snapshot, completed_task_snapshot, total_task_snapshot)
  values(p_project_id, (select auth.uid()), trim(p_body), snapshot, done_tasks, total_tasks) returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.set_member_role(p_user_id uuid, p_role public.user_role)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_role = 'member' and exists(select 1 from public.profiles where id = p_user_id and role = 'admin' and is_active)
    and (select count(*) from public.profiles where role = 'admin' and is_active) <= 1 then raise exception 'LAST_ADMIN'; end if;
  update public.profiles set role = p_role where id = p_user_id;
end;
$$;

create or replace function public.set_member_active(p_user_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  if not p_active and exists(select 1 from public.item_custody where user_id = p_user_id) then raise exception 'OUTSTANDING_CUSTODY'; end if;
  if not p_active and exists(select 1 from public.profiles where id = p_user_id and role = 'admin' and is_active)
    and (select count(*) from public.profiles where role = 'admin' and is_active) <= 1 then raise exception 'LAST_ADMIN'; end if;
  update public.profiles set is_active = p_active where id = p_user_id;
end;
$$;

revoke all on function public.checkout_items(jsonb), public.return_item(uuid, integer), public.admin_return_item(uuid, uuid, integer),
  public.admin_update_inventory_item(uuid, text, text, text, text, text, integer, integer, text), public.archive_inventory_item(uuid),
  public.archive_project_task(uuid, uuid), public.set_project_status(uuid, public.project_status), public.create_project_update(uuid, text),
  public.set_member_role(uuid, public.user_role), public.set_member_active(uuid, boolean) from public;
grant execute on function public.checkout_items(jsonb), public.return_item(uuid, integer), public.admin_return_item(uuid, uuid, integer),
  public.admin_update_inventory_item(uuid, text, text, text, text, text, integer, integer, text), public.archive_inventory_item(uuid),
  public.archive_project_task(uuid, uuid), public.set_project_status(uuid, public.project_status), public.create_project_update(uuid, text),
  public.set_member_role(uuid, public.user_role), public.set_member_active(uuid, boolean) to authenticated;

revoke all on function private.perform_return(uuid, uuid, integer) from public, authenticated;
