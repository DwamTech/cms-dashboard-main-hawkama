// Run after npm run build. PLAYWRIGHT_MODULE may point to an external installation.
// Only local synthetic read endpoints are served; no Laravel connection is used.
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
const scriptDirectory = fileURLToPath(new URL(".", import.meta.url));
const root = path.resolve(scriptDirectory, "../..");
const output = process.env.QA_OUTPUT_DIRECTORY
  ? path.resolve(root, process.env.QA_OUTPUT_DIRECTORY)
  : scriptDirectory;
let mode = "valid";
const requests = [];
const actor = {
  id: "42",
  name: "مراجع التبرعات",
  email: "synthetic@example.test",
  role: "editor",
  is_active: true,
  dashboard_permissions: ["donations.projects.view"],
};
const personas = {
  admin: { ...actor, role: "admin", dashboard_permissions: [] },
  mixed: {
    ...actor,
    role: "reviewer",
    dashboard_permissions: [
      "donations.projects.view",
      "donations.categories.view",
      "donations.projects.manage",
      "donations.updates.manage",
      "donations.reconciliation.decide",
    ],
  },
  category: { ...actor, dashboard_permissions: ["donations.categories.view"] },
  projectManager: {
    ...actor,
    dashboard_permissions: ["donations.projects.manage"],
  },
  categoryManager: {
    ...actor,
    dashboard_permissions: ["donations.categories.manage"],
  },
  denied: { ...actor, dashboard_permissions: [] },
};
const project = {
  id: 1,
  reference: "PRJ-SYNTHETIC",
  title: "مشروع تجريبي لاختبار عرض عنوان طويل مع مبالغ وعملات مستقلة",
  category: { id: 4, name: "التعليم", slug: "education" },
  country_code: "EG",
  currency: "EGP",
  status: "published",
  target_amount_minor: 100001,
  collected_amount_minor: 12501,
  progress_percent: 12.5,
  acceptance_starts_at: "2026-10-20T00:00:00Z",
  acceptance_ends_at: "2026-12-01T00:00:00Z",
};
const backend = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3317");
  requests.push({ method: req.method, path: url.pathname, query: url.search });
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const send = (status, data) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (req.method !== "GET") return send(405, { message: "Read only fixture" });
  if (url.pathname === "/api/dashboard/me")
    return send(200, {
      actor:
        personas[req.headers.authorization?.replace("Bearer synthetic-", "")] ??
        actor,
    });
  if (url.pathname === "/api/admin/donation-projects") {
    if (mode === "unavailable") return send(503, { message: "Unavailable" });
    if (mode === "forbidden") return send(403, { message: "Forbidden" });
    if (mode === "unauthorized")
      return send(401, { message: "Unauthenticated" });
    const page = Number(url.searchParams.get("page") || 1);
    const filtered =
      url.searchParams.has("status") ||
      url.searchParams.has("country_code") ||
      url.searchParams.has("donation_project_category_id");
    return send(200, {
      data:
        mode === "empty"
          ? []
          : [
              { ...project, id: page },
              {
                ...project,
                id: page + 10,
                reference: "PRJ-KWD",
                currency: "KWD",
                target_amount_minor: "9223372036854775807",
              },
            ],
      meta: {
        current_page: page,
        last_page: mode === "empty" ? 1 : 3,
        total: mode === "empty" ? 0 : filtered ? 2 : 6,
        per_page: Number(url.searchParams.get("per_page") || 15),
      },
    });
  }
  return send(403, { message: "Unrelated fixture endpoint" });
});
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
(async () => {
  mkdirSync(output, { recursive: true });
  await new Promise((resolve) => backend.listen(3317, "127.0.0.1", resolve));
  const next = spawn(
    process.execPath,
    [
      path.join(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3316",
    ],
    {
      cwd: root,
      env: {
        ...process.env,
        BACKEND_API_URL: "http://127.0.0.1:3317/api",
        DASHBOARD_ORIGIN: "http://127.0.0.1:3316",
      },
      stdio: "ignore",
      windowsHide: true,
    },
  );
  let browser;
  const observations = [];
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try {
        const response = await fetch("http://127.0.0.1:3316/login");
        if (response.ok) {
          ready = true;
          break;
        }
      } catch {}
      await pause(300);
    }
    assert(ready, "Local Next.js server did not start");
    browser = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH ||
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true,
    });
    for (const [device, viewport] of [
      ["desktop", { width: 1440, height: 1000 }],
      ["mobile", { width: 390, height: 844 }],
    ]) {
      const context = await browser.newContext({ viewport });
      await context.addCookies([
        {
          name: "cms_session",
          value: "synthetic-viewer",
          url: "http://127.0.0.1:3316",
          httpOnly: true,
        },
      ]);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      for (const [screen, route] of [
        ["overview", "/dashboard/donations"],
        ["projects", "/dashboard/donations/projects"],
      ]) {
        mode = "valid";
        await page.goto(`http://127.0.0.1:3316${route}`);
        await page
          .getByRole("heading", {
            name: screen === "overview" ? "نظرة عامة" : "المشاريع",
            exact: true,
          })
          .waitFor();
        if (screen === "projects") {
          assert(
            await page.getByText("PRJ-SYNTHETIC", { exact: true }).isVisible(),
          );
          assert(
            (await page
              .getByText("92,233,720,368,547,758.07 KWD", { exact: true })
              .count()) === 0,
          );
          assert(
            await page
              .getByText("9,223,372,036,854,775.807 KWD", { exact: true })
              .isVisible(),
          );
        }
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          `${device} ${screen} overflow`,
        );
        await page.screenshot({
          path: path.join(output, `${device}-${screen}.png`),
          fullPage: true,
        });
        if (device === "mobile" && screen === "projects") {
          await page
            .getByText("125.01 EGP", { exact: true })
            .scrollIntoViewIfNeeded();
          await page.screenshot({
            path: path.join(output, "mobile-project-funding.png"),
            fullPage: true,
          });
        }
        observations.push(
          `${device} ${screen}: visible Arabic content, no document overflow`,
        );
      }
      if (device === "desktop") {
        await page.getByRole("link", { name: "التالي", exact: true }).click();
        await page.waitForURL(/page=2/);
        await page.locator('input[name="country_code"]').fill("EG");
        await page.getByRole("button", { name: "تطبيق", exact: true }).click();
        await page.waitForURL(/country_code=EG/);
        assert(!new URL(page.url()).searchParams.has("page"));
        observations.push(
          "Pagination requests page 2; filters submit a GET and reset page",
        );
        for (const state of ["empty", "unavailable"]) {
          mode = state;
          for (const [screen, route] of [
            ["overview", "/dashboard/donations"],
            ["projects", "/dashboard/donations/projects"],
          ]) {
            await page.goto(`http://127.0.0.1:3316${route}`);
            await page
              .getByRole("heading", {
                name:
                  state === "empty"
                    ? screen === "overview"
                      ? "لا توجد مشاريع تبرعات بعد"
                      : "لا توجد مشاريع مطابقة"
                    : "تعذر تحميل التبرعات",
              })
              .first()
              .waitFor();
            await page.screenshot({
              path: path.join(output, `${state}-${screen}.png`),
              fullPage: true,
            });
          }
          observations.push(`${state}: overview and projects states verified`);
        }
        mode = "forbidden";
        await page.goto("http://127.0.0.1:3316/dashboard/donations/projects");
        await page.waitForURL(/\/dashboard\/no-access/);
        await page.screenshot({
          path: path.join(output, "forbidden.png"),
          fullPage: true,
        });
        mode = "valid";
        await context.addCookies([
          {
            name: "cms_session",
            value: "synthetic-denied",
            url: "http://127.0.0.1:3316",
            httpOnly: true,
          },
        ]);
        const before = requests.filter(
          (r) => r.path === "/api/admin/donation-projects",
        ).length;
        await page.goto("http://127.0.0.1:3316/dashboard/donations");
        await page.waitForURL(/\/dashboard\/no-access/);
        assert.equal(
          requests.filter((r) => r.path === "/api/admin/donation-projects")
            .length,
          before,
        );
        assert.equal(
          await page
            .getByRole("link", { name: "التبرعات", exact: true })
            .count(),
          0,
        );
        observations.push(
          "Upstream 403 redirects to no-access; denied viewer hides menu and issues no project request",
        );
        for (const persona of Object.keys(personas)) {
          await context.addCookies([
            {
              name: "cms_session",
              value: `synthetic-${persona}`,
              url: "http://127.0.0.1:3316",
              httpOnly: true,
            },
          ]);
          const allowed = persona === "admin" || persona === "mixed";
          for (const route of [
            "/dashboard/donations",
            "/dashboard/donations/projects",
          ]) {
            const before = requests.filter(
              (request) => request.path === "/api/admin/donation-projects",
            ).length;
            await page.goto(`http://127.0.0.1:3316${route}`);
            if (allowed) {
              assert.equal(new URL(page.url()).pathname, route);
              assert(
                (await page.locator('a[href="/dashboard/donations"]').count()) >
                  0,
              );
              assert(
                requests.filter(
                  (request) => request.path === "/api/admin/donation-projects",
                ).length > before,
              );
              const session = await page.evaluate(
                async () => (await fetch("/api/auth/session")).status,
              );
              assert.equal(
                session,
                200,
                `${persona} BFF session validates known grants`,
              );
              if (persona === "admin") {
                for (const href of [
                  "/dashboard/articles",
                  "/dashboard/reports",
                  "/dashboard/supervisors",
                ])
                  assert(
                    (await page.locator(`a[href="${href}"]`).count()) > 0,
                    `Retains ${href}`,
                  );
              } else {
                assert.equal(
                  await page
                    .locator('a[href="/dashboard/supervisors"]')
                    .count(),
                  0,
                );
              }
            } else {
              await page.waitForURL(/\/dashboard\/no-access/);
              assert.equal(
                requests.filter(
                  (request) => request.path === "/api/admin/donation-projects",
                ).length,
                before,
              );
              assert.equal(
                await page.locator('a[href="/dashboard/donations"]').count(),
                0,
              );
            }
          }
          if (["admin", "mixed", "denied"].includes(persona))
            await page.screenshot({
              path: path.join(output, `${persona}-navigation.png`),
              fullPage: true,
            });
          observations.push(
            `${persona}: both Donations routes ${allowed ? "authorized; known permission session metadata validates" : "denied; no module navigation or project reads"}`,
          );
        }
      }
      assert.deepEqual(errors, [], `${device} browser errors`);
      await context.close();
    }
    assert(requests.every((r) => r.method === "GET"));
    writeFileSync(
      path.join(output, "browser-results.json"),
      JSON.stringify({ result: "PASS", observations, requests }, null, 2),
    );
    console.log(JSON.stringify({ result: "PASS", observations }, null, 2));
  } finally {
    if (browser) await browser.close();
    next.kill();
    await new Promise((resolve) => backend.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
