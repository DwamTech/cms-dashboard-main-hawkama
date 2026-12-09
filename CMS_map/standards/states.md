# Runtime and interface states

| Signal | CMS behaviour | Frontend handling |
|---|---|---|
| Loading / network | No completed response yet | Show progress, allow safe retry, keep errors separate from empty content |
| Successful empty list | Valid collection with zero visible records | Render the module's empty state |
| Disabled or unavailable | Modules endpoint can show false and an unavailable reason. Some route middleware returns 404. | Hide module navigation and handle stale deep links. Assess readiness separately from publication. |
| Closed support intake | Availability booleans false. Public forms may return 403. | Disable new submissions. Keep existing authorized tracking reachable where supported. |
| 401 | Authentication required or session invalid | Start the relevant customer login flow |
| 403 | Policy refusal, authorization or intake gate | Display an appropriate closed/unavailable state without exposing permissions or PII |
| 404 | Missing, unpublished, hidden, gated, or authorization intentionally concealed | Render a real not-found response for page routes. Avoid revealing which reason applied. |
| 409 | Conditional conflict on supported flows, such as checkout requiring review | Preserve input, reconcile current state and surface safe recovery |
| 422 | Field validation or request contract mismatch | Map field errors and focus the accessible summary |
| 429 | Request throttled | Honor Retry-After where supplied and avoid automated retry storms |
| 500/503 | Server error or an endpoint-specific dependency unavailable | Preserve safe UI context. Report a generic failure and retry only when safe. |
| Maintenance | GET /api/site/status returns status closed when set by the operator | Render local maintenance UX and use 503 for temporary unavailable Frontend pages when appropriate |

The maintenance flag is a status contract. Verify the target Frontend’s own routing and cache implementation. Keep navigation dynamic and revalidate state after a stale request is rejected.
