const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process');
const prefix='D:/tmp/b05-sr11';
process.env.TEMP='D:/tmp';process.env.TMP='D:/tmp';
process.env.PATH='C:/Program Files/nodejs;'+process.env.PATH;
for(const k of ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY'])process.env[k]='';
process.env.NO_PROXY='127.0.0.1,localhost';
process.env.R275_DATA_DIR=prefix+'-server-'+Date.now();process.env.R275_LIBRARY_ROOT=process.env.R275_DATA_DIR+'/library';
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function inventory(){const rows=[];function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else rows.push({path:p.replaceAll('\\','/'),sha:hash(p),bytes:fs.statSync(p).size,mtime:fs.statSync(p).mtime.toISOString()});}}for(const d of ['src','tests'])walk(d);return rows.sort((a,b)=>a.path.localeCompare(b.path));}
fs.writeFileSync(prefix+'-before.json',JSON.stringify(inventory(),null,2));
const watched=['src/web/waterfall/WaterfallPage.vue','src/web/shell/store.js'];
const initial=watched.map(p=>[p,hash(p)]);fs.writeFileSync(prefix+'-watch.txt',JSON.stringify({start:new Date().toISOString(),hashes:initial})+'\n');
let changes=0;for(const p of watched)fs.watchFile(p,{interval:250},()=>{changes++;fs.appendFileSync(prefix+'-watch.txt',JSON.stringify({time:new Date().toISOString(),path:p,sha:hash(p)})+'\n');});
async function run(label,args){fs.writeFileSync(prefix+'-phase.txt',label);const out=fs.openSync(prefix+'-'+label+'.txt','w');const child=spawn(process.execPath,args,{stdio:['ignore',out,out],windowsHide:true});fs.writeFileSync(prefix+'-'+label+'-pid.txt',String(child.pid));const code=await new Promise(resolve=>child.once('close',resolve));fs.closeSync(out);fs.writeFileSync(prefix+'-'+label+'-exit.txt',String(code));console.log(label+' EXIT='+code);}
(async()=>{await run('node',['--test']);await run('e2e',['node_modules/@playwright/test/cli.js','test','tests/e2e/waterfall','--output=D:/tmp/b05-sr11pw']);for(const p of watched)fs.unwatchFile(p);fs.appendFileSync(prefix+'-watch.txt',JSON.stringify({end:new Date().toISOString(),changes,hashes:watched.map(p=>[p,hash(p)])})+'\n');fs.writeFileSync(prefix+'-phase.txt','DONE');})().catch(e=>{console.error(e);process.exit(1);});
