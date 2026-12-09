# Individual support

Registry key supportIndividual. Check availability before showing the multipart individual form. The master module switch and intake setting are independent.

See the [support workflow](../../workflows/support.md).

## Availability

- Activation setting dashboard_module:supportIndividual. Legacy configuration none declared.
- Schema tables individual_support_requests. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting individual_support_enabled.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Historical management details

The authenticated management detail response at `GET /api/admin/support-management/individual/{id}` retains the nullable keys `national_id`, `region`, `detailed_address`, `is_whatsapp_available`, `income_sources`, `total_household_income`, `bank_account_number` and `additional_notes`. Requests loaded from an older schema use JSON `null` for absent attributes. Preserve supplied values, including zero and false. `available_files` contains only descriptors for recorded attachments, and attachment routes enforce their existing access rules.

This read contract works before the individual intake restructure migration. Form validation, public intake, the schema and stored records follow the deployment's existing profile.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
