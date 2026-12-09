# Listening series and sessions

Registry key listening. Navigate using both series and session slugs. Keep playback and view events separate. The legacy audios catalogue is a distinct API.

## Availability

- Activation setting dashboard_module:listening. Legacy configuration none declared.
- Schema tables listening_series, listening_sessions, audios. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes audios, listening. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

Session detail can include an optional private-storage MP4 `video_url`. The video endpoint checks publication on both the session and series and supports HTTP byte ranges. Existing audio URL and download policy stay available when a video is added.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
