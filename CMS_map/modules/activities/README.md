# Activities

Registry key activities. Manage activity articles and sections. Use the activities stream list and slug detail, subject to both article and activity visibility.

See the [news workflow](../../workflows/news.md).

## Availability

- Activation setting dashboard_module:activities. Legacy configuration none declared.
- Schema tables articles, article_media. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
