import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
const workspace='D:/Code/Donations';
const evidence=path.join(workspace,'cms-dashboard/docs/phase-03c2c');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'donations-03c2c-'));
const copy=(from,to)=>fs.cpSync(from,to,{recursive:true});
const backend=path.join(root,'backend');fs.mkdirSync(backend);
for(const name of ['app','bootstrap','config','routes','resources','composer.json','composer.lock','artisan']) copy(path.join(workspace,'DwamCMS',name),path.join(backend,name));
for(const name of ['migrations','factories','seeders'])copy(path.join(workspace,'DwamCMS/database',name),path.join(backend,'database',name));
// No operational .env, cache, storage, uploads, database files or symlinks copied.
for(const name of fs.readdirSync(path.join(backend,'bootstrap/cache'))) if(name!=='.gitignore')fs.unlinkSync(path.join(backend,'bootstrap/cache',name));
for(const dir of ['storage/app/public','storage/framework/cache/data','storage/framework/sessions','storage/framework/views','storage/logs','public','empty-env'])fs.mkdirSync(path.join(backend,dir),{recursive:true});
fs.symlinkSync(path.join(workspace,'DwamCMS/vendor'),path.join(backend,'vendor'),'junction');
const database=path.join(root,'exclusive.sqlite');fs.writeFileSync(database,'',{flag:'wx'});
const env={APP_ENV:'testing',APP_DEBUG:'false',APP_KEY:`base64:${crypto.randomBytes(32).toString('base64')}`,APP_URL:'http://127.0.0.1:3380',DB_CONNECTION:'sqlite',DB_DATABASE:database,DB_URL:'',CACHE_STORE:'file',SESSION_DRIVER:'file',MAIL_MAILER:'array',QUEUE_CONNECTION:'sync',LOG_CHANNEL:'null',BROADCAST_CONNECTION:'null',FILESYSTEM_DISK:'public',DONATIONS_CURRENCY:'KWD',PAYMENTS_ENABLED:'false',PAYMOB_ENABLED:'false',PAYMENTS_FAKE_GATEWAY_ENABLED:'false',PAYMENT_RECONCILIATION_ENABLED:'false',PAYMOB_WEBHOOK_SCHEDULER_ENABLED:'false',PAYMENT_LIFECYCLE_OUTBOX_SCHEDULER_ENABLED:'false',SANCTUM_STATEFUL_DOMAINS:'127.0.0.1:3380'};
for(const file of ['bootstrap-runtime.php','fixture.php','router.php','inspect-runtime.php'])copy(path.join(evidence,file),path.join(backend,file));
fs.writeFileSync(path.join(backend,'runtime.json'),JSON.stringify({workspace,root,database}));
const result=spawnSync('php',[path.join(backend,'fixture.php')],{cwd:backend,env:{...process.env,...env},encoding:'utf8'});
if(result.status!==0){console.log(result.stdout,result.stderr);throw Error('isolated fixture bootstrap failed')}
const verified=JSON.parse(result.stdout);fs.writeFileSync(path.join(evidence,'sqlite-preflight.json'),JSON.stringify(verified,null,2));
if(verified.currency!=='KWD'||verified.driver!=='sqlite')throw Error('effective backend configuration mismatch');
const next={};
const nextRoot=fs.mkdtempSync(path.join(workspace,'.phase03c2c-runtime-'));
for(const app of ['cms-dashboard','donations-frontend']){
 const target=path.join(nextRoot,app);fs.mkdirSync(target);
 for(const item of fs.readdirSync(path.join(workspace,app),{withFileTypes:true})){
  if(['src','public','package.json','package-lock.json','tsconfig.json','next-env.d.ts','next.config.ts','postcss.config.mjs','components.json'].includes(item.name))copy(path.join(workspace,app,item.name),path.join(target,item.name));
 }
 fs.symlinkSync(path.join(workspace,app,'node_modules'),path.join(target,'node_modules'),'junction');next[app]=target;
 const config=path.join(target,'next.config.ts');
 fs.writeFileSync(config,fs.readFileSync(config,'utf8').replace('export default nextConfig;',`nextConfig.turbopack = { root: '${workspace}' };\nexport default nextConfig;`));
}
const dashboardEnv={BACKEND_API_URL:'http://127.0.0.1:3380/api',DASHBOARD_ORIGIN:'http://127.0.0.1:3381',PUBLIC_FRONTEND_ORIGIN:'http://127.0.0.1:3382',DONATIONS_PROJECT_CURRENCY:verified.currency,SESSION_SECRET:crypto.randomBytes(48).toString('hex'),DASHBOARD_MODULE_GALLERY_MEDIA_ENABLED:'true'};
const publicEnv={DONATIONS_BACKEND_ORIGIN:'http://127.0.0.1:3380',SITE_ORIGIN:'http://127.0.0.1:3382',DONATIONS_MUTATIONS_ENABLED:'false',DONATIONS_INTEGRATION_VERIFIED:'false',DONATIONS_PAYMENT_RETURN_VERIFIED:'false'};
fs.writeFileSync(path.join(root,'private-runtime.json'),JSON.stringify({root,backend,env,next,dashboardEnv,publicEnv}));
// This pointer contains no credentials. Runtime secrets remain outside the repository.
fs.writeFileSync(path.join(evidence,'runtime-pointer.json'),JSON.stringify({root},null,2));
console.log(JSON.stringify({root,...verified},null,2));
