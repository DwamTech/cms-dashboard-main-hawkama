import http from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const output = fileURLToPath(new URL(".", import.meta.url)),
  root = path.resolve(output, "../..");
const origin = "http://127.0.0.1:3321",
  route = "/dashboard/donations/projects",
  prefix = "/api/admin/donation-projects";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const personas = {
  admin: [],
  viewer: ["donations.projects.view"],
  manager: [
    "donations.projects.view",
    "donations.projects.manage",
    "donations.categories.view",
  ],
  noCategories: ["donations.projects.view", "donations.projects.manage"],
  writeOnly: ["donations.projects.manage"],
  denied: [],
  categories: ["donations.categories.view"],
};
const categories = Array.from({ length: 101 }, (_, i) => ({
  id: i + 1,
  uuid: `category-${i + 1}`,
  name: i === 100 ? "تصنيف بعد المائة" : `تصنيف ${i + 1}`,
  slug: `category-${i + 1}`,
  description: null,
  is_active: i !== 0,
}));
const initial = {
  id: 1,
  uuid: "project-1",
  reference: "PRJ-1",
  title:
    "مشروع تعليمي لدعم الأسر والمجتمع ومساعدة المستفيدين في المناطق النائية "
      .repeat(3)
      .trim(),
  short_description: "مشروع اصطناعي للاختبار",
  description: "وصف تجريبي طويل\nلا يحتوي على بيانات حقيقية.",
  country_code: "EG",
  beneficiary_count: 100,
  category: { id: 1, name: "تصنيف تاريخي غير نشط", slug: "old" },
  currency: "EGP",
  target_amount_minor: "9007199254740993",
  collected_amount_minor: "100",
  remaining_amount_minor: "9007199254740793",
  progress_percent: 0.5,
  status: "draft",
  financial_status: "open",
  cover_image: null,
  gallery_images: [],
  videos: [],
  acceptance_starts_at: "2026-11-01T10:00:00Z",
  acceptance_ends_at: "2027-11-01T10:00:00Z",
};
let records = [],
  mode = "valid",
  nextId = 2,
  blocked = false;
const requests = [],
  screenshots = [],
  observations = [];
const backend = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3320"),
    persona =
      req.headers.authorization?.replace("Bearer synthetic-", "") || "denied",
    grants = personas[persona] || [];
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (status, body) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };
  const entry = {
    method: req.method,
    path: url.pathname,
    query: url.search,
    persona,
  };
  requests.push(entry);
  if (url.pathname === "/api/dashboard/me")
    return send(200, {
      actor: {
        id: "42",
        name: "مراجع المشاريع",
        email: "synthetic@example.test",
        role: persona === "admin" ? "admin" : "editor",
        is_active: true,
        dashboard_permissions: grants,
      },
    });
  if (url.pathname === "/api/admin/donation-project-categories") {
    assert(req.method === "GET", "No category writes permitted in project QA");
    if (persona !== "admin" && !grants.includes("donations.categories.view"))
      return send(403, { message: "Forbidden" });
    const page = Number(url.searchParams.get("page") || 1),
      size = Number(url.searchParams.get("per_page") || 15);
    return send(200, {
      data: categories.slice((page - 1) * size, page * size),
      current_page: page,
      last_page: Math.ceil(categories.length / size),
      per_page: size,
      total: categories.length,
    });
  }
  if (!url.pathname.startsWith(prefix))
    return send(403, { message: "Unrelated endpoint" });
  const write = req.method !== "GET";
  if (
    persona !== "admin" &&
    !grants.includes(
      write ? "donations.projects.manage" : "donations.projects.view",
    )
  )
    return send(403, { message: "Forbidden" });
  if (mode === "unavailable") return send(503, { message: "Unavailable" });
  if (mode === "forbidden") return send(403, { message: "Forbidden" });
  const segments = url.pathname.slice(prefix.length).split("/").filter(Boolean),
    id = Number(segments[0]),
    action = segments[1];
  let project = records.find((item) => item.id === id);
  if (req.method === "GET") {
    if (id)
      return project
        ? send(200, { data: project })
        : send(404, { message: "Not found" });
    const page = Number(url.searchParams.get("page") || 1),
      size = Number(url.searchParams.get("per_page") || 15);
    const list =
      mode === "empty"
        ? []
        : records.filter(
            (item) =>
              !url.searchParams.has("status") ||
              item.status === url.searchParams.get("status"),
          );
    return send(200, {
      data: list.slice((page - 1) * size, page * size),
      meta: {
        current_page: page,
        last_page: Math.max(1, Math.ceil(list.length / size)),
        per_page: size,
        total: list.length,
      },
    });
  }
  assert(["POST", "PATCH"].includes(req.method));
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const input = JSON.parse(raw);
  entry.body = input;
  assert(
    Object.keys(input).every((key) =>
      [
        "reference",
        "title",
        "short_description",
        "description",
        "country_code",
        "beneficiary_count",
        "target_amount",
        "donation_project_category_id",
        "acceptance_starts_at",
        "acceptance_ends_at",
      ].includes(key),
    ),
    "Unrelated write field",
  );
  await pause(200);
  if (id && !project) return send(404, { message: "Not found" });
  if (action) {
    const allowed = {
      draft: ["publish", "archive"],
      published: ["pause", "close"],
      paused: ["resume", "close"],
      closed: ["archive"],
      archived: [],
    };
    assert(Object.keys(input).length === 0);
    if (!allowed[project.status].includes(action))
      return send(422, {
        errors: { status: ["Invalid transition; refresh current state."] },
      });
    if (
      ["publish", "resume"].includes(action) &&
      (!project.acceptance_starts_at ||
        !project.acceptance_ends_at ||
        Date.parse(project.acceptance_ends_at) <= Date.now())
    )
      return send(422, {
        errors: {
          acceptance_ends_at: [
            "Publication requires a future acceptance window.",
          ],
        },
      });
    if (["close", "archive"].includes(action) && blocked)
      return send(422, {
        errors: {
          status: ["Unresolved reservations prevent this transition."],
        },
      });
    project.status = {
      publish: "published",
      resume: "published",
      pause: "paused",
      close: "closed",
      archive: "archived",
    }[action];
    return send(200, { data: project });
  }
  if (
    req.method === "POST" &&
    records.some((item) => item.reference === input.reference)
  )
    return send(422, { errors: { reference: ["هذا المرجع مستخدم بالفعل."] } });
  if (req.method === "PATCH" && input.target_amount)
    return send(422, {
      errors: {
        target_amount: ["لا يمكن تعديل الهدف بعد وجود تبرعات أو حجوزات."],
      },
    });
  if (req.method === "PATCH") assert(!("reference" in input));
  if (input.donation_project_category_id === 1)
    return send(422, {
      errors: { donation_project_category_id: ["Category inactive"] },
    });
  const created = req.method === "POST";
  if (created) {
    project = {
      ...structuredClone(initial),
      id: nextId++,
      uuid: `project-${nextId}`,
      collected_amount_minor: "0",
      remaining_amount_minor: "1234",
      progress_percent: 0,
      category: { id: null, name: null, slug: null },
      acceptance_starts_at: null,
      acceptance_ends_at: null,
    };
    records.push(project);
  }
  for (const [key, value] of Object.entries(input))
    if (!["target_amount", "donation_project_category_id"].includes(key))
      project[key] = value;
  if (input.target_amount) {
    assert.equal(typeof input.target_amount, "string");
    const [w, f = ""] = input.target_amount.split(".");
    project.target_amount_minor = (
      BigInt(w) * 100n +
      BigInt(f.padEnd(2, "0"))
    ).toString();
  }
  if ("donation_project_category_id" in input) {
    const cat = categories.find(
      (item) => item.id === input.donation_project_category_id,
    );
    project.category = cat
      ? { id: cat.id, name: cat.name, slug: cat.slug }
      : { id: null, name: null, slug: null };
  }
  return send(created ? 201 : 200, {
    data: created ? { ...project, collected_amount_minor: null } : project,
  });
});
async function startNext(currency) {
  const env = {
    ...process.env,
    BACKEND_API_URL: "http://127.0.0.1:3320/api",
    DASHBOARD_ORIGIN: origin,
  };
  if (currency) env.DONATIONS_PROJECT_CURRENCY = currency;
  else delete env.DONATIONS_PROJECT_CURRENCY;
  const next = spawn(
    process.execPath,
    [
      path.join(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3321",
    ],
    { cwd: root, windowsHide: true, stdio: "ignore", env },
  );
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(`${origin}/login`)).ok) return next;
    } catch {}
    await pause(250);
  }
  next.kill();
  throw new Error("Next did not start");
}
let next, browser;
try {
  mkdirSync(output, { recursive: true });
  await new Promise((resolve) => backend.listen(3320, "127.0.0.1", resolve));
  next = await startNext("EGP");
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  for (const width of [1440, 390]) {
    records = [structuredClone(initial)];
    nextId = 2;
    mode = "valid";
    blocked = false;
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
    const writes = () =>
      requests.filter((item) => item.method !== "GET").length;
    const submit = () =>
      page.locator("form").evaluate((form) => {
        form.requestSubmit();
        form.requestSubmit();
      });
    await login("admin");
    await page.goto(`${origin}${route}/new`);
    await page.locator('[name="reference"]').fill("PRJ-1");
    await page.locator('[name="title"]').fill("مشروع جديد للاختبار");
    await page.locator('[name="target_amount"]').fill("1.001");
    let before = writes();
    await submit();
    await page.locator("#project-target_amount-error").waitFor();
    assert.equal(writes(), before);
    await shot("target-validation");
    await page.locator('[name="target_amount"]').fill("12.34");
    await submit();
    await page
      .getByText("هذا المرجع مستخدم بالفعل.", { exact: true })
      .waitFor();
    assert.equal(writes(), before + 1);
    assert.equal(
      await page.evaluate(() =>
        document.activeElement?.getAttribute("tabindex"),
      ),
      "-1",
    );
    await shot("reference-validation");
    await page.locator('[name="reference"]').fill(`NEW-${width}`);
    const categorySelect = page.locator("#project-category");
    if (await categorySelect.evaluate((el) => el.tagName === "SELECT"))
      await categorySelect.selectOption("101");
    else {
      await categorySelect.click();
      await page
        .getByRole("option", { name: "تصنيف بعد المائة", exact: true })
        .click();
    }
    await page
      .locator('[name="acceptance_starts_at"]')
      .fill("2026-11-01T12:00");
    await page.locator('[name="acceptance_ends_at"]').fill("2027-11-01T12:00");
    before = writes();
    await submit();
    await page
      .getByText(/تم إنشاء المشروع «مشروع جديد للاختبار» بنجاح/)
      .waitFor();
    assert.equal(writes(), before + 1);
    assert.equal(records[1].category.id, 101);
    assert.equal(records[1].target_amount_minor, "1234");
    await shot("create-confirmed");
    await page.goto(`${origin}${route}/1`);
    await page
      .getByRole("heading", { name: initial.title, exact: true })
      .waitFor();
    assert((await page.getByText(/90,071,992,547,409.93/).count()) > 0);
    await shot("detail");
    await page.goto(`${origin}${route}/1/edit`);
    await page.locator('[name="title"]').waitFor();
    assert.equal(
      await page.locator('[name="reference"]').getAttribute("readonly"),
      "",
    );
    assert.equal(
      await page.locator('[name="target_amount"]').inputValue(),
      "90071992547409.93",
    );
    await shot("edit-hydrated");
    await page.locator('[name="target_amount"]').scrollIntoViewIfNeeded();
    await shot("edit-funding-cairo");
    await page.locator('[name="title"]').fill("عنوان بعد التعديل");
    before = writes();
    await submit();
    await page.getByText(/تم حفظ المشروع «عنوان بعد التعديل» بنجاح/).waitFor();
    assert.equal(writes(), before + 1);
    const patch = requests
      .filter((item) => item.method === "PATCH")
      .at(-1).body;
    assert(!("target_amount" in patch));
    assert(!("reference" in patch));
    assert(!("donation_project_category_id" in patch));
    await page.locator('[name="target_amount"]').fill("999.99");
    await submit();
    await page
      .getByText("لا يمكن تعديل الهدف بعد وجود تبرعات أو حجوزات.", {
        exact: true,
      })
      .waitFor();
    assert.equal(
      await page.locator('[name="target_amount"]').inputValue(),
      "999.99",
    );
    await shot("target-immutable-422");
    await page.goto(`${origin}${route}/1`);
    const transition = async (label, name, reject = false) => {
      const before = writes();
      await page.getByRole("button", { name: label, exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      assert((await dialog.innerText()).includes("PRJ-1"));
      assert.equal(writes(), before);
      await shot(`${name}-confirmation`);
      await dialog
        .getByRole("button", { name: "تأكيد الإجراء", exact: true })
        .evaluate((button) => {
          button.click();
          button.click();
        });
      if (reject) await dialog.getByRole("alert").waitFor();
      else await dialog.waitFor({ state: "hidden" });
      assert.equal(writes(), before + 1);
    };
    // Publication error is authoritative; restore the fixture window for success.
    records[0].acceptance_ends_at = "2020-01-01T00:00:00Z";
    await transition("نشر المشروع", "publish-rejected", true);
    await shot("publish-422");
    await page.getByRole("button", { name: "إلغاء", exact: true }).click();
    records[0].acceptance_ends_at = initial.acceptance_ends_at;
    await transition("نشر المشروع", "publish");
    assert.equal(records[0].status, "published");
    await transition("إيقاف المشروع مؤقتاً", "pause");
    assert.equal(records[0].status, "paused");
    await transition("استئناف المشروع", "resume");
    assert.equal(records[0].status, "published");
    blocked = true;
    await transition("إغلاق المشروع", "close-reservations", true);
    await shot("reservation-conflict");
    await page.getByRole("button", { name: "إلغاء", exact: true }).click();
    blocked = false;
    await transition("إغلاق المشروع", "close");
    await transition("أرشفة المشروع", "archive");
    assert.equal(records[0].status, "archived");
    assert.equal(
      await page
        .getByRole("button", { name: "نشر المشروع", exact: true })
        .count(),
      0,
    );
    await shot("archived");
    // Stale action: dialog opened for draft, concurrent backend change to archived.
    records[0].status = "draft";
    await page.goto(`${origin}${route}/1`);
    await page
      .getByRole("button", { name: "نشر المشروع", exact: true })
      .click();
    records[0].status = "archived";
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "تأكيد الإجراء", exact: true })
      .click();
    await page.getByRole("dialog").getByRole("alert").waitFor();
    assert(
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "تأكيد الإجراء", exact: true })
        .isDisabled(),
    );
    await shot("stale-transition");
    await login("viewer");
    await page.goto(`${origin}${route}/1`);
    assert.equal(await page.locator(`a[href="${route}/1/edit"]`).count(), 0);
    await shot("viewer-detail");
    await page.goto(`${origin}${route}/new`);
    await page.waitForURL(/no-access/);
    await login("noCategories");
    before = requests.filter((item) =>
      item.path.includes("donation-project-categories"),
    ).length;
    await page.goto(`${origin}${route}/new`);
    await page.getByText(/لا تتوفر صلاحية اختيار التصنيفات/).waitFor();
    assert.equal(await page.locator("#project-category").count(), 0);
    assert.equal(
      requests.filter((item) =>
        item.path.includes("donation-project-categories"),
      ).length,
      before,
    );
    await shot("no-category-permission");
    await login("writeOnly");
    before = requests.filter(
      (item) => item.method === "GET" && item.path.startsWith(prefix),
    ).length;
    await page.goto(`${origin}${route}/new`);
    await page.locator('[name="reference"]').fill(`WRITE-${width}`);
    await page.locator('[name="title"]').fill("إنشاء دون عرض");
    await page.locator('[name="target_amount"]').fill("2.00");
    await submit();
    await page.getByText(/تم إنشاء المشروع «إنشاء دون عرض» بنجاح/).waitFor();
    assert.equal(
      requests.filter(
        (item) => item.method === "GET" && item.path.startsWith(prefix),
      ).length,
      before,
    );
    assert.equal(
      await page
        .getByRole("link", { name: "عرض المشروع", exact: true })
        .count(),
      0,
    );
    await shot("manage-only-create");
    await page.goto(`${origin}${route}/1/edit`);
    await page.waitForURL(/no-access/);
    for (const persona of ["denied", "categories"]) {
      await login(persona);
      before = requests.filter((item) => item.path.startsWith(prefix)).length;
      await page.goto(`${origin}${route}/1`);
      await page.waitForURL(/no-access/);
      assert.equal(
        requests.filter((item) => item.path.startsWith(prefix)).length,
        before,
      );
    }
    await shot("denied");
    await login("manager");
    mode = "empty";
    await page.goto(`${origin}${route}`);
    await page
      .getByText(/لا توجد مشاريع/)
      .first()
      .waitFor();
    await shot("empty-list");
    mode = "unavailable";
    await page.goto(`${origin}${route}/1`);
    await page.getByText("تعذر تحميل المشروع", { exact: true }).waitFor();
    await shot("unavailable");
    mode = "valid";
    await page.goto(`${origin}${route}/999`);
    await page
      .getByText(/المشروع غير موجود/)
      .first()
      .waitFor();
    await shot("missing");
    assert.deepEqual(errors, []);
    observations.push(
      `${width}px: exact-string creation/201, duplicate reference, target precision, category page2, immutable reference, unchanged inactive category/target omission, target financial restriction, all five lifecycle actions/confirmations/duplicate locks, expired publication window, unresolved reservations, stale transition, viewer, manage-only, category permission, denied/empty/unavailable/missing; no document overflow or page errors`,
    );
    await context.close();
  }
  await new Promise((resolve) => {
    next.once("exit", resolve);
    next.kill();
  });
  next = await startNext(undefined);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  await context.addCookies([
    {
      name: "cms_session",
      value: "synthetic-writeOnly",
      url: origin,
      httpOnly: true,
    },
  ]);
  const page = await context.newPage();
  await page.goto(`${origin}${route}/new`);
  await page.getByText(/لم يتم تأكيد عملة المشاريع/).waitFor();
  assert(
    await page
      .getByRole("button", { name: "إنشاء المشروع", exact: true })
      .isDisabled(),
  );
  const before = requests.filter((item) => item.method !== "GET").length;
  const response = await page.request.post(`${origin}/api/donations/projects`, {
    headers: { origin },
    data: { reference: "UNCERTAIN", title: "مرفوض", target_amount: "1.00" },
  });
  assert.equal(response.status(), 503);
  assert.equal(requests.filter((item) => item.method !== "GET").length, before);
  await page.screenshot({
    path: path.join(output, "390-unverified-currency.png"),
    fullPage: true,
  });
  screenshots.push("390-unverified-currency.png");
  observations.push(
    "Unconfigured server currency: disabled creation and direct BFF POST503 without upstream mutation",
  );
  await context.close();
  assert(
    requests
      .filter((item) => item.method !== "GET")
      .every(
        (item) =>
          item.path === prefix ||
          new RegExp(
            `^${prefix}/[1-9]\\d*(/(publish|pause|resume|close|archive))?$`,
          ).test(item.path),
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
    JSON.stringify({ error: error.stack, records, requests }, null, 2),
  );
  console.error(error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (next) next.kill();
  await new Promise((resolve) => backend.close(resolve));
}
