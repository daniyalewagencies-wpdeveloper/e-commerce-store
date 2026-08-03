-- Spin wheel schema. This migration is safe to run more than once.
create extension if not exists "uuid-ossp";

create table if not exists public.spin_prizes (
  id uuid primary key default uuid_generate_v4(),
  label text not null check (char_length(trim(label)) > 0),
  target_type text not null check (target_type in ('collection', 'product')),
  target_id uuid not null,
  discount_type text not null default 'percentage' check (discount_type in ('percentage', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

create table if not exists public.spin_attempts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  prize_id uuid references public.spin_prizes(id) on delete set null,
  created_at timestamp with time zone not null default timezone('utc'::text, now())
);

alter table public.spin_prizes enable row level security;
alter table public.spin_attempts enable row level security;

drop policy if exists "Allow public read access to active spin prizes" on public.spin_prizes;
drop policy if exists "Allow admins full access to spin prizes" on public.spin_prizes;
drop policy if exists "Allow users to read own spin attempt" on public.spin_attempts;
drop policy if exists "Allow users to create own spin attempt" on public.spin_attempts;

create policy "Allow public read access to active spin prizes"
  on public.spin_prizes for select using (is_active = true);
create policy "Allow admins full access to spin prizes"
  on public.spin_prizes for all using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
create policy "Allow users to read own spin attempt"
  on public.spin_attempts for select using (auth.uid() = user_id);

-- The server chooses and records the prize in one transaction. The browser never
-- gets to choose a reward and a user cannot receive more than one spin.
create or replace function public.spin_wheel_once()
returns table (
  id uuid,
  label text,
  target_type text,
  target_id uuid,
  discount_type text,
  discount_value numeric,
  sort_order integer,
  is_active boolean,
  created_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_prize public.spin_prizes%rowtype;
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

  select * into selected_prize
  from public.spin_prizes as prize
  where prize.is_active = true
  order by random()
  limit 1;

  if selected_prize.id is null then
    raise exception 'The spin wheel has no active rewards.';
  end if;

  insert into public.spin_attempts (user_id, prize_id)
  values (auth.uid(), selected_prize.id);

  return query
  select selected_prize.id, selected_prize.label, selected_prize.target_type,
    selected_prize.target_id, selected_prize.discount_type,
    selected_prize.discount_value, selected_prize.sort_order,
    selected_prize.is_active, selected_prize.created_at;
end;
$$;

revoke all on function public.spin_wheel_once() from public;
grant execute on function public.spin_wheel_once() to authenticated;

create index if not exists idx_spin_prizes_active_order
  on public.spin_prizes(is_active, sort_order);
create index if not exists idx_spin_attempts_user_id on public.spin_attempts(user_id);
