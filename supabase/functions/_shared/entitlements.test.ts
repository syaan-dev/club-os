// Unit tests for entitlement helper logic
import { assertEquals } from "jsr:@std/assert@1";
import { type EntitlementRow, isEntitlementActive } from "./entitlements.ts";

Deno.test("isEntitlementActive returns false for missing entitlement", () => {
  assertEquals(isEntitlementActive(null), false);
});

Deno.test("isEntitlementActive returns true for active entitlement without expiry", () => {
  const ent: EntitlementRow = {
    id: "1",
    user_id: "u",
    name: "pro",
    active: true,
    expires_at: null,
  };
  assertEquals(isEntitlementActive(ent), true);
});

Deno.test("isEntitlementActive respects expiry and grace period", () => {
  const now = new Date("2026-07-04T00:00:00Z");
  const expiresBefore = new Date("2026-06-30T00:00:00Z");
  const ent: EntitlementRow = {
    id: "1",
    user_id: "u",
    name: "pro",
    active: true,
    expires_at: expiresBefore.toISOString(),
  };

  // without grace: expired
  assertEquals(isEntitlementActive(ent, now, 0), false);
  // with 7-day grace: still active
  assertEquals(isEntitlementActive(ent, now, 7), true);
});

Deno.test("isEntitlementActive returns false if active is false", () => {
  const ent: EntitlementRow = {
    id: "1",
    user_id: "u",
    name: "pro",
    active: false,
    expires_at: null,
  };
  assertEquals(isEntitlementActive(ent), false);
});
