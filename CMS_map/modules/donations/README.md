# Donations and receipts

Registry key donations. Publish donation projects in Dashboard. Guests use browser-bound capabilities and authenticated donors use their own session. Financial completion depends on settlement.

See the [donations workflow](../../workflows/donations.md).

## Availability

- Activation setting dashboard_module:donations. Legacy configuration donations.enabled.
- Schema tables donation_projects, donation_project_categories, donation_project_media, donations, donors, donation_project_updates, donation_receipts, donation_reservations, donation_ledger_entries, payments, payment_attempts. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
