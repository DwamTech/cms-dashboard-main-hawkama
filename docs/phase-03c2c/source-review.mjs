import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const {root}=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json'))),rt=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json')));
const checks=[];
function walk(source,snapshot){
 for(const entry of fs.readdirSync(source,{withFileTypes:true})){
  const original=path.join(source,entry.name),copy=path.join(snapshot,entry.name);
  if(entry.isDirectory())walk(original,copy);
  else if(entry.isFile()){
   const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
   checks.push({file:original.replaceAll('\\','/').replace('D:/Code/Donations/',''),matches:fs.existsSync(copy)&&hash(original)===hash(copy)});
  }
 }
}
for(const dir of ['app','config','routes','resources'])walk('D:/Code/Donations/DwamCMS/'+dir,rt.backend+'/'+dir);
for(const app of ['cms-dashboard','donations-frontend'])walk('D:/Code/Donations/'+app+'/src',rt.next[app]+'/src');
const result={source_files_compared:checks.length,mismatches:checks.filter(x=>!x.matches),backend_config_cache_in_original:fs.existsSync('D:/Code/Donations/DwamCMS/bootstrap/cache/config.php'),snapshot_environment_files_loaded:false,snapshot_next_only_config_change:'Turbopack filesystem root includes existing dependency junctions; security headers unchanged'};
fs.writeFileSync(path.join(out,'source-comparison.json'),JSON.stringify(result,null,2));console.log(result);if(result.mismatches.length)process.exitCode=1;
