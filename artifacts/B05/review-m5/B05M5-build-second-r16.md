## §1 结论

B05M5_BUILD_REVIEW_SECOND: PASS 3 / FAIL 2

S-03、G-01、N-04 的原反例均闭合，恢复排序有独立红绿证据。两条结构阻断分别为簇持久化与页对持久化未共灭（R16-01），以及 timer 回调入口重复校验注销已确保的不变量（R16-02）。定向 gate 263/263，四校验器通过。全量两条失败归 B09。

## §2 S-03（探针输出）

**S-03 功能闭合。** 权威 :692④「无挂载订阅者时定时器暂停、列表保留」，:689 要求按队首重放。排程门槛、回调门槛、链上 `requireViewer` 分别位于 `similarity-session.js:156,162,260`，最后注销清 timer 在 :358–367。

在 `D:/tmp/b05m5-r16-*/probe.mjs` 用生产 session 和 open 入口。首轮事件 GET 失败登记 5000 ms，open 发第二次 GET 并挂起。两组分别在录制时钟到期前或到期后注销，再释放在途响应为失败。候选首轮计时及回挂以断言实跑：

```text
candidate before-expiry gets=2 notices=0 timers=[]
candidate after-expiry  gets=2 notices=0 timers=[]
remount（两组）         gets=3 notices=1
EXIT=0
```

同装置仅删除链上检查，`after-expiry gets=3 timers=[]`，重现 r15 反例。仅删除回调入口检查，两组仍 `gets=2 timers=[]`，回调入口的冗余判定单列 §7。临时目录已清理。

<details>
<summary>S-03 录制时钟探针</summary>

将下段保存到新建的 `D:/tmp` 独立目录为 `probe.mjs`，从仓根执行 `node <绝对路径>/probe.mjs`，随后删除该临时目录。

```js
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
let variant='candidate';
const target=pathToFileURL('src/web/waterfall/similarity-session.js').href;
registerHooks({load(url,ctx,next){
 const out=next(url,ctx);if(url.split('?')[0]!==target || variant==='candidate')return out;
 const source=String(out.source);
 const key=variant==='drop-entry'?'      if (appliedSubscribers.size === 0) return;':'    if (requireViewer && appliedSubscribers.size === 0) return;';
 if(source.split(key).length!==2)throw Error('unique guard');
 return {...out,source:source.replace(key,'')};
}});
const {createStreamHandlers}=await import(pathToFileURL('src/web/shell/stream-wiring.js'));
for(const label of ['candidate','drop-entry','drop-execution']){
 variant=label;
 const {createSimilaritySession}=await import(target+'?'+label);
 for(const order of ['before-expiry','after-expiry']){
  const timers=new Map();let serial=0,gets=0,started,release,notices=0,recover=false;
  const orig=[globalThis.setTimeout,globalThis.clearTimeout];
  globalThis.setTimeout=(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;};
  globalThis.clearTimeout=id=>timers.delete(id);
  const active=()=>[...timers.values()].map(x=>x.ms);
  const tick=()=>{for(const [id,t] of timers){timers.delete(id);t.fn();}};
  const gate=new Promise(r=>{release=r;}),begun=new Promise(r=>{started=r;});
  let cursor='0';
  const s=createSimilaritySession({selectedArtists:()=>[1],storage:{getItem:()=>cursor,setItem:(_,v)=>{cursor=v;}},
   fetchSince:async()=>({rounds:[],nextCompletedSeq:0}),
   fetchRound:async()=>{if(++gets===2){started();return gate;}return recover?{roundId:1,status:'completed',completedSeq:1}:null;},
   notify:()=>{notices++;}
  });
  const unsubscribe=s.subscribeApplied(()=>true);
  const open=createStreamHandlers({session:s}).open;
  try{
   await s.handleWaterfallEvent({kind:'similarity-complete',artistId:1,roundId:1});
   assert.deepEqual(active(),[5000]);
   const opening=open();await begun;
   if(order==='before-expiry'){unsubscribe();tick();}else{tick();unsubscribe();}
   release(null);await opening;await new Promise(r=>setImmediate(r));
   console.log(JSON.stringify({variant,order,gets,notices,timers:active()}));
   assert.equal(gets,variant==='drop-execution'&&order==='after-expiry'?3:2);
   assert.equal(notices,0);assert.deepEqual(active(),[]);
   if(variant==='candidate'){
    recover=true;s.subscribeApplied(()=>true);await s.flush();
    assert.equal(gets,3);assert.equal(notices,1);
    console.log(JSON.stringify({variant,order,remountGets:gets,notices}));
   }
  }finally{s.stop();[globalThis.setTimeout,globalThis.clearTimeout]=orig;}
 }
}
```
</details>

## §3 G-01（探针输出）

**G-01 闭合。** :685 要求事件 `clusterId` 能在当前集合解析，`clusterCount` 等于当前簇数。运行 `node D:/tmp/b05m5-r16-*/probe.mjs`，使用内存 SQLite、生产 repository／executor／runner。重演 r15 的三卡输入（初期页 1 封面未到，先匹配 2×3，再匹配 1×2）。实得：

```text
before {"id":"c1","anchor":2,"members":[2,3]}
after  {"id":"c1","anchor":1,"members":[1,2,3]}
events [["c1",1],["c1",1]]
EXIT=0
```

另用同一仓库 API 在独立内存库改变物化输入。两个旧簇各命中 2 个成员时，合并簇都取旧小号 `c1`，反转新簇和成员顺序仍得 `c1`；与合并无关的新簇得 `c3`。把旧较大号的命中数改为 3（另一旧号为 2），合并簇取 `c2`，新簇得 `c3`。全不命中输入从既有 `c1` 变为 `[c2,c3]`。另外注入两个旧 id 都竞争的交叉划分，实得各由 `c1,c2` 认领一次。交叉划分只检验 `usedIds` 的仓库约束，生产 :287 的单调并簇不以拆分为入口。

实现 :50–77 按成员键读旧 id，认领按命中数降序、旧 id 升序；`usedIds` 和新簇已认领的索引分别拦交叉复用。:79–91 无命中走数据库自增。临时探针已清理。

另将只用于压力测试的交叉划分 `[[1,3],[2,4]]` 反序，`c1` 随输入首簇由 `[1,3]` 变为 `[2,4]`，仍无重复 id。这个组合让同一旧 id 对两个新簇同分，属于旧簇被拆开的非生产输入。实际单调合并的同分规则保持前段实测结论。

<details>
<summary>G-01 扩员、并列与未命中探针</summary>

同样从仓根运行 `node <D:/tmp 下的 probe.mjs>`。

```js
import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
const {migrate}=await import(pathToFileURL('src/server/db.js'));
const {createSimilarityRepository}=await import(pathToFileURL('src/server/similarity/repository.js'));
const {createPairExecutor}=await import(pathToFileURL('src/server/similarity/executor.js'));
const {createSimilarityRunner}=await import(pathToFileURL('src/server/similarity/runner.js'));
const page=workId=>({workId,pageKey:null,qualifiedNew:1});
const db=new DatabaseSync(':memory:');migrate(db);
const repository=createSimilarityRepository(db), events=[];
let ready=false;
const cards=[1,2,3].map(page);
const executor=createPairExecutor({repository,metricsOfPair:async(a,b)=>[a[0],b[0]],
 comparePair:([a,b])=>a===1&&b===3?'no_match':'match',
 factsOf:async p=>[p.workId,p.peerWorkId].map(workId=>({...page(workId),cover:Buffer.from([workId]),coverState:workId===1&&!ready?'pending':'ready'}))});
const runner=createSimilarityRunner({repository,executor,publish:x=>events.push(x),cardsOf:()=>cards,orderOf:()=>[],relatedRoundOf:()=>1,roundSettledOf:()=>false,warmAdmitted:()=>{}});
const r=runner.startForSelection([7])[7];
const snapshot=(repo,id)=>repo.listClusters(id).map(c=>({id:c.id,anchor:c.anchor.workId,members:c.members.map(x=>x.workId)}));
await runner.runPending({artistId:7});const before=snapshot(repository,r);ready=true;
await runner.runPending({artistId:7});const after=snapshot(repository,r);
const group=events.filter(e=>e.kind==='similarity-group').map(e=>[e.clusterId,e.clusterCount]);
assert.deepEqual(before,[{id:'c1',anchor:2,members:[2,3]}]);
assert.deepEqual(after,[{id:'c1',anchor:1,members:[1,2,3]}]);assert.deepEqual(group,[['c1',1],['c1',1]]);
console.log(JSON.stringify({expansion:{before,after,group}}));db.close();
function scenario(old,next,reorder=false){
 const db=new DatabaseSync(':memory:');migrate(db);
 const repo=createSimilarityRepository(db), round=repo.startRound({artistId:7,cards:Array.from({length:12},(_,i)=>page(i+1))}).roundId;
 const clusters=seq=>seq.map(members=>({anchor:page(members[0]),members:members.map(page)}));
 const set=seq=>repo.materializeRunningClusters({roundId:round,build:()=>clusters(seq)});
 set(old);const prior=snapshot(repo,round);set(next);const latest=snapshot(repo,round);
 db.close();return {prior,latest};
}
const a=scenario([[1,2],[3,4]],[[1,2,3,4],[5,6]]);
const b=scenario([[1,2],[3,4]],[[6,5],[4,3,2,1]]);
const c=scenario([[1,2],[3,4,5]],[[1,2,3,4,5],[6,7]]);
const d=scenario([[1,2]],[[3,4],[5,6]]);
const e=scenario([[1,2],[3,4]],[[1,3],[2,4]]);
assert.deepEqual(a.latest.map(x=>x.id),['c1','c3']);
assert.deepEqual(b.latest.map(x=>x.id),['c1','c3']);
assert.deepEqual(c.latest.map(x=>x.id),['c2','c3']);
assert.deepEqual(d.latest.map(x=>x.id),['c2','c3']);
assert.equal(new Set(e.latest.map(x=>x.id)).size,2);
console.log(JSON.stringify({tie:a.latest,reorderedTie:b.latest,weighted:c.latest,noHit:d.latest,conflictFixture:e.latest}));

```
</details>

## §4 N-04

**N-04 闭合。** `rg -n '\$\{[^}]*workId[^}]*\}' src/server/similarity` 仅 `cluster.js:8`。同域 `rg -n 'pageKeyOf' src/server/similarity tests/unit/similarity` 退出 1，无命中。仓库旧／新成员都使用 `clusterKey`，`pairing.js:17` 只组合两个键，成员筛选 :85,92 同源。

采用同一输入做消费者反证，`node D:/tmp/b05m5-r16-*/probe.mjs` 仅在装载时扰动 canonical `clusterKey` 的序位，让工件 2 排在 1 前。基线 r15 模块（旧本地编码）实得 `expected=2 left=1 pending=0 reused=1 FAIL`，候选 `expected=2 left=2 pending=0 reused=1 PASS`。反向完成对仍只复用一次，异页不被折叠。该断言测得页对真的消费权威键。原 685 具名用例以默认格式可在旧版通过，独立耦合断言不能拿默认行为用例充当。临时目录已清理。

## §5 恢复行权威性

**恢复行是唯一的槽排序点。** :689／:692④ 要求按 roundId 升序。候选 `similarity-session.js:91` 只在新槽入列排序；读取队首、更新与出槽未另排序。`rg -n 'pendingRefresh|rows\.sort' src/web/waterfall/similarity-session.js` 核过全部读写点。到达事件仍进入独立身份待办，未对它复制 view 重放排序。

复制四个所需文件至 `D:/tmp/b05m5-r16-*/`，只删该行，原样运行 `node --test tests/unit/waterfall/1041-slot-order.test.js`。实际 `tests 2/pass 1/fail 1/exit 1`，红在「槽内升序的唯一权威是入槽排序」。恢复原字节 `2/2/0/exit 0`。临时副本已清理，工作树该行未动。

消费端反证：离页先送 R2、R1，R2 已核证留 view 槽，R1 核证持续失败。候选初次回挂 `applied=0`，仅删排序则 `applied=1`，晚轮抢先应用。放行 R1 后两态 `applied=2 notices=[2,1] cursor="2"`。对照由 `node D:/tmp/b05m5-r16-*/probe.mjs` 的模块装载变体实跑，退出 0，临时目录已清理。

## §6 I1—I4

- **I1 完备性。** 按 r15 口径重建 174 件清单，`D:/tmp/r28m3` 的排序 `path<TAB>sha256<TAB>bytes<LF>` 聚合为 `21c04a752b07f8cc3f2345efa638478fc04ab3f14b6560a8b53ae26bdcc30815`，与 r15 终态证据完全匹配。现候选仅 6 件字节变更，3 件生产、3 件测试，0 增删。两件超出派单简表的测试 `684-group-identity` 和 `688-s03-offpage-timer` 已由 r37 明列。没有未申报的字节变更。四个产品触及路径中的 `cluster.js` mtime 更新但 6,501 B 与旧哈希相同。runner、wiring 及指定同域模块均无字节差异。
- **I2 红→绿。** 临时副本的 `688-s03-offpage-timer` 仅删链上门槛为 2/3、退出 1，候选 3/3、退出 0。独立 685 耦合断言用同一个改变排序的 canonical 键，旧代码 `left=1 expected=2 AssertionError EXIT=1`，候选 `left=2 expected=2 EXIT=0`。1041 删除与恢复为 1/2（退出 1）→2/2（退出 0），见 §5。
- **I3 消费端。** §2 的到期后输入移除链上保护则第三次 GET，§3 的旧事件 id 在当前集合仍可解析，§4 证页对消费 canonical 键，§5 证删除排序会改变晚轮视图实际应用时机。
- **I4 冻结。** 174 件现候选聚合为 `6203a6c6fb4553023db7badb56dbaf7a0181f1775a335b527479bd9a16281ab2`。会话的恢复行、19,450 B、`f91cab7b…` 与本轮派单相同。以下为 r15 对比字节差异。

| 路径 | Bytes | 当前 mtime UTC | 当前 SHA-256 |
|---|---:|---|---|
| `src/server/similarity/pairing.js` | 3736 → 3771 | 2026-11-22T07:34:08.757Z | `433fdcec487384ea62854df1bd4b18aa1327ed5cc5cc6cfaca3712b5f832fb43` |
| `src/server/similarity/repository.js` | 14420 → 15424 | 2026-11-22T07:27:44.117Z | `b3ec4febeda6c99b862c8a9908afd9eaaf1b437c7375af1c5971fdd2954ff9e9` |
| `src/web/waterfall/similarity-session.js` | 18957 → 19450 | 2026-11-22T07:57:00.088Z | `f91cab7bd24251100ef6144de2ea005975a14720b1c6bc7e6e7e34e956b9f3d1` |
| `tests/unit/similarity/684-group-identity.test.js` | 4950 → 6683 | 2026-11-22T07:24:13.096Z | `dad8fccc6c17e3de204cd21e4f322bc6e6654812adcd8703497ac9d500b1c40f` |
| `tests/unit/similarity/pairing.test.js` | 1612 → 2176 | 2026-11-22T07:34:37.194Z | `5f5f605bbe2a697203f38622d28addd5cb44580b06cd8d63a027a6423fa9dcb5` |
| `tests/unit/waterfall/688-s03-offpage-timer.test.js` | 4055 → 5521 | 2026-11-22T07:24:12.126Z | `9aec0f681d1813721eee815c7ebda7ff9b5bd5fa5a899e4d14c6e79bad86112f` |

## §7 结构四条

| 子条 | 实读与共灭 |
|---|---|
| 接口依赖 | `pairing.js:6` 调 `cluster.js` 的公开 `clusterKey`，`cluster.js` 没有 import。repository 调 db 的事务、pairing 的规范化及 cluster 的页键。runner、executor、read 只用组合根注入的仓库方法。当前新增边无环及深引用。 |
| 单一职责 | **未通过，结构阻断 R16-01。** 按派单指定问题「移走簇持久化」做共灭反证，见下。 |
| 组合优先 | `rg -n '\bextends\b' src/server/similarity src/web/waterfall/similarity-session.js` 无命中。会话注入、生产 runner／executor 装配方式保持。 |
| 状态纪律 | 会话顶层只有常量 `BATCH_LIMIT` 和函数；订阅者、定时器、重放槽、串行链和去重集合由工厂闭包持有。仓库认领表、集合只在替换调用内存在。核过输入、计时、注销、flush 和替换的读写面。未发现需 `@state-holder` 登记的新模块级可变状态。 |

**R16-01 · 簇持久化与逐对事实可独立运作。** `node D:/tmp/b05m5-r16-*/probe.mjs` 用真实 SQLite 内存库迁移，删该库的 `similarity_cluster_member`、`similarity_cluster` 两表。随后调用生产 `startRound`，让生产 `executor.ensure` 算出 match，读 `getCompletedPairFact`、`listPairFacts`、`listRunningRounds`。实得：

```text
{"roundId":1,"rounds":1,"pair":"match","reusable":"match","pairFacts":1,"clusters":"no such table: similarity_cluster"}
EXIT=0
```

`replaceClusters`、`listClusters`、带簇读面及最终联合提交失效，开轮、待运行读取、页对落账与复用仍有真调用者和结果。组合根把同一个仓库交给 runner、read 和 executor，其中 executor 的逐对计算只消费页对事实。此结论按派单指定的簇持久化边界判定，不能以「整个相似域持久化」替代共灭问题。

**R16-02 · timer 回调入口重复检查注销已保证的不变量，最高要求 4。** `scheduleRetry` 只在有订阅者时创建 timer，最后一位注销同步清除所有尚活跃 timer。进入 timer 回调后，`Map.delete` 与 :162 的零订阅判定之间没有异步或可调入用户代码的操作。到期前注销不运行 timer，到期后的注销需要链上门槛；链上检查有第三次 GET 的反证（§2）。删除 :162 的检查时录制时钟两路均仍 `gets=2 timers=[]`，再按 r15 真时钟时序等 5250 ms，候选与仅删回调入口两态均 `before=2 after=2`。变异在 D 盘临时脚本内，退出 0，临时目录均已清理。该阻断只指冗余回调判定。

## §8 gate

### 定向

`node --test` 接收 `rg --files tests/unit/waterfall tests/unit/similarity tests/integration/waterfall tests/integration/similarity -g '*.test.js'` 的文件列表。末行：

```text
tests 263 / pass 263 / fail 0 / cancelled 0 / skipped 0 / todo 0
EXIT=0
```

### 全量

仓根 `node --test` 实测 1344 件。两条失败均由 `rg -n` 定位至范围外 `tests/unit/misc-search/522-single-source-catalog.test.js:33,45`，分别是服务端与前端顺序同源、三站名称无复制。按派单归 B09，未计 M5 阻断。

```text
tests 1344 / pass 1341 / fail 2 / cancelled 0 / skipped 1 / todo 0
EXIT=1
```

按钩子十一种扩展名计 `COUNT=0`。两份 >20,000 B 的 JSON 数据（`pinyin-table.json:266981` B、`tag-cn.json:388749` B）不在钩子范围。

| 命令 | 末行 | 退出 |
|---|---|---:|
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | 0 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） | 0 |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 | 0 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1182 | 0 |

## §9 观察项

- 一审记录的 15:48 排序行误删未进入本轮候选。审前后复量均为 19,450 B，174 件的 SHA-256、字节及 mtime 逐项一致。
- 默认键格式下，提交的 685 测试验证外部语义。它对权威边的判定力由 §4 的独立耦合反证补足。
- 本轮未重判 r36a/r36b 或既有注释、内部返回值的观察项。所有自建探针及变异副本均在 D:/tmp 且执行完清理。
