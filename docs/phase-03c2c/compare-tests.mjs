import fs from 'node:fs';
import path from 'node:path';
const out=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'));
const current=JSON.parse(fs.readFileSync(path.join(out,'full-tests.json')));
const baseline=JSON.parse(fs.readFileSync(path.join(out,'../phase-03c2b/full-tests.json')));
const entries=json=>json.testResults.flatMap(file=>file.assertionResults.map(test=>({key:file.name.replaceAll('\\','/').split('/src/').at(-1)+'::'+test.fullName,status:test.status})));
const counts=new Map();for(const test of entries(current)){const key=test.key+'::'+test.status;counts.set(key,(counts.get(key)||0)+1)}
const missing=[];for(const test of entries(baseline)){const key=test.key+'::'+test.status;if(!counts.get(key))missing.push(test);else counts.set(key,counts.get(key)-1)}
const result={tests:current.numTotalTests,passed:current.numPassedTests,failed:current.numFailedTests,files:current.testResults.length,baseline_tests:entries(baseline).length,missing_or_changed:missing};
fs.writeFileSync(path.join(out,'test-results.json'),JSON.stringify(result,null,2));console.log(result);if(missing.length||result.failed)process.exitCode=1;
