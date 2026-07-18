# Account Deletion Specification (Apple-Aligned, No Immediate Hard Delete)

Status: Proposed
Last updated: 2026-07-12
Owner: Mobile + Supabase

## 1. Why this update

This specification replaces the earlier deletion plan assumptions with current Apple guidance.

Authoritative references:
- App Store Review Guidelines 5.1.1(v): apps with account creation must offer in-app account deletion.
- Apple support article "Offering account deletion in your app":
  - Users must be able to request deletion in-app.
  - Deleting the account should remove the account record and associated data not legally required to retain.
  - Deletion can take time if disclosed.
  - If user-generated content exists, it should be deleted unless laws require retention.

## 2. Product decision for Club OS

We will not hard-delete auth user records immediately in v1.
We will ship a staged deletion flow that still satisfies Apple-facing outcomes:

1. Immediate user-visible effect after deletion request:
- Account is deactivated for app usage.
- User is signed out.
- User data is hidden/unavailable in product views.

2. Deferred irreversible completion after grace period:
- Identifiers are unlinked from operational records.
- Personal data is erased or anonymized.
- Re-registration after completion yields a blank slate with no visible historical behavior.

3. Legal-retention carve-out:
- Records that must be retained for legal, fraud, accounting, or regulatory reasons are retained in anonymized, non-relinkable form.
- Privacy policy must explicitly state this retention.

Important compatibility note:
- If we keep any grace period, user messaging must clearly disclose duration and behavior.
- Grace-period restore is allowed only before final completion.
- Once completion occurs, recovery is not possible.

## 3. Scope

In scope:
- Mobile in-app deletion entry point and confirmations.
- Server orchestration for staged deletion.
- Data minimization, anonymization, and unlinking.
- Re-registration behavior guarantees after completion.

Out of scope (v1):
- Immediate physical deletion of auth.users rows.
- Broad historical record removal that could violate legal/accounting obligations.

## 4. Required user experience

Deletion entry point:
- Add "Delete account" in Settings under "Your account".

Confirmation UX:
- Step 1: explain impact in plain language.
- Step 2: strong confirmation (reauth or one-time code, plus explicit confirm action).

Mandatory disclosures:
- Grace period length (if enabled).
- Whether cancellation is possible before final deletion.
- What data is deleted immediately, what is deleted later, and what is retained by law.
- Subscription handling instructions where relevant.

Completion UX:
- Immediate sign-out.
- Confirmation toast/screen with scheduled completion date (if deferred).
- Final completion notification (email/in-app if possible).

## 5. Data policy by class

### 5.0 Classification decision rules

Every data element must be classified into exactly one bucket:

1. Delete:
- Remove row/object permanently.
- Use when data is personal or user-generated and not legally required to retain.

2. Anonymize:
- Keep the row for product/legal integrity, but remove direct and indirect identifiers.
- Use when deletion would break accounting, audit, or cross-entity consistency.

3. Retain:
- Keep as-is only when required by law or strict compliance obligations.
- Must have explicit legal basis and retention period documented.

Non-negotiable rule:
- If classified as retain or anonymize, the resulting record must not allow a re-registered user to see prior behavior as their own history.

### 5.1 Classification matrix (Club OS v1)

| Data domain | Examples | Class | Phase | Notes |
| --- | --- | --- | --- | --- |
| Device/session access | `device_push_tokens`, active sessions | Delete | Phase A (immediate) + Phase C safety pass | Must stop notifications immediately after request. |
| Profile identity fields | auth metadata (`full_name`, `member_email`, `avatar_url`, `location`, `skills`) | Delete | Phase C | Scrub to null/empty where supported. |
| Membership linkage | `members.user_id`, member profile fields | Anonymize | Phase A deactivate, Phase C finalize | Set left/inactive first, unlink `user_id`, scrub contact fields, tombstone name. |
| User-generated content | posts, comments, reviews, user-authored media/text | Delete (default) | Phase C | If legal exception applies, downgrade to anonymize/retain with disclosure. |
| Financial records | `ledger_entries`, dues history | Anonymize | Phase C | Keep amounts/events; remove personal identity linkage where feasible. |
| Audit trail | `audit_events` | Anonymize (default) / Retain (legal exception) | Phase C | Preserve compliance trace while preventing identity relinking. |
| Consent records | `policy_acceptances` | Retain (legal basis) or Anonymize | Phase C | Keep only fields required to prove consent obligations. |
| Entitlement/subscription mappings | `entitlements`, `mobile_customers` | Delete or Anonymize | Phase C | Disable and unlink to prevent resurrection of prior account state. |
| Object storage | avatars and user-owned personal uploads | Delete | Phase C | Remove user-owned objects; handle shared assets safely. |

### 5.2 Classification register requirement

Maintain a living classification register in docs and implementation:
- Field/table name
- Class (delete/anonymize/retain)
- Legal basis (if retain)
- Retention period
- Deletion/anonymization method
- Verification query/check

### 5.3 Delete immediately on request
- device_push_tokens for the user.
- Session and refresh tokens (logout + revoke path).
- Any transient caches keyed to user identity.

### 5.4 Deactivate immediately, purge/anonymize at completion
- members rows tied to user_id:
  - set membership_status = left
  - set is_active = false
  - remove direct user link (user_id = null at completion)
  - scrub personal fields (email, phone, location, skills, avatar_url)
  - replace display name with anonymized tombstone label
- policy_acceptances and profile metadata:
  - keep only legally required consent evidence
  - drop non-required context fields where permissible
- entitlements and mobile_customers:
  - disable, unlink, or purge by completion

### 5.5 Retain with anonymization (legal/accounting integrity)
- ledger entries, dues records, audit trails, and club governance artifacts that must remain for legal or financial integrity.
- retained rows must not expose personal identity after completion.

### 5.6 User-generated content rule
- For content authored by the user and shared with others, default is deletion.
- If legal obligations require retention, retain only minimized/anonymized form and disclose this exception.

## 6. State machine

Introduce account_deletion_requests (or account_deletion_jobs) with states:
- requested
- pending_grace
- running
- completed
- cancelled_by_user
- blocked_legal_or_owner
- failed

Core fields:
- id
- user_id
- requested_at
- grace_ends_at
- completed_at
- cancellation_deadline
- reason_code
- status
- report_json

Idempotency:
- Only one active request per user in requested, pending_grace, running.
- Repeated requests return existing active request details.

## 7. Operational flow

### Phase A: Request accepted (transactional)
1. Validate authenticated caller.
2. Reauthenticate/confirm intent.
3. Create request row with grace window.
4. Immediately deactivate account access in app domain.
5. Delete push tokens and revoke active sessions.
6. Sign out user and revoke local access.

### Phase B: Grace window behavior
- If user explicitly cancels during grace: status = cancelled_by_user and restore active access.
- If no cancellation by deadline: move to running.

### Phase C: Final completion job (irreversible)
1. Scrub/anonymize user personal data across product tables.
2. Unlink identity from behavioral and membership records.
3. Delete user-generated content unless legal exception applies.
4. Run safety cleanup for push tokens and residual auth-linked app records.
5. Mark request completed and persist report.

### Phase D: Re-registration guarantee
- Any new registration after completed must create a new principal with no functional link to prior behavior.
- No historical profile restoration after completed.

## 8. Owner and governance constraints

If user is sole owner/critical admin in a club, deletion request can still be accepted, but completion requires one of:
- ownership transfer,
- club closure,
- or legal exception workflow.

Behavior:
- During grace window, app surfaces required transfer actions.
- If unresolved at deadline, move to blocked_legal_or_owner and notify user.

## 9. Schema and API changes (v1)

Required additions:
1. account_deletion_requests table and indexes.
2. Deletion orchestration edge function:
   - request-account-deletion
   - cancel-account-deletion
   - complete-account-deletion (internal/scheduler)
3. Scheduler trigger for completion after grace deadline.

Required fix before rollout:
- Resolve inconsistent foreign key/nullability behavior in member_limit_requests requested_by_user_id so deletion/unlink paths cannot fail unexpectedly.

## 10. Compliance text updates

Update privacy policy and in-app legal copy to include:
- in-app deletion availability,
- grace period duration,
- legal-retention exceptions,
- timeline for completion,
- re-registration treated as new account after completion.

## 11. Test plan

### Functional
1. Request deletion from settings succeeds.
2. User is signed out and cannot access account data.
3. Cancel during grace restores access.
4. Completion after grace irreversibly finalizes deletion.
5. Re-register after completion shows blank slate.

### Suggested executable test cases (Phase C)

1. Phase C happy path completion
- Given: account_deletion_requests row in pending_grace with grace_ends_at in the past.
- When: complete-account-deletion is invoked with requestId.
- Then:
  - status becomes completed.
  - completed_at is set.
  - report_json contains per-step counts.
  - device_push_tokens for user are deleted.
  - entitlements and mobile_customers rows for user are deleted.
  - members rows linked to user are anonymized and user_id is null.

2. Grace period guard
- Given: account_deletion_requests row in pending_grace with grace_ends_at in the future.
- When: complete-account-deletion is invoked.
- Then:
  - worker returns conflict.
  - status remains pending_grace.
  - no destructive data changes are applied.

3. Terminal idempotency skip
- Given: account_deletion_requests status is completed.
- When: complete-account-deletion is invoked again with same requestId.
- Then:
  - response indicates skipped.
  - status remains completed.
  - no additional data mutation occurs.

4. Cancelled request skip
- Given: account_deletion_requests status is cancelled_by_user.
- When: complete-account-deletion is invoked.
- Then:
  - response indicates skipped.
  - no destructive steps run.

5. Sole-owner governance block
- Given: user is only active owner in at least one club.
- When: complete-account-deletion is invoked.
- Then:
  - status becomes blocked_legal_or_owner.
  - failure_reason explains sole-owner block.
  - report_json contains blockedClubIds.
  - no irreversible data deletion runs.

6. Failure transition and retryability
- Given: one irreversible step fails (for example forced dependency error).
- When: complete-account-deletion is invoked.
- Then:
  - status becomes failed.
  - failure_reason is populated.
  - report_json contains failedAt and error.
  - subsequent retry can continue and eventually complete.

7. Scheduler dispatch behavior
- Given: multiple pending_grace requests past deadline.
- When: dispatch_account_deletion_completions runs.
- Then:
  - up to batch size requests are moved to running.
  - one webhook dispatch is emitted per moved request.
  - requests outside grace deadline are not moved.

8. Scheduler idempotency with no eligible rows
- Given: no pending_grace rows past deadline.
- When: dispatch_account_deletion_completions runs.
- Then:
  - returns zero dispatched count.
  - no row statuses change.

9. Secret/auth enforcement for internal worker
- Given: missing or invalid Authorization bearer secret.
- When: complete-account-deletion is invoked.
- Then:
  - returns unauthorized.
  - no DB mutations are performed.

10. Re-registration blank-slate guarantee
- Given: completion succeeded for prior principal.
- When: user signs up again with same phone and completes onboarding.
- Then:
  - new principal cannot access prior memberships, dues, announcements, or profile.
  - app experience starts as first-time setup.

### Suggested verification queries/checks

1. Deletion request state
- Validate status, completed_at, failure_reason, report_json in account_deletion_requests.

2. Identity linkage removal
- Validate members.user_id is null for formerly linked rows.

3. Personal field scrubbing
- Validate members email and phone are null and display name is tombstoned.

4. Access token and push surface cleanup
- Validate no rows remain in device_push_tokens for user.

5. Subscription linkage cleanup
- Validate no rows remain in entitlements and mobile_customers for user.

6. Non-relinkability check
- Validate re-registered user has no query path to pre-deletion behavioral rows via user_id linkage.

### Data integrity
1. No personally identifying fields remain where policy says scrub.
2. Retained legal/accounting rows remain valid and non-relinkable.
3. Owner-blocked path behaves deterministically.

### Apple review readiness
1. In-app deletion path is discoverable and not support-gated.
2. User messaging clearly states timing and retention exceptions.
3. Account deletion works for all users/regions, not limited by jurisdiction toggles.

## 12. Rollout strategy

1. Ship schema + backend first behind feature flag.
2. Enable internal QA with short grace period.
3. Validate completion jobs and relink-prevention checks.
4. Enable production with explicit legal copy and analytics.
5. Review Apple submission notes with deletion test account credentials.

## 13. Non-goals for this release

- Immediate physical deletion of auth.users.
- Broad destructive deletion of immutable financial records.

This release focuses on Apple-compliant user outcomes (in-app deletion, clear timing, full completion behavior, blank-slate re-registration) while preserving legal and accounting obligations through anonymized retention where required.
