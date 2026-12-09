# Feedback, complaints and ratings

Registry key feedback. Keep the legacy feedback endpoint, current submission and platform rating flows separate. Deployments differ in attachments and tracking.

See the [applications workflow](../../workflows/applications.md).

## Availability

- Activation setting dashboard_module:feedback. Legacy configuration none declared.
- Schema tables feedback_submissions. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes feedback. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
