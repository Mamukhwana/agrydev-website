# AGRYDEV owner content pilot
Rebased locally onto the shipped hybrid owner workspace and same-tab
reload fix `9591852` (includes `d7c9a28`). The content patch is separable. No public JSX,
images, theme, routes, GitHub workflow or production directory was changed.

## What the owner can actually save
Pages & notice → Page content drafts exposes two named sections per page on
Home, Camps, Summit and Corporate. Editable fields are plain text; sections
without an existing body/route cannot acquire one. The Home hero secondary
link has a bounded display label and a choice among the four known site routes,
not an arbitrary URL. The form's live section preview is private, not a full
public-page preview. Existing photos, layout/typography, programme cards,
announcements and modal buttons are not configurable through this pilot.

Reading/saving require verified existing owner AAL2, active membership, a live
session and verified TOTP through the same database guard as the owner inbox.
No public client sees the tables or database payloads. Both Worker and SQL
whitelist fields and validate text/route values. Updates take a section-scoped
row lock and compare expected revision before commit; an outdated write returns
409 and retains local text until the owner deliberately discards/reloads. A
receipt is accepted only if its content, revision and scope match the submitted
operation. A failed/ambiguous save must reload before retry.

## Explicit release boundary
Only a saved changed revision can be reviewed, and it takes a distinct
confirmation action to prepare an immutable snapshot. Preparation is disabled
by default at the Worker and by a separate protected DB flag. A later human
release step must review the snapshot against the target GitHub revision and
apply it to the existing markup, then verify before publishing separately.
No runtime overlay, publish bot, source overwrite, or live site update is
included. The current published site's source, route hashes and public bundles
are unchanged. Do not use this as a media, announcements or arbitrary-page
builder.

## Configuration and synthetic review
Build with the existing approved hybrid owner variables and the optional
`VITE_AGRY_OWNER_CONTENT_ENABLE=1`. The editor uses only the verified existing
Workspace client. Immediately after SDK login it uses the active Supabase SDK;
after reload it uses the existing cookie transport if available, or the
existing restored encrypted-tab proof client if the Worker is unavailable.
There is no new login, token storage, host, or write fallback. Content
RPCs are directly available only to AAL2 owners after installing the pending
SQL. The cookie Worker additionally gates same-origin endpoints
`POST /__owner-api/content-{read,save,prepare}` behind
`AGRY_OWNER_CONTENT_ENABLE=1`; do not enable a build which needs this
transport unless that flag is intentionally configured too.
Keep `VITE_AGRY_OWNER_CONTENT_RELEASE_ENABLE` and
`AGRY_OWNER_CONTENT_RELEASE_ENABLE` unset/off, and the SQL review setting
disabled. Release preparation is only shown in cookie mode with all explicit
gates, not direct/restore mode.
No flags, tables or secrets were changed on the actual project. Apply the
pending migration only after separate approval, seeded baseline reconciliation
against the exact intended public revision, an independently checked owner
role and a rollout/rollback plan.

Local `node --test tests/owner-content.test.mjs` executes all SQL against
disposable in-process PGlite with actual inbox MFA enforcement. Opt-in
`AGRY_QA_CONTENT=1` in `tests/owner-sdk-attach-browser.qa.mjs` uses test-only TLS
loopback and existing Chrome with a temporary synthetic provider/PGlite.
All browser traffic is restricted to loopback; no real identity or public
server is contacted. PGlite is single-session here: this tests stale revision
and atomic operations, not hosted multi-session capacity.

Verified: four local test suites passed, including the real same-origin Worker
HTTP handler with a synthetic cookie and real in-process PostgreSQL for both
draft write and immutable review. Browser status is separate. Existing
website, credits, photo and font build artifacts compared byte-for-byte equal.

Browser verification passed on the final editor: isolated Chrome at 320 px
and 1280 px, actual local cookie sign-in and MFA, all four page selectors,
preview escaping and markup refusal, persisted save and reload, explicit
prepared revision, stale-write conflict with preserved text, safe reload,
and sign-out. The fixture route uses real Worker logic and in-process
PostgreSQL, with no external requests or public-site writes. This constitutes
local integration proof only, not production availability.

### Hybrid integration evidence (exact 9591852 base)
The local SDK/MFA Chrome fixture passed twice, with the Worker on and with it
forced off, using a disposable database. Both confirmed initial SDK draft
save, retained entry after reload, a second persisted save on the correct
restored lane, stale-revision conflict without overwriting unsaved local
text, and existing sign-out/proof clearing. Worker-on used only the
same-origin cookie API for content after reload; worker-off used only the
existing encrypted-tab proof's Supabase RPC client. Release remained off and
the review table stayed empty, even though the test activated its DB setting.
Seven unit/SQL/gateway/hybrid suites passed. A clean build from immutable
9591852 with the same hybrid settings compared equal for all 13 public
artifacts, including HTML, CSS, JS, fonts and photos. No external request,
live identity, public publish or runtime auth change occurred.
