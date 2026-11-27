# B04 · M4 施工返工报告 r1（E01／E02 生产链＋E03 锚点）

> 出具时间：2026-11-12
> 起因：`artifacts/B04/m4-second-review-fillback-r1.md`（记账出口二审 r1，`FINAL: FAIL/3`）
> 性质：**施工返工（内容层）**，不是记账修补。M4 施工一审 r2 的 PASS 只覆盖返工前候选，不覆盖本报告所述改动。

## 0. 流程定性（先看这条）

M4 记账二审在核账时顺着 `loc` 去了生产链，逮到的是**功能缺陷**而非记录错误：306／308／309／310 判「已实现」，但生产投影不产出 `chainId`，合并分支永远不触发，只有 e2e 夹具手工补字段才让它「看起来通过」。处置有两条：

1. 修产品，让生产链真正产出这条事实；
2. 把这四行退回「未实现」，代码不动。

本批取第 1 条。因此产生了两件必须记账的事：

- 本报告是**施工整改报告**，与 `m4-fillback.md`（记账回填）分账；
- 审核职责随之合并：**M4 施工出口以记账一审 r4 的结论为准**，该轮同时承担「施工复核」与「记账一审」两项职责——派单 `D:/tmp/b04m4-fb-review-r4.md` §2 列明全部产品改动，§4 要求审核方自跑真实内存库链、确认生产投影与 e2e 夹具同形，即代码复核。

## 1. 派单事故（如实记录）

本轮整改首发派 `--seat workbuddy-cn1` 且未带 `--model`，实际落到 `assistant.id=7`「WB国内1 DS」，该行 `enabled=0`。用户裁定：只能派 `enabled=1 AND deleted_at IS NULL` 的助手。产出按实测复核保留（见 §4），但席位使用不合规，记录在此，后续派单全部改走启用席（顺序见 `feedback_exec_seat_rotation.md`）。

## 2. E01：恢复合并的生产链接通

**二审反例**（原文 §2 E01）：真实内存库跑出 `topLevelChainIds=[null,null,null]`、`mergedCount=0`。

**改法：唯一权威放在调度层，投影只做只读提升。**

| 位置 | 职责 |
|---|---|
| `src/server/crawl/scheduler.js:24` `openChain(taskId)` | 链关联唯一计算点：读该任务的失败/恢复事件，得出开放链 `chainId` 与已闭合链数 |
| `src/server/crawl/scheduler.js:94` `failRetryable` | 落 `detail:{ reason, chainId }`；重试再失败复用开放链，新链 `task-<id>-chain-<n>` |
| `src/server/crawl/scheduler.js:77` `complete` | 仅在存在开放链时写 `kind:'recovery'`、`detail.chainId` 同链；无失败史不臆造恢复 |
| `src/server/crawl/task-view.js:79`–`:90` | 投影提升 `chainId: e.detail?.chainId ?? null`（顶层是只读视图，存储唯一表示仍是 `detail.chainId`） |
| `src/web/dashboard/task-state.js:93` `orderTimeline` | 消费顶层 `chainId` 做合并 |

**e2e 载荷去手工字段**：`tests/e2e/dashboard/_task-payload.js:44`–`:49` 的事件与生产投影同形（顶层 `chainId` ＋ `detail.chainId`），不再由夹具补生产不产出的字段。

**证据（集成，真库链）**：`tests/integration/crawl/task-routes.test.js:71`「306/308 同链失败→恢复：真库调度落链关联、投影顶层 chainId、合并为1条且恢复为内部末步」——用真实内存库执行 `failRetryable → complete → createTaskView → orderTimeline`；`:88` 断言投影键集含 `chainId`，`:94`／`:95` 断言三次事件同链（顶层与 `detail` 双证），`:100` 断言 `merged.length === 1`；`:125`–`:129` 补一组「恢复后新失败开新链、旧链不误标」。

## 3. E02：恢复作为内部最后一步

**二审反例**：`steps` 只收非恢复事件，`recoveryInSteps=false`；`task-page.spec.js:162` 与 `task-state.test.js:110` 反而断言恰好两个内部步骤，固化了缺失。

**改法**：`src/web/dashboard/task-state.js:112`–`:121` 把恢复事件与其余步骤一起按 `ts` 正序合并进 `steps`，恢复落在末位；`firstFailedAt` 仍取首个失败步、`confirmedAt` 仍取恢复时间，语义不变；不为恢复复制第二份事实，`steps` 内就是同一事件的引用。

**断言同步改（不是删断言求过）**：

- `tests/e2e/dashboard/task-page.spec.js:162`–`:167`：步骤恰 3 条、末条含「已恢复」、三条时间字符串正序。
- `tests/unit/web/task-state.test.js:110`–`:111`：`steps` id 序列 `[1,2,3]`、摘要序列 `['首次失败','再次失败','确认恢复']`。

## 4. E03：锚点按当前源码回填

**原则**：以当前源码真实行号为准改账，不挪产品源码迎合旧行号。

- 整改 Agent 修了 30 个 seq 的部分锚点；主控复核发现仍有 **35 处未改净**并补修：`SOURCE_ID_LABEL` 215→213（8）、`SOURCE_STATE_UNKNOWN` 216→214（8）、`labels.js:215/226` → `213/224`（3）、`KPI_LABELS` 226→224（8）、`SUMMARY_ROW_LABELS` 231→229（2）、`TASK_SHORT_NOTE` 181→179（2）、`TECH_TERM_NOTE` 188→186（2）、`crawlVsDownload` 185→183（1）、`TaskGroups.vue:109`→`:108`（1）。
- `artifacts/B04/rule-table.md` 由 `node tools/export-batch-table.mjs B04` 重新导出，315 行全判、未判定 0。
- **校验器重写**：`artifacts/B04/evidence/m4-anchor-scan.cjs` 原实现只认 `` `labels.js:N` `SYM` `` 一种写法，扫到 32 个锚点即报 `ANCHORS OK`，而账里同时存在 `:215`（省略文件名）与 `215/226`（一行双锚）两种写法，属**假绿**。现版按符号定义行校验，覆盖四种写法，并跳过含 `→` 的说明性对照行。
- `artifacts/B04/m4-report.md` §208 的 grep 输出块为采集当时字节，未改写；块后补「行号时点说明」，指出删导出后整体上移 2 行、结论不变。

## 5. 主控复核证据

文件：`artifacts/B04/evidence/m4-srfix-verify.txt`（由 node 采集，UTF-8 无转码损耗）。

```text
node --test                                   → tests 800 / pass 799 / fail 0 / skipped 1
m4-anchor-scan (fill+report+rule-table)       → scanned=190 / ANCHORS OK n=190
node --test task-routes.test.js + task-state.test.js → tests 23 / pass 23 / fail 0
npx playwright test tests/e2e/dashboard/      → 39 passed   BUILD_EXIT=0
verify-batch-plan                             → PASS V1–V7
verify-schedule                               → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-readers                                → PASS ZERO-READER keys=788
verify-batch-table B04                        → PASS BATCH-TABLE B04
>20000 B                                      → count=0
全量 file:line+符号抽查（fill/report/rule-table）→ checked=113 / skipped=476 / bad=0
```

判定计数未变：M4 86 行 = 已实现 39 / 未实现（欠账）47 / 待依赖 0；全表 315 行 = 98 / 214 / 3。

## 6. 未关闭项与观察项（承接二审）

- 二审 O1（286 缺滚动/显隐 e2e）、O4（307/311/312 引用的单测实际测来源展开）、O5（277/1092 仍写「任务页本体未建」、625 旧行号）：本轮**未处理**，仍挂账，随 M4 记账出口一并判。
- 二审 O2（`m4-fillback.md:25` 的「37 行翻 plan」应为 38）、O3（§5 跟随说明与 131/132/134 的现状不符）：属记账文档表述，本轮未改，避免与在跑的审核读同一份候选产生哈希漂移。

## 7. 五项表态

1. **功能完整**：E01/E02 使 306/308/309/310 的生产链由「不可达」变为「集成用例可跑通合并」，四行判定维持「已实现」有可运行证据；E03 使 31 个 seq 的落点真实。其余 47 行欠账未清零，按第一段判据属归属明确、不阻断。
2. **模块化**：链关联只在 `scheduler.openChain` 一处，合并只在 `orderTimeline` 一处；未新增文件、未新增层；`src/tests` 单文件均 ≤20000 B（count=0）。
3. **禁止补丁套补丁**：删除的是「e2e 夹具补生产不产出字段」这条第二表示，不是叠加兼容层；没有覆写、没有旁路。
4. **禁止给不存在的东西加判定**：`complete` 只在开放链存在时落恢复事件，无失败史不臆造；未为「以后可能」的来源级链或分页保留任何面。
5. **必须留下良好的修改空间**：`chainId` 单点表示（存储 `detail.chainId`，投影顶层只读提升），改一处即全链生效；`firstFailedAt`／`confirmedAt` 语义未变，后续调整合并口径只动 `orderTimeline`。
