import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const output = fileURLToPath(new URL('.', import.meta.url)), root = path.resolve(output, '../..');
const origin = 'http://127.0.0.1:3327', route = '/dashboard/donations/records', prefix = '/api/admin/donations';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const personas = { admin: [], recordOnly: ['donations.donations.view'], both: ['donations.donations.view', 'donations.donors.view'], donorOnly: ['donations.donors.view'], projectOnly: ['donations.projects.view', 'donations.projects.manage'], manageOnly: ['donations.donors.manage'], reconciliationOnly: ['donations.reconciliation.view'], denied: [], expired: ['donations.donations.view'] };
const first = { id: '9007199254740993', donor_id: '42', reference: 'DON-SYNTHETIC-LONG-REFERENCE-'.padEnd(64, 'A'), amount_minor: '9007199254740993', currency: 'EGP', status: 'initiated', reservation_state: 'active', created_at: '2026-10-24T09:00:00Z', is_public_anonymous: true, project: { reference: 'PRJ-SYNTHETIC', title: 'مشروع تعليمي لدعم الأطفال في المجتمع '.repeat(5) }, is_general: false };
const records = [first,
  { ...first, id: '2', reference: 'DON-GENERAL', amount_minor: '12345', currency: 'KWD', status: 'confirmed', reservation_state: 'none', project: null, is_general: true, is_public_anonymous: false, created_at: '2026-10-24T08:00:00Z' },
  { ...first, id: '3', reference: 'DON-MISSING-PROJECT', amount_minor: '123', currency: 'JPY', status: 'cancelled', reservation_state: 'released', project: null, is_general: false, created_at: null },
  { ...first, id: '4', reference: 'مرجع-تبرع-اصطناعي-'.repeat(3), amount_minor: '12345', currency: 'BHD', status: 'confirmed', reservation_state: 'converted', created_at: '2026-10-24T07:00:00Z' },
  { ...first, id: '5', reference: 'DON-LARGE-DONOR', donor_id: '9007199254740993', created_at: '2026-10-23T23:59:59Z' },
  { ...first, id: '6', reference: 'DON-UTC-END', created_at: '2026-10-24T23:59:59Z' },
];
const requests = [], screenshots = [], observations = [];
let mode = 'valid';
function paginator(data, url) {
  const page = Number(url.searchParams.get('page') || 1), size = Number(url.searchParams.get('per_page') || 15);
  return { data: data.slice((page - 1) * size, page * size), meta: { current_page: page, last_page: Math.max(1, Math.ceil(data.length / size)), per_page: size, total: data.length }, links: { next: 'https://evil.test/arbitrary' } };
}
const backend = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:3326'), persona = req.headers.authorization?.replace('Bearer synthetic-', '') || 'denied', grants = personas[persona] || [];
  requests.push({ method: req.method, path: url.pathname, query: url.search, persona });
  assert.equal(req.method, 'GET', 'Read-only browser QA upstream must never mutate');
  res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'private, no-store');
  const send = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)); };
  if (url.pathname === '/api/dashboard/me') return persona === 'expired' || mode === 'unauthenticated' ? send(401, { message: 'Expired fixture' }) : send(200, { actor: { id: '42', name: 'مراجع اصطناعي', email: 'actor@example.test', role: persona === 'admin' ? 'admin' : 'reviewer', is_active: true, dashboard_permissions: grants } });
  const isGlobal = url.pathname === prefix || url.pathname.startsWith(`${prefix}/`);
  const scoped = url.pathname.match(/^\/api\/admin\/donors\/(\d+)\/contributions(?:\/(\d+))?$/);
  if (isGlobal || scoped) {
    if (persona !== 'admin' && !grants.includes('donations.donations.view')) return send(403, { message: 'Forbidden' });
    if (mode === 'forbidden') return send(403, { message: 'Forbidden' });
    if (mode === 'unavailable') return send(503, { message: 'Private SQL/provider failure must never render', contact: 'private@example.test' });
    if (mode === 'rejected') return send(422, { message: 'Private validation failure', errors: { reference: ['secret'] } });
    if (mode === 'malformed') return send(200, { data: [{ ...first, amount_minor: 9007199254740992 }], meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 } });
    const id = scoped?.[2] ?? (isGlobal && url.pathname !== prefix ? url.pathname.slice(prefix.length + 1) : undefined);
    if (id) { const record = records.find(item => item.id === id && (!scoped || item.donor_id === scoped[1])); return record ? send(200, { data: record }) : send(404, { message: 'Missing scoped record' }); }
    let data = mode === 'empty' ? [] : records.filter(item => !scoped || item.donor_id === scoped[1]);
    for (const key of ['status', 'reservation_state', 'currency', 'reference', 'donor_id']) if (url.searchParams.has(key)) data = data.filter(item => item[key] === url.searchParams.get(key));
    if (url.searchParams.has('project_id')) data = data.filter(item => item.project && url.searchParams.get('project_id') === '7');
    if (url.searchParams.has('date_from')) data = data.filter(item => item.created_at && item.created_at.slice(0, 10) >= url.searchParams.get('date_from') && item.created_at.slice(0, 10) <= url.searchParams.get('date_to'));
    return send(200, paginator(data, url));
  }
  const donor = url.pathname.match(/^\/api\/admin\/donors\/(\d+)$/);
  if (donor) {
    if (persona !== 'admin' && !grants.includes('donations.donors.view')) return send(403, { message: 'Forbidden' });
    return send(200, { data: { id: Number(donor[1]), uuid: 'fixture-donor', name: 'متبرع اصطناعي', email: null, phone: null, locale: 'ar', privacy_state: 'private', email_verified_at: null, phone_verified_at: null, preferences: null } });
  }
  return send(403, { message: 'Unrelated fixture endpoint' });
});
let next, browser;
try {
  mkdirSync(output, { recursive: true }); await new Promise(resolve => backend.listen(3326, '127.0.0.1', resolve));
  next = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', '3327'], { cwd: root, windowsHide: true, stdio: 'ignore', env: { ...process.env, BACKEND_API_URL: 'http://127.0.0.1:3326/api', DASHBOARD_ORIGIN: origin } });
  let ready = false; for (let i = 0; i < 80; i++) { try { if ((await fetch(`${origin}/login`)).ok) { ready = true; break; } } catch {} await pause(250); } assert(ready, 'Next startup');
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  for (const width of [1440, 390]) {
    mode = 'valid';
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1000 } }), page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const login = persona => context.addCookies([{ name: 'cms_session', value: `synthetic-${persona}`, url: origin, httpOnly: true }]);
    const reads = () => requests.filter(item => item.path.startsWith(prefix) || item.path.startsWith('/api/admin/donors/')).length;
    const shot = async name => { await pause(100); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Document overflow: ${name}`); const filename = `${width}-${name}.png`; await page.screenshot({ path: path.join(output, filename), fullPage: true, animations: 'disabled' }); screenshots.push(filename); };
    const privacy = async response => { const headers = response.headers(); assert(headers['cache-control'].includes('private')); assert(headers['cache-control'].includes('no-store')); assert(headers['x-robots-tag'].includes('noindex')); assert.equal(headers['referrer-policy'], 'no-referrer'); assert((await page.locator('meta[name="robots"]').getAttribute('content')).includes('noindex')); };
    await login('admin'); let response = await page.goto(`${origin}${route}`); await page.getByRole('heading', { name: 'سجلات التبرعات', exact: true }).waitFor(); await privacy(response); await shot('admin-filters');
    await page.getByText('90,071,992,547,409.93 EGP', { exact: true }).first().scrollIntoViewIfNeeded(); assert((await page.locator('caption').boundingBox()).width > 200, 'Responsive caption must retain readable width'); await shot('list-large-amount'); assert(!(await page.locator('main').innerText()).includes('private@example.test'));
    for (const status of ['initiated', 'confirmed', 'cancelled']) { await page.goto(`${origin}${route}`); await page.locator('#record-status').selectOption(status); await page.getByRole('button', { name: 'تطبيق', exact: true }).click(); await page.waitForURL(url => url.searchParams.get('status') === status); await page.locator('table').waitFor(); assert(requests.some(item => item.path === prefix && new URLSearchParams(item.query).get('status') === status)); await shot(`status-${status}`); }
    for (const value of ['none', 'active', 'converted', 'released']) { await page.goto(`${origin}${route}?reservation_state=${value}`); await page.locator('table').waitFor(); assert(!(await page.locator('main').innerText()).includes('تعذر تحميل')); }
    await page.goto(`${origin}${route}`); await page.locator('#record-currency').fill('KWD'); await page.locator('#record-reference').fill('DON-GENERAL'); await page.getByRole('button', { name: 'تطبيق', exact: true }).click(); await page.waitForURL(/currency=KWD/); await page.getByText('12.345 KWD', { exact: true }).scrollIntoViewIfNeeded(); await shot('currency-reference');
    await page.goto(`${origin}${route}?date_from=2026-10-24&date_to=2026-10-24`); await page.getByRole('link', { name: 'DON-UTC-END', exact: true }).waitFor(); assert.equal(await page.getByRole('link', { name: 'DON-LARGE-DONOR', exact: true }).count(), 0); await page.locator('#record-date_from').scrollIntoViewIfNeeded(); await shot('utc-guidance'); assert(requests.some(item => item.path === prefix && item.query.includes('date_from=2026-10-24') && item.query.includes('date_to=2026-10-24')));
    await page.goto(`${origin}${route}?currency=EGP&per_page=1`); await page.getByRole('link', { name: 'التالي', exact: true }).focus(); await page.keyboard.press('Enter'); await page.waitForURL(/page=2/); assert.equal(new URL(page.url()).searchParams.get('currency'), 'EGP'); await shot('keyboard-pagination');
    response = await page.goto(`${origin}${route}/${first.id}`); await page.getByRole('heading', { name: 'تفاصيل سجل التبرع', exact: true }).waitFor(); await privacy(response); await page.getByText('90,071,992,547,409.93 EGP', { exact: true }).waitFor(); await shot('detail-large-id'); await page.getByRole('heading', { name: 'سياق المتبرع', exact: true }).scrollIntoViewIfNeeded(); await page.getByRole('link', { name: 'عرض بيانات المتبرع', exact: true }).waitFor(); await shot('donor-link');
    await page.goto(`${origin}${route}/2`); await page.getByText('تبرع عام', { exact: false }).waitFor(); await shot('general-detail');
    await page.goto(`${origin}${route}/3`); await page.getByText('بيانات المشروع غير متاحة', { exact: false }).waitFor(); await shot('missing-project-date');
    await page.goto(`${origin}${route}/4`); await page.getByText(records[3].reference, { exact: true }).waitFor(); await shot('long-arabic-reference');
    await page.goto(`${origin}${route}/5`); assert.equal(await page.getByRole('link', { name: 'عرض بيانات المتبرع', exact: true }).count(), 0); await shot('unsafe-donor-link-omitted');
    await login('recordOnly'); const beforeDonationOnly = requests.length; await page.goto(`${origin}${route}`); await page.getByRole('heading', { name: 'سجلات التبرعات', exact: true }).waitFor(); if (width === 1440) { assert((await page.locator(`a[href="${route}"]`).count()) > 0); assert.equal(await page.locator('a[href="/dashboard/donations/projects"]').count(), 0); }
    await page.goto(`${origin}${route}/${first.id}`); assert.equal(await page.getByRole('link', { name: 'عرض بيانات المتبرع', exact: true }).count(), 0); assert(!requests.slice(beforeDonationOnly).some(item => item.path.startsWith('/api/admin/donors/'))); await shot('donation-view-only');
    await login('both'); await page.goto(`${origin}/dashboard/donations/donors/42/contributions`); const scopedLink = page.locator(`a[href="/dashboard/donations/donors/42/contributions/${first.id}"]`); await scopedLink.scrollIntoViewIfNeeded(); await scopedLink.click(); await page.waitForURL(new RegExp(`/contributions/${first.id}$`)); await page.getByRole('heading', { name: 'تفاصيل مساهمة المتبرع', exact: true }).waitFor(); await page.getByText('متبرع اصطناعي', { exact: true }).waitFor(); await shot('scoped-detail');
    let before = requests.length; await page.goto(`${origin}/dashboard/donations/donors/99/contributions/${first.id}`); await page.getByText('سجل المتبرع غير موجود', { exact: true }).waitFor(); assert(requests.slice(before).some(item => item.path === `/api/admin/donors/99/contributions/${first.id}`)); assert(!requests.slice(before).some(item => item.path.startsWith(prefix))); await shot('cross-donor-404');
    for (const persona of ['donorOnly', 'projectOnly', 'manageOnly', 'reconciliationOnly', 'denied']) { await login(persona); before = reads(); await page.goto(`${origin}${route}`); await page.waitForURL(/no-access/); await page.goto(`${origin}${route}/${first.id}`); await page.waitForURL(/no-access/); assert.equal(reads(), before); } await shot('forbidden-actor');
    await login('expired'); before = reads(); await page.goto(`${origin}${route}`); await page.waitForURL(/\/login/); assert.equal(reads(), before); await shot('expired-session');
    await login('admin'); await page.goto(`${origin}${route}/999`); await page.getByText('سجل التبرع غير موجود', { exact: true }).waitFor(); await shot('missing-record'); before = reads(); await page.goto(`${origin}${route}/01`); await page.getByText('سجل التبرع غير موجود', { exact: true }).waitFor(); assert.equal(reads(), before);
    before = reads(); await page.goto(`${origin}${route}?status=initiated&status=confirmed`); await page.getByRole('region', { name: 'تصفية السجلات', exact: true }).getByRole('alert').waitFor(); assert.equal(reads(), before); await shot('duplicate-query');
    before = reads(); await page.goto(`${origin}${route}?date_from=2026-10-24`); await page.getByRole('region', { name: 'تصفية السجلات', exact: true }).getByRole('alert').waitFor(); assert.equal(reads(), before); await shot('invalid-date-pair');
    await page.goto(`${origin}${route}?page=999&per_page=1`); await page.getByText('لا توجد سجلات في هذه الصفحة', { exact: true }).waitFor(); await page.getByRole('link', { name: 'الصفحة الأولى', exact: true }).waitFor(); await shot('out-of-range');
    mode = 'empty'; await page.goto(`${origin}${route}`); await page.getByText('لا توجد سجلات في هذه الصفحة', { exact: true }).waitFor(); await shot('empty');
    for (const failure of ['rejected', 'unavailable', 'malformed']) { mode = failure; await page.goto(`${origin}${route}`); await page.getByText(failure === 'rejected' ? 'تعذر تطبيق التصفية' : 'تعذر تحميل سجلات التبرعات', { exact: true }).waitFor(); assert(!(await page.locator('main').innerText()).includes('Private')); await shot(failure); }
    mode = 'forbidden'; await page.goto(`${origin}${route}`); await page.waitForURL(/no-access/); mode = 'unauthenticated'; await page.goto(`${origin}${route}`); await page.waitForURL(/\/login/); mode = 'valid';
    await context.clearCookies(); before = reads(); await page.goto(`${origin}${route}?reference=DON-PRIVATE&donor_id=42`); await page.waitForURL(/\/login/); assert(!page.url().includes('DON-PRIVATE')); assert.equal(reads(), before);
    const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } })); assert(!storage.includes(first.reference)); assert(!storage.includes(first.amount_minor)); assert.deepEqual(errors, []);
    observations.push(`${width}px: global list, all donation/reservation filter states, exact reference/currency and UTC boundaries, keyboard/filter pagination, exact large id/EGP/KWD/BHD/JPY, general/unavailable project/null date/long Arabic reference, independent donor links including unsafe donor id omission, scoped child lookup and cross-parent404, independent grants/no unauthorized reads, expired/missing session,404/422/403/503/malformed, empty/out-of-range/conflicting filters, private no-store/noindex/no-referrer, no private app storage, no overflow/page errors, all upstream requests GET`);
    await context.close();
  }
  assert(requests.every(item => item.method === 'GET'));
  writeFileSync(path.join(output, 'browser-results.json'), JSON.stringify({ result: 'PASS', observations, screenshots, requests }, null, 2)); console.log(JSON.stringify({ result: 'PASS', screenshots: screenshots.length, observations }, null, 2));
} catch (error) { writeFileSync(path.join(output, 'failed-browser-run.json'), JSON.stringify({ error: error.stack, requests }, null, 2)); console.error(error); process.exitCode = 1; }
finally { if (browser) await browser.close(); if (next) next.kill(); await new Promise(resolve => backend.close(resolve)); }
