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
const output = fileURLToPath(new URL(".", import.meta.url));
const root = path.resolve(output, "../..");
const origin = "http://127.0.0.1:3319";
const route = "/dashboard/donations/categories";
const prefix = "/api/admin/donation-project-categories";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const personas = {
  viewer: ["donations.categories.view"],
  manager: ["donations.categories.view", "donations.categories.manage"],
  writeOnly: ["donations.categories.manage"],
  projects: ["donations.projects.view"],
  denied: [],
  admin: [],
};
const initial = [
  {
    id: 1,
    uuid: "synthetic-1",
    name: "أعمال تعليمية لدعم الأسر والمجتمع ".repeat(5).trim(),
    slug: "تصنيف-عربي-طويل-".repeat(8),
    description: "تصنيف مرتبط بمشروع تجريبي؛ لا توجد بيانات حقيقية.",
    is_active: true,
    created_at: "2026-10-24T00:00:00Z",
    updated_at: null,
  },
  {
    id: 2,
    uuid: "synthetic-2",
    name: "تصنيف قابل للتعديل والحذف",
    slug: "editable",
    description: null,
    is_active: false,
    created_at: "2026-10-24T00:00:00Z",
    updated_at: null,
  },
];
let records = structuredClone(initial),
  nextId = 3,
  mode = "valid";
const requests = [],
  observations = [],
  screenshots = [];
const backend = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3318");
  const persona =
    req.headers.authorization?.replace("Bearer synthetic-", "") || "denied";
  const grants = personas[persona] || [];
  requests.push({
    method: req.method,
    path: url.pathname,
    query: url.search,
    persona,
  });
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (status, body) => {
    res.statusCode = status;
    res.end(status === 204 ? undefined : JSON.stringify(body));
  };
  if (url.pathname === "/api/dashboard/me")
    return send(200, {
      actor: {
        id: "42",
        name: "مراجع التصنيفات",
        email: "synthetic@example.test",
        role: persona === "admin" ? "admin" : "editor",
        is_active: true,
        dashboard_permissions: grants,
      },
    });
  if (!url.pathname.startsWith(prefix))
    return send(403, { message: "Unrelated fixture endpoint" });
  const write = req.method !== "GET";
  if (
    persona !== "admin" &&
    !grants.includes(
      write ? "donations.categories.manage" : "donations.categories.view",
    )
  )
    return send(403, { message: "Forbidden" });
  if (mode === "unavailable") return send(503, { message: "Unavailable" });
  if (mode === "forbidden") return send(403, { message: "Forbidden" });
  const id = Number(url.pathname.slice(prefix.length + 1));
  if (req.method === "GET") {
    if (id)
      return records.some((item) => item.id === id)
        ? send(
            200,
            records.find((item) => item.id === id),
          )
        : send(404, { message: "Not found" });
    const perPage = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("per_page") || 15)),
    );
    const page = Number(url.searchParams.get("page") || 1),
      data = mode === "empty" ? [] : records;
    return send(200, {
      data: data.slice((page - 1) * perPage, page * perPage),
      current_page: page,
      last_page: Math.max(1, Math.ceil(data.length / perPage)),
      per_page: perPage,
      total: data.length,
    });
  }
  await pause(250);
  if (req.method === "DELETE") {
    if (!records.some((item) => item.id === id))
      return send(404, { message: "Not found" });
    if (id === 1)
      return send(422, { message: "Referenced categories cannot be deleted." });
    records = records.filter((item) => item.id !== id);
    return send(204);
  }
  if (!["POST", "PATCH"].includes(req.method)) return send(405, {});
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const input = JSON.parse(raw);
  assert(
    Object.keys(input).every((key) =>
      ["name", "slug", "description", "is_active"].includes(key),
    ),
  );
  if (records.some((item) => item.slug === input.slug && item.id !== id))
    return send(422, {
      message: "Duplicate slug",
      errors: { slug: ["هذا الاسم في الرابط مستخدم بالفعل."] },
    });
  if (req.method === "PATCH") {
    const selected = records.find((item) => item.id === id);
    if (!selected) return send(404, { message: "Not found" });
    Object.assign(selected, input, { updated_at: "2026-10-24T12:00:00Z" });
    return send(200, selected);
  }
  const saved = {
    ...input,
    id: nextId++,
    uuid: "synthetic-new",
    created_at: "2026-10-24T12:00:00Z",
    updated_at: null,
  };
  records.push(saved);
  return send(201, saved);
});
(async () => {
  mkdirSync(output, { recursive: true });
  await new Promise((resolve) => backend.listen(3318, "127.0.0.1", resolve));
  const next = spawn(
    process.execPath,
    [
      path.join(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3319",
    ],
    {
      cwd: root,
      windowsHide: true,
      stdio: "ignore",
      env: {
        ...process.env,
        BACKEND_API_URL: "http://127.0.0.1:3318/api",
        DASHBOARD_ORIGIN: origin,
      },
    },
  );
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(`${origin}/login`)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await pause(250);
    }
    assert(ready, "Next server did not start");
    browser = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH ||
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
    });
    for (const width of [1440, 390]) {
      records = structuredClone(initial);
      nextId = 3;
      mode = "valid";
      const context = await browser.newContext({
        viewport: { width, height: 1000 },
      });
      const page = await context.newPage(),
        errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const login = async (persona) =>
        context.addCookies([
          {
            name: "cms_session",
            value: `synthetic-${persona}`,
            url: origin,
            httpOnly: true,
          },
        ]);
      const shot = async (name) => {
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
        });
        screenshots.push(filename);
      };
      await login("viewer");
      await page.goto(`${origin}${route}`);
      await page
        .getByRole("heading", { name: "تصنيفات مشاريع التبرعات", exact: true })
        .waitFor();
      assert.equal(
        await page
          .getByRole("link", { name: "إضافة تصنيف", exact: true })
          .count(),
        0,
      );
      assert.equal(
        await page.getByRole("button", { name: "حذف", exact: true }).count(),
        0,
      );
      assert.equal(
        await page.locator('a[href="/dashboard/donations/projects"]').count(),
        0,
      );
      await shot("viewer-list");
      if (width === 1440)
        assert((await page.locator(`a[href="${route}"]`).count()) > 0);
      const beforeProjects = requests.length;
      await page.goto(`${origin}/dashboard/donations`);
      await page.waitForURL(/\/no-access/);
      assert(
        !requests
          .slice(beforeProjects)
          .some((item) => item.path === "/api/admin/donation-projects"),
      );
      await page.goto(`${origin}${route}?per_page=1`);
      await page.getByRole("link", { name: "التالي", exact: true }).click();
      await page.waitForURL(/page=2/);
      assert(
        await page.getByText(initial[1].name, { exact: true }).isVisible(),
      );
      await login("manager");
      await page.goto(`${origin}${route}/new`);
      await page.getByRole("heading", { name: "إضافة تصنيف تبرعات" }).waitFor();
      await page.locator('[name="name"]').fill("تصنيف جديد بالعربية");
      await page.locator('[name="slug"]').fill(initial[0].slug);
      await page
        .getByRole("button", { name: "إنشاء التصنيف", exact: true })
        .click();
      await page
        .getByText("هذا الاسم في الرابط مستخدم بالفعل.", { exact: true })
        .waitFor();
      assert.equal(
        await page.locator('[name="name"]').inputValue(),
        "تصنيف جديد بالعربية",
      );
      assert.equal(
        await page.evaluate(() =>
          document.activeElement?.getAttribute("tabindex"),
        ),
        "-1",
      );
      await shot("create-validation");
      await page.locator('[name="slug"]').fill("تصنيف عربي جديد");
      await page.locator('[name="is_active"]').uncheck();
      const createsBefore = requests.filter(
        (item) => item.method === "POST",
      ).length;
      await page.locator("form").evaluate((form) => {
        form.requestSubmit();
        form.requestSubmit();
      });
      await page
        .getByText("تم إنشاء التصنيف «تصنيف جديد بالعربية» بنجاح.", {
          exact: true,
        })
        .waitFor();
      assert.equal(
        requests.filter((item) => item.method === "POST").length,
        createsBefore + 1,
      );
      assert.equal(
        records.find((item) => item.name === "تصنيف جديد بالعربية").is_active,
        false,
      );
      await shot("create-success");
      await page
        .getByRole("link", { name: "عرض التصنيفات", exact: true })
        .click();
      await page.getByText("تصنيف جديد بالعربية", { exact: true }).waitFor();
      await page.goto(`${origin}${route}/2/edit`);
      assert.equal(
        await page.locator('[name="name"]').inputValue(),
        initial[1].name,
      );
      await page.locator('[name="name"]').fill("اسم محفوظ بعد التعديل");
      await page.locator('[name="slug"]').fill("edited-arabic");
      await page.locator('textarea[name="description"]').fill("وصف محفوظ");
      await shot("edit-form");
      const patchesBefore = requests.filter(
        (item) => item.method === "PATCH",
      ).length;
      await page.locator("form").evaluate((form) => {
        form.requestSubmit();
        form.requestSubmit();
      });
      await page
        .getByText("تم حفظ التصنيف «اسم محفوظ بعد التعديل» بنجاح.", {
          exact: true,
        })
        .waitFor();
      assert.equal(
        records.find((item) => item.id === 2).description,
        "وصف محفوظ",
      );
      assert.equal(
        requests.filter((item) => item.method === "PATCH").length,
        patchesBefore + 1,
      );
      await page.goto(`${origin}${route}`);
      const protectedRow = page
        .getByRole("row")
        .filter({ hasText: initial[0].name });
      await protectedRow
        .getByRole("button", { name: "حذف", exact: true })
        .click();
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Tab");
      assert.equal(await page.getByRole("dialog").locator(":focus").count(), 1);
      assert(
        (await page.getByRole("dialog").innerText()).includes(initial[0].name),
      );
      await shot("delete-confirmation");
      await page
        .getByRole("button", { name: "تأكيد الحذف", exact: true })
        .click();
      await page
        .getByText(
          "لا يمكن حذف تصنيف مرتبط بمشاريع. لم يتم تغيير التصنيف أو المشاريع.",
          { exact: true },
        )
        .waitFor();
      assert(records.some((item) => item.id === 1));
      await shot("referenced-422");
      await page.getByRole("button", { name: "إلغاء", exact: true }).click();
      const deleteBefore = requests.filter(
        (item) => item.method === "DELETE",
      ).length;
      const listReadsBeforeDelete = requests.filter(
        (item) => item.method === "GET" && item.path === prefix,
      ).length;
      await page
        .getByRole("row")
        .filter({ hasText: "اسم محفوظ بعد التعديل" })
        .getByRole("button", { name: "حذف", exact: true })
        .click();
      assert.equal(
        requests.filter((item) => item.method === "DELETE").length,
        deleteBefore,
      );
      await page
        .getByRole("button", { name: "تأكيد الحذف", exact: true })
        .evaluate((button) => {
          button.click();
          button.click();
        });
      await page.getByText("تم حذف التصنيف بنجاح.", { exact: true }).waitFor();
      await page
        .getByText("اسم محفوظ بعد التعديل", { exact: true })
        .waitFor({ state: "detached" });
      assert.equal(
        requests.filter((item) => item.method === "DELETE").length,
        deleteBefore + 1,
      );
      for (
        let i = 0;
        i < 50 &&
        requests.filter((item) => item.method === "GET" && item.path === prefix)
          .length <= listReadsBeforeDelete;
        i++
      )
        await pause(100);
      assert(
        requests.filter((item) => item.method === "GET" && item.path === prefix)
          .length > listReadsBeforeDelete,
        "Deletion triggers a fresh list read",
      );
      await page.goto(`${origin}${route}/3/edit`);
      records = records.filter((item) => item.id !== 3);
      await page.locator('[name="name"]').fill("تعديل بعد حذف التصنيف");
      await page
        .getByRole("button", { name: "حفظ التغييرات", exact: true })
        .click();
      await page
        .getByText(
          "التصنيف غير موجود أو تم حذفه. ارجع إلى القائمة لتحديث البيانات.",
          { exact: true },
        )
        .waitFor();
      assert.equal(
        await page.locator('[name="name"]').inputValue(),
        "تعديل بعد حذف التصنيف",
      );
      await shot("stale-edit");
      await page.goto(`${origin}${route}/3/edit`);
      await page
        .getByRole("heading", { name: "التصنيف غير موجود", exact: true })
        .waitFor();
      await shot("missing-category");
      for (const state of ["empty", "unavailable", "forbidden"]) {
        mode = state;
        await page.goto(`${origin}${route}`);
        if (state === "forbidden") await page.waitForURL(/\/no-access/);
        else
          await page
            .getByRole("heading", {
              name:
                state === "empty"
                  ? "لا توجد تصنيفات في هذه الصفحة"
                  : "تعذر تحميل التصنيفات",
            })
            .waitFor();
        await shot(state);
      }
      mode = "valid";
      for (const persona of ["writeOnly", "projects", "denied"]) {
        await login(persona);
        const before = requests.filter((item) =>
          item.path.startsWith(prefix),
        ).length;
        await page.goto(`${origin}${route}`);
        await page.waitForURL(/\/no-access/);
        assert.equal(
          requests.filter((item) => item.path.startsWith(prefix)).length,
          before,
        );
        if (persona === "writeOnly") {
          await shot("manage-only-denied");
          await page.goto(`${origin}${route}/new`);
          await page
            .getByRole("heading", { name: "إضافة تصنيف تبرعات" })
            .waitFor();
          assert.equal(
            await page
              .getByRole("link", { name: "عرض التصنيفات", exact: true })
              .count(),
            0,
          );
          const readsBeforeCreate = requests.filter(
            (item) => item.method === "GET" && item.path.startsWith(prefix),
          ).length;
          await page.locator('[name="name"]').fill("إنشاء دون قراءة");
          await page.locator('[name="slug"]').fill(`write-only-${width}`);
          await page
            .getByRole("button", { name: "إنشاء التصنيف", exact: true })
            .click();
          await page
            .getByText("تم إنشاء التصنيف «إنشاء دون قراءة» بنجاح.", {
              exact: true,
            })
            .waitFor();
          assert.equal(
            requests.filter(
              (item) => item.method === "GET" && item.path.startsWith(prefix),
            ).length,
            readsBeforeCreate,
          );
          await page.goto(`${origin}${route}/1/edit`);
          await page.waitForURL(/\/no-access/);
        }
      }
      await login("admin");
      await page.goto(`${origin}${route}`);
      await page
        .getByRole("link", { name: "إضافة تصنيف", exact: true })
        .waitFor();
      assert((await page.locator('a[href="/dashboard/articles"]').count()) > 0);
      await shot("admin-list");
      assert.deepEqual(errors, []);
      observations.push(
        `${width}px: category-only navigation, viewer controls, create/duplicate slug/exact payload/duplicate-submit, edit/PATCH, confirmed DELETE/204/refetch, referenced 422, stale/missing 404, empty/unavailable/403, manage-only creation without reads, no-access guards, admin navigation, dialog keyboard and error focus; no document overflow or page errors`,
      );
      await context.close();
    }
    assert(
      requests
        .filter((item) => item.method !== "GET")
        .every((item) => item.path.startsWith(prefix)),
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
  } finally {
    if (browser) await browser.close();
    next.kill();
    await new Promise((resolve) => backend.close(resolve));
  }
})().catch((error) => {
  writeFileSync(
    path.join(output, "failed-browser-run.json"),
    JSON.stringify({ message: error.message, records, requests }, null, 2),
  );
  console.error(error);
  process.exitCode = 1;
});
