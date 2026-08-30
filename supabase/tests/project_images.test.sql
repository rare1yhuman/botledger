begin;
select plan(4);

select has_column('public', 'projects', 'image_path', 'projects support an image');
select ok(exists(select 1 from storage.buckets where id = 'project-images' and not public), 'project image bucket is private');
select is((select file_size_limit from storage.buckets where id = 'project-images'), 2097152::bigint, 'project images are limited to 2 MB');
select ok(exists(select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'project_images_read'), 'active members have a project image read policy');

select * from finish();
rollback;
