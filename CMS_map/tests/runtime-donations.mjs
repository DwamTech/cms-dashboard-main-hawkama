import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";

export async function exerciseDonations(probe, fixture, origin) {
  const suffix = randomBytes(8).toString("hex");
  const email = "cms-map-donor-" + suffix + "@example.test";
  const stranger = "cms-map-donor-other-" + suffix + "@example.test";
  const password = randomBytes(16).toString("hex");
  const projectEndpoint = "/api/donation-projects";
  function call(id, operation, method, path, config = {}) {
    const { data, token, status, verify, binary, headers = {} } = config;
    const options = { headers: {
      ...headers,
      ...(token === undefined ? {} : { Authorization: "Bearer " + token }),
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
    } };
    if (data !== undefined) options.body = JSON.stringify(data);
    return probe({ id: "fundraising-" + id, operation, method, path, options, status, verify, binary });
  }
  await fixture("donation-project");
  const projects = await call("list", "donation-projects", "GET", projectEndpoint + "?state=active");
  const fixtureProject = projects.body.data.find((project) => project.reference === "CMS-MAP-DONATION");
  assert(fixtureProject?.accepts_donations);
  const projectPath = projectEndpoint + "/" + fixtureProject.id;
  const project = await call("detail", "donation-project-show", "GET", projectPath, {
    verify: ({ data }) => assert.equal(data.public_state, "active"),
  });
  const media = new URL(project.body.data.cover_image.url);
  assert.equal(media.origin, origin);
  await call("media", "donation-project-media", "GET", media.pathname, {
    binary: true, verify: (body, headers) => {
      assert.match(headers.get("content-type"), /^image\/png/);
      assert.match(headers.get("cache-control"), /must-revalidate/);
      assert.equal(Buffer.from(body).subarray(1, 4).toString("ascii"), "PNG");
    },
  });
  const updates = await call("updates", "donation-project-updates", "GET", projectPath + "/updates", {
    verify: ({ data }) => assert.equal(data.length, 1),
  });
  await call("update", "donation-project-update", "GET", projectPath + "/updates/" + updates.body.data[0].id, {
    verify: ({ data }) => assert.equal(data.title, "Synthetic published update"),
  });
  const register = (id, email) => call(id, "donor-register", "POST", "/api/donor/registration", {
    data: { name: "Synthetic Donor", email, password, password_confirmation: password },
    status: 201, verify: (body, headers) => {
      assert.equal(body.data.email, email);
      assert.match(headers.get("cache-control"), /no-store/);
    },
  });
  await register("register", email);
  const other = await register("other", stranger);
  const session = await call("login", "donor-login", "POST", "/api/donor/session", { data: { email, password } });
  const token = session.body.token;
  const owned = { token };
  await call("profile", "donor-profile", "GET", "/api/donor/profile", {
    ...owned, verify: ({ data }) => assert.equal(data.email, email),
  });
  await call("profile-update", "donor-profile-update", "PUT", "/api/donor/profile", {
    ...owned, data: { locale: "en", privacy_state: "private" }, verify: ({ data }) => assert.equal(data.privacy_state, "private"),
  });
  await call("preferences", "donor-preferences", "GET", "/api/donor/preferences", {
    ...owned, verify: ({ data }) => assert.equal(data.preferences.project_updates_consent, false),
  });
  await call("preferences-update", "donor-preferences-update", "PUT", "/api/donor/preferences", {
    ...owned, data: { project_updates_consent: true }, verify: ({ data }) => assert.equal(data.preferences.project_updates_consent, true),
  });
  const intentParams = {
    ...owned, data: { amount: "10.00", donation_project_id: project.body.data.id },
    headers: { "Idempotency-Key": randomUUID() },
  };
  const intent = await call("intent", "donor-intent", "POST", "/api/donor/donations", { ...intentParams, status: 201 });
  const intentId = intent.body.data.id;
  await call("intent-replay", "donor-intent", "POST", "/api/donor/donations", {
    ...intentParams, verify: ({ data }) => assert.equal(data.id, intentId),
  });
  const intentPath = "/api/donor/donations/" + intentId;
  await call("reserve", "donor-reserve", "POST", intentPath + "/reserve", {
    ...owned, verify: ({ data }) => assert.equal(data.reservation.state, "active"),
  });
  const historyPath = "/api/donor/contributions";
  await call("history", "donor-history", "GET", historyPath, {
    ...owned, verify: (body) => {
      assert.equal(body.data.length, 1);
      assert.equal(body.data[0].id, intentId);
      assert(!("checkout_review" in body));
    },
  });
  await call("history-detail", "donor-history-detail", "GET", historyPath + "/" + intentId, {
    ...owned, verify: (body) => {
      assert.equal(body.data.checkout.can_resume, false);
      assert.equal(body.checkout_review, null);
    },
  });
  await call("history-other", "donor-history-detail", "GET", historyPath + "/" + intentId, {
    token: other.body.token, status: 404,
  });
  await call("not-ready-checkout", "donor-checkout", "POST", intentPath + "/checkout", { ...owned, status: 409 });
  await call("cancel", "donor-cancel", "POST", intentPath + "/cancel", {
    ...owned, verify: ({ data }) => assert.equal(data.status, "cancelled"),
  });
  await call("recovery-opaque", "donation-receipt-request", "POST", "/api/donation-receipts/recovery-requests", {
    data: { receipt_number: "CMS-MAP-MISSING", email }, status: 202,
    verify: (_, headers) => assert.match(headers.get("cache-control"), /no-store/),
  });
  await call("recovery-invalid", "donation-receipt-exchange", "POST", "/api/donation-receipts/recovery-exchanges", {
    data: { token_id: randomUUID(), secret: "0".repeat(43) }, status: 404,
  });
  await call("receipt-missing", "donation-receipt", "GET", "/api/donation-receipts/" + randomUUID() + "/download", { status: 404 });
  await call("logout", "donor-logout", "POST", "/api/donor/logout", owned);
  await call("logout-revokes", "donor-profile", "GET", "/api/donor/profile", { ...owned, status: 401 });
}
