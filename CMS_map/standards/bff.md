# Trusted client IP

On approved server-side calls, send the actual client IP extracted through the Frontend's trusted proxy boundary. These signatures govern trusted IP forwarding. Missing or invalid proof generally falls back to the socket IP and its rate limit.

| Surface | Secret configuration name | Request headers |
|---|---|---|
| Fatwa submissions | FATWA_BFF_SHARED_SECRET | X-CMS-Fatwa-Bff-Token and X-CMS-Client-IP |
| Comments | COMMENTS_BFF_SHARED_SECRET | X-CMS-Comments-IP, X-CMS-Comments-Timestamp, X-CMS-Comments-Signature |
| Library indexes | LIBRARY_INDEXES_BFF_SHARED_SECRET | X-CMS-Library-Indexes-IP, X-CMS-Library-Indexes-Timestamp, X-CMS-Library-Indexes-Signature |
| Tour guides | TOUR_GUIDES_BFF_SHARED_SECRET | X-CMS-Tour-Guides-IP, X-CMS-Tour-Guides-Timestamp, X-CMS-Tour-Guides-Signature, subject to configuration |

The Fatwa token is compared directly for trusted forwarding. Scientific fatwa submission uses the resolved IP for storage and rate limiting. Legacy fatwa submission uses normal Laravel IP for storage and the resolved IP in its limiter. The other three sign the literal decimal Unix timestamp, validated IP, uppercase HTTP method and request path with a leading slash. Join those four strings with LF, omit the query string and compute lowercase hexadecimal HMAC-SHA256. Use the configured signature TTL (default 300 seconds). Check the pinned trusted-IP classes and feature tests when porting this code. Keep signing credentials server-side.


## Default rate limits

| Endpoint | Limit and scope |
|---|---|
| POST /api/fatwas and POST /api/scientific-fatwas/questions | 5 per email per hour and 10 per resolved IP per hour. |
| POST /api/comments/{targetType}/{targetId} | 5 per minute and 40 per day per resolved IP. |
| POST /api/library-indexes/golden-visits and /api/library-indexes/guests | 6 and 10 per minute respectively per resolved IP. |
| POST /api/tour-requests | 5 accepted new submissions per resolved IP and contact per hour, plus 300 attempts per resolved IP per hour. |
| POST /api/public/guide-applications | 10 per Laravel IP per hour and 3 per email per hour. This uses the guide-application limiter. |
| POST /api/tourism/bookings/status | 10 per Laravel IP per minute. |
| POST /api/bookings and GET /api/bookings/track/{booking_reference} | 5 and 20 respectively per Laravel IP per minute. |

Retry after the indicated interval when Retry-After is present. Load source configuration if the project's values differ. The declarations are in AppServiceProvider and the Comments, LibraryIndexes, TourGuides and Bookings service providers.
