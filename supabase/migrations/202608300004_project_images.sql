-- Private, optimized photos for robot projects.
alter table public.projects
  add column image_path text check (image_path is null or char_length(image_path) between 1 and 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy project_images_read
on storage.objects for select to authenticated
using (bucket_id = 'project-images' and private.is_active_member());

grant insert (image_path) on public.projects to authenticated;
grant update (image_path) on public.projects to authenticated;
