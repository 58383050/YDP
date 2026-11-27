# B04 · M3+M4 整改 r12 — M3M4-FR10-E01 唯一阻断修复

只修功能、不碰描述层。修前 r8—r11 工作树保留；本单仅修 r10 一审 `FINAL: FAIL/1` 的 FR10-E01。

## ① 候选哈希前后

命令 `node D:/tmp/srfixhash3.cjs | tail -1`（候选集 83 件，不含 task-event-repository.js／page-facts-backfill.test.js／fill.json／rule-table.md，故四者变化不影响该哈希）：

```
修前 TOTAL_BYTES=645399 FILES=83 MISSING=0
修后 TOTAL_BYTES=645394 FILES=83 MISSING=0
```
Δ−5 B 全部来自候选集内两件：`engine.js` −12 B、`main.js` +7 B。

## ② FR10-E01 复现（先写反例再修，顺序不倒）

反例 `D:/tmp/r12-repro.mjs` 于改代码前写就并实测；纯生产编排（setupCrawl→createTestEngine→runTasks→queue.submit→enqueueRescan→createBackfill→settlement/counters），构造「同 work 两个未结算轮」：

**修前实测**（旧 `recordPageFact` JOIN + `ORDER BY w.id DESC, t.id DESC LIMIT 1` 猜轮）：
```
TWO_UNSETTLED_ROUNDS_SAME_WORK= true
EVENTS= [{"id":1,"task_id":1,"kind":"page_facts_pending"},{"id":2,"task_id":2,"kind":"page_facts_pending"},{"id":3,"task_id":2,"kind":"page_facts_known"}]
KNOWN_EVENT_TASK_IDS= [2]
JUDGE= {"round":1,"totalKnown":false,"newPages":null,"unknown":1}
JUDGE= {"round":2,"totalKnown":true,"newPages":1,"unknown":0}
VERDICT_BEFORE_BUG= true (本轮 totalKnown=false + 他轮 newPages=1)
```

**修后实时**（`node D:/tmp/r12-repro.mjs after`）：
```
TWO_UNSETTLED_ROUNDS_SAME_WORK= true
EVENTS= [{"id":1,"task_id":1,"kind":"page_facts_pending"},{"id":2,"task_id":2,"kind":"page_facts_pending"},{"id":3,"task_id":1,"kind":"page_facts_known"},{"id":4,"task_id":2,"kind":"page_facts_known"}]
KNOWN_EVENT_TASK_IDS= [1,2]
JUDGE= {"round":1,"totalKnown":true,"newPages":1,"unknown":0}
JUDGE= {"round":2,"totalKnown":true,"newPages":1,"unknown":0}
ALL_KNOWN_ON_OWN_TASK= true
VERDICT_AFTER_FIX= true (两轮都 totalKnown=true，本轮新页数不外溢)
```

旧签名删除证据：`node D:/tmp/r12-repro.mjs before` → `ERR_INVALID_ARG_TYPE`（旧 `recordPageFact({workId,source})` 不存在，未留兼容层）。

## ③ 改法 `文件:行` + 换名/净行/层数自证 + 五项表态

**改法**
- `src/server/crawl/task-event-repository.js:19-21` `recordPageFact({taskId,workId,ts,kind})` → 显式目标任务，经 `appendTaskEvent`。
- `task-event-repository.js:30-42` `recordPageFactForWork({workId,source,ts,kind})`：按 `crawl_work` 查全部未结算轮，逐轮取本轮任务行写一条；规则边界注释在 `:25-29`。
- `src/server/crawl/engine.js:54,56` 传 `taskId: task.id`，不再让仓库猜。
- `src/server/main.js:107` 补捞回调改 `recordPageFactForWork`。
- `tests/integration/crawl/page-facts-backfill.test.js:29` `wireFacts` 同型接线；`:186` ⑥ 双轮并存各写一条互不污染；`:234` ⑦ 0 轮返回 `[]`、事件数 0。
- `src/server/crawl/settlement.js` **不动**（9942 B，与 r12 基线逐字节一致）。

**换名测试**（全仓 grep）
- 旧猜轮签名 `recordPageFact({ workId, source` 可执行调用 = 0；可执行 `ORDER BY w.id DESC … LIMIT 1` = 0（唯一命中 `task-event-repository.js:27` 是「已删除」注释）。
- 新 `recordPageFact` 定义 1（`:19`）/ 执行调用 3（`engine.js:54,56`、测试 `:215`），全带 `taskId`。
- `recordPageFactForWork` 定义 1（`:30`）/ 执行调用 3（`main.js:107`、测试 `:29,:249`）。
- 两写面唯一经 `appendTaskEvent`（`:20,:39`），无第二份 INSERT；`backfill.js:25` 回调 `{workId,source}` 签名未变。

**净行数**（r12 基线 `@v2` → 现，同 `wc -l`）
```
task-event-repository.js   66→77  +11
engine.js                 174→174  ±0  (内联, −12 B)
main.js                   362→362  ±0  (内联, +7 B)
page-facts-backfill.test.js 181→256 +75  (2 用例)
settlement.js             145→145  ±0  (字节一致)
```
产品源码净 +11 行；无行平移。

**层数**：两条写路径均 `调用方 → repository 写面 → appendTaskEvent → crawl_task_event`（3 跳不变）；`repository.js:7,:153` 组合 `createTaskEventRepository({one,all,run})` 未动；读路径 `settlement.latestPageFactEvent → listTaskEvents` 未动；0 新文件／0 新模块／0 新表／0 新事件类。task-event-repository.js 是 r11 既有未跟踪文件，非本单新建。

**五项逐条表态**
1. 功能完整：反例修前复现、修后收敛（②），2 条新用例＋4 回归 19/19 绿＋全量 836/0 fail（④），唯一阻断 closed=1/1。
2. 模块化：`main.js` 19969 B ≤20000 无需拆分；单文件 count=0（④）；依赖单向，领域可脱离 UI 测试。
3. 禁止补丁套补丁：旧猜轮分支整体删除（before 报错证无兼容层）；同一规则只一个权威写面；无覆写/旁路。
4. 禁止给不存在的东西加判定：0 轮返回 `[]` 不写/不建任务/不预填（⑦）；任务行缺失跳过该轮；无不可达分支、无回退。
5. 良好修改空间：仅内联改＋一文件内拆两写面；target task 由调用方显式给一次，不在多处重复表示；未扩散描述层改动。

## ④ gate 输出

```
node --test <4 回归文件>            → tests 19 / pass 19 / fail 0
node --test（全量）                 → tests 836 / pass 835 / fail 0 / cancelled 0
Get-ChildItem src,tests … >20000   → OVER_20000_COUNT=0
node tools/verify-batch-plan.mjs    → PASS V1–V7
node tools/verify-schedule.mjs      → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 → PASS BATCH-TABLE B04
node tools/verify-readers.mjs       → PASS ZERO-READER keys=801
node D:/tmp/srfixhash3.cjs | tail -1 → TOTAL_BYTES=645394 FILES=83 MISSING=0
```

## ⑤ 改动文件／指针／main.js 字节

改动 4 文件（探针 `D:/tmp` 在仓外）：
```
task-event-repository.js   3541 → 4409 B
engine.js                  9660 → 9648 B
main.js                   19962 → 19969 B
page-facts-backfill.test.js 11306 → 17242 B
settlement.js              9942 → 9942 B（不动）
```

指针（无需重映射：结构性改动的两文件 0 引用，`engine.js`/`main.js` 内联改无行平移）：
```
BYTE_SELFCHECK fill.json bytes=316878 sha256=ed7c141f… equal_to_r12_baseline=true tokens_changed=0 judgment_field_diffs=0 loc_changes=0 remap_needed=0
既有 r11 pointer-final.mjs → BYTE_IDENTICAL 7/7 / IN_RANGE_CHECK checked=17 over_eof=0 / POINTER_FINAL PASS
全量 IN_RANGE_CHECK checked=240 over_eof=0 unresolved=0（D:/tmp/r12-pointer-check.mjs）
```
`rule-table.md` 仅经 `node tools/export-batch-table.mjs B04` 重生成：`B04：315 条，已判定 315，未判定 0`；sha 前后同为 `8d0dbe86…` / 868066 B（无内容变化）。

`main.js` **19969 B**（余 31 B，≤20000），未触发拆分，故无需按功能边界拆组合根。

M3M4 SR-FIX R12 DONE closed=1/1
