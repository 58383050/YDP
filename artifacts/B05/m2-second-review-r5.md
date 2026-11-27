SECOND_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 二审增量 r5

M2S4-01 已闭合；本轮改动及直接消费链同时满足五项要求，新增阻断为 0。这个结论限于本轮增量，不代表 M2 收口。按 AGENTS.md §5，增量二审 PASS 后还须补一次全量二审，全量 PASS 才算收口。未重判25行全量义务表，未填写任何G行终态。

## §1 增量资格与指纹

基线为本席同一会话 artifacts/B05/m2-second-review-r4.md，首行 SECOND_REVIEW_INCREMENTAL: FAIL/1，唯一阻断 M2S4-01：刷新乱序使 wf.version 倒退，随后正常加载更多409。已独立打开该报告、整改 r7/r8、一审 r9/r10及红态原文；一审结论仅作对照，不当作功能依据。

开审亲跑 node D:/tmp/b05-fp.cjs：

~~~text
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
~~~

与 m2-fix-r8.md §4 一致。BYTES是指纹脚本清单字节数，不是源码合计体积。

从本席上一轮日志 D:/tmp/b05m2Sr4.err 提取13组逐文件大小/SHA清单，合并398件，按指纹脚本格式复算 r4 基线：

~~~text
BASELINE={"chunks":13,"files":398,"separatorLength":1,"bytes":26348,"sha":"4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132"}
CHANGED=[{"path":"src/web/waterfall/WaterfallPage.vue","old":11626,"now":12133},{"path":"tests/e2e/waterfall/paging.spec.js","old":10408,"now":13403}]
~~~

无增删文件，其余396件SHA一致。不是用作者自述、HEAD或mtime代替字节基线。git status 在这些候选上仍为未跟踪，故普通 git diff 不能证明增量完备性。亲跑路径限定状态原文：

~~~text
?? artifacts/B05/m2-first-review-r10.md
?? artifacts/B05/m2-fix-r7.md
?? artifacts/B05/m2-fix-r8.md
?? artifacts/B05/m2-report.md
?? artifacts/B05/m2-second-review-r4.md
?? src/web/waterfall/WaterfallPage.vue
?? tests/e2e/waterfall/paging.spec.js
~~~

mtime枚举（本地时间2026-11-16；用于定位，不用来证明字节相等）：

| 对象 | B | mtime |
|---|---:|---|
| WaterfallPage.vue | 12133 | 04:41:18 |
| paging.spec.js | 13403 | 04:25:51 |
| m2-fix-r7.md | 12669 | 04:29:02 |
| m2-fix-r8.md | 8382 | 04:44:43 |
| m2-first-review-r10.md | 9867 | 04:47:48 |
| m2-report.md | 42497 | 04:29:02 |
| m2-second-review-r4.md | 26862 | 04:22:40 |

另做了两项内存反算，均未落盘：

1. 用上一轮日志中实际旧 refreshView 方法替换当前方法，统一为源码原有LF后，整件恢复到 r4 的11626 B及完整SHA。证明当前该文件仅方法内部发生变化，init、onStrictChange、seekTo、data等没有暗改。
2. 只恢复 r8 删除的“相等／幂等接收”注释，整树指纹准确恢复到 r7。证明 r8 不是只靠行号和净字节数宣称“注释改动”。

~~~text
OUTSIDE_REFRESH_UNCHANGED={"bytes":11626,"sha":"280f35b7d0eb1ecf79c9e1e3a3130bbdff80ef6b53a4e503dd41847a0b9008d3","equal":true}
COMMENT_RESTORED={"pageBytes":12238,"files":398,"bytes":26348,"sha":"0b91ceb51288ec070330e4a758b0a1dac4fdcbb2b6623626d18014f9d81f6762"}
~~~

本轮没有新增文件、公开接口/导出、数据结构或判据清单项。修的是基线已确定的“不得回退并破坏正常分页”，不是新增验收标准，I4增量资格成立。

## §2 M2S4-01 闭合

依据仍回需求原件，不用整改自证替代：02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json 的 G-CAND-118/119 保留合法首次加载/加载更多（PF-080）及当前视图分页；G-CAND-122 要求新完整一致性快照成功后原子切换，并避免过期结果覆盖新视图。本轮不扩充M3页码输入功能。

### 2.1 两组真实到达序

位置：src/web/waterfall/WaterfallPage.vue:203—226，成功丢弃点 :218。

独立启动真实临时库、45张合法作品服务和Chrome；点击真实严格/宽松按钮。只控制网络交错，不调用组件内部方法、不改内部状态、不伪造业务JSON。读取 __vue__ 仅用于观察断言。

- RESPONSE：严格请求先在服务端产生v2，扣住其真实响应；宽松产生v3并提交；最后送达v2。v2被丢弃。
- REQUEST：严格请求在发往服务端前扣住；宽松先产生并提交v2；然后严格请求产生v3并提交。此时v3是服务端当前快照，不能为了“按点击顺序”保留已经失效的v2而重新制造409。严格/宽松元数据归属的限制见§5(a)。

同一独立stdin命令亲跑 exit=0。原文：

~~~text
RESPONSE_SECOND_COMMITTED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
SCROLL_BEFORE_OLD=900
RESPONSE_FINAL={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
RESPONSE_TRACE={"requests":[{"order":1,"strict":"strict","version":2},{"order":2,"strict":"lenient","version":3}],"sameMembers":true,"preference":"lenient"}
RESPONSE_LOAD={"status":200,"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","scrollY":4761}
REQUEST_SECOND_COMMITTED={"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
REQUEST_FINAL={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
REQUEST_TRACE={"requests":[{"order":2,"strict":"lenient","version":2},{"order":1,"strict":"strict","version":3}],"sameMembers":true,"preference":"lenient"}
REQUEST_LOAD={"status":200,"version":3,"strict":"lenient","page":2,"items":45,"pendingPage":null,"error":"","scrollY":4761}
RELOAD_ACTUAL={"queryStrict":null,"version":4,"strict":"","page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
EXPLICIT_REFRESH_RECOVERY={"order":3,"strict":"lenient","version":5,"page":1,"items":40,"pendingPage":null,"error":"","scrollY":0}
~~~

以上最后两行是对“刷新/重启会自愈”的额外核对，不能忽略 RELOAD_ACTUAL 的反证，解释见§5。required两组均显式断言终态 version===3、strict==='lenient'、items===40，随后HTTP200及45张。

完整亲跑命令（仓根PowerShell，stdin，无脚本文件写入）：

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
const state=page=>page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,strict:v.wf.strict,page:v.page,items:v.items.length,pendingPage:v.pendingPage,error:v.refreshError,scrollY:window.scrollY};});
const settled=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
try{
 for(const mode of ['response','request']){
  const env=await startWaterfallEnv();const page=await browser.newPage();
  try{
   await seedWaterfall(env,{count:45});await page.goto(env.baseUrl);await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
   let release,ready,done;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r),firstDone=new Promise(r=>done=r);
   let calls=0;const trace=[];
   await page.route('**/api/waterfall/refresh',async route=>{
    const order=++calls,strict=route.request().postDataJSON().strict;
    if(order===1&&mode==='request'){ready();await held;}
    const response=await route.fetch(),payload=await response.json();
    trace.push({order,strict,version:payload.version,ids:payload.items.map(c=>[c.workId,c.pageKey])});
    if(order===1&&mode==='response'){ready();await held;}
    await route.fulfill({response});if(order===1)done();
   });
   await page.getByTestId('filter-strict').click();await got;
   const second=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));
   await page.getByTestId('filter-lenient').click();const fresh=await (await second).json();
   assert.equal(fresh.version,mode==='response'?3:2);
   await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,fresh.version);
   await settled(page);console.log(mode.toUpperCase()+'_SECOND_COMMITTED='+JSON.stringify(await state(page)));
   if(mode==='response'){await page.mouse.wheel(0,900);await page.waitForFunction(()=>window.scrollY>=800);console.log('SCROLL_BEFORE_OLD='+windowless(await state(page)));}
   release();await firstDone;await settled(page);
   const final=await state(page);assert.equal(final.version,3);assert.equal(final.strict,'lenient');assert.equal(final.items,40);assert.equal(final.error,'');
   const pref=await (await page.request.get(env.baseUrl+'/api/ui-prefs/waterfall_strict')).json();assert.equal(pref.value,'lenient');
   assert.deepEqual(trace[0].ids,trace[1].ids);
   console.log(mode.toUpperCase()+'_FINAL='+JSON.stringify(final));
   console.log(mode.toUpperCase()+'_TRACE='+JSON.stringify({requests:trace.map(({ids,...x})=>x),sameMembers:true,preference:pref.value}));
   const next=page.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await page.getByTestId('waterfall-load-more').click();const status=(await next).status();assert.equal(status,200);
   await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.items.length===45);
   console.log(mode.toUpperCase()+'_LOAD='+JSON.stringify({status,...await state(page)}));
   if(mode==='request'){
    const opening=page.waitForResponse(r=>/\/api\/waterfall\?/.test(r.url()));await page.reload();const response=await opening,payload=await response.json();
    await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,payload.version);
    const queryStrict=new URL(response.url()).searchParams.get('strict');
    console.log('RELOAD_ACTUAL='+JSON.stringify({queryStrict,...await state(page)}));
    const recovery=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await page.getByTestId('filter-lenient').click();const recovered=await (await recovery).json();
    await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,recovered.version);
    const lastRequest=trace.at(-1);assert.equal(lastRequest.strict,'lenient');console.log('EXPLICIT_REFRESH_RECOVERY='+JSON.stringify({...lastRequest,ids:undefined,...await state(page)}));
   }
  }finally{await page.close();await env.close();}
 }
}finally{await browser.close();}
function windowless(s){return s.scrollY;}
'@ | node --input-type=module
~~~

### 2.2 失败分支有真实消费

位置 :206 局部 ownerVersion、:223 失败归属比较。另用真实按钮＋网络中断注入做反证：第一条刷新在传输层失败，不制造载荷JSON；过期失败在第二次成功提交后到达，同视图失败则不发生任何新提交。两种情况下旧40张仍可用，之后正常加载更多均200/45。

~~~text
STALE_REFRESH_FAILURE={"version":2,"strict":"lenient","page":1,"items":40,"error":"","banners":0,"state":"ready"}
STALE_AFTER_FAILURE_LOAD=200 ITEMS=45
SAME_REFRESH_FAILURE={"version":1,"strict":"strict","page":1,"items":40,"error":"Failed to fetch","banners":1,"state":"ready"}
SAME_AFTER_FAILURE_LOAD=200 ITEMS=45
~~~

亲跑命令 exit=0：

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 for(const mode of ['stale','same']){
  const env=await startWaterfallEnv(),page=await browser.newPage();
  try {
   await seedWaterfall(env,{count:45});await page.goto(env.baseUrl);
   await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
   let release,ready,done;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r),finished=new Promise(r=>done=r);let n=0;
   await page.route('**/api/waterfall/refresh',async route=>{
    if(++n===1){ready();await held;await route.abort('failed');done();}
    else await route.continue();
   });
   await page.getByTestId('filter-strict').click();await got;
   if(mode==='stale'){
    const response=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));
    await page.getByTestId('filter-lenient').click();const payload=await (await response).json();
    await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,payload.version);
   }
   const failed=page.waitForEvent('requestfailed',r=>r.url().endsWith('/api/waterfall/refresh'));
   release();await failed;await finished;
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const state=await page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,strict:v.wf.strict,page:v.page,items:v.items.length,error:v.refreshError,banners:document.querySelectorAll('[data-testid="waterfall-refresh-error"]').length,state:v.state};});
   assert.equal(state.version,mode==='stale'?2:1);assert.equal(state.banners,mode==='stale'?0:1);
   assert.equal(state.items,40);assert.equal(state.state,'ready');if(mode==='same')assert.match(state.error,/Failed to fetch/);
   console.log(mode.toUpperCase()+'_REFRESH_FAILURE='+JSON.stringify(state));
   const next=page.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));
   await page.getByTestId('waterfall-load-more').click();assert.equal((await next).status(),200);
   await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.items.length===45);
   console.log(mode.toUpperCase()+'_AFTER_FAILURE_LOAD=200 ITEMS=45');
  } finally {await page.close();await env.close();}
 }
} finally {await browser.close();}

'@ | node --input-type=module
~~~

结论：M2S4-01 功能面已闭合；旧成功不回滚版本，旧失败不污染新视图提示，当前视图真实失败仍提示；旧“正常加载更多409”已被200/45取代。

## §3 结构面

| 检查 | 独立结论及位置 |
|---|---|
| 成功判据的事实 | WaterfallPage.vue:218 比较服务端成功载荷版本与已提交版本。snapshot.js:32—48 单调生成并替换当前版本，routes.js:70—77 直送 buildView 结果。响应倒序真实触发小于早退；请求倒序真实触发大于接收，不是恒假条件。 |
| 失败判据的事实 | :206记录发起时版本，:223比较失败到达时当前版本。失败没有可用成功载荷，不能改用 payload.version。§2.2分别触发丢弃及显示。 |
| 两者是否重复 | 不重复。请求倒序中，第一请求的 ownerVersion=1、当前wf.version=2，而其成功载荷version=3；成功侧 3<2 为假，应接收；同一请求若失败，1!==2为真，应丢弃。分别判断“服务端哪个完整快照最新”和“错误是否仍属于当前已提交视图”。不是一事实两份状态。 |
| 状态/层级 | ownerVersion仍只是refreshView调用内const；data、store结构无增项，无新队列/时间戳/序号/缓存/包装层。§1整件旧方法反算还原SHA，证明方法外未改。 |
| 唯一写入/提交 | grep全src：store.js:258定义setWaterfallView，:260—262分别写wf.viewId/version/page；唯一调用为WaterfallPage.vue:137。wf.strict另有setWaterfallStrict，不能把“视图身份/页码唯一写者”误说成“整个wf只许一个setter”。applyView:134仍直接一次替换/追加items，无追加后清洗、回滚覆写或第二套列表。 |
| 注释 | :204—205只说明失败归属；:216—217只说版本单调、小于则整份丢弃且不清提示，与实际可达路径吻合。已无为等版本重放声称“幂等接收”的语句；没有新增等于分支。 |
| 公开面 | 没有新export/公开端点/返回键；refreshView既有方法的生产调用仍只有:197筛选、:228黑名单。verify-readers本轮keys=863，但该工具不是函数导出审计，不能单独代替此grep。 |
| 模块/体积 | 依赖方向未变；改动在既有Web请求编排职责。12133B与13403B均小于20000；领域测试可脱离UI运行，node --test 0fail。没有代码生成、压缩、额外层或阈值变更。 |

五项在本增量的结论：①真实乱序浏览链有可运行证据，未扩充既有seq交付承诺；②改动留在现有层且代码体积0超限；③唯一提交职责不变，无后置修缮；④两个判据都有真实消费者，没有为不存在的输入/分支建回退；⑤无第二份状态，日后改快照规则仍回现有生产者/消费方法。均成立。这里不宣称25行全量或尚待后续批次的义务已完成。

## §4 新用例与既有6例

### 4.1 新例的实际断言

亲读 paging.spec.js:215—273：

- :219 seedWaterfall({count:45})，真实服务；:239/:242真实严格/宽松按钮。
- :228—237先route.fetch()，只扣第一个/refresh响应，后续原样正常送达；不造JSON，不调内部方法。
- :243—247等待第二份真实载荷版本提交；:249放旧响应。
- :254比较 version===fresh.version、strict==='lenient'、items===40。
- :258—264真实加载更多，HTTP200、45张、末页按钮0；:269终态 page===2且仍为fresh.version。

限定：文件中没有单独 expect(fresh.version).toBe(3)。动态比较足以检测“收到的第二个版本被回滚”，却不独立锁定服务端一定生成数字3；不能采信一审“等价且更强”的泛化。§2独立探针硬断言3，补足本轮实际证据；登记为非阻断覆盖边界，不因此声称新例含有不存在的断言。

已打开 evidence/m2-fix-r7-red.txt：旧r6构建运行同一新例实际 exit=1，:254 Expected version3 / Received version2，1 failed。它不是本席本轮重新运行旧整包的结果，和下面本席亲跑反证分开记账。

### 4.2 本席亲跑红→绿

为避免改动仓库，在Chrome隔离页的资产响应内存副本中，仅移除一次编译后的成功守卫，恢复该成功路径的修前行为；业务HTTP/JSON、服务端、按钮、夹具均真实。不是旧整树回放，也未改dist或src文件。guard精确匹配次数断言为1；绿态使用完整现树且mutations=0。

使用与新例相同的 afterOld expect，红态确实失败，随后真实“加载更多”409；绿态同断言通过，随后200/45。脚本exit=0表示这组预期红/绿反证均复现，不冒充红态用例exit=0。

~~~text
RED_AFTER_OLD={"mutations":1,"assertionFailed":true,"version":2,"strict":"lenient","items":40}
RED_LOAD={"status":409,"items":40}
GREEN_AFTER_OLD={"mutations":0,"assertionFailed":false,"version":3,"strict":"lenient","items":40}
GREEN_LOAD={"status":200,"items":45}
~~~

完整命令：

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); @'
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const mode of ['red','green']){
  const env=await startWaterfallEnv(),page=await browser.newPage();let mutations=0;
  try{
   await seedWaterfall(env,{count:45});
   if(mode==='red')await page.route('**/assets/*.js',async route=>{
    const response=await route.fetch();let body=await response.text();const guard='if(t.version<this.wf.version)return;';
    if(body.includes('async refreshView()')){assert.equal(body.split(guard).length-1,1);body=body.replace(guard,'');mutations++;}
    await route.fulfill({response,body});
   });
   await page.goto(env.baseUrl);await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
   let release,ready,done;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r),finished=new Promise(r=>done=r);let n=0;
   await page.route('**/api/waterfall/refresh',async route=>{
    const order=++n,response=await route.fetch();
    if(order===1){ready();await held;}
    await route.fulfill({response});if(order===1)done();
   });
   await page.getByTestId('filter-strict').click();await got;
   const nextRefresh=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await page.getByTestId('filter-lenient').click();
   const fresh=await (await nextRefresh).json();assert.equal(fresh.version,3);
   await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,fresh.version);
   release();await finished;await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const actual=await page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,strict:v.wf.strict,items:v.items.length};});
   let assertionFailed=false;try{expect(actual).toEqual({version:fresh.version,strict:'lenient',items:40});}catch{assertionFailed=true;}
   assert.equal(assertionFailed,mode==='red');assert.equal(mutations,mode==='red'?1:0);
   console.log(mode.toUpperCase()+'_AFTER_OLD='+JSON.stringify({mutations,assertionFailed,...actual}));
   const next=page.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));await page.getByTestId('waterfall-load-more').click();const status=(await next).status();
   assert.equal(status,mode==='red'?409:200);
   await page.waitForFunction(count=>document.querySelector('.waterfall-page').__vue__.items.length===count,mode==='red'?40:45);
   console.log(mode.toUpperCase()+'_LOAD='+JSON.stringify({status,items:await page.locator('[data-testid^="waterfall-item-"]').count()}));
  }finally{await page.close();await env.close();}
 }
}finally{await browser.close();}

'@ | node --input-type=module
~~~

结论：有能红的行为断言，不是只断言控件存在；第一处版本断言已在红态失败，因此旧整包记录未走到HTTP200断言不影响它的反例效力。本席另外把原409直接跑出，并与现树200对照。

### 4.3 原六例逐字未改

从r4文件级清单取得 paging.spec.js 旧完整10408 B/SHA，对当前前10408 B取SHA：

~~~text
ORIGINAL_SIX={"bytes":10408,"sha":"20480bef217c72dad1dce879af89e21156ef50e492fd5f8292f9ddc96f40f346","expected":"20480bef217c72dad1dce879af89e21156ef50e492fd5f8292f9ddc96f40f346","equal":true}
~~~

因此原六例的名称、断言、注释均逐字不变，不只是件数相同。当前gate均通过：

| 行 | 保留内容 |
|---|---|
| :7 | 40→45；400ms延迟双击只一次请求；45唯一键；末页按钮0 |
| :46 | 当前跳页500提示、保留40张、重试45张及清提示 |
| :69 | 长图内部真实滚动、卡片存在且尺寸大于0 |
| :97 | 双页作品分别定位各自真实文件 |
| :137 | 旧分页成功不得覆盖新筛选 |
| :178 | 旧分页失败不得写进新筛选提示 |

## §5 观察项(a)(b)独立判定

### (a) 请求侧倒序：偏好与快照元数据不一致

事实成立。§2 REQUEST_TRACE 中最后生成的v3来自先点击的strict，而wf.strict与持久化偏好是lenient。不能把“最终version3”外推为“最终快照属于最后一次点击”。

本轮非阻断，理由不是“以后会自愈”或“旧问题不算”，而是：

1. 原件 GM-017只锁两种规则不同，G-CAND-115要求状态映射核验、不得猜测；方案§11 P4、§18-1明确尚缺允许来源的映射证据。本轮没有授权填造映射。
2. 独立读 view.js:6、:22—50，strict当前只进入freeze的filter元数据，不参与成员筛选/排序生产。两模式当前的成员/顺序生产函数是同一个sortedCards(currentBlacklist())。本轮两份真实响应逐张 workId/pageKey 比较也相同；不是只因45张fixture碰巧相同就推广到代码。
3. 当前后续分页只消费viewId/version/page，按该v3返回同一冻结列表；真实HTTP200、45张已证无当前错成员、错页或卡死。最后偏好写入亦实读为lenient。
4. 当前没有可据以验收的严格/宽松不同内容结果，不能替未来映射先加点击序号/队列/缓存来实现新的归属协议。映射接线时须一起核主动选择与快照归属；这不豁免已经可达的正常分页错误，后者正是本轮必须修且已修的M2S4-01。

可支持本轮五项同时成立；不支持“严格/宽松完整语义已交付”或“所有异步筛选归属都已解决”的表述。m2-report.md:185按“新版本”描述当前E2E属实；m2-fix-r7.md中“最后一次筛选选择不会被静默丢弃”只能理解为偏好面，不能理解成所有请求到达序的快照元数据也必随最后点击。报告此处明确限制，避免后续据此误判。

额外事实边界：派单所称“任何下一次刷新/重启按偏好自愈”，本席只验证到同会话再次点选会按该值刷新；不采信“重载恢复”的保证。最初扩展探针在断言queryStrict==='lenient'时实际失败（null !== 'lenient'）；继续核源码与无该错误前提的探针，得到§2的 RELOAD_ACTUAL：首屏strict查询缺省，wf.strict为空串，虽然数据库偏好仍为lenient。WaterfallPage.vue:95—103只读anchor，store.js:69以空串初始化，src中waterfall_strict除PUT无GET。此路径经§1整件反算证明未被r7/r8改动；seq648的既有prefs-restart集成例只证明值持久化，不证明Web初始化恢复。

这个额外检查不是指定node --test的失败。它也不是本轮请求侧倒序造成的新故障，不能拿来反向证明新增判据错误；按本轮不重审25行及既有M1交付边界，登记到随后全量二审对GM-043/seq648的恢复消费链核验，本轮不扩边改代码。绝不以未来刷新/重启能够修复来豁免当前功能缺漏；本项非阻断的充分理由是上述现树内容生产、分页与交付边界，而非自愈。

### (b) 丢弃旧响应之后仍回顶

事实成立。§2 RESPONSE中在v3提交后滚到900，放行被丢弃的v2响应后scrollY为0；版本仍3、40张未变。位置 WaterfallPage.vue:197—198，refreshView返回后调用者继续scrollTo。

本轮非阻断。独立回 GM_F05.json 的 GM-071：原文“主动切换瀑布流严格/宽松筛选模式时，浏览位置回到顶部。”当前触发来自该主动切换处理器，不是后台内容发布；G-CAND-122对后台新成员不得自动变锚点的约束，不能直接套作对主动切换回顶的禁止。原件没有锁定重叠切换应仅回顶一次，或用户在两回调之间滚动后必须撤销尚未完成回调的回顶。没有当前错数据、错误页码、旧成员覆盖或分页不可用，故本席不把体验上的重复回顶自行升级为新增功能规格。

这不是以窗口窄、既有行为或文风理由豁免；如后续锁定“最后一次主动滚动优先”的时序，须在该交互职责落实并测。当前五项不要求为尚无该规定的时序新建判定/状态，维持观察足以支持本轮增量PASS。

## §6 I1—I4

| 矩阵 | 判定 | 亲核证据 |
|---|---|---|
| I1 改动完备性 | 成立 | 本席r4历史清单复算命中基线SHA；398件精确差集只有Page及paging；原方法还原整件SHA、原六例前缀SHA、r8注释恢复整树SHA均相等。记录r7/r8、m2-report§14与实际修法相符；“最后选择”受§5明确边界限定。无暗改。 |
| I2 红→绿复现 | 成立 | §4本席内存副本只去一次成功守卫，afterOld断言红/409；现树同交错绿/200/45。另读旧包同例实际exit1原文，不将其冒称亲跑。 |
| I3 消费端反证 | 成立 | App.vue:14/:50是WaterfallPage唯一生产导入/渲染点，全部真实浏览探针从App进入。refreshView的直接生产调用穷尽为Page:197的筛选和:228的黑名单：前者两组交错及失败反证，后者blacklist.spec.js:20添加名单后12→0、删除后0→12的重建断言，38例gate通过。paging是既有runner用例追加，无生产API消费者；原六例全绿且字节不变。不存在新零读者导出/键。 |
| I4 增量资格 | 成立 | 基线是本席r4 FAIL/1；不是施工自述。无新增文件、接口、导出、数据结构、验收判据清单。本轮恢复既有分页保证，未以观察为由预造映射/队列；未重判25行。 |

## §7 gate亲跑原文

1. 仓根 node --test，exit=0（最终实际尾行）：

~~~text
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17242.4632
~~~

未复现sessions.test.js timeout；没有把失败用重跑抹去。

2. 仓根：

~~~powershell
node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr5pw
~~~

运行进程PATH补入C:\Program Files\nodejs，清理该进程代理变量并设localhost/127.0.0.1直连；未改playwright.config.js。38例全部打印ok，包括原六例、新例以及黑名单消费者。实际完成末行，exit=0：

~~~text
  38 passed (4.8m)
~~~

环境处置透明记录：38例完成后WebServer进程树清理未退出；仅停止本轮已登记的WebServer PID62152后，CLI输出上述最终末行并以0结束。不是只数ok行冒充完成，也未终止/略过用例、改断言、改配置；4.8m包含这段等待。

3. 四校验器分别亲跑，均exit=0：

~~~text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=863
~~~

4. 原生体积命令及钩子扩展名统计：

~~~powershell
$large = @(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 })
$large | Select-Object FullName,Length
$code = @($large | Where-Object { $_.Extension -in @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html') })
"ALL_COUNT=$($large.Count)"
"CODE_COUNT=$($code.Count)"
~~~

~~~text
FullName                                                      Length
--------                                                      ------
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
ALL_COUNT=2
CODE_COUNT=0
~~~

裸命令不是0；0是钩子代码扩展名口径。两件JSON数据文件未由本轮创建/改变，未借其规避本轮代码体积。亲读钩子 LIMIT=20000及“Split by feature before committing. Do not compress or generate around this limit.”，未更改任何门槛。

5. 收尾再次亲跑 node D:/tmp/b05-fp.cjs：

~~~text
FILE=398 BYTES=26348
SHA=05e58b2e2948bd16c3a26442d884f8e688bbedabdd3fd32bc6dfafb8d2f63aca
~~~

与开审一致，398件逐文件SHA/mtime复核原文：

~~~text
{"files":398,"chunks":13,"changes":[]}
~~~

## §8 自检

- 范围：M2S4-01功能与结构、直接消费端、新用例/原六例、两观察及I1—I4均独立核验；新增阻断0。
- 亲跑：两组到达序、过期/当前失败、去守卫红→现树绿；node全套、38例waterfall、四校验器、体积、开/收两次指纹均已完成。明确区分亲跑、既有证据、可运行命令和解释。
- 证据诚实性：没有把动态fresh.version写成新例硬断言3；没有把偏好持久化写成Web重载恢复；额外扩展断言失败原样登记，没有冒称全部探针初次即绿。
- 只读：本席唯一人工持久写入为本新报告；未写产品/测试/方案/账目/旧报告，未改dist或配置；反算及红态资产副本均在内存，未落临时脚本；未执行git commit/checkout/stash。指定Playwright输出在D:/tmp/b05-sr5pw。既有proof.js自动fixture会按其既定路径生成artifacts/B03/screenshots截图，这是亲跑gate的自动产物，不是人工修改旧报告；未为清理产物擅自还原用户工作树。
- 未填G行终态，未重做25行表，未把当前增量结论扩大为整个M2收口。随后必须完成全量二审；§5列出的严格/宽松恢复消费边界须在该轮按原件与交付归属审清。

