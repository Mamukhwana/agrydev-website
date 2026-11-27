# Private visual layout editor

Pages & notice keeps the existing section editor and adds a Visual builder. The draft is tied to one of four pages and does not render on the public site. An empty layout can be composed from scratch or seeded with the existing editable section copy. Importing copy does not import live forms, interactive components, images or links. Save is revision-checked.

The custom HTML / CSS preview is a sandboxed document with no same-origin privilege. Its only executable script is a hash-pinned renderer. User HTML is allowlist-sanitised, CSS stays in that frame, and third-party resource requests are blocked. User JavaScript is never evaluated. The endpoint serves a static renderer, not saved drafts.

Release order: verify the dedicated AGRYDEV Supabase project and apply pending migration 009; set AGRY_OWNER_LAYOUT_ENABLE to 1 on the owner Pages runtime; build and package with VITE_AGRY_OWNER_LAYOUT_ENABLE=1 along with the existing Media, content and SDK settings; upload the dedicated owner archive including builder-preview.html. Do not put the renderer in the public GitHub Pages artifact. The feature can be disabled by redeploying the last owner package and removing the Worker flag. Leave draft rows in place on rollback.

The Media library distinguishes private uploads from the five photos already bundled with the public website. Existing website photos are displayed read-only; no asset is copied to a private upload or removed from the public site.
