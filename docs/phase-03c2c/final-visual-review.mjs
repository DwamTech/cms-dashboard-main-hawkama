import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'C:/Users/Copy/AppData/Local/Temp/donations-03a-browser/node_modules/playwright/index.js');
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json'))),accounts=JSON.parse(fs.readFileSync(path.join(root,'private-accounts.json'))),fixtures=JSON.parse(fs.readFileSync(path.join(root,'acceptance-fixtures.json')));
const result={topology:'Real Laravel + isolated SQLite; corrected public production build',passed:false,screenshots:[]};let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const width of [1440,390]){const context=await browser.newContext({viewport:{width,height:width===1440?1000:844}}),page=await context.newPage();
  for(const number of [1,2]){const response=await page.goto('http://127.0.0.1:3382/projects'+(number===1?'':'?page=2'));assert.equal(response.status(),200);assert(await page.locator('a[href^="/projects/"]').count()>0);const filename=`${width}-corrected-public-page${number}.png`;await page.screenshot({path:path.join(out,filename)});result.screenshots.push(filename)}
  await context.request.post('http://127.0.0.1:3381/api/auth/login',{headers:{Origin:'http://127.0.0.1:3381'},data:{identity:accounts.admin.identity,password:accounts.admin.password}});await page.goto(`http://127.0.0.1:3381/dashboard/donations/projects/${fixtures.project}/media`);const img=page.locator('img[src*="3380/storage/"]').first();await img.scrollIntoViewIfNeeded();await page.waitForFunction(()=>[...document.images].some(i=>i.src.includes('3380/storage/')&&i.naturalWidth>0));const filename=`${width}-real-storage-cover.png`;await page.screenshot({path:path.join(out,filename)});result.screenshots.push(filename);await context.close();
 }result.passed=true;console.log('Corrected public pages and actual Dashboard storage previews passed at both widths');
}catch(error){result.failure=error.message;console.error(error.message);process.exitCode=1}finally{if(browser)await browser.close();fs.writeFileSync(path.join(out,'final-visual-results.json'),JSON.stringify(result,null,2))}
