# Authenticated document conversations

Registry key aiDocuments. Optional library conversation endpoints require an eligible book, caller ownership, the configured provider and pgvector. External provider execution was outside the synthetic runtime.

## Availability

- Activation setting dashboard_module:aiDocuments. Legacy configuration ai_documents.enabled.
- Schema tables books, ai_documents, ai_document_versions, ai_document_chunks, ai_usage_records, ai_document_chat_requests, ai_conversations, ai_conversation_messages. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies database:pgsql+pgvector, ai_documents (valid provider configuration).
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
