# Gallery media and galleries

Registry key galleryMedia. Use the published unified feed or legacy gallery listing and detail as the project requires. Use returned URLs and keep private media out of components.

## Availability

- Activation setting dashboard_module:galleryMedia. Legacy configuration none declared.
- Schema tables galleries, gallery_images, gallery_media. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes galleries. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

For dedicated photo views, use `GET /api/gallery-media?collection=gallery` or `collection=biography`. Each contains published images in editorial order, with an optional description. Unfiltered reads preserve the general gallery. Unpublishing applies to privately managed media. Historical public files require a separately authorized media audit before changing their availability.

Dashboard uploads keep the existing published default. Send `is_published=0` in the multipart request to save a draft. Authorized users can set `is_published` through `PATCH /api/admin/gallery-media/{galleryMedia}/publication`. Draft media bytes stay in managed storage and are available through authorized previews.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
