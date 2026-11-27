# B05 M5 方案 · 整改 r5（终局闸二审全量 r2 FAIL/2）

整改对象：`artifacts/B05/m5-plan.md`。判法＝`artifacts/B05/m5-plan-second-review-full-r2.md` §F1／§F2（观察 §O1—§O5 随改）。本轮只写本报告与候选方案两文件，未运行构建／测试／提交，未改产品、账目与旧报告。整改前整文件实测：68661 B／529 行／SHA-256 `471262532d8581277c4a1888ef5753d16c2bb7b82fc3eb6f7d0798389b5b09b5`（与派单一致）。

## F1 发布前必要配对按同画师必要图片页，删除「同平台」收窄（FAIL→整改）

- **改了什么**：`admittedPagesOf` 改为按画师供货（`admittedPagesOf(artistId)`），返回同画师「已准入未发布＋既有已发布」的**跨平台全集**，`source` 逐页附带、仅用于解析该页身份/日期等来源事实，明写不作为排除其它平台图片的业务条件；§2.4 admission 同步——`ref.source` 只解析 ref 自身来源事实，发布前集合＝ref 各页 × `admittedPagesOf(artistId)` 跨平台全量页，同画师其它平台的已发布旧页同样必配。仍复用统一 pairing／executor／gates，不增第二发布判定。
- **落在哪**：`artifacts/B05/m5-plan.md:183—187`（WF/REPO 读面）、`:289—297`（SIM/ADMIT 契约与集合定义）。
- **配套断言**：§6 683 新增 `'683 跨平台必要对先于发布'`——真实 `SIM/ADMIT`＋真实 engine＋真实 gates：同画师 P 平台旧页 O＋Y 平台新单页 N（不同 workId）必含 N×O 且先于发布执行；该对延迟／比较器首抛时 N 不发布；完成且 engine 落 `similarityOk` 回执后 `applySimilarity` 才 released；发布后 `runPending` 建轮复用 N×O completed 事实；再核 P/Y 两件新单页 N_P×N_Y 必配、异画师不比较；仅比较器／封面提供方可用具名替身，不预置 released 新页、不替换整段 `pairs.similarity`（`:498`）。

## F2 相关整轮身份／权威完成输入注入 runner，子集终态不得当整轮结束（FAIL→整改）

- **改了什么**：薄规格明确**相关整轮身份**＝建轮时刻该画师的活动抓取轮（`relatedRoundOf`），**权威完成输入**＝该轮无未定任务（running/failed_retryable 等）且无 candidate/gate_pending 发布残留（`roundSettledOf`），两者均经 crawl 域导出只读接口由组合根注入 runner，不复制 B04 状态机。`startRound` 增 `relatedRoundId` 持久冻结；`runPending` 完成判据＝本轮全部页对终态 **且** `roundSettledOf`——完成信号、全流重排与重启恢复统一消费此判据，明写「已发布快照内没有 pending 对」只是必要条件、不得直接提升为整轮结束；按建轮冻结轮身份求值，同画师无关旧轮残留不进入判定输入，不阻断确实独立的新轮（GM-326）。
- **落在哪**：`artifacts/B05/m5-plan.md:49—53`（`startRound`）、`:83—85`（组合根装配）、`:131—153`（runner 契约与完成判据）、`:372`（§3 状态表补相关轮身份）、`:433`（§5 依赖表补完成事实提供方）。
- **配套断言**：§6 684 新增 `'684 相关轮未定不完成'`（S 已发布、同一相关轮 N 比较失败 → 页对全终态也不发 complete、GET 现状仍 running、前端不回顶不报完成；N 重试成功且相关范围真正结束才发唯一完成；覆盖 `failed_retryable`／candidate/gate_pending 残留／`partial_released`／首轮空 `releaseSet`）与 `'684 独立新轮不被旧轮阻断'`（GM-326，`:499`）；687 补「重启后仍有残留不 complete，同判据完成」（`:502`）；688 补「相关轮未 settle 不发 complete、不重排」（`:503`）。§7 增 `[选择] 相关整轮身份取法`（`:531`）。

## O1 接口／代码引用残留（观察→同步）

§1 681 行改 `SIM/RUN:runPending()`——比较器经 `SIM/EXEC` 构造显式注入、无缺省（`artifacts/B05/m5-plan.md:19`）；§6 681 断言同步「`runPending()` 不接收比较器入参」（`:496`）。§2.4 引用改正：`scheduler.js:188—191` → `engine.js:188—191`（`:302`）；`executor.getCompletedPairFact 命中` → 「executor.ensure 内部经 repository.getCompletedPairFact 命中」（`:305`）。均为引用与签名对齐，不新增第二注入面。

## O2 首次比较抛错后的状态字面（观察→同步）

§6 683 `'683 逐对失败一次后沿既有重试成功'` 改为分阶段核：首抛后任务 `failed_retryable`、作品当轮停留 `candidate`、未发布；断言链 `candidate` → 既有链推进经 `markScanComplete` 后 `gate_pending` → `applySimilarity` 后 `released`，明写不为迎合断言提前 `markScanComplete`（`artifacts/B05/m5-plan.md:498`）。只改断言阶段口径，不改重试协议。

## O3 共同页对规范化／排自身规则单点承载（观察→同步）

§2.1 SIM/PAIR 明示为「页级必要配对规则的唯一实现边界」：新增导出 `normalizePair`（无序页对规范化唯一实现，供 plan／executor.ensure／repository 键规范消费）与 `necessaryPairs({ requiredPages, peerPages })`（必配侧×（必配侧∪对侧）、只排除同一页身份对自身；admission 与 planPairs 各自以不同入参消费同一实现）；§2.4 删除自述循环，改为直接消费 `SIM/PAIR:necessaryPairs`／`normalizePair`（`artifacts/B05/m5-plan.md:116—129`、`:294—299`）。§6 685 补断言「两侧必要集合一致，无第二份循环/排除判定」（`:500`）。

## O4 domain.js 职责补列（观察→同步）

§4 触碰表补 `src/server/waterfall/domain.js` 一句职责：沿既有 `createRoutes→createWaterfallDomain` 工厂装配相似只读面与 marker 依赖，不另建第二个 WF 域（`artifacts/B05/m5-plan.md:397`）。仅索引补列，不新增装配权威。

## O5 clusterTime 唯一日期口径与冻结 postedAt 取舍（观察→同步）

`listRoundPages` 返回值删除 `postedAt`（无历史／恢复日期消费者，属冗余字段），轮次成员冻结范围＝页身份＋新旧资格；明示 clusterTime 唯一日期口径＝`WF/VIEW:postedAtOfSource` 展示来源日期**现读**，不读 017 快照、不落库第二套排序时间（`artifacts/B05/m5-plan.md:60—63`、`:105—107`）。选择「删除」而非「快照保留」：保留会构成同一排序事实的第二份表示，违反第 5 项。

## 同步收尾

§8 五项依据同步 F1/F2/O3/O5 事实（`artifacts/B05/m5-plan.md:540—544`）；指纹口径的报告指针 r4→r5（`:553`）；末行自报重算＝正文 74829 B／556 行／SHA-256 `4d52af43c263b4f4dee03faff7741ddeea2fb810b0136e8018ec0c9ae8c68745`（`:557`），整文件实测见本报告末行。

## 逐条自证（每项改法不违反第 2—5 项）

- **F1**：②仍走统一 `SIM/PAIR` 规则＋`SIM/EXEC` 执行器＋gates 唯一发布判定，`source` 收窄删除不新增模块或注入面，无 `extends`、无未登记状态；③不建第二发布判定或发布后补检索，发布门槛仍只在 gates；④跨平台必要对是 GM-302/GM-300 原文义务的输入维度，非臆造判定，无新增无调用方公开面；⑤配对集合规则单点（`necessaryPairs`），`admittedPagesOf` 仅供货事实。
- **F2**：②完成输入经导出只读接口注入 runner，依赖方向单向，017 只增身份字段、由既有 `SIM/REPO` 独写，无 `extends`、无模块级可变状态；③复用 B04 未定任务／发布残留事实，不复制状态机、不建第二份抓取轮权威，complete 仍只有 `completeRound` 一处；④未定任务／发布残留是 B04 既有真实输入（二审反例即由其推出），非假想防御；GM-326 隔离由轮身份天然保证；⑤完成判据单点（页对终态∧roundSettledOf），完成信号、重排、恢复同源消费，一处改动不扩散。
- **O1**：②③④⑤均为契约措辞与真实路径引用对齐，无新公开面、无第二实现、无重复表示。
- **O2**：②③状态断言与 gates/engine 既有阶段（candidate→gate_pending→released）一致，不新增状态或判定；④分阶段断言来自现行 gates 实测行为，非臆造；⑤不为断言改变生产时序。
- **O3**：②`pairing.js` 纯函数边界单点承载，admission／runner 只消费导出函数；③消除两处循环/排除判定的重复实现风险，规则唯一；④导出面均有具名消费方（plan／admission／executor／repository），非无调用方抽象；⑤规范化与排自身规则各只一份。
- **O4**：②沿现有工厂装配，职责一句话可述；③④不另建第二个 WF 域、无新判定；⑤索引与既有装配事实一致。
- **O5**：②删除无消费者的冗余字段表示，不新增载体；③④无旁路、无臆造日期口径；⑤排序时间事实单点（`postedAtOfSource` 现读），消除第二份表示。

REMEDIATION_R5: DONE bytes=74944 lines=557 sha256=663d832310c9af47eed19b715d6fa9e1b26ce3e9b211f0429543e8661ea40adc
