import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import readline from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
import {spawn, spawnSync} from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const workspace = path.resolve(here, '../../..');
const pointerFile = path.join(here, 'runtime-pointer.json');
const ports = [3380, 3381, 3382];
const origins = {backend: 'http://127.0.0.1:3380', dashboard: 'http://127.0.0.1:3381', public: 'http://127.0.0.1:3382'};
// Do not inherit operational provider/database/frontend secrets from the caller.
const systemNames = new Set(['PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','TEMP','TMP','USERPROFILE','APPDATA','LOCALAPPDATA','PROGRAMFILES','PROGRAMFILES(X86)','PROGRAMDATA','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE']);
const systemEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => systemNames.has(name.toUpperCase())));
const environment = values => ({...systemEnv, NEXT_TELEMETRY_DISABLED: '1', ...values});
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
function runtime() {
  const pointer = JSON.parse(fs.readFileSync(pointerFile));
  assert(!pointer.disposed, 'UAT environment disposed; prepare a new environment explicitly');
  const root = fs.realpathSync(pointer.root);
  assert.equal(path.dirname(root).toLowerCase(), fs.realpathSync(workspace).toLowerCase());
  assert(/^\.manual-uat-local-[a-zA-Z0-9-]+$/.test(path.basename(root)), 'Unexpected runtime directory');
  assert.equal(fs.readFileSync(path.join(root, '.uat-instance'), 'utf8'), pointer.id);
  const rt = JSON.parse(fs.readFileSync(path.join(root, 'private-runtime.json')));
  assert.equal(rt.root, root);
  assert.equal(fs.realpathSync(rt.env.DB_DATABASE), fs.realpathSync(path.join(root, 'uat.sqlite')));
  assert.equal(rt.env.DB_CONNECTION, 'sqlite');
  return rt;
}
async function free(port) {
  return new Promise((resolve, reject) => {
    const server = net.createServer(); server.once('error', reject);
    server.listen(port, '127.0.0.1', () => server.close(resolve));
  });
}
function audit(rt, save) {
  const result = spawnSync('php', ['audit.php'], {cwd: rt.backend, env: environment(rt.env), encoding: 'utf8', windowsHide: true});
  assert.equal(result.status, 0, 'Guarded SQLite runtime audit failed');
  const value = JSON.parse(result.stdout);
  assert.equal(value.driver, 'sqlite'); assert.equal(value.environment, 'testing');
  assert.equal(fs.realpathSync(value.database), fs.realpathSync(rt.env.DB_DATABASE));
  for(const flag of ['payments_enabled','paymob_enabled','fake_gateway_enabled','reconciliation_enabled','webhook_scheduler_enabled','outbox_scheduler_enabled']) assert.equal(value[flag], false, flag);
  assert.equal(value.mail, 'array');
  if(save) write(path.join(here, save), value);
  return value;
}
async function prepare() {
  if(fs.existsSync(pointerFile) && !JSON.parse(fs.readFileSync(pointerFile)).disposed) throw Error('Persistent UAT already exists. Use start/restart; preparation never overwrites its database.');
  for(const port of ports) await free(port);
  const id = crypto.randomUUID(), root = path.join(workspace, '.manual-uat-local-' + id);
  fs.mkdirSync(root); fs.writeFileSync(path.join(root, '.uat-instance'), id, {flag: 'wx'});
  const backend = path.join(root, 'backend'); fs.mkdirSync(backend);
  const copy = (source, dest) => fs.cpSync(source, dest, {recursive: true});
  for(const name of ['app','bootstrap','config','routes','resources','composer.json','composer.lock','artisan']) copy(path.join(workspace,'DwamCMS',name),path.join(backend,name));
  for(const name of ['migrations','factories','seeders']) copy(path.join(workspace,'DwamCMS/database',name),path.join(backend,'database',name));
  for(const name of fs.readdirSync(path.join(backend,'bootstrap/cache'))) if(name !== '.gitignore') fs.unlinkSync(path.join(backend,'bootstrap/cache',name));
  for(const dir of ['storage/app/public','storage/framework/cache/data','storage/framework/sessions','storage/framework/views','storage/logs','public','empty-env']) fs.mkdirSync(path.join(backend,dir),{recursive:true});
  fs.symlinkSync(path.join(workspace,'DwamCMS/vendor'),path.join(backend,'vendor'),'junction');
  const database = path.join(root,'uat.sqlite'); fs.writeFileSync(database,'',{flag:'wx'});
  const env = {APP_ENV:'testing',APP_DEBUG:'false',APP_NAME:'Manual UAT',APP_KEY:'base64:'+crypto.randomBytes(32).toString('base64'),APP_URL:origins.backend,DB_CONNECTION:'sqlite',DB_DATABASE:database,DB_URL:'',CACHE_STORE:'file',CACHE_PREFIX:'uat-'+id,SESSION_DRIVER:'file',SESSION_COOKIE:'laravel_uat_'+id.slice(0,8),MAIL_MAILER:'array',QUEUE_CONNECTION:'sync',LOG_CHANNEL:'null',BROADCAST_CONNECTION:'null',FILESYSTEM_DISK:'public',DONATIONS_CURRENCY:'KWD',PAYMENTS_ENABLED:'false',PAYMOB_ENABLED:'false',PAYMENTS_FAKE_GATEWAY_ENABLED:'false',PAYMENT_RECONCILIATION_ENABLED:'false',PAYMOB_WEBHOOK_SCHEDULER_ENABLED:'false',PAYMENT_LIFECYCLE_OUTBOX_SCHEDULER_ENABLED:'false',SANCTUM_STATEFUL_DOMAINS:'127.0.0.1:3380'};
  let bootstrap = fs.readFileSync(path.join(here,'../phase-03c2c/bootstrap-runtime.php'),'utf8');
  bootstrap = bootstrap.replace('Illuminate\\Support\\Facades\\Http::preventStrayRequests();', `foreach (['payments.gateways.fake.enabled', 'payments.reconciliation.enabled', 'payments.webhook_consumer.scheduler_enabled', 'payments.lifecycle_outbox.scheduler_enabled'] as $flag) { if (config($flag) !== false) { throw new RuntimeException('UAT provider/job guard rejected runtime'); } }\nIlluminate\\Support\\Facades\\Http::preventStrayRequests();`);
  fs.writeFileSync(path.join(backend,'bootstrap-runtime.php'),bootstrap);
  let router = fs.readFileSync(path.join(here,'../phase-03c2c/router.php'),'utf8');
  router = router.replace('$response->send();', "$response->headers->set('X-Manual-UAT-Instance', $runtime['id']);\n$response->send();");
  fs.writeFileSync(path.join(backend,'router.php'),router);
  for(const name of ['fixture.php','audit.php']) copy(path.join(here,name),path.join(backend,name));
  write(path.join(backend,'runtime.json'),{workspace:workspace.replaceAll('\\','/'),root,database,id});
  const initialized = spawnSync('php',['fixture.php'],{cwd:backend,env:environment(env),encoding:'utf8',windowsHide:true});
  assert.equal(initialized.status,0,'Isolated initialization failed; no operational database was selected');
  const verified = JSON.parse(initialized.stdout);
  assert.equal(verified.currency,'KWD');
  for(const table of ['donation_project_categories','donation_projects','gallery_media','donation_project_media']) assert.equal(verified.counts[table],0);
  const next = {};
  for(const app of ['cms-dashboard','donations-frontend']) {
    const target = path.join(root,app); fs.mkdirSync(target);
    for(const name of ['src','public','package.json','package-lock.json','tsconfig.json','next-env.d.ts','next.config.ts','postcss.config.mjs','components.json']) if(fs.existsSync(path.join(workspace,app,name))) copy(path.join(workspace,app,name),path.join(target,name));
    fs.symlinkSync(path.join(workspace,app,'node_modules'),path.join(target,'node_modules'),'junction');
    const config = path.join(target,'next.config.ts'), source = fs.readFileSync(config,'utf8');
    assert(source.includes('export default nextConfig;'));
    fs.writeFileSync(config,source.replace('export default nextConfig;',`nextConfig.turbopack = { root: ${JSON.stringify(workspace.replaceAll('\\','/'))} };\nexport default nextConfig;`));
    next[app] = target;
  }
  const rt = {id,root,backend,env,next,origins,dashboardEnv:{BACKEND_API_URL:origins.backend+'/api',DASHBOARD_ORIGIN:origins.dashboard,PUBLIC_FRONTEND_ORIGIN:origins.public,DONATIONS_PROJECT_CURRENCY:verified.currency,SESSION_SECRET:crypto.randomBytes(48).toString('hex'),DASHBOARD_MODULE_GALLERY_MEDIA_ENABLED:'true'},publicEnv:{DONATIONS_BACKEND_ORIGIN:origins.backend,SITE_ORIGIN:origins.public,DONATIONS_MUTATIONS_ENABLED:'false',DONATIONS_INTEGRATION_VERIFIED:'false',DONATIONS_PAYMENT_RETURN_VERIFIED:'false'}};
  write(path.join(root,'private-runtime.json'),rt); write(pointerFile,{id,root,disposed:false});
  write(path.join(here,'initial-isolation.json'),verified);
  console.log(JSON.stringify({id,root,currency:verified.currency,admin:'uat-admin@example.test',categories:0,projects:0,gallery:0,synthetic_donors:2,synthetic_read_records:3}));
}
async function serve() {
  const rt = runtime(), stateFile = path.join(rt.root,'service-state.json');
  for(const port of ports) await free(port);
  const stopFile = path.join(rt.root,'stop-requested'); if(fs.existsSync(stopFile)) fs.unlinkSync(stopFile);
  const children = []; let exiting = false;
  const state = {instance:rt.id,supervisor:process.pid,status:'starting',origins,processes:[],started_at:new Date().toISOString()};
  const save = () => write(stateFile,state);
  async function stop(status='stopped') {
    if(exiting) return; exiting = true;
    for(const {child} of children) if(child.exitCode===null) child.kill();
    await Promise.all(children.map(({child})=>child.exitCode!==null?Promise.resolve():new Promise(resolve=>{child.once('exit',resolve);setTimeout(resolve,5000)})));
    state.status=status; state.stopped_at=new Date().toISOString(); save();
  }
  const launch = (command,args,cwd,env,label) => {
    const descriptor = fs.openSync(path.join(rt.root,label+'.log'),'a');
    const child = spawn(command,args,{cwd,env:environment(env),windowsHide:true,stdio:['ignore',descriptor,descriptor]});
    children.push({child,label}); state.processes.push({label,pid:child.pid,port:label==='laravel'?3380:label==='dashboard'?3381:label==='public'?3382:null,cwd}); save();
    child.on('error',()=>{state.failure=label+' launch failed'; stop('failed')});
    child.on('exit',code=>{if(!exiting && !label.endsWith('-build')){state.failure=label+' exited '+code;stop('failed')}});
    return child;
  };
  process.on('SIGINT',()=>stop()); process.on('SIGTERM',()=>stop()); save();
  try {
    const verified = audit(rt); assert.equal(verified.currency,rt.dashboardEnv.DONATIONS_PROJECT_CURRENCY);
    launch('php',['-S','127.0.0.1:3380','router.php'],rt.backend,rt.env,'laravel');
    await ready(origins.backend+'/up', response=>response.headers.get('x-manual-uat-instance')===rt.id);
    for(const [app,env] of [['cms-dashboard',rt.dashboardEnv],['donations-frontend',rt.publicEnv]]) {
      if(!fs.existsSync(path.join(rt.next[app],'.next/BUILD_ID'))) {
        const build = launch(process.execPath,['node_modules/next/dist/bin/next','build'],rt.next[app],{...env,NODE_ENV:'production'},app+'-build');
        const code = await new Promise(resolve=>build.on('exit',resolve)); assert.equal(code,0,app+' build failed; inspect private runtime build log');
      }
    }
    assert(!exiting,'Startup interrupted');
    launch(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3381'],rt.next['cms-dashboard'],{...rt.dashboardEnv,NODE_ENV:'production'},'dashboard');
    launch(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3382'],rt.next['donations-frontend'],{...rt.publicEnv,NODE_ENV:'production'},'public');
    await ready(origins.dashboard+'/login'); await ready(origins.public+'/');
    state.status='ready'; save(); console.log('Persistent real Laravel/Next UAT services ready');
    const timer=setInterval(()=>{if(exiting)clearInterval(timer);else if(fs.existsSync(stopFile)){clearInterval(timer);stop()}},1000);
  } catch(error) {state.failure=error.message;await stop('failed');process.exitCode=1}
}
async function ready(url, check=()=>true) {
  for(let attempt=0;attempt<120;attempt++) {
    try {const response=await fetch(url,{signal:AbortSignal.timeout(4000)});if(response.ok&&check(response)){await response.arrayBuffer();return}} catch {}
    await sleep(500);
  }
  throw Error('Service readiness failed: '+new URL(url).origin);
}
async function start() {
  const rt=runtime(), file=path.join(rt.root,'service-state.json');
  if(fs.existsSync(file)) {const state=JSON.parse(fs.readFileSync(file));if(['starting','ready'].includes(state.status)){try{process.kill(state.supervisor,0);console.log('Existing managed supervisor '+state.supervisor+' status '+state.status);return}catch{throw Error('Stale supervisor state. Inspect recorded processes; no unverified PID will be killed.')}}}
  for(const port of ports)await free(port);
  const log=fs.openSync(path.join(rt.root,'supervisor.log'),'a');
  const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'serve'],{cwd:workspace,env:environment({}),detached:true,windowsHide:true,stdio:['ignore',log,log]});child.unref();
  console.log('Started identified UAT supervisor PID '+child.pid+'; use status while first production builds complete.');
}
async function stop() {
  const rt=runtime(), file=path.join(rt.root,'service-state.json');
  if(!fs.existsSync(file))return;
  const state=JSON.parse(fs.readFileSync(file));if(['stopped','failed'].includes(state.status))return;
  fs.writeFileSync(path.join(rt.root,'stop-requested'),'stop this UAT instance only');
  for(let attempt=0;attempt<120;attempt++){const current=JSON.parse(fs.readFileSync(file));if(['stopped','failed'].includes(current.status)){for(const port of ports)await free(port);console.log('Owned UAT services stopped; database/storage/credentials retained.');return}await sleep(500)}
  throw Error('Supervisor did not acknowledge stop. Inspect its recorded process identities; do not kill unrelated services.');
}
async function dispose() {
  const rt=runtime(); assert(process.stdin.isTTY,'Disposal requires an interactive terminal and explicit typed confirmation');
  const prompt=readline.createInterface({input:process.stdin,output:process.stdout});
  const answer=await prompt.question(`Permanently remove UAT records/storage at ${rt.root}? Type DISPOSE ${rt.id}: `);prompt.close();
  if(answer!==`DISPOSE ${rt.id}`){console.log('Disposal cancelled; persistent data retained.');return}
  await stop();for(const port of ports)await free(port);
  const allowed=['DwamCMS/vendor','cms-dashboard/node_modules','donations-frontend/node_modules'].map(p=>fs.realpathSync(path.join(workspace,p)).toLowerCase());
  const links=[];function inspect(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const name=path.join(dir,entry.name);if(fs.lstatSync(name).isSymbolicLink()){assert(allowed.includes(fs.realpathSync(name).toLowerCase()),'Unexpected link blocks disposal');links.push(name)}else if(entry.isDirectory())inspect(name)}}inspect(rt.root);
  console.log('Verified disposal target: '+rt.root);for(const link of links)fs.rmdirSync(link);
  // Exact uniquely named root was checked by runtime(); dependency links are gone.
  fs.rmSync(rt.root,{recursive:true,force:false});write(pointerFile,{id:rt.id,root:rt.root,disposed:true});console.log('Confirmed UAT environment disposed.');
}
try {
  const command=process.argv[2];
  if(command==='prepare')await prepare();
  else if(command==='serve')await serve();
  else if(command==='start')await start();
  else if(command==='stop')await stop();
  else if(command==='restart'){const rt=runtime();const before=audit(rt);await stop();await start();await ready(origins.dashboard+'/login');const after=audit(rt);assert.deepEqual(after.manual_state,before.manual_state,'Restart changed persisted UAT records');write(path.join(here,'restart-check.json'),{passed:true,instance:rt.id,database:after.database,manual_state_unchanged:true});console.log('Restart retained all UAT record fingerprints.');}
  else if(command==='status'){const rt=runtime();console.log(fs.existsSync(path.join(rt.root,'service-state.json'))?fs.readFileSync(path.join(rt.root,'service-state.json'),'utf8'):'Prepared; not started');}
  else if(command==='audit')console.log(JSON.stringify(audit(runtime(),'current-audit.json'),null,2));
  else if(command==='dispose')await dispose();
  else throw Error('Commands: prepare | start | status | restart | stop | audit | dispose');
}catch(error){console.error(error.message);process.exitCode=1}
