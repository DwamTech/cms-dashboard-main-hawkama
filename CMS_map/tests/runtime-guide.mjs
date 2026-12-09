import assert from "node:assert/strict";

export async function exerciseGuide(probe, fixture) {
  fixture("guide-portal");
  const call = (id, operation, path, { method = "GET", status = 200, input, token, verify } = {}) => probe({
    id, operation, path, method, status, verify,
    options: {
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      ...(input ? { body: JSON.stringify(input) } : {}),
    },
  });
  const signIn = (label, handle) => call(label, "guide-cms-sign-in", "/api/login", {
    method: "POST", input: { email: "cms-map-guide-" + handle + "@example.test", password: "SyntheticGuidePassword!47" },
  });
  const profile = "/api/guide/me";
  await call("guide-portal-anonymous", "guide-me", profile, { status: 401 });
  const { body: { token } } = await signIn("guide-portal-sign-in", "portal");
  const unlinked = await signIn("guide-unlinked-sign-in", "unlinked");
  await call("guide-portal-unlinked", "guide-me", profile, { token: unlinked.body.token, status: 403 });
  await call("guide-portal-session", "guide-cms-token-check", "/api/auth/check-token", { token });
  const { body: profileBody } = await call("guide-portal-profile", "guide-me", profile, { token });
  const tours = "/api/guide/tours";
  const draft = await call("guide-portal-create-tour", "guide-tour-create", tours, {
    token, method: "POST", status: 201, input: { title: "Synthetic guide tour", location: "Synthetic location", capacity: 5 },
    verify: ({ data }) => assert.equal(data.status, "draft"),
  });
  const tour = tours + "/" + draft.body.data.id;
  await call("guide-portal-view-tour", "guide-tour", tour, { token });
  await call("guide-portal-edit-tour-put", "guide-tour-edit-put", tour, {
    token, method: "PUT", input: { capacity: 6 }, verify: ({ data }) => assert.equal(data.capacity, 6),
  });
  await call("guide-portal-commission-history", "guide-commission-list", tour + "/commission", { token });
  const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  const slot = await call("guide-portal-slot-create", "guide-slot-create", tour + "/slots", {
    token, method: "POST", status: 201, input: { date, starts_at: "09:00", ends_at: "11:00", capacity: 4 },
  });
  const slotUrl = tour + "/slots/" + slot.body.data.id;
  await call("guide-portal-slot-list", "guide-slot-list", tour + "/slots", {
    token, verify: ({ data }) => assert.equal(data[0].id, slot.body.data.id),
  });
  await call("guide-portal-slot-edit-put", "guide-slot-edit-put", slotUrl, {
    token, method: "PUT", input: { capacity: 3 }, verify: ({ data }) => assert.equal(data.capacity, 3),
  });
  await call("guide-portal-slot-delete", "guide-slot-delete", slotUrl, { token, method: "DELETE" });
  const availability = "/api/guide/availability";
  const window = await call("guide-portal-new-availability", "guide-availability-create", availability, {
    token, method: "POST", status: 201, input: { weekday: 2, start_time: "09:00", end_time: "12:00" },
  });
  await call("guide-portal-availability-list", "guide-availability-list", availability, {
    token, verify: ({ data }) => assert(data.some(({ id }) => id === window.body.data.id)),
  });
  const windowUrl = availability + "/" + window.body.data.id;
  await call("guide-portal-edit-availability-put", "guide-availability-edit-put", windowUrl, {
    token, method: "PUT", input: { start_time: "10:00" }, verify: ({ data }) => assert.equal(data.start_time, "10:00"),
  });
  await call("guide-portal-delete-availability", "guide-availability-delete", windowUrl, { token, method: "DELETE" });
  await call("guide-portal-delete-tour", "guide-tour-delete", tour, { token, method: "DELETE" });
  const notifications = await call("guide-portal-notifications", "guide-notifications", "/api/guide/notifications", {
    token, verify: (body) => assert(body.some(({ title }) => title === "Synthetic CMS Map guide notice")),
  });
  const notice = notifications.body.find(({ title }) => title === "Synthetic CMS Map guide notice");
  await call("guide-portal-notify-read", "guide-notifications-read", "/api/guide/notifications/" + notice.id + "/read", {
    token, method: "POST", verify: ({ is_read }) => assert(is_read),
  });
  await call("guide-portal-notify-read-all", "guide-notifications-read-all", "/api/guide/notifications/read-all", {
    token, method: "POST", verify: ({ unread_count }) => assert.equal(unread_count, 0),
  });

  const assignments = await call("guide-portal-assignments", "guide-assignments", "/api/guide/package-requests", { token });
  const assignment = assignments.body.data.find(({ status }) => status === "pending");
  assert(assignment);
  const assignmentUrl = "/api/guide/package-requests/" + assignment.id;
  await call("guide-portal-assignment", "guide-assignment", assignmentUrl, { token });
  await call("guide-portal-assignment-reject", "guide-assignment-reject", assignmentUrl + "/reject", {
    token, method: "POST", input: { guide_note: "Synthetic scheduling conflict." },
    verify: ({ data }) => assert.equal(data.status, "rejected"),
  });
  const bookings = await call("guide-portal-bookings", "guide-bookings", "/api/guide/bookings", { token });
  const booking = bookings.body.data.find(({ booking_number }) => booking_number === "CMS-MAP-GUIDE-BOOKING");
  assert(booking);
  await call("guide-portal-booking", "guide-booking", "/api/guide/bookings/" + booking.id, {
    token, verify: ({ data }) => assert.equal(data.visitor.name, "Synthetic attendee"),
  });
  await call("guide-directory-profile", "tour-guide-detail", "/api/tour-guides/cms-map-guide-portal");
  await call("guide-tourism-profile", "tourism-guide-detail", "/api/tourism/guides/" + profileBody.data.id);
  await call("guide-portal-sign-out", "guide-cms-sign-out", "/api/logout", { token, method: "POST" });
  await call("guide-portal-token-revoked", "guide-cms-token-check", "/api/auth/check-token", { token, status: 401 });
}
