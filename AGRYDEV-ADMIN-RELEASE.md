# AGRYDEV owner inbox

This is an isolated read-only admin surface. It does not enable registration, deliver email, alter marketing pages, publish drafts, track analytics, or provide editor/reviewer accounts. Website forms, notifications and privacy approvals are separate. The admin artifact is absent in default builds.

## Verification without credentials

- Use Node 22+ and run `npm ci && npm run test:admin && npm run build`. The database suite runs in an embedded local PostgreSQL fixture. It does not test connection to hosted Supabase.
- To verify the visual flow, build locally with a fake key: `VITE_AGRY_ADMIN_ENABLE=1 VITE_AGRY_ADMIN_PUBLISHABLE_KEY=sb_publishable_fixture_abcdefghijklmnopqrst npm run build`. Then use `PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/owner-browser.qa.mjs` with Chrome available. The harness mocks every Supabase request. Never use this synthetic key for deployment.
- Supabase Auth provider references: [TOTP flows](https://supabase.com/docs/guides/auth/auth-mfa/totp), [MFA JWT claims](https://supabase.com/docs/guides/auth/auth-mfa), and [session IDs and revocation](https://supabase.com/docs/guides/auth/sessions).

## Before anything goes live

1. In the isolated AGRYDEV Supabase project `qjfjbfwuvwyholifdaon`, review and verify the pre-existing submissions migration and private-schema permissions. The companion `supabase/pending/202611270003_agry_owner_inbox.sql` requires that schema. Verify managed Auth has user confirmation and ban fields, verified factors and sessions, plus standard JWT `aal`, `amr` and `session_id` claims. Apply companion SQL deliberately; it creates no user and grants no membership. Leaving it under `pending/` means it does not auto-apply.
2. Verify the owner's account identifier directly via the project admin, confirm control of their email, and narrowly grant the `owner` role in `agry_private.admin_memberships` by the confirmed Auth UUID. Do not use self-assigned user metadata. Configure the dedicated project for invite-only users and TOTP. Owner enters password and enrolls their authenticator themselves, sharing neither password nor setup key, QR, recovery information or codes. Plan assisted identity verification before any authenticator reset; there is no self-serve reset here. No credentials are required from the user in chat.
3. Verify the inbox on an approved access-controlled HTTPS location, with a labelled synthetic record that contains no personal information. Verify no anonymous, password-only, non-member, revoked and signed-out access; confirm the real owner can enrol and use an already-verified TOTP on a new session. Verify administration access without assuming the private URL is security. Repeat a signed-out/invalid-token browser check after deployment and remove the labelled fixture via a separately authorised process.
4. Prefer a separate admin host with an edge access restriction and enforce `Content-Security-Policy: frame-ancestors 'none'` and `Cache-Control: no-store` using response headers. The HTML includes a restrictive meta CSP for resources (no third-party scripts, no analytics, remote QR requests, or public-site tracking), but meta cannot set frame-ancestors and GitHub Pages does not provide this repository with header configuration. If using the existing Pages pipeline, enabling the build makes `admin.html` reachable as an auth shell; Postgres and Supabase Auth still enforce access to records. Obtain approval before enabling that build on public Pages.
5. Use only the project’s intended `sb_publishable_…` browser key, never a service-role API key or a secret key, in repository variable `AGRY_ADMIN_PUBLISHABLE_KEY`. The build gate is repository variable `AGRY_ADMIN_ENABLE=1`, only after steps 1–4 pass. The public entry does not include sign-in UI. Turn the variable back off and rebuild to remove the shell. Remove/inactivate membership or revoke Auth sessions to cut data access immediately; taking down the shell alone doesn't revoke API access.

## Access and data

- The password-only eligibility RPC returns just a boolean about the signed-in account; all inbox reads recheck active owner membership, confirmed and non-banned Auth user, AAL2 with TOTP, a live Auth session, and a still-verified TOTP factor.
- Index responses expose only reference, form type, and received time. Detail responses expose only approved input fields and the privacy notice version for one reference. They never expose idempotency/CAPTCHA/mail queue data. No exports, edits, or bulk reads. Pagination is stable and bounded.
- The browser stores no access or refresh tokens across reloads, never persists the QR or submissions, and clears sensitive panels on sign-out or when a read reports lost access. A ten-minute client idle lock is added to server expiry; alternative access paths are still governed by the database checks. Naming the page private does not assert a network-level access restriction.

## Dashboard navigation

After TOTP sign-in, Overview reads up to five newest submissions from the existing owner-gated inbox RPC; there are no all-time counts or synthetic analytics. The complete paginated Inbox and individual submission detail remain read-only. The public site link is the AGRYDEV GitHub Pages URL, not the admin host. Pages & notice, Navigation menu, Programmes & cohorts, Media library, URLs & redirects, and Analytics are planning/read-only views; they do not edit, publish, upload, create redirects, or claim an analytics connection. This upgrade needs no database migration beyond the existing owner inbox SQL and does not enable public form collection.

## Leave the owner's active tab alone
Do not refresh, navigate, sign out, close or otherwise change the owner's
logged-in browser tab while deploying. Verify the public build in a separate
tab and use an isolated test session for authenticated checks. Preserve the
session keys and namespace between deploys unless a separately approved
security incident requires a rotation. When possible retain hashed assets
from the prior release for already-open tabs. An intended idle/expiry lock
still applies and is not a deployment event.

For a release-to-release regression, set `AGRY_QA_NEXT_RELEASE` to the new
packaged fixture and run `tests/owner-sdk-attach-browser.qa.mjs` against the
old one. Test both cookie and same-tab fallback, without a real owner login.
