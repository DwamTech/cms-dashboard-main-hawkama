# Dashboard AI images

Registry key aiImages. Editorial image generation with provider readiness. The public surface consumes published media outputs.

## Availability

- Activation setting dashboard_module:aiImages. Legacy configuration ai_images.enabled.
- Schema tables ai_image_requests, ai_image_variants, ai_image_presets, ai_image_request_audits. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies ai_documents.openrouter_api_key.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
