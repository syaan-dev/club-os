# Club OS — Monetization & Paywall Implementation Plan

Scope: add per-club subscriptions (Free / Pro / Enterprise) and the four paywall
surfaces — Plans screen, Upgrade sheet, inline soft gate, limit-reached — to the
existing Expo (React Native) + Supabase codebase.

Guiding rule: **gating is additive and never destructive.** Locked features stay
visible with a path to unlock; a lapsed subscription pauses features, it never
deletes data or removes existing members.

---

## 0. Model recap (source of truth for all logic)

| | Free — ₹0 | Pro — ₹299/mo (₹2,999/yr) | Enterprise — custom |
|---|---|---|---|
| Members, roles, invites | ✓ | ✓ | ✓ |
| Meetings, polls, votes, notices | ✓ | ✓ | ✓ |
| Manual ledger | ✓ | ✓ | ✓ |
| Member cap | 50 | 500 | unlimited |
| Clubs per user | 1 | 5 | unlimited |
| Automated due reminders | — | ✓ | ✓ |
| Collect dues via UPI | — | ✓ | ✓ |
| Exports (PDF/CSV, meeting bundles) | — | ✓ | ✓ |
| Audit logs, member export | — | ✓ | ✓ |
| White-label, API, priority SLA | — | — | ✓ |

Billing is per club, paid by the Owner. Unlocks apply to the whole club. No forced
trial. Pricing values are assumptions — keep them in one config constant so they
can change without code edits.

The **only** thing Club OS monetizes is these per-club Pro/Enterprise
subscriptions. Dues and UPI payments are **not** monetized: those funds settle
directly to the club's own account and Club OS takes no commission or platform fee
on them. "Collect dues via UPI" is gated as a Pro *capability*, not a revenue share —
the money never flows through Club OS.

Feature keys used throughout (stable strings): `reminders`, `upi_payments`,
`exports`, `audit_logs`, `white_label`, `api_access`.

---

## 1. Data model

**Migration `202607040001_club_subscriptions.sql`** (timestamped to match the
existing `supabase/migrations` naming pattern) — add to `clubs`:

- `subscription_status text not null default 'free'`
  check in (`free`, `pro`, `enterprise`, `paused`)
- `plan_expires_at timestamptz` (null on Free)
- `plan_limits jsonb not null default '{"members_limit":50,"clubs_per_user":1,"features":[]}'`
- `billing_provider text` (`revenuecat` | `manual`), `billing_ref text` (RC entitlement/customer id)

New table `subscription_events` (append-only audit of plan changes):
`id`, `club_id fk`, `event_type` (`upgraded`|`downgraded`|`renewed`|`paused`|`restored`),
`from_status`, `to_status`, `source` (`revenuecat_webhook`|`manual`|`admin`),
`raw jsonb`, `created_at`. Write one row on every status transition.

**Do NOT** gate features via RLS. RLS keeps protecting rows by `club_id` + role as
today. The plan tier governs which UI/actions render and which server mutations are
allowed — that is a separate check (see §3).

Migration hygiene: add rollback notes; backfill existing clubs to `free` with the
default `plan_limits`.

---

## 2. Plan config + limits helper

Single config module `apps/mobile/src/billing/plans.ts`:

- `PLANS` constant: for each status, the `{ members_limit, clubs_per_user, features[] }`
  and display copy (name, price strings, feature bullets).
- `PRICES` constant: `{ pro_monthly: '₹299', pro_yearly: '₹2,999', yearly_saving: '17%' }`.
- `planFor(club)` → resolves effective limits (a `paused` club falls back to Free
  limits but keeps `paused` status so UI can show the restore prompt).

Pure functions in `apps/mobile/src/billing/entitlements.ts`:

- `hasFeature(club, featureKey): boolean`
- `memberLimit(club): number`, `isAtMemberLimit(club, count): boolean`
- `canAddClub(user, clubCount): boolean`

These are pure and unit-testable — mirror the existing `duesState.ts` /
`canManageFinances` test pattern.

---

## 3. Enforcement layer (two-sided)

**Client (UX gate):** every gated action reads `hasFeature(activeClub, key)` from
the active-club context. If false, render the soft gate instead of the feature.

**Server (real enforcement):** client checks are cosmetic — anyone can call the API
directly, so the meaningful gate lives in the Edge Functions that perform the
Pro-only side effects:

- `send-reminders` (new) → assert `reminders` feature or return `402 plan_required`.
- Dues UPI collection (existing `create-due-payment-link` /
  `send-due-payment-links`) → assert `upi_payments` before issuing links. This is a
  *capability* gate only: the payment itself still settles directly to the club via
  the existing Stripe/UPI flow and Club OS takes no cut.
- `export-ledger`, `export-meeting` (new) → assert `exports`.
- `create-invite` / `accept-invite` (existing) → assert member count `< members_limit`
  before activating a new membership; return `409 member_limit_reached` otherwise.

Add a shared guard in `supabase/functions/_shared/entitlements.ts` that loads the
club's `subscription_status` + `plan_limits` and exposes `assertFeature(club, key)`
and `assertMemberCapacity(club, currentCount)`. Reuse the existing `_shared/http.ts`
error-contract shape; document new codes (`plan_required`, `member_limit_reached`)
in `functions/API_CONTRACTS.md`.

---

## 4. RevenueCat integration

Wire early in **read-only** mode (no paywall enforced) so launch is a flag flip.

1. Install `react-native-purchases`; init in an Expo config plugin (dev build, not
   Expo Go). Add keys to `.env.example` (`REVENUECAT_IOS_KEY`, `REVENUECAT_ANDROID_KEY`).
2. Store products: create `pro_monthly` (₹299) and `pro_yearly` (₹2,999) in App Store
   Connect and Play Console; one RevenueCat entitlement `pro`.
3. On login, `Purchases.logIn(userId)`; identify by the Supabase `auth.users` id.
   Because billing is per **club**, pass `clubId` as a subscriber attribute / use the
   purchase metadata so the webhook can map entitlement → club.
4. **Webhook → Supabase Edge Function `revenuecat-webhook`:** verify signature, map
   the event to a `club_id`, update `clubs.subscription_status` + `plan_expires_at` +
   `plan_limits.features/members_limit`, and append a `subscription_events` row.
   This webhook is the *only* writer of paid status — the app never sets `pro` locally.
5. Restore purchases entry point in Plans screen (`Purchases.restorePurchases()`).

India/App Store note: iOS requires StoreKit/RevenueCat IAP; the existing Stripe
integration — which handles **dues collection into the club's own account** — stays
independent and is not the subscription purchase path. Confirm current Play Store
billing rules before launch.

---

## 5. Screens & components

All under `apps/mobile/app/` (Expo Router) + shared components. Match existing flat
style: 0.5px borders, ~12px radius, two font weights, sentence case, ₹ Indian
grouping. Bottom sheets over center modals (consistent with invite picker).

### 5.1 Plans screen — `app/billing.tsx`
Reached from Setup › "Billing & plan". Three tier cards, current plan marked,
Pro card highlighted "Recommended". Pro CTA opens the Upgrade sheet; Enterprise CTA
opens a "Contact sales" mail/link. Footer: "Billed to the club owner · cancel
anytime · ₹2,999/yr saves ~17%". Owner sees purchase CTA; non-owners see
"Ask your owner to upgrade" (optionally a request-to-upgrade notification).

### 5.2 Upgrade sheet — `components/billing/UpgradeSheet.tsx`
Bottom sheet. Yearly (default, "Save 17%") vs monthly toggle; feature checklist;
`Continue · ₹X` button that calls `Purchases.purchasePackage(...)`. App Store
billing disclosure line. On success, optimistic UI waits for webhook confirmation
before showing `pro`.

### 5.3 Inline soft gate — `components/billing/FeatureGate.tsx`
Wrap any Pro feature: `<FeatureGate feature="reminders" fallback={<ManualReminders/>}>`.
When locked, render an in-context card (icon + benefit line + "See Pro · ₹299/mo")
and keep a usable manual fallback (e.g. per-member "Remind"). First use: Economy →
Dues reminders.

### 5.4 Limit reached — inside `app/members` + invite flow
At `members_limit`, show a `N / limit` counter, a warning banner ("You've reached 50
members … existing members keep full access"), and lock the invite control with an
upgrade CTA. Enforced server-side in `create-invite` (§3).

### 5.5 Paused / downgrade state
On expiry or cancel, webhook sets `paused`. UI: Pro features soft-gate again;
over-limit members become read-only-visible (never removed); Owner sees a restore
banner. `accept-invite` blocks new members while over limit.

---

## 6. Testing

- Unit: `entitlements.ts` matrix (each status × each feature × member counts).
- Unit: `planFor` paused-fallback logic.
- Integration: gated Edge Functions return `402`/`409` for Free, succeed for Pro
  (extend the existing role-matrix test harness).
- Webhook: signature-verify + status-transition + `subscription_events` write, using
  sample RevenueCat payloads (upgrade, renew, cancel/expire, restore).
- UI smoke: Plans renders correct current plan; soft gate shows fallback; limit
  banner appears at cap.

---

## 7. Execution order

1. `202607040001_club_subscriptions.sql` migration + backfill; `subscription_events` table.
2. `plans.ts` + `entitlements.ts` (pure) + unit tests.
3. `_shared/entitlements.ts` guard; apply `assertMemberCapacity` to `create-invite`
   / `accept-invite`; add codes to API_CONTRACTS.
4. RevenueCat SDK init (read-only) + `revenuecat-webhook` function.
5. `FeatureGate` component + Economy reminders soft gate + manual fallback.
6. `billing.tsx` Plans screen + `UpgradeSheet`.
7. Limit-reached UI in members/invite; paused-state handling.
8. New Pro-only functions (`send-reminders`, exports, UPI) behind `assertFeature`.
9. Flip enforcement on; instrument Free→Pro conversion at the first-dues-cycle moment.

---

## 8. Open decisions (confirm before building)

- Final prices (₹299/₹2,999) and the 50-member Free cap — cap most directly drives
  upgrade pressure.
- Non-owner upgrade path: silent "ask owner" vs an in-app request notification.
- Whether Enterprise is in-app "Contact sales" only (recommended) for launch.
- Play Store billing method for India (alternative billing vs Google billing) —
  verify current policy.
