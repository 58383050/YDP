FINAL: FAIL/13

本轮仅审 M3 施工候选。33 文件审核前后字节及 SHA-256 完全一致，合计 **232356 B**；未修改候选、仓库或账目。以下结论不构成 M3 记账判定或出口结论。

**1. 候选复算表**

“前＝后”表示两次独立复算结果相同；全部符合派单清单。

| 文件 | 前＝后字节 | 前＝后 SHA-256 |
|---|---:|---|
| `src/server/db/migrations/013_port_observation.sql` | 1524 | `d99a39635880e3586fd32769ae8af18576c52f4228ad5d14c66bfc685f7e9db8` |
| `src/server/crawl/port-observer.js` | 11574 | `9b9ab83afb54cc0b7d0e7bd5bdfd26d2bdcbdd9d243c6655587ef6589f87b27f` |
| `src/server/crawl/port-observer-query.js` | 15968 | `fbee024e38ef426aa911482becbcf5ab8b97bb1afab094c027d12fb25f91633b` |
| `src/web/dashboard/labels.js` | 13499 | `b481216e0d1a7759d3b4349662cc797915a003ff0f5b0d46807a7beae6e2f3ae` |
| `src/web/shell/scroll-visibility.js` | 2596 | `dc1bcc90e7dd23914efdb41bf3e09912b1f4f88d0c6ab6e02f00f0946d9cea7a` |
| `src/web/dashboard/DashboardPage.vue` | 6483 | `2b16a95234e5c88b80c83b0463e1b2b5c2c52377fa3f122f259d69c70d36cac1` |
| `src/web/dashboard/DashboardTabs.vue` | 2742 | `239f9cd702770b1d057705b808690f669949553b10cc7af9b8768eb3ef156f68` |
| `src/web/dashboard/PortMonitorPage.vue` | 5242 | `96fb5d40ab9f951e200199aeaaa61ed7706f54b93efe7a11aa3c54709365c968` |
| `src/web/dashboard/PortCard.vue` | 10352 | `5f24e4e7610ab5c9236f3f2e2845f5894a77c34095e7e99c45077baab8321ec7` |
| `src/web/dashboard/PortCardStatus.vue` | 3453 | `b2c451832c2d7a0b2b46fe022035ae27288dbb4ccf63b5fe0db56a0e1543d1b2` |
| `src/web/dashboard/PortCardDetail.vue` | 5600 | `aefef1bccb508907c64b0e6d250318d03f68b6a41a055c487cd9c39eb78d09b8` |
| `src/web/dashboard/RuntimePage.vue` | 5907 | `4d373c38892772ec924dc98cfaa3790c4e06ef52f002c7d2caeade147173acae` |
| `src/server/crawl/repository.js` | 18679 | `24a6639e8f1fa0bc3f1c4a69210ccd8b8a9500c44a7a1d31d9e6e9e433c39205` |
| `src/server/crawl/routes.js` | 1995 | `b5b060772f91d8b99813c8dc311682fef87a5a3555433dd230d761d427a09bc5` |
| `src/server/crawl/rounds.js` | 3559 | `a21d1dd69c62ae19719bb19d419bc946b5c21ce1b9a6bd0d576acfaa42b47d62` |
| `src/server/main.js` | 19596 | `86e1e5c3b6cd3fd61a0491ee9044defa7e94b661fd5f2a5aa591e80dfc48731f` |
| `src/server/artist-panel/stream.js` | 2434 | `da6a5b45191d9f0377369ebb4ae9a7249321b53571855b04ef8616f7fbc17b0b` |
| `src/server/platform/cache-governor.js` | 5520 | `6dd7a414cdf4d17b02d9acaeb27d545e38bb420b65d43bc7ce5ff8d9fb48916a` |
| `src/server/platform/refresh.js` | 9298 | `13fc715afd3a56951b663d4c8108fa9d56d631882052c986fe57274d62301131` |
| `src/server/platform/works/backfill.js` | 6597 | `452ed8e76d9b1f97566960f31897ea6bf7c9e4f206c962cfc749a3a813648d18` |
| `src/web/shell/store.js` | 8129 | `9fa7378df5e6547aac3de03324e8398be4dd55a8c04ef735cd7b101533529223` |
| `src/web/shell/routes.js` | 2712 | `7144f64e7064bca2fbefbb7e9f43edc9e7273a3f510c2280c43699d59214b328` |
| `src/web/shell/AppBar.vue` | 1202 | `1e6c861d714ec6a314bd7ca5598aa003da8bb05b8e2a0b9b4c9ee42d405e0a6e` |
| `src/web/App.vue` | 4284 | `abe3d144a78a0c1e44ea8c10b56eb65b93a3d44aa1f5390fcd4f118b4909b1e5` |
| `src/web/main.js` | 3519 | `b7c5e153ab3fa23196c18ce0a4843deb8779cedb3d16b7d5ea790db216c8125e` |
| `tests/unit/crawl/port-observer-query.test.js` | 15101 | `3372230bb55345e9c2fa997dbfe3fdbc17ce8cb348f9f13c0dbedb668744c348` |
| `tests/unit/crawl/port-observer.test.js` | 7459 | `d88816036253223aa28c84c815b98f60a8a2e68d587ccdc454891bc08a8cf6b5` |
| `tests/unit/web/store.test.js` | 2706 | `f7e8d84d140c2c1603f162ae53bfc5ab6dac8f8c97443c0ffe1184a5e2f24fd7` |
| `tests/integration/crawl/port-observer.test.js` | 9351 | `416840d3609065a4d4d6bbe697eb9d51058dba92e5c20b7406891a7979252d0f` |
| `tests/integration/crawl/dashboard-routes.test.js` | 4785 | `234faa5f2e196f0f87664c88f99786d09dea775241ba9c830277abb620b61227` |
| `tests/e2e/dashboard/dashboard-shell.spec.js` | 7332 | `4476380a85db9f82bdc51fdab04a073bacf642f81378ed919005fe96833265ec` |
| `tests/e2e/dashboard/port-monitor.spec.js` | 9917 | `0fe4513736d907c903f947528e5e4912ac920c8c809397fe2109dcb939e1f034` |
| `tests/e2e/dashboard/runtime-page.spec.js` | 3241 | `eaa3545c9205205901487073815131afae2b35671c850e5a992f5bfbb8c91137` |

```text
BEFORE FILES=33 BYTES=232356 MISMATCH=0
AFTER  FILES=33 BYTES=232356 MISMATCH=0
```

**2. 阻断项**

下文反例 A—D 均通过标准输入执行，不生成脚本文件。

**M3-SR-E01 — 429 恢复历史串到其他端口**

- **seq：234，连带 215、241。**
- 原件义务：本口主卡依据本次 429 的可信恢复、切换证据呈现，不得借用其他端口事实。
- 位置：`src/server/crawl/port-observer-query.js:269` 每卡传入 `allRows`；`:193` 的 `deriveLast429()` 没有目标端口过滤；`src/web/dashboard/PortCard.vue:65` 直接展示。
- 反例 A/R1：7911 出现 429 后恢复，**没有任何事件的 7912 也获得相同恢复历史**。
- 违反最高要求 **1**。

**M3-SR-E02 — pending 被当成已证实的网络与访问结果**

- **seq：226、227、228。**
- 原件义务：节点连通、Pixiv 可用性分别依据已有可信结果；无法验证时显示未知或检查中。
- 位置：`src/server/crawl/port-observer-query.js:160`—`:168`。
- 反例 A/R2：唯一记录为 `pending`，实际输出 `nodeState:"reachable", pixivState:"error"`。请求尚未完成，两个结论均无结果证据。
- 违反最高要求 **1**。

**M3-SR-E03 — 查询截断被当成完整统计及完整事件列表**

- **seq：134、215、220、221、233。**
- 原件义务：主卡最近五分钟、详情本次运行累计必须可信；已记录且可读取的本运行事件应可完整查看。
- 位置：`src/server/crawl/port-observer.js:192`—`:193` 全局只取 5000 行；这些行直接进入统计。`port-observer-query.js:223`—`:225` 又把每口详情截成 200 条，没有续取入口。
- 反例 A/R3：真实库及窗口均有 **5001** 次请求，窗口 `covered=true`，运行累计和窗口均输出 **5000**，详情只有 **200** 条。
- 违反最高要求 **1**。

**M3-SR-E04 — 恢复后再次异常不会重新告警**

- **seq：229、230。**
- 原件义务：“如果再次确认异常则真实状态优先。”
- 位置：`src/server/crawl/port-observer-query.js:142`—`:154` 仅记录第一次 `abnormalAt/recoveredAt`；`PortCard.vue:164`—`:168` 据此隐藏告警。
- 反例 A/R4：启动时间为 `1000、2000、4000、6000、6100`，末次间隔再次违反 1.8 秒规则，仍输出 `recovered:true, cleared:true`，当前异常被旧恢复状态遮住。
- 违反最高要求 **1**。

**M3-SR-E05 — 缓存未加载、读取失败、缺失均显示 0**

- **seq：134、263、268。**
- 原件义务：“无证据、已过期或未加载时……未知/不可用……不把缺失当0或正常”。
- 位置：`src/web/dashboard/RuntimePage.vue:78`—`:80` 初始化为 0；`:111` 将缺失响应回退为 0；`:114`—`:116` 失败后仍保留这些值；模板 `:38`—`:40` 直接显示。
- 反例 B/R7：未加载、GET 失败、`cache.response=null` 三种情况都得到 `{entries:0,unreadable:0}`。
- 违反最高要求 **1**。

**M3-SR-E06 — 请求类型没有在主卡首层显示**

- **seq：215。**
- 原件义务：每口卡片直接显示“HTTP状态分类……、请求类型、最近错误简述和冷却剩余时间”。
- 位置：`src/web/dashboard/PortCard.vue:9`—`:80` 首层无请求类型；唯一呈现在 `PortCardDetail.vue:42`、`:108`—`:110`，需要先展开。
- 反例 B/R9 输出首层请求类型引用数 **0**；现有 `port-monitor.spec.js:57`—`:72` 未断言这一字段。
- 违反最高要求 **1**。

**M3-SR-E07 — 当前可信状态没有最后可靠观测时间**

- **seq：219、227。**
- 原件义务：显示最后更新时间；两项独立网络状态应有最后可靠观测时间。
- 位置：`src/web/dashboard/PortCard.vue:74` 的唯一更新时间元素受 `v-if="staleVisible"` 限制；`PortCardStatus.vue:7`—`:23` 没有时间字段。
- 反例 B/R10 输出该条件元素；`stale=false` 时它不渲染，当前状态没有对应时间。
- 违反最高要求 **1**。

**M3-SR-E08 — 历史节点过期分支不可达**

- **seq：235。**
- 原件涉及当前可信、最后可信并标过期、未知节点的呈现。
- 位置：`src/server/crawl/port-observer-query.js:248`—`:249` 只从 `scoped` 取节点；`:263` 却判断 `latestNodeRef != null && scoped.length === 0`。两个条件无法同时成立。`PortCardStatus.vue:63` 的过期节点分支因此不可达。
- 反例 A/R5：提供历史可信节点 B，实际得到 `stale:true,nodeRef:null,nodeStale:false`。
- 本项按明确存在的**不可达分支**判阻断，不把原件允许的“当前节点未知”另判为错误。违反最高要求 **4**。

**M3-SR-E09 — S04 固定文案旁落，P6 不成立**

- **对应面：seq 235／239 的端口信息、1092 的入口；必判点 P6。**
- 用户本轮明确要求 `labels.js` 是 S04 用词唯一出处。
- 位置：`src/web/dashboard/PortCardStatus.vue:66` 内联 `'未知（未核验）'`；`src/web/shell/AppBar.vue:11` 内联“仪表盘”。前者在无出口事实时真实执行。
- 反例 B/R8 实际输出 `"未知（未核验）"`；`labels.js` 没有该文案。
- 违反本轮 P6 及最高要求 **5**。

**M3-SR-E10 — UI 义务段缺少实质 e2e 断言**

- **seq：重点涉及 218、219、222、224、225、226—230、233—237、246、251、274、277。**
- 本轮 P1 要求 UI 显隐、布局、交互、文案具有 e2e 实跑证据；后端 unit 不能替代这些 UI 段。
- 反例 D：三个指定 spec 实际为 **19 例（6／9／4）**；过期、更新时间、频率异常及恢复、429 恢复、切换状态的相关元素引用均为 **0**。
- 具体缺口：`port-monitor.spec.js:134`—`:140` 所谓倒序只检查两个时间字符串非空；`:74`—`:85` 三态测试允许任一形态通过；`dashboard-shell.spec.js:42`—`:60` 只测 ports/runtime 切换，没有四页及关闭重开；`:112`—`:132` 只比较亮色 tokens，没有暗色同步、冻结原件比对。
- 违反最高要求 **1**。本项来自现有断言缺段，**不把本轮 EPERM 环境故障另计为产品缺陷**。

**M3-SR-E11 — 无效地址、私网地址被登记为已验证公网出口**

- **seq：239。**
- 原件义务：取得可验证的真实出口公网 IP；观测不足须待确认并暂停相关请求。
- 位置：`src/server/crawl/port-observer.js:140`—`:142` 只检查四段数字形状；`:173`—`:174` 随即登记并写 `verified=1`。
- 反例 C/R11：`999.999.999.999`、`10.0.0.1` 均输出 `registered:true`，视图显示 `isolation:"unique"`。
- 违反最高要求 **1**。这是既有出口回显解析职责内的实际漏判。

**M3-SR-E12 — 节点互异义务没有落地，未知节点仍可通过资格**

- **seq：239。**
- 原件分别要求“不得共享同一个上游节点”及“不得共享同一个真实出口公网IP”；节点数／可验证 IP 不足须待确认并暂停。
- 位置：`src/server/crawl/port-observer.js:13` 明确没有节点事实源，`:146`—`:176` 只比较 IP。生产资格链 `main.js:335`—`:343` → `platform/port-qualification.js:82`—`:92` 也没有节点互异证据。
- 反例 C/R14：不同 IP 登记后，两口 `nodeRef:null`；只提供现有六项资格事实，两口均输出 `qualified:true,failedItems:[]`。未知节点身份没有阻止资格通过。
- IP 不同不能证明节点不同。违反最高要求 **1**。

**M3-SR-E13 — HTTP 503 被计入并显示为 4xx**

- **seq：215、220、241。**
- 原件义务：HTTP 分类及成功／失败统计须来源可信、口径一致。
- 位置：`src/server/crawl/port-observer.js:109` 将全部 `status>=400` 映射为 `4xx`；`labels.js:136` 显示“失败（4xx）”。
- 反例 C/R12：真实记录器完成 `status:503` 后，落库为 `outcome:"4xx",status:503`。
- 违反最高要求 **1**。

以下为上述反例的复跑命令及实际输出。

**反例 A：真内存数据库及聚合函数**

```powershell
@'
import {openDatabase,migrate} from './src/server/db.js';
import {createCrawlRepository} from './src/server/crawl/repository.js';
import {createPortPool} from './src/server/platform/port-pool.js';
import {createPortObserver} from './src/server/crawl/port-observer.js';
import {deriveStates,deriveFrequency,buildPortView}
  from './src/server/crawl/port-observer-query.js';

const req=(port,ts,outcome,detail={}) =>
  ({port,ts,kind:'request',outcome,status:outcome==='ok'?200:null,detail});
const fresh=()=>{
  const db=openDatabase(':memory:'); migrate(db);
  return {db,repository:createCrawlRepository(db),pool:createPortPool()};
};

{
  const f=fresh();
  const ob=createPortObserver({...f,clock:()=>1000,runStart:0,candidates:[7911,7912]});
  ob.record({...req(7911,100,'429'),status:429});
  ob.record(req(7911,200,'ok'));
  console.log('R1',JSON.stringify(ob.portsView().pixiv.map(
    v=>({port:v.port,last429:v.last429,events:v.events.length}))));
  f.db.close();
}
console.log('R2',JSON.stringify(
  deriveStates([req(7911,900,'pending')],{runStart:0})));
{
  const f=fresh();
  const ob=createPortObserver({...f,clock:()=>301000,runStart:0,candidates:[7911]});
  for(let i=1;i<=5001;i++)
    f.repository.appendPortObservation(
      req(7911,i<=2?1000:1000+(i-2)*59,'ok'));
  const v=ob.portsView().pixiv[0];
  console.log('R3',JSON.stringify({
    stored:f.db.prepare('SELECT count(*) n FROM port_observation').get().n,
    actualWindow:f.db.prepare(
      'SELECT count(*) n FROM port_observation WHERE ts>=1000').get().n,
    covered:v.window.covered,
    runtime:ob.runtimeView().requests.ok,
    portRun:v.run.ok,portWindow:v.window.ok,detailEvents:v.events.length
  }));
  f.db.close();
}
console.log('R4',JSON.stringify(deriveFrequency(
  [1000,2000,4000,6000,6100].map(ts=>req(7911,ts,'ok',{batchCount:150})),
  {runStart:0,hasActiveWork:true})));
const history=[{...req(7911,10,'ok'),node_ref:'safe-node-B'}];
const v=buildPortView({
  port:7911,rows:history,allRows:history,runStart:100,now:200,
  exit:null,conflict:null,isolation:'unknown',hasActiveWork:false
});
console.log('R5',JSON.stringify({
  stale:v.stale,nodeRef:v.nodeRef,nodeStale:v.nodeStale
}));
'@ | node --input-type=module -
```

```text
R1 [{"port":7911,"last429":{"at":100,"recovered":true,"switchResult":"none"},"events":2},{"port":7912,"last429":{"at":100,"recovered":true,"switchResult":"none"},"events":0}]
R2 {"nodeState":"reachable","pixivState":"error"}
R3 {"stored":5001,"actualWindow":5001,"covered":true,"runtime":5000,"portRun":5000,"portWindow":5000,"detailEvents":200}
R4 {"abnormal":true,"recovered":true,"cleared":true}
R5 {"stale":true,"nodeRef":null,"nodeStale":false}
```

**反例 B：执行当前 Vue 组件的真实 data／methods／computed**

```powershell
@'
import fs from 'node:fs';
import * as labels from './src/web/dashboard/labels.js';

function component(file) {
  const body=fs.readFileSync(file,'utf8')
    .match(/<script>([\s\S]*?)<\/script>/)[1]
    .replace(/import[\s\S]*?from\s*['"][^'"]+['"];\s*/g,'')
    .replace('export default','return');
  return new Function(...Object.keys(labels),'onCrawlChanged',body)(
    ...Object.values(labels),()=>()=>{});
}
const c=component('src/web/dashboard/RuntimePage.vue'),state=c.data();
const snapshot=()=>JSON.stringify({cache:state.cacheResponse,loaded:state.loaded});
console.log('R7-before',snapshot());
globalThis.fetch=()=>Promise.reject(new Error('offline'));
await c.methods.load.call(state);
console.log('R7-after',snapshot());
globalThis.fetch=()=>Promise.resolve({
  ok:true,json:()=>Promise.resolve({requests:{},scheduling:{},cache:{response:null}})
});
await c.methods.load.call(state);
console.log('R7-null',JSON.stringify({cache:state.cacheResponse}));

const status=component('src/web/dashboard/PortCardStatus.vue');
console.log('R8-inline',JSON.stringify(
  status.computed.exitText.call({view:{exit:null}})));
const pc=fs.readFileSync('src/web/dashboard/PortCard.vue','utf8');
const first=pc.slice(0,pc.indexOf('<PortCardDetail'));
console.log('R9-mainReqKindTokens',
  (first.match(/reqKind|requestType|requestKind/g)||[]).length);
console.log('R10-update',
  pc.split('\n').find(x=>x.includes('port-card-last-update')).trim());
'@ | node --input-type=module -
```

```text
R7-before {"cache":{"entries":0,"unreadable":0},"loaded":false}
R7-after {"cache":{"entries":0,"unreadable":0},"loaded":true}
R7-null {"cache":{"entries":0,"unreadable":0}}
R8-inline "未知（未核验）"
R9-mainReqKindTokens 0
R10-update <div v-if="staleVisible" class="pc__line pcs-muted" data-testid="port-card-last-update">
```

**反例 C：登记、HTTP 分类及节点资格边界**

出口回显使用注入数据，不访问外网；账号名为测试值。

```powershell
@'
import {openDatabase,migrate} from './src/server/db.js';
import {createCrawlRepository} from './src/server/crawl/repository.js';
import {createPortPool} from './src/server/platform/port-pool.js';
import {createPortObserver} from './src/server/crawl/port-observer.js';

function setup(candidates,bodies) {
  const db=openDatabase(':memory:');migrate(db);
  const repository=createCrawlRepository(db),pool=createPortPool();
  const ob=createPortObserver({
    repository,pool,candidates,runStart:0,clock:()=>1000,echoUrl:'unused',
    probe:async(_u,o)=>({ok:true,status:200,body:bodies[o.egress.port]})
  });
  return {db,repository,pool,ob};
}
{
  const f=setup([7911,7912,7913],{
    7911:'999.999.999.999',7912:'10.0.0.1',7913:'203.0.113.3'
  });
  console.log('R11-registration',JSON.stringify(await f.ob.observeExits()));
  console.log('R11-facts',JSON.stringify(f.ob.portsView().pixiv.map(
    v=>({port:v.port,exit:v.exit,nodeRef:v.nodeRef,isolation:v.isolation}))));
  const rec=f.ob.taskRecorder({kind:'ajax',category:'catalog'});
  rec.done(rec.attempt(7913),{status:503});
  console.log('R12-status',JSON.stringify(
    f.repository.listPortObservations({port:7913}).map(
      r=>({kind:r.kind,outcome:r.outcome,status:r.status}))));
  f.db.close();
}
{
  const f=setup([7911,7912],{7911:'1.1.1.1',7912:'8.8.8.8'});
  await f.ob.observeExits();
  console.log('R14',JSON.stringify(f.ob.portsView().pixiv.map(v=>({
    port:v.port,nodeRef:v.nodeRef,
    qualification:f.pool.setQualification(v.port,{
      listener:true,cookieAccountUid:'test-account',resourceAccess:true,
      exitHealth:true,isolation:true,cooldownClear:true
    })
  }))));
  f.db.close();
}
'@ | node --input-type=module -
```

```text
R11-registration [{"port":7911,"registered":true,"ip":"999.999.999.999"},{"port":7912,"registered":true,"ip":"10.0.0.1"},{"port":7913,"registered":true,"ip":"203.0.113.3"}]
R11-facts [{"port":7911,"exit":{"ip":"999.999.999.999","at":1000},"nodeRef":null,"isolation":"unique"},{"port":7912,"exit":{"ip":"10.0.0.1","at":1000},"nodeRef":null,"isolation":"unique"},{"port":7913,"exit":{"ip":"203.0.113.3","at":1000},"nodeRef":null,"isolation":"unique"}]
R12-status [{"kind":"request","outcome":"4xx","status":503},{"kind":"exit-check","outcome":"ok","status":null}]
R14 [{"port":7911,"nodeRef":null,"qualification":{"qualified":true,"failedItems":[]}},{"port":7912,"nodeRef":null,"qualification":{"qualified":true,"failedItems":[]}}]
```

**反例 D：现有 UI 断言覆盖扫描**

```powershell
@'
from pathlib import Path
import re
files=[Path('tests/e2e/dashboard')/n for n in [
 'dashboard-shell.spec.js','port-monitor.spec.js','runtime-page.spec.js']]
for p in files:
 s=p.read_text(encoding='utf-8-sig')
 print(p.name,'tests='+str(len(re.findall(r'(?m)^test\(',s))))
for key in ['port-card-stale','port-card-last-update','port-card-frequency',
 'port-card-frequency-recovered','port-card-last-429','port-card-switch']:
 print(key,'references='+str(sum(
  p.read_text(encoding='utf-8-sig').count(key) for p in files)))
'@ | python -B -X utf8 -
```

```text
dashboard-shell.spec.js tests=6
port-monitor.spec.js tests=9
runtime-page.spec.js tests=4
port-card-stale references=0
port-card-last-update references=0
port-card-frequency references=0
port-card-frequency-recovered references=0
port-card-last-429 references=0
port-card-switch references=0
```

**3. 非阻断观察及运行边界**

**M3-SR-O01 — 本轮完整测试受到只读环境限制。**

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"

tests 709
pass 356
fail 352
skipped 1
ERROR_CODES {"EPERM":352}
```

352 项失败均出现临时目录写入 `EPERM`，不能据此认定 352 个产品错误，也不能宣称全套测试绿。

可在当前环境直接运行的 M3 测试：

```text
node --test tests/unit/crawl/port-observer-query.test.js tests/unit/crawl/port-observer.test.js tests/unit/web/store.test.js tests/integration/crawl/dashboard-routes.test.js

tests 24
pass 24
fail 0
```

另将 `tests/integration/crawl/port-observer.test.js:68` 的临时磁盘数据库 setup **仅在内存执行文本中**替换为 `openDatabase(':memory:')`，保留原有真实 HTTP 代理及全部断言，得到 **4 pass／0 fail**。这证明登记①②③及该集成样本可运行，不等同原文件原样运行通过。

Playwright 已尝试把数据及结果目录放到 `D:/tmp/`，仍在启动阶段失败：

```text
EPERM: mkdir 'D:\tmp\r275-m3-sr-data'
EPERM: mkdir 'D:\tmp\r275-m3-sr-playwright-results'
```

本轮浏览器用例未实际执行，未生成新截图。

**M3-SR-O02 — 四支结构校验器及需求包校验通过。**

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B04
PASS ZERO-READER keys=788
PASS_PACKAGE_CHECKS_ONLY
```

这些结果不替代上述功能反例。

**M3-SR-O03 — seq 定位及用例数量说明。**

验收 CSV 首列实际为 `G-CAND-ID`，没有数值 seq。本轮经 `ledger/rules.jsonl` 的 `seq → file/index/id` 定位，逐条回 `02_现行规则原件_已修正` 比对，56 条原件记录均匹配。三个指定 spec 当前是 **19 例**，不是派单所述 18 例。

**M3-SR-O04 — P2／P3／P4／P5 的承重链存在。**

- **排序唯一：**`port-observer.js:228`—`:229` 服务端排序；`PortMonitorPage.vue:92`—`:94` 直接接收，没有组件重排。状态变动后的浏览器位置断言尚缺。
- **事件链：**refresh/backfill → observer `:43`—`:67` → `main.js:72,247` → `stream.js:33`—`:35` → SSE 路由 → `web/main.js:43,49` → `store.js:155`—`:163` → `PortMonitorPage.vue:70`、`RuntimePage.vue:88`。真实本地 HTTP SSE 取证收到：

  ```text
  SSE status=200
  event: crawl-changed
  data: {"kind":"port-observation","port":7911}
  ```

- **登记调用：**`main.js:339`—`:343` 生产调用 `observeExits()`；成功、冲突、观测失败三个分支均有承重实现。E11／E12 是该链的义务缺口，不是“仅测试调用”。
- **缓存 stats：**`main.js:249` → `port-observer.js:242` → query `:292` → `RuntimePage.vue:111,39`—`:40`，存在生产读者，不能按零读者阻断。

**M3-SR-O05 — P7／P9 成立。**

```text
Get-ChildItem src,tests -Recurse -File |
  Where-Object { $_.Length -gt 20000 }

count=0
最大文件：src/server/main.js 19596 B
```

`main.js` 为 356 行正常分层代码，未见压缩或生成绕过体积限制的迹象；钩子仍为 `LIMIT=20000`。

`013_port_observation.sql:13`—`:25` 独立建表、建索引。010 工作树与 HEAD 字节一致：

```text
010_BYTES_EQUAL=True
SHA256=b7afe1e6ea08fabfc79e4345e17ea2fa265cee3cc10266c7c45b32677282462c
git diff --exit-code HEAD -- src/server/db/migrations/010_crawl.sql
exit=0，无输出
```

**M3-SR-O06 — 叠加回归尚有待浏览器核实的滚动时序。**

`DashboardPage.vue:91` 在 `$nextTick` 恢复滚动，而端口卡由 `PortMonitorPage.vue:68` 异步加载。关闭重开时，空内容阶段是否先把旧位置钳制为 0，本轮无法浏览器确认；不把推测列为额外代码阻断。现有 274／277 证据不足已计入 E10。

seq 243 在 `m3-report.md:88,167` 明确未交付、归 M5；本轮仅登记该归属，不以它单独增加阻断，不要求改账。

**4. 56 条 seq 逐条核销**

缩写：

- `PO/POQ/REPO`＝`src/server/crawl/port-observer.js`／`port-observer-query.js`／`repository.js`
- `DP/PM/PC/PCS/PD/RT/LAB`＝`src/web/dashboard/` 下对应组件及 `labels.js`
- `DS/PE/RE`＝`tests/e2e/dashboard/` 下 shell／port-monitor／runtime 三份 spec

表中“代码成立／已有断言”不代表本轮浏览器复验通过；本轮 e2e 运行边界见 O01。

| seq | 义务段 | 证据是否成立 | 依据 |
|---:|---|---|---|
| 134 | 真实请求、调度、缓存监控；请求数不等于作品数 | 不完整 | RT:10；请求口径已有 RE:14 断言；统计截断 E03、缺失为0 E05 |
| 212 | 默认优先真实端口监控；只读、抓取下载分离 | 部分成立 | DP:19；DS:26；两 GET 只读集成通过；UI 状态真实性受 E01/E02 影响 |
| 213 | 八候选口优先、状态真实、其他出口另组 | 部分成立 | PM:14,25；PE:13,153；未构造全部状态样本 |
| 214 | 独立卡片、宽屏两列、过窄单列 | 代码及已有布局断言成立 | PM:119—127；PE:13—41 |
| 215 | 首层完整可信字段、类型及 HTTP 分类 | 不成立 | E03/E06/E13；PC:32；PO:109 |
| 216 | 服务端唯一固定排序，状态变化不移位 | 代码成立；动态 UI 证据不足 | PO:228—229；PM:92—94；PE:13 仅初始顺序 |
| 217 | 同卡原位展开折叠，不触发后台动作 | 主要交互已有断言 | PC:15,80；PE:88—106；未监听网络验证负向 |
| 218 | 可见被动重取、不可见暂停、返回取最新 | 链路成立；UI 证据不足 | O04；PM:67—99；无对应 SSE/visibility e2e |
| 219 | 最近可信值、更新时间、过期提示 | 不成立 | E07；PC:74；过期 UI 样本亦缺 |
| 220 | 主卡五分钟、详情本运行，统计可信 | 不成立 | POQ:38,67；E03/E13；PE:71,129 只验口径文字 |
| 221 | 本运行全部可读事件、内部滚动、筛选 | 不成立 | POQ:223 截200条，E03；PD:102；PE:123 未证明完整性 |
| 222 | 429 真实阶段、节点及事件历史 | 部分成立 | PC:60—70；PD:33；阶段 UI 样本缺，E10 |
| 223 | 同时最多展开两张 | 代码及已有交互断言成立 | `store.js:142—150`；PE:88—106；store 单测通过 |
| 224 | 以真实观测判断新鲜度，不设统一超时 | 部分成立 | POQ:28,253；未设统一超时；无过期 UI 样本 |
| 225 | 原位自然下移，不主动滚动或改焦点 | 结构成立；交互证据不足 | PC:80；PE:88 未比较滚动、焦点及后卡位置 |
| 226 | 可信连接状态、确证频率异常、无复杂诊断 | 不成立 | E02/E04；POQ:137,160 |
| 227 | 节点/Pixiv 独立状态及可靠观测时间 | 不成立 | E02/E07；PCS:8；PE:65 仅非空 |
| 228 | 紧凑双事实短句，未知不代在线 | 不成立 | LAB:48、PCS:9 有组合实现；pending 假状态见 E02 |
| 229 | 仅受影响口提示确证异常，无新增总数通知 | 不完整 | PC:20,164；恢复后再异常被遗漏，E04；无状态 e2e |
| 230 | 确证恢复、下次正常结果清标、再异常优先 | 不成立 | POQ:142—154；反例 A/R4 |
| 231 | 第三张收起最早者，不丢记录不停止后台 | 主要交互成立 | `store.js:142—150`；PE:88—106；store 单测通过 |
| 232 | 可证零窗口显示0，未知不装0，网络独立 | 部分成立 | POQ:38—53；PC:38—44；PE:74 为任选形态，未分别构造三态 |
| 233 | 可读事件倒序、最新在顶、可筛选 | 不完整 | REPO:307 倒序成立；详情截断 E03；PE:134 未比较时间顺序 |
| 234 | 本口429恢复及切换结果四态真实 | 不成立 | POQ:269；反例 A/R1；无对应 UI 状态样本 |
| 235 | 当前/最后可信/未知安全节点标识 | 不完整 | PCS:61；未知态 PE:68；不可达分支 E08、固定文案 E09 |
| 236 | 路由生效、节点请求验证、访问恢复分开 | 部分成立 | POQ:102；PC:181；L级单测通过；真实节点验证及 UI 转换证据不足 |
| 237 | 最后可信切换结果作摘要，早先失败进历史 | 证据不足 | POQ:102；PC:181；没有连续节点失败→成功的完整 UI 断言 |
| 238 | 不新增诊断复制按钮或专用入口 | 负向实现及已有断言成立 | PC 无动作入口；PE:162—172 明确负向断言 |
| 239 | 公网IP与节点互异、三分支登记及不足暂停 | 不成立 | 三分支内存适配测试4/4；E11/E12 |
| 240 | 八口固定序、宽屏两列四行 | 代码及已有断言成立 | PO:228；PM:119；PE:13—41 |
| 241 | 网络/请求/错误恢复三分区、事实真实 | 分区成立，内容不完整 | PC:25—77；PE:57；E01/E02/E13 |
| 242 | 其他真实出口分组默认展开、不造卡 | 部分成立 | PM:25—40；PE:153 仅空分组，没有真实有卡样本 |
| 243 | 当前可信批次的去重成果总览 | 未交付，有 M5 归属 | `m3-report.md:88,167`；DP:19—25 无成果本体；不据此另加阻断 |
| 245 | 优先两列、真正过窄单列、不裁剪缩字 | 部分成立 | PM:114—127；PE:32—40 验单列，未验内容溢出与完整性 |
| 246 | 一行错误摘要、展开完整安全记录 | 部分成立 | PO:96—115 脱敏单测通过；PC:261；PE:162 未实测长摘要截断/展开 |
| 247 | 无其他端口时一行紧凑空态、不造假卡 | 代码及已有断言成立 | PM:25—40；PE:153—159 |
| 251 | 沿原瀑布流视觉、明暗同步、可读焦点 | 证据不足 | DP:71；DS:112—132 只验亮色 tokens 一致；E10 |
| 252 | 无独立大标题、副说明、预览徽标 | 显式负向断言存在 | DP:13—26；DS:87—92；不是仅靠缺省 |
| 254 | 页签留内容区，不迁全局顶栏 | 代码及已有负向断言成立 | DP:14；`AppBar.vue:2—12`；DS:93—100 |
| 255 | 无底部整行展开按钮；标题展开、上限两张 | 主要交互已有断言 | PC:10—23；PE:88—106 |
| 258 | 不新增手动重试 UI／流程 | 显式负向证据存在，页面覆盖有限 | DS:101—104；RE:44—50；两GET只读集成通过 |
| 263 | 可信缓存健康，缺失/未加载不装0，无管理动作 | 不成立 | stats 生产读者见 O04；RT:78,111,114；E05 |
| 268 | 后台健康归运行状态独立页；未知不作0 | 不完整 | RT:9—42、RE:34 归属成立；E05 |
| 269 | 四正式名称与内容对应 | 名称成立，后续内容有归属 | LAB:7—12；DS:16—24；成果本体归 M5 |
| 270 | 四页固定从左至右顺序 | 代码及已有断言成立 | LAB:7—12；`DashboardTabs.vue:14`；DS:23 |
| 271 | S04 内容区顶部紧凑横向页签 | 代码成立；布局断言不足 | DP:14—15；`DashboardTabs.vue:57—63`；DS:16 只验名称/可见性 |
| 273 | 跨内页保留展开身份，上限仍为两张 | 代码及已有断言成立 | `store.js:142—150`；PM:63；PE:109—121 |
| 274 | 四内页分别保存恢复滚动、不串用 | 部分成立 | DP:101—114；store 单测通过；DS:42—60 只测两页 |
| 275 | 下滑隐藏、上滑重现、页顶可见 | 常规方向代码及部分断言成立 | `scroll-visibility.js:15—25`；DS:62—85；缺返回页顶等断言 |
| 276 | 普通关闭重开归位端口监控 | 代码及已有默认页断言成立 | DP:39—56,86—91；DS:26—40 |
| 277 | 同会话关闭重开保留展开及浏览上下文 | 证据不足 | DP:86—95；无关闭重开上下文 e2e；滚动时序见 O06 |
| 434 | 独立边框、卡间距、原位交互 | 代码及已有断言成立 | PC:195—203；PM:119；PE:44—54,88—106 |
| 1092 | 独立仪表盘及专属入口 | 调用链成立；文案唯一未满足 | `AppBar.vue:11,23` → `shell/routes.js:13` → `App.vue:12`；E09 |
| 1100 | 无每日/手动新轮，仅启动触发 | 本轮可定位的负向与启动链成立 | `main.js:328—344`；`rounds.js:23`；DS:105—109 |
| 1102 | 无独立来源覆盖统计导航页 | 负向实现及已有断言成立 | `shell/routes.js:7—28`；`AppBar.vue:2—12`；DS:107 |
| 1108 | 无独立队列导航，状态并入S04 | 导航归属成立 | `shell/routes.js:16—17`；DP:25；DS:109；M4任务内部未纳入本轮 |

**5. 五项逐条表态**

| 最高要求 | 本轮判断 |
|---|---|
| 1. 功能完整 | **不成立**。存在已复跑的事实归属、状态、统计、恢复、字段与资格缺口，且 UI 证据未覆盖全部义务段。 |
| 2. 模块化 | 本轮未发现阻断：领域可独立测试，`src/tests >20000 B count=0`，未见压缩绕限。 |
| 3. 禁止补丁套补丁 | 本轮未发现阻断：013 独立迁移，010 与 HEAD 字节一致；未见新增覆写或旁路链。 |
| 4. 禁止不存在的判定／校验 | **不成立**。`nodeStale` 及其消费分支不可达，见 E08。 |
| 5. 良好修改空间、同一事实单处表示 | **未完全成立**。S04 固定文案未统一落在指定权威文件，见 E09。 |