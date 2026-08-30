begin;
select plan(5);

select has_index('public', 'project_updates', 'project_updates_recent_idx', 'recent project updates index exists');
select has_function('public', 'get_dashboard_snapshot', array[]::text[], 'dashboard snapshot function exists');
select ok(has_function_privilege('authenticated', 'public.get_dashboard_snapshot()', 'execute'), 'authenticated users can load the dashboard snapshot');
select ok(not has_function_privilege('anon', 'public.get_dashboard_snapshot()', 'execute'), 'anonymous users cannot load the dashboard snapshot');
select ok(public.get_dashboard_snapshot() ?& array['stats', 'activeBuilds', 'lowStock', 'currentCustody', 'recentUpdates'], 'dashboard snapshot has the expected top-level shape');

select * from finish();
rollback;
