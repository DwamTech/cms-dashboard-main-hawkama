import http from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
// Deterministic synthetic PNG with correct CRCs, no external/customer files.
function syntheticPng() {
  const chunk = (type, data) => {
    const name = Buffer.from(type),
      bytes = Buffer.concat([name, data]);
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const length = Buffer.alloc(4),
      checksum = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([length, bytes, checksum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(160, 0);
  header.writeUInt32BE(100, 4);
  header[8] = 8;
  header[9] = 2;
  const pixels = Buffer.alloc(100 * (160 * 3 + 1));
  for (let y = 0; y < 100; y++)
    for (let x = 0; x < 160; x++) {
      const offset = y * 481 + 1 + x * 3;
      const color = x > 60 && x < 100 ? [217, 187, 93] : [21, 109, 84];
      color.forEach((value, channel) => (pixels[offset + channel] = value));
    }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const pngFixture = syntheticPng();
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const output = fileURLToPath(new URL(".", import.meta.url)),
  root = path.resolve(output, "../.."),
  origin = "http://127.0.0.1:3323",
  base = "/api/admin/donation-projects/1",
  route = "/dashboard/donations/projects/1/media";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const personas = {
  admin: [],
  manager: [
    "donations.projects.view",
    "donations.projects.manage",
    "gallery.manage",
  ],
  viewer: ["donations.projects.view"],
  noGallery: ["donations.projects.view", "donations.projects.manage"],
  writeOnly: ["donations.projects.manage"],
  galleryOnly: ["gallery.manage"],
  denied: [],
};
const asset = (id, type = "image", mime = "image/png") => ({
  id,
  type,
  original_name: `synthetic-${id}.${type === "image" ? "png" : "mp4"}`,
  mime_type: mime,
  size: 64,
  url: `http://127.0.0.1:3322/storage/${id}.${type === "image" ? "png" : "mp4"}`,
  path: "not-for-browser",
  uploaded_by: 42,
});
const assets = [
  ...Array.from({ length: 101 }, (_, i) => asset(i + 1)),
  asset(102, "video", "video/mp4"),
  asset(103, "image", "image/svg+xml"),
  asset(104, "image", "image/bmp"),
];
const initial = [
  {
    id: 10,
    uuid: "media10",
    type: "image",
    url: assets[0].url,
    mime_type: "image/png",
    caption: "صورة رئيسية اصطناعية",
    sort_order: 0,
  },
  {
    id: 11,
    uuid: "media11",
    type: "image",
    url: assets[1].url,
    mime_type: "image/png",
    caption: "تعليق عربي طويل لصور المشروع في المناطق النائية "
      .repeat(5)
      .trim(),
    sort_order: 1,
  },
  {
    id: 12,
    uuid: "media12",
    type: "image",
    url: assets[2].url,
    mime_type: "image/png",
    caption: "صورة معرض ثانية",
    sort_order: 2,
  },
  {
    id: 13,
    uuid: "media13",
    type: "video",
    url: assets[101].url,
    mime_type: "video/mp4",
    caption: "فيديو اصطناعي دون تشغيل تلقائي",
    sort_order: 1,
  },
];
let media = [],
  linked = new Map(),
  nextId = 14,
  mode = "valid",
  status = "draft";
const requests = [],
  screenshots = [],
  observations = [];
function project() {
  const images = media
    .filter((i) => i.type === "image")
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  return {
    id: 1,
    uuid: "project1",
    reference: "PRJ-MEDIA-1",
    title: "مشروع تجريبي لإدارة الصور والفيديو ودعم المجتمع",
    short_description: "بيانات اصطناعية",
    description: "لا توجد ملفات أو تبرعات حقيقية.",
    country_code: "EG",
    beneficiary_count: 10,
    category: { id: null, name: null, slug: null },
    currency: "EGP",
    target_amount_minor: "9007199254740993",
    collected_amount_minor: "100",
    remaining_amount_minor: "9007199254740793",
    progress_percent: 0.1,
    status,
    financial_status: "collecting",
    acceptance_starts_at: "2026-11-01T10:00:00Z",
    acceptance_ends_at: "2027-11-01T10:00:00Z",
    cover_image: images[0] ?? null,
    gallery_images: images.slice(1),
    videos: media.filter((i) => i.type === "video"),
  };
}
const backend = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3322");
  if (url.pathname.startsWith("/storage/")) {
    if (url.pathname.includes("missing")) {
      res.statusCode = 404;
      return res.end();
    }
    assert(!req.headers.authorization, "No credentials on public media");
    res.setHeader("Content-Type", "image/png");
    return res.end(pngFixture);
  }
  const persona =
      req.headers.authorization?.replace("Bearer synthetic-", "") || "denied",
    grants = personas[persona] || [],
    allowed = (permission) =>
      persona === "admin" || grants.includes(permission);
  const entry = {
    method: req.method,
    path: url.pathname,
    query: url.search,
    persona,
  };
  requests.push(entry);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (statusCode, body) => {
    res.statusCode = statusCode;
    res.end(statusCode === 204 ? undefined : JSON.stringify(body));
  };
  if (url.pathname === "/api/dashboard/me")
    return send(200, {
      actor: {
        id: "42",
        name: "مراجع وسائط المشروع",
        email: "synthetic@example.test",
        role: persona === "admin" ? "admin" : "editor",
        is_active: true,
        dashboard_permissions: grants,
      },
    });
  if (url.pathname === "/api/admin/gallery-media") {
    assert.equal(
      req.method,
      "GET",
      "No Gallery write permitted in project media QA",
    );
    if (!allowed("gallery.manage")) return send(403, { message: "Forbidden" });
    const page = Number(url.searchParams.get("page") || 1),
      data = assets.slice((page - 1) * 100, page * 100);
    return send(200, {
      data: mode === "partial-gallery" && page === 2 ? [] : data,
      current_page: page,
      per_page: 100,
      last_page: 2,
      total: assets.length,
    });
  }
  if (!url.pathname.startsWith(base))
    return send(403, { message: "Unrelated fixture endpoint" });
  const write = req.method !== "GET";
  if (!allowed(write ? "donations.projects.manage" : "donations.projects.view"))
    return send(403, { message: "Forbidden" });
  if (req.method === "GET") return send(200, { data: project() });
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  entry.body = body;
  await pause(180);
  if (mode === "network" && url.pathname.includes("/media")) {
    req.socket.destroy();
    return;
  }
  if (mode === "missing-project")
    return send(404, { message: "Project missing" });
  if (req.method === "PATCH" && url.pathname === base) {
    assert(
      !Object.keys(body).some((key) =>
        /amount|reference|currency|status/.test(key),
      ),
    );
    return send(200, { data: { ...project(), ...body } });
  }
  if (url.pathname === `${base}/publish`) {
    status = "published";
    return send(200, { data: project() });
  }
  if (url.pathname === `${base}/pause`) {
    status = "paused";
    return send(200, { data: project() });
  }
  assert(
    url.pathname.startsWith(`${base}/media`),
    "Only project media/lifecycle/content fixture writes",
  );
  if (url.pathname === `${base}/media` && req.method === "POST") {
    assert(
      Object.keys(body).every((key) =>
        ["gallery_media_id", "role", "caption"].includes(key),
      ),
    );
    const selected = assets.find((i) => i.id === body.gallery_media_id);
    if (!selected)
      return send(422, { errors: { gallery_media_id: ["الملف غير موجود."] } });
    if (mode === "missing-file" || mode === "ownership")
      return send(422, {
        errors: {
          gallery_media_id: [
            mode === "ownership"
              ? "الملف غير متاح لهذا المستخدم."
              : "الملف غير موجود على التخزين العام.",
          ],
        },
      });
    if (
      (selected.type === "video") !== (body.role === "video") ||
      !["image/png", "video/mp4"].includes(selected.mime_type)
    )
      return send(422, {
        errors: { gallery_media_id: ["نوع ملف غير مدعوم."] },
      });
    if ([...linked.values()].includes(selected.id))
      return send(422, {
        errors: { gallery_media_id: ["هذا الملف مرفق بالمشروع بالفعل."] },
      });
    const item = {
      id: nextId++,
      uuid: `media${nextId}`,
      type: selected.type,
      mime_type: selected.mime_type,
      url: selected.url,
      caption: body.caption ?? null,
      sort_order:
        Math.max(
          0,
          ...media
            .filter((i) => i.type === selected.type)
            .map((i) => i.sort_order),
        ) + 1,
    };
    if (body.role === "cover") {
      for (const image of media.filter((i) => i.type === "image"))
        image.sort_order++;
      item.sort_order = 0;
    }
    media.push(item);
    linked.set(item.id, selected.id);
    return send(201, { data: item });
  }
  if (url.pathname === `${base}/media/reorder`) {
    assert.equal(req.method, "PUT");
    assert.equal(new Set(body.items.map((i) => i.id)).size, body.items.length);
    assert(
      body.items.every((i) =>
        media.some((item) => item.id === i.id && item.type === "image"),
      ),
    );
    const cover = project().cover_image;
    assert.equal(
      body.items.find((i) => i.id === cover.id).sort_order,
      0,
      "Cover preserved",
    );
    for (const item of body.items)
      media.find((i) => i.id === item.id).sort_order = item.sort_order;
    return send(200, {
      data: project().cover_image
        ? [project().cover_image, ...project().gallery_images]
        : [],
    });
  }
  const match = url.pathname.match(/\/media\/(\d+)(\/cover)?$/),
    id = Number(match?.[1]),
    item = media.find((i) => i.id === id);
  if (!item) return send(404, { message: "Attachment missing" });
  if (mode === "wrong-parent")
    return send(422, {
      errors: { media: ["الوسيط لا ينتمي إلى هذا المشروع."] },
    });
  if (match?.[2]) {
    assert.equal(req.method, "PUT");
    if (item.type !== "image") return send(422, {});
    for (const image of media.filter((i) => i.type === "image" && i.id !== id))
      image.sort_order++;
    item.sort_order = 0;
    return send(200, { data: item });
  }
  assert.equal(req.method, "DELETE");
  media = media.filter((i) => i.id !== id);
  linked.delete(id);
  return send(204);
});
let next, browser;
try {
  mkdirSync(output, { recursive: true });
  await new Promise((resolve) => backend.listen(3322, "127.0.0.1", resolve));
  next = spawn(
    process.execPath,
    [
      path.join(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3323",
    ],
    {
      cwd: root,
      windowsHide: true,
      stdio: "ignore",
      env: {
        ...process.env,
        BACKEND_API_URL: "http://127.0.0.1:3322/api",
        DASHBOARD_ORIGIN: origin,
        DONATIONS_PROJECT_CURRENCY: "EGP",
      },
    },
  );
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(`${origin}/login`)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await pause(250);
  }
  assert(ready, "Next server startup");
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  for (const width of [1440, 390]) {
    media = structuredClone(initial);
    linked = new Map([
      [10, 1],
      [11, 2],
      [12, 3],
      [13, 102],
    ]);
    nextId = 14;
    mode = "valid";
    status = "draft";
    const context = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 1000 },
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const login = (persona) =>
      context.addCookies([
        {
          name: "cms_session",
          value: `synthetic-${persona}`,
          url: origin,
          httpOnly: true,
        },
      ]);
    const shot = async (name) => {
      await pause(250);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Overflow: ${name}`,
      );
      const filename = `${width}-${name}.png`;
      await page.screenshot({
        path: path.join(output, filename),
        fullPage: true,
        animations: "disabled",
      });
      screenshots.push(filename);
    };
    const count = () => requests.filter((i) => i.method !== "GET").length;
    const choose = async (id, value, label) => {
      const select = page.locator(id);
      if (await select.evaluate((el) => el.tagName === "SELECT"))
        await select.selectOption(value);
      else {
        await select.click();
        await page.getByRole("option", { name: label, exact: true }).click();
      }
    };
    const submit = () =>
      page
        .getByRole("button", { name: "إرفاق الوسيط", exact: true })
        .evaluate((button) => {
          button.click();
          button.click();
        });
    const success = async (text) =>
      page.getByText(text, { exact: true }).waitFor();
    await login("viewer");
    const documentResponse = await page.goto(`${origin}${route}`);
    assert(
      documentResponse
        .headers()
        ["content-security-policy"].includes("http://127.0.0.1:3322"),
      "Build QA with BACKEND_API_URL=http://127.0.0.1:3322/api so the existing build-time CSP matches the synthetic backend",
    );
    await page.getByRole("heading", { name: /وسائط المشروع:/ }).waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "إزالة من المشروع", exact: true })
        .count(),
      0,
    );
    assert.equal(await page.locator("#media-asset").count(), 0);
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll("article img")];
      return (
        images.length === 3 &&
        images.every((image) => image.complete && image.naturalWidth > 0)
      );
    });
    await shot("viewer-existing");
    await page
      .getByRole("heading", { name: "الفيديوهات", exact: true })
      .scrollIntoViewIfNeeded();
    await shot("viewer-video");
    media[2].url = "http://127.0.0.1:3322/storage/missing.png";
    await page.goto(`${origin}${route}`);
    await page
      .getByText("المعاينة غير متاحة لهذا الملف.", { exact: true })
      .waitFor();
    await page
      .getByText("المعاينة غير متاحة لهذا الملف.", { exact: true })
      .scrollIntoViewIfNeeded();
    await shot("broken-preview");
    media[2].url = assets[2].url;
    await login("manager");
    await page.goto(`${origin}${route}`);
    await page
      .getByRole("heading", { name: "صور المعرض", exact: true })
      .waitFor();
    await shot("manager-current");
    await choose("#media-asset", "1", "synthetic-1.png — 1");
    let before = count();
    await submit();
    await page
      .getByText("هذا الملف مرفق بالمشروع بالفعل.", { exact: true })
      .waitFor();
    assert.equal(count(), before + 1);
    await shot("duplicate-422");
    await choose("#media-asset", "101", "synthetic-101.png — 101");
    await page
      .locator("#media-caption")
      .fill("تعليق يتجاوز حدود الحقل ".repeat(15));
    before = count();
    await submit();
    await page.getByText(/راجع الملف والتعليق/).waitFor();
    assert.equal(count(), before);
    await shot("caption-validation");
    await page.locator("#media-caption").fill("صورة من الصفحة الثانية للمعرض");
    before = count();
    await submit();
    await success("تم تأكيد إرفاق الوسيط.");
    assert.equal(count(), before + 1);
    assert.equal(linked.get(14), 101);
    await page.locator('article[aria-label="وسيط 14"]').waitFor();
    await shot("image-attached");
    assert.equal(
      await page
        .getByRole("option", { name: "synthetic-103.png — 103", exact: true })
        .count(),
      0,
    );
    await choose("#media-role", "video", "فيديو");
    await choose("#media-asset", "102", "synthetic-102.mp4 — 102");
    await submit();
    await page
      .getByText("هذا الملف مرفق بالمشروع بالفعل.", { exact: true })
      .waitFor();
    // Remove a synthetic existing video from backend, then attach it as video.
    media = media.filter((i) => i.id !== 13);
    linked.delete(13);
    await submit();
    await success("تم تأكيد إرفاق الوسيط.");
    assert.equal(media.at(-1).type, "video");
    await shot("video-attached");
    // Full BFF protection, even if a caller bypasses the disabled MIME choices.
    before = count();
    let response = await page.request.post(
      `${origin}/api/donations/projects/1/media`,
      {
        headers: { origin },
        data: { gallery_media_id: 103, role: "gallery", caption: null },
      },
    );
    assert.equal(response.status(), 422);
    assert.equal(count(), before);
    await page
      .locator('article[aria-label="وسيط 11"]')
      .getByRole("button", { name: "تعيين كصورة رئيسية", exact: true })
      .evaluate((button) => {
        button.click();
        button.click();
      });
    await success("تم تأكيد الصورة الرئيسية.");
    assert.equal(project().cover_image.id, 11);
    await shot("cover-confirmed");
    const oldCover = project().cover_image.id;
    await page
      .getByRole("button", { name: "نقل الصورة 14 لأعلى", exact: true })
      .click();
    before = count();
    await page
      .getByText("هذا ترتيب مقترح لم يُحفظ بعد؛ الصورة الرئيسية ثابتة.", {
        exact: true,
      })
      .scrollIntoViewIfNeeded();
    await shot("order-draft");
    assert.equal(count(), before);
    await page
      .getByRole("button", { name: "حفظ ترتيب الصور", exact: true })
      .evaluate((button) => {
        button.click();
        button.click();
      });
    await success("تم تأكيد ترتيب الصور.");
    assert.equal(count(), before + 1);
    assert.equal(project().cover_image.id, oldCover);
    assert.equal(project().cover_image.sort_order, 0);
    await shot("order-confirmed");
    const selected = page.locator('article[aria-label="وسيط 14"]');
    before = count();
    await selected
      .getByRole("button", { name: "إزالة من المشروع", exact: true })
      .click();
    let dialog = page.getByRole("dialog");
    await dialog.waitFor();
    await shot("detach-confirmation");
    assert((await dialog.innerText()).includes("الملف الأصلي"));
    await dialog.getByRole("button", { name: "إلغاء", exact: true }).click();
    assert.equal(count(), before);
    assert(media.some((i) => i.id === 14));
    mode = "wrong-parent";
    await selected
      .getByRole("button", { name: "إزالة من المشروع", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "تأكيد الإزالة", exact: true })
      .click();
    await dialog.getByRole("alert").waitFor();
    assert(media.some((i) => i.id === 14));
    await shot("wrong-parent-422");
    await dialog.getByRole("button", { name: "إلغاء", exact: true }).click();
    mode = "valid";
    before = count();
    await selected
      .getByRole("button", { name: "إزالة من المشروع", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "تأكيد الإزالة", exact: true })
      .evaluate((button) => {
        button.click();
        button.click();
      });
    await success(
      "تمت إزالة الوسيط من المشروع فقط. الملف الأصلي باقٍ في المعرض.",
    );
    await selected.waitFor({ state: "detached" });
    assert.equal(count(), before + 1);
    assert(assets.some((i) => i.id === 101));
    await shot("detached-204");
    await choose("#media-role", "gallery", "صورة في المعرض");
    await choose("#media-asset", "101", "synthetic-101.png — 101");
    mode = "network";
    before = count();
    await submit();
    await page.getByText(/تعذر تأكيد العملية/).waitFor();
    assert.equal(count(), before + 1);
    assert(!media.some((i) => linked.get(i.id) === 101));
    await shot("network-unconfirmed");
    mode = "valid";
    // Demonstrate missing-file/ownership errors remain authoritative.
    for (const [failure, text] of [
      ["missing-file", "الملف غير موجود على التخزين العام."],
      ["ownership", "الملف غير متاح لهذا المستخدم."],
    ]) {
      mode = failure;
      await submit();
      await page.getByText(text, { exact: true }).waitFor();
    }
    mode = "valid";
    await login("noGallery");
    let reads = requests.filter((i) => i.path.includes("gallery-media")).length;
    await page.goto(`${origin}${route}`);
    await page.getByText(/اختيار الملفات يتطلب صلاحية/).waitFor();
    assert.equal(await page.locator("#media-asset").count(), 0);
    assert.equal(
      requests.filter((i) => i.path.includes("gallery-media")).length,
      reads,
    );
    await shot("no-gallery-permission");
    for (const persona of ["writeOnly", "galleryOnly", "denied"]) {
      await login(persona);
      reads = requests.filter((i) => i.path.startsWith(base)).length;
      await page.goto(`${origin}${route}`);
      await page.waitForURL(/no-access/);
      assert.equal(
        requests.filter((i) => i.path.startsWith(base)).length,
        reads,
      );
      response = await page.request.post(
        `${origin}/api/donations/projects/1/media`,
        {
          headers: { origin },
          data: { gallery_media_id: 101, role: "gallery" },
        },
      );
      assert.equal(response.status(), 403);
      assert.equal(
        requests.filter((i) => i.path.startsWith(base)).length,
        reads,
      );
    }
    await shot("unauthorized");
    await login("admin");
    mode = "partial-gallery";
    await page.goto(`${origin}${route}`);
    await page.getByText(/تعذر تحميل معرض الوسائط كاملاً/).waitFor();
    assert.equal(await page.locator("#media-asset").count(), 0);
    await shot("incomplete-gallery");
    mode = "valid";
    media = [];
    linked.clear();
    await page.goto(`${origin}${route}`);
    await page.getByText("لا توجد صورة رئيسية.", { exact: true }).waitFor();
    await shot("empty");
    await choose("#media-role", "cover", "صورة رئيسية");
    await choose("#media-asset", "101", "synthetic-101.png — 101");
    await submit();
    await success("تم تأكيد إرفاق الوسيط.");
    assert.equal(project().cover_image.sort_order, 0);
    await shot("cover-attachment");
    // Existing editor/lifecycle continue to work with new media attachments.
    await page.goto(`${origin}/dashboard/donations/projects/1/edit`);
    await page.locator('[name="reference"]').waitFor();
    assert.equal(
      await page.locator('[name="reference"]').getAttribute("readonly"),
      "",
    );
    await page.locator('[name="title"]').fill("عنوان تحريري مع وسائط");
    await page
      .getByRole("button", { name: "حفظ التغييرات", exact: true })
      .click();
    await page
      .getByText(/تم حفظ المشروع «عنوان تحريري مع وسائط» بنجاح/)
      .waitFor();
    await page.goto(`${origin}/dashboard/donations/projects/1`);
    await page
      .getByRole("button", { name: "نشر المشروع", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "تأكيد الإجراء", exact: true })
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(status, "published");
    await shot("lifecycle-compatible");
    assert.deepEqual(errors, []);
    observations.push(
      `${width}px: current/empty cover, gallery/video, caption wrapping, authorized image page2 and video selection, duplicate refusal, caption validation, MIME bypass rejection, cover PUT, draft/confirmed image order preserving cover0, cancelled and double-confirm DELETE204/refetch with shared asset retained, wrong-parent422, missing-file/ownership422, network failure no retry, viewer, independent Gallery permissions, denied actors/no protected reads or writes, incomplete catalog fail-closed, cover attach and editor/publication compatibility; no overflow/page errors`,
    );
    await context.close();
  }
  assert(
    requests
      .filter((i) => i.method !== "GET")
      .every(
        (i) =>
          i.path.startsWith(`${base}/media`) ||
          [base, `${base}/publish`, `${base}/pause`].includes(i.path),
      ),
  );
  writeFileSync(
    path.join(output, "browser-results.json"),
    JSON.stringify(
      { result: "PASS", observations, screenshots, requests },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      { result: "PASS", observations, screenshots: screenshots.length },
      null,
      2,
    ),
  );
} catch (error) {
  writeFileSync(
    path.join(output, "failed-browser-run.json"),
    JSON.stringify({ error: error.stack, requests, media }, null, 2),
  );
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (next) next.kill();
  await new Promise((resolve) => backend.close(resolve));
}
