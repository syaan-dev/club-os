// create-connect-onboarding-link: a club owner starts (or resumes) Stripe
// Express onboarding so the club can receive dues into its OWN bank account.
//
// Flow: authorize the caller as the club's owner -> ensure the club has a Stripe
// connected account (create + persist on first call, via the service role) ->
// mint a short-lived hosted onboarding link and return its URL. The app opens
// the URL; Stripe drives the KYC flow and later emits `account.updated`, which
// the stripe-webhook function reconciles into clubs.stripe_charges_enabled.
import {
  errorResponse,
  getAuthedUser,
  getClientForRequest,
  getServiceClient,
  handlePost,
  jsonResponse,
  writeAudit,
} from "../_shared/http.ts";
import { requireUuid } from "../_shared/validation.ts";
import { resolveActorMembership } from "../_shared/members.ts";
import {
  createAccountOnboardingLink,
  createConnectedAccount,
} from "../_shared/stripe.ts";

Deno.serve(
  handlePost(async (body, req) => {
    const client = getClientForRequest(req);
    const user = await getAuthedUser(client);

    const clubId = requireUuid(body, "clubId");

    // Read the club under the caller's RLS.
    const { data: club, error: clubError } = await client
      .from("clubs")
      .select("id,name,stripe_account_id")
      .eq("id", clubId)
      .maybeSingle();

    if (clubError || !club) {
      return errorResponse("Club not found", 404);
    }

    // Only the owner may connect the club's bank account.
    const actor = await resolveActorMembership(client, clubId, user.id);
    if (!actor || actor.role !== "owner") {
      return errorResponse(
        "Only the club owner can set up payments",
        403,
      );
    }

    const secretKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
    if (!secretKey) {
      return errorResponse("Stripe is not configured", 500);
    }

    const svc = getServiceClient();

    // Ensure a connected account exists (create + persist on first call).
    let accountId = club.stripe_account_id as string | null;
    if (!accountId) {
      const country = Deno.env.get("STRIPE_CONNECT_COUNTRY") ?? "IN";
      const account = await createConnectedAccount({
        secretKey,
        country,
        email: user.email ?? undefined,
        metadata: { clubId: club.id },
      });
      accountId = account.id;

      // Link via RPC: appends to the append-only club_stripe_accounts history
      // (source of truth) and refreshes the clubs cache pointer.
      const { error: linkError } = await svc.rpc("link_club_stripe_account", {
        _club_id: club.id,
        _stripe_account_id: accountId,
      });

      if (linkError) {
        return errorResponse(linkError.message, 400);
      }
    }

    // refresh_url is where Stripe sends the user if the link expires or they
    // need to restart; return_url is where they land after finishing. Both are
    // deep links / hosted pages configured per environment.
    const refreshUrl = Deno.env.get("CONNECT_ONBOARDING_REFRESH_URL") ??
      Deno.env.get("PAYMENT_SUCCESS_URL") ?? "https://clubos.app/connect/refresh";
    const returnUrl = Deno.env.get("CONNECT_ONBOARDING_RETURN_URL") ??
      Deno.env.get("PAYMENT_SUCCESS_URL") ?? "https://clubos.app/connect/return";

    const link = await createAccountOnboardingLink({
      secretKey,
      account: accountId,
      refreshUrl,
      returnUrl,
    });

    await writeAudit(client, {
      clubId: club.id,
      actorMemberId: actor.memberId,
      eventType: "club.connect_onboarding_started",
      entityType: "club",
      entityId: club.id,
      eventData: { hasAccount: true },
    });

    return jsonResponse({ url: link.url });
  }),
);
