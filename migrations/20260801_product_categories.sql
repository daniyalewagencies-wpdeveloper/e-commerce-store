-- Run this migration once in the Supabase SQL editor for an existing database.
-- It makes category assignment many-to-many while preserving products.category_id
-- as the legacy/primary category used by older application code.

create table if not exists public.product_categories (
  product_id uuid references public.products(id) on delete cascade not null,
  category_id uuid references public.categories(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (product_id, category_id)
);

-- Keep all existing category assignments.
insert into public.product_categories (product_id, category_id)
select id, category_id
from public.products
where category_id is not null
on conflict (product_id, category_id) do nothing;

alter table public.product_categories enable row level security;

drop policy if exists "Allow public read access to product categories" on public.product_categories;
create policy "Allow public read access to product categories"
on public.product_categories for select using (true);

drop policy if exists "Allow admins full access to product categories" on public.product_categories;
create policy "Allow admins full access to product categories"
on public.product_categories for all using (public.is_admin(auth.uid()));

create index if not exists idx_product_categories_category
on public.product_categories(category_id);
