const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn,execFileSync}=require('child_process');
const p='D:/tmp/b05-sr12-final';
process.env.TEMP='D:/tmp';process.env.TMP='D:/tmp';process.env.PATH='C:/Program Files/nodejs;'+process.env.PATH;
for(const k of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY'])process.env[k]='';process.env.NO_PROXY='127.0.0.1,localhost';
process.env.R275_DATA_DIR=p+'-server-'+Date.now();process.env.R275_LIBRARY_ROOT=process.env.R275_DATA_DIR+'/library';
const report='artifacts/B05/m2-second-review-r13.md';fs.writeFileSync(p+'-report-before.md',fs.readFileSync(report));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function inventory(){const out=[];function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(e.isDirectory())walk(f);else out.push({path:f.replaceAll('\\','/'),sha:sha(fs.readFileSync(f)),bytes:fs.statSync(f).size,mtime:fs.statSync(f).mtime.toISOString()});}}for(const d of ['src','tests'])walk(d);return out;}
fs.writeFileSync(p+'-before.json',JSON.stringify(inventory(),null,2));
fs.writeFileSync(p+'-fp-start.txt',execFileSync(process.execPath,['D:/tmp/b05-fp.cjs'],{encoding:'utf8'}));
fs.writeFileSync(p+'-status-start.txt',execFileSync('git',['status','--short'],{encoding:'utf8'}));
const watch=['src/web/waterfall/WaterfallPage.vue','src/web/shell/store.js'];let changes=0;
fs.writeFileSync(p+'-watch.txt',JSON.stringify({start:new Date().toISOString(),hashes:watch.map(f=>[f,sha(fs.readFileSync(f))])})+'\n');
for(const f of watch)fs.watchFile(f,{interval:250},()=>{changes++;fs.appendFileSync(p+'-watch.txt',JSON.stringify({time:new Date().toISOString(),file:f,sha:sha(fs.readFileSync(f))})+'\n');});
async function run(name,args){fs.writeFileSync(p+'-phase.txt',name);const out=fs.openSync(p+'-'+name+'.txt','w');const c=spawn(process.execPath,args,{windowsHide:true,stdio:['ignore',out,out]});fs.writeFileSync(p+'-'+name+'-pid.txt',String(c.pid));const code=await new Promise(r=>c.once('close',r));fs.closeSync(out);fs.writeFileSync(p+'-'+name+'-exit.txt',String(code));console.log(name+' EXIT='+code);return code;}
(async()=>{await run('node',['--test']);await run('e2e',['node_modules/@playwright/test/cli.js','test','tests/e2e/waterfall','--output=D:/tmp/b05-sr12pw2']);for(const [n,a] of [['plan',['tools/verify-batch-plan.mjs']],['schedule',['tools/verify-schedule.mjs']],['table',['tools/verify-batch-table.mjs','B05']],['readers',['tools/verify-readers.mjs']]])await run(n,a);for(const f of watch)fs.unwatchFile(f);fs.appendFileSync(p+'-watch.txt',JSON.stringify({end:new Date().toISOString(),changes,hashes:watch.map(f=>[f,sha(fs.readFileSync(f))])})+'\n');fs.writeFileSync(p+'-after.json',JSON.stringify(inventory(),null,2));fs.writeFileSync(p+'-fp-end.txt',execFileSync(process.execPath,['D:/tmp/b05-fp.cjs'],{encoding:'utf8'}));fs.writeFileSync(p+'-status-end.txt',execFileSync('git',['status','--short'],{encoding:'utf8'}));fs.writeFileSync(p+'-phase.txt','DONE');})().catch(e=>{console.error(e);process.exit(1);});
