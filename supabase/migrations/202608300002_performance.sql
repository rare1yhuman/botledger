-- BotLedger performance: compact dashboard snapshot and recent-update lookup.
create index if not exists project_updates_recent_idx
  on public.project_updates(created_at desc)
  where deleted_at is null;

create or replace function public.get_dashboard_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with active_items as (
    select id, name, category, available_quantity, total_quantity, low_stock_threshold
    from public.inventory_items
    where not is_archived
  ), task_counts as (
    select
      project_id,
      count(*)::integer as total_tasks,
      count(*) filter (where status = 'done')::integer as done_tasks,
      count(*) filter (where status <> 'done')::integer as remaining_tasks
    from public.project_tasks
    where archived_at is null
    group by project_id
  ), active_projects as (
    select
      p.id,
      p.name,
      p.description,
      p.updated_at,
      coalesce(t.total_tasks, 0) as total_tasks,
      coalesce(t.done_tasks, 0) as done_tasks,
      coalesce(t.remaining_tasks, 0) as remaining_tasks
    from public.projects p
    left join task_counts t on t.project_id = p.id
    where p.status = 'active'
  )
  select jsonb_build_object(
    'stats', jsonb_build_object(
      'availableUnits', coalesce((select sum(available_quantity) from active_items), 0),
      'lowStockItems', (select count(*) from active_items where available_quantity <= low_stock_threshold),
      'itemsWithCurrentUser', coalesce((select sum(quantity) from public.item_custody where user_id = (select auth.uid()) and quantity > 0), 0),
      'remainingTasks', coalesce((select sum(remaining_tasks) from active_projects), 0)
    ),
    'activeBuilds', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', project.id,
        'name', project.name,
        'description', project.description,
        'progress', case when project.total_tasks = 0 then 0 else round(project.done_tasks::numeric / project.total_tasks * 100)::integer end,
        'remainingTasks', project.remaining_tasks
      ) order by project.updated_at desc)
      from (select * from active_projects order by updated_at desc limit 3) project
    ), '[]'::jsonb),
    'lowStock', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', item.id,
        'name', item.name,
        'category', item.category,
        'availableQuantity', item.available_quantity,
        'totalQuantity', item.total_quantity
      ) order by item.name)
      from (select * from active_items where available_quantity <= low_stock_threshold order by name limit 5) item
    ), '[]'::jsonb),
    'currentCustody', coalesce((
      select jsonb_agg(jsonb_build_object(
        'itemId', held.item_id,
        'name', held.name,
        'storageLocation', held.storage_location,
        'quantity', held.quantity
      ) order by held.updated_at desc)
      from (
        select c.item_id, i.name, i.storage_location, c.quantity, c.updated_at
        from public.item_custody c
        join public.inventory_items i on i.id = c.item_id
        where c.user_id = (select auth.uid()) and c.quantity > 0
        order by c.updated_at desc
        limit 5
      ) held
    ), '[]'::jsonb),
    'recentUpdates', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', recent.id,
        'projectId', recent.project_id,
        'body', recent.body,
        'progressSnapshot', recent.progress_snapshot,
        'createdAt', recent.created_at
      ) order by recent.created_at desc)
      from (
        select id, project_id, body, progress_snapshot, created_at
        from public.project_updates
        where deleted_at is null
        order by created_at desc
        limit 5
      ) recent
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_dashboard_snapshot() from public;
grant execute on function public.get_dashboard_snapshot() to authenticated;
