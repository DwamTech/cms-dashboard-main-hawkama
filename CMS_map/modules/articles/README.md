# News and issues

Registry key articles. Use dedicated site-articles home, list and slug detail. Publish under the news type. The generic articles API serves other enabled article types.

See the [news workflow](../../workflows/news.md).

The site-articles home, list, detail and related cards expose `date_label` as a Gregorian `YYYY-MM-DD` date. A valid stored Gregorian date takes priority, with the publication or creation timestamp as a fallback. The generic articles contract retains the legacy Hijri field for existing clients.

Legacy issue listing and numeric detail return issues whose published status and publication date permit public reading. A hidden issue returns 404 to anonymous readers. An active Administrator or Developer can preview all issues. An active author can preview their own. Keep preview sessions and responses private and honor no-store.

New legacy-issue covers and PDFs use publication-media URLs. A published owner permits anonymous delivery. Active Administrators, Developers and the owning author may preview restricted issues through the authenticated route. The media response uses private no-store, and unpublishing removes subsequent anonymous access to protected bytes.

Historical published static URLs are preserved. A reviewed restricted path can be moved using the local classification/apply workflow. Ambiguous ownership and mixed public/restricted references must be resolved before a private guarantee can be made. Issue editing returns 409 if unpublishing, deleting or replacing would leave an unclassified public file behind.

## Availability

- Activation setting dashboard_module:articles. Legacy configuration none declared.
- Schema tables articles, article_media. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes articles. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
