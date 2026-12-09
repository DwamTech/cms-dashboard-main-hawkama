# Tourism catalogue and bookings

Registry key tourism. Use package and guide availability. The booking type selects the required fields. Keep booking tracking private and use the live availability response for capacity.

See the [tourism workflow](../../workflows/tourism.md).

## Availability

- Activation setting dashboard_module:tourism. Legacy configuration tourism.enabled.
- Schema tables tour_guides, tour_requests, guide_tours, guide_tour_slots, tour_packages, tour_package_slots, tour_bookings, tourism_past_trips, tourism_past_trip_media. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

In Dashboard, new past trips start as Published and can be saved explicitly as Draft. The create API accepts optional `status: "draft" | "published"`. Requests that omit it still create drafts. The existing past-trip publication transition and audit log apply when publishing at creation.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
