-- Private, optimized catalogue photos for inventory parts.
alter table public.inventory_items
  add column image_path text check (image_path is null or char_length(image_path) between 1 and 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'part-images',
  'part-images',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do nothing;

create policy part_images_read
on storage.objects for select to authenticated
using (bucket_id = 'part-images' and private.is_active_member());

grant insert (image_path) on public.inventory_items to authenticated;

create function public.admin_update_inventory_item(
  p_item_id uuid,
  p_name text,
  p_sku text,
  p_category text,
  p_storage_location text,
  p_notes text,
  p_new_total integer,
  p_low_stock_threshold integer,
  p_reason text,
  p_image_path text
) returns void language plpgsql security definer set search_path = '' as $$
declare old_total integer; old_available integer; outstanding integer;
begin
  if not private.is_admin() then raise exception 'FORBIDDEN'; end if;
  select total_quantity, available_quantity into old_total, old_available
  from public.inventory_items where id = p_item_id for update;
  if old_total is null then raise exception 'ITEM_NOT_FOUND'; end if;
  outstanding := old_total - old_available;
  if p_new_total < outstanding or p_new_total < 0 then raise exception 'OUTSTANDING_CUSTODY'; end if;
  update public.inventory_items set
    name = trim(p_name),
    sku = nullif(trim(p_sku), ''),
    category = nullif(trim(p_category), ''),
    storage_location = nullif(trim(p_storage_location), ''),
    notes = nullif(trim(p_notes), ''),
    total_quantity = p_new_total,
    available_quantity = p_new_total - outstanding,
    low_stock_threshold = p_low_stock_threshold,
    image_path = p_image_path
  where id = p_item_id;
  if p_new_total <> old_total then
    insert into public.inventory_events(item_id, event_type, quantity, total_before, total_after, actor_id, reason)
    values(p_item_id, 'adjusted', abs(p_new_total - old_total), old_total, p_new_total, (select auth.uid()), nullif(trim(p_reason), ''));
  end if;
end;
$$;

revoke all on function public.admin_update_inventory_item(uuid, text, text, text, text, text, integer, integer, text, text) from public;
grant execute on function public.admin_update_inventory_item(uuid, text, text, text, text, text, integer, integer, text, text) to authenticated;
