# Club OS Mobile Production Runbook (Android First, iOS Next)

Status: operator runbook for first production launch with Expo/EAS + Supabase + Twilio.
Scope: mobile app in apps/mobile and backend services in supabase.

## 1. Release strategy

Use this launch order:

1. Android internal testing
2. Android production rollout (small percentage, then ramp)
3. iOS TestFlight
4. iOS App Store release

Why: Google Play review and rollout controls are usually faster to iterate on than Apple review, which helps de-risk OTP, push, and policy-link behavior first.

## 2. Environment model (must-have)

Keep at least two Supabase projects:

- staging: pre-prod validation, test phone numbers, non-production Twilio sender
- production: real users and real OTP traffic

Keep separate credentials for each environment:

- Supabase project URL + anon key
- Supabase service role key
- Twilio account/token/message service SID
- Expo/EAS credentials and store credentials
- PUSH_WEBHOOK_SECRET for send-push edge function

Never reuse staging secrets in production.

## 3. Critical security actions before launch

1. Rotate SUPABASE_SERVICE_ROLE_KEY now if it was ever copied into code/comments, logs, or chat.
2. Move all secret values to secret managers (EAS secrets, Supabase secrets/vault, CI secrets).
3. Keep only public values in client config (EXPO_PUBLIC_* is public by design).

## 4. One-time production account setup

### 4.1 Expo / EAS

1. Use one dedicated Expo org/account that will own production permanently.
2. Ensure project is linked and projectId is stable in app config.
3. Confirm bundle identifiers/package names are final:
   - Android package: com.syaan.clubos
   - iOS bundle id: com.syaan.clubos

### 4.2 Google Play

1. Create Play Console app.
2. Complete app content forms (privacy policy URL, data safety, contact details).
3. Prepare internal testing track first.

### 4.3 Apple Developer + App Store Connect

1. Enroll paid Apple Developer account.
2. Create app record in App Store Connect with bundle id com.syaan.clubos.
3. Configure TestFlight groups before first iOS submit.

### 4.4 Supabase

1. Create production Supabase project.
2. Apply schema migrations from supabase/migrations using controlled deployment.
3. Deploy required edge functions from supabase/functions.

### 4.5 Twilio

1. Create production Messaging Service SID.
2. Restrict geographies and sender capabilities to intended markets.
3. Set fraud controls and spend alerts in Twilio Console.

## 5. Supabase production setup (backend hardening)

### 5.1 Apply migrations safely

From repo root:

```bash
supabase link --project-ref <prod-project-ref>
supabase db push
```

Best practices:

- Run on staging first, then production
- Keep migration files append-only
- Never edit old applied migrations

### 5.2 Auth + Twilio (OTP)

In hosted Supabase project settings (Auth), configure SMS provider using production Twilio values.

Important checks:

- Do not use auth.sms.test_otp in production
- Keep OTP rate limits conservative
- Keep signup/sign-in abuse controls enabled

Your local config file supabase/config.toml is for local/staging workflows; production values should be managed in hosted project settings and secrets.

### 5.3 Edge function deployment and secrets

Deploy functions:

```bash
cd functions
npx supabase functions deploy send-push --no-verify-jwt
```

Set function secret:

```bash
npx supabase secrets set PUSH_WEBHOOK_SECRET='<strong-random-secret>'
```

For DB dispatch trigger integration (as documented in supabase/functions/send-push/README.md), ensure Supabase Vault has:

- edge_url
- push_webhook_secret

### 5.4 Storage for legal pages

Upload policy pages with content type text/html; charset=utf-8 so browsers render HTML.
Use scripts/upload-policy.mjs with environment variables (not inline secrets).

After upload, verify these URLs open as rendered pages (not raw HTML):

- terms URL
- privacy URL

## 6. Expo/EAS production setup

### 6.1 Environment variables and secrets

Current eas.json contains EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in build profiles.
This is acceptable because EXPO_PUBLIC_* values are public.

For sensitive values:

- store in EAS secret store
- inject at build time via secret env vars
- never commit secrets to git

### 6.2 Push credentials

Android (required):

1. Firebase project for production app
2. Upload FCM v1 credentials via EAS credentials
3. Provide correct google-services.json through GOOGLE_SERVICES_JSON secret file path in app.config.js

iOS:

1. APNs key configured via EAS credentials
2. Apple developer team permissions verified

Note: Expo Go is not production-equivalent for push. Validate push on EAS development/preview/production builds on real devices.

## 7. Android-first release steps (production)

### 7.1 Preflight

From apps/mobile:

```bash
npm install
npm run test
```

Manual checks on real Android devices:

- OTP send/verify via Twilio-backed Supabase Auth
- onboarding consent and policy links open correctly
- push registration and delivery for at least one event flow
- critical role/dues flows

### 7.2 Build Android AAB

From apps/mobile:

```bash
npm run build:android
```

This maps to EAS production profile with Android app-bundle output.

### 7.3 Submit Android

From apps/mobile:

```bash
npm run submit:android
```

In Play Console:

1. Start with internal testing or closed testing
2. Move to production with staged rollout (for example 5% -> 20% -> 50% -> 100%)
3. Monitor crash rate, OTP success rate, and push delivery before each ramp

## 8. iOS release steps (after Android stabilizes)

### 8.1 iOS build profile

Add or verify production iOS build config in apps/mobile/eas.json (if missing).
Then build:

```bash
cd apps/mobile
npx eas build --platform ios --profile production
```

### 8.2 Submit to App Store Connect

```bash
cd apps/mobile
npx eas submit --platform ios --profile production
```

### 8.3 TestFlight gate before full release

1. Validate OTP, onboarding, policy links, and push on real iPhones
2. Complete App Privacy metadata in App Store Connect
3. Release in phases after TestFlight confidence

## 9. Observability and operations

Track these from day 1:

- OTP funnel: request -> delivery -> verify success rate
- Push funnel: token registration -> send -> receipt/error
- Auth and edge function errors in Supabase logs
- Store crash and ANR metrics

Add alerting thresholds:

- OTP verify success drops below threshold
- send-push error spikes
- sudden auth/sign-in failure increases

## 10. CI/CD recommendations

1. Protect main branch with required tests.
2. Auto-apply migrations to staging on merge; production on approved release.
3. Keep store submission manual until release process matures.
4. Tag releases and keep a rollback note per release.

## 11. Production readiness checklist

- [ ] Production Supabase project created and linked
- [ ] Migrations applied to production
- [ ] Edge functions deployed
- [ ] PUSH_WEBHOOK_SECRET set and vault values configured
- [ ] Twilio production messaging configured
- [ ] test_otp not used in production
- [ ] Terms and Privacy URLs public and rendering as HTML
- [ ] apps/mobile/src/legal/policies.ts points to production legal URLs
- [ ] Android push works on production build
- [ ] iOS push works on TestFlight build
- [ ] Play/App Store policy metadata completed
- [ ] Secret rotation and storage policy verified

## 12. Repo files to use while operating this runbook

- apps/mobile/eas.json
- apps/mobile/app.config.js
- apps/mobile/src/legal/policies.ts
- supabase/config.toml
- supabase/.env.example
- supabase/functions/send-push/README.md
- scripts/upload-policy.mjs
