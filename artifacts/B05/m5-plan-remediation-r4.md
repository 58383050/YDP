# B05 M5 方案 · 整改 r4（二审增量 r3 FAIL/2）

整改对象：`artifacts/B05/m5-plan.md`。判法＝`m5-plan-second-review-r3.md` §F01／§F02（观察 O1／O3／O4 随改）。本轮只写本报告与候选方案两文件，未运行构建／测试／提交，未改产品、账目与旧报告。整改前整文件实测：65668 B／515 行／SHA-256 `02b6483564a285f8eb3a3957203389f26e702dde0323fc7b45d2f0f95a177442`（与派单一致）。

## F01 SIM/ADMIT 逐对异常沿既有 engine 重试链（FAIL→整改）

- **改了什么**：删除「任一页对抛错则 ok=false（engine 既有失败路径）」的假接缝，改为 `similarity(ref)` 对页对执行异常**原样重抛**；写明依据——现行 engine 只有异常分支才落失败重试（`crawl/engine.js:149—155` catch→`failRetryable`，`scheduler.js:188—191` 只从 `failed_retryable` 取重试；返回 `false` 只会写 `similarityOk` 后照常 `scheduler.complete`、gates 留 `gate_pending`，不会自动重试）。重抛后该作品当轮不得越过发布门槛、不得当作已完成跳过；既有自动重试再入时 `executor.getCompletedPairFact` 命中的已 completed 页对直接复用、只重算未完成页对。明写 M5 不新增补丁调度器、不改 engine/scheduler/gates 既有契约。
- **落在哪**：`artifacts/B05/m5-plan.md:275—281`。
- **配套**：完成回执改为「只在成功路径返回结果；抛错路径不落回执、直接走上述异常重试链」（`:286`）；§6 683 新增 `'683 逐对失败一次后沿既有重试成功'` 反例——真实 admission＋engine＋scheduler＋gates，比较器替身首轮抛错 → `similarity` 重抛 → 任务 `failed_retryable`、作品停留 `gate_pending`（不当已完成跳过）；既有自动重试再入后已 completed 页对复用（断言比较器不再收到该对）、未完成页对重算成功 → 回执 → `applySimilarity` 才 released（`:471`）。测试仍只以具名替身替换缺少来源的底层比较器／封面提供方。

## F02 发布前后同一条页级必要配对规则（FAIL→整改）

- **改了什么**：删除「与 admittedPagesOf 中**其它作品**的页组成无序页对（同作品页不自配）」的同作品排除语义，改为：必要检索与发布后 `planPairs` 取**同一条页级必要配对规则**——配对身份＝页 `{workId,pageKey}`，集合两两组成无序页对，**只排除左右为同一页身份的对**；同 workId 不同 pageKey 不排除（GM-302 新图互配按页，无「不同 workId 才比较」例外）。发布前集合＝ref 各页 × `admittedPagesOf` 全量页（ref 经 `submitCandidate` 入 candidate 后，其同作品其它页已在集合内——单个新多页作品的 p0×p1 也属必要页对）；发布后集合＝`planPairs` 的新图×旧图＋新图互配，同一排除规则。
- **落在哪**：`artifacts/B05/m5-plan.md:270—275`；§2.1 `planPairs` 注释同步「页对集合与 SIM/ADMIT 同一条页级必要配对规则（只排除同一页身份对自身，同 workId 不同 pageKey 不排除）」（`:114—115`）。
- **配套断言**：§6 683 新增 `'683 单作品页内新新对'`——单个新多页作品仅 p0/p1 时必要集合含 p0×p1；该对完成前 gates 不得翻 `released`，完成后 `applySimilarity` 才发布；发布后 `runPending` 建轮复用该已完成页对、不重算（`:471`）；保留既有两件新多页、首次 `releaseSet` 为空、发布后不重复计算反例（同格）。§6 685 括注同步「含同作品不同页 p0×p1，只排除同一页身份对自身」（`:473`）。

## O1 前端封装补 roundId（观察→同步）

`fetchSimilarityRound(artistId, roundId)` 补 `roundId` 参数并透传为查询参数（不带才走 latest），`similarityRoundUrl(artistId, roundId)` 同步拼入查询串——与 §2.3 定轮 HTTP 契约、§2.6 完成核对流程一致（`artifacts/B05/m5-plan.md:311—312`、`:317`）。不另建完成状态或轮次权威。

## O3 listPairFacts 范围说明覆盖复用输入（观察→同步）

消费方说明改为「当轮新完成＋复用页对事实：当轮新完成＝本函数，复用＝`planPairs.reused`（previousFacts＝`listCompletedPairFacts`）；两源同链汇入」（`artifacts/B05/m5-plan.md:62—63`）。不新增事实行、不另造持久关联。

## O4 职责表与残留欠账表述同步（观察→同步）

- §4 新增 `src/server/similarity/executor.js` 一句职责行（逐对执行／复用／落账唯一权威，admission 与 runner 共用同一实例）；`repository.js` 改「017 **五**表（round/round_page/pair/cluster/member）」；`runner.js`／`admission.js` 旧职责改「经统一 `SIM/EXEC` 执行器」（`:360—363`）。
- §5.2 缺口行改「严格/宽松**枚举值来源**」：谓词映射已按 G-CAND-119 括注同序对应（§2.1 [选择]），枚举值来源不在 M5 预置（`:454`）；§7 边界筛选生效面同步「严格/宽松→下载谓词映射已按 G-CAND-119 括注生效，边界生效不挂该枚举、枚举值来源缺口仍以 §5.2 登记为准」（`:501`）。施工只读一套口径。

## 指纹（两口径并列，O2 整改）

- **候选整文件实测（写完后，含末行）**：68661 B／529 行／SHA-256 `471262532d8581277c4a1888ef5753d16c2bb7b82fc3eb6f7d0798389b5b09b5`。
- **候选末行前正文（末行不计入）**：68547 B／528 行／SHA-256 `1bb17be94109dac2d483e73bcfbf7f57eeda10f7a8a1d563909c2796daa92519`；口径与自报已同步（`:525`、`:529`），不以旧自报替代本轮实测。

## 五项表态（第 2—5 项逐条）

- **F01**：②失败传递只沿 engine/scheduler 既有异常契约，不新增调度器、执行层或状态持有者，无 `extends`；③不另设补丁调度器、不改 engine/gates 既有实现，重试链唯一＝`failRetryable` 既有路径；④逐对执行抛错是契约明确规定的现有输入（`executor.ensure` 调注入的 `comparePair/factsOf`），非臆造防御，无新增无调用方公开面；⑤失败语义单点（重抛＋既有重试），`ok=false` 仅作对照说明、不是第二份失败表示。
- **F02**：②页对规则单点定义于 §2.4、两侧消费方引用，不复制判定逻辑；③不新增例外或旁路，排除规则唯一（只排除页身份对自身）；④去掉无原件依据的「同作品不配」推定，反例断言覆盖单作品 p0×p1 合法输入；⑤发布前后使用同一必要页对集合规则，无两处表示。
- **O1**：②签名与 HTTP 契约对齐、不新增权威；③④⑤仅补参数与注释，无行为面、无重复表示。
- **O3**：⑤范围说明与实际读链（`listCompletedPairFacts`＋`planPairs.reused`）一致，不新增事实行；②③④无新载体、无旁路、无臆造校验。
- **O4**：②§4 补执行器归属与五表/职责同步，不复制 executor；④「枚举值来源」缺口收窄为仍缺的那一部分，已定映射不再挂欠账，无双口径；③⑤职责索引与既有 [选择] 生效范围同步，不新增业务载体。

REMEDIATION_R4: DONE bytes=68661 lines=529 sha256=471262532d8581277c4a1888ef5753d16c2bb7b82fc3eb6f7d0798389b5b09b5
