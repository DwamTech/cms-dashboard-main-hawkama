import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'C:/Users/Copy/AppData/Local/Temp/donations-03a-browser/node_modules/playwright/index.js');
const out = path.dirname(fileURLToPath(import.meta.url));
const backend = 'http://127.0.0.1:8000', dashboard = 'http://localhost:3016', publicSite = 'http://localhost:3000';
const originalHash = '8dba7d1c803540156c9865e398f4228786df78a04d848752dfee196ab0f6d041';
const results = { public: [], dashboard: [], network: [], errors: [], authenticatedDashboard: false };
const response = await fetch(`${backend}/api/donation-projects`);
assert.equal(response.status, 200);
const project = (await response.json()).data.find(p => p.reference === 'UAT-WATER-001');
assert(project?.cover_image);
const file = project.cover_image;
assert.equal(file.url, `${backend}/api/public/donation-project-media/${file.id}/file`);
const imageResponse = await fetch(file.url, { redirect: 'error' });
const bytes = Buffer.from(await imageResponse.arrayBuffer());
results.http = { url: file.url, status: imageResponse.status, mime: imageResponse.headers.get('content-type'), cache: imageResponse.headers.get('cache-control'), bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), pngSignature: bytes.subarray(0, 8).toString('hex') };
assert.equal(results.http.status, 200);
assert.equal(results.http.mime, 'image/png');
assert.equal(results.http.sha256, originalHash);
assert.equal(results.http.pngSignature, '89504e470d0a1a0a');
assert.match(results.http.cache, /private/);
assert(!results.http.cache.includes('public'));
for (const locator of ['999999', 'support_requests', 'public-requests', 'institutional_requests', '%2e%2e']) {
  const denied = await fetch(`${backend}/api/public/donation-project-media/${locator}/file`, { redirect: 'manual' });
  assert.equal(denied.status, 404);
}
assert.equal((await fetch(`${backend}/api/admin/donation-projects/${project.id}/media/${file.id}/file`)).status, 401);
assert.equal((await fetch(`${dashboard}/api/donations/projects/${project.id}/media/${file.id}/file`)).status, 401);
assert.equal((await fetch(`${dashboard}/api/gallery-media/1/file`)).status, 401);
results.publicDenials = 'unknown and forbidden-category locators 404; unauthenticated Admin/Gallery/BFF 401';

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    if (process.env.UAT_BROWSER_SESSION) {
      const state = JSON.parse(fs.readFileSync(process.env.UAT_BROWSER_SESSION, 'utf8'));
      const cookies = state.cookies.filter(c => c.name === 'cms_session' && ['localhost', '.localhost'].includes(c.domain));
      assert(cookies.length, 'Existing localhost CMS session required');
      await context.addCookies(cookies);
    }
    const page = await context.newPage();
    page.on('response', r => {
      const url = new URL(r.url());
      if (/\/file$/.test(url.pathname)) results.network.push({ width, path: url.origin + url.pathname, status: r.status(), mime: r.headers()['content-type'] });
    });
    page.on('requestfailed', r => {
      const url = new URL(r.url());
      if (/\/file$/.test(url.pathname)) results.errors.push({ width, path: url.origin + url.pathname, error: r.failure()?.errorText });
    });
    page.on('console', m => {
      if (m.type() === 'error' && /content.security|CSP|mixed.content|ORB/i.test(m.text())) results.errors.push({ width, error: m.text().split('?')[0] });
    });
    async function decoded(locator, label) {
      await locator.waitFor({ state: 'visible', timeout: 30000 });
      await locator.scrollIntoViewIfNeeded();
      const dimensions = await locator.evaluate(async img => { await img.decode(); return { src: img.getAttribute('src'), width: img.naturalWidth, height: img.naturalHeight }; });
      assert(dimensions.width > 0 && dimensions.height > 0);
      return { viewport: width, screen: label, ...dimensions };
    }
    for (const [route, label] of [['/projects', 'public-card'], [`/projects/${project.id}`, 'public-detail']]) {
      await page.goto(publicSite + route, { waitUntil: 'networkidle' });
      const image = page.locator(`img[src="${file.url}"]`).first();
      results.public.push(await decoded(image, label));
      await image.screenshot({ path: path.join(out, `${width}-${label}.png`) });
      await page.reload({ waitUntil: 'networkidle' });
      results.public.push(await decoded(page.locator(`img[src="${file.url}"]`).first(), label + '-refresh'));
    }
    if (process.env.UAT_CREDENTIALS_FILE && !process.env.UAT_BROWSER_SESSION) {
      const credentials = JSON.parse(fs.readFileSync(process.env.UAT_CREDENTIALS_FILE, 'utf8'));
      await page.goto(dashboard + '/login', { waitUntil: 'networkidle' });
      await page.locator('[name=identity]').fill(credentials.identity);
      await page.locator('[name=password]').fill(credentials.password);
      await page.locator('form button[type=submit]').click();
      await page.waitForURL(url => url.pathname.startsWith('/dashboard'), { timeout: 30000 });
    }
    if (process.env.UAT_BROWSER_SESSION || process.env.UAT_CREDENTIALS_FILE) {
      await page.goto(dashboard + '/dashboard/gallery-media', { waitUntil: 'networkidle' });
      assert(!page.url().includes('/login'), 'Existing session must still be valid');
      const galleryImg = page.locator('img[src="/api/gallery-media/1/file"]').first();
      results.dashboard.push(await decoded(galleryImg, 'gallery-thumbnail'));
      await galleryImg.screenshot({ path: path.join(out, `${width}-gallery.png`) });
      await page.goto(`${dashboard}/dashboard/donations/projects/${project.id}/media`, { waitUntil: 'networkidle' });
      const adminSrc = `/api/donations/projects/${project.id}/media/${file.id}/file`;
      results.dashboard.push(await decoded(page.locator(`img[src="${adminSrc}"]`).first(), 'project-cover'));
      await page.locator('#media-asset').selectOption('1');
      results.dashboard.push(await decoded(page.locator('img[src="/api/gallery-media/1/file"]').first(), 'picker-preview'));
      await page.locator('img[src="/api/gallery-media/1/file"]').first().screenshot({ path: path.join(out, `${width}-picker.png`) });
      await page.reload({ waitUntil: 'networkidle' });
      results.dashboard.push(await decoded(page.locator(`img[src="${adminSrc}"]`).first(), 'project-cover-refresh'));
      await page.goto(`${dashboard}/dashboard/donations/projects/${project.id}`, { waitUntil: 'networkidle' });
      results.dashboard.push(await decoded(page.locator(`img[src="${adminSrc}"]`).first(), 'project-detail'));
      await page.locator(`img[src="${adminSrc}"]`).first().screenshot({ path: path.join(out, `${width}-dashboard-detail.png`) });
      results.authenticatedDashboard = true;
    }
    await context.close();
  }
  assert.deepEqual(results.errors, []);
} finally {
  await browser.close();
  fs.writeFileSync(path.join(out, 'browser-results.json'), JSON.stringify(results, null, 2));
}
console.log(JSON.stringify({ http: results.http, publicDecodedChecks: results.public.length, dashboardDecodedChecks: results.dashboard.length, authenticatedDashboard: results.authenticatedDashboard, relevantErrors: results.errors.length }));
