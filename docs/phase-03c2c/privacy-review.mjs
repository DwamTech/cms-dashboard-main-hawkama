import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'C:/Users/Copy/AppData/Local/Temp/donations-03a-browser/node_modules/playwright/index.js');
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json'))),accounts=JSON.parse(fs.readFileSync(path.join(root,'private-accounts.json'))),contact=JSON.parse(fs.readFileSync(path.join(root,'private-contact.json'))),tokens=JSON.parse(fs.readFileSync(path.join(root,'private-tokens.json')));
const result={topology:'Real Laravel + isolated SQLite',passed:false,checks:[],screenshots:[]};let browser;
try{
 for(const actor of ['admin','donation']){const response=await fetch(`http://127.0.0.1:3380/api/admin/donors/${contact.id}`,{headers:{Accept:'application/json',Authorization:`Bearer ${tokens[actor]}`}});assert.equal(response.status,actor==='admin'?200:403);if(actor==='admin'){const body=await response.json();assert.equal(body.data.email,contact.email);assert.equal(body.data.phone,contact.phone)}result.checks.push({actor,method:'GET',path:`/api/admin/donors/${contact.id}`,status:response.status,cache_control:response.headers.get('cache-control')})}
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const actor of ['admin','donation','donor']){const context=await browser.newContext({viewport:{width:390,height:844}}),origin='http://127.0.0.1:3381';const login=await context.request.post(origin+'/api/auth/login',{headers:{Origin:origin},data:{identity:accounts[actor].identity,password:accounts[actor].password}});assert.equal(login.status(),200);const body=await login.text();assert(!body.includes(accounts[actor].password));assert(!body.includes('token'));const cookie=(await context.cookies()).find(x=>x.name==='cms_session');assert(cookie?.httpOnly);const page=await context.newPage();
  for(const route of actor==='donor'?['/dashboard/donations/donors']:actor==='admin'?['/dashboard/donations/donors','/dashboard/donations/records','/dashboard/donations/records/9007199254740993']:['/dashboard/donations/records','/dashboard/donations/records/9007199254740993']){
   const response=await page.goto(origin+route);const html=await page.content();for(const value of [contact.email,contact.phone,cookie.value,...Object.values(tokens),...Object.values(accounts).map(a=>a.password)])assert(!html.includes(value),'Private field leaked in rendered page');const stored=await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));for(const value of [contact.email,contact.phone,cookie.value])assert(!stored.includes(value));assert(response.headers()['cache-control'].includes('no-store'));result.checks.push({actor,path:route,private_contacts_absent:true,credentials_absent:true,no_private_app_storage:true});
   if(route.endsWith('/9007199254740993')){await page.getByText('12.345 BHD',{exact:true}).waitFor();const filename=`390-${actor}-persisted-large-id.png`;await page.screenshot({path:path.join(out,filename)});result.screenshots.push(filename)}
  }await context.close();
 }
 result.passed=true;console.log('Real contact minimization, credential absence, and persisted large-id Dashboard reads passed');
}catch(error){result.failure=error.message;console.error(error.message);process.exitCode=1}finally{if(browser)await browser.close();fs.writeFileSync(path.join(out,'privacy-results.json'),JSON.stringify(result,null,2))}
