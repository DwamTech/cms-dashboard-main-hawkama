# Endpoint directory

Use the module or core link for its gates, then check the operation ID in [OpenAPI](openapi.json). Use [source inventory](routes.json) to audit exact guards, profiles and controllers. The [coverage report](COVERAGE.md) defines how rows are counted.

| Method | Path | Access | Integration | Contract or exclusion |
|---|---|---|---|---|
| `GET, HEAD` | `/` | operational | — | Framework, status or private storage route |
| `POST` | `/api/activity-articles` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH, POST` | `/api/activity-articles/{article}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/activity-articles/{article}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/activity-articles/{article}/featured-image` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/activity-articles/{article}/media/{media}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/activity-articles/{article}/toggle-status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/addresses` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-list (projected-response) |
| `POST` | `/api/addresses` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-create (projected-response) |
| `GET, HEAD` | `/api/addresses/{address}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-get (projected-response) |
| `PATCH` | `/api/addresses/{address}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-update (projected-response) |
| `DELETE` | `/api/addresses/{address}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-delete (projected-response) |
| `PATCH` | `/api/addresses/{address}/default` | authenticated-customer | [modules/store](../modules/store/README.md) | store-address-default (projected-response) |
| `GET, HEAD` | `/api/admin/activity-articles` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/activity-articles/authors` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/activity-articles/editor-images` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/activity-articles/{article}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/activity-sections` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/activity-sections` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/activity-sections/{section}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/activity-sections/{section}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/activity-sections/{section}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-documents` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-documents/{document}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/ai-documents/{document}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-documents/{document}/chat` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-documents/{document}/replace` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-documents/{document}/reprocess` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-documents/{document}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-documents/{document}/versions/{version}/file` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-images/presets` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-images/requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-images/requests/{requestUuid}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-images/requests/{requestUuid}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-images/requests/{requestUuid}/cancel` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ai-images/requests/{requestUuid}/refine` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ai-images/requests/{requestUuid}/variants` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/articles` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/articles/authors` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/articles/editor-images` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/articles/{article}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/articles/{article}/pin` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/attributes` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/attributes` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/attributes/{attribute}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/attributes/{attribute}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/attributes/{attribute}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/attributes/{attribute}/values` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/attributes/{attribute}/values/{value}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/attributes/{attribute}/values/{value}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/bookings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/bookings/exceptions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/exceptions` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/bookings/exceptions/{exception}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/bookings/exceptions/{exception}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/bookings/schedules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/schedules` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/bookings/schedules/{schedule}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/bookings/schedules/{schedule}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/bookings/settings` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/bookings/settings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/bookings/{booking}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/{booking}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/{booking}/cancel` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/{booking}/complete` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/bookings/{booking}/reject` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/comments` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/comments/bulk-delete` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/comments/options` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/comments/stats` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/comments/{comment}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/comments/{comment}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/comments/{comment}/approve` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/commerce-settings` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/commerce-settings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/content-pages/{section}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/content-pages/{section}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/content-pages/{section}/assets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/content-pages/{section}/{page}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/content-pages/{section}/{page}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/content-pages/{section}/{page}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/coupons` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/coupons` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/coupons/{coupon}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/coupons/{coupon}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/coupons/{coupon}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/credit-notes` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/analytics` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/notifications/count` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/pending-requests-values` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/recent-requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dashboard/support-stats` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/delivery-zones` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/delivery-zones` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/delivery-zones/{zone}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/delivery-zones/{zone}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/delivery-zones/{zone}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dissertations` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/dissertations` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dissertations/{dissertation}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/dissertations/{dissertation}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/dissertations/{dissertation}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/dissertations/{dissertation}/file` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/documents` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/documents` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/documents/{document}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/documents/{document}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/documents/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/documents/{id}/file` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-project-categories` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-project-categories` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-project-categories/{category}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/donation-project-categories/{category}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/donation-project-categories/{category}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects/{project}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/donation-projects/{project}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/archive` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/close` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/media` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/donation-projects/{project}/media/reorder` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/donation-projects/{project}/media/{media}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/donation-projects/{project}/media/{media}/cover` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects/{project}/media/{media}/file` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/pause` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/publish` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/resume` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects/{project}/updates` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/updates` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-projects/{project}/updates/{update}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/donation-projects/{project}/updates/{update}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/donation-projects/{project}/updates/{update}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/updates/{update}/media` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/donation-projects/{project}/updates/{update}/media/{media}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/updates/{update}/publish` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-projects/{project}/updates/{update}/unpublish` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-reconciliation-cases` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donation-reconciliation-cases/{reconciliationException}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-reconciliation-cases/{reconciliationException}/decisions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/donation-reconciliation-cases/{reconciliationException}/settlement-replays` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donations` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donations/{donation}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donors` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donors/{donor}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donors/{donor}/contributions` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/donors/{donor}/contributions/{donation}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/fatwas` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/fatwas/options` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/fatwas/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/fatwas/{fatwa}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/fatwas/{fatwa}/answer` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/fatwas/{fatwa}/answer` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/fatwas/{fatwa}/archive` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/fatwas/{fatwa}/restore` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/feedback` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/feedback-submissions` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/feedback-submissions/{feedbackSubmission}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/feedback-submissions/{feedbackSubmission}/attachment` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/feedback-submissions/{feedbackSubmission}/status` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/feedback/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/gallery-media` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/gallery-media` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/gallery-media/{galleryMedia}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/gallery-media/{galleryMedia}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/gallery-media/{galleryMedia}/file` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/gallery-media/{galleryMedia}/photo` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/gallery-media/{galleryMedia}/publication` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/governance-pages` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/governance-pages` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/governance-pages/assets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/governance-pages/{governancePage}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/governance-pages/{governancePage}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/governance-pages/{governancePage}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/guide-applications` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/guide-applications/{guideApplication}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/guide-applications/{guideApplication}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-cards/cards` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/hadith-cards/cards` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-cards/cards/{card}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/hadith-cards/cards/{card}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/hadith-cards/cards/{card}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-cards/projects` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/hadith-cards/projects` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-cards/projects/{project}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/hadith-cards/projects/{project}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/hadith-cards/projects/{project}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/hadith-cards/projects/{project}/cards/bulk` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-discussions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/hadith-discussions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/hadith-discussions/editor-images` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-discussions/{discussion}` | administrative | — | Dashboard and staff surface |
| `PATCH, POST` | `/api/admin/hadith-discussions/{discussion}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/hadith-discussions/{discussion}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/hadith-discussions/{discussion}/attachments/{format}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ijazat` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/ijazat` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ijazat/{discussion}` | administrative | — | Dashboard and staff surface |
| `PATCH, POST` | `/api/admin/ijazat/{discussion}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/ijazat/{discussion}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/ijazat/{discussion}/attachments/{format}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/insights` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/insights/governance-requirements` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/insights/governance-requirements` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/insights/governance-requirements/reorder` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/insights/governance-requirements/suggested` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/insights/governance-requirements/{requirement}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/insights/governance-requirements/{requirement}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/insights/pdf` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/insights/settings` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/insights/settings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/invoices` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/job-applications` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/job-applications/{jobApplication}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/job-applications/{jobApplication}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/join-applications/{type}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/join-applications/{type}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/join-applications/{type}/{application}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/join-applications/{type}/{application}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/join-applications/{type}/{application}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/join-applications/{type}/{application}/attachments/{attachment}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/join-applications/{type}/{application}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-indexes/submissions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-indexes/submissions/golden_visit` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-indexes/submissions/golden_visit/{id}/word` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-indexes/submissions/{type}/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library-indexes/submissions/{type}/{id}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-indexes/submissions/{type}/{id}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-indexes/submissions/{type}/{id}/reject` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-subject-indexes` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-subject-indexes` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-subject-indexes/{subjectIndex}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/library-subject-indexes/{subjectIndex}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library-subject-indexes/{subjectIndex}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-subject-indexes/{subjectIndex}/items` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-subject-indexes/{subjectIndex}/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library-subject-indexes/{subjectIndex}/items/{item}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/library-subject-indexes/{subjectIndex}/items/{item}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library-subject-indexes/{subjectIndex}/items/{item}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-subject-indexes/{subjectIndex}/pdf` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library-subject-indexes/{subjectIndex}/pdf` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library-subject-indexes/{subjectIndex}/word` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library-subject-indexes/{subjectIndex}/word` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/areas/{area}/books` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library/areas/{area}/books` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/areas/{area}/books/{id}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/library/areas/{area}/books/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library/areas/{area}/books/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/areas/{area}/categories` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library/areas/{area}/categories` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/library/areas/{area}/categories/{category}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library/areas/{area}/categories/{category}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/books` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library/books` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/books/authors` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/books/{book}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/library/books/{book}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library/books/{book}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/series` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/library/series` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/library/series/{series}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/library/series/{series}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/library/series/{series}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/listening/series` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/listening/series` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/listening/series/{series}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/listening/series/{series}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/listening/series/{series}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/listening/sessions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/listening/sessions` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/listening/sessions/{session}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/listening/sessions/{session}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/listening/sessions/{session}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/login` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/logout` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/me` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/notifications` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/notifications/clear-all` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/notifications/clear-read` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/notifications/count` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/notifications/latest` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/notifications/meta` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/notifications/read-all` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/notifications/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/notifications/{id}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/notifications/{id}/read` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/notifications/{id}/unread` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}/invoice` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}/invoice/pdf` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}/invoices` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}/invoices/{invoice}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/orders/{order}/invoices/{invoice}/pdf` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/orders/{order}/replacement-shipping` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/orders/{order}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/pages` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/editor-images` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/pages/{page}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/pages/{page}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/archive` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/pages/{page}/draft` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/media` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/preview` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/pages/{page}/preview` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/publish` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/restore-from-archive` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/pages/{page}/revisions` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/pages/{page}/revisions/{revision}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/pages/{page}/revisions/{revision}/restore` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/payments/{payment}/reconciliation-cancellation-decisions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/payments/{payment}/reconciliation-cancellation-decisions/{decision}/execute` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/permissions` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/product-categories` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/product-categories` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/product-categories/{category}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/product-categories/{category}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/product-categories/{category}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/products` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/products` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/products/{product}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/products/{product}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/products/{product}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/products/{product}/attributes` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/products/{product}/images` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/products/{product}/images/reorder` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/products/{product}/images/{image}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/products/{product}/images/{image}/main` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/products/{product}/status` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/products/{product}/stock` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/products/{product}/variants` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/products/{product}/variants/{variant}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/products/{product}/variants/{variant}/status` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/products/{product}/variants/{variant}/stock` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/program-slider` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/program-slider` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/program-slider/{image}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/program-slider/{image}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/publication-media/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/alerts/events` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/alerts/events/{event}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/events/{event}/acknowledge` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/events/{event}/ignore` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/events/{event}/resolve` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/alerts/rules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/rules` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/alerts/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/reports/alerts/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/reports/alerts/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/rules/{rule}/activate` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/rules/{rule}/disable` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/alerts/rules/{rule}/pause` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/content` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/feedback` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/files` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/seo` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/support` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/system` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/analytics/users` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/content` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/exports` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/exports` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/exports/{export}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/reports/exports/{export}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/exports/{export}/download` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/exports/{export}/generate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/integrations` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/integrations` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/integrations/{integration}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/reports/integrations/{integration}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/integrations/{integration}/sync-status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/metrics/dictionary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/notifications` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/overview` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/schedules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/schedules` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/schedules/{schedule}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/reports/schedules/{schedule}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/reports/schedules/{schedule}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/schedules/{schedule}/activate` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/reports/schedules/{schedule}/pause` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/seo` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/support` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/system-health` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/reports/users` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/returns` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/returns/{returnRequest}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/approve` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/returns/{returnRequest}/credit-note` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/returns/{returnRequest}/credit-note/pdf` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/inspect` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/receive` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/refund` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/returns/{returnRequest}/refund-preview` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/reject` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/returns/{returnRequest}/replacement` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/roles` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-fatwas/categories` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-fatwas/categories` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-fatwas/categories/{category}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/scientific-fatwas/categories/{category}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/scientific-fatwas/categories/{category}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-fatwas/items` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-fatwas/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-fatwas/items/{item}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/scientific-fatwas/items/{item}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/scientific-fatwas/items/{item}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-fatwas/options` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-library/editor-images` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-library/items` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-library/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-library/items/{item}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/scientific-library/items/{item}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/scientific-library/items/{item}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-library/items/{item}/file` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-library/options` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/items` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-videos/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/items/{item}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/scientific-videos/items/{item}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/scientific-videos/items/{item}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/items/{item}/file` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/items/{item}/thumbnail` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/options` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/scientific-videos/series` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/scientific-videos/series` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/scientific-videos/series/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/sections` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/sections` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/sections/{section}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/sections/{section}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/sections/{section}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/activity-logs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/change-sets` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/change-sets/{changeSet}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets/{changeSet}/apply` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets/{changeSet}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets/{changeSet}/reject` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets/{changeSet}/rollback` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/change-sets/{changeSet}/submit` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/command-center/issues` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/command-center/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-briefs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-briefs/{brief}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/content-briefs/{brief}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-briefs/{brief}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-briefs/{brief}/archive` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-briefs/{brief}/submit-review` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-refreshes` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-refreshes/due` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-refreshes/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/content-refreshes/{refresh}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/content-refreshes/{refresh}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-refreshes/{refresh}/complete` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-refreshes/{refresh}/ignore` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/content-refreshes/{refresh}/start` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/conversions/events` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/conversions/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/ctas` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/ctas` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/ctas/{cta}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/ctas/{cta}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/ctas/{cta}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/ctas/{cta}/activate` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/ctas/{cta}/deactivate` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/faqs/{faq}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/faqs/{faq}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google-settings` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/google-settings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google-status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google/callback` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/google/connect` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/google/disconnect` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/google/search-console/inspect-url` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google/search-console/inspection-history` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google/search-console/properties` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google/search-console/search-analytics` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/google/search-console/search-analytics/fetch` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/google/search-console/selected-property` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/google/search-console/status` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/google/search-console/submit-sitemap` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/internal-links` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/internal-links` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/internal-links/orphans` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/internal-links/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/internal-links/{link}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/internal-links/{link}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/internal-links/{link}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/keyword-targets/{target}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/keywords` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/keywords` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/keywords/opportunities` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/keywords/{keyword}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/keywords/{keyword}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/keywords/{keyword}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/keywords/{keyword}/cannibalization` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/keywords/{keyword}/targets` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/keywords/{keyword}/targets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/media-assets` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/media-assets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/media-assets/missing-alt` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/media-assets/{asset}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/media-assets/{asset}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/media-assets/{asset}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/media-assets/{asset}/mark-reviewed` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/recommendations` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/recommendations/regenerate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/recommendations/{recommendation}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/recommendations/{recommendation}/dismiss` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/recommendations/{recommendation}/resolve` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/records/{record}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/records/{record}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/content-briefs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/content-refreshes` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/faqs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/faqs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/faqs/reorder` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/internal-links` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/mark-reviewed` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/recommendations/regenerate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/schema` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/records/{record}/schema` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/schema/preview` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/score` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/score/recalculate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/social-preview` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/records/{record}/template-apply` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/template-apply-dry-run` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/records/{record}/template-preview` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/redirects` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/redirects` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/redirects/{redirect}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/redirects/{redirect}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/redirects/{redirect}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/redirects/{redirect}/activate` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/redirects/{redirect}/deactivate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/audit-logs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/audit-logs/{auditLog}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/execution-items/{executionItem}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/execution-runs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/execution-runs/{executionRun}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/execution-runs/{executionRun}/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/retention/execution-runs/{executionRun}/readiness` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/robots/preview` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/robots/rules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/robots/rules` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/robots/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/seo/robots/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/rule-bulk-runs/{bulkRun}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rule-bulk-runs/{bulkRun}/cancel` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rule-bulk-runs/{bulkRun}/execute` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/rule-bulk-runs/{bulkRun}/items` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/rules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/seo/rules/{rule}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules/{rule}/bulk-dry-run` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules/{rule}/disable` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules/{rule}/dry-run` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules/{rule}/enable` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/rules/{rule}/execute` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/scores/recalculate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/sitemap/entries` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/sitemap/regenerate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/sitemap/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/templates` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/templates` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/templates/{template}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/seo/templates/{template}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/templates/{template}/archive` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/templates/{template}/restore` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/templates/{template}/versions` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/seo/templates/{template}/versions/{version}/make-current` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/seo/tracking-settings` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/seo/tracking-settings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/site-contact` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-contact` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-contact/business` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-contact/phones` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-contact/social` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/site-identity` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-identity` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/site-identity/{slot}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/site-identity/{slot}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/site-statistics` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/site-statistics` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/site/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/activity` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/customers` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/customers/{user}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/dashboard` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/notifications` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/notifications/count` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/notifications/latest` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/store/notifications/read-all` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/store/notifications/{notification}/read` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/reports` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/store/support-requests` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/store/support-requests/{support}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/supervisors` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/supervisors` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/supervisors/{user}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH` | `/api/admin/supervisors/{user}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/supervisors/{user}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/supervisors/{user}/activate` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/supervisors/{user}/change-password` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/supervisors/{user}/deactivate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-management/capabilities` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-management/{kind}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-management/{kind}/{id}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/support-management/{kind}/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-management/{kind}/{id}/previous` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-operation-receipts/{kind}/{id}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support-operation-receipts/{kind}/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-operation-receipts/{kind}/{id}/file` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-reports/stats` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-reports/{kind}/export` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-reports/{kind}/{id}/pdf` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support-request-creation/{kind}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-request-creation/{kind}/schema` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support-request-creation/{kind}/validate-step` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-request-creation/{kind}/{key}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-requests/individual` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-requests/individual/{supportRequest}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/support-requests/individual/{supportRequest}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support-requests/individual/{supportRequest}/files/{field}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/individual/requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/individual/requests/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/support/individual/requests/{id}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support/individual/requests/{id}/update` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/institutional/requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/institutional/requests/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/support/institutional/requests/{id}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/institutional/requests/{id}/files/{field}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support/institutional/requests/{id}/update` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/support/pending` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/support/settings/update` | administrative | — | Dashboard and staff surface |
| `GET, POST, HEAD` | `/api/admin/support/settings/update-all` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/system-content/{key}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-guides` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tour-guides` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-guides/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-guides/{tourGuide}` | administrative | — | Dashboard and staff surface |
| `PUT, PATCH, POST` | `/api/admin/tour-guides/{tourGuide}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/tour-guides/{tourGuide}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-requests/summary` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tour-requests/{tourRequest}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tour-requests/{tourRequest}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/audit-logs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/bookings` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/bookings/{booking}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/bookings/{booking}/approve` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/bookings/{booking}/audit-logs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/bookings/{booking}/reject` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/commissions` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/commissions/{commission}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/commissions/{commission}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/commissions/{commission}/reject` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guide-tours` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guide-tours/{tour}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/guide-tours/{tour}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/guide-tours/{tour}/approve` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/guide-tours/{tour}/price` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guide-tours/{tour}/pricing-logs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/guide-tours/{tour}/reject` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guides` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guides/{guide}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/guides/{guide}/tours` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/package-slots/{slot}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/package-slots/{slot}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/package-slots/{slot}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/package-slots/{slot}/confirm-replacement` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/package-slots/{slot}/reject` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/package-slots/{slot}/replace-guide` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/packages` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/packages` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/packages/{package}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/packages/{package}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/tourism/packages/{package}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/packages/{package}/archive` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/packages/{package}/audit-logs` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/packages/{package}/guides` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/packages/{package}/publish` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/packages/{package}/slots` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/past-trips` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/past-trips` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/past-trips/{trip}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/tourism/past-trips/{trip}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/tourism/past-trips/{trip}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/past-trips/{trip}/archive` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/past-trips/{trip}/audit-logs` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/tourism/past-trips/{trip}/media` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/past-trips/{trip}/media` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/tourism/past-trips/{trip}/media/{media}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/tourism/past-trips/{trip}/publish` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/users` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/users` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/users/{id}` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/users/{id}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/admin/users/{id}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/users/{id}/change-password` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/volunteer-applications` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/volunteer-applications/{volunteerApplication}` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/admin/volunteer-applications/{volunteerApplication}/status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/volunteer-resources` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/volunteer-resources` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/admin/website` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/admin/website` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/admin/website/assets` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/articles` | anonymous-read | [modules/articles](../modules/articles/README.md) | articles (projected-response) |
| `POST` | `/api/articles` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/articles/{article}` | anonymous-read | [modules/articles](../modules/articles/README.md) | article-detail (projected-response) |
| `PUT, PATCH, POST` | `/api/articles/{article}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/articles/{article}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/articles/{article}/diagnose` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `DELETE` | `/api/articles/{article}/featured-image` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/articles/{article}/media/{media}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/articles/{article}/toggle-status` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/audios` | anonymous-read | [modules/listening](../modules/listening/README.md) | audios (projected-response) |
| `POST` | `/api/audios` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/audios/{audio}` | anonymous-read | [modules/listening](../modules/listening/README.md) | legacy-audio-detail (projected-response) |
| `PUT, POST` | `/api/audios/{audio}` | administrative | — | Authenticated content-management operation |
| `DELETE` | `/api/audios/{audio}` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/auth/check-token` | customer-authentication | — | guide-cms-token-check (projected-response) |
| `GET, HEAD` | `/api/backups` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/backups` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/backups/create` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/backups/download` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/backups/history` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/backups/restore` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/backups/upload` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/bookings` | anonymous-submission | [modules/bookings](../modules/bookings/README.md) | booking-submit (projected-response) |
| `GET, HEAD` | `/api/bookings/availability` | anonymous-read | [modules/bookings](../modules/bookings/README.md) | booking-availability (closed-envelope) |
| `GET, HEAD` | `/api/bookings/availability/{date}` | anonymous-read | [modules/bookings](../modules/bookings/README.md) | booking-day (closed-envelope) |
| `GET, HEAD` | `/api/bookings/track/{booking_reference}` | conditional | [modules/bookings](../modules/bookings/README.md) | booking-track (projected-response) |
| `GET, HEAD` | `/api/cart` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-get (projected-response) |
| `POST` | `/api/cart/items` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-set (projected-response) |
| `DELETE` | `/api/cart/items` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-clear (projected-response) |
| `POST` | `/api/cart/items/increment` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-increment (projected-response) |
| `PATCH` | `/api/cart/items/{cartItem}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-update (projected-response) |
| `DELETE` | `/api/cart/items/{cartItem}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-delete (projected-response) |
| `POST` | `/api/cart/merge` | authenticated-customer | [modules/store](../modules/store/README.md) | store-cart-merge (projected-response) |
| `POST` | `/api/checkout` | authenticated-customer | [modules/store](../modules/store/README.md) | store-checkout-cash (projected-response) |
| `POST` | `/api/checkout/quote` | authenticated-customer | [modules/store](../modules/store/README.md) | store-checkout-quote (projected-response) |
| `GET, HEAD` | `/api/comments/{targetType}/{targetId}` | anonymous-read | [modules/comments](../modules/comments/README.md) | comments-list (projected-response) |
| `POST` | `/api/comments/{targetType}/{targetId}` | server-bff | [modules/comments](../modules/comments/README.md) | comment-submit (projected-response) |
| `GET, HEAD` | `/api/content/{section}/pages` | anonymous-read | [modules/programs](../modules/programs/README.md) | section-page-navigation (projected-response) |
| `GET, HEAD` | `/api/content/{section}/pages/{slug}` | anonymous-read | [modules/programs](../modules/programs/README.md) | section-page-detail (projected-response) |
| `GET, HEAD` | `/api/credit-notes` | authenticated-customer | [modules/store](../modules/store/README.md) | store-credit-notes (projected-response) |
| `GET, HEAD` | `/api/customer-notifications` | authenticated-customer | [modules/store](../modules/store/README.md) | store-notifications (projected-response) |
| `POST` | `/api/customer-notifications/read-all` | authenticated-customer | [modules/store](../modules/store/README.md) | store-notifications-read-all (projected-response) |
| `GET, HEAD` | `/api/customer-notifications/unread-count` | authenticated-customer | [modules/store](../modules/store/README.md) | store-notifications-count (projected-response) |
| `POST` | `/api/customer-notifications/{notification}/read` | authenticated-customer | [modules/store](../modules/store/README.md) | store-notifications-read (projected-response) |
| `GET, HEAD` | `/api/dashboard-modules` | anonymous-read | [core/site](../core/site.md) | dashboard-modules (projected-response) |
| `PUT` | `/api/dashboard/account/password` | administrative | — | Dashboard and staff surface |
| `PATCH` | `/api/dashboard/account/profile` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/dashboard/login` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/dashboard/logout` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/dashboard/me` | administrative | — | Dashboard and staff surface |
| `PUT` | `/api/dashboard/modules` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/delivery/quote` | authenticated-customer | [modules/store](../modules/store/README.md) | store-delivery-quote (projected-response) |
| `GET, HEAD` | `/api/dissertations` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertations (projected-response) |
| `GET, HEAD` | `/api/dissertations/filter-options` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertation-filters (projected-response) |
| `GET, HEAD` | `/api/dissertations/home` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertations-home (projected-response) |
| `GET, HEAD` | `/api/dissertations/stats` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertation-stats (projected-response) |
| `GET, HEAD` | `/api/dissertations/{idOrSlug}` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertation-detail (projected-response) |
| `GET, HEAD` | `/api/dissertations/{idOrSlug}/read` | anonymous-read | [modules/dissertations](../modules/dissertations/README.md) | dissertation-read (projected-response) |
| `POST` | `/api/dissertations/{idOrSlug}/view` | anonymous-submission | [modules/dissertations](../modules/dissertations/README.md) | dissertation-view (projected-response) |
| `GET, HEAD` | `/api/documents` | anonymous-read | [modules/library](../modules/library/README.md) | documents-index (projected-response) |
| `GET, HEAD` | `/api/documents/{id}` | anonymous-read | [modules/library](../modules/library/README.md) | document-detail (projected-response) |
| `POST` | `/api/documents/{id}/download` | anonymous-submission | [modules/library](../modules/library/README.md) | document-register-download (projected-response) |
| `GET, HEAD` | `/api/documents/{id}/file` | anonymous-read | [modules/library](../modules/library/README.md) | governance-document-file (projected-response) |
| `GET, HEAD` | `/api/donation-projects` | anonymous-read | [modules/donations](../modules/donations/README.md) | donation-projects (projected-response) |
| `GET, HEAD` | `/api/donation-projects/{project}` | anonymous-read | [modules/donations](../modules/donations/README.md) | donation-project-show (projected-response) |
| `GET, HEAD` | `/api/donation-projects/{project}/updates` | anonymous-read | [modules/donations](../modules/donations/README.md) | donation-project-updates (projected-response) |
| `GET, HEAD` | `/api/donation-projects/{project}/updates/{update}` | anonymous-read | [modules/donations](../modules/donations/README.md) | donation-project-update (projected-response) |
| `POST` | `/api/donation-receipts/recovery-exchanges` | conditional | [modules/donations](../modules/donations/README.md) | donation-receipt-exchange (projected-response) |
| `POST` | `/api/donation-receipts/recovery-requests` | conditional | [modules/donations](../modules/donations/README.md) | donation-receipt-request (projected-response) |
| `GET, HEAD` | `/api/donation-receipts/{receiptUuid}/download` | conditional | [modules/donations](../modules/donations/README.md) | donation-receipt (source-projection) |
| `POST` | `/api/donations` | anonymous-submission | [modules/donations](../modules/donations/README.md) | donation-intent (projected-response) |
| `POST` | `/api/donations/{reference}/cancel` | conditional | [modules/donations](../modules/donations/README.md) | donation-cancel (source-projection) |
| `POST` | `/api/donations/{reference}/checkout` | conditional | [modules/donations](../modules/donations/README.md) | donation-checkout (projected-response) |
| `POST` | `/api/donations/{reference}/payment` | conditional | [modules/donations](../modules/donations/README.md) | donation-guest-payment (projected-response) |
| `POST` | `/api/donations/{reference}/reserve` | conditional | [modules/donations](../modules/donations/README.md) | donation-reserve (source-projection) |
| `GET, HEAD` | `/api/donor/contributions` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-history (projected-response) |
| `GET, HEAD` | `/api/donor/contributions/{donation}` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-history-detail (projected-response) |
| `POST` | `/api/donor/donations` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-intent (projected-response) |
| `POST` | `/api/donor/donations/{donation}/cancel` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-cancel (projected-response) |
| `POST` | `/api/donor/donations/{donation}/checkout` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-checkout (projected-response) |
| `POST` | `/api/donor/donations/{donation}/payment` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-payment (projected-response) |
| `POST` | `/api/donor/donations/{donation}/reserve` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-reserve (projected-response) |
| `POST` | `/api/donor/logout` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-logout (projected-response) |
| `GET, HEAD` | `/api/donor/preferences` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-preferences (projected-response) |
| `PUT` | `/api/donor/preferences` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-preferences-update (projected-response) |
| `GET, HEAD` | `/api/donor/profile` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-profile (projected-response) |
| `PUT` | `/api/donor/profile` | authenticated-customer | [modules/donations](../modules/donations/README.md) | donor-profile-update (projected-response) |
| `POST` | `/api/donor/registration` | anonymous-submission | [modules/donations](../modules/donations/README.md) | donor-register (projected-response) |
| `POST` | `/api/donor/session` | anonymous-submission | [modules/donations](../modules/donations/README.md) | donor-login (projected-response) |
| `POST` | `/api/fatwas` | server-bff | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | fatwa-submit (projected-response) |
| `POST` | `/api/feedback` | anonymous-submission | [modules/feedback](../modules/feedback/README.md) | legacy-feedback-submit (projected-response) |
| `GET, HEAD` | `/api/files/archive` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `GET, HEAD` | `/api/files/archive/search` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `POST` | `/api/files/archive/search` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `GET, HEAD` | `/api/files/archive/{id}` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `GET, HEAD` | `/api/files/explorer/browse` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/files/explorer/create-folder` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/files/explorer/delete` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/files/explorer/download` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/files/explorer/rename` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/files/upload/cancel/{fileId}` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `POST` | `/api/files/upload/chunk` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `POST` | `/api/files/upload/finalize` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `POST` | `/api/files/upload/initiate` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `GET, HEAD` | `/api/galleries` | anonymous-read | [modules/galleryMedia](../modules/galleryMedia/README.md) | galleries (projected-response) |
| `POST` | `/api/galleries` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/galleries/{gallery}` | anonymous-read | [modules/galleryMedia](../modules/galleryMedia/README.md) | legacy-gallery-detail (projected-response) |
| `PUT, POST` | `/api/galleries/{gallery}` | administrative | — | Authenticated content-management operation |
| `DELETE` | `/api/galleries/{gallery}` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/gallery-media` | anonymous-read | [modules/galleryMedia](../modules/galleryMedia/README.md) | gallery-media (projected-response) |
| `GET, HEAD` | `/api/governance/pages` | anonymous-read | [modules/governance](../modules/governance/README.md) | governance-pages (projected-response) |
| `GET, HEAD` | `/api/governance/pages/{slug}` | anonymous-read | [modules/governance](../modules/governance/README.md) | governance-page-detail (projected-response) |
| `GET, HEAD` | `/api/guide/availability` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-availability-list (projected-response) |
| `POST` | `/api/guide/availability` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-availability-create (projected-response) |
| `PUT, PATCH` | `/api/guide/availability/{availability}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-availability-edit-put (projected-response), guide-availability-edit-patch (projected-response) |
| `DELETE` | `/api/guide/availability/{availability}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-availability-delete (projected-response) |
| `GET, HEAD` | `/api/guide/bookings` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-bookings (projected-response) |
| `GET, HEAD` | `/api/guide/bookings/{booking}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-booking (projected-response) |
| `GET, HEAD` | `/api/guide/me` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-me (projected-response) |
| `GET, HEAD` | `/api/guide/notifications` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-notifications (projected-response) |
| `POST` | `/api/guide/notifications/read-all` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-notifications-read-all (projected-response) |
| `GET, HEAD` | `/api/guide/notifications/unread-count` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-notifications-count (projected-response) |
| `POST` | `/api/guide/notifications/{notification}/read` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-notifications-read (projected-response) |
| `GET, HEAD` | `/api/guide/package-requests` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignments (projected-response) |
| `GET, HEAD` | `/api/guide/package-requests/{assignment}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignment (projected-response) |
| `POST` | `/api/guide/package-requests/{assignment}/accept` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignment-accept (projected-response) |
| `POST` | `/api/guide/package-requests/{assignment}/reject` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignment-reject (projected-response) |
| `POST` | `/api/guide/package-requests/{assignment}/slots` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignment-slot-create (projected-response) |
| `POST` | `/api/guide/package-requests/{assignment}/withdraw` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-assignment-withdraw (projected-response) |
| `GET, HEAD` | `/api/guide/tours` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-tours (projected-response) |
| `POST` | `/api/guide/tours` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-tour-create (projected-response) |
| `GET, HEAD` | `/api/guide/tours/{tour}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-tour (projected-response) |
| `PUT, PATCH` | `/api/guide/tours/{tour}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-tour-edit-put (projected-response), guide-tour-edit-patch (projected-response) |
| `DELETE` | `/api/guide/tours/{tour}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-tour-delete (projected-response) |
| `GET, HEAD` | `/api/guide/tours/{tour}/commission` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-commission-list (projected-response) |
| `POST` | `/api/guide/tours/{tour}/commission` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-commission-create (projected-response) |
| `GET, HEAD` | `/api/guide/tours/{tour}/slots` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-slot-list (projected-response) |
| `POST` | `/api/guide/tours/{tour}/slots` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-slot-create (projected-response) |
| `GET, HEAD` | `/api/guide/tours/{tour}/slots/{slot}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-slot-get (projected-response) |
| `PUT, PATCH` | `/api/guide/tours/{tour}/slots/{slot}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-slot-edit-put (projected-response), guide-slot-edit-patch (projected-response) |
| `DELETE` | `/api/guide/tours/{tour}/slots/{slot}` | authenticated-customer | [modules/tourism](../modules/tourism/README.md) | guide-slot-delete (projected-response) |
| `GET, HEAD` | `/api/hadith-cards/home` | anonymous-read | [modules/hadithCards](../modules/hadithCards/README.md) | hadith-cards-home (projected-response) |
| `GET, HEAD` | `/api/hadith-cards/projects` | anonymous-read | [modules/hadithCards](../modules/hadithCards/README.md) | hadith-cards-projects (projected-response) |
| `GET, HEAD` | `/api/hadith-cards/projects/{slug}` | anonymous-read | [modules/hadithCards](../modules/hadithCards/README.md) | hadith-project-detail (projected-response) |
| `GET, HEAD` | `/api/hadith-cards/projects/{slug}/gallery` | anonymous-read | [modules/hadithCards](../modules/hadithCards/README.md) | hadith-project-gallery (projected-response) |
| `POST` | `/api/hadith-cards/projects/{slug}/view` | anonymous-submission | [modules/hadithCards](../modules/hadithCards/README.md) | hadith-project-view (projected-response) |
| `GET, HEAD` | `/api/hadith-discussions` | anonymous-read | [modules/hadithDiscussions](../modules/hadithDiscussions/README.md) | hadith-discussions-list (projected-response) |
| `GET, HEAD` | `/api/hadith-discussions/{slug}` | anonymous-read | [modules/hadithDiscussions](../modules/hadithDiscussions/README.md) | hadith-discussions-detail (projected-response) |
| `GET, HEAD` | `/api/hadith-discussions/{slug}/attachments/{format}` | anonymous-read | [modules/hadithDiscussions](../modules/hadithDiscussions/README.md) | hadith-discussions-attachment (projected-response) |
| `GET, HEAD` | `/api/ijazat` | anonymous-read | [modules/ijazat](../modules/ijazat/README.md) | ijazat-list (projected-response) |
| `GET, HEAD` | `/api/ijazat/{slug}` | anonymous-read | [modules/ijazat](../modules/ijazat/README.md) | ijazat-detail (projected-response) |
| `GET, HEAD` | `/api/ijazat/{slug}/attachments/{format}` | anonymous-read | [modules/ijazat](../modules/ijazat/README.md) | ijazat-attachment (projected-response) |
| `GET, HEAD` | `/api/invoices` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoices (projected-response) |
| `GET, HEAD` | `/api/issues` | anonymous-read | [modules/articles](../modules/articles/README.md) | issues (projected-response) |
| `POST` | `/api/issues` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/issues/{id}` | anonymous-read | [modules/articles](../modules/articles/README.md) | issue-detail (projected-response) |
| `PUT` | `/api/issues/{issue}` | administrative | — | Authenticated content-management operation |
| `DELETE` | `/api/issues/{issue}` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/library-indexes/golden-visits` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-indexes-golden-visits (projected-response) |
| `POST` | `/api/library-indexes/golden-visits` | server-bff | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-golden-visit-submit (projected-response) |
| `GET, HEAD` | `/api/library-indexes/golden-visits/{id}` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-visit-detail (projected-response) |
| `GET, HEAD` | `/api/library-indexes/golden-visits/{id}/image` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-visit-image (projected-response) |
| `GET, HEAD` | `/api/library-indexes/golden-visits/{id}/word-image` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-visit-word-image (projected-response) |
| `GET, HEAD` | `/api/library-indexes/guests` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-indexes-guests (projected-response) |
| `POST` | `/api/library-indexes/guests` | server-bff | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-guest-submit (projected-response) |
| `GET, HEAD` | `/api/library-indexes/summary` | anonymous-read | [modules/libraryIndexes](../modules/libraryIndexes/README.md) | library-index-summary (projected-response) |
| `GET, HEAD` | `/api/library-subject-index-lookup` | anonymous-read | [modules/librarySubjectIndexes](../modules/librarySubjectIndexes/README.md) | library-subject-index-lookup (projected-response) |
| `GET, HEAD` | `/api/library-subject-index-pdfs/{subjectIndex}` | anonymous-read | [modules/librarySubjectIndexes](../modules/librarySubjectIndexes/README.md) | library-subject-index-pdf (projected-response) |
| `GET, HEAD` | `/api/library-subject-index-word/{subjectIndex}` | anonymous-read | [modules/librarySubjectIndexes](../modules/librarySubjectIndexes/README.md) | library-subject-index-word (projected-response) |
| `GET, HEAD` | `/api/library-subject-indexes` | anonymous-read | [modules/librarySubjectIndexes](../modules/librarySubjectIndexes/README.md) | library-subject-indexes (projected-response) |
| `GET, HEAD` | `/api/library-subject-indexes/{number}` | anonymous-read | [modules/librarySubjectIndexes](../modules/librarySubjectIndexes/README.md) | library-subject-index-detail (projected-response) |
| `GET, HEAD` | `/api/library/books` | anonymous-read | [modules/library](../modules/library/README.md) | library-books (bibliographic-projection) |
| `POST` | `/api/library/books/{book}/ai/chat` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `POST` | `/api/library/books/{book}/ai/conversations` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `GET, HEAD` | `/api/library/books/{book}/ai/conversations` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `GET, HEAD` | `/api/library/books/{book}/ai/conversations/{conversation}` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `DELETE` | `/api/library/books/{book}/ai/conversations/{conversation}` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `POST` | `/api/library/books/{book}/ai/conversations/{conversation}/messages` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `GET, HEAD` | `/api/library/books/{book}/ai/conversations/{conversation}/messages` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `GET, HEAD` | `/api/library/books/{book}/ai/file` | authenticated-customer | [modules/aiDocuments](../modules/aiDocuments/README.md) | Optional private AI capability requires resource authorization, PostgreSQL pgvector and valid provider configuration in DashboardModules. The accepted MySQL profile reports it unavailable |
| `GET, HEAD` | `/api/library/books/{id}` | anonymous-read | [modules/library](../modules/library/README.md) | library-book (bibliographic-projection) |
| `POST` | `/api/library/books/{id}/rate` | anonymous-submission | [modules/library](../modules/library/README.md) | library-book-rate (projected-response) |
| `GET, HEAD` | `/api/library/navigation` | anonymous-read | [modules/library](../modules/library/README.md) | library-navigation (projected-response) |
| `GET, HEAD` | `/api/library/stats` | anonymous-read | [modules/library](../modules/library/README.md) | library-stats (projected-response) |
| `GET, HEAD` | `/api/library/{area}/{category}/books` | anonymous-read | [modules/library](../modules/library/README.md) | library-category-books (projected-response) |
| `POST` | `/api/links` | administrative | — | Authenticated content-management operation |
| `PUT, POST` | `/api/links/{link}` | administrative | — | Authenticated content-management operation |
| `DELETE` | `/api/links/{link}` | administrative | — | Authenticated content-management operation |
| `GET, HEAD` | `/api/listening/home` | anonymous-read | [modules/listening](../modules/listening/README.md) | listening-home (projected-response) |
| `GET, HEAD` | `/api/listening/series` | anonymous-read | [modules/listening](../modules/listening/README.md) | listening-series (projected-response) |
| `GET, HEAD` | `/api/listening/series/{seriesSlug}/sessions/{sessionSlug}` | anonymous-read | [modules/listening](../modules/listening/README.md) | listening-session-detail (projected-response) |
| `GET, HEAD` | `/api/listening/series/{seriesSlug}/sessions/{sessionSlug}/video` | anonymous-read | [modules/listening](../modules/listening/README.md) | listening-session-video (projected-response) |
| `POST` | `/api/listening/series/{seriesSlug}/sessions/{sessionSlug}/view` | anonymous-submission | [modules/listening](../modules/listening/README.md) | listening-session-view (projected-response) |
| `GET, HEAD` | `/api/listening/series/{slug}` | anonymous-read | [modules/listening](../modules/listening/README.md) | listening-series-detail (projected-response) |
| `POST` | `/api/listening/series/{slug}/view` | anonymous-submission | [modules/listening](../modules/listening/README.md) | listening-series-view (projected-response) |
| `GET, HEAD` | `/api/locations/cities/{city}/areas` | anonymous-read | [modules/store](../modules/store/README.md) | store-location-areas (projected-response) |
| `GET, HEAD` | `/api/locations/governorates` | anonymous-read | [modules/store](../modules/store/README.md) | locations-governorates (projected-response) |
| `GET, HEAD` | `/api/locations/governorates/{governorate}/cities` | anonymous-read | [modules/store](../modules/store/README.md) | store-location-cities (projected-response) |
| `POST` | `/api/login` | customer-authentication | — | guide-cms-sign-in (projected-response) |
| `POST` | `/api/logout` | customer-authentication | — | guide-cms-sign-out (projected-response) |
| `POST` | `/api/online-orders` | authenticated-customer | [modules/store](../modules/store/README.md) | store-online-order (projected-response) |
| `GET, HEAD` | `/api/orders` | authenticated-customer | [modules/store](../modules/store/README.md) | orders (projected-response) |
| `GET, HEAD` | `/api/orders/{order}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-order (projected-response) |
| `POST` | `/api/orders/{order}/cancel` | authenticated-customer | [modules/store](../modules/store/README.md) | store-order-cancel (projected-response) |
| `POST` | `/api/orders/{order}/confirm-receipt` | authenticated-customer | [modules/store](../modules/store/README.md) | store-order-confirm-receipt (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/invoice` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoice-latest (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/invoice/pdf` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoice-latest-pdf (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/invoices` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoice-versions (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/invoices/{invoice}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoice-version (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/invoices/{invoice}/pdf` | authenticated-customer | [modules/store](../modules/store/README.md) | store-invoice-version-pdf (projected-response) |
| `POST` | `/api/orders/{order}/payment/checkout` | authenticated-customer | [modules/store](../modules/store/README.md) | store-online-checkout (projected-response) |
| `POST` | `/api/orders/{order}/returns` | authenticated-customer | [modules/store](../modules/store/README.md) | store-return-create (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/returns` | authenticated-customer | [modules/store](../modules/store/README.md) | store-return-for-order (projected-response) |
| `GET, HEAD` | `/api/orders/{order}/tracking` | authenticated-customer | [modules/store](../modules/store/README.md) | store-order-tracking (projected-response) |
| `POST` | `/api/payments/paymob/webhook` | operational | — | Provider callback |
| `GET, HEAD` | `/api/platform-rating` | anonymous-read | [modules/feedback](../modules/feedback/README.md) | platform-rating (projected-response) |
| `POST` | `/api/platform-rating` | anonymous-submission | [modules/feedback](../modules/feedback/README.md) | platform-rating-submit (projected-response) |
| `GET, HEAD` | `/api/product-categories` | anonymous-read | [modules/store](../modules/store/README.md) | product-categories (projected-response) |
| `GET, HEAD` | `/api/products` | anonymous-read | [modules/store](../modules/store/README.md) | products (projected-response) |
| `GET, HEAD` | `/api/products/{slug}` | anonymous-read | [modules/store](../modules/store/README.md) | store-product (projected-response) |
| `GET, HEAD` | `/api/profile` | authenticated-customer | [modules/store](../modules/store/README.md) | legacy-profile (projected-response) |
| `PUT` | `/api/profile` | authenticated-customer | [modules/store](../modules/store/README.md) | legacy-profile-update (projected-response) |
| `GET, HEAD` | `/api/public/donation-project-media/{media}/file` | anonymous-read | [modules/donations](../modules/donations/README.md) | donation-project-media (projected-response) |
| `POST` | `/api/public/feedback-submissions` | anonymous-submission | [modules/feedback](../modules/feedback/README.md) | feedback-submit (default-profile) |
| `POST` | `/api/public/feedback/track` | conditional | [modules/feedback](../modules/feedback/README.md) | feedback-track (projected-response) |
| `POST` | `/api/public/guide-applications` | anonymous-submission | [modules/tourGuides](../modules/tourGuides/README.md) | guide-application (source-profile) |
| `POST` | `/api/public/job-applications` | anonymous-submission | [modules/applications](../modules/applications/README.md) | job-application (source-profile) |
| `POST` | `/api/public/job-applications/status` | conditional | [modules/applications](../modules/applications/README.md) | job-application-status (projected-response) |
| `POST` | `/api/public/membership-applications` | anonymous-submission | [modules/applications](../modules/applications/README.md) | membership-application (source-profile) |
| `GET, HEAD` | `/api/public/pages/navigation` | anonymous-read | [modules/pages](../modules/pages/README.md) | public-pages-navigation (projected-response) |
| `GET, HEAD` | `/api/public/pages/preview/{token}` | conditional | [modules/pages](../modules/pages/README.md) | page-preview (projected-response) |
| `GET, HEAD` | `/api/public/pages/resolve` | anonymous-read | [modules/pages](../modules/pages/README.md) | page-resolver (projected-response) |
| `GET, HEAD` | `/api/public/requests/status` | conditional | [modules/applications](../modules/applications/README.md) | application-status (projected-response) |
| `GET, HEAD` | `/api/public/seo-pages/{slug}` | anonymous-read | [core/discovery](../core/discovery.md) | seo-legacy-page (projected-response) |
| `GET, HEAD` | `/api/public/seo/v1/pages/{slug}` | anonymous-read | [core/discovery](../core/discovery.md) | seo-headless-page (projected-response) |
| `POST` | `/api/public/volunteer-applications` | anonymous-submission | [modules/applications](../modules/applications/README.md) | volunteer-application (source-profile) |
| `GET, HEAD` | `/api/publication-media/{id}/{file?}` | conditional | [core/media](../core/media.md) | publication-media (projected-response), publication-media-filename (projected-response) |
| `POST` | `/api/register` | customer-authentication | — | Generic self-registration creates a CMS user without linking or approving a guide account. Store and donors have their own registration contracts |
| `POST` | `/api/register/admin` | operational | — | Diagnostic, administrative bootstrap, or internal file workflow |
| `GET, HEAD` | `/api/returns` | authenticated-customer | [modules/store](../modules/store/README.md) | store-return-list (projected-response) |
| `GET, HEAD` | `/api/returns/{returnRequest}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-return-detail (projected-response) |
| `GET, HEAD` | `/api/returns/{returnRequest}/credit-note` | authenticated-customer | [modules/store](../modules/store/README.md) | store-credit-note (projected-response) |
| `GET, HEAD` | `/api/returns/{returnRequest}/credit-note/pdf` | authenticated-customer | [modules/store](../modules/store/README.md) | store-credit-note-download (projected-response) |
| `PATCH` | `/api/returns/{returnRequest}/refund-destination` | authenticated-customer | [modules/store](../modules/store/README.md) | store-return-refund-destination (projected-response) |
| `GET, HEAD` | `/api/scientific-fatwas/home` | anonymous-read | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwa-home (projected-response) |
| `GET, HEAD` | `/api/scientific-fatwas/items` | anonymous-read | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwas-items (projected-response) |
| `GET, HEAD` | `/api/scientific-fatwas/items/{slug}` | anonymous-read | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwa-detail (projected-response) |
| `POST` | `/api/scientific-fatwas/items/{slug}/view` | anonymous-submission | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwa-view (projected-response) |
| `GET, HEAD` | `/api/scientific-fatwas/options` | anonymous-read | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwa-options (projected-response) |
| `POST` | `/api/scientific-fatwas/questions` | server-bff | [modules/scientificFatwas](../modules/scientificFatwas/README.md) | scientific-fatwa-submit (projected-response) |
| `GET, HEAD` | `/api/scientific-library/catalog` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-catalog (projected-response) |
| `GET, HEAD` | `/api/scientific-library/filter-options` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-filters (projected-response) |
| `GET, HEAD` | `/api/scientific-library/home` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-home (projected-response) |
| `GET, HEAD` | `/api/scientific-library/items` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-items (projected-response) |
| `GET, HEAD` | `/api/scientific-library/items/{slug}` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-detail (projected-response) |
| `GET, HEAD` | `/api/scientific-library/items/{slug}/download` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-download (projected-response) |
| `GET, HEAD` | `/api/scientific-library/items/{slug}/read` | anonymous-read | [modules/library](../modules/library/README.md) | scientific-library-read (projected-response) |
| `POST` | `/api/scientific-library/items/{slug}/view` | anonymous-submission | [modules/library](../modules/library/README.md) | scientific-library-view (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/filter-options` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-filters (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/home` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-videos-home (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/items` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-videos-items (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/items/{slug}` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-detail (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/items/{slug}/download` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-download (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/items/{slug}/stream` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-stream (projected-response) |
| `POST` | `/api/scientific-videos/items/{slug}/view` | anonymous-submission | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-view (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/series` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-series-list (projected-response) |
| `GET, HEAD` | `/api/scientific-videos/series/{slug}` | anonymous-read | [modules/scientificVideos](../modules/scientificVideos/README.md) | scientific-video-series-detail (projected-response) |
| `GET, HEAD` | `/api/search` | anonymous-read | [core/discovery](../core/discovery.md) | search-preview (source-projection) |
| `GET, HEAD` | `/api/search/results` | anonymous-read | [core/discovery](../core/discovery.md) | search-results (source-projection) |
| `GET, HEAD` | `/api/sections` | anonymous-read | [modules/sections](../modules/sections/README.md) | legacy-sections (projected-response) |
| `GET, HEAD` | `/api/sections/{id}` | anonymous-read | [modules/sections](../modules/sections/README.md) | legacy-section-detail (projected-response) |
| `POST` | `/api/sections/{section}/articles` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/seo/meta` | anonymous-read | [core/discovery](../core/discovery.md) | seo-meta (source-projection) |
| `POST` | `/api/seo/track` | anonymous-submission | [core/discovery](../core/discovery.md) | seo-track (projected-response) |
| `GET, HEAD` | `/api/site-articles/activities/items` | anonymous-read | [modules/activities](../modules/activities/README.md) | activities-list (projected-response) |
| `GET, HEAD` | `/api/site-articles/activities/items/{slug}` | anonymous-read | [modules/activities](../modules/activities/README.md) | activities-detail (projected-response) |
| `POST` | `/api/site-articles/activities/items/{slug}/view` | anonymous-submission | [modules/activities](../modules/activities/README.md) | activities-view (projected-response) |
| `GET, HEAD` | `/api/site-articles/home` | anonymous-read | [modules/articles](../modules/articles/README.md) | news-home (projected-response) |
| `GET, HEAD` | `/api/site-articles/items` | anonymous-read | [modules/articles](../modules/articles/README.md) | news-list (projected-response) |
| `GET, HEAD` | `/api/site-articles/items/{slug}` | anonymous-read | [modules/articles](../modules/articles/README.md) | news-detail (projected-response) |
| `POST` | `/api/site-articles/items/{slug}/view` | anonymous-submission | [modules/articles](../modules/articles/README.md) | news-view (projected-response) |
| `GET, HEAD` | `/api/site-articles/testimonials/home` | anonymous-read | [modules/testimonials](../modules/testimonials/README.md) | testimonials-home (projected-response) |
| `GET, HEAD` | `/api/site-articles/testimonials/items` | anonymous-read | [modules/testimonials](../modules/testimonials/README.md) | testimonials-list (projected-response) |
| `GET, HEAD` | `/api/site-articles/testimonials/items/{slug}` | anonymous-read | [modules/testimonials](../modules/testimonials/README.md) | testimonials-detail (projected-response) |
| `POST` | `/api/site-articles/testimonials/items/{slug}/view` | anonymous-submission | [modules/testimonials](../modules/testimonials/README.md) | testimonials-view (projected-response) |
| `GET, HEAD` | `/api/site-contact` | anonymous-read | [core/site](../core/site.md) | site-contact (projected-response) |
| `GET, HEAD` | `/api/site-contact/business` | anonymous-read | [core/site](../core/site.md) | site-contact-business (projected-response) |
| `GET, HEAD` | `/api/site-contact/phones` | anonymous-read | [core/site](../core/site.md) | site-contact-phones (projected-response) |
| `GET, HEAD` | `/api/site-contact/social` | anonymous-read | [core/site](../core/site.md) | site-contact-social (projected-response) |
| `GET, HEAD` | `/api/site-identity` | anonymous-read | [core/site](../core/site.md) | site-identity (projected-response) |
| `GET, HEAD` | `/api/site-statistics` | anonymous-read | [core/site](../core/site.md) | facility-statistics (projected-response) |
| `GET, HEAD` | `/api/site/news-ticker` | anonymous-read | [core/site](../core/site.md) | site-news-ticker (projected-response) |
| `GET, HEAD` | `/api/site/statistics` | anonymous-read | [core/site](../core/site.md) | site-statistics (projected-response) |
| `GET, HEAD` | `/api/site/status` | anonymous-read | [core/site](../core/site.md) | site-status (projected-response) |
| `GET, HEAD` | `/api/store/account/summary` | authenticated-customer | [modules/store](../modules/store/README.md) | store-account-summary (projected-response) |
| `POST` | `/api/store/auth/forgot-password` | anonymous-submission | [modules/store](../modules/store/README.md) | store-auth-forgot-password (projected-response) |
| `POST` | `/api/store/auth/login` | anonymous-submission | [modules/store](../modules/store/README.md) | store-auth-login (projected-response) |
| `POST` | `/api/store/auth/logout` | authenticated-customer | [modules/store](../modules/store/README.md) | store-auth-logout (projected-response) |
| `GET, HEAD` | `/api/store/auth/me` | authenticated-customer | [modules/store](../modules/store/README.md) | store-auth-me (projected-response) |
| `PUT` | `/api/store/auth/password` | authenticated-customer | [modules/store](../modules/store/README.md) | store-auth-password (projected-response) |
| `PATCH` | `/api/store/auth/profile` | authenticated-customer | [modules/store](../modules/store/README.md) | store-auth-profile (projected-response) |
| `POST` | `/api/store/auth/register` | anonymous-submission | [modules/store](../modules/store/README.md) | store-auth-register (projected-response) |
| `POST` | `/api/store/auth/reset-password` | anonymous-submission | [modules/store](../modules/store/README.md) | store-auth-reset-password (projected-response) |
| `POST` | `/api/store/support` | anonymous-submission | [modules/store](../modules/store/README.md) | store-support (projected-response) |
| `GET, HEAD` | `/api/support/availability` | anonymous-read | [core/site](../core/site.md) | support-availability (projected-response) |
| `POST` | `/api/support/beneficiary-prefill/{kind}` | conditional | [modules/supportIndividual](../modules/supportIndividual/README.md) | beneficiary-prefill (projected-response) |
| `POST` | `/api/support/individual/status` | conditional | [modules/supportIndividual](../modules/supportIndividual/README.md) | support-individual-track (projected-response) |
| `POST` | `/api/support/individual/store` | anonymous-submission | [modules/supportIndividual](../modules/supportIndividual/README.md) | support-individual (profile-contract) |
| `POST` | `/api/support/institutional/status` | conditional | [modules/supportInstitutional](../modules/supportInstitutional/README.md) | support-institutional-track (projected-response) |
| `POST` | `/api/support/institutional/store` | anonymous-submission | [modules/supportInstitutional](../modules/supportInstitutional/README.md) | support-institution (profile-contract) |
| `GET, HEAD` | `/api/support/operation-receipts/{token}` | conditional | [modules/supportIndividual](../modules/supportIndividual/README.md) | support-operation-receipt (projected-response) |
| `GET, HEAD` | `/api/support/settings` | anonymous-read | [core/site](../core/site.md) | support-settings (projected-response) |
| `POST` | `/api/support/workflow/upload` | conditional | [modules/supportIndividual](../modules/supportIndividual/README.md) | support-workflow-upload (profile-contract) |
| `GET, HEAD` | `/api/system-content/{key}` | anonymous-read | [core/site](../core/site.md) | system-content (projected-response) |
| `GET, HEAD` | `/api/tour-guides` | anonymous-read | [modules/tourGuides](../modules/tourGuides/README.md) | tour-guides (projected-response) |
| `GET, HEAD` | `/api/tour-guides/{slug}` | anonymous-read | [modules/tourGuides](../modules/tourGuides/README.md) | tour-guide-detail (projected-response) |
| `POST` | `/api/tour-requests` | server-bff | [modules/tourGuides](../modules/tourGuides/README.md) | guided-tour-request (projected-response) |
| `POST` | `/api/tourism/bookings` | anonymous-submission | [modules/tourism](../modules/tourism/README.md) | tourism-booking (projected-response) |
| `POST` | `/api/tourism/bookings/status` | conditional | [modules/tourism](../modules/tourism/README.md) | tourism-track (projected-response) |
| `GET, HEAD` | `/api/tourism/guide-tours/{tour}/availability` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-guide-availability (projected-response) |
| `GET, HEAD` | `/api/tourism/guides` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-guides (projected-response) |
| `GET, HEAD` | `/api/tourism/guides/{guide}` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-guide-detail (projected-response) |
| `GET, HEAD` | `/api/tourism/guides/{guide}/tours` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-guide-tours (projected-response) |
| `GET, HEAD` | `/api/tourism/packages` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-packages (projected-response) |
| `GET, HEAD` | `/api/tourism/packages/{package}` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-package (projected-response) |
| `GET, HEAD` | `/api/tourism/packages/{package}/slots` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-package-slots (projected-response) |
| `GET, HEAD` | `/api/tourism/past-trips` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-past-trips (projected-response) |
| `GET, HEAD` | `/api/tourism/past-trips/{trip}` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourism-past-trip (projected-response) |
| `GET, HEAD` | `/api/user` | customer-authentication | — | Legacy raw current-user projection duplicates the documented profile read |
| `POST` | `/api/v1/admin/ai-content/generate` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/v1/admin/ai-image/presets` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/v1/admin/ai-image/requests` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/v1/admin/ai-image/requests/{requestUuid}` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/v1/admin/ai-image/requests/{requestUuid}/approve` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/v1/admin/ai-image/requests/{requestUuid}/cancel` | administrative | — | Dashboard and staff surface |
| `POST` | `/api/v1/admin/ai-image/requests/{requestUuid}/refine` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/v1/admin/ai-image/requests/{requestUuid}/variants` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/validate-token` | customer-authentication | — | Legacy validateToken returns the same raw user scope as the documented profile, with token validity covered by check-token |
| `POST` | `/api/visual-upload-chunks` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/visuals` | anonymous-read | [modules/legacyVisuals](../modules/legacyVisuals/README.md) | visuals (projected-response) |
| `POST` | `/api/visuals` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/visuals/{visual}` | anonymous-read | [modules/legacyVisuals](../modules/legacyVisuals/README.md) | legacy-visual-detail (projected-response) |
| `PUT, POST` | `/api/visuals/{visual}` | administrative | — | Dashboard and staff surface |
| `DELETE` | `/api/visuals/{visual}` | administrative | — | Dashboard and staff surface |
| `GET, HEAD` | `/api/website` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourist-website (projected-response) |
| `GET, HEAD` | `/api/website/news/{slug}` | anonymous-read | [modules/tourism](../modules/tourism/README.md) | tourist-website-news (projected-response) |
| `GET, HEAD` | `/api/wishlist` | authenticated-customer | [modules/store](../modules/store/README.md) | store-wishlist-list (projected-response) |
| `POST` | `/api/wishlist` | authenticated-customer | [modules/store](../modules/store/README.md) | store-wishlist-save (projected-response) |
| `DELETE` | `/api/wishlist/{wishlist}` | authenticated-customer | [modules/store](../modules/store/README.md) | store-wishlist-delete (projected-response) |
| `GET, HEAD` | `/robots.txt` | anonymous-read | [core/discovery](../core/discovery.md) | robots (source-projection) |
| `GET, HEAD` | `/sanctum/csrf-cookie` | operational | — | Framework, status or private storage route |
| `GET, HEAD` | `/sitemap.xml` | anonymous-read | [core/discovery](../core/discovery.md) | sitemap (source-projection) |
| `GET, HEAD` | `/storage/{path}` | operational | — | Framework, status or private storage route |
| `GET, HEAD` | `/up` | operational | — | Framework, status or private storage route |
| `GET, HEAD` | `/{fallbackPlaceholder}` | operational | — | Framework, status or private storage route |
| `POST` | `/api/public/feedback-submissions` | anonymous-submission | [modules/feedback](../modules/feedback/README.md) | feedback-submit (default-profile) |
