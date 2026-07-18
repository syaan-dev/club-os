# Club OS

Initial Phase 1 scaffold for Club OS.

## Project Structure

- `apps/mobile` - React Native (Expo) app workspace.
- `supabase` - database migrations, RLS policies, and seed data.
- `functions` - Node.js serverless functions for integrations/workers.

## First Setup

1. Install Supabase CLI.
2. Initialize local Supabase if needed: `supabase init`.
3. Start local services: `supabase start`.
4. Apply migrations: `supabase db reset` (or `supabase migration up`).
5. Load sample data: `supabase db reset` will apply `supabase/seed.sql` automatically.

## Production Setup (Hosted Supabase)

Run all commands from the repository root (`club-os`) unless noted.

1. Login and link your production project (run from repo root):
	`npx supabase login`
	`npx supabase link --project-ref <prod-project-ref>`

2. Review pending migrations first (run from repo root):
	`npx supabase db push --linked --dry-run`

3. Apply migrations to production (run from repo root):
	`npx supabase db push --linked`

4. Deploy all Edge Functions (run from repo root):
	`npx supabase functions deploy --project-ref <prod-project-ref>`

5. Re-deploy `send-push` with JWT verification disabled (run from repo root):
	`npx supabase functions deploy send-push --no-verify-jwt --project-ref <prod-project-ref>`

6. Deploy Phase C completion worker with JWT verification disabled (run from repo root):
	`npx supabase functions deploy complete-account-deletion --no-verify-jwt --project-ref <prod-project-ref>`

7. Set required function secrets (run from repo root):
	`npx supabase secrets set PUSH_WEBHOOK_SECRET=<strong-random-secret> --project-ref <prod-project-ref>`
	`npx supabase secrets set ACCOUNT_DELETION_WEBHOOK_SECRET=<strong-random-secret> --project-ref <prod-project-ref>`

8. Ensure required Vault secrets exist for DB-triggered dispatchers (run in Supabase SQL editor for production project):
	`select vault.create_secret('https://<prod-project-ref>.supabase.co', 'edge_url');`
	`select vault.create_secret('<same-secret-as-ACCOUNT_DELETION_WEBHOOK_SECRET>', 'account_deletion_webhook_secret');`

9. Verify migrations and function deployment (run from repo root):
	`npx supabase migration list --linked`
	`npx supabase functions list --project-ref <prod-project-ref>`

10. Verify scheduler is active (run in Supabase SQL editor for production project):
	`select jobname, schedule, active from cron.job where jobname = 'dispatch-account-deletion-completions';`

### Notes

- Do not run remote reset commands on production.
- Keep production secrets separate from local/staging.
- `send-push` and `complete-account-deletion` are intentionally deployed with `--no-verify-jwt`; shared secrets are the auth gate.
- The scheduler reads `edge_url` and `account_deletion_webhook_secret` from Supabase Vault (`vault.decrypted_secrets`).

## Phase 1 Coverage

The first migration set includes:

- Clubs and member roles
- Invite links and membership states
- Dues plans/cycles/member dues
- Manual income/expense ledger
- Audit events
- RLS baseline policies for club-scoped isolation
