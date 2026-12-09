import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import assert from 'node:assert/strict';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const pointer=JSON.parse(fs.readFileSync(path.join(out,'runtime-pointer.json')));
const root=fs.realpathSync(pointer.root),rt=JSON.parse(fs.readFileSync(path.join(root,'private-runtime.json'))),nextRoot=fs.realpathSync(path.dirname(rt.next['cms-dashboard']));
assert.equal(path.dirname(root).toLowerCase(),fs.realpathSync(os.tmpdir()).toLowerCase());assert(/^donations-03c2c-[A-Za-z0-9]+$/.test(path.basename(root)));
assert.equal(path.dirname(nextRoot).toLowerCase(),fs.realpathSync('D:/Code/Donations').toLowerCase());assert(/^\.phase03c2c-runtime-[A-Za-z0-9]+$/.test(path.basename(nextRoot)));
for(const port of [3380,3381,3382,3383,3384])await new Promise((resolve,reject)=>{const socket=net.connect({host:'127.0.0.1',port});socket.once('connect',()=>{socket.destroy();reject(Error('Acceptance server still running'))});socket.once('error',resolve)});
const allowedTargets=['D:/Code/Donations/DwamCMS/vendor','D:/Code/Donations/cms-dashboard/node_modules','D:/Code/Donations/donations-frontend/node_modules'].map(p=>fs.realpathSync(p).toLowerCase());
const links=[];
function inspect(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const filename=path.join(dir,entry.name);if(fs.lstatSync(filename).isSymbolicLink()){assert(allowedTargets.includes(fs.realpathSync(filename).toLowerCase()),'Unexpected link blocks disposal');links.push(filename)}else if(entry.isDirectory())inspect(filename)}}
inspect(root);inspect(nextRoot);
console.log(JSON.stringify({verified_disposable_targets:[root,nextRoot],dependency_junctions_to_remove_without_traversal:links.length}));
// Remove dependency junctions themselves first. Never recursively delete through them.
for(const link of links)fs.rmdirSync(link);
for(const target of [root,nextRoot]){const remaining=[];function check(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(fs.lstatSync(p).isSymbolicLink())remaining.push(p);else if(e.isDirectory())check(p)}}check(target);assert.equal(remaining.length,0);fs.rmSync(target,{recursive:true,force:false})}
fs.writeFileSync(path.join(out,'disposal-results.json'),JSON.stringify({owned_ports_closed:[3380,3381,3382,3383,3384],disposable_database_storage_accounts_tokens_keys_and_snapshots_removed:true,dependency_junctions_removed_without_traversal:links.length,operational_dependencies_preserved:allowedTargets.every(p=>fs.existsSync(p)),targets:[root,nextRoot]},null,2));
fs.writeFileSync(path.join(out,'runtime-pointer.json'),JSON.stringify({...pointer,disposed:true},null,2));
