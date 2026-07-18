-- Account deletion orchestration (Phase A): request + grace-period state.

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (
    status in (
      'requested',
      'pending_grace',
      'running',
      'completed',
      'cancelled_by_user',
      'blocked_legal_or_owner',
      'failed'
    )
  ),
  requested_at timestamptz not null default now(),
  grace_ends_at timestamptz not null,
  cancelled_at timestamptz,
  completed_at timestamptz,
  failure_reason text,
  report_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- At most one active request at a time for a user.
create unique index if not exists uq_account_deletion_requests_active
  on public.account_deletion_requests(user_id)
  where status in ('requested', 'pending_grace', 'running');

create index if not exists idx_account_deletion_requests_user_created
  on public.account_deletion_requests(user_id, created_at desc);

drop trigger if exists trg_account_deletion_requests_updated_at on public.account_deletion_requests;
create trigger trg_account_deletion_requests_updated_at
before update on public.account_deletion_requests
for each row execute function public.set_updated_at();

alter table public.account_deletion_requests enable row level security;

drop policy if exists account_deletion_requests_select_self on public.account_deletion_requests;
create policy account_deletion_requests_select_self
on public.account_deletion_requests
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists account_deletion_requests_insert_self on public.account_deletion_requests;
create policy account_deletion_requests_insert_self
on public.account_deletion_requests
for insert
to authenticated
with check (user_id = auth.uid());
