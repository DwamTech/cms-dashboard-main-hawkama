# Programs and publications

Registry key programs. Use content section navigation or slug detail. The route accepts programs and publications as sections. Specialized deployment and publication gates apply.

## Availability

- Activation setting dashboard_module:programs. Legacy configuration none declared.
- Schema tables books, section_pages. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

Dashboard starts new program and publication pages as Published. Slider uploads also publish by default. Send `is_published=0` with a slider upload to save it as a draft and manage it through the same slider controls.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
