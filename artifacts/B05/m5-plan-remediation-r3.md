# B05 M5 方案 · 整改 r3

基线：二审 r2 候选 54725 B / SHA-256 `13cb77570b35d1fa7540e935e1735e3422be952028bba1de757dd31c12ff4282`。本轮先通读中断后的 60875 B 候选，保留已改到位内容，只补缺失与半截部分；未改产品代码、账目或旧报告，未运行构建/测试/提交。

## N1 qualifiedNew 事实来源与整轮复用

- 已到位内容：`startRound` 已把合格新图资格写入 `similarity_round_page.qualified_new`，`pair_origin` 不再承担新旧身份判定。
- 本轮补齐：为 676 增加“整轮复用不拆簇”真实 view 反例；为 678 增加“历史配对旧端点日期 200＋本轮新合格页日期 100”的生产链反例；为 679 增加配对端点为旧图不得计入合格集合的断言。
- 落点：`artifacts/B05/m5-plan.md:13`、`artifacts/B05/m5-plan.md:16`、`artifacts/B05/m5-plan.md:48`、`artifacts/B05/m5-plan.md:61`、`artifacts/B05/m5-plan.md:450`、`artifacts/B05/m5-plan.md:452`。
- 闭合理由：资格来源＝建轮时冻结的页集合差；定位链覆盖 `startRound→planPairs→executor 落账→completeRound→listClusters→真实 view`；整轮复用时无定位簇仍按原锚点连续，防止 `compareWorks` 基准序列拆散既有簇。

## N2 发布前相似接缝与单一执行权威

- 已到位内容：`WF/REPO` 已新增 `admittedPagesOf`；`SIM/EXEC` 已作为逐对执行/复用/落账唯一权威。
- 本轮补齐：`SIM/ADMIT` 改为注入同一 `executor` 与 `admittedPagesOf`，不再直接接收 `comparePair/factsOf/pagesOf`；把 B04 入流链改为真实 engine 顺序（每记录 similarity/回执在前，任务收尾 `markScanComplete→applySimilarity` 在后）；683 核验改为真实 SIM/ADMIT＋真实 engine/gates，仅替缺来源的比较器与封面提供方，并断言发布后复用 completed 页对。
- 落点：`artifacts/B05/m5-plan.md:153`、`artifacts/B05/m5-plan.md:160`、`artifacts/B05/m5-plan.md:258`、`artifacts/B05/m5-plan.md:261`、`artifacts/B05/m5-plan.md:262`、`artifacts/B05/m5-plan.md:265`、`artifacts/B05/m5-plan.md:268`、`artifacts/B05/m5-plan.md:271`、`artifacts/B05/m5-plan.md:272`、`artifacts/B05/m5-plan.md:273`、`artifacts/B05/m5-plan.md:457`。
- 闭合理由：首次相似调用发生在 `releaseSet` 为空时仍能读已准入未发布页；发布前/发布后共用 `executor.ensure`，同页对只有一条 completed 事实，不出现第二执行面。

## N3 runner 数据供货与全序接口

- 已到位内容：runner 构造已扩为 `cardsOf/orderOf`，`startRound` 已冻结成员与基准全序。
- 本轮补齐：新增 017 与 WF 的组合根装配方向说明，明确 `cardsOf: waterfallRepository.cardsOf`、`orderOf: waterfallView.orderKeys`，runner 不 import 或深读 waterfall 内部表；明确 `completeRound` 前用注入 `orderOf({artistId, clusters})` 生成候选全序并比较 `base_order_keys_json`。
- 落点：`artifacts/B05/m5-plan.md:48`、`artifacts/B05/m5-plan.md:49`、`artifacts/B05/m5-plan.md:51`、`artifacts/B05/m5-plan.md:76`、`artifacts/B05/m5-plan.md:77`、`artifacts/B05/m5-plan.md:78`、`artifacts/B05/m5-plan.md:79`、`artifacts/B05/m5-plan.md:80`、`artifacts/B05/m5-plan.md:81`、`artifacts/B05/m5-plan.md:82`、`artifacts/B05/m5-plan.md:117`、`artifacts/B05/m5-plan.md:122`、`artifacts/B05/m5-plan.md:128`。
- 闭合理由：建轮/恢复、候选排序、完成判定均有具名公开接口与真实注入方向；`planPairs` 的 cards 来自 `listRoundPages` 冻结快照，不靠测试手动调用补接口。

## N4 完成身份消费与普通更新保位

- 已到位内容：017 已有 `getRoundById` 不可变完成事实查询，事件载荷已带 `roundId`。
- 本轮补齐：HTTP 查询支持 `roundId` 参数，带参时读事件轮完成事实，不带参才读 latest running/completed；前端核对不再以最新轮相等为前提；去重改为“完成动作成功后登记”，GET/动作失败不永久消耗；689 增加 R1 complete→R2 running→消费 R1 断言；1068 改为普通已发布变化沿既有刷新链出料且保锚点，group 只是不全流重排。
- 落点：`artifacts/B05/m5-plan.md:53`、`artifacts/B05/m5-plan.md:54`、`artifacts/B05/m5-plan.md:252`、`artifacts/B05/m5-plan.md:313`、`artifacts/B05/m5-plan.md:314`、`artifacts/B05/m5-plan.md:315`、`artifacts/B05/m5-plan.md:316`、`artifacts/B05/m5-plan.md:317`、`artifacts/B05/m5-plan.md:318`、`artifacts/B05/m5-plan.md:319`、`artifacts/B05/m5-plan.md:320`、`artifacts/B05/m5-plan.md:326`、`artifacts/B05/m5-plan.md:458`、`artifacts/B05/m5-plan.md:476`。
- 闭合理由：相邻轮完成不被当前 running 状态吞掉；完成身份只消费一次；普通新作的既有可见链不被关闭，只有整轮完成重排才走不保位例外。

## N5 下载状态筛选突破

- 已到位内容：`applyDownloadFilter` 已保留 `excludeDownloaded/onlyUndownloaded` 两个既有谓词，并把 `boundaryBreak` 接入该入口。
- 本轮补齐：§4 `WF/VIEW` 职责与生产编排明确 `displaySourceOf → applyDownloadFilter → applyBoundary` 顺序；756 验收分别补“排除已下载”与“只看未下载”两条合格补回突破断言，并保留同日期未补回作品隐藏与尺寸硬准入不重判的反例。
- 落点：`artifacts/B05/m5-plan.md:33`、`artifacts/B05/m5-plan.md:168`、`artifacts/B05/m5-plan.md:169`、`artifacts/B05/m5-plan.md:170`、`artifacts/B05/m5-plan.md:185`、`artifacts/B05/m5-plan.md:349`、`artifacts/B05/m5-plan.md:469`。
- 闭合理由：突破不只挂在历史边界；两下载谓词各自经生产入口消费，仍复用既有下载事实与 DPY marker，不混同下载状态与已看边界。

## N6 target 终态与 marker 生效原子提交

- 已到位内容：`settleTarget` 已合并 latest 判定、全账号门槛、target 终态与 marker 写入。
- 本轮补齐：758 新增“完成收尾中断”重启断言，验证无 completed+marker 半状态；759 补“C2 未完成时 C1 不得先落 completed 再等拒绝”，明确最新判定与终态/生效同事务；§3 状态登记把 marker 写入时点与 target completed 绑定为同一事务。
- 落点：`artifacts/B05/m5-plan.md:196`、`artifacts/B05/m5-plan.md:203`、`artifacts/B05/m5-plan.md:204`、`artifacts/B05/m5-plan.md:205`、`artifacts/B05/m5-plan.md:206`、`artifacts/B05/m5-plan.md:237`、`artifacts/B05/m5-plan.md:243`、`artifacts/B05/m5-plan.md:244`、`artifacts/B05/m5-plan.md:335`、`artifacts/B05/m5-plan.md:336`、`artifacts/B05/m5-plan.md:470`、`artifacts/B05/m5-plan.md:472`。
- 闭合理由：`dpy_target.computation_id` 仍是最新请求唯一事实；latest 判定、终态与 marker 生效不可分割，不存在不可恢复 completed 终态窗口。

## 观察项处置

- O1：资源边界保留既有下载等待公平提升（rank 0），对间让位改为 `setImmediate` 真实交还事件循环；见 `artifacts/B05/m5-plan.md:275`、`artifacts/B05/m5-plan.md:288`。
- O2：统一 017 四表、018 四表与 computation/target 状态枚举；账号结果唯一持有者为 `dpy_account_result`，partial/failed 是终态、重启只续 running target；见 `artifacts/B05/m5-plan.md:190`、`artifacts/B05/m5-plan.md:191`、`artifacts/B05/m5-plan.md:333`、`artifacts/B05/m5-plan.md:334`、`artifacts/B05/m5-plan.md:335`、`artifacts/B05/m5-plan.md:336`、`artifacts/B05/m5-plan.md:346`、`artifacts/B05/m5-plan.md:351`。
- O3：展示来源由 view 在筛选前经既有 `displaySourceOf` 生成，下载与边界筛选只读 `card.displaySource`，不重复实现 P>Y>D；见 `artifacts/B05/m5-plan.md:140`、`artifacts/B05/m5-plan.md:141`、`artifacts/B05/m5-plan.md:185`、`artifacts/B05/m5-plan.md:349`。

## 五项自证

1. **功能完整**：N1—N6 均已给出接口/编排/验收断言落点；§5.1 仍区分本批交付段与比较器、封面、账号事实缺口，不把计划用例当运行证据。
2. **模块化**：runner/admission 均经组合根注入 `cardsOf/admittedPagesOf/orderOf/executor` 公开接口，不深读 waterfall 内部表；状态持有者与四表职责已登记；无新增 `extends` 或未登记状态。
3. **禁止补丁套补丁**：发布前后共用 `SIM/EXEC` 唯一执行/落账权威；发布判定仍只归 gates；DPY latest/target/marker 收敛到 `settleTarget` 单事务；无覆写、旁路或后置迁移。
4. **禁止给不存在的东西加判定**：无无调用方公开面；roundId 查询、cardsOf/orderOf、admittedPagesOf、settleTarget、两个下载谓词均有真实消费方；缺口继续登记在 receipts 唯一载体，不伪造提供方。
5. **必须留下良好的修改空间**：合格新图、完成事实、最新请求、marker 生效、展示来源均单点表示；本轮只补半截接口与断言，未重写已到位章节。

候选整文件实测：65668 B、515 行、SHA-256 `ed1be080831252bd58744599e632579863a3a6e67e071970ae2f006425c43f8d`；末行前正文为 65037 B、513 行、SHA-256 同前值。

REMEDIATION_R3: DONE bytes=65037 lines=513 sha256=ed1be080831252bd58744599e632579863a3a6e67e071970ae2f006425c43f8d
