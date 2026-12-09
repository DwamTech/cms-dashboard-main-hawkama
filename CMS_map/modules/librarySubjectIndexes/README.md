# Subject indexes

Registry key librarySubjectIndexes. List subject indexes and resolve detail by number. Gate PDF access through the dedicated publication endpoint and handle missing files.

See the [science workflow](../../workflows/science.md).

## Availability

- Activation setting dashboard_module:librarySubjectIndexes. Legacy configuration library_subject_indexes.enabled.
- Schema tables library_subject_indexes, library_subject_index_items. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

Prefer `GET /api/library-subject-index-lookup?number=…&type=subject_index` for exact human-readable numbers with encoded delimiters. Older path links remain supported. `wordUrl` points to an independently managed DOCX or is null. Preserve `pdfUrl` and searchable rows even when a different attachment is replaced.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
