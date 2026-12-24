-- KHAN Rider — run once in Supabase SQL Editor (project: Jalali Tech)
-- Linked with KHAN Shopping Store KPK: same khan_orders table.
-- Flow: customer orders -> shop accepts/packs (status='packed') ->
-- nearby rider (3-5 km) sees it -> rider accepts -> pickup -> drop -> delivered.
-- Rider earning: Rs 100 delivery charge (paid by customer).

create table if not exists public.khan_riders (
  id uuid primary key references auth.users(id) on delete cascade,
  name text, phone text, area text, vehicle text default 'bike',
  online boolean not null default false,
  created_at timestamptz default now()
);
alter table public.khan_riders enable row level security;
drop policy if exists "khan riders own" on public.khan_riders;
create policy "khan riders own" on public.khan_riders for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- allow 'rider' role in profiles
alter table public.khan_profiles drop constraint if exists khan_profiles_role_check;
alter table public.khan_profiles add constraint khan_profiles_role_check
  check (role in ('buyer','shop_owner','rider'));

alter table public.khan_orders add column if not exists rider_id uuid references auth.users(id);
alter table public.khan_orders add column if not exists rider_name text;
alter table public.khan_orders add column if not exists rider_phone text;
alter table public.khan_orders add column if not exists rider_status text;
-- rider_status: null (waiting) | accepted | picked | delivered
alter table public.khan_orders add column if not exists rider_fee numeric default 100;
alter table public.khan_orders add column if not exists pickup_shop text;
alter table public.khan_orders add column if not exists pickup_area text;
alter table public.khan_orders add column if not exists assigned_at timestamptz;
alter table public.khan_orders add column if not exists picked_at timestamptz;
alter table public.khan_orders add column if not exists delivered_at timestamptz;
create index if not exists khan_orders_rider_idx on public.khan_orders (status, rider_status);

-- MVP demo policies (tighten to rider/owner-only once every rider has login):
-- riders read packed orders, rider updates assignment/status.
drop policy if exists "khan orders rider read" on public.khan_orders;
create policy "khan orders rider read" on public.khan_orders for select using (true);

-- v3 (2026-12-23): one active booking per rider, enforced in database.
-- App already claims atomically (conditional update: status='packed' and
-- rider_status is null) and checks for an existing active booking, so it
-- works without this; run this once for the hard guarantee.
-- If it errors, a rider already has 2 active orders in the table: finish/
-- cancel the extra one, then run again.
create unique index if not exists khan_orders_one_active_rider
  on public.khan_orders (rider_phone)
  where rider_status in ('accepted','picked') and rider_phone is not null;

-- v32/v9: rider live location (only while order accepted/picked; cleared on delivered)
alter table public.khan_orders add column if not exists rider_lat double precision;
alter table public.khan_orders add column if not exists rider_lng double precision;
alter table public.khan_orders add column if not exists rider_loc_at timestamptz;
