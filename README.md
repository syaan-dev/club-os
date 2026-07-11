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

6. Set required function secret (run from repo root):
	`npx supabase secrets set PUSH_WEBHOOK_SECRET=<strong-random-secret> --project-ref <prod-project-ref>`

7. Verify migrations and function deployment (run from repo root):
	`npx supabase migration list --linked`
	`npx supabase functions list --project-ref <prod-project-ref>`

### Notes

- Do not run remote reset commands on production.
- Keep production secrets separate from local/staging.
- `send-push` is intentionally deployed with `--no-verify-jwt`; other functions should keep JWT verification enabled.

## Phase 1 Coverage

The first migration set includes:

- Clubs and member roles
- Invite links and membership states
- Dues plans/cycles/member dues
- Manual income/expense ledger
- Audit events
- RLS baseline policies for club-scoped isolation
