# Booking slots

Registry key bookings. Read open availability, submit the chosen slot and retain the issued reference privately. Booking and Tourism are separate systems.

See the [bookings workflow](../../workflows/bookings.md).

## Availability

- Activation setting dashboard_module:bookings. Legacy configuration none declared.
- Schema tables bookings, booking_settings, booking_slots, availability_schedules, availability_exceptions, booking_status_logs. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
