import assert from "node:assert/strict";

export async function exerciseScience(probe, fixture) {
  fixture("science-content");
  const get = (operation, path, verify, status = 200) => probe({ id: operation, operation, path, status, verify });
  const view = (operation, path) => probe({
    id: operation, operation, path, method: "POST",
    verify: ({ data }) => assert(data.counted && data.views_count > 0),
  });
  const pdf = (id, operation, path, type) => probe({
    id, operation, path, binary: true,
    verify: (bytes, headers) => {
      assert.equal(Buffer.from(bytes).subarray(0, 5).toString(), "%PDF-");
      assert.match(headers.get("cache-control"), /no-store/);
      assert(headers.get("content-disposition").startsWith(type));
    },
  });
  const synthetic = "cms-map-science";
  const dis = "/api/dissertations";
  await get("dissertation-filters", dis + "/filter-options", ({ data }) => assert(data.years.includes(2025)));
  await get("dissertation-stats", dis + "/stats", ({ data }) => assert(data.total_dissertations > 0));
  await get("dissertation-detail", dis + "/" + synthetic, ({ data }) => {
    assert.equal(data.file_path, null);
    assert(data.has_file);
  });
  await pdf("dissertation-read", "dissertation-read", dis + "/" + synthetic + "/read", "inline");
  await view("dissertation-view", dis + "/" + synthetic + "/view");
  await probe({ id: "dissertation-missing", operation: "dissertation-detail", path: dis + "/cms-map-draft", status: 404 });

  const listening = "/api/listening/series/" + synthetic;
  await get("listening-series-detail", listening, ({ data }) => {
    assert.deepEqual(data.sessions.map(({ slug }) => slug), ["first", "second"]);
  });
  await get("listening-session-detail", listening + "/sessions/second", ({ data }) => {
    assert.equal(data.previous_session.slug, "first");
    assert.equal(data.next_session, null);
  });
  await view("listening-series-view", listening + "/view");
  await view("listening-session-view", listening + "/sessions/first/view");

  const fatwa = "/api/scientific-fatwas";
  await get("scientific-fatwa-options", fatwa + "/options", ({ data }) => {
    assert(data.category_options.some(({ slug }) => slug === synthetic));
  });
  await get("scientific-fatwa-home", fatwa + "/home", ({ data }) => assert.equal(data.featured?.slug, synthetic));
  await get("scientific-fatwa-detail", fatwa + "/items/cms-map-unlisted", ({ data }) => assert.equal(data.is_listed, false));
  await view("scientific-fatwa-view", fatwa + "/items/" + synthetic + "/view");

  const books = "/api/scientific-library";
  await get("scientific-library-filters", books + "/filter-options", ({ data }) => {
    assert(data.scientific_fields.includes("Synthetic science field"));
  });
  await get("scientific-library-home", books + "/home", ({ data }) => assert.equal(data.featured?.slug, synthetic));
  const book = books + "/items/" + synthetic;
  await get("scientific-library-detail", book, ({ data }) => assert(data.item.reader_url.endsWith("/read")));
  await pdf("scientific-library-read", "scientific-library-read", book + "/read", "inline");
  await pdf("scientific-library-download", "scientific-library-download", book + "/download", "attachment");
  await probe({ id: "scientific-library-download-disabled", operation: "scientific-library-download",
    path: books + "/items/cms-map-read-only/download", status: 403 });
  await view("scientific-library-view", book + "/view");

  const videos = "/api/scientific-videos";
  await get("scientific-video-filters", videos + "/filter-options", ({ data }) => assert(data.categories.includes("Synthetic category")));
  const video = videos + "/items/" + synthetic;
  await get("scientific-video-detail", video, ({ data }) => assert(data.item.watch_url.endsWith("/stream")));
  await probe({ id: "scientific-video-range", operation: "scientific-video-stream", path: video + "/stream",
    status: 206, binary: true, options: { headers: { Range: "bytes=4-7" } },
    verify: (bytes, headers) => {
      assert.equal(Buffer.from(bytes).toString(), "ftyp");
      assert.match(headers.get("content-range"), /^bytes 4-7\//);
      assert.match(headers.get("cache-control"), /no-store/);
    } });
  await probe({ id: "scientific-video-attachment", operation: "scientific-video-download", path: video + "/download",
    binary: true, verify: (_, headers) => assert.match(headers.get("content-disposition"), /^attachment/) });
  await probe({ id: "scientific-video-redirect", operation: "scientific-video-download", path: videos + "/items/cms-map-video-link/download",
    status: 302, format: "text", verify: (_, headers) => assert.equal(headers.get("location"), "https://media.example.test/example.mp4") });
  await view("scientific-video-view", video + "/view");

  const cards = "/api/hadith-cards/projects/" + synthetic;
  await get("hadith-project-detail", cards, ({ data }) => assert.equal(data.cards_count, 1));
  await get("hadith-project-gallery", cards + "/gallery?per_page=1", ({ data }) => assert.equal(data.length, 1));
  await probe({ id: "hadith-gallery-invalid-page", operation: "hadith-project-gallery", path: cards + "/gallery?per_page=51", status: 422 });
  await view("hadith-project-view", cards + "/view");
  for (const [operation, path] of [
    ["dissertations", dis + "?year=2025"],
    ["listening-series", "/api/listening/series?category=Synthetic+category"],
    ["scientific-fatwas-items", fatwa + "/items"],
    ["scientific-library-items", books + "/items"],
    ["scientific-videos-items", videos + "/items"],
    ["hadith-cards-projects", "/api/hadith-cards/projects"],
  ]) {
    await probe({ id: "populated-" + operation, operation, path, verify: ({ data }) => {
      assert(data.some(({ slug }) => slug === synthetic));
    } });
  }
}
