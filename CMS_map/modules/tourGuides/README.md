# Tour guide profiles and requests

Registry key tourGuides. Use guide slug detail and the tour-request form. Applying as a guide is a separate workflow.

See the [tourism workflow](../../workflows/tourism.md).

## Availability

- Activation setting dashboard_module:tourGuides. Legacy configuration tour_guides.enabled.
- Schema tables tour_guides, tour_requests, tour_request_status_logs. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).

[Guide catalogue and authenticated portal](../../workflows/guide-portal.md) covers self-service schedules, commission proposals, package assignments, confirmed bookings and notifications.
