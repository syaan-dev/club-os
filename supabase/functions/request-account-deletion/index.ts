// request-account-deletion: starts a grace-period deletion request (Phase A),
// removes push tokens immediately, and is idempotent for active requests.
import {
  errorResponse,
  getAuthedUser,
  getClientForRequest,
  getServiceClient,
  handlePost,
  jsonResponse,
} from "../_shared/http.ts";
import { requireNonNegativeInteger } from "../_shared/validation.ts";

const ACTIVE_STATUSES = ["requested", "pending_grace", "running"] as const;
const DEFAULT_GRACE_DAYS = 30;
const MIN_GRACE_DAYS = 1;
const MAX_GRACE_DAYS = 30;

Deno.serve(
  handlePost(async (body, req) => {
    const client = getClientForRequest(req);
    const service = getServiceClient();
    const user = await getAuthedUser(client);

    const graceDays = requireNonNegativeInteger(
      body,
      "graceDays",
      DEFAULT_GRACE_DAYS,
    );
    if (graceDays < MIN_GRACE_DAYS || graceDays > MAX_GRACE_DAYS) {
      return errorResponse(
        `graceDays must be between ${MIN_GRACE_DAYS} and ${MAX_GRACE_DAYS}`,
        422,
      );
    }

    const { data: existing, error: existingError } = await client
      .from("account_deletion_requests")
      .select("id,status,requested_at,grace_ends_at")
      .eq("user_id", user.id)
      .in("status", ACTIVE_STATUSES as unknown as string[])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) {
      return errorResponse(existingError.message, 400);
    }

    if (existing) {
      // Phase A requirement: stop push delivery immediately.
      await service.from("device_push_tokens").delete().eq("user_id", user.id);
      return jsonResponse({
        requestId: existing.id,
        status: existing.status,
        requestedAt: existing.requested_at,
        graceEndsAt: existing.grace_ends_at,
        alreadyRequested: true,
      });
    }

    const graceEndsAt = new Date();
    graceEndsAt.setDate(graceEndsAt.getDate() + graceDays);

    const { data: created, error: createError } = await client
      .from("account_deletion_requests")
      .insert({
        user_id: user.id,
        status: "pending_grace",
        grace_ends_at: graceEndsAt.toISOString(),
      })
      .select("id,status,requested_at,grace_ends_at")
      .single();

    if (createError || !created) {
      return errorResponse(
        createError?.message ?? "Failed to create deletion request",
        400,
      );
    }

    // Phase A requirement: stop push delivery immediately.
    await service.from("device_push_tokens").delete().eq("user_id", user.id);

    return jsonResponse({
      requestId: created.id,
      status: created.status,
      requestedAt: created.requested_at,
      graceEndsAt: created.grace_ends_at,
      alreadyRequested: false,
    });
  }),
);
