# Member → Club Payments: Production Hardening Plan

Tracking doc for moving the **member-to-club dues payment** system from a
single-platform Stripe integration to a production-grade, multi-tenant setup.

> Scope note: this is **not** the in-app subscription / paywall work. That lives
> in `in-app-payments-plan.md` and `PAYWALL_IMPLEMENTATION_PLAN.md`. This doc is
> about members paying their club's dues (monthly fees, etc.) into **that
> club's** bank account.

## Current state (as-built)

Data model
- `due_payment_links` — one reusable Stripe Payment Link per `member_due`
  (`202606230001_stripe_payments.sql`).
- `processed_stripe_events` — webhook idempotency ledger.
- `ledger_entries` with `source='gateway'`, idempotent on `external_ref` (the
  Stripe payment intent) (`202606280001_ledger_refactor.sql`).
- RPCs `record_gateway_due_payment()`, `post_dues_ledger_entry()`.

Edge Functions
- `create-due-payment-link` — member/manager mints a Payment Link (amount always
  read from the DB, never the client).
- `send-due-payment-links` — manager or DB trigger fans links + notifications for
  a cycle.
- `stripe-webhook` — verifies signature, reconciles `checkout.session.completed`.
- `_shared/stripe.ts` — dependency-free payment-link creation + HMAC webhook
  verification.

Mobile
- `useDuesActions.startDuePayment()` opens the hosted URL in `WebBrowser`;
  reconciliation happens out-of-band via the webhook.

## The core gap

**Every club's money currently lands in the single platform Stripe account.**
There is no notion of a club being associated with its own bank account — no
Stripe Connect, no connected account, no payout routing. Pooling and disbursing
other organizations' funds typically makes the platform a money
transmitter/PSP, which is a licensing problem, not just a code one.

Fix: **Stripe Connect** (each club onboards a connected account tied to *their*
bank). Recommended model: **Express Connect with destination charges**
(`on_behalf_of` = the club's connected account, funds settle to the club's bank,
optional `application_fee_amount` for the platform).

## Plan

### Step 1 — Club ↔ connected account model + onboarding  ✅ in progress
- Migration: `club_stripe_accounts` append-only history table (source of truth:
  `club_id`, `stripe_account_id`, `status active|disconnected`,
  `charges_enabled`, `payouts_enabled`, `details_submitted`, `connected_at`,
  `disconnected_at`, `account_updated_at`); one active row per club. `clubs`
  keeps only denormalized cache columns `stripe_account_id` +
  `stripe_charges_enabled` for cheap "can collect?" reads. Guard trigger pins
  the cache columns to service-role writes; child table is service-role write /
  leadership read. RPCs `link_club_stripe_account()` (onboarding) and
  `sync_club_stripe_account()` (webhook status sync).
- Edge Function `create-connect-onboarding-link` — club owner starts/continues
  Stripe Express onboarding (KYC); returns a hosted onboarding URL.
- `stripe-webhook` handles `account.updated` to sync onboarding/charges status.
- Mobile: owner action `startClubPaymentsOnboarding` + `clubChargesEnabled`
  status surfaced on the club profile.

### Step 2 — Route charges to the connected account
- Replace Payment Links with **Checkout Sessions** created with `on_behalf_of` +
  `transfer_data.destination` (+ optional `application_fee_amount`).
- Gate dues collection on `clubs.stripe_charges_enabled` (a club can only
  collect once onboarding is complete).
- Update `create-due-payment-link` / `send-due-payment-links` accordingly.

### Step 3 — Full webhook lifecycle
- Handle `payment_intent.payment_failed`, `charge.refunded`,
  `charge.dispute.created` (and keep `account.updated`).
- Reverse/adjust `ledger_entries` and re-open the `member_due` on refund/dispute.

### Step 4 — Refunds
- Refund RPC + ledger reversal + UI for owner/treasurer.

### Cross-cutting hardening (fold into the above)
- Resolve the "already paid by other means" race between `markDuePaid` (cash) and
  a stale Stripe link.
- Dead-letter / alerting for permanently failing webhook events.
- Country/currency handling for Connect onboarding (currently INR/IN assumed).
