begin;
select plan(5);

select has_column('public', 'inventory_items', 'image_path', 'inventory supports a part image');
select has_function(
  'public',
  'admin_update_inventory_item',
  array['uuid','text','text','text','text','text','integer','integer','text','text'],
  'inventory update supports a part image'
);
select ok(exists(select 1 from storage.buckets where id = 'part-images' and not public), 'part image bucket is private');
select is((select file_size_limit from storage.buckets where id = 'part-images'), 2097152::bigint, 'part images are limited to 2 MB');
select ok(has_function_privilege('authenticated', 'public.admin_update_inventory_item(uuid,text,text,text,text,text,integer,integer,text,text)', 'EXECUTE'), 'authenticated members can invoke the admin-checked update');

select * from finish();
rollback;
