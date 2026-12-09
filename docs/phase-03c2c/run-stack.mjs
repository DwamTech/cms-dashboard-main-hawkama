import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import net from 'node:net';
const evidence=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(evidence,'runtime-pointer.json')));
const runtime=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json')));
const children=[];
const launch=(command,args,cwd,env,label)=>{
 const log=fs.openSync(path.join(root,label+'.log'),'a');
 const child=spawn(command,args,{cwd,env:{...process.env,...env},windowsHide:true,stdio:['ignore',log,log]});children.push(child);return child;
};
const finish=()=>{for(const child of children)if(child.exitCode===null)child.kill();};
process.on('SIGINT',()=>{finish();process.exit(130)});process.on('SIGTERM',()=>{finish();process.exit(143)});
try {
 for(const port of [3380,3381,3382])await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(port,'127.0.0.1',()=>server.close(resolve));});
 launch('php',['-S','127.0.0.1:3380','router.php'],runtime.backend,runtime.env,'laravel');
 for(const [app,env] of [['cms-dashboard',runtime.dashboardEnv],['donations-frontend',runtime.publicEnv]]){
  const build=launch(process.execPath,['node_modules/next/dist/bin/next','build'],runtime.next[app],{...env,NODE_ENV:'production'},app+'-build');
  const code=await new Promise(resolve=>build.on('exit',resolve));if(code!==0)throw Error(app+' build failed; inspect temporary log');
 }
 launch(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3381'],runtime.next['cms-dashboard'],{...runtime.dashboardEnv,NODE_ENV:'production'},'dashboard');
 launch(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3382'],runtime.next['donations-frontend'],{...runtime.publicEnv,NODE_ENV:'production'},'public');
 fs.writeFileSync(path.join(root,'owned-pids.json'),JSON.stringify(children.filter(x=>x.exitCode===null).map(x=>x.pid)));
 console.log('Actual Laravel and production Next servers started on 3380/3381/3382.');
 const timer=setInterval(()=>{if(fs.existsSync(path.join(root,'stop-requested'))){clearInterval(timer);finish();}},1000);
}catch(error){finish();console.error(error.message);process.exitCode=1}

