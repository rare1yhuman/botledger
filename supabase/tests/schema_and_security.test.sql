begin;
select plan(18);

select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'inventory_items', 'inventory items exists');
select has_table('public', 'item_custody', 'custody balances exist');
select has_table('public', 'inventory_events', 'inventory history exists');
select has_table('public', 'projects', 'projects exist');
select has_table('public', 'project_tasks', 'project tasks exist');
select has_table('public', 'project_updates', 'project updates exist');

select has_function('public', 'checkout_items', array['jsonb'], 'atomic checkout exists');
select has_function('public', 'return_item', array['uuid', 'integer'], 'member return exists');
select has_function('public', 'admin_return_item', array['uuid', 'uuid', 'integer'], 'admin return exists');
select has_function('public', 'admin_update_inventory_item', array['uuid','text','text','text','text','text','integer','integer','text'], 'atomic inventory adjustment exists');
select has_function('public', 'create_project_update', array['uuid', 'text'], 'progress snapshot function exists');

select is((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), true, 'profiles has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.inventory_items'::regclass), true, 'inventory has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.item_custody'::regclass), true, 'custody has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.projects'::regclass), true, 'projects has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.project_tasks'::regclass), true, 'tasks have RLS');
select is((select relrowsecurity from pg_class where oid = 'public.project_updates'::regclass), true, 'updates have RLS');

select * from finish();
rollback;
