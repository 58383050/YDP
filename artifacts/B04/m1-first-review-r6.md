# 一审 r6：B04 M1 整改 r5 复核（二审 r2 的三条阻断是否关闭）

> 只读复核。范围：仅核 `BSR1-E03`（残留）、`BSR1-E04`（残留）、`BSR2-N01`（新增）是否关闭，以及本轮是否引入新违反。E01/E02/E05 已由二审 r2 判关闭，不重开；方案本身不重开。未读 `HANDOFF.md`、`PLAYBOOK.md`、`artifacts/B03/`；未进 plan mode／未 `ExitPlanMode`／未 `AskUserQuestion`；除本报告外未改动任何文件，未 `git add/commit`。

## 结论

**PASS／0 项阻断。**

- **BSR1-E03：关闭。** ① `engine.js` 已无 `findRecord` 短路（仅 `:38` 注释说明「命中不构成跳过依据」，无代码消费）；新增用例让 `findRecord` 返回非空、首轮相似度失败、内容完全不变，断言 `simCalls 2` 与 `releaseSet=1`。② 跳过与发布统一为「跨轮最新 `kind='pair'` 回执」，同作用域同口径；`afterTask` 扫全部 settling 轮属既有职责内收敛（明断见下），跨轮用例在两条独立任务上成立。
- **BSR1-E04：关闭。** `claimNext` 候选集合含 yielding（档位升序、同档 id 序），`resumeYielded` 已删除且全仓 `.js` 零残留；新增有限任务集用例（A 档2 非零游标 → H 档1 → C 档3 仍 queued → A 剩余先于 C）一次 `runTasks()` 内全部 `done`。无死循环／饥饿，scheduler 公开面未增无消费方方法。
- **BSR2-N01：关闭。** 报告 `REPO:`／`CR:`／`Q:`／`E:`／`G:`／`R:`／`S:`／`SC:`／`MJ` 锚点逐条 `grep -n` 复现当前源码实际行；`MJ:[0-9]`／`main.js:[0-9]`／`MJ\s*:\s*[0-9]` 三式均 0 命中；`routes.js:18` 已还原为资格检查、提交链改经 `routes.js:23`。
- **本轮新违反：未发现。** 旧口径零残留、`partial_released` 语义无漂移、afterTask 复杂度有据且有界、verify-readers 键数不变属真「换 key 集」。

候选 10 文件字节数与 SHA256 前 8／后 4 全数复算，与派单一致（见「复跑输出」）。

## 逐项判定

| 项 | PASS/FAIL | 依据（`文件:行`） |
|---|---|---|
| 1 · E03① 记录非空不短路 | **PASS** | `src/server/crawl/engine.js:57` 现为 `const coverReceipt = await pairs.cover(ref);`，`findRecord` 短路整行删除；`Grep findRecord` 于 `src/server/crawl/` 仅 1 命中＝`engine.js:38` 注释。新用例 `tests/unit/crawl/engine.test.js:202—226`：`findRecord: () => ({ done: true })`（非空，`:209`）、`fetchRecords: async () => [yRecord(10)]`（内容完全不变，`:215`）、首轮 `failSim=true`（`:207/:218` → `simCalls 1`、`releaseSet=0`，`:219—220`）、第二轮 `:223` → `assert.equal(simCalls, 2)`（`:224`，similarity 再调用）、`assert.equal(releaseSet(round.id).length, 1)`（`:225`，成功入流）。反证：旧控制流 `:57` 会在首轮即以 `{done:true}` 短路，`simCalls` 为 0，`:219` 必失败——用例确能区分新旧。 |
| 1 · E03① 是否丢失 1033 义务 | **PASS** | `ledger/rules.jsonl:1033`＝G05 原文「按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；**旧作品已完成配对可复用**」。原文并无「读配对记录命中即跳过」字面；「有配对记录」≠「已完成配对」，二审 r2 阻断明细 `:63` 亦要求「失败记录不能仅凭存在而跳过」。现「复用判定＝跨轮最新成功回执」是对「已完成配对」的忠实落地，未丢失义务。`m1-report.md:76`（§2 1033 行）与 `:100`（§5-2）均登记「`findRecord` 命中不单独构成跳过／复用判定＝跨轮最新成功回执／`pairs` 注入面收敛为 cover-similarity」，与 `engine.js:34—40,57—73` 一致，无自相矛盾；整行仍 **未实现（欠账）**，未因「刚修好」翻为已实现。 |
| 2 · E03② 同作用域同口径 | **PASS** | `src/server/crawl/repository.js:146—157` `hasSuccessfulPairReceipt`（跳过）：`WHERE kind='pair'`＋`json_extract($.source/$ .sourcePid)`＋`ORDER BY e.id DESC LIMIT 1`，不限轮；`:132—142` `listLatestPairReceipts`（发布）：`WHERE kind='pair' ORDER BY id`，Map 键 `${source}:${sourcePid}` 取最新。两者同为「跨轮、按 e.id 最新、按 source:sourcePid 取一条」，旧口径 `listPairReceipts(roundId)` 已删除（src/tests 零命中）。`src/server/crawl/gates.js:34` 经 `listLatestPairReceipts()` 消费，`src/server/crawl/engine.js:39` 经 `hasSuccessfulPairReceipt` 消费。 |
| 2 · E03② afterTask 收敛性质 | **PASS（明断：不是补丁套补丁，属既有职责内收敛）** | `engine.js:110—116` `afterTask` 原职责即「任务收尾 → 扫描完毕 → 发布判定 → 关闭」；本轮只把发布／关闭一步从「本轮」扩到「全部 settling 轮」，触发事件与承载符号不变。① 唯一权威仍是 `gates.applySimilarity`（`gates.js:30—47`），循环只是对多轮调用同一判定，未建第二套入流实现；② 无新表／列／写路径／开关／回退：`listRoundsByStatus`（`repository.js:76—78`）、`listLatestPairReceipts`（`:132—142`）均只读；③ 幂等且封闭轮不重入：`applySimilarity` 守 `round.status !== 'settling'`（`gates.js:32`），只翻 `gate_pending`（`:36`），`closeIfIdle` 要求活动任务 0 且待发布作品 0（`rounds.js:29—32`）；④ `listRoundsByStatus('settling')` 只返回 settling 轮，closed 轮不在集合内。 |
| 2 · E03② 跨轮用例两独立任务／无篡改 | **PASS** | `tests/integration/crawl/gates-flow.test.js:123—147`：R1（`ensureStartupRound`，`:126`）失败 → `pendingSet(r1)=1`（`:133`）、`releaseSet(r1)=0`（`:134`）；R2 经公有 API `repository.createRound(...)`（`:136`，与同文件 `638` 用例 `:111` 同一手法）另立轮，同作品内容不变 `yRecord(10)`（`:140`）→ revisited → 最新回执（R1 失败）不跳过 → 重试成功（`:138—141`）；断言 `releaseSet(r1)=1`（`:143`，旧轮残留兑现）、`releaseSet(r2)=1`（`:144`）、R1 closed（`:145`）、R2 closed（`:146`）。全程无 `setRoundStatus`／`setWorkReleaseState`／`appendTaskEvent` 手工写状态，无 `gate_pending`／回执伪造。证据 `m1-node.txt:193` 该用例 ✔。 |
| 3 · E04 claimNext／resumeYielded／新用例 | **PASS** | `src/server/crawl/scheduler.js:43—52` `claimNext` 候选 `listTasksByStatus(['queued','yielding'])`（`:45`），档位升序（`:47`），`repository.js:99—102` 该查询 `ORDER BY id` 支撑「同档首见即最小 id」；`:50` 置 running。`grep resumeYielded` 全仓 `*.js` **0 命中**（删除干净、无残留引用）。`tests/unit/crawl/engine.test.js:228—274`：`:229—236` A（创建勾选→档1，取消勾选降档2）、C（档3 queued）；H 在 A 首作品 `similarity` 内入队（`:243—245`），故 A 让位前已完成 1 张、游标 `{account:0,record:1}` 非零；`:267—271` 断言次序 `cover:10,sim:10 → cover:90,sim:90 → cover:11,sim:11,cover:12,sim:12 → cover:30,sim:30`（A 剩余先于 C），`:273` 游标落 `{account:0,record:3}`，`:264—266` A/H/C 均 `done`，唯一一次 `runTasks()`（`:259`）。`tests/unit/crawl/scheduler.test.js:49—70` 改写为直接断言高档结束后 `claimNext` 取回 yielding（`:67—68`）。 |
| 3 · E04 死循环／饥饿／公开面 | **PASS** | 让位条件（`atBoundary`，`scheduler.js:56—63`）只查 **queued** 中 `reTier < 本任务tier`；而 `claimNext` 取 queued＋yielding 的**最小档**。故「让位任务被重新认领」时不存在更小档的 queued 任务，否则该 queued 任务会先被取走——`atBoundary` 必返回 false，不会「认领即再让位」自激。有限任务集实测一次 `runTasks()` 收敛（698 例 0 fail、无超时）。档1 任务不可能让位（无更高档）；yielding 档2 优于 queued 档3，无饥饿。scheduler 导出 `ensureTask/claimNext/atBoundary/complete/failRetryable/recover`（`:21—83`）全部有消费方，未新增方法。 |
| 4 · N01 锚点逐条复现 | **PASS** | 抽样 30 个符号 `grep -n`（实产见「复跑输出」）：`engine.js:32/39/110/122/139/143/149`、`scheduler.js:26/43/56/71/78`、`repository.js:76/132/146/190/205/214`、`gates.js:30/34/63`、`queue.js:12/13/18`、`routes.js:18/23`、`rounds.js:15/28`、`scope.js:7/14`、`main.js:212/218/220/221/240/269/270` 与报告 `E:30—74／E:34—40／E:110—115／E:122—131／E:143—144／E:147—159`、`S:26/71/78`、`REPO:190/205/214/190—204`、`G:30—47/63—67`、`Q:12/18`、`CR:18/10`、`R:15/28`、`SC:7/14` 全部相符。625 四跳链 `main.js:240` → `routes.js:23`（提交，`:18` 为资格检查）→ `queue.js:12/13` → `repository.js:190` 成立；`m1-report.md:91` 已改述为「routes.js:23 提交…；routes.js:18 为资格检查」。616/628 MJ 段（`:51/:63`）只留 `crawlScheduler.recover()`／`crawlQueue.recover()`／`register() {` 符号，各 `grep -c`=1（`main.js:220/221/212`）。 |
| 4 · N01 行号扫描 | **PASS** | `m1-report.md` 全文中 `MJ:[0-9]`＝0、`main\.js:[0-9]`＝0、`MJ\s*:\s*[0-9]`＝0（r5 观察项 O1 的 `（MJ :221）` 已删）；旧锚 `REPO:(172\|187\|196)`＝0、`Q:11/17`、`G:29—48/62—66`、`E:34—70/43—46` 0 残留；`routes.js:18 提交`＝0 命中。 |
| 5 · 新违反：旧口径残留 | **PASS** | `listPairReceipts` 在 `src/` 与 `tests/` 均 **0 命中**（`Grep` 两次）；`resumeYielded` 全仓 `*.js` 0 命中；测试改用 `listLatestPairReceipts()`（`engine.test.js:28/75`），无用例仍断言「本轮回执」口径。`grep -n` 确认 `hasSuccessfulPairReceipt`→`engine.js:39`、`listLatestPairReceipts`→`gates.js:34`、`listRoundsByStatus`→`engine.js:112` 三条新／改导出各有消费方。 |
| 5 · 新违反：completed 轮重入／partial_released 漂移 | **PASS** | `afterTask`（`engine.js:112`）只遍历 `listRoundsByStatus('settling')`；`applySimilarity`（`gates.js:32`）再守 `round.status !== 'settling'` 直接返回，closed 轮不可能被重处理。`applySimilarity` 只把 `gate_pending`（`:36`）翻 `released`（`:39`）再按 `pending>0` 翻 `partial_released`（`:43—46`）；已 `released`／`partial_released` 行不在 `listWorksByState(...,['gate_pending'])` 中，不被二次翻转；`releaseSet`（`:51—52`）含两者、`pendingSet`（`:54—55`）不含。`tests/unit/crawl/gates.test.js:57—80` 的 637 部分发布用例仍 ✔（证据 `m1-node.txt` 汇 0 fail），语义未漂移。 |
| 5 · 新违反：afterTask 复杂度 | **PASS（有据、有界，记观察项 O2）** | 形式上是每任务收尾 `afterTask` 遍历 S 个 settling 轮，每轮 `applySimilarity` 扫 P 条回执并对每条查 W 个本轮作品 → 约 O(T×S×P×W)。但：① 有据——E03② 跨轮兑现必须在本任务收尾时重跑他轮发布判定，否则 R1 残留无触发；② 有界——settling 轮仅「有失败残留且无活动任务」的轮，`closeIfIdle` 清空即 closed，S 实际很小；③ 幂等且只读。不构成第二套实现、不涉新存储／死分支，未违反五项；列为非阻断观察项供 M2/M3 性能复核。 |
| 5 · 新违反：verify-readers 键数不变 | **PASS（真「换 key 集」）** | `node tools/verify-readers.mjs` 末行 `PASS ZERO-READER keys=635`。键集变化可逐条对上：删 `listPairReceipts`（src/tests 0 命中）、删 `resumeYielded`（0 命中）、增 `listLatestPairReceipts`（`repository.js:132`，消费 `gates.js:34`）、增 `listRoundsByStatus`（`repository.js:76`，消费 `engine.js:112`），−2＋2＝635。PASS 表示 635 个键全部有读者，非「藏孤儿」；输出中部 `TEST_ONLY buildEntries.rowKey` 属测试专用键分类行，非孤儿，末行仍 PASS。 |
| 6 · 判定三态 3/26/1、§4-1 一致、新段不翻已实现 | **PASS** | 独立数 §2（`:49—78`）：已实现＝614/617/619（3）、待依赖＝625（1）、其余 26 行未实现；`m1-report.md:91`（§4-1）「已实现 3（614、617、619）、未实现 26、待依赖 1（625 @M4）」与 §2 逐行一致。本轮新交付段仍记未实现：`:72`（637）「GM-325 重试语义已交付…但发布判定在 `createGates` 内、无生产调用方，按 L247 整行未实现」；`:56`（621）把 E04 新用例补进验证列但状态仍「未实现（欠账）」；`:91` 明写「E03/E04 新交付段均在 `createEngine`/`createGates` 内、仍无生产调用链，三态按 L218/L247 不变」；`:103`（§5-5）登记「插队接续已交付」但未翻状态。未因「刚修好」改判。 |
| 7 · Gate 复跑 | **PASS** | 见「复跑输出」：`node --test` 698/697/0/0/1（9950.9 ms），playwright 83 passed (37.5s)，`>20000 B` count=0，四校验器末行全 PASS，`git status --porcelain -uall -- src/ tests/` 22 行，`git diff --numstat -- src/server/main.js`＝41/2（与 r5 一致，本轮 main.js 零改动）。crawl 用例 `unit 35＋integration 21＝56`，与报告 `:82` 相符；证据 `m1-node.txt` 子集 607/606/0/1，三条新用例与 scheduler 改写用例均 ✔。 |
| 8 · 五项逐条 | **PASS** | 见下表，逐条一行判据。 |

### 8 · 五项最高要求逐条（重点第 3、5 项）

| 项 | PASS/FAIL | 一行判据 |
|---|---|---|
| ① 功能完整 | **PASS** | E03 三断言（记录非空不短路、跨轮兑现、已成功不重算）＋E04 两断言（档2先于档3、非零游标不重算）均有可运行证据（新用例 ✔、`node --test` 0 fail）；30 行 3/26/1 不变、未交付项有归属（§5 欠账清单）；gate 全绿。 |
| ② 模块化 | **PASS** | 依赖单向 `routes→crawl/*→repository→db` 不变；新查询只读且在 repository 既有职责内；无新层；`>20000 B`=0，最大 `repository.js` 10551 B。 |
| ③ 禁止补丁套补丁（重点） | **PASS** | **未残留两套回执口径**：旧实现「跳过读跨轮 `hasSuccessfulPairReceipt`／发布读本轮 `listPairReceipts(roundId)`」已收敛为单一「跨轮最新 `kind='pair'` 回执」，`hasSuccessfulPairReceipt`（`repository.js:146`）与 `listLatestPairReceipts`（`:132`）同表、同键 `source:sourcePid`、同「e.id 最新」；`engine.js:39` 与 `gates.js:34` 同消费。`resumeYielded` 删除而非留兼容层；`afterTask`（`engine.js:110—116`）是既有职责内收敛，非第二套实现。 |
| ④ 禁止给不存在的东西加判定 | **PASS** | 三条新／改导出各有消费方（verify-readers PASS）；`findRecord` 短路删除（「命中＝已成功」为不可预支的 B05/B06 假设）；`resumeYielded` 无调用方即删；`applySimilarity` settling 守卫是既有状态机分支，非新校验；无新开关／回退。 |
| ⑤ 必须留下良好修改空间（重点） | **PASS** | **回执确为单处表示**：唯一存储＝`crawl_task_event kind='pair'`（`engine.js:62—73` 唯一写入），唯一语义＝按 `source:sourcePid` 取 e.id 最新一条 `similarityOk`；跳过／发布两处只是对同一表示的两次读取，未复制状态。E04 接续语义收回 `claimNext` 单点（`scheduler.js:45`），删除 `resumeYielded` 中转；报告锚点随代码同步。 |

## 阻断明细

**无。**

（BSR1-E03①、BSR1-E03②、BSR1-E04、BSR2-N01 全部关闭；未发现本轮新引入的阻断级违反。E01/E02/E05 依派单不重开。）

## 观察项

1. **O1 · `pairs.findRecord` 注入面收敛待主控裁定（非阻断）。** 方案 §5/§3.3 曾登记 engine 消费 `findRecord`；整改 r5 §5-1 与 `m1-report.md:76`／`:100` 已如实登记「注入面收敛为 cover/similarity、复用语义由回执承载」，并写明若认定接口面须保留，B05/B06 以「findRecord 命中且最新回执成功」双条件恢复。本轮核 G05/1033 原文仅要求「已完成配对可复用」，删短路不丢失义务；1033 整行仍「未实现」，B05/B06 交付前不影响现有接线。建议主控在 B05/B06 确认 `pairs` 接口面时一并裁定。
2. **O2 · `afterTask` 复杂度放大（非阻断）。** 每任务遍历全部 settling 轮重跑发布判定，形式 O(T×S×P×W)。有 E03② 跨轮兑现的正当理由、受 settling 轮集合与幂等性约束（`gates.js:32`、`rounds.js:29—32`），不违反五项；留作 M2/M3 性能复核提示，本轮不据此判失败。
3. **O3 · 测试替身残留 `findRecord` 字段（非阻断）。** `engine.test.js:17/40/63/87/102/141/174/209`、`gates-flow.test.js:10/77/99` 等仍提供 `findRecord` stub，engine 已不消费。属无害死替身（非生产判定），可在 B05/B06 定稿 `pairs` 接口面时一并清理。
4. **O4 · 「取最新」规则的两处查询实现（非阻断，第 5 项细化）。** `hasSuccessfulPairReceipt`（`repository.js:147—156`，SQL `json_extract`＋`ORDER BY e.id DESC LIMIT 1`）与 `listLatestPairReceipts`（`:132—142`，全表 `ORDER BY id`＋Map）以不同代码表达同一「按 source:sourcePid 取最新」规则，但共用同一存储、同一键、同一排序，本轮已核同口径。若后续要进一步收敛为单一查询助手可再议，本轮不判失败。
5. **O5 · 跨轮用例 R2 经公有 `repository.createRound` 建轮（非阻断）。** `gates-flow.test.js:136` 直接调用公有开轮 API（与同文件 `:111` 的 638 用例同手法），未绕过状态机、未手工写状态；不构成「手工篡改状态」。

> 前置且未触碰：`HANDOFF.md`（M）与未跟踪 `test-results/`（依派单禁止读取，本轮未读、未改）。

## 复跑输出

```
=== 候选哈希（name size sha8...sha4），全数与派单一致 ===
m1-report.md           27675  15810E10...9F66
m1-remediation-r5.md   12418  DC22157F...7E0D
engine.js               8604  994DB3BE...2209
scheduler.js            4169  37595CB3...FE83
repository.js          10551  7E126561...5682
gates.js                4678  6695A20E...4BF3
engine.test.js         15939  1EB0B95B...B3EC
scheduler.test.js       6015  3D7FB1A4...9326
gates-flow.test.js     11152  AA71C915...780F
m1-node.txt           166378  19FB5B90...16BE

=== node --test（全仓自发现）===
ℹ tests 698
ℹ suites 0
ℹ pass 697
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 9950.8964

=== npx.cmd playwright test --reporter=line ===
  83 passed (37.5s)

=== 单文件体积 ===
Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000 → Count = 0

=== 四条校验器（末行）===
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04
node tools/verify-readers.mjs           → PASS ZERO-READER keys=635

=== git ===
git status --porcelain -uall -- src/ tests/ → LINES=22（3 M ＋ 19 ??）
git diff --numstat -- src/server/main.js   → 41  2

=== crawl 用例计数 ===
^test( : unit=35 integration=21 total=56（与 m1-report.md:82 一致）
m1-node.txt 子集：ℹ tests 607 / ℹ pass 606 / ℹ fail 0 / ℹ skipped 1
新用例实产（m1-node.txt 行）：
  :193  ✔ 637/GM-325 跨轮回执同口径：R2 同作品重试成功兑现 R1 失败残留入流
  :542  ✔ 637/GM-325 配对记录存在但相似度失败的内容未变作品仍必须重试
  :543  ✔ SUP-05/D019-3 高档结束后立即接续让位任务：档3仍在排队时档2让位任务先于档3接续
  :563  ✔ SUP-05 D019-3 插队：高档结束后让位任务参与优先级选择被立即接续

=== 锚点 grep -n（当前源码实际行，抽样 30）===
engine.js:32 processRecord │ :39 hasSuccessfulPairReceipt │ :110 afterTask │ :122 runTasks
           │ :139 claimNextRescan() │ :143 promoteFailedRescan() │ :149 ensureTask
scheduler.js:26 ensureTask │ :43 claimNext │ :56 atBoundary │ :71 failRetryable │ :78 recover
repository.js:76 listRoundsByStatus │ :132 listLatestPairReceipts │ :146 hasSuccessfulPairReceipt
             │ :190 enqueueRescan │ :205 claimNextRescan │ :214 promoteFailedRescan
gates.js:30 applySimilarity │ :34 listLatestPairReceipts() │ :63 routeDiscovery
queue.js:12 submit │ :13 repository.enqueueRescan( │ :18 recover
routes.js:18 if (!isManaged(artistId)) │ :23 queue.submit(artistId)
rounds.js:15 ensureStartupRound │ :28 closeIfIdle
scope.js:7 decideFetchMode │ :14 export function isManaged
main.js:212 register() { │ :218 decideFetchMode(accounts[0]) │ :220 crawlScheduler.recover()
        │ :221 crawlQueue.recover() │ :240 createCrawlRoutes({ queue: crawlQueue
        │ :269 授权分支 qualifyPixivPorts(auth.accountUid).then(...)
        │ :270 无授权分支 Promise.resolve(startupRefresh.startRound()).then(...)

=== main.js 唯一符号 grep -c（各 = 1）===
qualifyPixivPorts(auth.accountUid).then( = 1 │ register() { = 1
createCrawlRoutes({ queue: crawlQueue = 1 │ crawlScheduler.recover() = 1
crawlQueue.recover() = 1 │ Promise.resolve(startupRefresh.startRound()) = 1
decideFetchMode(accounts[0]) = 1

=== 残留／行号扫描 ===
Grep listPairReceipts @ src/ → 0 │ @ tests/ → 0
Grep resumeYielded @ 全仓 *.js → 0
Grep findRecord @ src/server/crawl/ → 1 命中（仅 engine.js:38 注释，无代码消费）
m1-report.md: MJ:[0-9]=0 │ main.js:[0-9]=0 │ MJ\s*:\s*[0-9]=0
           │ REPO:(172|187|196)=0 │ routes.js:18 提交=0
Grep partial_released @ gates.test.js:57—80 637 用例 ✔（0 fail）
```

FINAL: PASS/0
