-- Run once in the Supabase SQL Editor.
-- This is safe to re-run and fixes product image uploads for authenticated admins.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Allow public read access to product image files" on storage.objects;
drop policy if exists "Allow admins to upload product image files" on storage.objects;
drop policy if exists "Allow admins to update product image files" on storage.objects;
drop policy if exists "Allow admins to delete product image files" on storage.objects;

create policy "Allow public read access to product image files"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "Allow admins to upload product image files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and public.is_admin(auth.uid())
);

create policy "Allow admins to update product image files"
on storage.objects for update to authenticated
using (
  bucket_id = 'product-images'
  and public.is_admin(auth.uid())
)
with check (
  bucket_id = 'product-images'
  and public.is_admin(auth.uid())
);

create policy "Allow admins to delete product image files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and public.is_admin(auth.uid())
);
