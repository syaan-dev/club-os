// cancel-account-deletion: cancels an active grace-period deletion request.
import {
  errorResponse,
  getAuthedUser,
  getClientForRequest,
  handlePost,
  jsonResponse,
} from "../_shared/http.ts";

Deno.serve(
  handlePost(async (_body, req) => {
    const client = getClientForRequest(req);
    const user = await getAuthedUser(client);

    const { data: active, error: activeError } = await client
      .from("account_deletion_requests")
      .select("id,status,grace_ends_at")
      .eq("user_id", user.id)
      .in("status", ["requested", "pending_grace"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeError) {
      return errorResponse(activeError.message, 400);
    }

    if (!active) {
      return errorResponse(
        "No cancellable account deletion request found",
        409,
      );
    }

    const { data: cancelled, error: cancelError } = await client
      .from("account_deletion_requests")
      .update({
        status: "cancelled_by_user",
        cancelled_at: new Date().toISOString(),
      })
      .eq("id", active.id)
      .select("id,status")
      .maybeSingle();

    if (cancelError) {
      return errorResponse(cancelError.message, 400);
    }

    if (!cancelled || cancelled.status !== "cancelled_by_user") {
      return errorResponse("Unable to cancel deletion request", 409);
    }

    return jsonResponse({
      requestId: active.id,
      status: "cancelled_by_user",
      graceEndsAt: active.grace_ends_at,
    });
  }),
);
