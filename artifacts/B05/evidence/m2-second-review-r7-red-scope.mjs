import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),local=p=>import(pathToFileURL(path.join(root,p)).href);
const {startWaterfallEnv,seedWaterfall}=await local('tests/e2e/fixtures/waterfall-env.js');
const {createHandler}=await local('src/server/http.js');
const {listenFree}=await local('tests/integration/_listen.js');
const source=fs.readFileSync('src/server/waterfall/routes.js','utf8');
const guard="        if (body?.viewId == null) fail(409, 'stale_view');\n";
assert.equal(source.split(guard).length,2);
let red=source.replace(guard,'').replace('viewId: String(body.viewId),','viewId: body?.viewId == null ? null : String(body.viewId),');
assert.notEqual(red,source);
// Only the imported in-memory module differs; no repository file is rewritten.
red=red.replace(/from '([^']+)'/g,(all,spec)=>`from '${pathToFileURL(path.resolve('src/server/waterfall',spec)).href}'`);
const {createWaterfallRoutes}=await import('data:text/javascript;base64,'+Buffer.from(red).toString('base64'));
const env=await startWaterfallEnv();let server;
try{
 await seedWaterfall(env,{count:45});
 const routes=createWaterfallRoutes({db:env.db,identityRepo:env.identityRepo,crawlRepo:env.crawlRepo,libraryRepo:env.libraryRepo,libraryRoot:()=>env.libRoot,clock:()=>1700000000000,spawn:()=>{}});
 server=http.createServer(createHandler({routes,staticRoot:env.dir}));const port=await listenFree(server);
 for(const body of [{},{strict:null}]){
  const response=await fetch(`http://127.0.0.1:${port}/api/waterfall/refresh`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),payload=await response.json();
  console.log('RED_REFRESH='+JSON.stringify({input:body,status:response.status,viewId:payload.viewId,version:payload.version}));
  let message;try{assert.equal(response.status,409);}catch(e){message=e.message;}
  assert.ok(message);console.log('RED_EXPECT_409='+JSON.stringify(message));
 }
 console.log('RED_SCOPE: reproduced 200 != 409; repository untouched');
}finally{
 if(server)await new Promise(r=>{server.close(r);server.closeAllConnections();});await env.close();
}

