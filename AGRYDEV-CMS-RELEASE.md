# Live section editing and pages/journal release

This change adds editing entry points in the signed-in owner website view. The public frame may report only its current known page or entry; the outer admin shell checks the public origin and exact frame before showing Edit this page. Manager access is unchanged: existing owner MFA is required to write and release. Opening or saving an edit never publishes.

- Existing website: 8 sections can be previewed, then published explicitly. Restore original copy removes the published override but keeps the draft.
- New pages and posts: use Pages & notice → Pages and blog. The owner creates a private draft with an immutable slug, previews a restricted Markdown subset, then explicitly publishes, unpublishes or restores a previous snapshot. Draft and failed/conflicting writes never appear publicly.
- Visual builder's HTML/CSS remains private; it is not a way to inject arbitrary code into the public website.

## Release checklist

1. Pass Node and local Chrome tests against synthetic data. Migration 009 is already required by the deployed visual layout editor. Test migrations 010 and 011 before running them on the dedicated AGRYDEV project. Do not apply them to billing or another company's database.
2. Verify no anonymous reads of draft tables and no public listings until explicit publication. Enable AGRY_OWNER_CMS_ENABLE and AGRY_PUBLIC_CMS_ENABLE only on the designated owner Pages service and deploy admin with VITE_AGRY_OWNER_CMS_ENABLE=1.
3. Publish only the public website changes to GitHub Pages with VITE_AGRY_PUBLIC_CMS_ENABLE=1 and a dedicated public AGRYDEV key in VITE_AGRY_PUBLIC_CMS_PUBLISHABLE_KEY, keeping live form flags/settings unchanged. Once the frontend and public API are both confirmed, verify the route and the owner toolbar. Do not publish test entries on production.
The browser uses only anonymous Supabase RPCs for published reads. The Cloudflare public relay is an alternative and is not required when the key is configured.

4. New content detail URLs use the current GitHub project path with `?page=slug` or `?post=slug`. The public content navigation includes `?pages=1` and `?blog=1`. These are client-rendered URLs; dedicated server-rendered routes and a dynamic sitemap are a separate improvement for the final domain.

Rollback with both CMS Cloudflare flags off and previous owner deployment; also revert just the public CMS frontend commit. Published data is retained privately when disabled; nothing needs to be deleted.
