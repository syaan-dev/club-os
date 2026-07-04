Feature entitlements (mobile-first)

Overview
- This file defines canonical entitlement names used by the server and mobile apps.
- For the MVP (free app) only a single entitlement is required: `basic`.
- Future entitlements may be added as paid features are introduced.

Current entitlements
- basic: Grants access to all current MVP features (default free tier).

Recommended future entitlements (examples)
- pro_analytics
- advanced_automations
- integrations
- priority_support
- team_seat

Usage notes
- Mobile and server should reference these canonical names (e.g., via a TS constants file).
- Map store product SKUs to entitlement names when implementing purchases.
- Use the server-side entitlements table as the authoritative source of truth for access checks.
