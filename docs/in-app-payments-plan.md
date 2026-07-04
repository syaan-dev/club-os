Plan: In-App Payments & Monetization for club-os (Mobile-first)

Overview
- Goal: Enable subscription-based monetization exclusively for iOS and Android mobile apps (no web payments). Provide simple in-app upgrade flows, centralized entitlement sync, and reliable receipt validation.
- Principles: Follow App Store / Play Store rules, minimize friction, centralize entitlement state server-side, prefer RevenueCat to reduce platform-specific complexity.

Monetization model (mobile-focused)
- Primary: In-app subscriptions (monthly / annual) exposed as non-consumable auto-renewing subscriptions.
- Offers: Free tier + Pro (individual) + Team (multi-seat) via in-app subscriptions and server-managed seat mapping.
- Trials: Store-based free trials or introductory pricing where supported.
- One-time unlocks: Consider non-consumable one-time purchases for specific features if needed.

Provider & tooling recommendation
- RevenueCat as orchestration layer (recommended): unifies App Store & Play Billing, handles receipt validation, webhooks, entitlements, and cross-platform mapping.
- Alternative: Implement platform SDKs directly (StoreKit for iOS, Google Play Billing) with server-side receipt validation if avoiding RevenueCat.

Mobile architecture (recommended)
1. Client (iOS/Android)
   - Integrate RevenueCat SDK (or platform billing SDKs).
   - Present subscription purchase UI, show entitlement status, and handle restore purchases.
   - Use native sandbox/test flows (TestFlight, internal app sharing).
2. Backend (club-os server)
   - Lightweight billing module to map MobileUser -> Entitlements
   - Store PurchaseReceipt/Subscription records and RevenueCat customer identifiers
   - Consume RevenueCat (or platform) webhooks to sync subscription state
   - Authorization middleware: check entitlements before allowing premium features
3. Data flow
   - Purchase on-device -> RevenueCat/store validates -> RevenueCat webhook -> backend updates entitlement linked to user -> client queries backend or SDK for grants

Data model (mobile-focused)
- MobileCustomer {id, user_id, provider_customer_id (e.g., revenuecat_user_id), platform}
- MobileSubscription {id, mobile_customer_id, product_id, status, expires_at, auto_renew}
- Entitlement {user_id, name, active_until}
- PurchaseReceipt {id, mobile_customer_id, raw_receipt, validated_at, status}

Security & Policy
- Follow App Store / Google Play guidelines: do not offer alternative purchase flows for digital content outside the stores.
- Validate receipts server-side or rely on RevenueCat's validation.
- Use webhook signature verification and idempotent handlers.

Cross-platform account linking
- Link device purchases to server account using unique app user ID; RevenueCat supports aliasing and identity mapping.
- For team/seat billing, record seat assignments on backend; purchases on-device should send the account identifier to RevenueCat/backend to associate entitlements.

Grace periods & recovery
- Implement configurable grace period for expired subscriptions when payment fails
- Allow restore purchases and manual reconcile via UI and support tools

Testing & QA (mobile specifics)
- Use Apple sandbox accounts and TestFlight; use Google Play internal testing / license testers
- Test flows: purchase, restore, expiry, cancellation, deferred renewals, refund handling
- Automate end-to-end tests where possible with mocked webhooks and RevenueCat sandbox

Analytics & KPIs
- Track: trial_starts, purchase_complete, subscription_renewal, subscription_cancel, refund_event
- Metrics: MRR, ARPU, churn, conversion rate from free -> paid

Roadmap & Milestones (MVP-first)
- Sprint 0 (planning): finalize tiers, products in App Store & Play Console, RevenueCat project: 1 week
- Sprint 1 (MVP - client + RevenueCat): integrate RevenueCat SDK, add purchase UI, implement entitlement checks locally: 1–2 weeks
- Sprint 2 (backend & webhooks): implement backend mapping and webhook handlers, store entitlements and receipts: 1 week
- Sprint 3 (gating & analytics): gate one premium feature, add analytics and KPIs, QA in sandboxes: 1 week
- Sprint 4 (team/seat support & polish): implement seat-management, support flows, documentation: 1–2 weeks

Operational tasks
- Create App Store & Google Play products and pricing
- Configure RevenueCat products and entitlements (or platform server setups if not using RevenueCat)
- Add sandbox/test accounts and CI test hooks
- Update Terms & Privacy for in-app purchases

Tasks (high priority)
- Define product SKUs and pricing for both stores
- Integrate RevenueCat SDK in mobile apps
- Add backend webhook endpoint to receive RevenueCat events and persist entitlements
- Implement entitlement-based middleware for feature gating
- Test end-to-end subscription lifecycle in sandboxes

Next steps (suggested)
1. Confirm RevenueCat vs direct platform integration. RevenueCat recommended for faster delivery.
2. Create Product IDs in App Store Connect and Google Play Console (use same identifiers where possible).
3. Implement RevenueCat SDK in apps and add a backend webhook consumer to persist entitlements.
4. Gate a single high-value feature and run sandbox tests.

Notes
- RevenueCat reduces maintenance for cross-platform purchases and validation; without it, backend must handle platform-specific receipt verification.
- Account linking and seat management are the main server responsibilities for a mobile-first model.

Progress (branch: feature/in-app-payments)
- Created DB migration scaffolding for entitlements, mobile_customers, and billing_events (supabase/migrations/202607040001_entitlements.sql).
- Added entitlement helpers and unit tests (supabase/functions/_shared/entitlements.ts, entitlements.test.ts).
- Added a single-source feature entitlements doc and TS constants file to canonicalize names (docs/feature-entitlements.md, supabase/functions/_shared/feature-entitlements.ts).

Next immediate steps
- Integrate entitlement checks in server routes using `hasEntitlement` and DEFAULT_USER_ENTITLEMENT.
- Add client-side checks to query entitlement status for UI gating and show upgrade CTA.
- New DB trigger migration added to grant `basic` entitlement to users when a member row is created: `supabase/migrations/202607040002_grant_basic_entitlement.sql` (no automatic grant for existing users by request).
- Added integration test `supabase/tests/entitlement_trigger.test.sql` to verify the trigger grants `basic` on member insert. Run in a transactional test DB to validate behavior.

