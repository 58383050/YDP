## §1 结论

B05M5_BUILD_REVIEW_SECOND: PASS 3 / FAIL 3

N-01、N-02、N-03 闭合。S-03 的定时唤醒入链后仍可越过离页注销，G-01 的既有簇扩员换锚点时仍会失去簇 ID。新增 N-04，页身份键的同一编码在三个活跃位置表示。八组断言逆替换通过，全量 gate 通过，增量二审 FAIL。

候选冻结 170 件，`path<TAB>sha256<TAB>bytes<LF>` 按路径排序聚合为 SHA-256 `b25feabbddc18071faffc4a1649fd361b838f930e1382ce1a1105d2859bd19a4`。会话关键字节实测 18,957 B／`a8297bdf968f085118993db22a5735bde8662d956b7f68871e97709d1563295d`，与派单一致。

## §2 五条复判

### S-03 · 未闭合

原文 :692④「无挂载订阅者时定时器暂停、列表保留」。从 r14 §3 提取会话探针 JS，仓根执行 `node --input-type=module -`。原场景已通过：已挂载首个核证及视图失败各登记 5000 ms，离页首次失败 `GET=[1], timers=[]`，注销最后订阅者由 `[5000,true]` 变 `[5000,false]`，到期无新增 GET。

扩充同一录制时钟输入：首次核证失败登记 timer，正常 open 发起第二次 GET 并让响应在途。令仍活跃的定时器到期，随后注销最后订阅者，才放行在途 GET 返回未完成。没有执行已取消的定时器。期望只完成在途的第二次 GET，已入链的唤醒不能在离页时再次核证。实际：

```text
timer-issued-then-unmount {"trace":[["get",1,1],["get",1,1]],"notices":[],"writes":[],"timers":[[5000,false]]}
timer-dequeued-after-unmount {"trace":[["get",1,1],["get",1,1],["get",1,1]],"notices":[],"writes":[],"timers":[[5000,false]]}
EXIT=0
```

计时回调先删除 map 里的条目再入同一 Promise 链。注销清除的只有仍在 map 内的计时器，已到期的唤醒稍后在无订阅者时仍生效。代码位置见 `similarity-session.js:154–167,318–327,353–362`。

### N-01 · 闭合

原文 :692「离开瀑布流页不退订、不停 flush」，③只推进到连续已解决前缀。用 r14 §3 同一探针在离页、水位 4 下两次调用真实 open。原输入首轮 `GET=[5,6] notices=[[1,5,5],[1,6,6]] writes=[["similarity_cursor_1","6"]]`，第二次只多一条 `since(1,6,20)`，无重复交付或写。负对照让 R6 始终核证失败，首次 `GET=[5,6] notices=[[1,5,5]] writes=[["similarity_cursor_1","5"]]`，再次 open 只重核证 R6，水位仍 5。两输入退出 0。

### G-01 · 未闭合

原文 :685「`clusterId` 可在本轮簇集合解析」，其引用的 :287「不回退、不拆分、不改写既有组身份」。r14 §3 原始真 SQLite 探针在仓根 `node --input-type=module -` 复跑：两卡 `after=["c1"] unchanged=["c1"]`，四卡 `after=["c1","c2"] unchanged=["c1","c2"]`，各初次发一次、纯重入不再发。新增独立簇对照见本节末。

同一生产 runner 补测既有簇扩员：三卡从开轮起均在轮中，让页 1 的封面暂不可用，只先落匹配 2×3；随后页 1 就绪，1×2 匹配、1×3 不匹配。抓取轮一直未结算。期望已有簇扩员且旧 id 仍能解析。实际：

```text
G01-expansion {"before":[{"id":"c1","anchor":2,"members":[2,3]}],"after":[{"id":"c2","anchor":1,"members":[1,2,3]}],"events":[{"kind":"similarity-group","artistId":7,"roundId":1,"clusterId":"c1","clusterCount":1},{"kind":"similarity-group","artistId":7,"roundId":1,"clusterId":"c2","clusterCount":1}]}
EXIT=0
```

原成员全集仍在同一个簇，合并选中的锚点变化使旧持久 id 丢失。旧 SSE 事件的 id 在仍 running 的当前集合已不可解析。

独立新簇对照：使用四卡，先仅 1×2 可比且匹配，3、4 封面就绪后只新增 3×4 的匹配。实得 `G01-new-independent {"before":["c1"],"after":["c1","c2"],"groups":[["c1",1],["c2",2]]}`，退出 0。旧簇扩员反例与这个新增独立簇输入不同。

### N-02 · 闭合

:689／:692④「按 roundId 升序排队」。`node --import <只读装载器的 data URL> --input-type=module -`。原输入水位 0，离页先送 R2 后送 R1，挂载后 flush。仅打印 view 分支队首，候选为 `view-head 1 queue [1,2]`、`view-head 2 queue [2]`。在装载器中单独删除 `rows.sort((a, b) => a.roundId - b.roundId)`，相同输入变成 `view-head 2 queue [2,1]`、`view-head 1 queue [1]`。

行为对照：令 R1 核证失败、R2 已上报且留 view 槽。第一次挂载 flush 时，候选 `applied=0, notices=[2]`，取消排序则 `applied=1, notices=[2]`，即先刷晚轮。R1 恢复后两态均 `applied=2, notices=[2,1], cursor=2`。队首次序已经影响实际应用时间，排序有实际读者。

### N-03 · 闭合

:689／:692④ 把槽元素限定为 `{roundId, attempts, phase:'verify'|'view'}`。用上项装载器的字段跟踪，复跑 r14 §5 的 R1 首次应用失败、再次失败、恢复三次应用。两次进入重放的真元素字段均为 `attempts,phase,roundId`。候选 `GET=[1], applied=3, notices=[[1,1,1]], writes=[["similarity_cursor_1","1"]]`。对照只在新建槽时注入 `fact:null`，字段跟踪立即多出 `fact`，消费侧输出不变。现有局部 `fact` 只在核证 GET 与同次消费传递，无列表持久副本。

<details>
<summary>可复制反例：S-03 真时钟</summary>

在仓根将下段送入 `node --input-type=module -`。实际输出 `{"untilUnmount":2,"afterInFlightGets":3}`。

```js
import {setTimeout as delay} from 'node:timers/promises';
import {createSimilaritySession} from './src/web/waterfall/similarity-session.js';
import {createStreamHandlers} from './src/web/shell/stream-wiring.js';
let count=0, start, release;
const begun=new Promise(r=>{start=r});
const gate=new Promise(r=>{release=r});
const s=createSimilaritySession({
  selectedArtists:()=>[1],
  storage:{getItem:()=> '0',setItem:()=>{}},
  fetchSince:async()=>({rounds:[],nextCompletedSeq:0}),
  fetchRound:async()=>{if(++count===2){start();return gate;}return null;}
});
const off=s.subscribeApplied(()=>true);
const open=createStreamHandlers({session:s}).open;
await s.handleWaterfallEvent({kind:'similarity-complete',artistId:1,roundId:1});
const current=open();
await begun;
await delay(5250);
const untilUnmount=count;
off();
release(null);
await current;
await delay(25);
console.log(JSON.stringify({untilUnmount,afterInFlightGets:count}));
s.stop();
```

</details>

<details>
<summary>可复制反例：G-01 扩员换锚点</summary>

在仓根将下段送入 `node --input-type=module -`。

```js
import {DatabaseSync} from 'node:sqlite';
import {migrate} from './src/server/db.js';
import {createSimilarityRepository} from './src/server/similarity/repository.js';
import {createPairExecutor} from './src/server/similarity/executor.js';
import {createSimilarityRunner} from './src/server/similarity/runner.js';
{
 const db=new DatabaseSync(':memory:');migrate(db);
 const repo=createSimilarityRepository(db); const events=[];
 const cards=[1,2,3].map(workId=>({workId,pageKey:null,qualifiedNew:1}));
 let ready=false;
 const executor=createPairExecutor({
   repository:repo,metricsOfPair:async(a,b)=>[a[0],b[0]],
   comparePair:([a,b])=>a===1&&b===3?'no_match':'match',
   factsOf:async p=>[p.workId,p.peerWorkId].map(workId=>({workId,pageKey:null,cover:Buffer.from([workId]),coverState:workId===1&&!ready?'pending':'ready'}))
 });
 const runner=createSimilarityRunner({repository:repo,executor,publish:x=>events.push(x),cardsOf:()=>cards,orderOf:()=>[],relatedRoundOf:()=>1,roundSettledOf:()=>false,warmAdmitted:()=>{}});
 const id=runner.startForSelection([7])[7];
 const snapshot=()=>repo.listClusters(id).map(c=>({id:c.id,anchor:c.anchor.workId,members:c.members.map(m=>m.workId)}));
 await runner.runPending({artistId:7});
 const before=snapshot();ready=true;
 await runner.runPending({artistId:7});
 console.log('G01-expansion',JSON.stringify({before,after:snapshot(),events:events.filter(x=>x.kind==='similarity-group')}));
 db.close();
}
```

</details>

N-02、N-03 的只读装载器与输入同 r14 §5 的 fixture。N-02 在既有 sort 行原样和删除两个模式下打印 `pendingRefresh.get(artistId).map(i=>i.roundId)`。N-03 在 view 分支打印 `Object.keys(item).sort()`，仅在对照把 `fact:null` 注回 `rows.push` 的对象。两者都只通过 `node:module.registerHooks` 变异加载结果。

## §3 回归

### 8 条原断言逆替换

仓根执行 `node --import <data URL> --test <6 个文件>` 和不带装载器的同一命令。沿用 r14 §4 的实际旧文本来源 `D:/tmp/b05m5-r22-20261121/` 与六文件行号表，`node:module.registerHooks` 仅在装载用例时替换，保持候选夹具及产品字节。689 写入和 1068 写入的新口径本次未逆替换，故 689 和 1068 的旧通知断言各自被检验。

| 位置 | 红态实际失败原因 |
|---|---|
| 689-http-sse-contract:219–223 | 零订阅者不得提交完成事实 |
| 1041-apply-result:45–46 | 刷新失败不得写游标 |
| 1041-apply-result:68 | 严格相等断言失败 |
| 1041-cursor-prefix:133–148 | 应用失败不得宣称完成 |
| 1041-verify-retry:88–89 | 严格相等断言失败 |
| 1041-verify-retry:182 | 视图未应用不得通知 |
| 1068-selection-wiring:60 | 未接视图时不发完成通知 |
| 689-document-reorder:104 | 未应用成功不得发完成通知 |

```text
RED tests 23 / pass 15 / fail 8 / RED_EXIT=1
GREEN tests 23 / pass 23 / fail 0 / GREEN_EXIT=0
```

### 两处写入口径

对照 `D:/tmp/r27probe/m1` 的两件旧用例，实际 SHA-256 均命中 r14 清单。689:218 从 `[]` 改为精确 `[['similarity_cursor_1','5']]`，通知仍恰一次。1068:59 从 `[]` 改为精确 `[['similarity_cursor_1','10']]`，**:60 字节逐行完全相同**，仍期望通知轮号 `[10]`。普通前缀推进与视图回挂各有断言，两个新写入断言都会拦下多写一次。

独立探针从已建水位 4 送 R5。范围外：`trace=[] notices=[] writes=[]`；未完成或响应是另一轮：各为 `GET=[5] notices=[] writes=[]`。附加的 R5 成功、R6 失败则写 5 并停止（§2 N-01）。改动只承认已核证、在范围内且已走查的前缀。

## §4 新违规与共灭问答

### 新阻断 N-04 · 旧簇关联使用重复的页身份编码

最高要求 3、5。执行 `rg -n 'anchor_work_id\}\||anchor\.workId\}\||workId\}\|' src/server/similarity/repository.js src/server/similarity/cluster.js`。实际命中三个活跃编码点：

```text
repository.js:51  `${row.anchor_work_id}|${row.anchor_page_key ?? ''}`
repository.js:56  `${cluster.anchor.workId}|${cluster.anchor.pageKey ?? ''}`
cluster.js:8     `${workId}|${pageKey ?? ''}`
```

前两个在本轮新增，分别构造旧簇映射键和新锚点查找键。第三个已经是 runner、全序和瀑布流簇展示共用的页身份编码。数据库主键 `c<id>` 仍只有持久层一套。重复规则发生在该主键的关联条件，旧锚点、新锚点与簇页使用同一 `(workId,pageKey)` 事实却各自维护编码。即使扩员保号行为单独通过，这三处仍会要求同步修改，故与 G-01 分列。

### 其余结构核对与共灭

| 问题 | 全部输出及调用面 |
|---|---|
| 单画师失败重放（`queueForRetry`、`drainRefresh`、`scheduleRetry`） | 去掉重放问题，槽登记、计时唤醒、核证重跑与已核证视图重放一并失效。排序删除会改变真实应用时机（§2 N-02）。它在新槽入列处执行一遍，更新同轮不产生第二个排序点。 |
| 订阅与计时器生命周期 | `WaterfallPage.vue` 持有 `subscribeApplied` 返回的唯一注销函数，注销删该回调；`main.js` 在应用退出调用 `stop`。排程检查是否有人值守，最后注销清掉尚在 map 内的 timer，两个动作汇入同一计时器 map 和 flush 链。两处生命周期复制了同一清理循环，且都未处理已入链唤醒，归 S-03，不另增同根阻断。 |
| 完成事实交付（`consumeRound`、`drainPending`） | 去掉一次性交付，核证口、通知、判重和待办消解一起失效。其 `consumed/skipped/failed/aborted` 分别在成功、新一批命中已交付、核证失败及范围退出可达。未发现缺调用方的新公开函数。 |
| 簇构建、替换与发布 | 去掉簇的物化，`buildClusters` 的锚点与成员、`replaceClusters` 的写入、runner 经 `listClusters` 同源读取的逐组事实一起失效。去掉可见序的簇放置，`orderWithClusters` 的整块、时间和顺位不再有输出来路。实际调用面为 runner、repository、瀑布流 order/view，通过公开方法或纯函数接口。 |

`drainRefresh` 的 `unmounted` 分支真实可达，需要退出当前重放循环。返回的具体字符串 `'paused'` 已无人区分。内存替换为裸 `return`，`684-offpage-batch` 原样和变体各 1/1，退出 0。这是闲置内部载荷，观察记录，分支本身保有行为。新增状态均在会话闭包或事务内，未新增 `extends` 或模块级可变状态。

## §5 增量资格 I1—I4

- **I1 改动完备性。** 直接解析 r14 §2 的 146 行逐文件 sha 清单与当前逐路径比较：共同范围内 9 改、0 删，其外新增于整改时段的用例 5 件。其余 23 件是 r15 扩圈确认的既存 DPY／浏览器用例，mtime 均在 r14 之前。候选内 `src/web/shell/routes.js` 沿用 r14 冻结字节，未计 B09 路径。下表 14 件覆盖整改报告提出的实际修改。
- **I2 红→绿。** §3 的八组旧断言均逐字复演。`node --import <单点装载器> --test <具名用例>`，只删除离页计时门槛使 `688-s03-offpage-timer` 1/2，候选 2/2。复原离页停止批次使 `684-offpage-batch` 0/1，候选 1/1。禁止复用旧簇 id 使 `684-group-identity` 0/2，候选 2/2。变体退出 1，候选退出 0。S-03 已入链唤醒与 G-01 旧簇换锚点仍未覆盖或通过，详见实际反例。
- **I3 消费端反证。** 删排序仅使多槽队首逆序，且实测晚轮应用提前。重放槽附加 `fact` 只改变字段集，GET、通知和游标输出不变。撤销簇主键复用直接使旧事件 id 无法在相同成员的重入后解析。变异仅在内存模块装载器，未替换任何工作树字节。
- **I4 变更清单与资格。** 候选全量按派单目录、seq 前缀和实际同名用例复核，扩圈后的 174 件 SHA-256 为 `21c04a752b07f8cc3f2345efa638478fc04ab3f14b6560a8b53ae26bdcc30815`。新增收录的四件无前缀用例均早于 r14，早先冻结的 170 件哈希、长度和 mtime 保持一致。整改在允许边界内，S-03、G-01 尚有可运行反例，且 N-04 重复规则，故增量未通过。

| 变动 | 路径 | Bytes | mtime UTC | SHA-256 |
|---|---|---:|---|---|
| 改 | `src/server/similarity/cluster.js` | 6501 | 2026-11-22T06:33:51.540Z | `807c48f187414db315295f0eb574173caf702b8b98786ebad616fa2778349481` |
| 改 | `src/server/similarity/repository.js` | 14420 | 2026-11-22T06:33:50.524Z | `e61ee6aed9dfd8de77239706770fb92fe8fb0042991c26e7ba2adbb8cce8f9d4` |
| 改 | `src/web/waterfall/similarity-session.js` | 18957 | 2026-11-22T06:38:11.224Z | `a8297bdf968f085118993db22a5735bde8662d956b7f68871e97709d1563295d` |
| 改 | `tests/integration/similarity/689-http-sse-contract.test.js` | 11273 | 2026-11-22T06:41:30.679Z | `76234e5552234ddf00b7e94c410dd309f2cc77ca7d2baf6f6d37a21f083f73a2` |
| 增 | `tests/integration/waterfall/684-offpage-batch.test.js` | 2054 | 2026-11-22T06:35:26.914Z | `6ef83176542eeccb23c21299fbbc98566bf6cdd986918884423d488702454a93` |
| 增 | `tests/unit/similarity/684-group-identity.test.js` | 4950 | 2026-11-22T06:33:37.868Z | `9835f1fcca2647e04d6026c7df0b6ac13895655fac8147fcd51820d7c685dd7f` |
| 增 | `tests/unit/waterfall/1041-slot-order.test.js` | 2724 | 2026-11-22T06:35:28.047Z | `f40aa44ed4c4a22ffd7563a473ffcb4f2583d5cde4010c9c4cd70e80eb8234e7` |
| 增 | `tests/unit/waterfall/1041-slot-shape.test.js` | 2472 | 2026-11-22T06:35:29.145Z | `deae75ea2e855a099f2215dae447783bd6f5dfbcd4d187e1f4abe0db95151a07` |
| 改 | `tests/unit/waterfall/684-retry-slot.test.js` | 2241 | 2026-11-22T06:38:06.178Z | `c0291f4c15887c7ad81411425611924b39e44c1423ab19ca0e723942240ac9e9` |
| 增 | `tests/unit/waterfall/688-s03-offpage-timer.test.js` | 4055 | 2026-11-22T06:35:25.879Z | `74c568461d40cbd15fde7bd21969d8844a4787e72bd275e94932aa91422c4f37` |
| 改 | `tests/unit/waterfall/689-notify-before-view.test.js` | 7202 | 2026-11-22T06:37:49.758Z | `0f648a1cb7b7b2d1f4f7e89918c49511f2497d8b4973c4627b466c0f45c0c5a6` |
| 改 | `tests/unit/waterfall/689-reorder-fact.test.js` | 3438 | 2026-11-22T06:37:50.947Z | `7e3757728ecb8ba8c62a10aa8b9d95077e0ecdc50dd6ea7590fe95cd2dba6c5a` |
| 改 | `tests/unit/waterfall/similarity-session.test.js` | 5722 | 2026-11-22T06:37:51.967Z | `1bedec95ba56cfc1391a5c07b7f6a8dd3c25fc91344f610b33435052bf0d2f6d` |
| 改 | `tests/unit/web/1068-selection-wiring.test.js` | 6389 | 2026-11-22T06:43:28.455Z | `d13cf9fe8be18997d5a2afe7d4e66d533c41c9c6c0aa9e033cd96d4a50c892cd` |

## §6 gate

仓根执行 `node --test`，全量末六行：

```text
ℹ tests 1337
ℹ pass 1336
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
EXIT=0
```

无全量失败需归 B09。依 `.git/hooks/pre-commit` 的十一种扩展名量实际字节，`CODE_COUNT=0`。两份仅数据 JSON 不计，`pinyin-table.json=266981` B、`tag-cn.json=388749` B。

| 校验器 | 独立复跑末行 | 退出 |
|---|---|---:|
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | 0 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） | 0 |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 | 0 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1193 | 0 |

候选实量 `similarity-session.js=18957 B`、`cluster.js=6501 B`、`repository.js=14420 B`。

收尾再取候选清单，174 件路径、SHA-256、字节及 mtime 与 §5 冻结逐行一致。

## §7 观察项

- r28 记录的会话误写已恢复。本席首尾实量均为 18,957 B，SHA-256 与派单相同。本轮探针只经 stdin 与内存装载器。
- 候选的 `changedClusterOf` 注释仍称「持久层簇 id 每次整体替换都会重发」，同成员重入已证明该句失效。本项只是注释漂移，功能性身份缺口已计 G-01。
- 浏览器用例保留在候选清单。派单 gate 为 Node 测试、体积与四校验器，本轮无新增浏览器实跑证据。
