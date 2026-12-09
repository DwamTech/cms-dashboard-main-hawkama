# AI and developer entry point

1. Read the target project's instructions and establish its design, audiences, locales and requested workflow. Keep customer design and code in the Frontend.
2. Match COMPATIBILITY.json backend.commit against the actual Backend Git SHA and the project's .dwam/release.json when present. A mismatch or missing provenance requires a discrepancy report before claiming compatibility.
3. Use MODULE_INDEX.md to select relevant modules and core integrations. Load only their guides and referenced standards.
4. Inspect live module, support intake and site status. Check the endpoint and profile in contracts/ENDPOINTS.md. Use the documented request/response contracts and read the evidence scope.
5. Keep privileged administration in Dashboard. Keep signing secrets and authentication material on the server and preserve ownership, visibility and private file restrictions.
6. Implement the workflow, including applicable loading, empty, disabled, blocked, privacy, failure and maintenance states. Apply the Frontend's own responsive layout, localization and SEO.
7. Run the Frontend acceptance checklist using synthetic fixtures. Record exact revision, request and observed result. Ensure navigation and intake respond to settings changes.
8. If a route or field is missing from the verified contract, record it in frontend/CMS_DISCREPANCIES.md with route, module, exact SHA, expected and sanitized observed result. Pause that integration until the contract is established.

Read [system overview](SYSTEM_OVERVIEW.md), [module index](MODULE_INDEX.md), [states](standards/states.md) and the [acceptance checklist](checklists/frontend-acceptance.md). This workflow applies to human developers and any coding agent.
