# Published pages

Registry key pages. Publish a page through Dashboard and use its parent to place it in the navigation tree. Keep previews private and out of sitemap.

## Availability

- Activation setting dashboard_module:pages. Legacy configuration pages.enabled.
- Schema tables pages, page_revisions, page_media_assets, page_revision_media, page_preview_tokens. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).

## Create a page in Dashboard

The create form selects Published for users with both `pages.create` and `pages.publish`. Users may select Draft even when publication is allowed. For direct API callers, `POST /api/admin/pages` accepts optional `status: "draft" | "published"`. Omit it to create a draft as before. Immediate publication uses the normal publication lifecycle and works with zero content sections.

## Resolve and render a page

1. Use GET /api/public/pages/navigation for the nested tree of eligible pages. Each node has title, path and children. Prefix a slash in your website router when appropriate.
2. Send the canonical path from the node in GET /api/public/pages/resolve?path=parent/child. Use lowercase English letters, numbers and internal hyphens in each segment. The API expects no leading slash. Handle an absent or unpublished result as 404.
3. Render the visible sections by their type and version. The [component schema](../../contracts/schemas/published-content-components.schema.json) specifies the data and settings for all 12 types. Resolve numeric media IDs against the response media map. Use the returned URL and apply the visible asset's alt text where supported.
4. Preview links bind a draft revision and expire after 30 minutes or revocation. The preview response is private and no-store. Keep the opaque token out of logs, search indexing and analytics. Keep published retrieval separate from preview routing.
