# Navigation and publication

Use /api/public/pages/navigation for published menus, and /api/public/pages/resolve with the path query for public page resolution. Verify the page module is enabled and that the page is published. The CMS pages route returns data as a tree of title, path and children with siblings sorted by title. Design-specific navigation can choose which eligible paths to render. Use the returned path and hierarchy. Governance and programs have separate deployment-scoped navigation routes.

Private preview is a separate tokenized route. Omit previews from search, navigation, sitemap and shared caches. The Frontend owns its route design and must render a real 404 or maintenance state as applicable.
