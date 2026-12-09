# Frontend acceptance checklist

- [ ] Pin and prove the Backend and Dashboard revisions. Match CMS_map compatibility before coding.
- [ ] List required modules, homepage sections, list/detail pages and workflows.
- [ ] Verify live availability, publication, intake and maintenance. Observe a settings toggle, stale navigation and direct entry.
- [ ] Verify empty/paginated results, identifiers, actual JSON fields, missing content, validation, rate limiting and recoverable failures.
- [ ] Verify localized identity/fallback, contact, multiple Telegram links, navigation and design independence.
- [ ] Check responsive layouts, RTL, keyboard access, accessible labels and image alternatives.
- [ ] Check the actual public file in a browser and enforce authorization for private files, tracking and receipts.
- [ ] Verify canonical URLs, production indexing policy, previews, cache and error boundaries.
- [ ] Record synthetic execution evidence per workflow and state. Review missing evidence before acceptance.
- [ ] Keep changes in the Frontend project. Report undocumented endpoints or fields as discrepancies.

Use the [optional integration manifest](../contracts/integration-manifest.schema.json) to record cmsReady, frontendImplemented and verified. The manifest is informational. Always read live settings.
