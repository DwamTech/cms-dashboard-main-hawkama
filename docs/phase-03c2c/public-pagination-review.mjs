import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'C:/Users/Copy/AppData/Local/Temp/donations-03a-browser/node_modules/playwright/index.js');
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json'))),tokens=JSON.parse(fs.readFileSync(path.join(root,'private-tokens.json')));
const result={topology:'Real Laravel + isolated SQLite',passed:false,requests:[],screenshots:[]};let browser;
async function api(actor,method,url,data,expected=200){const response=await fetch('http://127.0.0.1:3380'+url,{method,headers:{Accept:'application/json',Authorization:`Bearer ${tokens[actor]}`,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});result.requests.push({actor,method,path:url.split('?')[0],status:response.status,expected});assert.equal(response.status,expected);return response.json()}
try{
 const category=await api('category_manage','POST','/api/admin/donation-project-categories',{name:'تصنيف صلاحية إدارة مستقلة',slug:'manage-only-'+Date.now(),is_active:true},201);
 await api('category_manage','GET','/api/admin/donation-project-categories/'+category.id,null,403);
 await api('category_view','POST','/api/admin/donation-project-categories',{name:'MUST-NOT-WRITE',slug:'must-not-write'},403);
 const created=[];for(let i=0;i<11;i++){
  const {data}=await api('admin','POST','/api/admin/donation-projects',{reference:'PRJ-PAGE-'+Date.now()+'-'+i,title:'مشروع مصطنع لاختبار الصفحات '+i,target_amount:'1.001',acceptance_starts_at:'2026-10-01T00:00:00Z',acceptance_ends_at:'2027-10-01T00:00:00Z'},201);created.push(data.id);await api('admin','POST',`/api/admin/donation-projects/${data.id}/publish`,{});
 }
 const first=(await fetch('http://127.0.0.1:3380/api/donation-projects?per_page=1&page=1').then(r=>r.json()));const second=(await fetch('http://127.0.0.1:3380/api/donation-projects?per_page=1&page=2').then(r=>r.json()));assert.notEqual(first.data[0].id,second.data[0].id);assert(first.meta.total>=13);
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 for(const width of [1440,390]){const page=await browser.newPage({viewport:{width,height:width===1440?1000:844}});const response=await page.goto('http://127.0.0.1:3382/projects?page=2');assert.equal(response.status(),200);assert((await page.locator('a[href^="/projects/"]').count())>0);assert.equal(await page.locator('html').getAttribute('dir'),'rtl');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const filename=`${width}-public-page2.png`;await page.screenshot({path:path.join(out,filename)});result.screenshots.push(filename);await page.close()}
 result.created_project_ids=created;result.published_total=first.meta.total;result.passed=true;console.log('Real public pagination and category grant separation passed');
}catch(error){result.failure=error.message;console.error(error.message);process.exitCode=1}finally{if(browser)await browser.close();fs.writeFileSync(path.join(out,'public-pagination-results.json'),JSON.stringify(result,null,2))}
