Media-only candidate on owner-session base 9591852. The root merge owns production and conflict resolution with the content editor.

Apply media-hybrid-9591852.patch to the three base files, then copy module files, CSS, migration and the available synthetic tests. Use git apply --check before applying. No live credential appears in this deliverable. Modes for Media are separately enabled by Worker AGRY_OWNER_MEDIA_ENABLE=1, UI VITE_AGRY_OWNER_MEDIA_ENABLE=1, and explicit AGRY_OWNER_MEDIA_STORAGE=supabase-inline. Setting AGRY_OWNER_MEDIA_BEARER_ENABLE=1 enables same-origin Media-only owner JWT recovery in SDK-attach mode. Existing cookie has precedence. To avoid ambiguity requests with both a valid cookie and a Bearer header are denied; the browser retry explicitly omits cookies. Only retry after explicit pre-handler owner_cookie_missing; not after auth denial, timeout, or any potentially completed write. The pinned provider validates the signed access token and each Media RPC rechecks current AAL2 and owner controls. Other routes remain cookie-only exactly as before.

Build the opted-in SDK attach asset and package via the existing script, then bundle to out/_worker.js with the same esbuild command from the previous review, because the Worker has a module import. Review staging app no-store/CSP and public build artifact separation. Unit and isolated browser fixtures are synthetic.

Example CPU-only test commands on the worktree after building/bundling the candidate in out:
  node --test tests/owner-session.test.mjs tests/owner-sdk-attach.test.mjs tests/owner-media.test.mjs tests/media-review/hybrid-gateway.test.mjs
  PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/media-review/hybrid-browser.qa.mjs out
  AGRY_MEDIA_NO_COOKIE=1 PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/media-review/hybrid-browser.qa.mjs out
