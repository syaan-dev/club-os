// Canonical feature entitlement names shared by server functions
export const ENTITLEMENTS = {
  BASIC: "basic",
  // future entitlements (examples):
  PRO_ANALYTICS: "pro_analytics",
  ADVANCED_AUTOMATIONS: "advanced_automations",
  INTEGRATIONS: "integrations",
  PRIORITY_SUPPORT: "priority_support",
  TEAM_SEAT: "team_seat",
} as const;

export type EntitlementName = typeof ENTITLEMENTS[keyof typeof ENTITLEMENTS];

export const DEFAULT_USER_ENTITLEMENT = ENTITLEMENTS.BASIC;
