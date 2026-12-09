import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'C:/Users/Copy/AppData/Local/Temp/donations-03a-browser/node_modules/playwright/index.js');
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json'))),rt=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json'))),accounts=JSON.parse(fs.readFileSync(path.join(root,'private-accounts.json'))),fixtures=JSON.parse(fs.readFileSync(path.join(root,'acceptance-fixtures.json'))),tokens=JSON.parse(fs.readFileSync(path.join(root,'private-tokens.json')));
const result={topology:'Real Laravel + isolated SQLite',passed:false,checks:[],screenshots:[]};let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const width of [1440,390]){
  for(const [port,mode] of [[3383,'missing'],[3384,'mismatch']]){
   const context=await browser.newContext({viewport:{width,height:width===1440?1000:844}}),page=await context.newPage();const origin=`http://127.0.0.1:${port}`;
   await page.goto(origin+'/login');await page.locator('[name=identity]').fill(accounts.admin.identity);await page.locator('[name=password]').fill(accounts.admin.password);await page.getByRole('button',{name:'تسجيل الدخول',exact:true}).click();await page.waitForURL(/\/dashboard/,{timeout:60000});
   if(mode==='missing'){await page.goto(origin+'/dashboard/donations/projects/new');assert(await page.locator('#project-reference').isDisabled());assert(await page.getByRole('button',{name:'إنشاء المشروع',exact:true}).isDisabled());}
   else{await page.goto(`${origin}/dashboard/donations/projects/${fixtures.project}/edit`);assert(await page.locator('#project-target_amount').isDisabled());assert(!(await page.locator('#project-title').isDisabled()));}
   const filename=`${width}-currency-${mode}.png`;await page.screenshot({path:path.join(out,filename)});result.screenshots.push(filename);
   const refused=await page.request.post(origin+'/api/donations/projects',{headers:{Origin:'https://foreign.example.test'},data:{reference:'MUST-NOT-WRITE',title:'MUST-NOT-WRITE',target_amount:'1'}});assert.equal(refused.status(),403);result.checks.push({width,currency:mode,foreign_origin_status:refused.status()});await context.close();
  }
 }
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();const origin='http://127.0.0.1:3381';
 await page.goto(origin+'/login');await page.locator('[name=identity]').fill(accounts.both.identity);await page.locator('[name=password]').fill(accounts.both.password);await page.getByRole('button',{name:'تسجيل الدخول',exact:true}).click();await page.waitForURL(/\/dashboard/,{timeout:60000});
 const expired=spawnSync('php',['inspect-runtime.php','expire'],{cwd:rt.backend,env:{...process.env,...rt.env},encoding:'utf8'});assert.equal(expired.status,0);
 await page.goto(origin+'/dashboard/donations/records');assert.equal(new URL(page.url()).pathname,'/login');await page.screenshot({path:path.join(out,'390-expired-laravel-token.png')});result.screenshots.push('390-expired-laravel-token.png');result.checks.push({case:'actual persisted Sanctum token expiry redirects authenticated Dashboard session to login'});await context.close();
 const response=await fetch('http://127.0.0.1:3380/api/admin/donations/9007199254740993',{headers:{Accept:'application/json',Authorization:`Bearer ${tokens.admin}`}});assert.equal(response.status,200);const big=(await response.json()).data;assert.equal(big.id,'9007199254740993');assert.equal(big.amount_minor,'12345');assert.equal(big.currency,'BHD');assert.equal(big.status,'confirmed');assert.equal(big.reservation_state,'converted');result.checks.push({case:'SQLite persisted id above JS safe integer serializes exact decimal string; independent synthetic financial states',id:big.id});
 result.passed=true;console.log('Real currency/origin/token-expiry/large-id checks passed');
}catch(error){result.failure=error.message;console.error(error.message);process.exitCode=1}finally{if(browser)await browser.close();fs.writeFileSync(path.join(out,'security-currency-results.json'),JSON.stringify(result,null,2))}
