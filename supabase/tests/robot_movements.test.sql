begin;
select plan(28);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated', 'move-admin@example.com', '', now(), '{"role":"admin"}', '{"display_name":"Move Admin"}', now(), now()),
  ('00000000-0000-0000-0000-0000000000b1', 'authenticated', 'authenticated', 'move-member@example.com', '', now(), '{"role":"member"}', '{"display_name":"Move Member"}', now(), now()),
  ('00000000-0000-0000-0000-0000000000c1', 'authenticated', 'authenticated', 'other-member@example.com', '', now(), '{"role":"member"}', '{"display_name":"Other Member"}', now(), now());

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

insert into public.inventory_items(id, name, category, total_quantity, available_quantity, created_by)
values('00000000-0000-0000-0000-0000000000e1', 'Movement Test Part', 'Other', 10, 10, '00000000-0000-0000-0000-0000000000a1');

insert into public.projects(id, name, description, created_by, status) values
  ('00000000-0000-0000-0000-0000000000d1', 'Firefly', 'Movement test robot', '00000000-0000-0000-0000-0000000000a1', 'active'),
  ('00000000-0000-0000-0000-0000000000d2', 'Tracer', 'Second test robot', '00000000-0000-0000-0000-0000000000a1', 'completed'),
  ('00000000-0000-0000-0000-0000000000d3', 'Retired', 'Archived test robot', '00000000-0000-0000-0000-0000000000a1', 'archived');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);

select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 2, 'stock', null, 'member', '00000000-0000-0000-0000-0000000000b1', null)$$,
  'member moves available stock to themself'
);
select is((select available_quantity from public.inventory_items where id = '00000000-0000-0000-0000-0000000000e1'), 8, 'stock balance decreases');
select is((select quantity from public.item_custody where item_id = '00000000-0000-0000-0000-0000000000e1' and user_id = '00000000-0000-0000-0000-0000000000b1'), 2, 'member balance increases');

select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'member', '00000000-0000-0000-0000-0000000000b1', 'robot', '00000000-0000-0000-0000-0000000000d1', null)$$,
  'member moves their part directly to a robot'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 2, 'stock', null, 'robot', '00000000-0000-0000-0000-0000000000d1', null)$$,
  'member installs available stock on a robot'
);
select is((select quantity from public.robot_parts where robot_id = '00000000-0000-0000-0000-0000000000d1' and item_id = '00000000-0000-0000-0000-0000000000e1'), 3, 'robot balance combines movements');

select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'robot', '00000000-0000-0000-0000-0000000000d1', 'stock', null, null)$$,
  'robot part returns to stock'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'robot', '00000000-0000-0000-0000-0000000000d1', 'robot', '00000000-0000-0000-0000-0000000000d2', null)$$,
  'part moves between robots'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'robot', '00000000-0000-0000-0000-0000000000d2', 'member', '00000000-0000-0000-0000-0000000000b1', null)$$,
  'member takes a part from a robot'
);
select is(
  (select available_quantity +
    coalesce((select sum(quantity) from public.item_custody where item_id = i.id), 0) +
    coalesce((select sum(quantity) from public.robot_parts where item_id = i.id), 0)
    from public.inventory_items i where id = '00000000-0000-0000-0000-0000000000e1'),
  10::bigint,
  'normal movements preserve the inventory invariant'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select throws_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'member', '00000000-0000-0000-0000-0000000000b1', 'stock', null, null)$$,
  'P0001', 'FORBIDDEN', 'member cannot move another member holding'
);
select throws_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'stock', null, 'discarded', null, 'not allowed')$$,
  'P0001', 'FORBIDDEN', 'member cannot discard inventory'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'robot', '00000000-0000-0000-0000-0000000000d1', 'discarded', null, 'damaged on robot')$$,
  'admin discards from a robot'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'member', '00000000-0000-0000-0000-0000000000b1', 'discarded', null, 'damaged with member')$$,
  'admin discards another member holding'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'stock', null, 'discarded', null, 'damaged in stock')$$,
  'admin discards available stock'
);
select is((select total_quantity from public.inventory_items where id = '00000000-0000-0000-0000-0000000000e1'), 7, 'discard permanently reduces total stock');
select is((select count(*) from public.inventory_events where item_id = '00000000-0000-0000-0000-0000000000e1' and event_type = 'discard'), 3::bigint, 'each discard is logged');
select is(
  (select available_quantity +
    coalesce((select sum(quantity) from public.item_custody where item_id = i.id), 0) +
    coalesce((select sum(quantity) from public.robot_parts where item_id = i.id), 0)
    from public.inventory_items i where id = '00000000-0000-0000-0000-0000000000e1'),
  7::bigint,
  'discard preserves the reduced inventory invariant'
);

select throws_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 99, 'stock', null, 'robot', '00000000-0000-0000-0000-0000000000d1', null)$$,
  'P0001', 'INSUFFICIENT_SOURCE', 'insufficient movement changes nothing'
);
select throws_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'stock', null, 'robot', '00000000-0000-0000-0000-0000000000d3', null)$$,
  'P0001', 'ROBOT_ARCHIVED', 'cannot move a part to an archived robot'
);
select throws_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'stock', null, 'stock', null, null)$$,
  'P0001', 'SAME_LOCATION', 'source and destination must differ'
);

select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'stock', null, 'robot', '00000000-0000-0000-0000-0000000000d1', null)$$,
  'setup a robot allocation for archive protection'
);
select throws_ok(
  $$select public.set_project_status('00000000-0000-0000-0000-0000000000d1', 'archived')$$,
  'P0001', 'ROBOT_HAS_PARTS', 'robot with parts cannot be archived'
);
select throws_ok(
  $$select public.archive_inventory_item('00000000-0000-0000-0000-0000000000e1')$$,
  'P0001', 'OUTSTANDING_CUSTODY', 'part assigned to a member or robot cannot be archived'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'robot', '00000000-0000-0000-0000-0000000000d1', 'stock', null, null)$$,
  'robot allocation can be cleared'
);
select lives_ok(
  $$select public.move_inventory_part('00000000-0000-0000-0000-0000000000e1', 1, 'member', '00000000-0000-0000-0000-0000000000b1', 'stock', null, null)$$,
  'member allocation can be cleared by admin'
);
select is(
  (select available_quantity +
    coalesce((select sum(quantity) from public.item_custody where item_id = i.id), 0) +
    coalesce((select sum(quantity) from public.robot_parts where item_id = i.id), 0)
    from public.inventory_items i where id = '00000000-0000-0000-0000-0000000000e1'),
  7::bigint,
  'cleanup still preserves the invariant'
);
select lives_ok(
  $$select public.set_project_status('00000000-0000-0000-0000-0000000000d1', 'archived')$$,
  'empty robot can be archived'
);

select * from finish();
rollback;
