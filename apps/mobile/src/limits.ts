import type { Member } from "./types";

// MVP soft cap: a club on the basic (free) plan can hold at most this many
// members. Enforced client-side only for now; when the paywall lands this moves
// into the entitlements config (see docs/PAYWALL_IMPLEMENTATION_PLAN.md).
export const BASIC_PLAN_MEMBER_LIMIT = 50;

// Show the "approaching limit" nudge once a club is within this many seats of
// the cap.
export const MEMBER_LIMIT_WARNING_THRESHOLD = 5;

// A member occupies a seat only while active or pending (invited). Suspended
// and left members are excluded, so a club can suspend/remove someone and add a
// replacement without hitting the cap. Pending invites still count so the cap
// can't be side-stepped by inviting past the limit.
export function countTowardMemberLimit(members: Member[]): number {
  return members.filter(
    (member) => member.status === "active" || member.status === "invited",
  ).length;
}
