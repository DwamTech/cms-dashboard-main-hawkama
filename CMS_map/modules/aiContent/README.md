# Dashboard AI content

Registry key aiContent. Editorial administration with provider prerequisites. Frontends consume published editorial content.

## Availability

- Activation setting dashboard_module:aiContent. Legacy configuration ai_content.enabled.
- Schema tables ai_content_requests. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies ai_content.provider.key, ai_content.provider.model.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
