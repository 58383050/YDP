# B05 M5 方案整改 r11（二审全量 r3 FAIL/2 → F01／F02 闭合，O1—O4 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审全量 r3 候选 **97626 B／632 行／SHA-256 `96c0bce2d1d8326d4007ef6047dd8fc78718024ca02cc454e9ec237807f0f399`**。
- 按 F01 → F02 → O1 → O2 → O3（含报告 O4）顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **105836 B／645 行／SHA-256 `4fd6c4b7fbd86215da4230dbe18eda53d6440c4f8a06ea911eefd3ff5761c9cf`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=105721 lines=644 sha256=d72717a8…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F01（阻断闭合）：独立完成闸与终局全画师成员／簇的一致协议

- **改了什么**：①终局扩员源从 `releasedPagesOfRound(冻结轮, artistId)` 改为 **`cardsOf(artistId)` 既有注入读面（全画师已发布集合）**——并存独立轮（GM-326）在等待期合法发布的页由此进入终局成员，其 completed 页对经 `listCompletedPairFacts(artistId)` 跨轮复用汇入物化；`releasedPagesOfRound` 全删（签名、WF/REPO 面、§1/§5/§6/§7 引用），不建第二份发布/抓取终态读面；②`qualified_new` 判定口径钉定为**建轮序**——「不存在任何建轮序早于本轮（round_id 更小）且成员含该页的轮次」（并发晚建轮不算「此前」），非交错时与旧「上一 completed 轮冻结集合」口径等价，交错时避免先建轮终局扩员把并发轮合法发布的真实新页重判为旧、避免终局定位回退；③独立完成闸不变＝只看自身冻结相关轮的画师维度 settle，不等待无关旧失败；④view 仍单轮读（getLatestCompletedRound→listClusters），协议保证**最新完成轮成员集随发布单调增长 ⊇ 此前完成轮**，单轮读即完整权威簇结果，不合成多轮簇、不复制旧簇补丁合簇。
- **落在哪**：`m5-plan.md:205-217`（runPending 扩员协议＋交错页消费＋闸不变＋单调覆盖）、`:51-56`／`:60-62`（资格判定建轮序口径，ensureRoundPages 唯一实现共用）、`:148`（runner 签名删 releasedPagesOfRound）、`:92-94`（完成输入注释）、`:234-236`（view 单轮读完整性注）、`:250-252`（cardsOf 扩员消费方）、`:13`（§1 675）、`:526`（§5 供货行）、`:619`（§7「最终成员范围协议」）、`:578`（§6 676 交错断言）、`:589`（§6 687）、`:590`（§6 688）。

### F01 交错终态的成员从哪来（S1 完成时 N2 如何进入权威成员，或 view 如何取得完整簇）

S1（绑 C1）在 C1/A settle 后的 runPending（或 resume）按扩员协议读取 `cardsOf(A)`——此时 N2 已在 C2 合法发布、属 A 的已发布集合 → 不在 S1 成员中的页（N1、N2）经 `ensureRoundPages` 幂等入表：N2 进入 **S1 的权威成员**（017 similarity_round_page，唯一成员权威），资格按建轮序判定（S2 晚于 S1 建轮，N2 对 S1 仍合格=true）；N1×N2、N2×O 是 A 的跨轮 completed 页对（`listCompletedPairFacts(A)`）→ planPairs.reused 命中汇入物化 → S1 最终物化 `{O,N1,N2}＋{X}` → S1 完成且是最新完成轮 → view 单轮读 S1 即得完整簇（发布集合单调增长保证最新完成轮成员集 ⊇ 此前完成轮）；不复制 S2 旧簇、无第二簇层。断言落 `m5-plan.md:578`（§6 676「交错完成轮终局全画师簇」：S1/S2 身份、各时点发布集合 {O,X}→{O,X,N2}、最终 view 完整 O/N1/N2 连续簇、定位=max(30,40)=40、X 被 35 分隔不能靠相邻成块、唯一通知、startup 复用与重启变体）。

## F02（阻断闭合）：成功部分的合法发布路径（发布判定仍唯一归 gates）

- **改了什么**：engine 既有任务失败分支（catch→failRetryable）追加**一个调用点** `gates.advancePartialRelease({ roundId, artistId })`（gates 新增唯一导出）：①前提＝该轮该画师存在已取得成功回执的候选（本轮 candidate 与 `listLatestPairReceipts` 既有读面命中 similarityOk=true）**且**该画师无进行中的历史重扫（`rescan_queue` 既有 queued/running 行按 artist_id 过滤为空——GM-325 的历史重扫前提；重扫未完成推迟，完成后由后续失败/完成推进）；②动作＝编排既有 `markScanComplete`（候选→gate_pending、settling，幂等）→ 既有 `applySimilarity`（成功回执者 released、因残留如实落 partial_released；无成功回执者——持续失败与 record 序未处理记录——停 gate_pending）。这是 GM-325 部分发布例外对「settling 前置＝无未定任务」的受控放宽（engine 常规调用点不变）；GM-324 扫描期分离仍成立（只发布已取得完整相似结果的成功部分）；closeIfIdle 关轮前置不变，F 未成功时残留使轮不关、相似轮 `roundSettledOf=false` → 不发完成。失败作品重试链不变（failed_retryable→重跑→复用已完成对）；重启后前提重判。发布判定仍唯一归 `applySimilarity`，无第二发布器。
- **落在哪**：`m5-plan.md:389-396`（§2.4 部分发布推进契约）、`:478-479`（§4 engine/gates 职责行）、`:526`（§5 接缝行：M5 补齐、原件依据 GM-325/GM-324）、`:585`（§6 683「少数持续失败部分先行发布」：S 全部必要对成功而 F 失败 → S 合法先发布、F 不发布、轮不关、whole complete／回顶／通知均不发；无重扫／有重扫未完成／已完成三前提变体＋重启；F 成功后补发布且整轮唯一完成）。

### F02 成功部分由谁在什么条件下发布（哪个 gate 状态迁移）

**engine 任务失败分支调用 `gates.advancePartialRelease({roundId, artistId})`**；前提满足（该画师该轮有成功回执候选＋无进行中历史重扫）时 gates 内依次执行状态迁移：`markScanComplete(roundId)`——candidate→**gate_pending**、轮次→**settling**（这就是被卡住的成功部分的入流前置，GM-325 例外允许在存在 failed_retryable 任务时进入）→ `applySimilarity(roundId)`——按既有发布判定把有成功回执的 gate_pending 行翻 **released**（pending>0 → 如实 **partial_released**），失败者留 gate_pending 继续自动重试。发布判定逻辑本身零改动（仍唯一在 applySimilarity），新增的只是「何时允许进入 settling」的编排入口与前提判定。

## 观察项 O1—O4（随改）

- **O1**：`:154` 身份定义钉定真实调用层级——`startup.register()`→`rounds.ensureStartupRound()`→`repository.findResumableIncrementalRound()`（rounds.js:20—27、repository.js:37—40），任务登记序身份规则不变、不新增同名包装面；§6 684 场景行用同一函数名（无错误模块归属，层级以 `:154` 为准）。
- **O2**：`:582` 680 验收改为人工操作面检查＋负向断言（无拆/合簇端点、无组件控件与事件、无修正工具公开面；簇演进只由相似事实自动并簇驱动）；文本检索仅作定位线索，不为凑零命中删合法实现/注释，不建散文解析机检。
- **O3**：`:440` 动作段落回既有 `refreshView` 职责（WaterfallPage.vue:317—344）：补 `preserveAnchor` 参数与「真实提交成功」可观察结果，完成登记与回顶/通知只沿真实提交成功；GET 失败、刷新失败、未提交三分支不登记、沿既有 UI 错误链反馈（e2e 覆盖三分支落 `:590` 688 行）；不建第二条刷新链。
- **O4**：`:296-298` `getComputation` 点名消费方＝DPY/COMP.mark 的返回组装（逐 target 状态与 failedAccountUids 从 targets/账号结果派生），不建轮询、进度端点或缓存。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **F01 扩员改 cardsOf＋建轮序资格**：②扩员只消费既有 `cardsOf` 注入读面与 017 成员行，runner 不深引 WF/crawl 内部；③资格规则单点在 `ensureRoundPages`、成员权威单点在 017，无旧簇复制、无补丁合簇层；④扩员/资格/view 断言均有具名消费方与真实链验收（676 交错用例），非无调用方公开面；⑤扩员源一处定义（cardsOf）、资格一处判定（ensureRoundPages），删除冗余读面 net 减表示。
- **F02 部分发布推进**：②engine 只追加单一 gates 导出调用，前提判定与状态迁移都在 gates 既有职责内，无跨域深引用；③发布判定仍唯一归 `applySimilarity`，advancePartialRelease 只编排既有两步，无第二发布器、无旁路；④前提（成功回执候选＋重扫状态）读既有持久事实，有具名消费方与三变体验收，非不可达分支；⑤推进点一处、前提一处、发布判定一处，未新增状态表示。
- **O1 归属层级**：②③④仅说明同步真实导出与调用层级，不新增包装面；⑤层级一处钉定（:154），场景行沿用同一事实。
- **O2 负向证据**：②③④验收改查真实操作面（路由/组件/事件），文本检索降为线索，无散文解析机检；⑤不删合法实现凑零命中，缺席事实单点表述。
- **O3 刷新契约**：②③④落回既有 refreshView 职责补参数与可观察结果，无第二条刷新链；⑤登记/回顶/通知只沿真实提交成功一处判定，与去重协议同源。
- **O4 读面点名**：②③④点名既有 mark 返回组装为消费方，不建轮询/端点/缓存；⑤结果只从权威事实派生，无新增表示。

REMEDIATION_R11: DONE bytes=105836 lines=645 sha256=4fd6c4b7fbd86215da4230dbe18eda53d6440c4f8a06ea911eefd3ff5761c9cf
