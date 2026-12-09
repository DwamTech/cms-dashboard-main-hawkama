# Scientific videos

Registry key scientificVideos. Use homepage, filter options, items and slug detail. Stream, download and view are distinct operations and require published media.

See the [science workflow](../../workflows/science.md).

## Availability

- Activation setting dashboard_module:scientificVideos. Legacy configuration none declared.
- Schema tables scientific_video_items. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes scientific_videos. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

Series are optional. `/api/scientific-videos/series` lists published series and slug detail returns their published videos in editorial order. Existing standalone videos stay available. A video assigned to a draft series is private. Category options derive from saved items and permit new Dashboard values.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
