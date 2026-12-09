# System overview

The shared Laravel Backend owns content, activation, publication, file access and business rules. The shared Dashboard owns administration. The customer Frontend owns design, page rendering, delivery targets and any server-side BFF. The future Installer pins an exact pair. CMS_map is source documentation and checks within Dashboard.

Use the Backend origin with the documented absolute path. The /api prefix appears in the endpoint directory. Dashboard administration and public customer authentication are distinct trust domains. See [HTTP](standards/http.md) and [security](standards/security.md).

## Readiness and rendering

The registry identifies modules installed in the shared code. For an initialized database, the Backend command `php artisan cms:readiness --json` reports module state in distinct fields.

| Field | Meaning |
|---|---|
| `installed` | The module is registered in this build. |
| `schema` and `schema_missing` | Required tables and columns are present or listed as missing. |
| `desired` and `enabled` | The stored developer override and the activation setting resolved with its default. `desired` is null when no override was saved. `enabled` is null when Dashboard runtime activation is off. |
| `dependency` | An external prerequisite that blocks operation, when one is missing. |
| `active` | The module is operational at the application gate after activation, schema and dependency checks. This does not measure external service health. |
| `public` and `intake_open` | Effective anonymous public scopes and support intake, where applicable. Check these independently of the administrative module state. |

Hadith Discussions and Ijazat default to disabled on existing installations without an override. A fresh Full profile can enable their administrative functions while both public scopes remain private until explicitly enabled. Frontend implementation and verification are per project. See [live settings](core/site.md) and the [module registry](MODULE_REGISTRY.json).

## Evidence

The exact Backend in [compatibility metadata](COMPATIBILITY.json) is the source baseline. [Route coverage](contracts/COVERAGE.md) distinguishes route discovery, source and schema contracts, and synthetic runtime responses. An empty fixture proves envelope/state behavior for that scenario. A provider-controlled operation requires additional evidence for its configured deployment. An arbitrary registered route may be privileged, retired, gated or unsafe to expose.
