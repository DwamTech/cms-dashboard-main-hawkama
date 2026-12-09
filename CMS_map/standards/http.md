# HTTP and error handling

Send Accept: application/json for JSON endpoints. Use application/json for JSON bodies and FormData for multipart forms. Let the HTTP client set the multipart boundary. Serialize the endpoint's actual query names and types. Path parameters and resource identifiers are opaque except where the route explicitly accepts a number, slug or UUID.

Read each response envelope. Some resources use data and related records; raw lists, legacy paginators and grouped search have separate shapes. Preserve the reported pagination fields and use stable sorting for paginated results. Cancel stale search responses, and restart pagination when filters change.

Authorize privately scoped operations in their own customer session. Preserve credentials with the documented cookie transport, base origin and CSRF policy. Include idempotency keys only on endpoints that define them. For a network error after payment or submission, reconcile the original attempt before offering a genuinely new transaction.

Cache public responses according to their headers. Private tracking, forms, prefill, checkout and preview belong outside shared caches. See [runtime states](states.md).
