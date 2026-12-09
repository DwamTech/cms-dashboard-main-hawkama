# Store and customer orders

Registry key store. Catalogue and locations are public. Cart, addresses, quote, order and invoice operations require applicable customer authentication and ownership.

See the [store workflow](../../workflows/store.md).

## Availability

- Activation setting dashboard_module:store. Legacy configuration none declared.
- Schema tables products, product_images, product_categories, product_category, product_variants, carts, cart_items, orders, order_items, invoices, coupons, return_requests, user_addresses, credit_notes, commerce_settings, delivery_zones, store_customer_notifications, store_password_reset_otps. The [generated registry](../../MODULE_REGISTRY.json) lists required columns.
- External dependencies None declared.
- Public scopes None declared. Intake setting none declared.

The source is config/dashboard_modules.php, config/dashboard_module_runtime.php and app/Support/DashboardModules.php. Resolve paths, methods and guards in the [route directory](../../contracts/ENDPOINTS.md). Use the controller attached to the inventory entry when auditing a discrepancy.

## Acceptance

Check live availability, publication and intake. Validate fixture behavior and the relevant items in the [Frontend checklist](../../checklists/frontend-acceptance.md).
