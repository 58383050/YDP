# B04 · M3+M4 整改 r9 —— 关闭施工一审 r7 的 1 条阻断 ＋ 2 条挂账

> 席位自 `workbuddy-cn2` 转本席独立接手；**不回退 r8 改动**。本轮关闭 `artifacts/B04/m3m4-fix-review-r7.md` 的 `FINAL: FAIL/1`（`M3M4-FR7-E01`）＋ §2 清单 6 两条挂账。

## 判据 = 项目最高要求（AGENTS.md 原文，五项，缺一不可）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

**本轮判法**：按件判，判据对原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 的 G-CAND-329（`:2396`）、G-CAND-213（`:1328`）、G-CAND-212（`:1322`）、259/205 义务段核，不以报告自洽代替核原件。本轮是**施工整改**（产新字节），不是只读审核；本报告是交付候选，须回一审、一审 PASS 且候选一致后才可二审，不构成 B04 收口、不构成功能已实现。

---

## §0 边界、基线与候选一致性

### §0.1 只读边界（本轮实际写入范围）
- 产品代码：`src/server/crawl/engine.js`、`settlement.js`、`task-view.js`、`counters.js`（4 件）；测试：`tests/integration/crawl/task-routes-round.test.js`、新增 `tests/integration/crawl/page-facts-pending.test.js`。
- 记账：`artifacts/B04/fill.json`（seq 315 `ev` 回填 ＋ 新增 1 条 notes）、`artifacts/B04/rule-table.md`（**仅**经 `node tools/export-batch-table.mjs B04` 机械重生成）。
- 证据/报告：`artifacts/B04/evidence/m3m4-srfix-r9-*`、`artifacts/B04/m3m4-srfix-r9.md`。
- **未做**：未回退、未 `git stash`、未 `git add/commit`、未改任何 `*-review-r*.md`、未改 `HANDOFF.md`、未动 `_intake/` `sources/frozen/` `ledger/` `tools/`。`git status` 起始态既有 `M HANDOFF.md` 与大量 B03 截图 `M`，属整个未提交 B04 工作树历史态，非本轮 delta，未触碰。

### §0.2 候选字节身份（`srfixhash3.cjs`，开工/收尾各一次）
```
$ node D:/tmp/srfixhash3.cjs | tail -1     # r9 开工（r8 交接候选，编辑前；派单给定）
TOTAL_BYTES=640619 FILES=83 MISSING=0
$ node D:/tmp/srfixhash3.cjs | tail -1     # 本会话开工复核（r9 产品代码已落）
TOTAL_BYTES=644347 FILES=83 MISSING=0
$ node D:/tmp/srfixhash3.cjs | tail -1     # 收尾（写完记账/证据/报告后复跑）
TOTAL_BYTES=644347 FILES=83 MISSING=0
```
- `640619 → 644347`（`+3728 B`）＝本轮内容层施工在 5 件**集合内**文件（4 产品 + `task-routes-round.test.js`）的净字节变化，是整改预期结果，非跨轮漂移；`FILES=83 MISSING=0` 恒真（无文件增删/丢失）。本会话两次实测一致，证明记账/证据/报告（全在 83 件集合外）未改动候选产品字节。
- **覆盖边界据实登记**（沿 r7 §0.2/U-6）：`srfixhash3.cjs:6-90` 的固定 83 件集合**不含**新增 `tests/integration/crawl/page-facts-pending.test.js`，也不含任何 `artifacts/`。故该哈希只保证这 83 件字节身份；新增测试由 `node --test`（§1，825/824/0）覆盖，不靠哈希证明。此为派单指定工具的既有边界，非缺陷。
- 旧 `srfixhash2.cjs`（75 件）本轮起禁用（派单）。

### §0.3 被关闭对象
| 对象 | 出处 | 性质 |
|---|---|---|
| `M3M4-FR7-E01` | r7 §3、`FINAL: FAIL/1` | 阻断 1 条 |
| `newPages` 已核实 0 显示 `null` | r7 §2 清单 6(1) | 挂账（真实缺陷、非阻断） |
| `pendingPages` 按 `workSources` 广播 | r7 §2 清单 6(2) | 挂账（真实缺陷、非阻断） |

---

## §1 本轮自跑 gate（改后最终候选，实测非引用）

汇总证据 `artifacts/B04/evidence/m3m4-srfix-r9-gate.txt`；逐件全文见 §6。

```
$ node --test                          # 全文 m3m4-srfix-r9-node.txt
ℹ tests 825 / pass 824 / fail 0 / skipped 1 / duration_ms 11379.1592
$ npm.cmd run build                    # 全文 m3m4-srfix-r9-build.txt
✓ 559 modules transformed. ✓ built in 14.54s  BUILD_EXIT=0
$ node node_modules/@playwright/test/cli.js test --workers=1   # 全文 m3m4-srfix-r9-e2e.txt
153 passed (2.0m)  E2E_EXIT=0
$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000 | Measure
SIZE_GT_20000_COUNT=0
$ node tools/verify-batch-plan.mjs      | tail -1     PASS V1–V7
$ node tools/verify-schedule.mjs        | tail -1     PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-readers.mjs         | tail -1     PASS ZERO-READER keys=798
$ node tools/verify-batch-table.mjs B04 | tail -1     PASS BATCH-TABLE B04
$ python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, ... "zip_compared": true}
$ node tools/export-batch-table.mjs B04
B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md
$ node tools/verify-batch-table.mjs B04 | tail -2
统计：已实现 98 / 未实现 214 / 待依赖 3 ；PASS BATCH-TABLE B04
```

**目标 spec/集成（4 文件 fresh rerun，`m3m4-srfix-r9-target.txt`）**：`33 pass / 0 fail`。
**N/D/U 三场景（`m3m4-srfix-r9-ndu.txt`）**：`NDU_ASSERT_OK=true / NDU_EXIT=0`。
**E01 探针（`m3m4-srfix-r9-e01-probe.txt`）**：`G_CAND_212 new=2 dup=2 pending=1 / THREE_SUM=5 / MUTEX_OK=true / PROBE_EXIT=0`（r8 跨源证据读面未削弱）。

---

## §2 逐条：阻断/挂账 → 根因 → 改法（`文件:行`）→ 改前/改后实跑输出 → 状态

### §2.1 阻断 `M3M4-FR7-E01` —— 本轮取页失败被历史行冒充「可核实」

**根因**（对齐主控已核结论，不照抄实现）：「本轮这一 work 的 P 页事实待定」此前**没有任何持久表示**。
- `backfill.js:81-83`：`!r.ok → record.pagesPending`（取页失败待定，非「取到 0 页」）；
- `admission.js:115-129`：`pagesPending` 分支返回 `work_linked_page_pending`、**不插版本行**；
- `insertVersionRows` 只对变化页插行，故「取页成功且内容未变」（U）在库里**同样不插行**；
- r8 把 `workFacts` 读面从 `ownRows` 扩为 `listVersions(workId)` 全部行后，D（有更早轮 3 条 P `pages_response` 行 + 本轮取页失败）被判 `totalKnown=true`、`states=["previous","previous","previous"]`，下游出确定数 `newPages=0`——把「本轮没取到页、页全集未知」伪装成确证 0。违反 G-CAND-329（`:2396`）「未知、不可确认不得伪造为 0/成功/已完成」与 259/205「无法核实齐全不得宣称完整」。
- 两种情形在库里同形，**不能**只看 `work_version` 行数或 `created_at` 区分（U 会踩坑，派单硬要求 5 禁）。

**改法**（事实落一处、读一处，不回退 r8 读面）：
| 落点 | `文件:行` | 内容 |
|---|---|---|
| 事实写入（唯一） | `src/server/crawl/engine.js:47-60` | `processRecord` 在 `admission.admitSourceRecord`（`:33`）+ `gates.submitCandidate`（`:41`，crawl_work 行）之后，`if (record.pagesPending)` 经既有 `repository.appendTaskEvent` 写 `kind='page_facts_pending'`、`detail.workId=result.workId`（`:58`，取自**准入结果**）；task 经 `round_id` 归属本轮。与 `kind='pair'`（`:76-79`）同属后台事实，不新表/不新列/不新迁移。 |
| 状态全集单一表示 | `src/server/crawl/settlement.js:18` 导出 `TASK_STATUSES`；`src/server/crawl/task-view.js:6` 改为 import | 删 task-view 本地 `ALL_STATUSES` 重复表示；010 迁移 CHECK 约束的状态全集只此一份（第 5 项）。 |
| 事实读取（唯一） | `src/server/crawl/settlement.js:24-33` `pendingPageFactsWorkIds` | 经既有 `repository.listTasksByStatus(TASK_STATUSES)` + `listTaskEvents` 读本轮 `page_facts_pending` 的 `detail.workId` 集合，按 `roundIds` 过滤（更早轮事件不污染本轮，U 无事件）。 |
| `totalKnown` 收敛 | `src/server/crawl/settlement.js:112-123`（`workFacts` P 分支） | `pVersionRows`（`.some(source==='P')`）且本轮有 `page_facts_pending` 事件 → 与「完全无 P 版本行」**共用同一出口** `return { pages: [], totalKnown: false }`（`:120-122`）；不新增第二个未知表示。U（无事件）仍 `totalKnown=true`。 |
| 后台事实隔离 | `src/server/crawl/task-view.js:79-84` | 时间线过滤排除 `page_facts_pending`（与 `pair` 同排除），后台事实不冒充用户可点的失败/恢复条目。 |
| 用例（硬要求 4） | `tests/integration/crawl/page-facts-pending.test.js:54/:62/:70` | N/D/U 三场景，真 `:memory:` 库 + 真实 `createTestEngine → engine.executeTask → admission.admitSourceRecord` 链，不裸写不可达行形、不 mock 产品代码。 |

**改前 / 改后实跑输出**：
```
改前（r7 §1 / 附录 A，D 场景）：
  [D 有历史 P 行（读面扩开副作用）] versionRows=3 totalKnown=true states=["previous","previous","previous"]
  [D ...] summary.kpis.newPages=0   (259 应为 null=未知)          ← 假数 0
改后（m3m4-srfix-r9-ndu.txt，真实 engine 链）：
  [N 无历史行 + 取页失败]        versionRows=0 pageFactsPendingEvents=1 totalKnown=false states=[] newPages=null
  [D 有历史 P 行 + 取页失败]      versionRows=3 pageFactsPendingEvents=1 totalKnown=false states=[] newPages=null   ← 已闭
  [U 有历史 P 行 + 取页成功未变]  versionRows=3 pageFactsPendingEvents=0 totalKnown=true states=["previous","previous","previous"] newPages=0  ← 未误判
  NDU_ASSERT_OK=true / NDU_EXIT=0
```
**E01 跨源读面未削弱**（改后）：`G_CAND_212 new=2 dup=2 pending=1`、`THREE_SUM=5`、`MUTEX_OK=true`（`m3m4-srfix-r9-e01-probe.txt`）。

**每项改法自证不违反第 2—5 项**：
- 第 2 项：`crawl` 只依赖注入的 `repository`/`listVersions`，未反向 import；改动 4 件产品文件均 ≤20 KB（§1 `SIZE_GT_20000_COUNT=0`）；领域可脱离 UI 测试（`page-facts-pending.test.js` 纯 server 链）。
- 第 3 项：页事实权威仍 `settlement.workFacts` 一处；未退回 `ownRows`（`grep -n ownRows src/` 0 命中，r7 §2 清单 2 已证）；无覆写/旁路/兼容层/后置迁移；事件用既有 `crawl_task_event` 表。
- 第 4 项：见 §3.3 — 是「给真实事实加表示」，非给不存在的东西加判定；`pendingPageFactsWorkIds` 有唯一调用方（`workFacts`），`TASK_STATUSES` 有调用方（task-view:60、settlement:26），无无调用方公开面、无不可达分支、无「以后可能」回退。
- 第 5 项：事实写入 1 处、读取 1 处、`totalKnown=false` 出口 1 处；状态全集 1 份；页计数仍同取 `facts.pages` 一份事实。

**状态**：✅ 已闭（阻断 1/1）。

### §2.2 挂账 1 —— `newPages` 已核实 0 却显示 `null`

**根因**：`counters.js:43-56` 的 `sources` 初始化给了 `checked`/`retained`/`completeWorks`/`partialWorks`/`pendingPages`/`dupPages` 六个字段（4 个数值计数初值 0），**唯独 `newPages` 无初值**；`:110` 只在「该来源至少一页 `new`」时赋值。于是「已测量、确证为 0」的来源经 `task-view` 的 `?? null` 显示为 `null（未知）`，与同一行 `dupPages=0`/`pendingPages=1` 两种口径并存（r7 §2 清单 6(1)）。

**改法**：
| 落点 | `文件:行` | 内容 |
|---|---|---|
| 初始化补位 | `src/server/crawl/counters.js:55` | `sources[source]` 加 `newPages: 0`，与四个同级数值计数同源初始化。 |
| 不可核实来源不抹平实测 | `src/server/crawl/counters.js:112-120` | `unverifiableSources` 仍把 `completeWorks`/`partialWorks`/`pendingPages`/`dupPages` 置 `null`；`newPages` 改为 `if (!pagesBySource.has(src)) sources[src].newPages = null`（`:119`）——已有真实新增页实测的来源保留数字（避免 `counters-settlement.test.js:132` 期望 `5` 被无条件抹成 `null`），无实测的不可核实来源仍 `null`（G-CAND-329 不以 0 代未知）。 |
| 两种情形各一条断言 | `tests/integration/crawl/task-routes-round.test.js:85`（E08 `/ :130`（E09） | `:85` `p.newPages === null`（不可核实来源，承载未知）；`:130` `y.newPages === 0`（已核实 0，原 `=== null` 改 `0`）。 |

**改前 / 改后实跑输出**（探针 S1 Y_SOURCE，`m3m4-srfix-r9-hanging-before.txt` / `-after.txt`）：
```
改前： Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":null,"dupPages":0,"completeWorks":0,"partialWorks":1,"pendingPages":1}
改后： Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":0,"dupPages":0,"completeWorks":0,"partialWorks":1,"pendingPages":0}
```
E08 不可核实来源 `p.newPages=null` 仍成立（两种情形各留一条断言，派单硬要求）。S2（Y 为更早轮、本轮未登记）仍全 `null`（`-after.txt` S2 与 `-before.txt` 一致）。

**每项改法自证不违反第 2—5 项**：第 2 项 `counters.js` 单文件 ≤20 KB、纯函数口径可单测；第 3 项 `newPages` 只在 `metricsFor` 一处聚合，无第二套计数；第 4 项 `!pagesBySource.has(src)` 是「已有实测 vs 无实测」的真实分流，非对上层不变量重复校验、非不可达分支；第 5 项 与 `dupPages`/`pendingPages` 同源 `facts.pages`、同一初始化块，一处小改不扩散。

**状态**：✅ 已修（挂账 1/2）。

### §2.3 挂账 2 —— `pendingPages` 按 `workSources` 广播

**根因**：`counters.js:80`（r8）`for (const src of workSources) sources[src].pendingPages += cls.pendingPages.length` 把作品待确认页数对**每个**登记来源各加一次；p4 事实属主是 P（页行 `source=P`），Y 被记 1 无依据（r7 §2 清单 6(2)）。

**改法**：
| 落点 | `文件:行` | 内容 |
|---|---|---|
| 按页属主归属 | `src/server/crawl/counters.js:97-108`（`:103-107`） | 删 `workSources` 广播；在 `facts.pages` 单一循环里，`state==='pending'` 按页自带 `p.source` 归属 `sources[p.source].pendingPages += 1`。 |
| 完整度判定不删 | `src/server/crawl/settlement.js:58`（`classifyPidPages`） | `cls.pendingPages` 仍由判定器给出、供 `completeness` 使用，未动。 |
| 受影响断言同步 | `tests/integration/crawl/task-routes-round.test.js:124` / `:132` | `:124` `p.pendingPages === 1`（p4 属主 P）；新增 `:132` `y.pendingPages === 0`（不广播给 Y）。 |

**改前 / 改后实跑输出**（同上两文件，S1）：
```
改前： Y.pendingPages=1（p4 属主 P 却广播给 Y，假数）
改后： Y.pendingPages=0 ；P_SOURCE ... "pendingPages":1（m3m4-srfix-r9-e01-probe.txt S1，属主 P 真实）
        S2 未登记来源仍全 null（不作广播、不编造）
```
E09 三项互斥不变：`:122-125` `newPages=2`/`dupPages=2`/`pendingPages=1`/合计 `5`；G-CAND-213 不回归 `:127-128`。

**每项改法自证不违反第 2—5 项**：第 2 项 域逻辑在 server，UI 不掺判定；第 3 项 待确认页计数唯一在 `metricsFor` 一个循环，删的是重复累加、未加旁路；第 4 项 按 `p.source` 归属是读既有事实，非新增校验；第 5 项 与 `newPages`/`dupPages` 同循环、同 `facts.pages` 一份事实，`classifyPidPages.pendingPages` 单一职责不变。

**状态**：✅ 已修（挂账 2/2）。

---

## §3 §选择（新增持久表示的落点、为什么不是第二套台账、为什么不是第 4 项禁止项）

### §3.1 落点选型 `[选择]` 与替代方案
**选**：在 `engine.processRecord`（`src/server/crawl/engine.js:47-60`）经既有 `repository.appendTaskEvent` 写 `crawl_task_event.kind='page_facts_pending'`、`detail.workId=result.workId`。
理由：`processRecord` 是**唯一**同时持有三样东西的位置——① 准入结果（`result.workId`，`:33`）；② task/round 上下文（`task.id`/`round_id`）；③ 既有事件载体 `appendTaskEvent`。事实在此落成 durable，下游 `workFacts` 才能读到。
替代方案与为何不选：
- **新表/新列/新迁移**（如 `crawl_work.pages_pending` 标志）→ 后置迁移修缮基线、新造并行台账，违反第 3 项；不选。
- **写进 `admission.admitSourceRecord`** → `createAdmission(db)` 只有 `db`，无 `repository`/`taskId`/`round_id`，需把 task 反向穿透进 `platform/works`（违反依赖单向，第 2 项）；且 `backfill.runBackfill` 也直接调 admission（无 task），会产生无主事件；不选。
- **不落事件、由 `workFacts` 从版本行数/`created_at` 反推取页成败** → 派单硬要求 5 明禁（U 与 D 在库里同形，反推必误判）；不选。
- **写第二份结果字段**（`record`/`result` 上挂标记供 counters 再判）→ 同一事实两处写、counters 再判一次取页失败，违反第 3/5 项与派单「判据只在一处」；不选。

### §3.2 为什么不是第二套台账
- `crawl_task_event` 是 010 迁移既有表，早已承载后台事实（`kind='pair'`，`engine.js:76-79`）；本轮只是新增一个 `kind` 取值，**复用既有载体与既有读面**（`listTasksByStatus`/`listTaskEvents`），不建表、不建列、不建索引、不建独立查询实现。
- 事实**写入一次**（engine:53-60）、**读取一次**（settlement:24-33 → workFacts:118-122）、**出口一次**（`totalKnown=false` 与既有无 P 行分支共用）。不是「admission 结果一份 + 事件另一份」的并行记录：事件就是该准入结果在 crawl 域的**那一份**持久形态。
- 不在 `counters.js` 判「取页失败」（派单硬要求 2）：counters 只读 `workFacts` 给出的 `totalKnown`/`pages`，判据只在一处。

### §3.3 为什么这是「加一个真实事实的表示」，而不是第 4 项禁止的「给不存在的东西加判定」
- **事实真实、可达、可观测**：`backfill.js:83` 取页失败 → `record.pagesPending`；`admission.js:115-129` 返回 `work_linked_page_pending` 且不插版本行；r7 附录 A 经真实 `admitSourceRecord` 链已证 D 状态可达（§4）。本轮只是给这个**已存在、此前仅存于内存**的事实一个持久表示——修复的正是「事实存在却无持久表示，下游只能靠行数/时间轴猜」这一根因。
- 逐条对照第 4 项四类禁止：
  - **无调用方的公开面**：无。`pendingPageFactsWorkIds` 唯一调用方 `workFacts`；`TASK_STATUSES` 有 task-view:60、settlement:26 两个调用方；事件 `kind` 有写入方与读取方。
  - **对上层已保证的不变量重复校验**：无。上游（admission）**从未**把「页事实待定」持久化给下游，下游原本缺这个事实才出错；本轮是补缺，不是复验。
  - **不可达分支**：无。`if (record.pagesPending)` 由 N/D 场景实测可达（r7 复现 + NDU D）；U 无该事件走 `totalKnown=true` 正常分支。
  - **为「以后可能」写回退**：无。事件是当前轮结算正确性所需，无未来兼容/回退语义；按 AGENTS.md §3「不为兼容旧产物做任何让步」，未给 r8 旧数据加兼容分支。
- 反证：若反过来让 `workFacts` 去处理「有 `crawl_work` 行、无 `page_facts_pending` 事件」这种生产不可达状态（§4 r7 短链造出的形），那才是给不存在的东西加判定（第 4 项）——本轮**拒绝**这么做，据实登记而非加防御代码。

### §3.4 `[选择]` 事件门禁条件取 `record.pagesPending` 而非 `result.result`
取 `record.pagesPending`（`engine.js:53`）作写入门禁，`detail.workId` 取 `result.workId`（`:58`）作事实来源。二者等价：`admission.js:115` 当且仅当 `record.pagesPending` 为真才返回 `work_linked_page_pending`（两分支 `:117`/`:129` 皆如此）。选输入标志的理由：它是 `backfill.js:83` 的取页失败**地面真相**、在 `processRecord` 内先于早退分支可得、直指原因；替代方案 `result.result === 'work_linked_page_pending'` 功能等价（若审核席偏好字面「以准入结果为门禁」，换此条件不改变任何行为与用例结论）。事件负载仍来自准入结果，符合派单「准入结果是事实来源」。

---

## §4 证据诚实性：r7 附录 A 复现脚本在 r9 上的 stale 输出（重点，据实登记，非产品回归）

**据实披露**：施工一审 r7 附录 A 的自包含复现脚本 `D:/tmp/r8-fr7-repro.mjs`（r7 标注「二审可直接 `node` 跑」），**在 r9 候选上原样复跑仍打印 D `totalKnown=true`**（全文 `artifacts/B04/evidence/m3m4-srfix-r9-repro-artifact.txt`）：
```
$ node D:/tmp/r8-fr7-repro.mjs
[D 有历史 P 行（读面扩开副作用）] pend.result=work_linked_page_pending versionRows=3 totalKnown=true states=["previous","previous","previous"]
[D ...] summary.kpis.newPages=0  (259 应为 null=未知)
```
本轮**未修改该脚本**（它是 r7 的复现资产，改它等于篡改证据），也未据此声称阻断未闭。

**为什么这不是产品回归（结构性证明）**：该脚本是**短路链**——直接 `createAdmission(f.db).admitSourceRecord(...)` 造历史行与 pending 结果、直接 `f.addWork(...)`（测试夹具，走 `repository.recordWork`）**伪造 `crawl_work` 行**、直接 `createSettlement(...).workFacts(...)`；**全程不调用 `engine.processRecord`**。r9 的修复机制是「`page_facts_pending` 事件与 `crawl_work` 行写在 `engine.processRecord` 同一处」（`engine.js:33/41/53-60`）。短路脚本造出了行却绕过了事件写者，于是库里「有 `crawl_work` 行、无 `page_facts_pending` 事件」——这在 r9 生产里**不可达**：
```
$ grep -rn "recordWork|submitCandidate" src/server/crawl/*.js   # 生产写者唯一性
engine.js:41 gates.submitCandidate → gates.js:12-13 repository.recordWork → repository.js:191
=> crawl_work 行唯一生产写者＝engine.processRecord；任何 pagesPending 记录要成为 workFacts 输入，
   必过 processRecord，而该调用必写事件。「有行无事件」无法在生产构造。
另：backfill.js:14-27 runBackfill 虽直调 admission，但只汇总准入结果、不写 crawl_work 行
   （main.js:196 / refresh.js:87 两处调用），不进 workFacts 读面，不构成第二条可达路径。
```
r8 时代没有事件概念，短链才与真实链同形（故 r7 用它复现成功）；r9 引入事实表示后两者不再同形。**派单硬要求 4 已明确要求 N/D/U 用「真 `:memory:` 库 + 真实 `admitSourceRecord` 链」**——本轮的权威复现是 `page-facts-pending.test.js` / `m3m4-srfix-r9-ndu.mjs`（真实 `engine.executeTask → admission` 链），它同时驱动 `gates.submitCandidate` 与 `appendTaskEvent`，是生产链的忠实代表（§2.1 改后输出：D `totalKnown=false`/`newPages=null`、U `true`/`0`）。

**结论**：r7 附录 A 脚本是 r8 基线的复现工具，在 r9 已退化为过时的短链；改后验收以真实链用例为准。此差异**如实登记、不掩饰、不加防御代码掩盖**，供审核席判断是否接受「复现脚本须同步升级到真实链」。

---

## §5 记账回填（`fill.json` / `rule-table.md`）

- **影响面扫描**（全表 315 行 `ev` 文本搜 r9 改动文件，脚本实跑）：
  ```
  task-routes-round.test.js   -> seqs [315]
  counters.test.js            -> seqs [197,198,200,205,315]   （未改，行号仍真）
  counters-settlement.test.js -> seqs [207,210,248,259,320,435]（未改，行号仍真）
  task-last-round.spec.js     -> seqs [313,315,316,317,321,322,325,432]（未改，行号仍真）
  m3m4-srfix-r8-probe         -> seqs [315]
  page-facts-pending.test.js  -> seqs []（新增，无既有行引用）
  ```
  → 仅 **seq 315** 的 `ev` 含被 r9 编辑文件的行号，故本单**只回填 seq 315 一行**；其余行 `ev` 的行号/证据锚点未被 r9 触碰（已逐件复核 `counters.test.js:120/125/127/131/136/141/147`、`task-last-round.spec.js:17/27/28-30/32/34`、`counters-settlement.test.js:132` 均仍真落断言），原样未动。
- **seq 315 回填**：`artifacts/B04/fill.json` 的 `rows["315"].ev` 行号按 r9 后真实断言行重锚（E08 `:62/:76—79/:81—85/:87`；E09 `:90/:95—115/:122—125/:127—128/:130—133`），补入 r9 新证据（`page-facts-pending.test.js:54/:62/:70`、`m3m4-srfix-r9-ndu.mjs/-ndu.txt`、`m3m4-srfix-r9-e01-probe.txt`、`-hanging-before/-after.txt`），并如实登记 E08 `p.newPages=null`、E09 `y.newPages null→0` 与 `y.pendingPages=0` 三处断言改动。`id`/`status`（G-CAND-329／已实现）/`depends` 未改——**不改判任何 seq、不新增待依赖**。
- 新增 `notes` 1 条（r9 整改记账出口，含影响面扫描结论）。
- `JSON.stringify(j, null, 1) + "\n"` 字节往返 `roundtrip_identical=true`（`316878 B`），无大 diff。
- `rule-table.md` **仅**经 `node tools/export-batch-table.mjs B04` 机械重生成（`B04：315 条，已判定 315，未判定 0`），`verify-batch-table.mjs B04` 末行 `PASS BATCH-TABLE B04`（统计 98/214/3 与回填前一致，证明未误改判）。

---

## §6 证据清单（`artifacts/B04/evidence/m3m4-srfix-r9-*`）

| 文件 | 内容 |
|---|---|
| `m3m4-srfix-r9-ndu.mjs` / `.txt` | N/D/U 三场景脚本与输出（真 `:memory:` 库 + 真实 engine→admission 链） |
| `m3m4-srfix-r9-e01-probe.txt` | E01 探针改后复跑（2/2/1、THREE_SUM=5、MUTEX_OK=true） |
| `m3m4-srfix-r9-hanging-before.txt` / `-after.txt` | 两挂账改前 / 改后探针 S1·S2 输出 |
| `m3m4-srfix-r9-repro-artifact.txt` | r7 附录 A 短链复跑 stale 输出 + 生产写入点唯一性核对 + 真实链对照（§4） |
| `m3m4-srfix-r9-target.txt` | 4 目标 spec/集成 + N/D/U + E01 探针 fresh rerun 汇总 |
| `m3m4-srfix-r9-node.txt` | 全量 `node --test`（825/824/0/1） |
| `m3m4-srfix-r9-build.txt` | `npm.cmd run build`（BUILD_EXIT=0） |
| `m3m4-srfix-r9-e2e.txt` | Playwright `--workers=1`（153 passed，E2E_EXIT=0） |
| `m3m4-srfix-r9-gate.txt` | 体积机检 count=0 + 四校验器 + 需求包 + export/verify + build/e2e 汇总 |
| （被复跑既有）`m3m4-srfix-r8-probe.mjs` | r8 E01 跨源证据探针，本轮只读复跑，未改一字 |

---

## §7 环境噪音与环境边界（据实登记，非缺陷）

- **PowerShell 5.1 编码**：`m3m4-srfix-r9-e2e.txt` / `-build.txt` 中文用例名/文案呈 mojibake；退出码 0、`153 passed`、`✓ built in 14.54s` 实跑通过，非失败。
- **`NODE_TLS_REJECT_UNAUTHORIZED=0` 警告 / Sass·Vuetify deprecation 警告 / npm 新版本 notice**：随 build 输出落入 `-build.txt`，构建成功，非缺陷。
- **Playwright 默认多 worker 历史 OOM**：本轮按派单用 `--workers=1`；`test-results/.last-run.json` 由 Playwright 生成（仓库外既有产物）。
- **后台执行限制 / 安全过滤**：本会话 print mode 不支持后台命令（`Background command execution is not supported in print mode (-p)`），build/e2e 改前台执行；Bash 内联 PowerShell 字面量被安全策略拦截，体积机检改用专用 PowerShell 工具、gate 汇总行经 node 追加。均为工具限制，非产物异常。
- **既有工作树**：起始态 `M HANDOFF.md` + 大量 B03 截图 `M`（整个未提交 B04 树，§7.2 主干未建成）；本轮未触碰。
- **哈希工具覆盖边界**：`srfixhash3.cjs` 83 件集合不含新增 `page-facts-pending.test.js` 与 `artifacts/`（§0.2），由 `node --test` 补足覆盖。
- **r7 附录 A 短链 stale 输出**：见 §4，非产品回归，据实登记。

---

## §8 五项最高要求逐条表态

1. **功能完整**：**成立**。3 个关闭对象均有可运行证据——阻断：N/D/U 三场景（`page-facts-pending.test.js:54/:62/:70`、`m3m4-srfix-r9-ndu.txt`）；挂账 1：`task-routes-round.test.js:85/:130` + `-hanging-before/-after.txt`；挂账 2：`:124/:132` + 探针 S1 P/Y。E01 跨源读面 2/2/1 未削弱。gate 全绿（§1）。seq 覆盖不丢：`fill.json` 315 行仍在、seq 315 行号逐行落断言、未改判任何 seq。
2. **模块化**：**成立**。依赖单向（crawl 只注入 `repository`/`listVersions`；事件写者 engine 在读面 settlement 上游）；领域可脱离 UI 测试（N/D/U 纯 server 链 33/33）；`SIZE_GT_20000_COUNT=0`；新增测试按功能边界独立成文件，未撑大既有文件。
3. **禁止补丁套补丁**：**成立**。页事实权威仍 `settlement.workFacts` 一处、页计数权威仍 `counters.metricsFor` 一处；未退回 `ownRows`、未加覆写/旁路/兼容层/后置迁移；新事实复用既有 `crawl_task_event` 载体与既有读面，未造并行台账；`verify-readers` `PASS ZERO-READER keys=798`。
4. **禁止给不存在的东西加判定、校验**：**成立**。新增的是「真实、可达事实」的持久表示（§3.3），非对不存在/已保证/未来之物加判定；无无调用方公开面、无不可达分支、无回退；并明确**拒绝**为 r7 短链造出的生产不可达状态加防御代码（§4）。
5. **必须留下良好的修改空间**：**成立**。事实写 1 处 / 读 1 处 / `totalKnown=false` 出口 1 处；状态全集 1 份（`TASK_STATUSES`，消除 task-view 重复）；页计数同取 `facts.pages` 一份、同循环单一累加；一处小改（初始化补 `newPages:0`、按 `p.source` 归属）不牵涉投影/UI 结构。

**五项同时成立；`node --test` 0 fail + 单文件 count=0 + 四校验器末行 PASS + 3 对象各有可运行证据，本批第一段 gate 全绿。**

---

## §9 最终

- 阻断 `M3M4-FR7-E01` **1 条已闭**（真实 engine 链 N/D/U：D `true→false`/`0→null`、U 保持 `true`/`0`、N 防回归；E01 探针 2/2/1 不削弱）。
- §2 清单 6 两条挂账 **2 条已修**（`newPages` 已核实 0 显示 0、不可核实仍 null；`pendingPages` 按 `p.source` 归属不广播）。
- **如实登记**：r7 附录 A 短链复现脚本在 r9 仍打印 D `totalKnown=true`（§4），系绕过 engine 事件写者的生产不可达状态，非产品回归；改后验收以真实链用例为准。此点交审核席裁定是否要求「复现脚本同步升级」。
- 本轮产新字节（内容层），须回一审、一审 PASS 且候选一致后才可二审；本报告**不构成** B04 收口、**不构成**功能已实现。

```
M3M4 SR-FIX R9 DONE closed=3/3
收尾哈希（srfixhash3.cjs）：TOTAL_BYTES=644347 FILES=83 MISSING=0
```
