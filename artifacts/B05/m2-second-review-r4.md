SECOND_REVIEW_INCREMENTAL: FAIL/1

# B05 施工 M2 · 二审增量 r4

M2S3-01 的直接功能面与本轮结构面均已闭合。但本轮明确要求独立判定的 M2R7-02 应升为阻断：两次真实筛选刷新响应乱序后，已提交版本回退，随后正常“加载更多”得到 HTTP 409，当前 M2 浏览链失效。M2R7-03 维持非阻断观察。唯一阻断编号 M2S4-01，见 §5；不因它是既有行为而豁免，也不把它归因于 r6 删除恒假项。

## §1 增量资格与指纹

基线为本席同一会话 artifacts/B05/m2-second-review-r3.md，SECOND_REVIEW_INCREMENTAL: FAIL/1。不是作者自述，也不是一审 r8 的 PASS。范围为 M2S3-01 的功能/结构修复、两条新增 E2E 与原四例、M2R7-02/03 的当前义务判定及直接消费链；未重判25条全量表、未填G行终态。

亲读整改 r5/r6、一审 r7/r8、evidence/m2-fix-r5-red.txt、当前 WaterfallPage/paging/store/snapshot/routes 与相关记录；回到需求原件 G-CAND-118/119/121/122、PF-080，而不是以一审的“留待M3”作依据。

开审亲跑 node D:/tmp/b05-fp.cjs：

~~~text
FILE=398 BYTES=26348
SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132
~~~

与 m2-fix-r6.md §4 完全一致。BYTES为脚本生成的清单字节数。

本轮从上一轮本席日志 D:/tmp/b05m2Sr3.err 提取13组文件级SHA/大小清单，合并398件，并按指纹脚本格式重新计算：

~~~text
BASELINE={"chunks":13,"files":398,"bytes":26348,"sha":"53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615"}
~~~

因此取得的是可复算的 r3 基线，不以mtime冒充字节差异。与现树全部src/tests逐文件比较，恰好两件改变，无新增、无删除，其余396件SHA不变：

| 文件 | r3 → 当前 B | 实际改动 |
|---|---:|---|
| src/web/waterfall/WaterfallPage.vue | 11160 → 11626 | seekTo记局部ownerVersion；成功/失败提交前各比较当前版本；r6去掉响应回显与owner对象的恒假比较 |
| tests/e2e/waterfall/paging.spec.js | 6790 → 10408 | 只在原四例之后追加旧成功/旧失败两例 |

git status 对这两件仍显示 ??（当前目录未跟踪），不能用HEAD diff审出本轮差异；本轮使用上述历史清单核对。当前mtime分别为03:59:15、03:43:59；dist/web资产03:59:44晚于源码改动，独立探针也实际观察到当前守卫行为。本席未改配置、未重建dist。

记录层对照：m2-report.md §12/§13、m2-fix-r5.md 的行号/结构自证、m2-fix-r6.md 的单判据与观察登记均已打开核；当前方案147006 B，与记录更正值一致。本轮不重审另案方案。仍沿用 r3 未受改动的义务切分、其他视觉/动作/数据归属结论，不将增量通过等同全量或M2收口。

## §2 功能面闭合

### 2.1 旧成功、旧失败与锁清理

位置：WaterfallPage.vue:158—179。

本轮独立使用真实临时库/HTTP服务/Chrome、真实“加载更多”和“严格”按钮。只通过Playwright route控制响应到达顺序，不调用组件内部方法，不手写业务JSON：

- 旧成功：先 route.fetch() 取得服务端真实200分页响应，挂起送达；切筛选并等新版本提交；放行旧响应。
- 旧失败：先挂起旧分页请求，切筛选提交新版本，再将原请求送到真实服务端。原查询版本已过期，服务端实际回409；原样转送该真实响应，检查错误是否被写入新视图。不是伪造500/JSON。
- 两种早退完成后，再点击新视图“加载更多”，验证锁已经释放，仍能正常取得下一页。

同一stdin脚本亲跑 exit=0，原文：

~~~text
OLD_SUCCESS={"version":2,"page":1,"items":40,"pendingPage":null,"error":""} HTTP=200
AFTER_UNLOCK_SUCCESS={"version":2,"page":2,"items":45,"pendingPage":null}
OLD_FAILURE={"version":2,"page":1,"items":40,"pendingPage":null,"error":""} HTTP=409
AFTER_UNLOCK_FAILURE={"version":2,"page":2,"items":45,"pendingPage":null}
~~~

独立命令体如下（仓根PowerShell，stdin，不落脚本）：

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
for(const mode of ['success','failure']){
 const env=await startWaterfallEnv();const page=await browser.newPage();
 try{
  await seedWaterfall(env,{count:45});await page.goto(env.baseUrl);await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);
  let release,ready;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r);let status;
  await page.route('**/api/waterfall/page?*',async route=>{
   if(mode==='success'){const response=await route.fetch();status=response.status();ready();await held;await route.fulfill({response});}
   else{ready();await held;const response=await route.fetch();status=response.status();await route.fulfill({response});}
  });
  await page.getByTestId('waterfall-load-more').click();await got;
  const response=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await page.getByTestId('filter-strict').click();const fresh=await (await response).json();
  await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,fresh.version);
  release();await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.pendingPage===null);
  const state=await page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,page:v.page,items:v.items.length,pendingPage:v.pendingPage,error:v.refreshError};});
  assert.deepEqual(state,{version:fresh.version,page:1,items:40,pendingPage:null,error:''});
  console.log('OLD_'+mode.toUpperCase()+'='+JSON.stringify(state)+' HTTP='+status);
  await page.unroute('**/api/waterfall/page?*');await page.getByTestId('waterfall-load-more').click();await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.items.length===45);
  console.log('AFTER_UNLOCK_'+mode.toUpperCase()+'='+JSON.stringify(await page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,page:v.page,items:v.items.length,pendingPage:v.pendingPage};})));
 }finally{await page.close();await env.close();}
}
await browser.close();
'@ | node --input-type=module
~~~

判定：M2S3-01 原因已闭合。成功侧 :170 在applyView、锚点回写和滚动之前早退；失败侧 :176 在refreshError赋值之前早退；两条return均经过 :179 finally 清理。真实旧响应不再写回当前画面、页码、版本或提示。

### 2.2 原正常能力未回归

本轮指定37例E2E全部通过，其中：

- paging.spec.js:7 保留双击400ms延迟、pageRequests===1、45张/45唯一键、末页入口0。
- :46 保留同视图HTTP500提示、旧40张保留、清故障后重试到45张。
- :69 长图内部真实滚动与尺寸断言仍在；:97 多页各自文件定位仍在。
- 上述独立探针另外证明两种过期操作结束后，新的正常翻页没有被泄漏的pendingPage锁住。

这些成立不涵盖 §5 的另一种刷新与刷新交错，不能从“原四例绿”外推整个当前消费链无缺陷。

## §3 结构面闭合

| 检查项 | 当前位置与独立判断 |
|---|---|
| 请求归属事实 | :161 const ownerVersion=this.wf.version，为每次调用的局部数值，不进data/store；无新增视图状态、时间戳、序号、缓存。 |
| 判据数量 | :170成功、:176失败各一次 this.wf.version!==ownerVersion。是同一请求归属事实在互斥处理路径中的两次消费，不是同一路径的等价冗余条件，不需要为消除这两个短表达式新建公开辅助面。 |
| 真实可达性 | §2的真实200旧结果与真实409旧错误分别触发早退，正常当前视图仍能提交；判据既非恒真也非恒假。 |
| 原恒假项 | seekTo内已无 payload.viewId/owner.viewId、payload.version/owner.version 比较；响应不属于发起视图的注释半句已删。 |
| 服务端前提 | pageQuery与ownerVersion在首次await前读取同一wf；snapshot.js:53—62验证请求viewId/version，不符由routes.js:64变409，成功head回显刚校验的同一快照。因此不再在客户端检验这两个上层已保证的相等关系。 |
| 唯一写入点 | store.js:258—262 的setWaterfallView是wf.viewId/version/page的唯一运行时写入点；唯一调用为WaterfallPage.vue:137。wf.strict另有setWaterfallStrict，是另一个事实，不能把“整个wf对象只许一个setter”误作判据。 |
| 单一提交/表示 | applyView :134仍直接追加/替换一份items，:137写同份视图身份；无追加后Set清洗、回滚覆写或第二套分页列表。 |
| 注释 | :160只说记录发起版本，:168—169说明换代后不提交结果/错误，与:170/:176的实物一致。:155—157在途/末页保证仍由原守卫和模板各承担，没有恢复死完成态条件。 |

第2—5项在本次修复代码面成立：依赖方向未变；修法落既有seekTo；没有为测试扩大公开面或为未来输入加回退。

记录观察：m2-report.md §12首条仍保留r5的owner对象/三条件表述，邻近“r6更正”及§13明确给出现行单判据。m2-fix-r6.md 声称首条末已补句，与该处实物不完全一致。属于已辨明的历史记录精度问题，不改变现行代码/证据，也没有导致seq终态误判，本轮不另计阻断；不要据此把代码中仍必需的 :137 payload取值删除。

## §4 新用例覆盖力

### 4.1 旧成功与旧失败两种路径都能区分修前/修后

| 用例 | 本席亲核断言 | 既有红态原文与本轮绿态 |
|---|---|---|
| paging.spec.js:137，121/122 旧视图在途页不得回滚新筛选（G-CAND-122） | 真取旧页200、挂起；真实筛选刷新；等新version后放行；比较version/viewId/page/items及DOM40张，等待pendingPage清空后再取状态 | 亲读m2-fix-r5-red.txt：期望items40/page1/version2，实际45/2/1，:171失败；本轮指定E2E通过，独立真实200探针也保持2/1/40。 |
| paging.spec.js:178，121/122 旧视图在途页失败不写入新视图提示（G-CAND-122） | 挂起旧请求、真实筛选刷新后注入HTTP500，断言错误条0、卡40张 | 同一红态文件:205处Expected0/Received1；本轮通过。这里是HTTP故障注入，不是服务端自然产生500；本轮另用真实服务端409补充证明失败分支，不把故障注入叫真实成功载荷。 |

两例不是只断言存在；并且同视图失败的原 :46 例仍要求HTTP500提示可见，可识别“所有错误一律吞掉”的错误修法。本轮没有回退产品或改测试造红；红态来自已重新打开的既有证据，绿态与独立交错均亲跑。

### 4.2 原四例逐字不变

不仅比较行号。本轮取r3审定paging.spec.js的6790 B文件SHA，对当前文件前6790 B计算SHA：

~~~text
{"originalBytes":6790,"originalSha":"016891a932a207cc6609db5c3cd9a16af02b2945d1603a0ebbbf2215dbc888de","currentPrefixSha":"016891a932a207cc6609db5c3cd9a16af02b2945d1603a0ebbbf2215dbc888de","originalFourBytesIdentical":true}
~~~

证明原头部、imports、四条用例名与断言全部逐字未变；新增部分只在尾部。原 :7/:46/:69/:97 与新增 :137/:178 共六例，本轮均在37通过中。

这两条新增用例只覆盖“分页响应对刷新”，没有覆盖“刷新响应对刷新”。这是 §5 当前反例能在37绿之外成立的具体覆盖边界，不等于这两条用例无效。

## §5 M2R7-02／03 独立判定

### 5.1 M2S4-01 · 阻断：M2R7-02 乱序刷新造成当前合法加载更多失败

**位置**：WaterfallPage.vue:186—198（每次真实筛选点击触发refreshView）、:203—217（各刷新响应/错误无当前有效归属处理）、:213→:134/:137（无条件提交旧刷新版本）。

**冲突项**：最高要求1功能完整。原件依据：

- G_CURRENT_EFFECTIVE_CLEAN.json:722 起 G-CAND-118 明示“PF-080合法首次加载/加载更多必须保留”。
- :728 起 G-CAND-119 规定不同筛选属于不同逻辑分页视图，客户端页码/映射须对应当前合法视图，且保留加载更多。
- :746 起 G-CAND-122 要求一致性筛选快照、新快照成功后原子切换，主动严格/宽松切换结束旧筛选快照。其末段“等待中的旧快照跳页必须失效”是一个具体强制情形，**不是允许其他旧异步结果回滚新筛选、破坏已交付加载更多的例外授权**。

**本轮实测**：真实45张服务、真实按钮、服务端真实生成两次刷新结果；只延迟第一次响应送达。先严格R1(v2)，再宽松R2(v3)；R2提交后放行R1。随后在没有请求在途、按钮可见的正常状态点击加载更多：

~~~text
REFRESH_NEW_COMMITTED={"version":3,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
REFRESH_OLD_ARRIVED={"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":""}
LOAD_AFTER_REFRESH_RACE={"status":409,"version":2,"strict":"lenient","page":1,"items":40,"pendingPage":null,"error":"HTTP 409"} REFRESH_CALLS=2
AssertionError [ERR_ASSERTION]: 最后筛选提交后，正常加载更多应能读取当前视图
409 !== 200
EXIT=1
~~~

服务端当前快照仍v3，客户端被旧刷新写回v2，故下一次正常读取被snapshot.seek判stale_view；并非只看到数字倒退而臆测会坏。错误条存在也不能抵消客户端自己选用了过期查询版本的缺陷。

**(a) 属M2交付义务，必须阻断。**现有M2已交付ViewFilterControl、onStrictChange、refreshView及loadMore，当前流程不用M3页码输入框就能触发并失败。方案§9的M2产物也列ViewFilterControl及WaterfallPage。行为早于r6存在只说明不是本轮引入，不改变本轮被明确要求复核的实际缺陷归属。不能通过后续M3登记将当前可运行功能缺陷变成待依赖。

**(b) 不适用“禁止给不存在的东西加判定”的拒绝理由。**两个真实筛选请求和随后正常翻页均已存在；收口其提交关系有本轮可运行反例支持。没有要求给未来页面或不可能的服务端响应加校验。

不采信一审r7“只覆盖跳页”“本机自然请求通常按序”两条免阻断推论：本轮仍用与旧页反证相同的真实响应延迟方法，不伪造业务JSON；浏览器异步调用的接口没有FIFO交付保证，当前源码也没有串行保证。更关键的是，后续真实API已经409，违反当前加载能力的证据独立成立。

**最小修法边界**：在既有筛选/refreshView的请求有效性与提交职责内处理本轮真实重叠，使旧刷新结果/旧错误不能倒退已提交新视图，且保留最后一次合法筛选选择和后续正常加载。复用现有版本/筛选事实，不恢复r7删掉的响应与自身owner恒假比较，不引第二份视图、时间戳猜测、后置覆写或兼容旁路。若采用串行策略，不能静默丢弃最后的合法筛选操作。给当前E2E分页族补本次交错后的正常加载反证即可；不要求为M3预建通用排队系统。本席不代写实现。

### 5.2 M2R7-03 · 非阻断：旧分页在途时新视图的一次更多点击被忽略

位置：WaterfallPage.vue:158/:179，真实点击仍被既有单飞守卫挡住。独立输出：

~~~text
CLICK_WHILE_OLD_PENDING={"version":2,"strict":"strict","page":1,"items":40,"pendingPage":2,"error":""} PAGE_REQUESTS=1
AFTER_OLD_RELEASE={"version":2,"strict":"strict","page":1,"items":40,"pendingPage":null,"error":""} PAGE_REQUESTS=1
CLICK_AFTER_RELEASE={"version":2,"strict":"strict","page":2,"items":45,"pendingPage":null,"error":""} PAGE_REQUESTS=2
~~~

**(a) 不升为当前阻断。**本席确认点击被忽略、释放后不会自动补发，不能把它写成已执行或自动排队。当前M2“更多”采用最多一个分页在途的入口策略；PF-080/G-CAND-118/119要求合法加载能力，未明确要求该按钮在忙碌期间另存并排队每次点击。锁正常释放后合法加载成立，没有错视图提交或持续读取失败。这与5.1在闲置状态正常操作仍409的情形不同。

G-CAND-121的页码草稿/目标自动完成、无须再次确认等强制行为，针对提交的页码目标；当前该输入面尚属M3，不能把当前更多按钮的忙碌期点击当已承诺的M3草稿目标。但M3一旦交付相关目标，必须落实其等待/取消/自动完成语义，不能继续以这份观察免验。

**(b) 不据此预建M3请求队列/额外目标状态。**没有现时义务依据时应按第4项克制扩边。也不能把真实存在的旧分页或点击称为“不存在”：本项不阻断源于当前忙碌期输入合同未锁为排队，不是用第4项给任何已知功能缺陷兜底。可继续保持观察，接入M3时针对真实目标核验。

### 5.3 两条观察的复跑命令原文

以下是本席实际执行的完整stdin命令。前段复现5.1，后段复现5.2；finally清临时库和浏览器，最后对5.1的真实409断言失败。没有调组件方法、改状态、修改JSON或改产品/测试文件。

~~~powershell
$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); @'
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { startWaterfallEnv, seedWaterfall } from './tests/e2e/fixtures/waterfall-env.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
const state=page=>page.evaluate(()=>{const v=document.querySelector('.waterfall-page').__vue__;return {version:v.wf.version,strict:v.wf.strict,page:v.page,items:v.items.length,pendingPage:v.pendingPage,error:v.refreshError};});
async function run(fn){const env=await startWaterfallEnv(),page=await browser.newPage();try{await seedWaterfall(env,{count:45});await page.goto(env.baseUrl);await page.waitForFunction(()=>document.querySelector('.waterfall-page')?.__vue__?.items.length===40);return await fn(page);}finally{await page.close();await env.close();}}
let afterRaceStatus;
try{
 await run(async page=>{
  let release,ready;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r);let calls=0,firstVersion;
  await page.route('**/api/waterfall/refresh',async route=>{
   const order=++calls,response=await route.fetch();
   if(order===1){firstVersion=(await response.json()).version;ready();await held;}
   await route.fulfill({response});
  });
  await page.getByTestId('filter-strict').click();await got;
  const second=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));
  await page.getByTestId('filter-lenient').click();const fresh=await (await second).json();
  await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,fresh.version);
  console.log('REFRESH_NEW_COMMITTED='+JSON.stringify(await state(page)));
  release();await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,firstVersion);
  console.log('REFRESH_OLD_ARRIVED='+JSON.stringify(await state(page)));
  const next=page.waitForResponse(r=>r.url().includes('/api/waterfall/page?'));
  await page.getByTestId('waterfall-load-more').click();afterRaceStatus=(await next).status();
  await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.pendingPage===null);
  console.log('LOAD_AFTER_REFRESH_RACE='+JSON.stringify({status:afterRaceStatus,...await state(page)})+' REFRESH_CALLS='+calls);
 });
 await run(async page=>{
  let release,ready;const held=new Promise(r=>release=r),got=new Promise(r=>ready=r);let requests=0;
  page.on('request',r=>{if(r.url().includes('/api/waterfall/page?'))requests++;});
  await page.route('**/api/waterfall/page?*',async route=>{const response=await route.fetch();ready();await held;await route.fulfill({response});});
  await page.getByTestId('waterfall-load-more').click();await got;
  const changed=page.waitForResponse(r=>r.url().endsWith('/api/waterfall/refresh'));await page.getByTestId('filter-strict').click();const fresh=await (await changed).json();await page.waitForFunction(v=>document.querySelector('.waterfall-page').__vue__.wf.version===v,fresh.version);
  await page.getByTestId('waterfall-load-more').click();
  console.log('CLICK_WHILE_OLD_PENDING='+JSON.stringify(await state(page))+' PAGE_REQUESTS='+requests);
  release();await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.pendingPage===null);
  console.log('AFTER_OLD_RELEASE='+JSON.stringify(await state(page))+' PAGE_REQUESTS='+requests);
  await page.unroute('**/api/waterfall/page?*');await page.getByTestId('waterfall-load-more').click();await page.waitForFunction(()=>document.querySelector('.waterfall-page').__vue__.items.length===45);
  console.log('CLICK_AFTER_RELEASE='+JSON.stringify(await state(page))+' PAGE_REQUESTS='+requests);
 });
}finally{await browser.close();}
assert.equal(afterRaceStatus,200,'最后筛选提交后，正常加载更多应能读取当前视图');
'@ | node --input-type=module
~~~

### 5.4 五项结论

| 项 | 本轮判定 |
|---|---|
| 1 功能完整 | **不成立**。M2S3-01直接修复成立，但M2S4-01破坏当前筛选后的正常加载更多。 |
| 2 模块化 | **成立（增量面）**。仅既有页面与测试尾部改变；依赖方向未变，代码扩展名体积0超限。 |
| 3 单一权威实现 | **成立（增量面）**。无后置清洗、覆写、旁路、新产品层或重复提交实现。 |
| 4 不造无消费判定 | **成立（本次整改面）**。去掉恒假项，单一ownerVersion判据有真实成功/失败交错消费者；不为M3预造队列。 |
| 5 修改空间/单一事实 | **成立（本次整改面）**。局部ownerVersion只记请求时事实，wf身份仍唯一写入，原四例逐字保留，无第二份状态/缓存。 |

## §6 I1—I4

| 项 | 判定 | 独立证据 |
|---|---|---|
| I1 改动完备性 | **成立（src/tests）** | 从本席r3日志恢复完整398文件清单并复算53d010…基线，实际差异只有§1两件，396件不变，无新增/删除。原四例6790 B前缀SHA逐字相等，非只信mtime。当前开审另保存398件SHA/大小/mtime供收尾比较。 |
| I2 红→绿 | **原阻断成立** | 本席r3真实旧页回滚红态与r5既有两例红态已重读；当前真实200旧成功、真实409旧失败均保持新版本且清锁，37例亲跑绿。结构“红”是r5的两恒假条件/契约证明；当前两项已删除，没有虚造行为红态。 |
| I3 消费端反证 | **原修复面成立，整体仍有阻断** | seekTo成功/失败与正常后续加载均验证；但本轮明确指定的refreshView消费链存在M2S4-01，不能据37绿判全部当前消费端成立。 |
| I4 增量资格 | **按当前派单成立** | 基线为本席上一轮FAIL/1；用户明确只判M2S3-01、观察项和新增问题，不扩大为25表全量。两件实际改动及全部指定观察纳入本报告；不以一审PASS充作本席基线。 |

## §7 gate亲跑原文

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17250.479
EXIT=0

$ node node_modules\@playwright\test\cli.js test tests/e2e/waterfall --output=D:/tmp/b05-sr4-pw
  ok  2 [chromium] › tests\e2e\waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料） (5.8s)
  ok 17 [chromium] › tests\e2e\waterfall\paging.spec.js:46:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位） (2.1s)
  ok 22 [chromium] › tests\e2e\waterfall\paging.spec.js:69:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (2.2s)
  ok 28 [chromium] › tests\e2e\waterfall\paging.spec.js:97:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (643ms)
  ok 31 [chromium] › tests\e2e\waterfall\paging.spec.js:137:1 › 121/122 旧视图在途页不得回滚新筛选（G-CAND-122） (1.9s)
  ok 36 [chromium] › tests\e2e\waterfall\paging.spec.js:178:1 › 121/122 旧视图在途页失败不写入新视图提示（G-CAND-122） (1.7s)
  37 passed (3.2m)
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05
PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs
PASS ZERO-READER keys=863

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
src/server/pinyin-table.json 266981
src/server/tag-cn.json 388749
ALL_COUNT=2
CODE_COUNT=0

$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132
~~~

四校验器分别执行并核exit=0。CODE_COUNT按钩子代码扩展名集合统计，两JSON为原登记数据，不是新生成代码规避大小上限。未改LIMIT或配置。

环境处理：只给本次CLI子进程补Node PATH、清代理变量并设置localhost/127.0.0.1 NO_PROXY。37条断言均ok后仍停在Windows WebServer收尾；停止该次日志标识的自启动WebServer进程51256后，CLI自行给出上述37 passed与exit0。3.2m包含收尾等待，未中断运行中的断言，未将打印ok等同命令完成。独立观察探针exit1与裸node --test的0fail分别记录，未混作同一结果。

## §8 自检

- 本轮仅新增本报告；未改产品、测试、方案、账目、既有报告、冻结原件或20KB阈值，未git commit/checkout/stash。
- 探针经stdin执行，临时数据库/浏览器资源在finally清理。指定Playwright输出落D:/tmp/b05-sr4-pw；proof.js仍按既定逻辑自动写artifacts/B03/screenshots，此为指定gate固有产物，非人工改写。未改其写出机制，也不承诺截图字节不变。
- 开审、收尾指纹均与整改r6 §4一致：FILE=398 BYTES=26348 SHA=4238a67ddc71cf98fce49766d4c33ee5f2656e25d0e5b6b3efef3136c7f00132。开审/收尾逐文件SHA、大小、mtime比较亲跑结果 checked=398、changes=[]、failures=[]，文件总数仍398，候选无暗改。
- M2S3-01功能/结构均逐项核到；M2R7-02与03分别给出原件范围判断与独立实测；原四例已逐字比较，尾部两例及全部gate均亲跑。
- 唯一阻断为M2S4-01（由M2R7-02升格），未把同一因果的版本回退与后续409拆成两条，不因措辞、历史行号或未清零partial另加阻断。
- **本轮FAIL/1，不构成M2收口。后续即使增量二审PASS，仍须按AGENTS.md §5补一次全量二审；全量PASS才算收口。**
