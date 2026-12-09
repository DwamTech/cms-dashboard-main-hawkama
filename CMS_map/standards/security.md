# Integration security

Use only the public projection or customer-owned route. Keep Dashboard tokens, customer credentials, BFF signing keys and deployment secrets off browsers, logs, analytics, examples and error reports. Prevent server-side cache sharing for private requests. Apply a configured origin allowlist and secure, HttpOnly cookie transport for credentialed operations. Confirm CORS and CSRF policy on the target deployment.

Use a maintained allowlist sanitizer for CMS rich text. Render submitted comments and names as text. Validate link schemes and approved embeds. Apply size, type and metadata handling to uploads and render server validation errors without including raw data. See [media](../core/media.md) and [BFF](bff.md).

The generic /api/system-content/{key} endpoint permits about_waqf and masaref_alre3. Unsupported keys use the ordinary missing response. Use published specialized projections for website and volunteer content.

Support forms, beneficiary lookup, receipt access and payment data require least disclosure. Never store applicant files, identity numbers, recovery credentials or checkout URLs in public logs or analytics. Follow the actual record ownership, throttling and publication boundary even when a route omits standard auth middleware.
