B12_M2_BUILD_FIX_R3: PASS

## §候选对齐

- 当前候选＝r5 的 D 标签撤销回绑修复（`src/server/attribution/undo.js`）＋已授权 5-seq r4 的 `confirm.js` 证据谓词收紧与两条 833 用例（`artifacts/dispatch/B12-m2-build-fix-r4.md`、`artifacts/B12/m2-build-fix-r4.md`）。后一部分是**并行已授权改动**，不属于本 r5 新改法；本轮只对齐报告与门禁复跑。
- 当前指纹（SHA256）：
  - `src/server/attribution/confirm.js`：`97123C435260219F50F901546B7A88FF3E311CB6DA5DA357FEE0D93932F53CC8`
  - `src/server/attribution/undo.js`：`AE1C5C849A30ABB62F9E6E0042F6391552A07DA939E7CD35F5451597A93C5841`
  - `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs`：`4FC92BA06C724C27AA17DBF4335B6C721FA14413BFAB0A281E3983D1C3BBF46A`
  - `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs`：`EFCE4A5E1252BA5902D8ACDC19145564C41896F6A653F598195572028DAC38F3`

## §闸门判据

- 证据谓词：`src/server/attribution/confirm.js:27-42` 的 `correctionSourceFacts`：只认事项自身 append-only `evidence` 中的来源事实；`type` 只允许 `source`（历史条目可省略 type），且必须携带 `sourceId` 或 `authorUid`；`participant_update` 等审计元数据不算证据。该收紧来自已授权 5-seq r4，不是 r5 新改法。
- 修正事项识别：`src/server/attribution/confirm.js:44-51`。`isCorrectionItem(item)` 不接收 `payload`：
  - `artist_label` 且 subject 为 `u-d-*`：D 标签修正，纳入证据闸；
  - `account_ownership` 且 subject 为 `p:<id>` 或 `u-(p|d)-*`：P UID 修正，纳入证据闸；
  - 作品 PID 上的 `artist_label`：普通建关联，不纳入修正闸，避免误拦 483 的正常建关联。
- 唯一权威闸口：`src/server/attribution/review.js:151-154`，在进入任何 kind 写入体之前判定，缺明确证据抛 `400 correction_evidence_required`。
- 普通标签写入：`src/server/attribution/confirm.js:119-128` 先 `snap(pid)` 再取 `before = { ownership: taken(), itemStatus }`，修复 r3 的空撤销快照。
- D 标签写入：`src/server/attribution/confirm.js:107-118` 在证据闸通过后，用既有唯一绑定写路径 `writeBinding(identityRepo, { platform: 'd', accountUid: subjectKey.slice('u-d-'.length), origin: 'manual' })` 改绑到 `correctArtistId`，并记录旧 D 账号快照 `before.accounts`。
- `account_ownership` 正常绑定：`src/server/attribution/confirm.js:185-191` 保留原字段校验，不再重复证据校验，由顶层闸口一处判定。
- `PF_CURRENT.json` PF-005（refs `Q1-Q3;S10-2-B`）的义务「只有经人工批准与明确证据才能形成有效关联」由同一闸口覆盖 P UID 与 D 标签两条修正路径。

## §死字段处理

- `dLabelCorrection` 已从源码与用例全部删除：`rg -n "dLabelCorrection" src tests` 退出码 1、零命中。
- `confirmArtistLabel` 不再读取调用方自报修正字段；修正与否只由事项 kind＋subject 形态决定。

## §重复校验收拢

- 只保留 `src/server/attribution/review.js:151-154` 一处权威证据闸；`confirm.js` 的标签写入体与账号写入体不再各自重复证据校验。
- `isCorrectionItem(item, payload)` 改为 `isCorrectionItem(item)`；无意义 `payload` 形参已删除。

## §r4 · F-03 普通标签撤销快照

- 改动：`src/server/attribution/confirm.js:119-122`。普通作品 PID 分支先 `snap(pid)`，再构造 `before`；`before.ownership` 现在包含确认前快照。
- 用例：`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:186`「833 普通作品标签确认后撤销恢复确认前归属」。真 HTTP＋同库，确认后 `mainArtistId=correct`，撤销后事项回 `open`、作品归属回到确认前的 `null`，`restored=true` 有实际恢复。
- 红态（修复前）：`AssertionError: 0 !== 1`（`before.ownership.length` 为 0）。
- 绿态：见 §技术出口表第 1 行。

## §r4 · F-02 D 标签旧绑定改绑

- 改动：`src/server/attribution/confirm.js:107-118`。D 标签修正事项不再只 `setItemStatus('resolved')`；批准后经 `writeBinding` 把 D 账号改绑到正确画师，旧画师绑定消失，账号不存在时按既有语义创建。
- 用例：`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:155`「833 D 标签修正带明确证据后把旧 D 绑定改到正确画师」。先由旧画师建立 `platform='d'` 绑定，追加明确证据后确认，读回断言旧画师列表为空、正确画师列表为该账号。
- 生产探针（实际 `main.js`＋临时 SQLite＋第二连接读库）：

```
LABEL_DENIED 400 correction_evidence_required [ 2 ]
LABEL_APPROVED 200 [ 1 ] correct=1
```

- 红态（修复前）：`AssertionError: 2 !== 1`（旧绑定仍在，账号数 2）。

## §r4 · W-01 单测缺证据负例

- `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:21-69`：P UID 修正先发 `other_note`，再在追加证据前发 `confirm`，断言 `400 correction_evidence_required`、`open`、无绑定、无 applied confirm；随后追加证据并确认成功。
- `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:71-114`：D 标签用例改为真实 `artist_label` + `u-d-833-label`，先 `other_note`，再缺证据 `confirm` 断言 `400`／`open`；追加证据后确认 `200`／`resolved` 并读回 D 绑定。
- 该文件不再只用 `other_note` 放行方向冒充闸门拦截证据。

## §r5 · D 标签撤销回绑（已闭合）

- 改动：`src/server/attribution/undo.js:7-13` 提取 `shouldRestoreBinding(decision, item)`，把「新建→解绑；改判→按 `before` 绑回原画师」的既有语义复用到 `account_ownership` 与 `artist_label` + `u-d-*`；`:38-58` 只保留这一处绑定恢复分支，复用既有 `writeBinding`／`unbindAccount`。
- 用例：`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:207`「833 D 标签确认撤销把旧绑定恢复并移除新绑定」。真 HTTP＋同库：旧画师建立 D 绑定→确认改绑正确画师→撤销后事项 `open`、decision `undone`、账号 `artist_id` 恢复旧画师、正确画师不再持有该账号。
- 生产探针（实际 `main.js`＋临时 SQLite＋第二连接读库）：

```
D_APPROVED 200 [ 1 ]
D_UNDO 200 true [ 2 ] expected=2
D_CREATED 200 [ 1 ]
D_CREATED_UNDO 200 true 0
```

- 结论：r4 的 D 标签撤销 **WARNING/未覆盖已闭合**；`confirm.js`／`review.js` 本轮未改动。

## §实测

r4 红态先跑（新增 F-03／F-02 用例、实现未改）：

```
✖ 833 D 标签修正带明确证据后把旧 D 绑定改到正确画师
AssertionError: 2 !== 1
✖ 833 普通作品标签确认后撤销恢复确认前归属
AssertionError: 0 !== 1
✖ 833 D 标签修正须人工批准并带明确证据，事前只保留待核
AssertionError: 0 !== 1
```

r5 红态先跑（新增 D 撤销用例、`undo.js` 未改）：

```
✖ 833 D 标签确认撤销把旧绑定恢复并移除新绑定
AssertionError: 1 !== 2（撤销后仍归正确画师）
```

当前候选绿态 833 两份用例（14 条）：

```
node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs
tests 14 / pass 14 / fail 0
```

当前生产探针（r5 指纹）：

```
D_APPROVED 200 [ 1 ]
D_UNDO 200 true [ 2 ] expected=2
D_CREATED 200 [ 1 ]
D_CREATED_UNDO 200 true 0
D_INDEPENDENT_R4_CASE ✔ 无关证据类型（participant_update 审计元数据）不得授权身份修正
D_INDEPENDENT_R4_CASE ✔ D 标签撤销后两名画师的绑定集合回到确认前
```

`decisions-*.test.js` 回归：`tests 21 / pass 21 / fail 0`。

串行全量首轮出现一次 `tests/integration/import/783-cover-drain.test.js` 的 `busyCount` 时序断言失败；按派单对该偶发项逐条单跑 3 次，分别为 `pass 1 / fail 0`，均未改其代码。随后在当前指纹上重跑串行全量：`1..2292`、`# tests 2292`、`# pass 2291`、`# fail 0`、`# skipped 1`。

## §技术出口表

| # | 出口 | 实测末行／结果 |
|---|---|---|
| 1 | 833 两份用例单跑 | `tests 14 / pass 14 / fail 0` |
| 2 | `decisions-*.test.js` 回归 | `tests 21 / pass 21 / fail 0` |
| 3 | 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` | `1..2292`、`# tests 2292`、`# pass 2291`、`# fail 0`、`# skipped 1`；783 单跑 3 次 `pass 1 / fail 0` |
| 4 | `npm run build` | `✓ built in 17.92s`、`EXIT=0` |
| 5 | 12 个代码后缀 >20000 B | `COUNT=0` |
| 6 | 四校验器 | `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1755` |
| 7 | `node tools/export-contract.mjs --seqs 833 --out <tmp>` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

## §合规声明

- 未新增 `extends`。
- 未新增未登记全局／模块级可变状态。
- 未加兼容层或第二绑定写路径；D 改绑复用既有 `writeBinding`。
- 未提交。
- 本次改法未违反最高要求第 2 项：依赖仍为 `review.js` 单向调用 `confirm.js` 导出函数；证据谓词与识别函数为纯函数；两个改动文件均低于 20 KB。
- 本次改法未违反最高要求第 3 项：证据闸只有 `review.js:151-154` 一个权威实现，D 绑定只有 `writeBinding` 一个写路径。
- 本次改法未违反最高要求第 4 项：删除无调用方的 `dLabelCorrection` 分支与未使用形参，未添加不可达分支。
- 本次改法未违反最高要求第 5 项：修正识别、证据判定、D 改绑各一处表示；普通标签撤销快照只在写入体构造一次。

FAIL行=0/1 gate=PASS
