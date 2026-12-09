# Contract coverage

This report counts unique framework route registrations across the three pinned profiles. Multiple verbs collapsed into one route row, including HEAD, count once. A deployment variant with different middleware can produce a second row. JSON lists the exact method, path, middleware and controller.

| Profile | Route rows |
|---|---:|
| runtime | 1072 |
| legacyDefaults | 1019 |
| touristMecca | 1072 |

| Category | Route rows | Rows with schema operations | Classified exclusions | Contract gaps |
|---|---:|---:|---:|---:|
| administrative | 759 | 0 | 759 | 0 |
| anonymous-read | 134 | 134 | 0 | 0 |
| anonymous-submission | 33 | 33 | 0 | 0 |
| authenticated-customer | 100 | 92 | 8 | 0 |
| conditional | 19 | 19 | 0 | 0 |
| customer-authentication | 6 | 3 | 3 | 0 |
| operational | 16 | 0 | 16 | 0 |
| server-bff | 6 | 6 | 0 | 0 |
| **Total** | 1073 | 287 | 786 | 0 |

The OpenAPI surface lists 290 operations. 230 have at least one recorded MySQL HTTP scenario and 209 have a schema-checked 2xx response. 11 have a successful binary HTTP assertion. 9 have only non-2xx MySQL observations. 3 have source inspection as their only evidence. The replay contains 370 scenarios, including one administrative authentication boundary outside OpenAPI.

| Supplemental pinned Backend proof | Test cases | Referenced operations |
|---|---:|---:|
| existing-feature-test | 136 | 135 |
| fake-provider | 11 | 3 |
| synthetic-settlement-and-mail | 8 | 10 |
| mock-provider-http | 9 | 2 |
| existing-service-test | 2 | 1 |

Two guest payment operations also have exact Backend evidence from the [Sprint 1 MySQL replay](sprint1-payment-evidence.json). The cited earlier run used fake gateways and recorded 82 cases.

The supplemental suites exercise the operations named in the [feature evidence](feature-suites-evidence.json). They verify the covered behaviors and do not imply a schema-checked MySQL success. Local provider substitutes and synthetic settlement have no live-provider certification.

| Contract depth | Operations |
|---|---:|
| bibliographic-projection | 2 |
| closed-envelope | 2 |
| default-profile | 1 |
| profile-contract | 3 |
| projected-response | 270 |
| source-profile | 4 |
| source-projection | 8 |

Empty-envelope and closed-envelope checks cover the named scenario. Collection item fields, filters and reachable success states may still need a non-empty fixture and review. Error-only and request-and-errors operations record the relevant boundary and omit unfinished success shapes. Projected-response operations carry a canonical response projection and may cover a subset of request profiles.

The directory gives reasons for administrative, operational, generic authentication, private provider exclusions. Contract gaps are visible for routes plausibly used by a Frontend and need operation-level analysis. A module or workflow link points to integration context and does not assert a complete route contract.

Runtime evidence uses disposable MySQL 8.4.11. Enabled external payments, AI/provider integrations, mail delivery, and deployment-specific behavior beyond the named scenarios have no execution proof here.

[Endpoint directory](ENDPOINTS.md) · [Source inventory](routes.json) · [OpenAPI](openapi.json) · [Scenarios](runtime-evidence.json)
