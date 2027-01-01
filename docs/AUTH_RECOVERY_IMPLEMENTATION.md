# Authentication and account recovery implementation

The application now supports the complete client-side Supabase Auth recovery
flow without changing existing users or database records.

## Routes and SDK calls

- `/register` calls `signUp` with `emailRedirectTo` set to the production
  `/auth/callback` route, including when registration starts on localhost.
- `/auth/callback` exchanges a PKCE `code` with
  `exchangeCodeForSession()`. It also handles Supabase hash sessions and sends
  recovery links to `/reset-password`.
- `/login` includes a visible **Forgot password?** link.
- `/forgot-password` calls `resetPasswordForEmail()` with the explicit
  production destination `https://footballreforged.netlify.app/reset-password`
  and uses a generic response so
  registered addresses are not enumerated.
- `/reset-password` requires a recovery hash, PKCE code or explicit callback
  handoff, establishes that session before enabling `updateUser({ password })`,
  and never treats an unrelated signed-in session as a recovery session.
- `/reset-password` validates matching passwords and calls `updateUser()`.
- Registration and unconfirmed-login states offer **Resend confirmation email**
  using `auth.resend({ type: "signup" })`.
- Login and registration offer an optional **Remember my email on this device**
  setting. Only the email address is stored in local storage; passwords remain
  in Supabase Auth and browser password managers. **Forget saved email** removes
  the value and supports account switching.
- Duplicate-signup responses remain provider-safe and non-enumerating. When
  Supabase explicitly reports an existing account, the UI offers sign-in and
  password recovery links without creating another profile.
- Google OAuth returns through the production `/auth/callback` route. The
  Supabase provider callback remains
  `https://uvfycracuhucnicfmhbe.supabase.co/auth/v1/callback`; it is not a
  frontend redirect URL. The button is enabled only after the Supabase public
  provider settings report Google enabled. Production is allowed by exact
  origin; localhost requires the explicit `VITE_GOOGLE_AUTH_ORIGIN` dev
  override.

Expired, reused, malformed and rate-limited links produce actionable messages
with a fresh-recovery-link path.
The existing password login, session listener and user IDs are unchanged.

## Required Supabase dashboard configuration

The Supabase project owner must verify these values in Authentication settings
before hosted email tests can pass:

1. Site URL: `https://footballreforged.netlify.app`
2. Additional Redirect URLs:
   `https://footballreforged.netlify.app/auth/callback`
   `https://footballreforged.netlify.app/reset-password`
3. Preview redirect, if preview testing is approved:
   `https://deploy-preview-1--footballreforged.netlify.app/auth/callback`
4. Confirmation and recovery email templates must preserve Supabase's
   `{{ .ConfirmationURL }}` / recovery URL variables.
5. SMTP sender, DNS authentication, delivery logs and rate limits must be
   checked in the Supabase dashboard. No credentials or tokens belong in this
   repository.
6. Google provider configuration must use the Supabase callback above, with
   the production site as an authorised JavaScript origin and the production
   callback in Supabase's redirect allowlist. Verify the OAuth client and
   provider are enabled before testing; this repository cannot prove a real
   Google account login without those owner settings.
7. Automatic identity linking is controlled by Supabase Auth. Keep verified
   email safeguards enabled and verify that an OAuth identity is attached to
   the existing `auth.users` UUID before treating account linking as complete.

The production callback and recovery URLs are fixed to the Football Reforged
origin. A local origin is allowed only when a development build explicitly sets
`VITE_LOCAL_AUTH_REDIRECT=true`; it is never the default. No redirect URL is
accepted from a query parameter, so a malicious `next` URL cannot redirect
the session to another site.

## Evidence boundaries

`tests/account-browser.mjs` exercises signup, duplicate/error handling, resend,
login errors, recovery request, password update, session/logout and follow UI
with intercepted Auth responses. This is deterministic browser evidence, not a
real email-delivery or hosted RLS test.

Real confirmation delivery, expired-link behaviour, SMTP acceptance, refresh
restoration, two-account isolation and Supabase Auth logs still require a
provider-backed test using disposable owner-approved accounts. Existing users
and records were not touched.
