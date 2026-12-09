# Shared administrative support request UI

Backend dependency: DwamTech/DwamCMS `1a5665d199c197e8884b4b49d9cc6b87faa42026` shared support-management API and migration `2026_11_17_180000_separate_support_request_storage_state`. Deploy/verify that Backend and schema before activating this Dashboard. This commit is local source integration only; no production deployment is performed.

## Behavior

- Protected layout fetches the current actor's Backend capabilities without caching private responses. Navigation uses supported kinds, active-account status and existing route permissions. Closing public intake does not hide administrative management. Existing developer module values and settings are not written.
- All support page BFFs use `/admin/support-management/{individual|institutional}`, retaining existing Dashboard URL/session/same-origin mutation protections. Server-side authorization remains decisive. An unavailable/unsupported Backend capability is not spoofed as BinQasim and no private report data is fabricated.
- Workflow filters (new / waiting for documents / documents review / completed / rejected) are independent of active / archive / trash / all-non-trash tabs. The list starts with active storage. Bulk selection remains bounded to the current page, at most 100 rows and 3 concurrent updates, with per-item results and authorization-failure stopping.
- Archive / unarchive / trash / restore send storage_action only. They preserve the decision and reason. Trashed rows offer restore, not acceptance/rejection. Detailed review fields are disabled while trashed. Restore returns to the prior storage location; historical trash without a known location returns to archive. Historical raw archived/deleted decisions are explicitly unknown rather than guessed.
- Timeline keeps its existing styles, request-received/updated facts and separately labeled workflow/storage history. Old audit history is supplied by Backend without historical data rewrites; up to the latest 200 events are displayed.
- Statistics and PDF availability now come from the authorized Backend capability, not `BINQASIM_SUPPORT_DEPLOYMENT`. Storage controls do not depend on reports being enabled. Report proxy routes retain their path/query allowlist and authenticated upstream authorization. Single PDF supports attachments; bulk PDF never requests them, including a one-row bulk result.
- Organization/report branding remains deployment-configured. Amount currency and support dates come from Backend currency/timezone metadata, not a project-name conditional; unknown currency is shown numerically. No production env/build branding values are replaced.
- The public-intake switch itself uses its existing settings permission/settings endpoint on supported deployments; simply rendering it never toggles intake.

## Deliberate limits

Existing TouristMecca administrative creation and operation-receipt UI guards remain because those Backend input/delivery contracts are not currently supported. This release does not blindly expose them. Their profile support is a separate bounded backend capability task. Governance/tourism/supervisor/donation project-specific behavior is outside this request-management correction.

## Future activation and recovery

Build with the site's existing environment and lockfile. This task's single local synthetic build is verification, not an artifact bound to AAL/BinQasim production secrets or branding. Do not activate or restart any site under this authorization. No required new Dashboard environment key, database operation or seeder is introduced.

Keep a storage-aware Backend when reverting a Dashboard build. A pre-storage Backend cannot safely read newly trashed rows whose workflow remains completed/rejected; never restore an old database/media snapshot over live writes or run destructive migration down. An old Dashboard's storage counts/actions need explicit compatibility validation before using it as a recovery UI. Preserve existing FileStore counters, locks, sessions and uploads.

Inherited Backend full-suite 27 findings and Gate C/C-7 deadline/retry concerns remain open. Focused local tests and a successful build do not claim production UAT or close those risks.

Cross-repository verification: generate the ten synthetic JSON fixtures using Backend `SharedSupportManagementTest::test_shared_dashboard_contracts_are_complete_for_both_request_families` on isolated SQLite, with an empty local `SHARED_SUPPORT_SYNTHETIC_EVIDENCE_DIR`; run `backend-contract-integration.test.ts` with the same absolute directory. It parses actual Backend page/detail/capability responses with the Dashboard contracts. This optional test is explicitly skipped if its synthetic fixture directory is not supplied, and must be reported as such. No actual deployment profile or customer data is used.

The archive KPI uses `by_storage.archived` and is explicitly labeled storage. Workflow distribution uses five decisions plus unknown historical decisions; archive storage cannot replace a completed/rejected decision. Overview links explicitly include all non-trash storage when their totals include archive. The existing styles and card layout remain unchanged.
