B05M5_BUILD_REVIEW_FIRST: FAIL 1

# B05 M5 施工一审增量 r16（一审 r15 的 F-02 整改后）

## §1 结论

**F-02 未闭合（阻断 1）。** 本轮把 r15 的「连续已交付前缀」整体换成「有重试槽就不推进、否则写本轮
`completedSeq`」的水位语义，r15 点名的两个症状（跨画师空洞致游标冻结、新事件重放旧轮）确已消失；
但同一义务的另一面失守：**同一画师有更早的未交付轮、而该轮不在重试槽时（SSE 事件丢失即此形态），
后到事件把持久游标直接推到后轮序号，早轮重载后永久不再补取**。该行为 r15 的实现能正确处理、
本轮不能，属本轮换了一种漏法，F-02 义务「早轮不得跨重载漏交付」仍不成立。

权威口径（本批方案 §2.6，`artifacts/B05/m5/r9-reconstructed.md:684`）原文：
「**游标只推进到「升序未读列表中已连续处理完的最大 seq」**…**绝不按 max(旧,新) 越过未处理的更小
seq**——seq5 失败、seq6 成功 ⇒ 游标仍 < 5」。本轮 `src/web/waterfall/similarity-session.js:129-133`
写的正是被禁止的 `max(旧,新)`。

五项表态（仅增量面）：

| 项 | 结论 | 依据 |
|---|---|---|
| 1 功能完整 | **不成立** | 场景 X 真库真 HTTP 三版对照：r16/r14 丢早轮，r15 交付（§2、§3） |
| 2 模块化四子条 | 成立 | 依赖面未变、无 `extends`、`@state-holder` 0 命中、`CODE_COUNT=0`（§5、§6） |
| 3 禁止补丁套补丁 | 形式成立、行为不成立 | `advanceCursor` 是整体替换非叠加，但替换丢了 r15 已具备的正确行为（修 A 破 B），与第 1 项同源，不另计阻断 |
| 4 不给不存在的东西加判定 | 成立 | `:130` 守卫有真实触发路径（场景 Z，§3②），非死代码；未新增公开面 |
| 5 修改空间 | **不成立** | 同一事实两种解释并存：`:126-128` 注释称「有未交付轮时一律不推进」，`:130` 实际只挡重试槽内的轮（§3） |

候选：`src`＋`tests` 577 文件，排序清单（`path<TAB>SHA-256<TAB>bytes<LF>`）SHA-256
`c96212e6318e0db5acdedb337ce10bc4fbff1868fea42fcceb987c76a80ec137`
（`D:\tmp\b05m5-r16-manifest.tsv`）；相对 r15 清单（577 文件，SHA
`7ad0c481c6b60cd7ca5ffb05b704d32c75c05e1a9dcedb982ea548af1ffb5fe7`）**修改 6、新增 0、删除 0**。
仓外副本 `D:\tmp\b05m5-r16-20261121` 的 `src`/`tests` 577 行逐行比对 `COPY_DIFFS=0`。

## §2 F-02 四条复现（r15 探针原样复跑，副本 r16 字节）

### 2.1 跨画师交替（A1／B2／A3）—— 已消
`node D:\tmp\b05m5-r16-probe-f02b.mjs`（真 SQLite＋真 HTTP 补取＋真会话）：
```
A-session1 { notified: [ 1 ], cursor: '0', seqs: [ 1, 2 ] }
A-reload { notified: [ [ 1, 1 ], [ 2, 2 ] ], cursor: '2' }
B-session1 { notified: [ [ 3, 1 ], [ 5, 3 ] ], cursor: '3', seqs: { a1: 1, b1: 2, a2: 3 } }
B-reload { notified: [], cursor: '3' }
B-reload-again { notified: [], cursor: '3' }
```
游标追到 3，重载与再重载均空。r15 判定的「空洞冻结」症状不再出现。
（探针尾部 `ReferenceError: fs is not defined` 在其全部断言之后，见 §7 O-3。）

### 2.2 新事件 seq4 —— 已消
`node D:\tmp\b05m5-r16-probe-f02c.mjs`：
```
{ appliedCalls: 1, notified: [ 4 ], cursor: '4' }
```
（r15 实测为 `{ appliedCalls: 2, notified: [ 4, 3 ], cursor: '1' }`。）

### 2.3 单画师缺口（轮 1 视图失败、轮 2 成功）—— 未消
`node D:\tmp\b05m5-r16-probe-f02d.mjs`：
```
after-r1 { notified: [], applies: 2, cursor: '0' }
after-r2 { notified: [ 1 ], applies: 3, cursor: '0' }
```
与 `artifacts/B05/review-m5/B05M5-build-first-r15.md:76-81` 逐字一致：轮 2 的完成事件**仍未当场交付
轮 2**，交付的是被补取路径带上来的轮 1。带时序日志的 `b05m5-r16-probe-f02o.mjs` 同形态
（`after-r2` 的 `log` 为 `apply#3, notify:1, fetchSince:0, fetchRound:1`）。

### 2.4 真实补取路径下缺口后的轮 —— 未消
同 2.3：`after-r2` 的 `applies` 由 2 增至 3、`notified` 只有轮 1。缺口后的轮由补取路径代交付，
不是完成事件当场应用。2.3 与 2.4 是同一现象的两种问法（前者问「轮 2 是否当场交付」，后者问
「缺口后的轮由谁交付」），实得答案相同；即 r15 的这一条判定在本轮照旧成立。

### 2.5 本轮新失守：事件丢失致早轮永久跳过（阻断主证据）

场景 X：会话已运行（游标 0），轮 1 完成但 SSE 事件未送达，轮 2 事件送达。
`node D:\tmp\b05m5-r16-probe-f02h.mjs`（真 SQLite＋真 HTTP 路由＋真会话，同一探针三版对照）：
```
r16:  rounds { r1: 1, r2: 2 }
      live { notified: [ 2 ], cursor: '2' }
      reload { notified: [], cursor: '2' }
      reload2 { notified: [], cursor: '2' }
r15:  live { notified: [ 2, 1 ], cursor: '2' }
      reload { notified: [], cursor: '2' }
r14:  live { notified: [ 2 ], cursor: '2' }      // 与 r16 相同
```
服务端真值（独立探针 `b05m5-r16-probe-truth.mjs`，同环境同库形态，直读
`GET /api/waterfall/similarity/rounds?afterCompletedSeq=0`）：
```
server-truth [[1,1],[2,2]]
```
—— 轮 1 确已完成且可补取，r16 的 `reload { notified: [] }` 不是「本来就没有」。
三轮变体 `b05m5-r16-probe-f02j.mjs`：
```
r16: R3-live { notified: [ 2, 3 ], cursor: '3' }     // r1 永不交付
r15: R3-live { notified: [ 2, 1, 3 ], cursor: '3' }
```
即：r15 的实现能交付轮 1，本轮不能；轮 1 在重载后也不再补取（`completed_seq > 2` 为空）。

**缺陷一句话**：`advanceCursor` 只挡「已进重试槽」的轮，丢失的 SSE 事件不产生重试槽，后轮事件把
持久游标推到后轮序号，早轮被永久越过（`max(旧,新)`，正是方案 §2.6 明文禁止的写法）。

**可复现步骤**（仓外副本 `D:\tmp\b05m5-r16-20261121`，真 SQLite＋真 HTTP 路由＋真会话）：
① `createWaterfallEnv` 建库，同一画师 `startRound`＋`completeRound` 两轮（seq 1、2）；
② `similarity_cursor_<A>='0'`，建会话并 `start()`；
③ 只投递轮 2 的 `{kind:'similarity-complete', artistId, roundId:r2}`（模拟轮 1 事件丢失）；
④ `stop()` 后以同一持久游标新建会话，走真实勾选变化入口（等价重载），重复一次；
⑤ `node D:\tmp\b05m5-r16-probe-f02h.mjs`。

**期望 vs 实际**：期望轮 1 在其后交付（或在重载时由 `completed_seq > 游标` 补取）且游标不越过它；
实际轮 1 在本次会话与两次重载中都不再交付，游标停在 2。对照组：同一探针在 r15 上得
`live { notified: [ 2, 1 ], cursor: '2' }`（轮 1 交付，顺序为 2→1）。

**对应最高要求**：1（「不丢 seq 覆盖」的另一面：完成轮不得因事件丢失而永久漏交付）；
同时触及 5（`:126-128` 注释与 `:130` 实现给出同一事实的两种解释，见 §1 表第 5 项）。

- 机制（精确到行）：`src/web/waterfall/similarity-session.js:130`
  `if ((pendingRefresh.get(artistId) ?? []).length > 0) return;` 只在重试槽非空时拦住推进；
  `:131` 无条件 `writeSimilarityCursor(storage, artistId, completedSeq)`；`:196` 补取读的是刚被推进的
  `cursorOf(artistId)`；下游 `src/server/similarity/repository.js:172-180` 的补取条件是
  `completed_seq > 游标`，早轮被跳过。序号可稀疏的根因未变：`repository.js:303`
  `SELECT MAX(completed_seq) … FROM similarity_round`（无画师条件）。
- 变异对照：删掉 `:130` 整行后 `b05m5-r16-probe-f02h.mjs` 输出仍为 `live { notified: [ 2 ], cursor: '2' }`
  —— 该守卫**不是**本场景的防线，故「加/删守卫」这类变异无法发现本缺陷（§4.3）。

## §3 新规则边界（`if ((pendingRefresh.get(artistId) ?? []).length > 0) return;`）

**① verify 槽长期失败（早轮卡在重试槽）—— 重复交付（同属 F-02，不另计阻断）**
`node D:\tmp\b05m5-r16-probe-f02v.mjs`（真库：轮 1 永远 running、轮 2 completed seq2）：
```
live    { notified: [ 2 ], cursor: '0' }
reload1 { notified: [ 2 ], cursor: '2' }
reload2 { notified: [], cursor: '2' }
```
游标在卡住期间不动（可接受），但**已交付的轮 2 在重载时被第二次交付**（GM-320「不重复弹窗、不误报」）。
生产可达形态（轮 1 的 `fetchRound` 瞬时失败进 verify 槽、轮 2 当场交付）同结论，
`b05m5-r16-probe-f02x.mjs`：
```
live   { notified: [ 2 ], cursor: '0' }
reload { notified: [ 1, 2 ], cursor: '2' }
```
同会话内下一条事件再触发时同样重放轮 2，`b05m5-r16-probe-f02y.mjs`：
```
after r1,r2 events { notified: [ 2 ], cursor: '0' }
after r3 event     { notified: [ 2, 1, 3 ], cursor: '3' }
```
同一探针在 r15 上：`reload1 { notified: [ 2 ], cursor: '0' }`、`reload2 { notified: [ 2 ], cursor: '0' }`
—— 该面 r15 亦存在（且每次重载都重复），非本轮引入；本轮把它从「每次重载都重复」收窄到
「重载一次后停在轮 2」，但未消除。它属 F-02「重载后重复应用旧轮」的义务，故随 F-02 一并计未闭合；
主证据仍是 §2.5 的早轮永久越过。

**② 同一画师两轮同时待重试 —— 成立**
`node D:\tmp\b05m5-r16-probe-f02e2.mjs`：
```
B-while-failed  { notified: [], cursor: '0', applies: 0 }
B-after-recover { notified: [ 1, 2 ], cursor: '2', applies: 4 }
C               { notified: [ 2, 1, 3 ], cursor: '3', applies: 6 }
```
守卫挡住推进、恢复后按序各交付一次。该支是 `:130` 的真实触发路径（第 4 项非死代码）。

**③ `superseded` 后被补取的顺序 —— 成立**
`tests/unit/waterfall/1041-cursor-prefix.test.js:101-134` 第 2 条覆盖「先失败入槽、后轮当场应用、
重载从缺口补取」，实跑绿（§6.1）。

结论：新规则在「失败轮确实进了重试槽」时正确，在「事件丢失／未进重试槽」时把早轮永久越过（①之外），
且对已交付轮会在重载时重复交付（①）。

## §4 用例真实性

**4.1 四条重写用例真的走补取路径**
`tests/unit/waterfall/1041-cursor-prefix.test.js:43-53` 的 `fakeServer().fetchSince` 现按画师、
严格大于游标、升序返回**非空**轮集（r15 判定的「桩空集绕开路径」已修）；第 4 条
`:163-249` 用真 SQLite＋真 HTTP＋真会话。实跑 4/4 绿：
```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ 1041 跨画师交替完成：游标追到本画师最新水位，重载补取为空
✔ 1041 单画师缺口：游标停在缺口前，重载后两轮各交付一次
✔ 1041 新完成只应用一次：游标已到 3，来 seq4 不得重放旧轮
✔ 1041 真实补取路径：全局序跨画师跳号时游标仍到末轮，新会话补取为空
ℹ tests 4  ℹ pass 4  ℹ fail 0
```

**4.2 四条均不覆盖场景 X（本轮用例盲区）**
第 1 条＝早轮已交付后游标追平；第 2 条＝早轮失败**已进重试槽**；第 3 条＝无缺口；第 4 条＝两轮都经
补取交付。没有一条构造「早轮完成但事件未达、且未进重试槽」，故 §2.5 的回归无用例可钉。

**4.3 变异反证（副本内做，全部 `RESTORED=true`）**
```
换回 r15 连续前缀实现   → 1041-cursor-prefix 2/4 红（'1' !== '3'，第 1、4 条）  D:\tmp\b05m5-r16-mut-old.log
删掉 :130 守卫          → 1041-cursor-prefix 1/4 红（第 2 条）                  D:\tmp\b05m5-r16-mut-nogate.log
删掉 :130 守卫          → f02h 仍输出 live { notified: [ 2 ], cursor: '2' }      （守卫非本场景防线）
```

**4.4 `689-reorder-ignore-page.test.js` 删 `sequenceOf` 未削弱断言**
删后 6,133 B；「前端不持有可见序」仍由 `tests/unit/web/689-document-reorder.test.js:49`
（`typeof session.provideSequence === 'undefined'`）承担。变异：给会话加回 `provideSequence`
→ 该文件 1/5 红（`actual: 'function', expected: 'undefined'`，EXIT=1）→ 断言非恒真。`rg -n
"provideSequence|sequenceOf|pageSlice" src tests` 仅剩两处注释/该断言文本，无活输入。

**4.5 `1041-apply-result.test.js` 仅注释**
2,683 → 2,690 B，差异只在 `:9` 一行注释；两条断言未动（实跑见 §6.1）。

**4.6 申报集与实测不符（非阻断，见 §7 O-1）**
派单申报 4 个路径，实测 6 个；另有 `src/server/crawl/round-read-repository.js`（3,406→3,345）与
`tests/integration/waterfall/756-recovery-filter.test.js`（6,875→6,709）未申报。

## §5 结构四项（只判本轮 6 个改动文件）

- **依赖接口不依赖实现**：`similarity-session.js:12-13` 仍只 import `./similarity-model.js`、
  `./similarity-api.js`；未新增跨域深引用。`round-read-repository.js` 的改动是**收窄**导出投影
  （`recoveryRoundsForArtist` 只出 `{id}`，`SELECT id`），消费方 `waterfall/repository.js:190-193`
  只用 `r.id`，不读存储列名。
- **单一职责**：移走「完成事实的一次性消费与视图刷新编排」，`start`/`stop`/`handleWaterfallEvent`/
  `subscribeApplied` 全部一起失效（共灭）。本轮只改「游标何时推进」这一条内部事实，未加第二职责。
- **组合优先于继承**：6 个文件 `rg -n "extends"` 0 命中（EXIT=1）。
- **状态纪律**：`deliveredSeqs` 已删（净减）；`rg -n "@state-holder" src` 0 命中，
  `export-contract` `state=0`，两者一致。`cursors`/`consumedRounds`/`pendingCompletions`/
  `pendingRefresh` 仍是 `createSimilaritySession` 闭包内实例状态，非模块级。

结构四项成立；阻断只在功能面。

## §6 gate 复核（全部自己跑）

**6.1 `node --test`（产品仓根）**
```
ℹ tests 1216
ℹ suites 0
ℹ pass 1215
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
EXIT=0
```
（日志 `D:\tmp\b05m5-r16-node-test.log`、`-node-test2.log`，两次同结果。仓根会扫
`artifacts/B03/snapshots/**` 归档用例，故与「产品面」口径需分开标注。）

**6.2 单文件体积（钩子扩展名）**
```
CODE_COUNT=0
```
关键文件：`WaterfallPage.vue` 18,536 B／387 行／最长行 117；`similarity-session.js` 12,734 B／273 行；
`1041-cursor-prefix.test.js` 10,675 B；`689-reorder-ignore-page.test.js` 6,133 B。
`WaterfallPage.vue` 较 r15（18,536 B）无变化，非压缩所得。

**6.3 四校验器**
```
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
node tools/verify-readers.mjs           → PASS ZERO-READER keys=1095
```

**6.4 归属快照**
```
node tools/export-contract.mjs --out D:\tmp\b05m5-r16-contract2.json
SNAPSHOT modules=231 seq=29/30 missing=2 state=0
  missing seq: 124,125
```

**6.5 e2e 门禁（仓外副本 `D:\tmp\b05m5-r16-20261121`，`artifacts/B05/m5/build/run-e2e-1068.ps1`）**
```
=== stale cleanup: skipped (拒绝访问 ) ===
✓ built in 16.58s
=== vite exit: 0 ===
=== expected tests: 3 ===
=== report: D:\tmp\r275-e2e-1068\results-9917565f9d0d46e198018a5e7d49513c.json ===
=== teardown: released port 15199 after 3/3 result lines ===
=== runner exit: 0 ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 errors=0 (spec tests=3) ===
exit 0
SCRIPT_EXIT=0
```
（`stale cleanup: skipped` 是本沙箱 `Get-CimInstance` 被拒的既有降级路径，非缺陷。）

**6.6 写面自证**
产品仓 `src`/`tests` 577 个文件重算哈希与 `D:\tmp\b05m5-r16-manifest.tsv` 比对 `PRODUCT_DIFFS=0`；
`artifacts/B05/review-m5/` 下仅本报告为新增，未改 `src/`、`tests/`、`ledger/`、其它 `artifacts/`，未提交。

## §7 观察项（非阻断）

- **O-1 两个未申报改动**：`src/server/crawl/round-read-repository.js`（3,406→3,345）与
  `tests/integration/waterfall/756-recovery-filter.test.js`（6,875→6,709）。二者是 S-01 收尾：
  `round-read-repository.js:47-55` 把 `SELECT id, kind, started_at` 收窄为 `SELECT id`、映射只留
  `{id}`（唯一消费方 `waterfall/repository.js:193` 只用 `r.id`）；`756-recovery-filter.test.js:98-121`
  把「抽掉 `getRound`」改为「抽掉公开投影 `roundFacts`」。变异 `roundFacts` 的 `startedAt` 改名后
  `756` 2/2 红（`D:\tmp\b05m5-r16-mut-s01.log`，`RESTORED=true`）→ S-01 证据未削弱，反而更贴判据面。
  未申报属记账缺口，不影响本轮结论。
- **O-2 派单字节数与实测不符**：派单写 `689-reorder-ignore-page.test.js` 6,709 → 6,133；实测 r15 起点
  为 6,293（`D:\tmp\b05m5-r15-20261121`），终点 6,133。
- **O-3 探针尾部清理 bug**：`b05m5-r16-probe-f02b.mjs`／`-f02d.mjs` 末尾 `fs.rmSync` 缺 `import fs`，
  报 `ReferenceError`，发生在其全部 `console.log` 之后，不影响 §2 输出。
- **O-4 一个探针作废**：`b05m5-r16-probe-f02l.mjs` 因两次 `startRound` 命中同一 running 行
  （`repository.js:80` `related_round_id IS ? AND status='running'` 复用）导致轮 id 冲突，其输出不作证据；
  同场景已用 `b05m5-r16-probe-f02p.mjs`（clean 数据）替代。
- **O-5 用例盲区**：`1041-cursor-prefix.test.js` 四条均未覆盖「事件丢失且早轮未进重试槽」，
  建议随 F-02 整改补一条（真库＋真 HTTP，断言早轮仍被交付且游标不越过它）。
- **O-6 余量**：`WaterfallPage.vue` 18,536 B，距 20 KB 上限余 1,464 B。
- **O-7 快照口径（存量）**：`export-contract state=0` 不枚举 `store.js`／`panel-stream.js` 两处既有豁免的
  模块级 `let`，快照不能当模块级可变状态的完整清单。
