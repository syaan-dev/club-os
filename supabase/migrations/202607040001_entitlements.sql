-- Migration: add entitlements and mobile customer tables

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  name varchar(100) not null,
  active boolean not null default false,
  expires_at timestamptz null,
  source varchar(50) null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_entitlements_user_id on public.entitlements(user_id);
create index if not exists idx_entitlements_name on public.entitlements(name);

-- mobile customers: map auth.users -> platform customer ids (RevenueCat/AppStore/Play)
create table if not exists public.mobile_customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  provider varchar(50) not null, -- e.g. 'revenuecat','appstore','google'
  provider_customer_id varchar(255) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists uq_mobile_customers_provider_customer_id on public.mobile_customers(provider, provider_customer_id);
create index if not exists idx_mobile_customers_user_id on public.mobile_customers(user_id);

-- billing events table for idempotency & audit of incoming provider webhooks
create table if not exists public.billing_events (
  id uuid primary key default gen_random_uuid(),
  provider varchar(50) not null,
  provider_event_id varchar(255) not null,
  payload jsonb not null default '{}'::jsonb,
  processed boolean not null default false,
  processed_at timestamptz null,
  created_at timestamptz not null default now(),
  constraint uq_billing_events_provider_event unique (provider, provider_event_id)
);

-- updated_at trigger for entitlements and mobile_customers
drop trigger if exists trg_entitlements_updated_at on public.entitlements;
create trigger trg_entitlements_updated_at
before update on public.entitlements
for each row execute function public.set_updated_at();

drop trigger if exists trg_mobile_customers_updated_at on public.mobile_customers;
create trigger trg_mobile_customers_updated_at
before update on public.mobile_customers
for each row execute function public.set_updated_at();

-- No-op: ensure set_updated_at function exists (created in init schema)

