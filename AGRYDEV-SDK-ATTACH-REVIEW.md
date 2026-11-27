# AGRYDEV SDK-to-short-session bridge

This short-session flow is independent of the 30-day candidate; no D1 binding,
refresh-token persistence or password/TOTP handling is added to the Worker.

Keep the known-good Supabase SDK password + verified TOTP flow, using its
existing memory-only settings. The tab proves the existing protected owner
RPC before passing only the AAL2 access JWT to the same-origin
`POST /__owner-api/attach`. The server authorizes through the same protected
owner RPC and never trusts decoded claims alone. It sets only the short
encrypted `__Host-` Secure/HttpOnly/SameSite=Strict browser session cookie,
which expires at the earlier of 20 minutes and its provider JWT. The cookie is not readable by browser JavaScript. The optional same-tab fallback described below persists only encrypted, short-lived proof.

On refresh, the app revalidates through the cookie RPC and mounts the
workspace without the browser SDK if allowed. On Worker failure or absence,
it uses the existing SDK login/MFA and keeps a successfully verified tab
usable. When the SDK holds the session it calls provider sign-out directly
as well as clearing/revoking the Worker session; a restored tab signs out
through the Worker only. The gateway never accepts browser passwords, OTPs,
or refresh tokens in attach mode. No server redirect on dashboard GET in
attach mode: only authenticated content is gated; the static app shell can
check the session and use separate `/login/` and `/dashboard/` routes.

## Candidate package

    VITE_AGRY_ADMIN_ENABLE=1 VITE_AGRY_ADMIN_SDK_ATTACH=1 \
      VITE_AGRY_ADMIN_PUBLISHABLE_KEY=sb_publishable_… npm run build
    node scripts/package-owner-session.mjs /path/to/new/owner-candidate
    node --test tests/owner-sdk-attach.test.mjs tests/owner-session.test.mjs

The owner-host runtime uses:
- `AGRY_OWNER_SESSION_MODE=sdk-attach` (preserve shell/provider CSP fallback
  even if the Worker API is disabled).
- `AGRY_OWNER_SESSION_ENABLE=1` to enable gateway API. Set to 0 for immediate
  SDK fallback without changing CSP or paths.
- `AGRY_OWNER_SESSION_KEY` distinct 32-byte unpadded base64url Worker secret.
- `AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY` dedicated publishable key, never
  service role. Owner authentication, MFA and the protected inbox RPC are
  unchanged; no database migration in this bridge.

Do not deploy a cookie-only Worker with an SDK-compatible UI. The owner
host's runtime CSP must allow this specific existing Supabase project and
same-origin calls. Prior dashboard artifact/deployment is the rollback.
The owner must enter their own password/TOTP directly; logs, HAR, console
and chat must not collect their token or credentials. Verify the live
owner route and full refresh only when authorised; mocked browser tests are
not proof of hosted provider or Pages configuration.

## Browser QA

Run against the packaged candidate with the fake build publishable key
`sb_publishable_fixture_abcdefghijklmnopqrst`. Use only cached tooling
and installed Chrome:

    PLAYWRIGHT_MODULE=/cached/playwright-core/index.mjs node tests/owner-sdk-attach-browser.qa.mjs /path/to/new/owner-candidate
    PLAYWRIGHT_MODULE=/cached/playwright-core/index.mjs AGRY_ATTACH_WORKER_OFF=1 node tests/owner-sdk-attach-browser.qa.mjs /path/to/new/owner-candidate

The harness maps only an ephemeral loopback owner host, mocks the provider
locally, and never signs in to the live project or uses the existing browser
profile. The test verifies genuine browser cookie attributes and the real
SDK's restore/fallback network behavior.

## Tab reload fallback

If the cookie gateway does not restore an owner session, the signed-in tab can
reuse the already-verified access token after reload for up to ten minutes from
MFA, or until the provider token expires, whichever is sooner. The tab stores
AES-GCM ciphertext only, with a non-extractable Web Crypto key kept in IndexedDB.
No password, MFA code or refresh token is stored, and localStorage is unused.
A restored tab must pass the same live owner RPC before revealing the dashboard;
a revoked role/session, expired proof or invalid proof cannot restore access.
Signing out removes the tab record and requests ordinary provider revocation.
This fallback does not renew tokens, is not the 30-day trust feature, and does
not promise protection against malicious same-origin JavaScript or extensions.

## Admin navigation

An authenticated visit to the separate login URL revalidates the session and
replaces that URL with the dashboard. The signed-in workspace also links to
`/site/`, a private website view with a Dashboard / Sign out bar. Its frame
loads only the existing public GitHub Pages site, on its own origin. The
public site receives no owner credentials or owner identity. Signed-out
requests never render the bar and go to the regular public site. The regular
GitHub Pages URL remains unmodified; revisit a native toolbar on that URL
after the public and admin hosts have been consolidated under the final domain.
