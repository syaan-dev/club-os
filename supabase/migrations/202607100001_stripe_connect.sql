-- Stripe Connect: associate each club with its own connected account so dues
-- settle into the CLUB's bank, not a single platform account. This is Step 1 of
-- docs/member-payments-production-plan.md — the account model + status sync.
-- Charge routing (destination charges) lands in a later migration.
--
-- Design: `club_stripe_accounts` is the append-only SOURCE OF TRUTH for the
-- connected accounts a club has used (one active row at a time; re-onboarding
-- deactivates the old row and inserts a new one, so ledger history can safely
-- reference an account row that never disappears). `clubs` keeps only two
-- DENORMALIZED CACHE columns — `stripe_account_id` (the currently-active
-- account) and `stripe_charges_enabled` (the collection gate) — so the common
-- "can this club collect?" read stays a single-row lookup with no join.
--
-- All Stripe fields are SERVER-managed: a member (even leadership) must never be
-- able to flip the collection gate. The child table has no client write policy
-- (service-role only), and a BEFORE UPDATE trigger pins the two cache columns on
-- `clubs` for any non-service-role caller (leadership can still edit name/logo).

-- ---------------------------------------------------------------------------
-- clubs: denormalized cache columns
-- ---------------------------------------------------------------------------

alter table public.clubs
  add column if not exists stripe_account_id text,
  add column if not exists stripe_charges_enabled boolean not null default false;

-- The cache points at the active account; the child table enforces global
-- uniqueness of an account across all clubs.
create unique index if not exists uq_clubs_stripe_account_id
  on public.clubs(stripe_account_id)
  where stripe_account_id is not null;

-- ---------------------------------------------------------------------------
-- club_stripe_accounts: append-only source of truth
-- ---------------------------------------------------------------------------

create table if not exists public.club_stripe_accounts (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  stripe_account_id text not null,
  status varchar(20) not null default 'active'
    check (status in ('active', 'disconnected')),
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  details_submitted boolean not null default false,
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  account_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A Stripe connected account is globally unique (maps to at most one club row).
create unique index if not exists uq_club_stripe_accounts_account_id
  on public.club_stripe_accounts(stripe_account_id);

-- At most one ACTIVE account per club; disconnected rows are unbounded history.
create unique index if not exists uq_club_stripe_accounts_one_active
  on public.club_stripe_accounts(club_id)
  where status = 'active';

create index if not exists idx_club_stripe_accounts_club
  on public.club_stripe_accounts(club_id);

drop trigger if exists trg_club_stripe_accounts_updated_at on public.club_stripe_accounts;
create trigger trg_club_stripe_accounts_updated_at
before update on public.club_stripe_accounts
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Guard: only the service role may change the clubs cache columns
-- ---------------------------------------------------------------------------
-- Onboarding + webhook write these via the service-role client (auth.role() =
-- 'service_role'). Every other caller has their attempted changes to the two
-- Stripe cache columns silently reverted, so the RLS update policy for
-- leadership (name/description/logo) stays safe.

create or replace function public.protect_club_stripe_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  new.stripe_account_id := old.stripe_account_id;
  new.stripe_charges_enabled := old.stripe_charges_enabled;
  return new;
end;
$$;

drop trigger if exists trg_protect_club_stripe_fields on public.clubs;
create trigger trg_protect_club_stripe_fields
before update on public.clubs
for each row execute function public.protect_club_stripe_fields();

-- ---------------------------------------------------------------------------
-- RLS: leadership may READ their club's Stripe accounts; nobody writes as a
-- client (the service role bypasses RLS entirely).
-- ---------------------------------------------------------------------------

alter table public.club_stripe_accounts enable row level security;

drop policy if exists club_stripe_accounts_select_leadership
  on public.club_stripe_accounts;
create policy club_stripe_accounts_select_leadership
on public.club_stripe_accounts
for select
to authenticated
using (
  public.my_member_role(club_id) in ('owner', 'treasurer')
);

-- ---------------------------------------------------------------------------
-- link_club_stripe_account: onboarding -> attach a (new) connected account
-- ---------------------------------------------------------------------------
-- Called by the create-connect-onboarding-link Edge Function (service role)
-- once a Stripe connected account has been created for a club. Deactivates any
-- currently-active account, inserts/reactivates the given account as active,
-- and refreshes the clubs cache pointer. Idempotent: re-linking the same
-- account that is already active is a no-op.

create or replace function public.link_club_stripe_account(
  _club_id uuid,
  _stripe_account_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _existing public.club_stripe_accounts;
begin
  if _club_id is null then
    raise exception 'club id is required' using errcode = 'check_violation';
  end if;
  if _stripe_account_id is null or _stripe_account_id = '' then
    raise exception 'stripe account id is required' using errcode = 'check_violation';
  end if;

  select * into _existing
  from public.club_stripe_accounts
  where stripe_account_id = _stripe_account_id;

  -- Already the active account for this club: nothing to do.
  if _existing.id is not null
     and _existing.club_id = _club_id
     and _existing.status = 'active' then
    return;
  end if;

  -- Retire whatever account is currently active for this club.
  update public.club_stripe_accounts
  set status = 'disconnected',
      disconnected_at = now()
  where club_id = _club_id and status = 'active';

  if _existing.id is not null then
    -- Reactivate an account previously used by this club.
    update public.club_stripe_accounts
    set status = 'active',
        disconnected_at = null,
        connected_at = now()
    where id = _existing.id;
  else
    insert into public.club_stripe_accounts (club_id, stripe_account_id)
    values (_club_id, _stripe_account_id);
  end if;

  -- Refresh the clubs cache: point at the new account and reset the gate until
  -- account.updated confirms charges are enabled on it.
  update public.clubs
  set stripe_account_id = _stripe_account_id,
      stripe_charges_enabled = coalesce(_existing.charges_enabled, false)
  where id = _club_id;
end;
$$;

revoke all on function
  public.link_club_stripe_account(uuid, text) from public;
grant execute on function
  public.link_club_stripe_account(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- sync_club_stripe_account: webhook -> refresh onboarding/charges status
-- ---------------------------------------------------------------------------
-- Called by the stripe-webhook Edge Function (service role) when Stripe sends an
-- `account.updated` event. Updates the source-of-truth row by account id and,
-- when that account is the club's active one, refreshes the clubs cache gate.
-- Keyed on the account id, so a replayed event just re-writes the same values.

create or replace function public.sync_club_stripe_account(
  _stripe_account_id text,
  _charges_enabled boolean,
  _payouts_enabled boolean,
  _details_submitted boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _row public.club_stripe_accounts;
begin
  if _stripe_account_id is null or _stripe_account_id = '' then
    raise exception 'stripe account id is required' using errcode = 'check_violation';
  end if;

  update public.club_stripe_accounts
  set charges_enabled = coalesce(_charges_enabled, charges_enabled),
      payouts_enabled = coalesce(_payouts_enabled, payouts_enabled),
      details_submitted = coalesce(_details_submitted, details_submitted),
      account_updated_at = now()
  where stripe_account_id = _stripe_account_id
  returning * into _row;

  if _row.id is null then
    return; -- unknown account (not linked to any club) — ignore.
  end if;

  -- Keep the clubs cache gate in sync only for the active account.
  if _row.status = 'active' then
    update public.clubs
    set stripe_charges_enabled = coalesce(_charges_enabled, stripe_charges_enabled)
    where id = _row.club_id;
  end if;
end;
$$;

revoke all on function
  public.sync_club_stripe_account(text, boolean, boolean, boolean) from public;
grant execute on function
  public.sync_club_stripe_account(text, boolean, boolean, boolean) to service_role;
