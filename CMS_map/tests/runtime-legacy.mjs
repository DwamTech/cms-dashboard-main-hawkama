import assert from "node:assert/strict";

export async function exerciseLegacy(probe, fixture) {
  fixture("legacy-public");
  const hiddenIssues = JSON.parse(fixture("legacy-issue-ids"));
  const run = (id, operation, path, { method = "GET", status = 200, input, token, verify } = {}) => probe({
    id, operation, path, method, status, verify,
    options: {
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      ...(input ? { body: JSON.stringify(input) } : {}),
    },
  });
  const sections = await run("legacy-sections", "legacy-sections", "/api/sections?module=visuals");
  const section = sections.body.find(({ slug }) => slug === "cms-map-legacy");
  assert(section);
  await run("legacy-section-detail", "legacy-section-detail", "/api/sections/" + section.id);
  const article = await run("legacy-article-detail", "article-detail", "/api/articles/cms-map-legacy-article");
  const media = new URL(article.body.article.featured_image).pathname;
  for (const [id, path] of [["publication-media-filename", media], ["publication-media", media.slice(0, media.lastIndexOf("/"))]]) {
    await probe({ id, operation: id, path, binary: true, verify: (value, headers) => {
      assert.equal(Buffer.from(value).subarray(0, 5).toString(), "%PDF-");
      assert.match(headers.get("cache-control"), /no-store/);
      assert.equal(headers.get("x-content-type-options"), "nosniff");
    } });
  }
  const preview = fixture("public-pages");
  assert.match(preview, /^[a-f0-9]{64}$/);
  await run("published-page-navigation", "public-pages-navigation", "/api/public/pages/navigation", {
    verify: ({ data }) => assert(data.some(({ path }) => path === "cms-map-public-page")),
  });
  await run("published-page-resolver", "page-resolver", "/api/public/pages/resolve?path=cms-map-public-page", {
    verify: ({ data }) => assert.equal(data.content.sections[0].type, "rich_content"),
  });
  await run("published-page-preview", "page-preview", "/api/public/pages/preview/" + preview, {
    verify: ({ data }, headers) => {
      assert.equal(data.is_preview, true);
      assert.match(headers.get("cache-control"), /no-store/);
    },
  });
  await run("legacy-support-settings", "support-settings", "/api/support/settings");
  await run("cms-map-testimonial-view", "testimonials-view", "/api/site-articles/testimonials/items/cms-map-testimonial/view", { method: "POST" });
  await run("cms-map-activity-detail", "activities-detail", "/api/site-articles/activities/items/cms-map-activity");
  for (const [path, type] of [["audios", "audio"], ["galleries", "gallery"], ["visuals", "visual"], ["issues", "issue"]]) {
    const list = await probe({ id: "legacy-" + type + "-published-list", operation: path, path: "/api/" + path });
    const source = Array.isArray(list.body) ? list.body : list.body.data;
    if (type === "issue") {
      assert(Object.values(hiddenIssues).every((id) => source.every((issue) => issue.id !== id)));
      for (const [state, id] of Object.entries(hiddenIssues)) {
        await run("legacy-issue-" + state + "-hidden", "issue-detail", "/api/issues/" + id, { status: 404 });
      }
    }
    const item = source.find((row) => (row.name ?? row.title) === "Synthetic CMS Map legacy fixture");
    assert(item, type);
    const operation = type === "issue" ? "issue-detail" : "legacy-" + type + "-detail";
    await run(operation, operation, "/api/" + path + "/" + item.id);
  }

  const login = await run("legacy-profile-sign-in", "guide-cms-sign-in", "/api/login", {
    method: "POST", input: { email: "cms-map-legacy@example.test", password: "SyntheticLegacyPassword!47" },
  });
  const token = login.body.token;
  await run("legacy-self-profile", "legacy-profile", "/api/profile", { token, verify: (body) => {
    assert.equal(body.email, "cms-map-legacy@example.test");
    assert(!("password" in body) && !("remember_token" in body));
  } });
  await run("legacy-self-profile-update", "legacy-profile-update", "/api/profile", {
    token, method: "PUT", input: { name: "Synthetic profile update" },
    verify: (body) => assert.equal(body.user.name, "Synthetic profile update"),
  });
  await run("legacy-feedback-submit", "legacy-feedback-submit", "/api/feedback", {
    method: "POST", status: 201, input: { name: "Synthetic visitor", email: "visitor@example.test", message: "Synthetic feedback", type: "suggestion" },
  });
  await run("platform-rating-aggregate", "platform-rating", "/api/platform-rating");
  await run("platform-rating-submit", "platform-rating-submit", "/api/platform-rating", { method: "POST", input: { rating: 5 } });
  await run("platform-rating-repeat", "platform-rating-submit", "/api/platform-rating", { method: "POST", input: { rating: 5 }, status: 429 });
  await run("facility-statistics", "facility-statistics", "/api/site-statistics", { verify: (_, headers) => assert.match(headers.get("cache-control"), /max-age=30/) });
  const documents = await run("generic-documents-index", "documents-index", "/api/documents?search=Synthetic+CMS+Map+legacy");
  const documentId = documents.body.data[0]?.id;
  assert(documentId);
  await run("generic-document-detail", "document-detail", "/api/documents/" + documentId);
  await run("generic-document-download", "document-register-download", "/api/documents/" + documentId + "/download", {
    method: "POST", verify: ({ download_url }) => assert.equal(download_url, "https://media.example.test/example.pdf"),
  });
}
