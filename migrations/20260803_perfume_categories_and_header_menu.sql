-- Run once in Supabase SQL Editor. Safe for existing stores and fresh installs.

insert into public.categories (name, slug, description, image_url, sort_order)
values
  ('Signature Perfume', 'signature-perfume', 'Your unforgettable everyday scent.', 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1400&q=85', 1),
  ('Strong Perfume', 'strong-perfume', 'Bold fragrances with a lasting trail.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1400&q=85', 2),
  ('Floral Perfume', 'floral-perfume', 'Soft blooms captured in every note.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1400&q=85', 3),
  ('Sweet Perfume', 'sweet-perfume', 'Warm, delicious and inviting scents.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1400&q=85', 4)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image_url = excluded.image_url, sort_order = excluded.sort_order;

create table if not exists public.header_menu_items (
  id uuid primary key default uuid_generate_v4(),
  label text not null check (char_length(trim(label)) > 0),
  href text not null check (left(href, 1) = '/'),
  parent_id uuid references public.header_menu_items(id) on delete cascade,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.header_menu_items enable row level security;
drop policy if exists "Allow public read access to header menu items" on public.header_menu_items;
create policy "Allow public read access to header menu items" on public.header_menu_items for select using (is_active = true);
drop policy if exists "Allow admins full access to header menu items" on public.header_menu_items;
create policy "Allow admins full access to header menu items" on public.header_menu_items for all using (public.is_admin(auth.uid()));
create index if not exists idx_header_menu_items_parent_sort on public.header_menu_items(parent_id, sort_order);
