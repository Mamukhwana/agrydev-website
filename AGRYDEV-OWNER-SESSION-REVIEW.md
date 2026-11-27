# AGRYDEV owner session candidate

This is an isolated source/build candidate. No deployment and no hosted changes
or credentials were used. Keep the previous Pages deployment available to roll
back. Default Vite build and existing explicit legacy owner build still work;
only explicitly enabling cookie mode opts into this change.

## What this candidate changes

- A server-sealed browser-session cookie lets a verified owner refresh or open
  another tab without repeating password/TOTP. It is `__Host-agry_owner_v1`;
  Secure, HttpOnly, SameSite=Strict, no Domain and no persistent Max-Age.
  It has a fixed **20-minute server maximum after MFA**, or earlier provider
  JWT expiry, and the existing active-tab ten-minute idle lock. Pending MFA
  is capped at five minutes. This does **not** retain trust for 30 days.
- The cookie contains exclusively a short-lived access assertion encrypted
  with WebCrypto AES-256-GCM; no provider refresh token is retained at all.
  Password/TOTP are submitted transiently to the same-origin server, not
  persisted. No tokens appear in browser JavaScript/storage, URL or JSON.
  A TOTP setup key is shown only at explicit enrolment, as before.
- The worker uses only the dedicated Supabase publishable key plus the
  user's server-side JWT. Every restored AAL2 session and every inbox
  read still invokes an owner RPC, which checks current owner
  membership, active verified TOTP, user and session. Changing the cookie
  key invalidates all candidate sessions. No database migration or
  service-role permission belongs in this session step. The optional metrics
  action whitelists the separately approved `agry_owner_overview_metrics` RPC,
  accepts only a numeric 7/30/90-day window and projects aggregate totals and
  dated counts only. It needs the separate owner metrics migration, never
  raw records or a substitute calculation.
- Login is `/login/`, workspace is `/dashboard/` and the bare admin host
  redirects to the existing public website. The worker handles only
  `/__owner-api/` for owner operations, and blocks direct dashboard
  navigation without a verified session cookie. A stale cookie is
  rechecked by the app before displaying anything private. The API and
  shell emit no-store, noindex, no-frame and no-referrer.
- Normal sign-out revokes the provider session and clears the browser
  cookie. If upstream revocation fails, the edge still expires its cookie
  and says remote revocation wasn't confirmed. If the browser can't reach
  the worker at all, it clears the displayed workspace but cannot remove
  an HttpOnly cookie remotely. No "signed out everywhere" promise.

## Build/package without credentials

From the candidate source, using the existing cached dependencies:

    node --test tests/owner-session.test.mjs
    npm run test:admin
    VITE_AGRY_ADMIN_ENABLE=1 VITE_AGRY_ADMIN_COOKIE_SESSION=1 npm run build
    node scripts/package-owner-session.mjs /path/to/new/owner-session-candidate
    PLAYWRIGHT_MODULE=/path/to/cached/playwright-core/index.mjs \
      node tests/owner-session-browser.qa.mjs /path/to/new/owner-session-candidate

The packaging script copies `_worker.js`, split route HTML and immutable,
absolute-path assets only. The real-browser harness uses an isolated HTTPS
loopback port with a one-run pinned certificate and fake upstream provider.
It checks redirect before login, pending MFA refresh, verified dashboard
reload, browser cookie flags/JS inaccessibility, second tab restore and
sign-out. It never reaches Cloudflare/Supabase or a real staff account.

## Before rollout (owner-host project only)

1. Save the currently deployed static artifact and Pages deployment ID.
2. Add these Worker variables on the **AGRYDEV owner inbox** Pages project
   only. Leave the switch off until the candidate bundle is ready:
   - `AGRY_OWNER_SESSION_ENABLE=1`: runtime switch, not a secret.
   - `AGRY_OWNER_SESSION_KEY`: new 32 random bytes encoded as unpadded
     base64url; Worker **secret binding**, never commit or put in Vite/chat.
   - `AGRY_OWNER_SUPABASE_PUBLISHABLE_KEY`: this dedicated project's
     `sb_publishable_…` value; server binding, not a service role or secret API key.
3. Verify an approved non-production deployment really executes the advanced
   mode Worker and honors its bindings/headers. Direct Upload/Pages behavior
   here is a deployment validation step; local mock is not hosted proof.
   Confirm the actual provider response has the expected session/MFA claims
   and its protected RPC rechecks owner, factor and current session. Verify
   inactive owner and stale-session rejection. Then have the owner enter their
   password and TOTP directly and check reload without sharing credentials.
4. Roll back by disabling the Worker switch and restoring/redeploying the
   previous Pages deployment. Do not use switch-off alone as a rollback:
   the new UI intentionally has no insecure fallback. Rotate/remove the
   new cookie-sealing key to invalidate candidate cookies, and if needed
   revoke the associated owner Auth sessions through authorized Auth admin
   tools. The previous site/public forms/database SQL are unchanged.

## Separate 30-day trusted-device design (not implemented)

Use an opaque per-device cookie whose random selector/proof is mapped to a
server-only durable registry. Do not extend JWT expiry or keep provider
refresh tokens in an encrypted stateless browser cookie. Provider refresh
tokens rotate, so parallel reloads or a request retried after a lost response
can invalidate the chain. Use a dedicated **per-device serialization** point,
e.g. a private PostgreSQL session table with lease/version compare-and-swap
through a narrowly scoped runtime identity, or a per-session Durable Object
in front of an encrypted store. Neither backing binding or dedicated identity
is configured by this candidate; no assumption is made that hosting is free.

Minimum registry state: keyed digest of proof plus opaque selector, owner
UUID and verified factor/session IDs, sealed access and refresh values,
verified timestamp, absolute expiry (never more than 30 days from explicit
opt-in after MFA), idle expiry if approved, revision, lease/idempotency
receipt, and revoked timestamp. No raw proof/token logging or forwarding.
The browser only receives the opaque HttpOnly/Secure/Strict cookie;
regular reads continue to carry only the owner's current AAL2 JWT.

Refresh flow: atomically check expiry/revocation and take a unique bounded
lease; one holder redeems the provider refresh. Verify owner/AAL2/factor and
current provider session before saving rotated credentials using revision
compare-and-swap. Competing requests wait briefly/re-read the new revision,
never refresh the same predecessor concurrently. If a provider result
cannot be recovered safely (e.g. committed-but-unacknowledged rotation),
revoke that device and ask for MFA; do not blindly retry. Revoke locally
first on sign-out, then request provider session revocation. Expose a list
of trusted devices and revoke control before launch. Purge expired/revoked
rows and define backup/key-rotation rollout, audit minimization and incident
response.

Release tests must include two independent execution contexts, parallel
refreshes, expired lease, lost provider response/commit, forced key
rotation, signed-out cookie replay, removed owner/TOTP, disabled provider
session, 30-day hard cutoff and ordinary non-opt-in session behavior.
