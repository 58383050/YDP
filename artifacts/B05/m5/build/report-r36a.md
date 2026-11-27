# report-r36a · B05 M5 会话侧整改（S-03／N-01／N-02／N-03）

依据：`artifacts/B05/review-m5/B05M5-build-second-r14.md`（S-03 未闭合、新阻断 N-01／N-02／N-03）；
原文 `artifacts/B05/m5-plan.md:689`／`:692④`。改动面仅 `src/web/waterfall/similarity-session.js`
与本批 seq 用例；未触碰 `src/server/**`、`src/server/misc-search/**`、`src/web/misc-search/**`。

## F1（S-03）离页不排定时器；最后一位订阅者注销即清定时器

改法（`similarity-session.js`）：

- `scheduleRetry`（现 `:158-160`）：`if (appliedSubscribers.size === 0) return;`——槽保留、不排定时器。
- `subscribeApplied`（现 `:363-372`）：注销回调先 `delete`，`size === 0` 时 `clearTimeout` 并 `clear()`
  本会话全部画师的 `refreshRetryTimers`；槽不动，回挂由 `flush` 重放。

用例 `tests/unit/waterfall/688-s03-offpage-timer.test.js`：

- `S-03 离页：核证失败不排定时器、槽保留；回挂后由 flush 重放恰一次`
  （零订阅核证失败 → `timers=[]`、游标不动；回挂 `flush()` → `applied=1`、通知 1 条、游标推进到 1）。
- `S-03 已挂载失败后注销最后一位订阅者：定时器被清，不再定时重取`
  （挂载失败 → `timers=[5000]`；`off()` → 同一 timer `active=false`、无新定时器；回挂 `flush` 仍交付）。

## F2（N-01）离页时普通批次继续前进，游标照常推进

改法：

- `consumeRound` 的 `unmounted` 分支（现 `:208-211`）：`queueForRetry(..., { phase: 'view', attempts })`
  后 `return 'consumed'`（该轮已交付、已进 `consumedRounds`）；返回值集合收敛为
  `'consumed'｜'skipped'｜'failed'｜'aborted'`。
- `drainPending`（现 `:227-240`）：删 `paused` 汇聚与返回——离页不再是上层停止信号，待办照常出队。
- `flushForArtist`（现 `:266-279`）：删 `:259`／`:264` 对 `'paused'` 的停止判断（只剩 `failed`／`aborted`），
  ④ 只保留「游标未建立不取批次」；批次循环 `:296` 的 `stop` 条件去掉 `'paused'`。
- `drainRefresh` 的 view 分支仍 `return 'paused'`（`:130-131`）：只表示本轮停止槽重放（槽留待回挂），
  调用方不再据此停止批次。

用例 `tests/integration/waterfall/684-offpage-batch.test.js`：

- `N-01 离页两轮：R5、R6 都交付、水位到 6；回挂后两条 view 槽中各重放一次`
  （游标 4、两次 `flush()` 无订阅者 → `notices=[[1,5,5],[1,6,6]]`、游标 `6`；回挂后 `applied=2`、
  通知不重复、游标不重写）。

同步修正锁定旧行为的断言（逐条说明，均不在 8 条受保护断言内）：

- `tests/integration/similarity/689-http-sse-contract.test.js:218`：`writes=[]` → `[[similarity_cursor_1,'5']]`。
  理由：该夹具已建水位 0 且补取能返回 seq5，视图未挂载不是 `:692③` 排除批次的条件；`N-01` 要求游标
  照常推进。受保护的相邻断言 `:219`（通知轮号恰为 `[77]`）行号与内容原样保留，只改 `:218` 的游标口径，
  并保留「同一轮只写一次」。
- `tests/unit/waterfall/689-notify-before-view.test.js:122`：`cursor '0'` → `'10'`（离页交付两轮后照常推进）。
- `tests/unit/waterfall/similarity-session.test.js:106`：`'0'` → `'9'`；夹具改为第 5 轮在回挂后才完成
  （否则离页首趟批次就会读到它，与用例「先 4 后 5」的输入不符）。
- `tests/unit/web/1068-selection-wiring.test.js:59`：`writes=[]` → `[['similarity_cursor_1','10']]`；夹具
  改为按真实到达节奏补入第 11 轮／画师 2。受保护的 `:60`（`notified=[10]`）与 `:71`（`applied=3`）未改。
- `tests/unit/waterfall/689-reorder-fact.test.js:56`「首次重试等待 5000ms」：加挂订阅者——
  本条证「已挂载时首次重试 5000ms」，离页零订阅不排定时器由 S-03 用例接管。

8 条受保护断言的行号与内容均未变：`1041-apply-result:45`／`:68`、`1041-cursor-prefix:133` 组、
`1041-verify-retry:88`／`:182`、`1068-selection-wiring:60`（`:59` 的写入口径改动后 `:60` 仍是
`notified=[10]`）、`689-http-sse-contract:219`（`:218` 的写入口径改动后 `:219` 仍是通知轮号断言）、
`689-document-reorder:104`。

## F3（N-02）槽按 roundId 升序

改法：`queueForRetry` 新槽 `push` 后 `rows.sort((a, b) => a.roundId - b.roundId)`（`:91`）；同一
`roundId` 仍只更新 `attempts`／`phase` 不重复入列。槽类型注释同步为
`artistId -> [{ roundId, attempts, phase }]`。

用例 `tests/unit/waterfall/1041-slot-order.test.js`：

- `N-02 多槽按 roundId 升序：R2 先到、R1 后到，回挂后两条槽各重放一次`
  （离页依次送 R2、R1 → 通知按到达序 `[2,1]`（对照输入）；回挂后 `applied=2`、通知不重复）。
- `N-02 槽内升序的唯一权威是入槽排序：删掉该行即回到到达序`（源码侧断言 `rows.sort(...)` 存在；
  删除该行即红）。

说明：`applied` 回调无参（GM-319/320），视图侧重放顺序无事件身份可观测，故升序只在其唯一权威
（入槽排序）上判定，另由行为侧证明「多槽真实存在且各重放一次」，不以不可观测的顺序编造断言。

旧的 `tests/unit/waterfall/684-retry-slot.test.js` 第二条断言（`assert.doesNotMatch(source, /\.sort\(/)`
「槽内至多一项」）正是 r13 删除排序的前提，现与 N-02 直接冲突，已删除并在文件头注明新规则
（不在 8 条受保护断言内）；其「只重放当前失败点」的行为断言保留且仍绿。

## F4（N-03）槽不保存整份完成事实

改法：`queueForRetry(artistId, roundId, { phase = 'verify', attempts = 0 })`；槽元素只有
`{ roundId, attempts, phase }`。两处 view 再入槽（`drainRefresh:132`、`consumeRound:206/210`）显式传
`phase: 'view'`，出槽不再回传 `item.fact`。`consumeRound` 的局部 `completed` 保留（通知与判重仍用）。

用例 `tests/unit/waterfall/1041-slot-shape.test.js`：

- `N-03 槽字段只有 roundId/attempts/phase：视图重放不重取完成事实`（首次视图失败后恢复 → `GET` 仍 1 次、
  `applied=2`、通知 1 条）。
- `N-03 入槽与槽更新都不携带 fact 字段`（槽字面量恰三项；源码无 `fact:`／`item.fact`／`existing.fact`）。

## 红 → 绿

- 红（本单改前，四条新用例中 5 条断言失败，另 2 条为不可区分的结构位）：
  `S-03 离页…`（`timers` 实得 `[{ms:5000,active:true}]`）、`S-03…注销…`（timer 仍 active）、
  `N-01 离页两轮…`（缺 R6）、`N-02…入槽排序`（无 `rows.sort`）、`N-03 入槽…fact`（存在 `fact:`）。
  与 r14 §3 的 S-03／N-01／N-02／N-03 探针实测同源。
- 绿：`node --test tests/unit/waterfall/688-s03-offpage-timer.test.js
  tests/integration/waterfall/684-offpage-batch.test.js tests/unit/waterfall/1041-slot-order.test.js
  tests/unit/waterfall/1041-slot-shape.test.js` → `7 pass / 0 fail`。

## Gate

| 项 | 结果 |
|---|---|
| `node --test` | `tests 1337 / pass 1336 / fail 0 / skipped 1` |
| 首次全量跑的一次失败 | `tests/integration/account-health/sse.test.js:43` `TypeError: bad port`；单跑该文件 `3 pass / 0 fail`，重跑全量 `0 fail` → 环境端口瞬时冲突，不归属本单 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1193` |
| 单文件体积（钩子扩展名） | `HOOK_COUNT=0` |
| 单文件体积（AGENTS §6 无过滤命令） | `COUNT=2`，均为既有 `.json` 数据表（`src/server/pinyin-table.json`、`src/server/tag-cn.json`，早于本单，非钩子覆盖扩展名，不属本单） |
| `src/web/waterfall/similarity-session.js` | `18957 B`（≤ 20000） |

## 五项自证

1. 功能完整：S-03／N-01／N-02／N-03 各有前置用例（4 文件 7 条）与绿态实跑；未丢 seq 覆盖。
2. 模块化：改动只在会话编排模块与其用例；未新增导出面、未新增全局可变状态，定时器仍由
   `refreshRetryTimers` 单一持有。
3. 禁止补丁套补丁：四条规则各改在原职责点（入槽、定时器、注销、离页分支），无旁路/兼容层。
4. 不给不存在的东西加判定：删除 `drainPending` 的 `paused` 汇聚、`consumeRound` 的 `'paused'`
   返回值与批次 `stop` 的 `'paused'` 分支（已不可达）；未新增无调用方的公开面。
5. 修改空间：`fact` 的入槽/回传在三处重复表示已收敛为一处（槽不再存完成事实）；升序只在入槽一处。
