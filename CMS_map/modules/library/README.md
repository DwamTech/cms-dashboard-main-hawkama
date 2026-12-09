# Books and scientific library

Registry key library. Books and scientific-library provide distinct public presentation and taxonomy. Publish before exposing links and use the supplied read/download URLs.

See the [science workflow](../../workflows/science.md).

## Availability

- Activation setting dashboard_module:library. Legacy configuration none declared.
- Schema tables books, book_series, scientific_library_items, section_pages. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes library. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

The scientific field selector combines existing catalog labels with the ability to add new values. The shared public filters continue to return the actual stored labels.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
