import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { exerciseDonations } from "./runtime-donations.mjs";
import { exerciseSupport } from "./runtime-support.mjs";
import { exerciseLegacy } from "./runtime-legacy.mjs";
import { exerciseGuide } from "./runtime-guide.mjs";
import { exerciseScience } from "./runtime-science.mjs";
import { exerciseStore } from "./runtime-store.mjs";
import { createValidators, map, read } from "./validation.mjs";

const [origin, backend, uuid, output, group] = process.argv.slice(2);
const base = new URL(origin);
assert.match(origin, /^http:\/\/127\.0\.0\.1:[1-9]\d*$/);
assert.match(uuid, /^[a-f0-9-]{36}$/);
assert(output, "Supply an evidence output path");
function fixture(phase, ...args) {
  const capturesOutput = ["public-pages", "legacy-issue-ids"].includes(phase);
  return execFileSync("php", [
    fileURLToPath(new URL("tests/fixtures.php", map)), backend, phase, uuid, ...args,
  ], { cwd: backend, stdio: capturesOutput ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8" });
}
const contracts = read("contracts/operations.json");
const validate = createValidators();
const proof = [];
const json = { "Content-Type": "application/json" };
const donationHeaders = { ...json, "Idempotency-Key": "b36bb625-9a33-4f00-b80d-665dd3b55ccd" };
const donationBody = { name: "Synthetic Example", email: "donor@example.test", phone: "2025550101", amount: "5.00" };

async function probe({ id, operation, path, status = 200, method = "GET", options = {}, verify, binary = false, format = "json" }) {
  assert(path.startsWith("/") && !path.startsWith("//"), id);
  const response = await fetch(new URL(path, base), {
    ...options, method, redirect: "manual", signal: AbortSignal.timeout(15000),
    headers: { Accept: "application/json", ...options.headers },
  });
  assert.equal(response.status, status, id);
  const body = status === 204 || status === 304 ? null : binary ? await response.arrayBuffer() : await response[format]();
  if (verify) verify(body, response.headers);
  const schema = contracts[operation]?.responses?.[status];
  if (schema && !binary && status !== 304) validate(schema, body, id);
  proof.push({ id, operation, status, schema: binary ? null : schema ?? null });
  return { body, headers: response.headers };
}

const get = (id, operation, path, verify, status) => probe({ id, operation, path, verify, status });
const post = (id, operation, path, body, status, verify, headers = json) => probe({
  id, operation, path, status, method: "POST", options: { headers, body: JSON.stringify(body) }, verify,
});
function saveEvidence() {
  writeFileSync(output, JSON.stringify(proof, null, 2) + "\n");
  console.log("Loopback MySQL HTTP contract scenarios passed: " + proof.length);
}

if (group?.startsWith("support:")) {
  fixture("independent-http-journey");
  await exerciseSupport(probe, fixture, group.split(":")[1]);
  saveEvidence();
  process.exit(0);
}

if (group === "donations") {
  await exerciseDonations(probe, fixture, origin);
  saveEvidence();
  process.exit(0);
}

if (group === "legacy-content") {
  await exerciseLegacy(probe, fixture);
  saveEvidence();
  process.exit(0);
}

if (group === "guide") {
  await exerciseGuide(probe, fixture);
  saveEvidence();
  process.exit(0);
}

if (group === "science") {
  await exerciseScience(probe, fixture);
  saveEvidence();
  process.exit(0);
}

if (group === "store") {
  await exerciseStore(probe, fixture);
  saveEvidence();
  process.exit(0);
}

for (const [id, c] of Object.entries(contracts)) {
  if (c.scenario === "empty-read") {
    await get(id, id, c.path, (body) => {
      const list = c.collection === "root" ? body : body[c.collection];
      assert.deepEqual(list, [], id);
    });
  }
}
const identity = await get("identity-configured", "site-identity", "/api/site-identity", ({ data }, headers) => {
  assert.equal(data.name.en, "Synthetic Org");
  assert.equal(data.source, "cms");
  assert.match(headers.get("cache-control"), /max-age=300/);
  assert(headers.get("etag"));
});
await probe({
  id: "identity-etag", operation: "site-identity", path: "/api/site-identity", status: 304,
  options: { headers: { "If-None-Match": identity.headers.get("etag") } },
});
for (const field of ["logo_url", "logo_dark_url", "favicon_url"]) {
  const asset = new URL(identity.body.data[field]);
  assert.equal(asset.origin, origin);
  assert(asset.pathname.startsWith("/storage/site-identity/"));
  await probe({
    id: field, operation: "site-identity", path: asset.pathname, binary: true,
    verify: (_, headers) => assert.match(headers.get("content-type"), /^image\/(webp|png)$/),
  });
}
await get("contact-two-channels", "site-contact", "/api/site-contact", (body) => {
  assert.equal(body.telegram_channels.length, 2);
  assert.equal(body.telegram_channels[1].label, null);
  assert.equal(body.business_details.email, "info@example.test");
  assert.equal(body.social.telegram, body.telegram_channels[0].url);
});
for (const id of ["site-contact-business", "site-contact-phones", "site-contact-social", "library-navigation", "library-stats", "site-statistics"]) {
  await get(id, id, contracts[id].path);
}
await get("modules-active", "dashboard-modules", "/api/dashboard-modules", (body) => {
  assert.equal(body.runtime_managed, true);
  assert.equal(body.modules.articles, true);
  assert.equal(body.modules.aiDocuments, false);
});
await get("site-open", "site-status", "/api/site/status", (body) => assert.equal(body.status, "open"));
await get("intake-open", "support-availability", "/api/support/availability", ({ data }, headers) => {
  assert.equal(data.individuals_enabled, true);
  assert.match(headers.get("cache-control"), /no-store/);
});
for (const key of ["site_identity", "about_waqf", "masaref_alre3", "synthetic_unknown"]) {
  await get("system-" + key, "system-content", "/api/system-content/" + key, (body) =>
    assert.deepEqual(body, { key, content: "", exists: false }));
}
await fixture("system-public");
await get("system-public-content", "system-content", "/api/system-content/about_waqf",
  (body) => { assert.equal(body.content, "<p>Synthetic overview.</p>"); assert(!("exists" in body)); });
await get("admin-anonymous", "admin-auth-boundary", "/api/admin/site-identity", (body) => assert(body.message), 401);
await get("store-anonymous", "orders", "/api/orders", (body) => assert(body.message), 401);
await get("missing-book", "library-book", "/api/library/books/cms-map-missing", null, 404);
await fixture("library");
await get("library-search", "library-books", "/api/library/books?per_page=1&search=cms-map",
  (body) => { assert.equal(body.total, 1); assert.equal(body.data[0].pages_count, 248); });
const book = await get("library-slug", "library-book", "/api/library/books/cms-map-book",
  (body) => { assert.equal(body.book.slug, "cms-map-book"); assert.equal(body.book.source_type, "link"); });
await get("library-id", "library-book", "/api/library/books/" + book.body.book.id,
  (body) => assert.equal(body.book.slug, "cms-map-book"));
await get("library-draft", "library-book", "/api/library/books/cms-map-unpublished-book", null, 404);
await get("missing-page", "page-resolver", "/api/public/pages/resolve?path=%2Fcms-map-missing", null, 404);
await get("missing-booking", "booking-track", "/api/bookings/track/cms-map-missing", null, 404);
await get("booking-invalid-query", "booking-availability", "/api/bookings/availability", (body) => assert(body.errors), 422);
const start = new Date();
start.setUTCDate(start.getUTCDate() + 3);
const date = start.toISOString().slice(0, 10);
const end = new Date(start);
end.setUTCDate(end.getUTCDate() + 2);
await get("booking-closed", "booking-availability", "/api/bookings/availability?from=" + date + "&to=" + end.toISOString().slice(0, 10),
  (body) => assert.equal(body.meta.booking_enabled, false));
await get("booking-day-closed", "booking-day", "/api/bookings/availability/" + date, (body) => assert.equal(body.meta.booking_enabled, false));
await fixture("booking", date);
const slots = await get("booking-day-open", "booking-day", "/api/bookings/availability/" + date, (body) => {
  assert.equal(body.meta.booking_enabled, true);
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].remaining_capacity, 4);
});
const bookingForm = { booking_slot_id: slots.body.data[0].id, name: "Synthetic Applicant", phone: "2025550101", party_size: 2 };
const booking = await post("booking-submit", "booking-submit", "/api/bookings", bookingForm, 201,
  ({ data }) => { assert.equal(data.status, "pending"); assert.equal(data.party_size, 2); });
await post("booking-over-capacity", "booking-submit", "/api/bookings", { ...bookingForm, party_size: 8 }, 422,
  (body) => assert(body.errors.party_size || body.errors.booking_slot_id));
await get("booking-track", "booking-track", "/api/bookings/track/" + encodeURIComponent(booking.body.data.booking_reference),
  ({ data }) => { assert.equal(data.status, "pending"); assert.equal(data.party_size, 2); assert(!("phone" in data)); });
await get("search-preview-empty", "search-preview", "/api/search?q=cmsmapmissing&modules=articles",
  (body, headers) => { assert.equal(body.total_results, 0); assert.match(headers.get("cache-control"), /no-store/); });
await get("search-results-empty", "search-results", "/api/search/results?q=cmsmapmissing&module=articles",
  (body) => { assert.deepEqual(body.data, []); assert.equal(body.meta.total, 0); });
await get("search-invalid", "search-results", "/api/search/results?q=x", (body) => assert(body.errors.q), 422);
await get("seo-missing", "seo-meta", "/api/seo/meta?type=article&slug=cmsmapmissing", null, 404);
await get("seo-invalid", "seo-meta", "/api/seo/meta", (body) => assert(body.errors.type), 422);
await probe({ id: "sitemap-xml", operation: "sitemap", path: "/sitemap.xml", format: "text",
  verify: (body, headers) => { assert.match(headers.get("content-type"), /^application\/xml/); assert.match(body, /<urlset\b/); } });
await probe({ id: "robots-text", operation: "robots", path: "/robots.txt", format: "text",
  verify: (body, headers) => { assert.match(headers.get("content-type"), /^text\/plain/); assert.match(body, /^User-agent:/m); } });
await fixture("seed");
await get("news-home", "news-home", "/api/site-articles/home", (body) => assert.equal(body.data.length, 2));
for (const page of [1, 2]) {
  await get("news-page-" + page, "news-list", "/api/site-articles/items?per_page=1&page=" + page, (body) => {
    assert.equal(body.meta.current_page, page);
    assert.equal(body.meta.total, 2);
    assert.equal(body.data.length, 1);
  });
}
await get("news-search", "news-list", "/api/site-articles/items?search=cms-map-related",
  (body) => assert.deepEqual(body.data.map((item) => item.slug), ["cms-map-related"]));
const article = await get("news-detail", "news-detail", "/api/site-articles/items/cms-map-news", (body) => assert.equal(body.data.slug, "cms-map-news"));
await get("news-missing", "news-detail", "/api/site-articles/items/cms-map-missing", null, 404);
await get("news-invalid", "news-list", "/api/site-articles/items?per_page=25", (body) => assert(body.errors.per_page), 422);
await post("news-view", "news-view", "/api/site-articles/items/cms-map-news/view", {}, 200, (body) => assert(body.data.counted));
const commentsPath = "/api/comments/site_article/" + article.body.data.id;
await post("comment-submit", "comment-submit", commentsPath, { body: "Synthetic fixture comment." }, 201,
  (body) => assert.equal(body.data.status, "pending"));
await get("comments-pending-private", "comments-list", commentsPath, (body) => assert.deepEqual(body.data, []));
await post("support-invalid", "support-individual", "/api/support/individual/store", {}, 422, (body) => assert(body.errors.full_name));
const supportForm = new FormData();
for (const [key, value] of Object.entries({
  full_name: "Synthetic Example Fixture Applicant", national_id: "fixture-id",
  gender: "female", nationality: "Synthetic", region: "Test Region", detailed_address: "Test address",
  phone_number: "+97310000000", is_whatsapp_available: "0", marital_status: "single", family_members_count: "1",
  income_sources: "Synthetic", total_household_income: "0", bank_name: "Synthetic Bank", bank_account_number: "fixture-bank",
})) supportForm.set(key, value);
const image = readFileSync(new URL(identity.body.data.favicon_url).pathname.replace(/^\/storage\//, backend + "/public/storage/"));
supportForm.set("identity_image_path", new Blob([image], { type: "image/png" }), "synthetic.png");
const support = await probe({
  id: "support-submit", operation: "support-individual", path: "/api/support/individual/store",
  method: "POST", options: { body: supportForm }, status: 201,
  verify: (body) => { assert.match(body.request_number, /^\d+$/); assert.equal(body.phone_number, "+97310000000"); },
});
const tracking = { request_number: support.body.request_number, phone_number: support.body.phone_number };
await post("support-match", "support-individual-track", "/api/support/individual/status", tracking, 200,
  (body, headers) => { assert.equal(body.status, "pending"); assert.match(headers.get("cache-control"), /no-store/); assert(!("identity_image_path" in body)); });
await post("support-mismatch", "support-individual-track", "/api/support/individual/status",
  { ...tracking, phone_number: "+97310000001" }, 404);
await post("prefill-inactive", "beneficiary-prefill", "/api/support/beneficiary-prefill/individual", {}, 404);
await post("tourism-invalid", "tourism-booking", "/api/tourism/bookings", {}, 422, (body) => assert(body.errors.booking_type));
await fixture("tourism");
const packageList = await get("tourism-package-list", "tourism-packages", "/api/tourism/packages",
  (body) => assert.equal(body.length, 1));
const packagePath = "/api/tourism/packages/" + packageList.body[0].id;
await get("tourism-package-detail", "tourism-package", packagePath,
  (body) => assert.equal(body.name, "Synthetic Package"));
const packageSlots = await get("tourism-package-slots", "tourism-package-slots", packagePath + "/slots",
  (body) => { assert.equal(body.length, 1); assert.equal(body[0].available_seats, 2); });
const tourForm = {
  booking_type: "package", package_slot_id: packageSlots.body[0].id, name: "Synthetic Visitor", age: 30,
  gender: "female", phone: "2025550101", adults_count: 1, children_count: 1,
  has_health_condition: false, terms_accepted: true,
};
const tour = await post("tourism-booking", "tourism-booking", "/api/tourism/bookings", tourForm, 201,
  (body) => { assert.equal(body.data.status, "pending"); assert.equal(body.data.total_amount, "125.00"); });
await post("tourism-slot-full", "tourism-booking", "/api/tourism/bookings", tourForm, 409);
await post("tourism-track", "tourism-track", "/api/tourism/bookings/status", { reference: tour.body.data.booking_number, phone: tourForm.phone }, 200,
  ({ data }) => { assert.equal(data.status, "pending"); assert(!("phone" in data)); });
await post("tourism-track-mismatch", "tourism-track", "/api/tourism/bookings/status",
  { reference: tour.body.data.booking_number, phone: "2025550102" }, 404);
await post("feedback-rating", "feedback-submit", "/api/public/feedback-submissions", { type: "rating", rating: 4 }, 201,
  (body) => { assert.equal(body.status, "new"); assert.match(body.request_number, /^FBK-/); });
await post("feedback-invalid", "feedback-submit", "/api/public/feedback-submissions", { type: "rating", rating: 9 }, 422,
  (body) => assert(body.errors.rating));
await post("donation-no-header", "donation-intent", "/api/donations", donationBody, 422, (body) => assert(body.errors.idempotency_key));
await post("donation-intent", "donation-intent", "/api/donations", donationBody, 201, (body, headers) => {
  assert.match(body.data.reference, /^DON-/);
  assert.equal(body.data.amount_minor, 500);
  assert.equal(body.data.is_general, true);
  assert(headers.getSetCookie().length > 0);
}, donationHeaders);
for (const exercise of [exerciseStore, exerciseDonations, exerciseScience, exerciseGuide, exerciseLegacy]) {
  fixture("independent-http-journey");
  await exercise(probe, fixture, origin);
}
await fixture("close");
await get("site-closed", "site-status", "/api/site/status", (body) => assert.equal(body.status, "closed"));
await get("intake-closed", "support-availability", "/api/support/availability",
  (body) => assert.equal(body.data.individuals_enabled, false));
await post("support-closed", "support-individual", "/api/support/individual/store", {}, 403);
await fixture("disable");
await get("news-disabled", "news-list", "/api/site-articles/items", null, 403);
await get("modules-disabled", "dashboard-modules", "/api/dashboard-modules", (body) => assert.equal(body.modules.articles, false));
await fixture("fallback");
await get("identity-fallback", "site-identity", "/api/site-identity", ({ data }) => {
  assert.equal(data.source, "fallback");
  assert.deepEqual(data.name, { ar: null, en: null });
  for (const field of ["logo_url", "logo_dark_url", "favicon_url"]) assert.equal(data[field], null);
});
saveEvidence();
