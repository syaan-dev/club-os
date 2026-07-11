// Lightweight entitlement helpers for Supabase Edge Functions
import { type SupabaseClient } from "@supabase/supabase-js";

export type EntitlementRow = {
  id: string;
  user_id: string;
  name: string;
  active: boolean;
  expires_at: string | null;
  source?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
};

// Pure helper: determines whether an entitlement is active considering expiry
export function isEntitlementActive(
  ent: EntitlementRow | null | undefined,
  now = new Date(),
  graceDays = 0,
): boolean {
  if (!ent) return false;
  if (!ent.active) return false;
  if (!ent.expires_at) return true;

  const expires = new Date(ent.expires_at);
  if (isNaN(expires.getTime())) return false;

  if (now <= expires) return true;

  if (graceDays > 0) {
    const graceMs = graceDays * 24 * 60 * 60 * 1000;
    if (now.getTime() <= expires.getTime() + graceMs) return true;
  }

  return false;
}

// DB helpers (expect a Supabase client passed in)
export async function getEntitlementsForUser(
  client: SupabaseClient,
  userId: string,
) {
  const { data, error } = await client
    .from("entitlements")
    .select("*")
    .eq("user_id", userId);
  if (error) throw new Error(error.message || "db error");
  return data as EntitlementRow[];
}

export async function getEntitlement(
  client: SupabaseClient,
  userId: string,
  name: string,
) {
  const { data, error } = await client
    .from("entitlements")
    .select("*")
    .eq("user_id", userId)
    .eq("name", name)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message || "db error");
  return data as EntitlementRow | null;
}

export async function hasEntitlement(
  client: SupabaseClient,
  userId: string,
  name: string,
  graceDays = 0,
) {
  const ent = await getEntitlement(client, userId, name);
  return isEntitlementActive(ent, new Date(), graceDays);
}

export async function grantEntitlement(
  client: SupabaseClient,
  userId: string,
  name: string,
  opts: {
    expiresAt?: string | null;
    source?: string | null;
    metadata?: Record<string, unknown> | null;
  } = {},
) {
  const payload = {
    user_id: userId,
    name,
    active: true,
    expires_at: opts.expiresAt ?? null,
    source: opts.source ?? null,
    metadata: opts.metadata ?? {},
  };
  const { data, error } = await client.from("entitlements").insert(payload)
    .select().limit(1);
  if (error) throw new Error(error.message || "db error");
  return data?.[0] as EntitlementRow;
}

export async function revokeEntitlement(
  client: SupabaseClient,
  userId: string,
  name: string,
) {
  const { data, error } = await client
    .from("entitlements")
    .update({ active: false })
    .eq("user_id", userId)
    .eq("name", name);
  if (error) throw new Error(error.message || "db error");
  return data;
}
