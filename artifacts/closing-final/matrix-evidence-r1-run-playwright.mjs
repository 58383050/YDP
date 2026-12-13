import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';

const root = process.argv[2];
const inputs = JSON.parse(fs.readFileSync(path.join(root,'matrix-evidence-r1-commands.json'),'utf8'));
const smoke = process.env.R275_MATRIX_BROWSER_SMOKE === 'true';
const replay = process.env.R275_MATRIX_BROWSER_REPLAY === 'true';
const specs = replay ? process.argv.slice(3)
  : smoke ? ['tests/e2e/account-buttons-interaction.spec.js','--grep','未找到的共享标识'] : inputs.playwright;
const artifact = name => path.join(root,'matrix-evidence-r1-'+name);
const proxy=http.createServer((request,response)=>{
  const target=URL.parse(request.url);
  if (target?.protocol !== 'http:' || target.hostname !== '127.0.0.1') {
    response.writeHead(403).end();
    return;
  }
  try {
    const upstream=http.request({hostname:target.hostname,port:target.port || 80,
      method:request.method,headers:request.headers,path:target.pathname+target.search}, incoming=>{
      response.writeHead(incoming.statusCode,incoming.headers);
      incoming.pipe(response);
    });
    response.once('close',()=>upstream.destroy());
    upstream.once('error',()=>{if(!response.headersSent) response.writeHead(502);response.end();});
    request.pipe(upstream);
  } catch { response.writeHead(503).end(); }
});
proxy.on('connect',(_request,socket)=>socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'));
proxy.listen(0,'127.0.0.1');
await once(proxy,'listening');
const env={
  ...process.env,
  R275_MATRIX_BROWSER_PROXY:'http://127.0.0.1:'+proxy.address().port,
  R275_E2E_SCREENSHOTS:path.join(import.meta.dirname,'suite-screenshot'),
  R275_E2E_WEB_ROOT:path.join(import.meta.dirname,'dist','web'),
  PLAYWRIGHT_JSON_OUTPUT_FILE:artifact(replay ? 'playwright-replay.json' : smoke ? 'playwright-sse-check.json' : 'playwright.json'),
};
console.log('START Playwright files='+specs.length);
console.log('SPECS '+JSON.stringify(specs));
try {
  const child=spawn(process.execPath,['node_modules/@playwright/test/cli.js','test',
    '--config','matrix-evidence-playwright.mjs','--reporter=line,json',...specs],{env,stdio:'inherit'});
  const [code]=await once(child,'close');
  console.log('EXIT_CODE='+code);
  process.exitCode=code;
} finally {
  proxy.closeAllConnections();
  await new Promise(resolve=>proxy.close(resolve));
}


