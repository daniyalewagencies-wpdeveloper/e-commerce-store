-- Run once in Supabase SQL Editor. Safe to run repeatedly.
alter table public.categories add column if not exists product_sort_mode text not null default 'newest' check (product_sort_mode in ('newest', 'manual', 'best_selling'));
alter table public.product_categories add column if not exists sort_order integer not null default 0;
alter table public.products add column if not exists sales_count integer not null default 0;

with ordered_assignments as (
  select pc.product_id, pc.category_id, row_number() over (partition by pc.category_id order by p.created_at desc, p.id) - 1 as position
  from public.product_categories pc join public.products p on p.id = pc.product_id
)
update public.product_categories pc set sort_order = ordered_assignments.position
from ordered_assignments where pc.product_id = ordered_assignments.product_id and pc.category_id = ordered_assignments.category_id;

update public.products p set sales_count = coalesce((select sum(oi.quantity)::integer from public.order_items oi where oi.product_id = p.id), 0);

create or replace function public.refresh_product_sales_count()
returns trigger as $$
begin
  update public.products set sales_count = coalesce((select sum(quantity)::integer from public.order_items where product_id = coalesce(new.product_id, old.product_id)), 0)
  where id = coalesce(new.product_id, old.product_id);
  return coalesce(new, old);
end;
$$ language plpgsql security definer;

drop trigger if exists refresh_product_sales_count_on_order_items on public.order_items;
create trigger refresh_product_sales_count_on_order_items after insert or update or delete on public.order_items for each row execute function public.refresh_product_sales_count();
create index if not exists idx_product_categories_manual_order on public.product_categories(category_id, sort_order);
create index if not exists idx_products_sales_count on public.products(sales_count desc);

-- Make the new columns available to the REST API immediately after this migration.
notify pgrst, 'reload schema';
