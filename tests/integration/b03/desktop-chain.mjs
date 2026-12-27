import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {chromium} from '@playwright/test';
import desktop from '../../../tools/desktop-build.cjs';
import {seedReading} from '../library/640-scale-fixture.mjs';
import {listenFree} from '../_listen.js';
import http from 'node:http';

// A direct test run may have no dist/web. Never let the fixture rebuild the user's tree.
export function desktopCopy(dir, root=process.cwd()) {
  const copy=path.join(dir,'app');
  fs.mkdirSync(path.join(copy,'tools'),{recursive:true});
  for(const rel of ['src','package.json','package-lock.json','vite.config.js','启动R275.bat','tools/desktop-build.cjs']) {
    fs.cpSync(path.join(root,rel),path.join(copy,rel),{recursive:true});
  }
  fs.symlinkSync(path.resolve(root,'node_modules'),path.join(copy,'node_modules'),'junction');
  return copy;
}

export async function desktopChain(t) {
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'p25-desktop-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true,maxRetries:4}));
  let root=process.cwd();
  if(!desktop.currentBuild(root)){
    root=desktopCopy(temp);
    execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{cwd:root,stdio:'ignore'});
  }
  return launch(root,temp);
}

export async function launch(root,dir,{inspect,expectBuild=false}={}) {
  const data=fs.mkdtempSync(path.join(dir,'data-'));
  await seedReading(data);
  const probe=http.createServer();
  const port=await listenFree(probe);
  await new Promise(resolve=>probe.close(resolve));
  // Use the shortcut target itself. Replace only the interactive browser dispatch.
  const times={};
  const start=performance.now();
  const child=spawn(process.env.ComSpec,['/d','/c','call','启动R275.bat'],{
    cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe'],
    env:{...process.env,R275_DATA_DIR:data,R275_PORT:String(port),R275_LIBRARY_ROOT:path.join(data,'library'),
      R275_PLATFORM_BASE_URL:'http://127.0.0.1:1',ComSpec:path.join(data,'no-browser.exe'),
      npm_config_script_shell:process.env.ComSpec},
  });
  const elapsed=()=>Math.round(performance.now()-start);
  const exited=once(child,'exit');
  let stderr='',browser,url;
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-900)});
  const opening=Promise.withResolvers();
  const timer=setTimeout(()=>opening.reject(Error('desktop did not open '+stderr)),90000);
  createInterface({input:child.stdout}).on('line',line=>{
    if(line.includes('Build decision:'))times.decision=elapsed();
    if(line.includes('Building web UI'))times.build=true;
    if(line.includes('Starting server'))times.serverStart=elapsed();
    if(line.includes('Opening http'))opening.resolve(line.split('Opening ')[1]);
  });
  try{
    url=await Promise.race([opening.promise,exited.then(()=>{throw Error('desktop stopped '+stderr)})]);
    times.ready=elapsed();
    assert.equal(url,'http://127.0.0.1:'+port+'/');
    assert.equal(Boolean(times.build),expectBuild);
    assert.ok(times.decision<=times.serverStart);
    browser=await chromium.launch({channel:'chrome'});
    times.browser=elapsed();
    const page=await browser.newPage();
    times.page=elapsed();
    if(inspect)await inspect(page);
    const marked=page.waitForResponse(r=>r.url().endsWith('/api/perf/waterfall-ready'));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    times.dom=elapsed();
    await page.waitForSelector('[data-wf-state="ready"] [data-work-id]');
    times.cards=elapsed();
    assert.equal((await marked).status(),200);
    await page.waitForFunction(()=>[...document.querySelectorAll('img[data-testid="card-cover"]')]
      .some(i=>i.naturalWidth && i.getBoundingClientRect().top<innerHeight));
    times.cover=elapsed();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight));
    await inspect?.(page,times);
  }finally{
    clearTimeout(timer);
    await browser?.close();
    if(url && child.exitCode===null)await fetch(url+'api/exit',{method:'POST'});
    if(!url && child.exitCode===null)child.kill();
    await exited;
  }
  const rows=fs.readFileSync(path.join(data,'perf-diagnostics/runtime.ndjson'),'utf8').trim().split(/\r?\n/).map(JSON.parse);
  for(const event of ['listening','waterfall','frame']){
    const found=rows.filter(x=>x.event==='desktop.'+event);
    assert.equal(found.length,1,event);
    assert.equal(found[0].detail.action,expectBuild?'rebuild':'reuse');
    times[event]=found[0].detail.elapsedMs;
    times.buildMs=found[0].detail.buildMs;
  }
  return times;
}
