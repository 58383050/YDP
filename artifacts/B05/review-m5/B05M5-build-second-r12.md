B05M5_BUILD_REVIEW_SECOND: FAIL 4

## 逐项判定

### A／B（回归通过）

仓根执行 `node artifacts/B05/m5/build/probe-r28b-r11behavior.mjs`，退出 0。沿用 r11 的原输入。探针的 `version:"r11"` 是写死的输出标签，实际装入仓根现字节。A 的旧会话取 r16，B 的旧会话取 r17。

- A：旧 `fetchRound:[1,2], applies:3, notice:[], cursor:"0", assertion:"FAIL"` → 现 `fetchRound:[1], applies:2, notice:[], cursor:"0", assertion:"PASS"`。若撤下新增的「后轮不取」断言，旧输出也满足 `notice=[]` 和游标 0，见后面的删除自检。
- B：旧 `since:[[1,0,20]], cursor:"20", unread:[21,22,23,24,25]` → 现 `since:[[1,0,20],[1,20,20]], cursor:"25", unread:[]`，`delivered` 从 1—20 变为 1—25。

### O-1（闭合）

`node artifacts/B05/m5/build/probe-r26a-o1.mjs` 退出 0。改前装配取送审旧字节，改后读仓根源。实得 `SUMMARY {"externalEqualAll":true,"signals":{"cold":[1,1],"no-cursor":[1,1],"known-real":[0,0],"empty":[2,1]}}`。恢复旧项的空首屏多出一次空订阅，读取、通知和游标都相同。产品 `selectionKnown` 已删除。测试夹具残留另判。

### O-5（阻断，原反例仍成立）

同一 `probe-r28b-r11behavior.mjs` 的 `known-real`，起始路由为审核台，选择在瀑布流挂载之前已就绪。旧装配返回 `baseline.since:[], after.since:[[1,0,20]], after.round:[1]`。现装配返回 `baseline.since:[[1,0,20]], after.since:[[1,0,20],[1,1,20]], after.round:[1]`。两次最终均为 `notice:[1], cursor:"1"`。请求序列仍由 2 次变 3 次，r26a 删除冗余项后这个差异仍可复现。最高要求 1，本轮原对照的行为保持条件。


### C（按权威原文闭合，撤销 r11 的跨会话合计一次判据）

**没有**跨两个应用会话合计一次的原文。我同意一审的越界判断，并撤销 r11 对这个总数的要求。逐句口径：

- [m5-plan.md:686](../m5-plan.md#L686) 限制的是服务端每轮发布一次。一次广播可以抵达各已连接会话。
- [m5-plan.md:688](../m5-plan.md#L688)、[m5-plan.md:692](../m5-plan.md#L692)、[m5-plan.md:928](../m5-plan.md#L928) 的判重范围是「本会话内」；共享游标用于历史补取，已到达的待办不能被它过滤。第 691 行的 B08 唯一键约束通知条目渲染。
- [r9-reconstructed.md:684](../m5/r9-reconstructed.md#L684) 的「完成动作只执行一次」承接同一 session 的 flush 与重连，未规定两个会话的总数。删节版漏掉了事件待办与会话判重的完整约束，以权威原文判。

改前将 r11 报告的原样 `$r11Behavior` 送入 `D:/tmp/b05m5-r19-20261121` 下的 `node --input-type=module -`，退出 0；改后仓根用同输入的 `node artifacts/B05/m5/build/probe-r28b-r11behavior.mjs`，退出 0。串行 `publish:1, frames:[1,1], views:[1,0], notice:[[1],[]]` → `views:[1,1], notice:[[1],[1]]`；并发前后均为 `views:[1,1], notice:[[1],[1]], cursor:"1", writes:1`，按原文两会话各一次即合格。仓内同一会话重复收帧的 684 用例通过。

### D-01 原反例及 r20 §2.4 兄弟输入（指定时序通过）

- 采样 0：同上改前原探针和改后同输入探针。旧 `D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}`；现 `D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,0,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}`。
- 采样 N：在 `D:/tmp/b05m5-r20-20261121` 执行原 `node _probe-sample-after.mjs`；仓根执行同一输入的 `node artifacts/B05/m5/build/probe-r28b-sample-after.mjs`，两次退出 0。两版基线挂起时均 `{"reads":[[1,null,1]],"notified":[],"cursor":null,"writes":0}`。改前 `after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}`；改后 `after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[[1,1]],"cursor":"1","writes":1,"unread":[]}`。
- 两个绿态均含额外 `flush`。实际没有后续触发时的交付，以及新待办越过较小序号的输入，继续独立判定。


### I1（通过）与 20 KB 机检

以 r11 原候选副本复算，581 文件，清单 SHA-256 `8148e063b1b0a04bd171f7438fbf1a272103e1cdbd3eeaecd717819a56623445`。现 582 文件，清单 SHA-256 `b9cb474a9727f3ce718a31088dc0811c3322833d21c13d5ce07ca6fe81254f54`。实差 1 增、14 改、0 删，逐路径对上四份申报；相对已核 r11 字节，`684-cold-start-baseline.test.js` 是修改，一审 r20 的列表把它同时列作新增与修改，起点混用了 r18。

- 产品只改 `src/web/main.js` 和 `src/web/waterfall/similarity-session.js`。新增 `tests/integration/waterfall/684-shared-cursor-broadcast.test.js`。
- 测试修改为 `684-cold-start-baseline`、`689-http-sse-contract`、`689-reorder-ignore-page`、`689-round-reorder`、`1041-complete-once`、`1041-session-entry`、`1041-verify-retry`、`684-single-broadcast`、`688-session-scope`、`689-reorder-fact`、`similarity-session`、`1068-selection-wiring`、`689-document-reorder`。r28b 的两份改动与一审所用 r20 副本对应文件字节复核一致：13,785→14,785 B，11,645→15,451 B。
- 钩子扩展名范围 `CODE_COUNT 0`。相关 31 个用例文件独立 `node --test`：`tests 86 / pass 86 / fail 0 / skipped 0 / EXIT=0`。

### D-01（阻断：基线返回后无后续触发）

运行附录 `$r12Edges | node --input-type=module -`，两种采样都在真实内存仓库上执行。只在对照组补一次 `flush`，反例组没有后续事件、重新挂载或勾选动作。输出：

```text
D-no-next {"mode":"sample0","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"0","unread":[1,2]}
D-next-control {"mode":"sample0","reads":[[1,null,1],[1,0,20]],"got":[1,2],"notices":[1,2],"cursor":"2","unread":[]}
D-no-next {"mode":"sampleN","reads":[[1,null,1]],"got":[],"notices":[],"cursor":"1","unread":[]}
D-next-control {"mode":"sampleN","reads":[[1,null,1],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
```

期望已经送达的完成事件在基线到达后可继续交付。实际未发生任何取轮；采样 N 的列表补取也已经看不到该轮。补调对照证明待办保住了身份，用户保持当前页面且没有后续信号时仍等不到完成提示。r21 O-2 升阻断。最高要求 1，m5-plan 第 688／692 行。

### S-02（阻断：待办把游标推过尚未消费的较小序号）

同一探针。持久游标 4，列表先在 SQLite 取得空快照后暂缓响应。在响应在途时完成第 5、6 轮，只送第 6 轮事件。随后交还合法的旧快照并等待在途与新排的 flush，再补一次 flush。实得：

```text
S02 {"snapshotSize":0,"dropped":5,"hinted":6,"reads":[[1,4,20],[1,6,20],[1,6,20]],"got":[6],"notices":[6],"cursor":"6","unread":[]}
```

期望第 6 轮按待办交付时保留水位 4，后续列表能核对第 5 轮。实际水位直达 6，第 5 轮永久越过。r21 O-3 升阻断。最高要求 1、3、5，m5-plan 第 692／928 行。

### S-03（阻断：首个失败的待办无自动重试）

同一探针，先让服务端完成事件的序号等于已有基线 1，以单独进入待办。两种输入分别让首次 GET 核证失败、首次视图应用失败。记录已注册的定时器，在依赖恢复后放行已注册回调，然后才做显式补取对照。实得：

```text
S03-first {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"verify","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-next-control {"mode":"verify","timers":[],"reads":[[1,1,20],[1,1,20]],"got":[1,1],"notices":[1],"cursor":"1","unread":[]}
S03-first {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-idle {"mode":"view","timers":[],"reads":[[1,1,20]],"got":[1],"notices":[],"cursor":"1","unread":[]}
S03-next-control {"mode":"view","timers":[],"reads":[[1,1,20],[1,1,20]],"got":[1],"notices":[1],"cursor":"1","unread":[]}
```

期望有订阅者时两种失败立即登记同一个重试定时器。两种输入均未登记，恢复后只有外部补调才交付。最高要求 1，m5-plan 第 689／692 行的 S-03。


### I2／I3（原输入复现与删除自检）

I2：A、B、C 的可判定口径和 D-01 两个含后续 flush 的原始输入均已独立重跑，输出见上。D-01 无后续触发仍红，因此本轮**不能以原探针绿判完整闭合**。C 的原跨会话总数判据已撤销。

I3：附录 `$r12Mutation` 用 Node 加载钩子选择或变异内存字节，不写被测文件。各模式的实际结果：

| 模式 | 输出 |
|---|---|
| `A-keep`／`A-delete`（加 `--test-name-pattern=单画师缺口`，固定 r16 实现） | 保留断言 `tests 1 / pass 0 / fail 1 / true !== false / EXIT=1`。仅撤该断言 `tests 1 / pass 1 / fail 0 / EXIT=0`。 |
| `B`（停止续批） | 现有待办仍交付尾轮，故 `delivered:1—20,25`、`since:[[1,0,20]], cursor:"25", unread:[]`，21—24 被漏。原 r17 的红为漏 21—25，两者都拒绝。 |
| `C`（在当前字节恢复按共享水位过滤） | 第二会话从绿返回 `views:[1,0], notice:[[1],[]]`。 |
| `seen`（移除本会话判重，加 `--test-name-pattern=同一会话收到同一帧两次`） | `tests 1 / pass 0 / fail 1 / EXIT=1`，实得 `[10,10,10]`，用例期望 `[10]`。 |
| `queue`（撤同步入队） | `after-baseline-sample-1 {"reads":[[1,null,1],[1,1,20]],"notified":[],"cursor":"1","writes":1,"unread":[]}`。 |
| `early`（基线未装入就排空） | `event-first` 实得 `since:[[1,null,1],[1,2,20],[1,2,20]], round:[2], notice:[2], cursor:"2", unread:[]`。 |
| O-1 装回旧项 | 原 `probe-r26a-o1.mjs` 的空首屏订阅从 1 变 2，全部外部值相同。 |
| O-5 | 原输入现仍红，无可用的本轮闭合变异。 |

I3 对实际已交付的修复有反证，支持保留同步入队和会话判重。它不支持把待办推进水位或等待无保证的后续触发判为合格。

### :688／:692 入队语义与 I4

- **同步进队子条已恢复**。[m5-plan.md:688](../m5-plan.md#L688) 与 [m5-plan.md:692](../m5-plan.md#L692) 要求先于 flush 入队并仅存身份。`src/web/waterfall/similarity-session.js:34,172–176,235–250` 实际按画师存 roundId Set，范围内在串行异步任务前同步入队。`:181–193` 查本会话消费记录，能交付被基线覆盖的到达事件，采样 N 反证成立。
- **完整顺序与提交语义未恢复**。[m5-plan.md:692](../m5-plan.md#L692) 写明先核对待办、清空后取普通批次，待办的消费不得直接推进水位。`similarity-session.js:164,204–231` 实际先走批次，待办同样直接推进；S-02 是可运行的少交付。基线写完 `:258–263` 没有使已经阻塞的待办继续，见 D-01。
- **I4 的四个结构检查通过**。持久水位仍是一键及 `read/writeSimilarityCursor`；本会话已交付账仍只有 `consumedRounds`；挂载、重连、事件和勾选消费都经 `flush` 与同一串行链；`pendingRefresh` 是唯一重试槽，事件身份 Set 是 :692 要求的到达待办。结构上没有新增独立权威。S-02 的错误在同一水位的推进条件，归最高要求 1、3、5。

### 五条最高要求逐条表态

1. **功能完整，FAIL。** A、B、C 与原两条补调时序有独立红绿证据，相关用例 86/86。O-5、D-01、S-02、S-03 的可达输入仍失败。
2. **模块化，增量通过。** 接口依赖：会话只用 model/API 的导出函数，main、`WaterfallPage`、SSE 装配消费已公开会话接口，未新增深引用。单一职责：移去完成事实消费，`flush`、事件入口、订阅、队列/重试和启停输出共灭；移去应用装配，main 的勾选通知与其他装配输出共灭；本轮两组测试模块只产注册断言与夹具。组合：无新增 `extends`。状态：会话的待办、已交付账、重试与定时器读写都在工厂实例，main 的选中集合与订阅槽都在装配闭包，存量 `store.js`/ `panel-stream.js` 无新增状态。现有归属快照 `stateHolders=0`，代码扫描 `@state-holder` 无命中，人工核对未见未登记模块级可变状态。20 KB 钩子范围 `CODE_COUNT 0`。
3. **禁止补丁套补丁，FAIL。** 权威要求游标只有按序未读走查这一种推进条件。相同持久键和写入函数仍可被待办在未证明前缀完整时推进，见 S-02。
4. **禁止给不存在的东西加判定，产品增量通过。** 点名 O-1：`rg -l selectionKnown src` 无输出、退出 1，空首屏无效果调用已清理。同步进队和基线门槛有反证，非预置分支；新增帮助函数私有，已公开的 `flush` 有挂载和重连读者。测试夹具的残留单列观察。
5. **修改空间，FAIL。** 当前一个完成事实能经待办消费与升序批次以同样的单轮写法推动水位，S-02 证明改动任一输入顺序就能破坏游标语义。队列、自会话判重与重试槽的职责边界本身可分。

### 观察项与阻断汇总

- **阻断**：O-5、D-01、S-02、S-03，计 4。C 的旧总数判断撤销，不计入。
- **非阻断**：r21 O-1 的额外 `selectionKnown` 实参仍在测试夹具，令同份选择在该夹具可能也被判为变化。三个 D-01 夹具各只测首次从空到非空，独立生产装配与真 SQLite 探针已经覆盖对应输入，本项不重复计入。r21 O-2、O-3 已分别按独立反例升为 D-01、S-02。



## 复现命令附录

原 r11 探针在 r11 已核字节运行，仓根执行：

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$report = Get-Content -Encoding UTF8 -Raw artifacts/B05/review-m5/B05M5-build-second-r11.md
$oldProbe = ([regex]::Match($report,'(?ms)^\$r11Behavior = @''\r?\n(.*?)\r?\n''@')).Groups[1].Value
Push-Location 'D:/tmp/b05m5-r19-20261121'
try { $oldProbe | node --input-type=module - } finally { Pop-Location }
node artifacts/B05/m5/build/probe-r28b-r11behavior.mjs
Push-Location 'D:/tmp/b05m5-r20-20261121'
try { node _probe-sample-after.mjs } finally { Pop-Location }
node artifacts/B05/m5/build/probe-r28b-sample-after.mjs
```

旧采样 N 文件和 r28b 采样 N 文件逐字比较只差三个相对 import 路径。清单、三个生产边界和删除自检命令均以标准输入执行。

```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$r12Manifest = @'
import {readFileSync,readdirSync} from 'node:fs';
import {join,relative,extname} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
function scan(root){
  return new Map(['src','tests'].flatMap(base=>readdirSync(join(root,base),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{
    const file=join(f.parentPath,f.name), b=readFileSync(file);
    return [relative(root,file).replaceAll('\\','/'),sha(b)+'\t'+b.length];
  })).sort(([a],[b])=>a<b?-1:a>b?1:0));
}
const prev=scan('D:/tmp/b05m5-r19-20261121');
const cur=scan(process.cwd());
const pack=m=>[m.size,sha([...m].map(([k,v])=>k+'\t'+v+'\n').join(''))];
console.log('BASE-R11',...pack(prev),'CURRENT-R12',...pack(cur));
for(const [k,v] of cur)if(prev.get(k)!==v) console.log(prev.has(k)?'M':'A',k,prev.get(k)??'-','=>',v);
for(const k of prev.keys()) if(!cur.has(k))console.log('D',k);
const r20=scan('D:/tmp/b05m5-r20-20261121');
console.log('R20-SUBSET',JSON.stringify(['src/web/waterfall/similarity-session.js','tests/integration/waterfall/684-cold-start-baseline.test.js'].map(k=>[k,r20.get(k),cur.get(k)])));
const ex=new Set('.js .mjs .cjs .jsx .ts .tsx .vue .css .scss .sass .less .html'.split(' '));
console.log('CODE_COUNT', [...cur].filter(([k,v])=>ex.has(extname(k))&&Number(v.split('\t')[1])>20000).length);
'@

$r12Edges = @'
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createSimilarityRepository } from './src/server/similarity/repository.js';
import { createSimilaritySession } from './src/web/waterfall/similarity-session.js';
function env(initial, fetchList, lookup, apply=()=>true) {
 const db=new DatabaseSync(':memory:');migrate(db);db.exec('INSERT INTO artist(id) VALUES(1)');
 const repo=createSimilarityRepository(db);const reads=[],got=[],notices=[];let cursor=initial,change;
 const page=(a,c,l)=>repo.listCompletedRoundsAfter(a,{afterCompletedSeq:c,limit:l});
 const s=createSimilaritySession({
  selectedArtists:()=>[1],subscribeSelectionChanged:fn=>change=fn,
  storage:{getItem:()=>cursor,setItem:(_k,v)=>{cursor=v;}},
  fetchSince:async(a,c,l)=>{reads.push([a,c,l]);return fetchList?fetchList(a,c,l,()=>page(a,c,l)):page(a,c,l);},
  fetchRound:async(artistId,roundId)=>{got.push(roundId);const fact=repo.getRoundById({artistId,roundId});return lookup?lookup(roundId,fact):fact;},
  notify:x=>notices.push(x.completedSeq)
 });
 s.subscribeApplied(apply);s.start();
 return {s,row(){const {roundId}=repo.startRound({artistId:1,cards:[]});repo.completeRound({roundId,build:()=>[],decide:()=>false});return roundId;},
  event:roundId=>s.handleWaterfallEvent({kind:'similarity-complete',artistId:1,roundId}),
  change:()=>change(),
  state:()=>({reads,got,notices,cursor,unread:page(1,Number(cursor),50).rounds.map(x=>x.completedSeq)}),
  close:()=>{s.stop();db.close();}};
}
const turn=()=>new Promise(r=>setImmediate(r));
for(const mode of ['sample0','sampleN']){
 let release;const gate=new Promise(r=>release=r);
 const e=env(null,async(_a,c,l,query)=>{
  if(c!==null||l!==1)return query();
  const early=mode==='sample0'?query():null;
  await gate;
  return early??query();
 });
 const first=e.change();
 if(mode==='sample0')e.row();
 await e.event(e.row());
 await first;
 release();await turn();await turn();
 console.log('D-no-next',JSON.stringify({mode,...e.state()}));
 await e.s.flush();
 console.log('D-next-control',JSON.stringify({mode,...e.state()}));
 e.close();
}
{
 let gateRelease,snapshotRead;
 const gate=new Promise(r=>gateRelease=r), ready=new Promise(r=>snapshotRead=r);
 let first=true;
 const e=env('4',async(_a,_c,_l,query)=>{
  const snapshot=query();
  if(first){first=false;snapshotRead(snapshot.rounds.length);await gate;}
  return snapshot;
 });
 for(let i=0;i<4;i++)e.row();
 const active=e.s.flush();const snapshotSize=await ready;
 const dropped=e.row(), hinted=e.row();
 const event=e.event(hinted);gateRelease();await Promise.all([active,event]);
 await e.s.flush();
 console.log('S02',JSON.stringify({snapshotSize,dropped,hinted,...e.state()}));
 e.close();
}
for(const mode of ['verify','view']){
 let failed=true;const timers=[];
 const real=globalThis.setTimeout, realClear=globalThis.clearTimeout;
 globalThis.setTimeout=(fn,ms)=>{const t={fn,ms,unref(){}};timers.push(t);return t;};
 globalThis.clearTimeout=()=>{};
 const e=env('1',null,(_id,fact)=>mode==='verify'&&failed?null:fact,()=>mode!=='view'||!failed);
 try {
  await e.event(e.row());
  console.log('S03-first',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
  failed=false;
  for(const t of [...timers])t.fn();
  await turn();
  console.log('S03-idle',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
  await e.s.flush();
  console.log('S03-next-control',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
 } finally {e.close();globalThis.setTimeout=real;globalThis.clearTimeout=realClear;}
}
'@

$r12Mutation = @'
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
const mode=process.argv[2];
const file='/src/web/waterfall/similarity-session.js';
const old='D:/tmp/b05m5-r16-20261121'+file;
const test='/tests/unit/waterfall/1041-cursor-prefix.test.js';
const less=src=>{
  const changes={
    seen:['if (seen?.has(roundId)) return \'skipped\';',''],
    B:['if (rounds.length < BATCH_LIMIT) break;','break;'],
    C:['const applied = await applyToViewers();','if (cursorOf(artistId) != null && completed.completedSeq <= cursorOf(artistId)) return "skipped";\n    const applied = await applyToViewers();'],
    queue:['if (id === artistId && roundId != null && inScope(id)) enqueueCompletion(id, roundId);',''],
    early:['if (cursorOf(artistId) != null) {','if (cursorOf(artistId) == null) await drainPending(artistId);\n    if (cursorOf(artistId) != null) {']
  };
  const [before,after]=changes[mode];
  if(src.split(before).length!==2)throw Error('mutation not unique: '+mode);
  const changed=src.replace(before,after);
  return mode==='seen'?changed.replace('if (consumedRounds.get(artistId)?.has(roundId)) {','if (false) {'):changed;
};
registerHooks({load(url,ctx,next){
 const out=next(url,ctx);
 if(url===pathToFileURL(process.cwd()+file).href)return {...out,source:mode.startsWith('A-')?readFileSync(old,'utf8'):less(out.source.toString())};
 if(mode==='A-delete'&&url.endsWith(test)){
   const src=out.source.toString();
   const altered=src.replace(/^\s*assert\.equal\(server\.fetched\.includes\(2\),[^\n]*\n/m,'\n');
   if(src===altered)throw Error('A assertion missing');
   return {...out,source:altered};
 }
 return out;
}});
await import(mode.startsWith('A-')?'./tests/unit/waterfall/1041-cursor-prefix.test.js':
 mode==='seen'?'./tests/unit/waterfall/684-single-broadcast.test.js':
 mode==='queue'?'./artifacts/B05/m5/build/probe-r28b-sample-after.mjs':
 './artifacts/B05/m5/build/probe-r28b-r11behavior.mjs');
'@

$r12Manifest | node --input-type=module -
$r12Edges | node --input-type=module -
$r12Mutation | node '--test-name-pattern=单画师缺口' --input-type=module - A-keep
$r12Mutation | node '--test-name-pattern=单画师缺口' --input-type=module - A-delete
foreach ($mode in 'B','C','queue','early') { $r12Mutation | node --input-type=module - $mode }
$r12Mutation | node '--test-name-pattern=同一会话收到同一帧两次' --input-type=module - seen

$files = @(rg --files tests/unit/waterfall tests/unit/web tests/unit/similarity tests/integration/waterfall tests/integration/similarity |
  Where-Object { $_ -match '[\\/](684-|1041-|688-session-scope|689-|1068-selection-wiring|similarity-session\.)' })
node --test $files
```

