import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

export async function exerciseStore(probe, fixture) {
  const run = randomBytes(8).toString("hex");
  const email = "cms-map-store-" + run + "@example.test";
  const editedEmail = "cms-map-store-" + run + "-changed@example.test";
  const otherEmail = "cms-map-other-" + run + "@example.test";
  const password = randomBytes(16).toString("hex");
  const editedPassword = randomBytes(16).toString("hex");
  const resetPassword = randomBytes(16).toString("hex");

  async function call(id, operation, method, url, config = {}) {
    const { status, input, token, verify, binary, extraHeaders } = config;
    const headers = { ...extraHeaders };
    if (token) headers.Authorization = "Bearer " + token;
    if (input !== undefined) headers["Content-Type"] = "application/json";
    return probe({
      id, operation, method, path: url, status, verify, binary,
      options: { headers, ...(input === undefined ? {} : { body: JSON.stringify(input) }) },
    });
  }

  const auth = "/api/store/auth/";
  const register = (label, email) => call(label, "store-auth-register", "POST", auth + "register", {
    status: 201,
    input: { name: "Synthetic Store Buyer", email, password, password_confirmation: password },
    verify: (body) => {
      assert.equal(body.customer.email, email);
      assert(typeof body.token === "string" && body.token.includes("|"), "Store customer must receive a bearer token");
    },
  });

  const buyer = await register("store-registration", email);
  const other = await register("store-other-buyer", otherEmail);
  const token = buyer.body.token;
  const otherToken = other.body.token;
  const asBuyer = { token };
  const asOther = { token: otherToken };
  await call("store-me-anonymous", "store-auth-me", "GET", auth + "me", { status: 401 });
  await call("store-me", "store-auth-me", "GET", auth + "me", {
    ...asBuyer, verify: (body) => assert.equal(body.customer.email, email),
  });
  await call("store-login-invalid", "store-auth-login", "POST", auth + "login", {
    status: 401, input: { email, password: editedPassword },
  });
  await call("store-login", "store-auth-login", "POST", auth + "login", {
    input: { email, password }, verify: (body) => assert.equal(body.customer.email, email),
  });
  await call("store-profile", "store-auth-profile", "PATCH", auth + "profile", {
    ...asBuyer, input: { name: "Synthetic Store Buyer Updated", email: editedEmail.toUpperCase() },
    verify: (body) => assert.equal(body.customer.email, editedEmail),
  });
  await call("store-password-invalid", "store-auth-password", "PUT", auth + "password", {
    ...asBuyer, status: 422,
    input: { current_password: resetPassword, password: editedPassword, password_confirmation: editedPassword },
  });
  await call("store-password", "store-auth-password", "PUT", auth + "password", {
    ...asBuyer, input: { current_password: password, password: editedPassword, password_confirmation: editedPassword },
  });
  await call("store-auth-forgot-password", "store-auth-forgot-password", "POST", auth + "forgot-password", {
    input: { email: editedEmail },
  });
  await fixture("store-reset-code", editedEmail);
  const resetForm = { email: editedEmail, otp: "000000", password: resetPassword, password_confirmation: resetPassword };
  await call("store-auth-reset-invalid", "store-auth-reset-password", "POST", auth + "reset-password", {
    status: 422, input: { ...resetForm, otp: "111111" },
  });
  await call("store-auth-reset-password", "store-auth-reset-password", "POST", auth + "reset-password", { input: resetForm });
  await call("store-reset-revokes", "store-auth-me", "GET", auth + "me", { ...asBuyer, status: 401 });
  const session = await call("store-login-after-reset", "store-auth-login", "POST", auth + "login", {
    input: { email: editedEmail, password: resetPassword },
  });
  asBuyer.token = session.body.token;

  await fixture("store-catalog");
  const govs = await call("store-governorates", "locations-governorates", "GET", "/api/locations/governorates");
  const gov = govs.body.data.find((row) => row.code === "cms-map");
  assert(gov, "Synthetic governorate should appear");
  const cities = await call("store-cities", "store-location-cities", "GET", "/api/locations/governorates/" + gov.id + "/cities");
  const city = cities.body.data.find((row) => row.code === "cms-map");
  assert(city, "Synthetic city should appear");
  const areas = await call("store-areas", "store-location-areas", "GET", "/api/locations/cities/" + city.id + "/areas", {
    verify: (body) => {
      assert.equal(body.data.length, 1);
      assert.equal(body.data[0].code, "cms-map");
    },
  });
  const addressForm = {
    governorate_id: gov.id, city_id: city.id, area_id: areas.body.data[0].id,
    recipient_name: "Synthetic Store Buyer", phone: "2025550101", street: "Synthetic street",
  };
  const address1 = await call("store-address-create", "store-address-create", "POST", "/api/addresses", {
    ...asBuyer, status: 201, input: addressForm, verify: (body) => assert(body.data.is_default),
  });
  const address2 = await call("store-address-secondary", "store-address-create", "POST", "/api/addresses", {
    ...asBuyer, status: 201, input: { ...addressForm, street: "Second Synthetic street" },
    verify: (body) => assert(!body.data.is_default),
  });
  const addressUrl = "/api/addresses/" + address2.body.data.id;
  await call("store-address-default", "store-address-default", "PATCH", addressUrl + "/default", {
    ...asBuyer, verify: (body) => assert(body.data.is_default),
  });
  await call("store-address-list", "store-address-list", "GET", "/api/addresses", {
    ...asBuyer, verify: (body) => assert.equal(body.data[0].id, address2.body.data.id),
  });
  await call("store-address-read", "store-address-get", "GET", addressUrl, {
    ...asBuyer, verify: (body) => assert.equal(body.data.city_id, city.id),
  });
  await call("store-address-other", "store-address-get", "GET", addressUrl, { ...asOther, status: 404 });
  await call("store-address-update", "store-address-update", "PATCH", addressUrl, {
    ...asBuyer, input: { label: "Synthetic update" }, verify: (body) => assert.equal(body.data.label, "Synthetic update"),
  });
  await call("store-address-incomplete-hierarchy", "store-address-update", "PATCH", addressUrl, {
    ...asBuyer, status: 422, input: { city_id: city.id },
  });
  await call("store-address-delete", "store-address-delete", "DELETE", addressUrl, { ...asBuyer, status: 204 });
  await call("store-address-promote-next", "store-address-get", "GET", "/api/addresses/" + address1.body.data.id, {
    ...asBuyer, verify: (body) => assert(body.data.is_default),
  });

  const catalog = await call("store-catalog-filter", "products", "GET", "/api/products?q=CMS-MAP-CATALOG", {
    verify: (body) => assert.equal(body.data.length, 1),
  });
  const product = await call("store-product", "store-product", "GET", "/api/products/" + catalog.body.data[0].slug, {
    verify: (body) => {
      assert.equal(body.data.slug, "cms-map-product");
      assert.equal(body.data.display_price, "12.00");
      assert(!("status" in body.data));
    },
  });
  const productId = product.body.data.id;
  await call("store-cart-empty", "store-cart-get", "GET", "/api/cart", {
    ...asBuyer, verify: (body) => assert.equal(body.data.items_count, 0),
  });
  const line = { product_id: productId, quantity: 2 };
  const cart = await call("store-cart-set", "store-cart-set", "POST", "/api/cart/items", {
    ...asBuyer, input: line, verify: (body) => assert.equal(body.data.subtotal, "24.00"),
  });
  const lineUrl = "/api/cart/items/" + cart.body.data.items[0].id;
  await call("store-cart-increment", "store-cart-increment", "POST", "/api/cart/items/increment", {
    ...asBuyer, input: line, verify: (body) => assert.equal(body.data.quantity_count, 4),
  });
  await call("store-cart-stock-validation", "store-cart-update", "PATCH", lineUrl, {
    ...asBuyer, status: 422, input: { quantity: 9 },
  });
  await call("store-cart-other", "store-cart-update", "PATCH", lineUrl, {
    ...asOther, status: 404, input: { quantity: 1 },
  });
  await call("store-cart-update", "store-cart-update", "PATCH", lineUrl, {
    ...asBuyer, input: { quantity: 3 }, verify: (body) => assert.equal(body.data.quantity_count, 3),
  });
  const merge = { merge_token: "cms-map-merge-" + run, items: [{ product_id: productId, quantity: 8 }] };
  for (const suffix of ["merge", "merge-replay"]) {
    await call("store-cart-" + suffix, "store-cart-merge", "POST", "/api/cart/merge", {
      ...asBuyer, input: merge, verify: ({ data }) => {
        assert.equal(data.cart.quantity_count, 8);
        assert.equal(data.merge_results[0].accepted_quantity, 5);
        assert.equal(data.merge_results[0].code, "QUANTITY_ADJUSTED");
      },
    });
  }
  await call("store-cart-delete", "store-cart-delete", "DELETE", lineUrl, {
    ...asBuyer, verify: (body) => assert.equal(body.data.quantity_count, 0),
  });
  await call("store-cart-clear", "store-cart-clear", "DELETE", "/api/cart/items", {
    ...asBuyer, verify: (body) => assert.equal(body.data.quantity_count, 0),
  });

  const wish = await call("store-wishlist-add", "store-wishlist-save", "POST", "/api/wishlist", {
    ...asBuyer, status: 201, input: { product_id: productId },
  });
  await call("store-wishlist-repeat", "store-wishlist-save", "POST", "/api/wishlist", {
    ...asBuyer, input: { product_id: productId }, verify: (body) => assert.equal(body.data.id, wish.body.data.id),
  });
  await call("store-wishlist-list", "store-wishlist-list", "GET", "/api/wishlist", {
    ...asBuyer, verify: (body) => assert.equal(body.data.length, 1),
  });
  await call("store-account-summary", "store-account-summary", "GET", "/api/store/account/summary", {
    ...asBuyer, verify: ({ data }) => { assert.equal(data.wishlist_count, 1); assert.equal(data.addresses_count, 1); },
  });
  await call("store-wishlist-delete", "store-wishlist-delete", "DELETE", "/api/wishlist/" + wish.body.data.id, asBuyer);
  await fixture("store-notices", editedEmail);
  const notices = await call("store-notifications", "store-notifications", "GET", "/api/customer-notifications", {
    ...asBuyer, verify: (body) => assert.equal(body.data.length, 2),
  });
  const noticeUrl = "/api/customer-notifications/" + notices.body.data[0].id + "/read";
  await call("store-notification-other", "store-notifications-read", "POST", noticeUrl, { ...asOther, status: 404 });
  await call("store-notification-read", "store-notifications-read", "POST", noticeUrl, {
    ...asBuyer, verify: (body) => assert(body.data.is_read),
  });
  await call("store-notifications-count", "store-notifications-count", "GET", "/api/customer-notifications/unread-count", {
    ...asBuyer, verify: (body) => assert.equal(body.data.count, 1),
  });
  await call("store-notifications-read-all", "store-notifications-read-all", "POST", "/api/customer-notifications/read-all", {
    ...asBuyer, verify: (body) => assert.equal(body.data.updated, 1),
  });
  await call("store-support", "store-support", "POST", "/api/store/support", {
    status: 201,
    input: { name: "Synthetic Buyer", subject: "Delivery question", message: "This is a synthetic Store enquiry." },
  });
  const idempotency = (action) => ({ "Idempotency-Key": "s2-map-" + action + "-" + run });
  const addressId = address1.body.data.id;
  await call("store-delivery-quote", "store-delivery-quote", "POST", "/api/delivery/quote", {
    ...asBuyer, input: { address_id: addressId }, verify: ({ data }) => assert.equal(data.shipping_amount, "5.00"),
  });
  await call("store-checkout-set", "store-cart-set", "POST", "/api/cart/items", {
    ...asBuyer, input: { product_id: productId, quantity: 1 },
  });
  await call("store-checkout-quote", "store-checkout-quote", "POST", "/api/checkout/quote", {
    ...asBuyer, input: { address_id: addressId }, verify: ({ data }) => assert.equal(data.total, "17.00"),
  });
  await call("store-online-order-disabled", "store-online-order", "POST", "/api/online-orders", {
    ...asBuyer, status: 503, extraHeaders: idempotency("online"),
    input: { address_id: addressId, billing: { first_name: "Synthetic", last_name: "Customer", country: "EG" } },
  });
  const checkoutConfig = {
    ...asBuyer, extraHeaders: idempotency("checkout"), input: { address_id: addressId, payment_method: "cash_on_delivery" },
  };
  const order = await call("store-checkout-cash", "store-checkout-cash", "POST", "/api/checkout", {
    ...checkoutConfig, status: 201, verify: ({ data }) => assert.equal(data.total, "17.00"),
  });
  const orderId = order.body.data.id;
  const orderUrl = "/api/orders/" + orderId;
  await call("store-checkout-replay", "store-checkout-cash", "POST", "/api/checkout", {
    ...checkoutConfig, verify: ({ data }) => assert.equal(data.id, orderId),
  });
  await call("store-orders", "orders", "GET", "/api/orders", {
    ...asBuyer, verify: ({ data }) => assert.equal(data[0].id, orderId),
  });
  await call("store-order", "store-order", "GET", orderUrl, {
    ...asBuyer, verify: ({ data }) => assert.equal(data.id, orderId),
  });
  await call("store-order-other", "store-order", "GET", orderUrl, { ...asOther, status: 404 });
  await call("store-order-tracking", "store-order-tracking", "GET", orderUrl + "/tracking", {
    ...asBuyer, verify: ({ data }) => assert.equal(data.current_status, "pending"),
  });
  await call("store-cash-has-no-checkout", "store-online-checkout", "POST", orderUrl + "/payment/checkout", { ...asBuyer, status: 422 });
  await call("store-confirm-pending", "store-order-confirm-receipt", "POST", orderUrl + "/confirm-receipt", { ...asBuyer, status: 422 });
  const invoice = await call("store-invoice", "store-invoice-latest", "GET", orderUrl + "/invoice", {
    ...asBuyer, verify: ({ data }) => assert.equal(data.order_id, orderId),
  });
  const invoiceVersion = orderUrl + "/invoices/" + invoice.body.data.id;
  await call("store-invoice-versions", "store-invoice-versions", "GET", orderUrl + "/invoices", asBuyer);
  await call("store-invoice-version", "store-invoice-version", "GET", invoiceVersion, asBuyer);
  await call("store-invoices", "store-invoices", "GET", "/api/invoices", asBuyer);
  const verifyPdf = (body, headers) => {
    assert(headers.get("content-type")?.startsWith("application/pdf"));
    assert.equal(Buffer.from(body).subarray(0, 5).toString("ascii"), "%PDF-");
  };
  await call("store-invoice-latest-pdf", "store-invoice-latest-pdf", "GET", orderUrl + "/invoice/pdf",
    { ...asBuyer, binary: true, verify: verifyPdf });
  await call("store-invoice-version-pdf", "store-invoice-version-pdf", "GET", invoiceVersion + "/pdf",
    { ...asBuyer, binary: true, verify: verifyPdf });

  await fixture("store-delivered", String(orderId));
  await call("store-order-confirm-received", "store-order-confirm-receipt", "POST", orderUrl + "/confirm-receipt", {
    ...asBuyer, verify: ({ data }) => assert.equal(data.status, "completed"),
  });
  const orderItem = order.body.data.items[0].id;
  const returnForm = { requested_resolution: "refund", items: [{ order_item_id: orderItem, quantity: 1, reason_code: "wrong_item" }] };
  const returned = await call("store-return-request", "store-return-create", "POST", orderUrl + "/returns", {
    ...asBuyer, status: 201, input: returnForm, verify: ({ data }) => assert.equal(data.status, "requested"),
  });
  const returnUrl = "/api/returns/" + returned.body.data.id;
  await call("store-returns-order", "store-return-for-order", "GET", orderUrl + "/returns", asBuyer);
  await call("store-returns-owned", "store-return-list", "GET", "/api/returns", asBuyer);
  await call("store-return-detail", "store-return-detail", "GET", returnUrl, asBuyer);
  await call("store-return-protected", "store-return-detail", "GET", returnUrl, { ...asOther, status: 404 });
  await call("store-return-destination", "store-return-refund-destination", "PATCH", returnUrl + "/refund-destination", {
    ...asBuyer, input: { preferred_method: "cash" }, verify: ({ data }) => assert(data.refund_destination.destination_complete),
  });
  await call("store-credit-note-not-issued", "store-credit-note", "GET", returnUrl + "/credit-note", { ...asBuyer, status: 404 });
  await call("store-credit-note-pdf-not-issued", "store-credit-note-download", "GET", returnUrl + "/credit-note/pdf", { ...asBuyer, status: 404 });
  await call("store-credit-notes", "store-credit-notes", "GET", "/api/credit-notes", asBuyer);
  await call("store-order-cancel-completed", "store-order-cancel", "POST", orderUrl + "/cancel", {
    ...asBuyer, status: 422, input: { reason: "Synthetic completed order" },
  });
  await call("store-logout", "store-auth-logout", "POST", auth + "logout", asBuyer);
  await call("store-logout-revokes", "store-auth-me", "GET", auth + "me", { ...asBuyer, status: 401 });
}
