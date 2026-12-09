import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import net from 'node:net';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json')));
const rt=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json')));const children=[];
for(const port of [3383,3384])await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',reject);server.listen(port,'127.0.0.1',()=>server.close(resolve));});
for(const [port,currency] of [[3383,undefined],[3384,'USD']]){
 const env={...process.env,...rt.dashboardEnv,NODE_ENV:'production',DASHBOARD_ORIGIN:`http://127.0.0.1:${port}`};delete env.DONATIONS_PROJECT_CURRENCY;if(currency)env.DONATIONS_PROJECT_CURRENCY=currency;
 const log=fs.openSync(path.join(root,`variant-${port}.log`),'a');children.push(spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{cwd:rt.next['cms-dashboard'],env,windowsHide:true,stdio:['ignore',log,log]}));
}
const stop=()=>children.forEach(child=>child.kill());process.on('SIGTERM',stop);process.on('SIGINT',stop);
console.log('Currency variants running on 3383 and 3384 against the same isolated Laravel runtime');
const timer=setInterval(()=>{if(fs.existsSync(path.join(root,'stop-variants'))){clearInterval(timer);stop()}},1000);
