-- Enable UUID generation extension
create extension if not exists "uuid-ossp";

-- 1. profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  phone text,
  avatar_url text,
  role text default 'customer' check (role in ('customer', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Helper function to check admin role (security definer bypasses RLS to prevent recursion)
create or replace function public.is_admin(user_id uuid)
returns boolean as $$
declare
  is_adm boolean;
begin
  select (role = 'admin') into is_adm from public.profiles where id = user_id;
  return coalesce(is_adm, false);
end;
$$ language plpgsql security definer;

-- 2. site_settings table
create table public.site_settings (
  id bigint primary key default 1,
  site_name text not null default 'E-Commerce Store',
  tagline text,
  logo_url text,
  logo_inverted_url text,
  favicon_url text,
  contact_email text,
  contact_phone text,
  business_address text,
  currency_code text not null default 'INR',
  currency_symbol text not null default '₹',
  tax_rate numeric(5,2) not null default 18.00,
  tax_inclusive boolean not null default true,
  announcement_bar_active boolean not null default false,
  announcement_bar_text text,
  announcement_bar_link text,
  announcement_bar_color text default '#2563EB',
  social_instagram text,
  social_facebook text,
  social_twitter text,
  social_tiktok text,
  social_youtube text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint single_row check (id = 1)
);

-- Insert default site settings
insert into public.site_settings (id, site_name, tagline, currency_code, currency_symbol, tax_rate, tax_inclusive)
values (1, 'LuxStore', 'Premium Living Redefined', 'INR', '₹', 18.00, true)
on conflict (id) do nothing;

-- 3. seo_settings table
create table public.seo_settings (
  id bigint primary key default 1,
  meta_title_template text not null default '{Page Title} | {Site Name}',
  default_meta_description text,
  og_default_image_url text,
  ga_tracking_id text,
  fb_pixel_id text,
  search_console_meta text,
  robots_txt text default 'User-agent: *' || chr(10) || 'Allow: /',
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint single_row check (id = 1)
);

-- Insert default SEO settings
insert into public.seo_settings (id, meta_title_template, default_meta_description)
values (1, '{Page Title} | {Site Name}', 'Buy premium high quality items from LuxStore.')
on conflict (id) do nothing;

-- 4. page_seo table
create table public.page_seo (
  id uuid primary key default uuid_generate_v4(),
  page_slug text unique not null,
  meta_title text not null,
  meta_description text,
  og_image_url text
);

-- 5. categories table
create table public.categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  description text,
  image_url text,
  parent_id uuid references public.categories(id) on delete set null,
  sort_order integer default 0,
  product_sort_mode text not null default 'newest' check (product_sort_mode in ('newest', 'manual', 'best_selling')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

insert into public.categories (name, slug, description, image_url, sort_order) values
  ('Signature Perfume', 'signature-perfume', 'Your unforgettable everyday scent.', 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1400&q=85', 1),
  ('Strong Perfume', 'strong-perfume', 'Bold fragrances with a lasting trail.', 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1400&q=85', 2),
  ('Floral Perfume', 'floral-perfume', 'Soft blooms captured in every note.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1400&q=85', 3),
  ('Sweet Perfume', 'sweet-perfume', 'Warm, delicious and inviting scents.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1400&q=85', 4);

-- 6. products table
create table public.products (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text unique not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  price numeric(12,2) not null,
  sale_price numeric(12,2),
  sale_start timestamp with time zone,
  sale_end timestamp with time zone,
  sku text unique not null,
  stock_quantity integer not null default 0,
  track_inventory boolean not null default true,
  allow_backorders boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'active')),
  meta_title text,
  meta_description text,
  og_image_url text,
  tags text[] default '{}',
  sales_count integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- A product may belong to multiple categories/collections. category_id above is
-- retained as the primary category for backwards compatibility.
create table public.product_categories (
  product_id uuid references public.products(id) on delete cascade not null,
  category_id uuid references public.categories(id) on delete cascade not null,
  sort_order integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (product_id, category_id)
);

-- 7. product_images table
create table public.product_images (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade not null,
  image_url text not null,
  sort_order integer default 0,
  alt_text text
);

-- 8. product_options table
create table public.product_options (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade not null,
  name text not null, -- e.g. "Size", "Color"
  sort_order integer default 0
);

-- 9. product_option_values table
create table public.product_option_values (
  id uuid primary key default uuid_generate_v4(),
  option_id uuid references public.product_options(id) on delete cascade not null,
  value text not null, -- e.g. "XL", "Black"
  sort_order integer default 0
);

-- 10. product_variants table
create table public.product_variants (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade not null,
  sku text unique not null,
  price numeric(12,2), -- Override product price if set
  stock_quantity integer not null default 0,
  option_values jsonb not null, -- array of { "option_name": "Color", "value": "Black" }
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. addresses table
create table public.addresses (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  full_name text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  zip text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. orders table
create sequence if not exists order_number_seq start with 10001;

create table public.orders (
  id uuid primary key default uuid_generate_v4(),
  order_number text unique not null default 'ORD-' || nextval('order_number_seq')::text,
  user_id uuid references public.profiles(id) on delete set null,
  email text not null,
  shipping_address jsonb not null, -- shipping details
  billing_address jsonb not null, -- billing details
  shipping_method text not null,
  shipping_cost numeric(12,2) not null default 0.00,
  subtotal numeric(12,2) not null,
  discount_amount numeric(12,2) not null default 0.00,
  tax_amount numeric(12,2) not null default 0.00,
  total numeric(12,2) not null,
  coupon_code text,
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  fulfillment_status text not null default 'pending' check (fulfillment_status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  razorpay_payment_id text,
  tracking_number text,
  tracking_carrier text,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. order_items table
create table public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  title text not null,
  variant_info jsonb, -- e.g. { "Color": "Black", "Size": "M" }
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null,
  line_total numeric(12,2) not null
);

-- 14. order_timeline table
create table public.order_timeline (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid references public.orders(id) on delete cascade not null,
  status text not null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 15. reviews table
create table public.reviews (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text,
  body text,
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 16. coupons table
create table public.coupons (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(12,2) not null,
  min_order_amount numeric(12,2) not null default 0.00,
  usage_limit integer,
  per_customer_limit integer default 1,
  times_used integer not null default 0,
  valid_from timestamp with time zone,
  valid_to timestamp with time zone,
  applicable_products uuid[] default '{}',
  applicable_categories uuid[] default '{}',
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 17. subscribers table
create table public.subscribers (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 18. hero_slides table
create table public.hero_slides (
  id uuid primary key default uuid_generate_v4(),
  image_url text not null,
  heading text not null,
  subheading text,
  cta_text text not null default 'Shop Now',
  cta_link text not null default '/products',
  sort_order integer default 0,
  is_active boolean not null default true
);

-- 19. spin_prizes table
create table public.spin_prizes (
  id uuid primary key default uuid_generate_v4(),
  label text not null,
  target_type text not null check (target_type in ('collection', 'product')),
  target_id uuid not null,
  discount_type text not null default 'percentage' check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 20. spin_attempts table
create table public.spin_attempts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null unique,
  prize_id uuid references public.spin_prizes(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Header navigation supports menu items and dropdown children.
create table public.header_menu_items (
  id uuid primary key default uuid_generate_v4(),
  label text not null check (char_length(trim(label)) > 0),
  href text not null check (left(href, 1) = '/'),
  parent_id uuid references public.header_menu_items(id) on delete cascade,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 19. wishlist table
create table public.wishlist (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_product unique (user_id, product_id)
);

-- 20. media table
create table public.media (
  id uuid primary key default uuid_generate_v4(),
  url text not null,
  filename text not null,
  size bigint not null,
  mime_type text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Add database index triggers and functions for auto-update updated_at
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_profiles_updated_at before update on public.profiles for each row execute procedure public.update_updated_at_column();
create trigger update_site_settings_updated_at before update on public.site_settings for each row execute procedure public.update_updated_at_column();
create trigger update_seo_settings_updated_at before update on public.seo_settings for each row execute procedure public.update_updated_at_column();
create trigger update_products_updated_at before update on public.products for each row execute procedure public.update_updated_at_column();
create trigger update_orders_updated_at before update on public.orders for each row execute procedure public.update_updated_at_column();

-- Decrement stock trigger on order item insert
create or replace function public.decrement_stock_on_order_item()
returns trigger as $$
declare
  v_track_inventory boolean;
  v_stock integer;
begin
  -- Get track inventory from product
  select track_inventory, stock_quantity into v_track_inventory, v_stock 
  from public.products 
  where id = new.product_id;

  if coalesce(v_track_inventory, false) = true then
    if new.variant_id is not null then
      update public.product_variants 
      set stock_quantity = greatest(0, stock_quantity - new.quantity) 
      where id = new.variant_id;
    else
      update public.products 
      set stock_quantity = greatest(0, stock_quantity - new.quantity) 
      where id = new.product_id;
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger decrement_stock_after_order_item
  after insert on public.order_items
  for each row execute procedure public.decrement_stock_on_order_item();

-- Increment coupon usage trigger on order creation
create or replace function public.increment_coupon_usage()
returns trigger as $$
begin
  if new.coupon_code is not null then
    update public.coupons 
    set times_used = times_used + 1 
    where code = new.coupon_code;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger increment_coupon_usage_after_order
  after insert on public.orders
  for each row execute procedure public.increment_coupon_usage();

-- Trigger for creating user profile on auth signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id, 
    new.email, 
    coalesce(new.raw_user_meta_data->>'full_name', ''), 
    coalesce(new.raw_user_meta_data->>'role', 'customer')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ROW LEVEL SECURITY (RLS) POLICIES
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.seo_settings enable row level security;
alter table public.page_seo enable row level security;
alter table public.categories enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_options enable row level security;
alter table public.product_option_values enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_timeline enable row level security;
alter table public.reviews enable row level security;
alter table public.coupons enable row level security;
alter table public.subscribers enable row level security;
alter table public.hero_slides enable row level security;
alter table public.header_menu_items enable row level security;
alter table public.wishlist enable row level security;
alter table public.media enable row level security;
alter table public.spin_prizes enable row level security;
alter table public.spin_attempts enable row level security;

-- Profiles Policies
create policy "Allow owners to read their profile" on public.profiles for select using (auth.uid() = id);
create policy "Allow owners to update their profile" on public.profiles for update using (auth.uid() = id);
create policy "Allow admins to view all profiles" on public.profiles for select using (public.is_admin(auth.uid()));
create policy "Allow admins to update all profiles" on public.profiles for update using (public.is_admin(auth.uid()));

-- Site Settings Policies
create policy "Allow public read access to site settings" on public.site_settings for select using (true);
create policy "Allow admins full access to site settings" on public.site_settings for all using (public.is_admin(auth.uid()));

-- SEO Settings Policies
create policy "Allow public read access to seo settings" on public.seo_settings for select using (true);
create policy "Allow admins full access to seo settings" on public.seo_settings for all using (public.is_admin(auth.uid()));

-- Page SEO Policies
create policy "Allow public read access to page seo" on public.page_seo for select using (true);
create policy "Allow admins full access to page seo" on public.page_seo for all using (public.is_admin(auth.uid()));

-- Categories Policies
create policy "Allow public read access to categories" on public.categories for select using (true);
create policy "Allow admins full access to categories" on public.categories for all using (public.is_admin(auth.uid()));

-- Header Menu Policies
create policy "Allow public read access to header menu items" on public.header_menu_items for select using (is_active = true);
create policy "Allow admins full access to header menu items" on public.header_menu_items for all using (public.is_admin(auth.uid()));

-- Spin Wheel Policies
create policy "Allow public read access to active spin prizes" on public.spin_prizes for select using (is_active = true);
create policy "Allow admins full access to spin prizes" on public.spin_prizes for all using (public.is_admin(auth.uid()));
create policy "Allow users to read own spin attempt" on public.spin_attempts for select using (auth.uid() = user_id);

-- The wheel result is selected and saved atomically, so users cannot choose a
-- prize in the browser or claim more than one attempt.
create or replace function public.spin_wheel_once()
returns table (
  id uuid, label text, target_type text, target_id uuid, discount_type text,
  discount_value numeric, sort_order integer, is_active boolean,
  created_at timestamp with time zone
)
language plpgsql security definer set search_path = public as $$
declare selected_prize public.spin_prizes%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to spin the wheel.' using errcode = '42501';
  end if;
  if exists (select 1 from public.spin_attempts where user_id = auth.uid()) then
    raise exception 'This account has already used its spin.' using errcode = '23505';
  end if;
  if (select count(*) from public.spin_prizes as prize where prize.is_active = true) <> 5 then
    raise exception 'The spin wheel requires exactly five active rewards.';
  end if;
  select * into selected_prize from public.spin_prizes as prize where prize.is_active = true order by random() limit 1;
  if selected_prize.id is null then raise exception 'The spin wheel has no active rewards.'; end if;
  insert into public.spin_attempts (user_id, prize_id) values (auth.uid(), selected_prize.id);
  return query select selected_prize.id, selected_prize.label, selected_prize.target_type,
    selected_prize.target_id, selected_prize.discount_type, selected_prize.discount_value,
    selected_prize.sort_order, selected_prize.is_active, selected_prize.created_at;
end;
$$;
revoke all on function public.spin_wheel_once() from public;
grant execute on function public.spin_wheel_once() to authenticated;

-- Product category assignments are public to read and are managed by admins.
create policy "Allow public read access to product categories" on public.product_categories for select using (true);
create policy "Allow admins full access to product categories" on public.product_categories for all using (public.is_admin(auth.uid()));

-- Products Policies
create policy "Allow public read access to products" on public.products for select using (status = 'active' or public.is_admin(auth.uid()));
create policy "Allow admins full access to products" on public.products for all using (public.is_admin(auth.uid()));

-- Product Images Policies
create policy "Allow public read access to product images" on public.product_images for select using (true);
create policy "Allow admins full access to product images" on public.product_images for all using (public.is_admin(auth.uid()));

-- Product image storage. Run this section in Supabase as part of the schema setup
-- so admins can upload an image directly from the Products dashboard.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

create policy "Allow public read access to product image files"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Allow admins to upload product image files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin(auth.uid()));

create policy "Allow admins to update product image files"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin(auth.uid()))
  with check (bucket_id = 'product-images' and public.is_admin(auth.uid()));

create policy "Allow admins to delete product image files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin(auth.uid()));

-- Product Options Policies
create policy "Allow public read access to product options" on public.product_options for select using (true);
create policy "Allow admins full access to product options" on public.product_options for all using (public.is_admin(auth.uid()));

-- Product Option Values Policies
create policy "Allow public read access to product option values" on public.product_option_values for select using (true);
create policy "Allow admins full access to product option values" on public.product_option_values for all using (public.is_admin(auth.uid()));

-- Product Variants Policies
create policy "Allow public read access to product variants" on public.product_variants for select using (true);
create policy "Allow admins full access to product variants" on public.product_variants for all using (public.is_admin(auth.uid()));

-- Addresses Policies
create policy "Allow users to view own addresses" on public.addresses for select using (auth.uid() = user_id);
create policy "Allow users to manage own addresses" on public.addresses for all using (auth.uid() = user_id);
create policy "Allow admins to read addresses" on public.addresses for select using (public.is_admin(auth.uid()));

-- Orders Policies
create policy "Allow users to view own orders" on public.orders for select using (auth.uid() = user_id);
create policy "Allow users to create own orders" on public.orders for insert with check (auth.uid() = user_id or auth.uid() is null); -- allow guest checkout insert too
create policy "Allow admins full access to orders" on public.orders for all using (public.is_admin(auth.uid()));

-- Order Items Policies
create policy "Allow users to view own order items" on public.order_items for select using (
  exists (select 1 from public.orders where id = order_items.order_id and (user_id = auth.uid() or email = orders.email))
);
create policy "Allow users to insert order items" on public.order_items for insert with check (true);
create policy "Allow admins full access to order items" on public.order_items for all using (public.is_admin(auth.uid()));

-- Order Timeline Policies
create policy "Allow users to view own order timeline" on public.order_timeline for select using (
  exists (select 1 from public.orders where id = order_timeline.order_id and user_id = auth.uid())
);
create policy "Allow admins full access to order timeline" on public.order_timeline for all using (public.is_admin(auth.uid()));

-- Reviews Policies
create policy "Allow public read access to reviews" on public.reviews for select using (true);
create policy "Allow logged in users to create reviews" on public.reviews for insert with check (auth.uid() = user_id);
create policy "Allow owners to update reviews" on public.reviews for update using (auth.uid() = user_id);
create policy "Allow admins to manage all reviews" on public.reviews for all using (public.is_admin(auth.uid()));

-- Coupons Policies
create policy "Allow public read access to active coupons" on public.coupons for select using (is_active = true);
create policy "Allow admins full access to coupons" on public.coupons for all using (public.is_admin(auth.uid()));

-- Subscribers Policies
create policy "Allow anyone to subscribe to newsletter" on public.subscribers for insert with check (true);
create policy "Allow admins full access to subscribers" on public.subscribers for all using (public.is_admin(auth.uid()));

-- Hero Slides Policies
create policy "Allow public read access to active hero slides" on public.hero_slides for select using (is_active = true);
create policy "Allow admins full access to hero slides" on public.hero_slides for all using (public.is_admin(auth.uid()));

-- Wishlist Policies
create policy "Allow users to manage own wishlist" on public.wishlist for all using (auth.uid() = user_id);

-- Media Policies
create policy "Allow public read access to media" on public.media for select using (true);
create policy "Allow admins full access to media" on public.media for all using (public.is_admin(auth.uid()));

-- Create Indexes for performance
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_header_menu_items_parent_sort on public.header_menu_items(parent_id, sort_order);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_product_categories_category on public.product_categories(category_id);
create index if not exists idx_product_images_product on public.product_images(product_id);
create index if not exists idx_product_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_reviews_product on public.reviews(product_id);
create index if not exists idx_wishlist_user on public.wishlist(user_id);
