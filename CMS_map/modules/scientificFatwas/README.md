# Scientific Fatwas

Registry key scientificFatwas. Read published fatwas by slug and options separately. The scientific question form and legacy fatwas submission have distinct validation.

See the [applications workflow](../../workflows/applications.md).

## Availability

- Activation setting dashboard_module:scientificFatwas. Legacy configuration none declared.
- Schema tables scientific_fatwa_items, scientific_fatwa_categories. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes scientific_fatwas. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
