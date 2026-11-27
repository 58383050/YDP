# B05 M5 方案 · 一审增量 r22

审核对象：`artifacts/B05/m5-plan.md`（一审 r21 FAIL/2 后的整改 r22）。整改报告＝`artifacts/B05/m5-plan-remediation-r22.md`（仅作指针核验对象，不作判据）。本轮只核 F02 反例可达性、指纹指针、F01 协议未改与记录卫生；结论全部基于文件字节、现行源码行与独立复算。

## §指纹独立复算

| 口径 | 实测 | 与派单／自报比对 |
|---|---|---|
| 整文件 | **132391 B / 680 行（CRLF=680）/ SHA-256 `34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7`** | 与派单逐字相等；与 `artifacts/B05/m5-plan-remediation-r22.md` 末行 `REMEDIATION_R22: DONE bytes=132391 lines=680 sha256=34a5f59d…` 逐字相等 |
| 正文（末行及其前导 CRLF 两字节均不计入） | **132273 B / 678 行（LF=678）/ SHA-256 `9ab23052d2e6de328918d1171584f2d5f29ec898e86939d1191c1d77cecdeda6`** | 与 `:680` 自报 `bytes=132273 lines=678 sha256=9ab23052…` 逐字相等 |
| 对照：正文含末行前导 CRLF | 132275 B / 679 行 / `d3bbf508f1eb30eb73bc6a9ea7a78459030322a58ea42417e376015d53e51430` | 仅对照，不成立 |

字节形态：首三字节 35,32,66（`#`、空格、`B`）——**无 BOM**；CRLF=680、孤立 LF=0、孤立 CR=0、C0 控制字符=0、U+FFFD=0。

## §Q1（B21-01）F02 反例改为 queued T1 —— 闭合，附一条构造观察

`:617` 的 F02 段现文：「E1 开 H1；T1 首条记录失败后由 engine.runTasks 收尾回队（engine.js:188—191，:190 先于 :191 retryPass 判断）置 `queued`，drain 结束时 T1 仍 `queued`、`round_id=H1`（不是 failed_retryable），E1 队列项 failed_retryable；E2（origin=H1）开 H3 时 `ensureTask` 在 scheduler.js:55—57 看到 active `queued` T1（`repository.js:10` 的 ACTIVE_TASK_STATES 含 queued）并复用 T1（task.round_id=H1）；`bindRescanExecutionRound(E2,H1)` 必须命中，`(E2,H3)` 不存在或存在也不影响 H1 的阻塞判定；H1 的候选在 E2（以及 E1 若仍未终态）期间零 candidate→gate_pending、零发布，直到对应 E2 真正 done；断言 H1 被查询命中、H3 不被绑定」。

逐句核：

1. **回队步**：`src/server/crawl/engine.js:188—191` 先取 `failed_retryable` 行，`:190` 更新为 `queued`，`:191` 才判 `retryPass`；现文「:190 先于 :191 retryPass 判断」与该源码一致。`runTasks` 的重试趟再失败后，尾部同一回置把 T1 留为 `queued`，故「drain 结束时 T1 仍 queued、round_id=H1」成立。
2. **复用步**：`src/server/crawl/scheduler.js:55—57` 的 `ensureTask` 调 `repository.findActiveTaskByArtist(artistId)`，命中即复用；`repository.js:10` 的 `ACTIVE_TASK_STATES = ('queued','running','yielding')` 含 `queued`，`repository.js:111—115` 按该集合查询。T1 为 queued、H1，故 E2 的 `ensureTask` 复用 T1，`task.round_id=H1`。
3. **绑定与断言**：`bindRescanExecutionRound(E2,H1)` 命中；`(E2,H3)` 在干净用例中不存在，H3 不被绑定；H1 由 (E2,H1) 的执行关联命中前置查询，E2 done 前零 `candidate→gate_pending`、零发布。
4. **旧写法已清净**：`:617` 内不再出现「E1 开 H1、T1 failed_retryable；E1 自动重试开 H2、T2…」；全文 `rg 'T1[^。]{0,20}failed_retryable'` 0 命中，H2/T2 在该段 0 命中。仅存的 `failed_retryable` 是「（不是 failed_retryable）」与「E1 队列项 failed_retryable」——前者明确否定 T1 的状态，后者指队列项，不构成同对象两义。
5. **与 684 口径不矛盾**：`:618` 已补限定「failed_retryable 不算 active（仅供新建/ensureTask 的 active 复用集合，`repository.js:10`）但算未定（`roundHasUnsettledTasks`，`repository.js:61—67`），两口径各自真实用途」；T1 queued（active）与 E1 failed_retryable（未定、不 active）分属两义，与 F02 段相容。

**构造观察（O22-01）**：F02 段假定 E2 提交时 E1 仍为 `failed_retryable` 且无 T2/H2。若 E1 是当时唯一的 failed 项，`enqueueRescan` 末尾的 `promoteFailedRescan()`（`repository.js:372—380`，全局按 id 最小取一）会把 E1 回 `queued`；其递归重试趟开 H2、因 T1 仍 failed_retryable 而新建 T2→H2，E1 最终仍 `queued`。此后 `queue.submit(A)` 经 `repository.enqueueRescan`（`:348—354`，只合并 queued/running）会并入 E1 而不新建 E2；即便另行执行，A 的最新任务已是 T2，E2 的 origin 将是 H2 而非 H1。要得到计划所述状态，须有一个更早的 failed 重扫项占据 `promoteFailedRescan` 的最低 id（真实失败可造、非夹具），或改用 r7 的 E1 done 构造（E1 完成、T1 经 `runTasks` 留 queued、E2 origin=H2，但 bind 仍为 H1）。计划未写明该构造步骤，故列观察；核心修法（绑定 `ensureTask` 返回任务的 `round_id`）本身成立。

## §Q2（B21-02）指纹指针 —— 闭合

`:675` 现文「整文件实测（含末行）另记于 `artifacts/B05/m5-plan-remediation-r22.md` 末行」。实测该文件存在（4291 B），末行为 `REMEDIATION_R22: DONE bytes=132391 lines=680 sha256=34a5f59d…`，与本候选整文件 `132391/680/34a5f59d…` 逐字相等；不再指向 r19 的旧候选（`128111/ee9ae2c6…`）。**通过**。

## §Q3（协议本体）—— F01 修法未被顺手改动

- `:419`、`:420`、`:421` 与 r21 一审记录的引文逐句对照：前提定义／双关联／`EXISTS` 查询／真值表（`:419`）、画师域两步与「r20 所述…作废」「均只调用同一 `partialReleaseEligible`」「无第二迁移/发布判断」（`:420`）、`closeIfIdle`/`engine.js:169`/失败入口补齐（`:421`）均未改写，位置未变。
- 未发现与 F01 直接相关的可核改动：`:419—421` 与 r21 一审引文逐句一致；其余登记改动是 `:617`（F02 段重写）、`:618`（限定半句）、`:675`（指针 r19→r22）、`:680`（末行指纹）。`:618` 的新增是「（仅供新建/ensureTask 的 active 复用集合，`repository.js:10`）但算未定（`roundHasUnsettledTasks`，`repository.js:61—67`）」这一限定，属于对既有「不算 active 但算未定」的半句补充，不触 F01 的发布前提、全轮形态或分工。
- 未发现 `:419—421` 的新增/删除语义（如第二前提、整体短路、改发布归属）；F01 修法仍为「同一 `partialReleaseEligible` 逐画师组过滤，mark 只迁 eligible、apply 发布前重求」。

## §Q4（记录卫生）—— 通过

| 项 | 实测 | 结论 |
|---|---|---|
| 标题（`^#{1,3} `） | 17 | 通过 |
| `M5_PLAN: PASS-READY` | 1（`:680`） | 通过 |
| `completeRound({ roundId, reordered })` | 1 | 通过 |
| 数字行（`| <seq> |`） | 70（§1 30＋§5.1 10＋§6 30） | 通过 |
| §7 `[选择]` 数据行 | 16 | 通过；`:672` 写「16 项」，一致 |
| §1 seq 连续 | 124、125、675—689、751—761、1041、1068 | 30 行，无缺号 |
| U+FFFD | 0 | 通过 |
| C0 控制字符（除 TAB／CR／LF） | 0 | 通过 |
| 表格未转义竖线 | 0 处列数不一致 | 通过 |
| 两口径指纹 | 正文 132273/678/`9ab23052…`；整文件 132391/680/`34a5f59d…`；对照 132275/679/`d3bbf508…` | 与 `:680` 及 r22 报告末行逐字相等 |

## §结构项（`AGENTS.md` 原文逐条）

| 项 | 结论 | 依据 |
|---|---|---|
| 2① 依赖接口不依赖实现 | 通过 | §2.4 `:388—411`、`:413—423` 只认导出签名／组合根注入；runner／admission／DPY 均经注入，view 只读 `similarity`／`markers`；新增读面 `hasUnsettledRescanForArtistRound`／`bindRescanExecutionRound` 在 `crawl/repository.js` 既有职责内（§4 `:509—512`），无深引用对方内部路径／内部字段。 |
| 2② 单一职责 | 通过 | §4 `:496—545` 每文件一句职责；`顺手` 0 命中、`还…还` 0 命中；`gates.js` 仍是「门槛与统一入流唯一权威」，新增 `advancePartialRelease` 编排既有两步，不并第二发布器。 |
| 2③ 组合优先于继承 | 通过 | `:663`「无 `extends`」；全文 `extends` 仅此声明 1 处，无继承实现；复用走 `createEngine({pairs})`／`createGates(deps)` 式组合根与函数注入。 |
| 2④ 状态纪律 | 通过 | §3 `:484—489` 登记全部新状态；`rescan_execution_round` 在册于 `:488`（含唯一写方与生命周期）；`:491`「除上表外，M5 不新增模块级可变状态」；豁免仍仅既有 `store.js`／`panel-stream.js`，未新增豁免。 |
| 单文件 20 KB | 通过（方案层） | 本轮无新增文件；`:512` `crawl/repository.js` 实测 19819 B、余 181 B → 施工前同批按功能边界把 `port_observation` 段（`:263—345`，约 6 KB）拆至 `port-observation-repository.js`，各文件 ≤20000 B、不事后拆；`gates.js` 4678 B、`engine.js` 14757 B，新增量远低于上限。无压缩／生成绕过／`--no-verify`／上调阈值。 |
| 第 4 项 禁止给不存在的东西加判定 | 通过（O22-01 为用例构造说明，非不可达分支） | 新增导出均有具名调用方（`bindRescanExecutionRound` ← engine；`hasUnsettledRescanForArtistRound` ← `partialReleaseEligible`；`advancePartialRelease` ← 三入口；`recoverPartialRelease` ← main 启动链）：无无调用方公开面。F02 断言在 T1 queued 下可由真实 `runTasks`/`ensureTask` 链进入；O22-01 只要求补足 E1 保持 failed 的构造步骤，不构成不可达分支。 |

## §增量四项

| 项 | 表态 |
|---|---|
| I1 改动完备性 | F02 段已按 queued T1 重写，旧 `failed_retryable` 起步与 H2/T2 残留已清净；`:675` 指针已改 r22；协议 `:419—421` 未改；仅余 O22-01 的构造步骤未写明。 |
| I2 红→绿复现 | 红：旧实现在 ensureTask 复用 T1 时用 `openRescanRound()` 的 H3 绑定；绿：新合同取 `task.round_id`，T1 queued/H1 时绑 (E2,H1)，H1 被前提阻塞。T1 的 queued 状态经 `engine.js:188—191` 可达；E1/E2 的具体布置见 O22-01。 |
| I3 消费端反证 | `:617` 断言 H1 在 E2 done 前零 `candidate→gate_pending`、零发布，H3 不被绑定；E1 仍未终态时该零迁移期由 `:617` 的「(以及 E1 若仍未终态)」覆盖。 |
| I4 增量资格 | 候选由 r21 的 131915 B／`3e6c0cca…` 变为 132391 B／`34a5f59d…`，属内容层改动，具备增量资格。 |

## §观察项（不占阻断）

- **O22-01**：F02 段的 E1/E2 构造未写明「E1 为何在 E2 提交时仍 failed_retryable 且无 T2/H2」。若 E1 是唯一 failed 项，`promoteFailedRescan`（`repository.js:372—380`）会回队 E1，递归重试开 H2 建 T2，`enqueueRescan` 又会把 E2 并入 E1；计划所述 `E2（origin=H1）` 不成立。建议补一步：用更早的 failed 重扫项占住最低 id（真实失败可造），或改用 r7 的 E1 done 构造（E2 origin=H2，bind 仍 H1）。核心修法不受影响。
- **派单口径注记（不计观察）**：派单 §2 Q4 写「与 `:662` 计数一致」；实测 `:662` 是 §8「1. 功能完整」行，§7 计数行是 `:672`（「16 项」）。方案自身 `:672` 与 §7 16 条一致，不构成方案缺陷。

## §结论

B21-01 的核心缺陷已闭合：T1 经 `engine.runTasks()`（`engine.js:188—191`，`:190` 先于 `:191`）回 `queued`、仍在 H1；`ensureTask`（`scheduler.js:55—57`）按 `ACTIVE_TASK_STATES`（`repository.js:10`）复用 T1，`bindRescanExecutionRound(E2,H1)` 命中，H1 在 E2 done 前零迁移零发布；`:618` 的限定半句消除了「failed_retryable 不算 active」与「未定」的两义。B21-02 的指针已改指 r22 且末行指纹与整文件一致；`:419—421` 的 F01 协议未被改写。唯一遗留是 O22-01 的用例构造说明，属观察不占阻断。

M5_PLAN_FIRST_REVIEW_R22_INCREMENTAL: PASS/1
