# Existing-page live editor

In the owner workspace choose Pages & notice → Live page editor, or use Edit this page in the private website toolbar. Home & Ecosystem, Camps, Summit, and Corporate & ESD open with their real page structure. The preview is the same React page renderer, with a separate sandboxed frame and no form submission, network access, or public exposure of draft text. Desktop and phone previews are provided.

Drag native sections/presets or use the reorder controls. Native features are kept and cannot be deleted. The options are Text section, Two columns, Callout and Checklist. Supported native copy fields preview as typed, and have separate Save section copy and Publish saved copy actions. Other native sections can be moved, but not all of their individual interactive settings are editable. The global contact area, navigation and footer remain unchanged. Existing raw HTML/CSS drafts remain private.

Save page layout keeps the draft private. Publish saved layout updates only that page's layout. Restore original layout reverts the layout while keeping the editor draft. No featured stories, test copy or layout changes are seeded by migration 012. Existing CMS and forms stay unchanged.

Gate settings: AGRY_OWNER_ASSEMBLY_ENABLE on the admin Pages Worker, VITE_AGRY_OWNER_ASSEMBLY_ENABLE in the admin package, and VITE_AGRY_PUBLIC_ASSEMBLY_ENABLE plus the existing dedicated public CMS key in the public GitHub build. Preserve the admin session keys. Verify in a separate tab and never reload the owner's open tab as part of deployment.
