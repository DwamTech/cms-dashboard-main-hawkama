import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json')));
const accounts=JSON.parse(fs.readFileSync(path.join(root,'private-accounts.json')));
const fixture=JSON.parse(fs.readFileSync(path.join(root,'fixtures.json')));
const origin='http://127.0.0.1:3380'; const run=Date.now().toString(36).toUpperCase();
const evidence=[], tokens={};
async function request(actor,method,url,data,expected=200){
 const headers={Accept:'application/json'};if(tokens[actor])headers.Authorization=`Bearer ${tokens[actor]}`;
 if(data && !(data instanceof FormData))headers['Content-Type']='application/json';
 const response=await fetch(origin+url,{method,headers,body:data?(data instanceof FormData?data:JSON.stringify(data)):undefined});
 const text=await response.text();let json;try{json=JSON.parse(text)}catch{}
 evidence.push({actor,method,path:url.split('?')[0],status:response.status,expected,private:response.headers.get('cache-control')?.includes('private')??false,no_store:response.headers.get('cache-control')?.includes('no-store')??false});
 assert.equal(response.status,expected,`${actor} ${method} ${url.split('?')[0]} unexpected ${response.status}`);
 return {json,response,text};
}
try{
 for(const [actor,credentials] of Object.entries(accounts)){
  const {json}=await request(actor,'POST','/api/dashboard/login',{identity:credentials.identity,password:credentials.password});assert.ok(json.token);tokens[actor]=json.token;
  await request(actor,'GET','/api/dashboard/me');
 }
 for(const actor of ['admin','project','category_view','category_manage','donor','donation','both','denied','anonymous']){
  for(const [url,granted] of [['/api/admin/donation-projects',['admin','project']],['/api/admin/donation-project-categories',['admin','category_view']],['/api/admin/donors',['admin','donor','both']],['/api/admin/donations',['admin','donation','both']],['/api/admin/gallery-media',['admin']]]){
   await request(actor,'GET',url,null,actor==='anonymous'?401:granted.includes(actor)?200:403);
  }
 }
 const {json:list}=await request('donation','GET','/api/admin/donations?per_page=1');assert.equal(list.meta.total,3);assert.equal(list.data.length,1);assert.equal(typeof list.data[0].amount_minor,'string');assert.equal(typeof list.data[0].id,'string');assert.equal('donor' in list.data[0],false);
 const page2=(await request('donation','GET','/api/admin/donations?per_page=1&page=2')).json;assert.notEqual(page2.data[0].id,list.data[0].id);
 const large=(await request('donation','GET','/api/admin/donations/'+fixture.records[0])).json.data;assert.equal(large.amount_minor,'9007199254740993');assert.equal(large.status,'initiated');assert.equal(large.reservation_state,'none');
 const day=(await request('donation','GET','/api/admin/donations?date_from=2026-10-24&date_to=2026-10-24')).json;assert.equal(day.meta.total,3);
 assert.equal((await request('donation','GET','/api/admin/donations?date_from=2026-10-23&date_to=2026-10-23')).json.meta.total,0);
 await request('donation','GET','/api/admin/donations?date_from=2026-10-24',null,422);
 await request('donation','GET','/api/admin/donations/999999',null,404);
 await request('donor','GET','/api/admin/donors/'+fixture.donor);
 await request('both','GET',`/api/admin/donors/${fixture.donor}/contributions`);
 await request('both','GET',`/api/admin/donors/${fixture.donor}/contributions/${fixture.records[0]}`);
 await request('both','GET',`/api/admin/donors/${fixture.other_donor}/contributions/${fixture.records[0]}`,null,404);
 await request('donor','GET',`/api/admin/donors/${fixture.donor}/contributions`,null,403);
 // Admin authority does not grant the public donor-owned receipt capability.
 await request('admin','GET','/api/donation-receipts/00000000-0000-4000-8000-000000000001/download',null,404);
 const category=(await request('admin','POST','/api/admin/donation-project-categories',{name:'تصنيف اختبار التكامل',slug:'integration-api-'+run.toLowerCase(),is_active:true},201)).json;
 const categoryId=category.id??category.data?.id;assert.ok(categoryId);
 const project=(await request('admin','POST','/api/admin/donation-projects',{reference:'PRJ-INTEGRATION-'+run,title:'مشروع اختبار تكامل حقيقي',target_amount:'123.456',donation_project_category_id:categoryId,acceptance_starts_at:'2026-10-01T00:00:00Z',acceptance_ends_at:'2027-10-01T00:00:00Z'},201)).json.data;
 assert.equal(project.currency,'KWD');assert.equal(String(project.target_amount_minor),'123456');
 const id=project.id;await request('admin','GET','/api/admin/donation-projects/'+id);await request('anonymous','GET','/api/donation-projects/'+id,null,404);
 await request('admin','PATCH','/api/admin/donation-projects/'+id,{title:'مشروع تكامل معدل ومحفوظ'});
 assert.equal((await request('admin','GET','/api/admin/donation-projects/'+id)).json.data.title,'مشروع تكامل معدل ومحفوظ');
 for(const [action,status,publicStatus] of [['publish','published',200],['pause','paused',404],['resume','published',200]]){
  const changed=(await request('admin','POST',`/api/admin/donation-projects/${id}/${action}`,{})).json.data;assert.equal(changed.status,status);await request('anonymous','GET','/api/donation-projects/'+id,null,publicStatus);
 }
 const upload=new FormData();for(let i=1;i<=3;i++)upload.append('files[]',new Blob([fs.readFileSync(path.join(root,`image${i}.png`))],{type:'image/png'}),`integration-${i}.png`);
 const gallery=(await request('admin','POST','/api/admin/gallery-media',upload,201)).json.items;assert.equal(gallery.length,3);
 const media=[];for(let i=0;i<3;i++)media.push((await request('admin','POST',`/api/admin/donation-projects/${id}/media`,{gallery_media_id:gallery[i].id,role:i===0?'cover':'gallery',caption:`صورة اختبار ${i+1}`},201)).json.data);
 await request('admin','PUT',`/api/admin/donation-projects/${id}/media/${media[1].id}/cover`,{});
 await request('admin','PUT',`/api/admin/donation-projects/${id}/media/reorder`,{items:[{id:media[1].id,sort_order:0},{id:media[2].id,sort_order:1},{id:media[0].id,sort_order:2}]});
 const state=(await request('admin','GET',`/api/admin/donation-projects/${id}`)).json.data;assert.equal(state.cover_image.id,media[1].id);assert.equal(state.gallery_images[0].id,media[2].id);
 for(const asset of gallery){const result=await fetch(asset.url);assert.equal(result.status,200);assert.equal(result.headers.get('content-type'),'image/png')}
 await request('admin','DELETE',`/api/admin/donation-projects/${id}/media/${media[0].id}`,null,204);
 assert.equal((await fetch(gallery[0].url)).status,200);assert.ok((await request('admin','GET','/api/admin/gallery-media')).json.data.some(x=>x.id===gallery[0].id));
 await request('project','POST',`/api/admin/donation-projects/${id}/media`,{gallery_media_id:gallery[0].id,role:'gallery'},422);
 const invalid=await fetch(origin+'/api/admin/donations',{headers:{Accept:'application/json',Authorization:'Bearer deliberately-invalid-test-token'}});assert.equal(invalid.status,401);evidence.push({actor:'invalid-token',method:'GET',path:'/api/admin/donations',status:401,expected:401});
 fs.writeFileSync(path.join(root,'acceptance-fixtures.json'),JSON.stringify({project:id,category:categoryId,gallery,media,fixture}));
 fs.writeFileSync(path.join(root,'private-tokens.json'),JSON.stringify(tokens));
 fs.writeFileSync(path.join(out,'http-results.json'),JSON.stringify({topology:'Real Laravel + isolated SQLite',passed:true,checks:evidence.length,project:id,category:categoryId,requests:evidence},null,2));console.log(`Real Laravel SQLite HTTP: ${evidence.length} requests passed`);
}catch(error){fs.writeFileSync(path.join(out,'http-results.json'),JSON.stringify({topology:'Real Laravel + isolated SQLite',passed:false,error:error.message,requests:evidence},null,2));throw error}
