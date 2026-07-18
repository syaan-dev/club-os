// complete-account-deletion: Phase C irreversible completion worker.
//
// Triggered by an internal scheduler with a shared-secret bearer token.
// Idempotent by request id:
// - completed: no-op success
// - cancelled/blocked: no-op skip
// - pending_grace (past due) / running / failed: executes completion steps
import {
  errorResponse,
  getServiceClient,
  handlePost,
  jsonResponse,
} from "../_shared/http.ts";
import { requireUuid } from "../_shared/validation.ts";

type DeletionStatus =
  | "requested"
  | "pending_grace"
  | "running"
  | "completed"
  | "cancelled_by_user"
  | "blocked_legal_or_owner"
  | "failed";

const TERMINAL_SKIP_STATUSES: DeletionStatus[] = [
  "completed",
  "cancelled_by_user",
  "blocked_legal_or_owner",
];

function hasValidSecret(req: Request): boolean {
  const expected = Deno.env.get("ACCOUNT_DELETION_WEBHOOK_SECRET") ?? "";
  if (!expected) {
    return false;
  }
  const provided = req.headers.get("Authorization") ?? "";
  return provided === `Bearer ${expected}`;
}

async function isSoleOwnerInAnyClub(
  userId: string,
): Promise<{ blocked: boolean; clubIds: string[] }> {
  const service = getServiceClient();
  const { data: ownerMemberships, error } = await service
    .from("members")
    .select("club_id")
    .eq("user_id", userId)
    .eq("role", "owner")
    .eq("membership_status", "active")
    .eq("is_active", true);

  if (error || !ownerMemberships || ownerMemberships.length === 0) {
    return { blocked: false, clubIds: [] };
  }

  const blockedClubIds: string[] = [];
  for (const membership of ownerMemberships) {
    const clubId = membership.club_id as string;
    const { count, error: countError } = await service
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("club_id", clubId)
      .eq("role", "owner")
      .eq("membership_status", "active")
      .eq("is_active", true);

    if (!countError && (count ?? 0) <= 1) {
      blockedClubIds.push(clubId);
    }
  }

  return { blocked: blockedClubIds.length > 0, clubIds: blockedClubIds };
}

async function scrubUserStorageObjects(userId: string): Promise<number> {
  const service = getServiceClient();
  const { data: objects, error } = await service
    .storage
    .from("avatars")
    .list(userId, { limit: 1000 });

  if (error || !objects || objects.length === 0) {
    return 0;
  }

  const paths = objects
    .filter((obj) => typeof obj.name === "string" && obj.name.length > 0)
    .map((obj) => `${userId}/${obj.name}`);

  if (paths.length === 0) {
    return 0;
  }

  const { error: removeError } = await service.storage.from("avatars").remove(
    paths,
  );
  if (removeError) {
    return 0;
  }

  return paths.length;
}

Deno.serve(
  handlePost(async (body, req) => {
    if (!hasValidSecret(req)) {
      return errorResponse("Unauthorized", 401);
    }

    const requestId = requireUuid(body, "requestId");
    const service = getServiceClient();

    const { data: request, error: requestError } = await service
      .from("account_deletion_requests")
      .select("id,user_id,status,grace_ends_at")
      .eq("id", requestId)
      .maybeSingle();

    if (requestError) {
      return errorResponse(requestError.message, 400);
    }
    if (!request) {
      return errorResponse("Deletion request not found", 404);
    }

    const status = request.status as DeletionStatus;
    if (TERMINAL_SKIP_STATUSES.includes(status)) {
      return jsonResponse({ requestId, status, skipped: true });
    }

    if (
      status === "pending_grace" &&
      new Date(request.grace_ends_at).getTime() > Date.now()
    ) {
      return errorResponse("Grace period has not ended", 409);
    }

    if (status !== "running") {
      const { error: moveRunningError } = await service
        .from("account_deletion_requests")
        .update({ status: "running", failure_reason: null })
        .eq("id", requestId)
        .in("status", ["pending_grace", "failed", "requested"]);
      if (moveRunningError) {
        return errorResponse(moveRunningError.message, 400);
      }
    }

    const userId = request.user_id as string;
    const { blocked, clubIds } = await isSoleOwnerInAnyClub(userId);
    if (blocked) {
      const blockedReport = {
        phase: "C",
        blocked: true,
        blockedReason: "sole_owner",
        blockedClubIds: clubIds,
        blockedAt: new Date().toISOString(),
      };

      const { error: blockUpdateError } = await service
        .from("account_deletion_requests")
        .update({
          status: "blocked_legal_or_owner",
          failure_reason: "User is sole active owner in at least one club",
          report_json: blockedReport,
        })
        .eq("id", requestId);

      if (blockUpdateError) {
        return errorResponse(blockUpdateError.message, 400);
      }

      return jsonResponse({
        requestId,
        status: "blocked_legal_or_owner",
        blockedClubIds: clubIds,
      });
    }

    const report: Record<string, unknown> = {
      phase: "C",
      completedAt: new Date().toISOString(),
      steps: {},
    };

    try {
      const { error: pushTokenError, count: deletedPushTokens } = await service
        .from("device_push_tokens")
        .delete({ count: "exact" })
        .eq("user_id", userId);
      if (pushTokenError) {
        throw new Error(pushTokenError.message);
      }
      (report.steps as Record<string, unknown>).deletedPushTokens =
        deletedPushTokens ?? 0;

      const { error: entitlementError, count: deletedEntitlements } =
        await service
          .from("entitlements")
          .delete({ count: "exact" })
          .eq("user_id", userId);
      if (entitlementError) {
        throw new Error(entitlementError.message);
      }
      (report.steps as Record<string, unknown>).deletedEntitlements =
        deletedEntitlements ?? 0;

      const { error: mobileCustomerError, count: deletedMobileCustomers } =
        await service
          .from("mobile_customers")
          .delete({ count: "exact" })
          .eq("user_id", userId);
      if (mobileCustomerError) {
        throw new Error(mobileCustomerError.message);
      }
      (report.steps as Record<string, unknown>).deletedMobileCustomers =
        deletedMobileCustomers ?? 0;

      const { error: membersError, count: anonymizedMembers } = await service
        .from("members")
        .update({
          user_id: null,
          membership_status: "left",
          is_active: false,
          email: null,
          phone: null,
          name: "Deleted member",
        }, { count: "exact" })
        .eq("user_id", userId);
      if (membersError) {
        throw new Error(membersError.message);
      }
      (report.steps as Record<string, unknown>).anonymizedMembers =
        anonymizedMembers ?? 0;

      const deletedStorageObjects = await scrubUserStorageObjects(userId);
      (report.steps as Record<string, unknown>).deletedStorageObjects =
        deletedStorageObjects;

      const { error: userMetadataError } = await service.auth.admin
        .updateUserById(
          userId,
          {
            user_metadata: {
              full_name: null,
              member_email: null,
              avatar_url: null,
              location: null,
              skills: null,
              deletion_completed_at: new Date().toISOString(),
            },
          },
        );
      if (userMetadataError) {
        throw new Error(userMetadataError.message);
      }

      const { error: completeError } = await service
        .from("account_deletion_requests")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          failure_reason: null,
          report_json: report,
        })
        .eq("id", requestId);
      if (completeError) {
        throw new Error(completeError.message);
      }

      return jsonResponse({ requestId, status: "completed", report });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      const failedReport = {
        ...report,
        failedAt: new Date().toISOString(),
        error: message,
      };

      await service
        .from("account_deletion_requests")
        .update({
          status: "failed",
          failure_reason: message,
          report_json: failedReport,
        })
        .eq("id", requestId);

      return errorResponse(message, 400);
    }
  }),
);
