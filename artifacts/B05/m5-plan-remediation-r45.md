# B05 M5 方案 · 整改 r45（闭合二审增量 r26 的 F26-01／F26-02）

## 结论

**DONE**。两项阻断闭合：F26-01——主例阻塞构造重构为「R0 产生旧失败行与 F 的 candidate 行（无重扫队列项）→ E0 真实 INSERT（origin=R0、execution=C）→ C 执行失败后 E0 落 failed_retryable → E1 真实 INSERT 且 `origin_round_id=C`（合并面只查 queued/running，对 failed_retryable 的 E0 不命中，全程无合并窗口）→ E1 在案后的 (C,A) 组入口 1 求值被 origin=C 阻塞」；F26-02——撤销「单变异一（只移除『∈当前必要集合』过滤）必须红」，删除页对读面调用计数／框定求值等全部内部调用轨迹断言，替换为行为级观测清单，唯一保留的单变异（条件②读面换成作品级聚合）改判行为红（行一误拦）。候选只动 `:690`（红 4 段整段重构）、`:751`（报告指针 r44→r45）、`:756`（末行指纹）三行。

## 对象与基线

| 口径 | bytes | lines | SHA-256 |
|---|---:|---:|---|
| 改前 `artifacts/B05/m5-plan.md` 整文件（快照 `D:/tmp/m5-r45-before.md`） | 230571 | 756 | `eace851f23c5b504ffaac9847299c91e8bd415ce5b031dcc36f63ea571fe1140` |
| 改后整文件 | 231133 | 756 | `7518b31fc970d573e1084a25542f5f69a36d9b442a21d69435ed0018b1da7971` |
| 改后正文（去末行及其前导 `CRLF`，`:756` 自指口径） | 231015 | 754 | `aaa953f812de737f93be42450d2467d89003bdabb35b49dfb9e7ca68fcef5f78` |

卫生：CRLF 保持（CR＝LF＝CRLF＝756、孤 LF／孤 CR＝0）、无 BOM、U+FFFD／BEL／C0（除 CR/LF）／DEL＝0、TAB＝0（与改前基线同值）；`:756` 自指与正文实测一致；末行唯一。`git diff --no-index -U0` 实证 hunk 仅 `:690／:751/:756`。

## F26-02 · 删除清单与替换（原行号均在 `:690`）

| # | 原断言原文摘录 | 处置 | 替换后的行为断言 |
|---|---|---|---|
| 1 | `**单变异一（O-R25-2，只移除「∈当前必要集合」过滤）**：…→ coverStatesOfPair 被以 {w0,F0} 追加调用 → 该次求值内调用次数＝2（≠1）→ 主例调用证据断言红…变异的可观测红＝页对读面调用计数…若无此钉态…调用次数仍 1——假绿由此堵住。` | 整段删除 | 撤销理由段：r26 已证明该变异查询可先返回较新的 w×a0、w 的形态 2 仍成立、求值提前停止、页对读面真实调用轨迹与正确实现相同；过滤放在查询内联还是求值后是语义等价重构，属实现自由度，不作区分断言（最高要求 4）；`:82` 内联过滤仍是唯一权威实现，`:419` 条件①语义要求不变 |
| 2 | `**主例调用证据（F24-01／O-R25-1，断言名 B05-683 红4-主例-页对读面调用证据）**：…测试框定单次 advancePartialRelease 触发的 partialReleaseEligible 求值…并逐函数精确断言：该次求值内 coverStatesOfPair 恰被调用 1 次、参数恰为规范化页对 {w0,a0}…coverStatesOf 恰被调用 1 次、workIds 恰为 [w]…作品级聚合面除该次逐件分类外读取 0 次…两条精确计数各自独立变红。` | 整段删除 | 行为观测清单段：断言只认发布集合（`crawl_work` released／partial_released／candidate 现态）、`markScanComplete`／`applySimilarity` 是否发生（candidate→gate_pending 迁移与发布行写入）、是否关轮、HTTP 面可见结果、持久失败行是否被改写 |
| 3 | 单变异二红句：`该变异不再调用 coverStatesOfPair（该次求值内次数＝0≠1）→ 断言红，且其②路径…令 coverStatesOf 调用次数＞1（≠1）同红` | 改写 | 行为红：行一输入（作品聚合 `pending`、页对两端均 `ready`）下聚合值被充作 a0 页现态 ⇒ 行一被误拦（a 不发布，期望落空）⇒ 红（＝`B05-683 红4-对照-聚合读面反例` 的行为断言） |
| 4 | 钉态句：`该旧行被 :82 listPairFailures({ workIds, necessaryPairs }) 内联过滤排除、不入②求值` | 改写 | `该旧行因①（∉当前必要页对集合）不入 w 的证据求值（过滤位点放在查询内联还是求值后属语义等价的实现自由度，不作区分断言）` |
| 5 | 求值与期望句：`listPairFailures({workIds:[w], necessaryPairs}) 内联过滤当前必要集合 → 仅返回 w×a0（w×F 旧行被①过滤不入结果）` | 改写 | `w×F 旧行因①（∉当前必要集合）不入证据求值，w 的证据页对＝w×a0`——不再断言查询返回形状（返回形状属实现自由度） |
| 6 | `红例不要求真实网络：…经真实 executor 落终态失败行并随重启延续…` | 改写 | `…并在后续求值持续在案`（新构造无重启） |

- **全文件自查**：调用计数／遍历顺序模式（恰被调用／调用次数／次数＝／读取 0 次／调用 0 次／≠1／调用计数／遍历顺序／返回顺序／逐函数精确断言）改后仅剩 `:690` 一处命中——「queue.recover／scheduler.recover 调用计数恰 1」（F14-03 恢复写点一次性）——它是生命周期写点不重触发的持久事实断言，不是页对读面调用轨迹、不依赖遍历顺序，r26 未标，超出本项范围不动（I4 改动完备性）。`:419`／`:565`／`:724`／`:424` 复核无同类断言。
- **语义等价自证**：改后每条断言只认 `crawl_work` 现态／迁移／关轮／HTTP 面／失败行不改写——同一次行为观测下，语义等价实现（过滤内联或求值后）均通过。
- **仍被挡住的语义不等价变异**：②聚合读面替换（行一误拦）；③删除 `undecodable` 行消费（行一的 g 证据不成立 ⇒ (c) 假 ⇒ a 不发布 ⇒ 行一期望落空）；反向变异（只认 g 的 `ready`、不读 a0 现态 ⇒ 行二误发布）。①的过滤位点在本例观测面不可区分——按最高要求 4 撤销区分断言，语义要求保留在 `:419`／`:82`。

## F26-01 · 新控制流（逐步、逐 `文件:行`）

1. **R0 产生旧失败行与 F 的 candidate 行**（此前 A 无任何重扫队列项）：`startup.js:11` `ensureStartupRound`＋`:16` `scheduler.ensureTask` 登记启动增量轮 R0；取数 [F, w]（F→w）：F 经 `engine.js:57—62` 准入、`:88` 封面回执、`:93—109` 落 similarityOk=true 回执（F 的 candidate 行真实落于 R0，R0 任务随后失败不结算、F 停 candidate）；w 准入后必要对 w×F 经真实 executor 比较、`comparePair` 对 w0 已取回字节确定性抛 `undecodable` → `:115` 落 `failed/undecodable` 在案行并原样重抛 → `engine.js:149—157` catch→`failRetryable`（T_R0 failed_retryable，失败路径不进 afterTask）→ R0 不结算不关。
2. **E0 真实 INSERT、C 开轮执行、先经 execution=C 阻塞**：真实 `POST /api/crawl/rescan`（`routes.js:41—43`）——此刻无同画师队列项，合并查询（仅 queued/running，`repository.js:350—354`）不命中 → 真实 INSERT（`repository.js:355—358`），origin＝提交时 A 最新登记任务所属轮＝R0（M5 写点 `:567`）；P2 kick 进 drain，普通源先清（`engine.js:188—191` 回队重试 T_R0、重比 w×F 再抛），`claimNext` 空且 `countActiveIncrementalTasks()`＝0（`repository.js:10` 不含 failed_retryable、`:68—72`）→ 重扫阶段认领 E0 置 running（`repository.js:363—369`）→ `executeRescanEntry` 调 `ensureTask({...,rescanId:E0})`：T_R0 非 active → 单事务 INSERT 新任务 T_C＋新开轮 C（full-rescan）＋关联 (E0,C)（`:419` 关联写点，新建必用本次新开轮）；T_C 取数 [a, g, w]（a/g 新记录；w 已在 R0 登记但无回执、`engine.js:49—54` 不跳过）——a、g 取得成功回执（g×a0 落 completed），w×a0 同字节确定性抛 `undecodable` → `:115` 落 w 的证据行 → T_C failed_retryable → `:414` 入口 1：(c) 经 w×a0 成立、`hasUnsettledRescanForArtistRound(A,C)`＝true（E0 的 execution=C 关联且 status∈running/failed_retryable，`:419`／`:724` 双关联）→ 本次求值已零迁移零发布；E0 随后落 failed_retryable。
3. **E1 真实写出 origin=C（决定性阻塞源）**：E0 failed_retryable 后再次真实 `POST /api/crawl/rescan`——合并查询（仅 queued/running，`repository.js:350—354`）对 failed_retryable 的 E0 不命中 → 真实 INSERT（`repository.js:355—358`），origin＝提交时 A 最新登记任务所属轮＝T_C 的轮＝**C**（任务行 id 登记序，`:723`）。全程无「同画师 queued 项导致 merged」窗口：两次 POST 分别落在「无任何队列项」与「既有项 failed_retryable」两个时点。
4. **决定性求值与断言时点**：E1 在案后 (C,A) 组的入口 1 求值——后续具名 kick 的 drain 内 T_C 经 `engine.js:188—191` 回队重试、自游标 w 起步（`engine.js:117—122`）重比 w×a0 同字节再抛；E1 自身被认领执行时开执行轮 H3 并失败回 failed_retryable，origin=C 不因认领/执行/失败改写（`:724`），此刻 E1 status∈failed_retryable。断言：a、g 停 candidate、无 candidate→gate_pending 迁移、无新 released/partial_released 行、C 未 closed、w×F 与 w×a0 行原样、w×g0 无行。
5. **三约束满足**：①origin=C 由 `enqueueRescan` 真实写出（非手工置态、非夹具预填）；②判定时点该 E status∈queued/running/failed_retryable；③全程无合并窗口。
6. **其余 origin=C 用例核查**（任务 §2.5）：`'683 H执行轮历史重扫未完不发布'`——E 为该画师首笔提交、提交时无同画师队列项 → INSERT、origin=C 真写，不撞合并，**保留不改**；`'683 常规 guard 通过但 origin=C 重扫未完成'`——E 为首笔提交（C 任务登记后、无队列项时 POST，C 任务 active 期间重扫阶段不认领）→ INSERT、origin=C 真写，不撞合并，**保留不改**。均不失实。

## 改前／改后摘录（`:690` 红 4 段）

- 改前：`历史执行轮 H（full-rescan，经重扫队列项 E_H 执行）取数 [F,w]…重启（startup.register() 登记独立增量轮 C——H 是 full-rescan 不被增量复用…）后、C 本趟执行前，经真实 POST /api/crawl/rescan 为 A 提交重扫项 E_C → enqueueRescan 写 origin_round_id=C（提交时 A 最新登记任务所属轮＝C）→ E_C 保持 queued ⇒ hasUnsettledRescanForArtistRound(A,C)＝true`
- 改后：`旧失败行与 F 的 candidate 行产生于启动增量轮 R0（startup.js:11 ensureStartupRound＋:16 scheduler.ensureTask 登记；此前 A 无任何重扫队列项）…①…POST…提交 E0——此刻 A 无同画师 rescan 队列项…真实 INSERT…origin＝…＝R0…②E0 落 failed_retryable 后…再提交 E1——合并查询（仅 queued/running）对 failed_retryable 的 E0 不命中 → 真实 INSERT…origin＝提交时 A 最新登记任务所属轮＝T_C 的轮＝C…③决定性求值＝E1 在案后 (C,A) 组的入口 1 求值`
- 单变异二红句改前／改后见删除清单 #3。

## 断言名与期望

| 断言名 | 处置 | 期望（行为级） |
|---|---|---|
| `B05-683 红4-主例-F现态钉ready` | 保留 | C 判定时点 w×F 两端现态 `ready`、与 w×a0 同一封面字节 |
| `B05-683 红4-对照-双端现态两行` | 保留 | 行一 a0 `ready`／a1 `pending` ⇒ a 发布（如实 partial_released）、g 停 gate_pending、轮不关；行二 a0 `pending` ⇒ a 阻断（candidate、零迁移零发布、旧行保留不动） |
| `B05-683 红4-对照-聚合读面反例` | 保留 | 聚合读面退回单值 ⇒ 行一误拦 ⇒ 红 |
| `B05-683 红4-主例-页对读面调用证据`（F24-01／O-R25-1） | **删除** | 替换＝行为观测清单：a、g 停 candidate、零迁移零发布、C 未关、两失败行 `state='failed'`／`reason='undecodable'` 原样（主例唯一保留单变异见下） |

## 唯一保留的单变异为何可见红

把 `:419` 条件②的读面换成作品级聚合（`:565` `coverStatesOf({ workIds })` 每件单值替代 `:108` `coverStatesOfPair` 按页两端值）后，行一输入（a 的作品聚合 `pending`——a1 在途，但页对 g×a0 两端现态均 `ready`）下，聚合值被充作 a0 页现态 ⇒ 条件②假 ⇒ g 证据不成立 ⇒ (c) 假 ⇒ a 不发布——与行一期望（a 经既有两步入流发布）相悖，`crawl_work` 现态断言红；行二输入下该变异同样误读现态（行二期望本为阻断，反向变异「只认 g 的 `ready`、不读 a0 现态」才误发布）——两行互为反例钉死「双端现态读面」与「单值聚合读面」的区分。该变异的红不依赖任何内部调用计数、调用参数或遍历/执行顺序，只认发布集合与迁移的持久观测。

## 五项最高要求逐条表态（本项改法自证）

- **2 模块化**：不新增文件、导出、继承或状态持有者；§3 状态持有者登记与 `:567` 的 20 KB 拆分规定原样；改动仅落在验收叙述与断言层级，模块间接口契约（`:82`／`:108`／`:115`／`:419`）一字未动语义。
- **3 禁止补丁套补丁**：无覆写、旁路、兼容层；`:82` 内联过滤仍是唯一权威实现，条件①语义要求不变；删除的是对不可观测差异的判定，不是规则本身。
- **4 禁止给不存在的东西加判定**：撤销单变异一正是执行本条——r26 已证明该变异在同一次行为观测下与正确实现不可区分；保留它会制造对语义等价实现永远误报红的死判定。行为断言只认既有持久面（`crawl_work`／`crawl_round`／`similarity_pair`／HTTP 面），不新增公开面、不写不可达分支。
- **5 必须留下良好的修改空间**：候选仅 3 行改动（`:690` 验收叙述、`:751` 指针、`:756` 指纹）；必要集合、页对现态读面、失败行证据资格、origin/execution 关联各仍单点，无第二份表示。
- **为何删掉调用计数断言不是降低验收强度**：验收强度的有效性与断言的可区分性绑定。r26 的静态走查证明：只删集合过滤后，变异查询可先命中较新的合法失败对 w×a0，w 的形态 2 仍成立、求值提前停止，页对读面真实调用次数与正确实现相同——该断言无法检出此变异，只能检出「等价实现」，属假红；把判定移到真正改变语义的变异（聚合读面 ⇒ 行一误拦）上，挡住的方案行（`:419` 条件②）不变，检出对象从「实现自由度」换成「语义差异」，强度不降反升。过滤位点仍受 `:419` 条件①的语义约束与一审核对（不新建机检，守 2026-11-03 裁定）。

M5_PLAN_REMEDIATION_R45: DONE bytes=231133 lines=756 sha256=7518b31fc970d573e1084a25542f5f69a36d9b442a21d69435ed0018b1da7971
