import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const pointer=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json')));
assert(!pointer.disposed,'Create a fresh disposable environment with prepare.mjs first');
const root=fs.realpathSync(pointer.root),rt=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json')));
assert(/^donations-03c2c-[A-Za-z0-9]+$/.test(path.basename(root)));
const action=process.argv[2];assert(['large-id','privacy','audit','stop'].includes(action),'Allowed actions: large-id, privacy, audit, stop');
if(action==='stop'){
 fs.writeFileSync(path.join(root,'stop-requested'),'stop owned acceptance servers');
 fs.writeFileSync(path.join(root,'stop-variants'),'stop owned currency variants');
}else{
 const result=spawnSync('php',['inspect-runtime.php',action],{cwd:rt.backend,env:{...process.env,...rt.env},encoding:'utf8'});
 assert.equal(result.status,0,'Guarded runtime action failed');
 const value=JSON.parse(result.stdout);
 if(action==='audit'){
  assert(Object.values(value.financial_row_counts).every(count=>count===0));
  assert(value.project_counters.every(project=>project.collected_amount_minor===0&&project.reserved_amount_minor===0));
  fs.writeFileSync(path.join(out,'financial-audit.json'),result.stdout);
  const raw=fs.readFileSync(path.join(root,'http-sanitized.jsonl'),'utf8');
  for(const line of raw.trim().split('\n'))assert.deepEqual(Object.keys(JSON.parse(line)).sort(),['method','path','status']);
  fs.writeFileSync(path.join(out,'laravel-http-sanitized.jsonl'),raw);
 }
 console.log(JSON.stringify(value));
}
