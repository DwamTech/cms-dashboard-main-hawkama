import http from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const output = fileURLToPath(new URL(".", import.meta.url)), root = path.resolve(output, "../.."), origin = "http://127.0.0.1:3325", route = "/dashboard/donations/donors", prefix = "/api/admin/donors";
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const personas = { admin: [], donorOnly: ["donations.donors.view"], historyOnly: ["donations.donations.view"], both: ["donations.donors.view", "donations.donations.view"], manageOnly: ["donations.donors.manage"], denied: [], expired: ["donations.donors.view"] };
const donors = [
  { id: 1, uuid: "donor1", name: "متبرع اصطناعي لدعم المشروعات التعليمية في المجتمع ".repeat(4).trim(), email: "synthetic-donor@example.test", phone: "+201000000001", locale: "ar", privacy_state: "private", email_verified_at: "2026-10-24T09:00:00Z", phone_verified_at: null, preferences: { email_consent: true, sms_consent: false, project_updates_consent: null, receipt_consent: false, consented_at: "2026-10-01T09:00:00Z", revoked_at: null } },
  { id: 2, uuid: "donor2", name: "سجل ضيف اصطناعي بلا اتصال", email: null, phone: null, locale: null, privacy_state: "active", email_verified_at: null, phone_verified_at: null, preferences: null },
  { id: 3, uuid: "donor3", name: "اسم معلن اصطناعي", email: null, phone: null, locale: "en", privacy_state: "public_name", email_verified_at: null, phone_verified_at: null, preferences: { email_consent: false, sms_consent: false, project_updates_consent: false, receipt_consent: false, consented_at: null, revoked_at: "2026-10-23T09:00:00Z" } },
];
const initialRecord = { reference: "DON-TEST-LONG-REFERENCE-".repeat(5), amount_minor: "9007199254740993", currency: "EGP", status: "initiated", reservation_state: "active", created_at: "2026-10-24T09:00:00Z", is_public_anonymous: true, is_general: false, project: { title: "مشروع اصطناعي لتعليم الأطفال ودعم المجتمع ".repeat(3), reference: "PRJ-SYNTHETIC" } };
const records = [initialRecord, { ...initialRecord, reference: "DON-GENERAL", amount_minor: "12345", currency: "KWD", status: "confirmed", reservation_state: "none", project: null, is_general: true, is_public_anonymous: false }, { ...initialRecord, reference: "DON-JPY", amount_minor: "123", currency: "JPY", status: "cancelled", reservation_state: "released" }];
const requests = [], screenshots = [], observations = [];
let mode = "valid";
const backend = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3324"), persona = req.headers.authorization?.replace("Bearer synthetic-", "") || "denied", grants = personas[persona] || [];
  assert.equal(req.method, "GET", "Donor QA must never issue an upstream mutation");
  requests.push({ method: req.method, path: url.pathname, query: url.search, persona });
  res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "private, no-store");
  const send = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)); };
  if (url.pathname === "/api/dashboard/me") return persona === "expired" || mode === "unauthenticated" ? send(401, { message: "Expired fixture" }) : send(200, { actor: { id: "42", name: "مراجع المتبرعين", email: "actor@example.test", role: persona === "admin" ? "admin" : "reviewer", is_active: true, dashboard_permissions: grants } });
  if (!url.pathname.startsWith(prefix)) return send(403, { message: "Unrelated fixture endpoint" });
  const history = url.pathname.endsWith("/contributions");
  if (persona !== "admin" && !grants.includes(history ? "donations.donations.view" : "donations.donors.view")) return send(403, { message: "Forbidden" });
  if (mode === "unavailable" || (mode === "history-unavailable" && history)) return send(503, { message: "Backend stack and private details must never render", private_contact: donors[0].email });
  if (mode === "forbidden") return send(403, { message: "Forbidden" });
  if (mode === "unauthenticated") return send(401, { message: "Expired" });
  if (mode === "malformed") return send(200, { data: { private_contact: donors[0].email } });
  const id = Number(url.pathname.slice(prefix.length + 1).split("/")[0]), donor = donors.find(item => item.id === id);
  if (id && !donor) return send(404, { message: "Missing donor" });
  if (id && !history) return send(200, { data: donor });
  let data = history ? (id === 1 ? records : []) : donors;
  if (mode === "empty") data = [];
  if (!history && url.searchParams.has("privacy_state")) data = data.filter(item => item.privacy_state === url.searchParams.get("privacy_state"));
  if (!history && url.searchParams.has("search")) data = data.filter(item => item.name.includes(url.searchParams.get("search")));
  const page = Number(url.searchParams.get("page") || 1), size = Number(url.searchParams.get("per_page") || 15);
  return send(200, { data: data.slice((page - 1) * size, page * size), meta: { current_page: page, last_page: Math.max(1, Math.ceil(data.length / size)), per_page: size, total: data.length }, links: { next: "https://evil.test/private" } });
});
let next, browser;
try {
  mkdirSync(output, { recursive: true }); await new Promise(resolve => backend.listen(3324, "127.0.0.1", resolve));
  next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", "3325"], { cwd: root, windowsHide: true, stdio: "ignore", env: { ...process.env, BACKEND_API_URL: "http://127.0.0.1:3324/api", DASHBOARD_ORIGIN: origin } });
  let ready = false; for (let i = 0; i < 80; i++) { try { if ((await fetch(`${origin}/login`)).ok) { ready = true; break; } } catch {} await pause(250); } assert(ready, "Next startup");
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  for (const width of [1440, 390]) {
    mode = "valid";
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1000 } }), page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const login = persona => context.addCookies([{ name: "cms_session", value: `synthetic-${persona}`, url: origin, httpOnly: true }]);
    const reads = () => requests.filter(item => item.path.startsWith(prefix)).length;
    const shot = async name => { await pause(150); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow: ${name}`); const filename = `${width}-${name}.png`; await page.screenshot({ path: path.join(output, filename), fullPage: true, animations: "disabled" }); screenshots.push(filename); };
    const assertPrivacy = async response => { const headers = response.headers(); assert(headers["cache-control"].includes("no-store")); assert(headers["cache-control"].includes("private")); assert(headers["x-robots-tag"].includes("noindex")); assert.equal(headers["referrer-policy"], "no-referrer"); assert((await page.locator('meta[name="robots"]').getAttribute("content")).includes("noindex")); };
    await login("admin"); let response = await page.goto(`${origin}${route}`); await page.getByRole("heading", { name: "المتبرعون", exact: true }).waitFor(); await assertPrivacy(response); assert(!(await page.locator("main").innerText()).includes(donors[0].email)); assert.equal(await page.locator(`a[href="${route}/1"]`).count(), 1); await shot("admin-directory");
    await page.locator("#donor-search").fill("اسم معلن"); await page.getByRole("button", { name: "تطبيق", exact: true }).click(); await page.waitForURL(/search=/); await page.getByRole("link", { name: donors[2].name, exact: true }).waitFor(); assert(!new URL(page.url()).searchParams.has("page")); await shot("name-search");
    await page.locator("#donor-search").fill(""); await page.locator("#donor-privacy").selectOption("private"); await page.getByRole("button", { name: "تطبيق", exact: true }).click(); await page.waitForURL(/privacy_state=private/); await page.getByRole("link", { name: donors[0].name, exact: true }).waitFor(); await shot("privacy-filter");
    await page.goto(`${origin}${route}?per_page=1`); await page.getByRole("link", { name: "التالي", exact: true }).focus(); await page.keyboard.press("Enter"); await page.waitForURL(/page=2/); assert.equal(new URL(page.url()).searchParams.get("per_page"), "1"); await page.getByRole("link", { name: donors[1].name, exact: true }).waitFor(); await shot("directory-page2");
    response = await page.goto(`${origin}${route}/1`); await page.getByText(donors[0].email, { exact: true }).waitFor(); await assertPrivacy(response); assert(!(await page.title()).includes(donors[0].name)); await shot("donor-detail"); await page.getByRole("heading", { name: "تفضيلات الموافقة", exact: true }).scrollIntoViewIfNeeded(); await shot("consent");
    await page.getByRole("link", { name: "سجل مساهمات المتبرع", exact: true }).click(); await page.waitForURL(/\/contributions$/); await page.getByText(/90,071,992,547,409.93 EGP/).waitFor(); await page.getByText("12.345 KWD", { exact: true }).waitFor(); await page.getByText("تبرع عام", { exact: true }).waitFor(); await shot("mixed-history"); await page.getByText("12.345 KWD", { exact: true }).scrollIntoViewIfNeeded(); await shot("general-contribution");
    const hrefs = await page.locator("main a").evaluateAll(links => links.map(link => link.getAttribute("href"))); assert(!hrefs.some(href => /contributions\/.+|receipts|DON-/.test(href))); assert(!hrefs.some(href => href.includes(donors[0].email)));
    await page.goto(`${origin}${route}/1/contributions?per_page=1`); await page.getByRole("link", { name: "التالي", exact: true }).click(); await page.waitForURL(/page=2/); await page.getByText("12.345 KWD", { exact: true }).waitFor(); await shot("history-page2");
    await page.goto(`${origin}${route}/2`); await page.getByText("ارتباط السجل بحساب مستخدم غير متاح في هذا العقد.", { exact: false }).waitFor(); assert(!(await page.locator("main").innerText()).includes("@example.test")); await shot("null-contact");
    await page.goto(`${origin}${route}/2/contributions`); await page.getByText("لا توجد مساهمات في هذه الصفحة", { exact: true }).waitFor(); await shot("empty-history");
    await login("donorOnly"); await page.goto(`${origin}${route}`); await page.getByRole("heading", { name: "المتبرعون", exact: true }).waitFor(); if (width === 1440) { assert((await page.locator(`a[href="${route}"]`).count()) > 0); assert.equal(await page.locator('a[href="/dashboard/donations/projects"]').count(), 0); } await page.goto(`${origin}${route}/1`); assert.equal(await page.getByRole("link", { name: "سجل مساهمات المتبرع", exact: true }).count(), 0); await shot("donor-view-only"); let before = reads(); await page.goto(`${origin}${route}/1/contributions`); await page.waitForURL(/no-access/); assert.equal(reads(), before);
    await login("both"); await page.goto(`${origin}${route}/1/contributions`); await page.getByText(/90,071,992,547,409.93 EGP/).waitFor(); await shot("delegated-history");
    for (const persona of ["historyOnly", "manageOnly", "denied"]) { await login(persona); before = reads(); for (const suffix of ["", "/1", "/1/contributions"]) { await page.goto(`${origin}${route}${suffix}`); await page.waitForURL(/no-access/); } assert.equal(reads(), before); if (width === 1440) assert.equal(await page.locator(`a[href="${route}"]`).count(), 0); } await shot("forbidden-actor");
    await login("expired"); before = reads(); await page.goto(`${origin}${route}`); await page.waitForURL(/\/login/); assert.equal(reads(), before); await shot("expired-session");
    await login("admin"); await page.goto(`${origin}${route}/999`); await page.getByText("سجل المتبرع غير موجود", { exact: true }).waitFor(); await shot("missing-donor"); before = reads(); await page.goto(`${origin}${route}/0`); await page.getByText("سجل المتبرع غير موجود", { exact: true }).waitFor(); assert.equal(reads(), before);
    mode = "empty"; await page.goto(`${origin}${route}`); await page.getByText("لا يوجد متبرعون مطابقون", { exact: true }).waitFor(); await shot("empty-directory"); mode = "valid";
    await page.goto(`${origin}${route}?page=999&per_page=1`); await page.getByText("لا يوجد متبرعون مطابقون", { exact: true }).waitFor(); await page.getByRole("link", { name: "السابق", exact: true }).waitFor(); await shot("out-of-range");
    await page.goto(`${origin}${route}?privacy_state=private&privacy_state=public_name`); await page.getByRole("link", { name: donors[1].name, exact: true }).waitFor(); assert(!requests.at(-1)?.query.includes("privacy_state"));
    for (const failure of ["unavailable", "malformed", "history-unavailable"]) { mode = failure; await page.goto(`${origin}${route}${failure === "history-unavailable" ? "/1/contributions" : ""}`); await page.getByText("تعذر تحميل البيانات", { exact: true }).waitFor(); assert(!(await page.locator("main").innerText()).includes("Backend stack")); assert(!(await page.locator("main").innerText()).includes(donors[0].email)); await shot(failure); } mode = "valid";
    for (const [failure, destination] of [["forbidden", /no-access/], ["unauthenticated", /\/login/]]) { mode = failure; await page.goto(`${origin}${route}`); await page.waitForURL(destination); } mode = "valid";
    await context.clearCookies(); before = reads(); await page.goto(`${origin}${route}?search=synthetic-private-name`); await page.waitForURL(/\/login/); assert(!page.url().includes("synthetic-private-name")); assert.equal(reads(), before);
    const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } })); assert(!storage.includes(donors[0].email)); assert(!storage.includes(donors[0].phone)); assert(!storage.includes(donors[0].name)); assert.deepEqual(errors, []);
    observations.push(`${width}px: admin/delegated directory, name-only search, privacy filter, keyboard pagination, minimal list contacts, donor/contact/nullable consent detail, guest-shaped record without account inference, exact mixed-currency/general/anonymity history, scoped pagination and no fabricated detail/receipt links; independent grants prevent unauthorized reads; missing/expired session,404/401/403/503/malformed, empty/out-of-range/conflicting filters; noindex/private no-store/no-referrer and no PII in app storage; no overflow/page errors`); await context.close();
  }
  assert(requests.every(item => item.method === "GET")); assert(requests.filter(item => item.path.startsWith(prefix)).every(item => /^\/api\/admin\/donors(?:\/[1-9]\d*(?:\/contributions)?)?$/.test(item.path)));
  writeFileSync(path.join(output, "browser-results.json"), JSON.stringify({ result: "PASS", observations, screenshots, requests }, null, 2)); console.log(JSON.stringify({ result: "PASS", observations, screenshots: screenshots.length }, null, 2));
} catch (error) { writeFileSync(path.join(output, "failed-browser-run.json"), JSON.stringify({ error: error.stack, requests }, null, 2)); console.error(error); process.exitCode = 1; }
finally { if (browser) await browser.close(); if (next) next.kill(); await new Promise(resolve => backend.close(resolve)); }
