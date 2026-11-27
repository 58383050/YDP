# B05 M5 方案整改 r9（二审增量 r8 FAIL/1 → F2 闭合，O1—O2 随改）

- 对象：`artifacts/B05/m5-plan.md`。基线＝二审 r8 候选 **91752 B／619 行／SHA-256 `184dced84f135333260b7bc8d7abd9624f36a280ef65b83d12c5b2c8259378f6`**。
- 按「身份协议 → 三态判定 → 验收五条 → 观察项」顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **94803 B／624 行／SHA-256 `e38eb28bd1e0e430a02414afdbef7c70754ce4ce0afadf959d200c76415f74a0`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=94689 lines=623 sha256=670330ae…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## F2（阻断闭合）：任务已登记而作品零行的所属范围纳入身份协议

- **身份协议（改了什么）**：`relatedRoundOf(artistId)` 改为该画师在 **crawl_task（任务行）∪ crawl_work（作品行）** 全部登记行中 **MAX(round_id)** 所属抓取轮（查询改名 `latestRelatedRoundForArtist`，M5 追加的画师维度只读导出）。排序键钉定＝两表并集的所属轮最大值（任务 id 与作品 id 是两条独立序列，不能跨表比行号；轮次 id＝登记序，010 既有事实，无新时间戳/映射缓存）。身份三态覆盖：任务行（queued/running/failed_retryable，可零作品）＝「已开始、尚未发布、仍待做」；作品行 candidate/gate_pending＝「已准入未发布」；released/partial_released＝「已完成仍可按身份消费」。null 收窄＝两表均无任何登记行（从未被任何抓取轮登记任务**或**作品）——真正无任务无作品的空范围，不被永久判 false 卡死。runPending 的 null 扩展说明同步（被登记任务或作品时按幂等键归新 GET 的新轮）。
- **落在哪**：`m5-plan.md:148-155`（relatedRoundOf 定义＋两表 MAX(round_id)＋null）、`:89-93`（组合根装配）、`:204-206`（runPending null 扩展说明）、`:459`（§4 crawl/repository 职责行）、`:499`（§5 供货行）、`:511`（§5 内部顺序）、`:597`（§7「相关整轮身份取法」）。

- **三态判定（改了什么）**：`roundSettledOf` 的 null 语义与未定口径同步——null ⇔ 两表均无登记行（不是「作品零行」）；所属轮内该画师未定任务口径明写 **queued/running/yielding/failed_retryable——任务已登记而作品零行的三态同样未定**（与 closeIfIdle 关轮前置同口径），不会因无作品行绕过任务查询直接 settled=true。
- **落在哪**：`m5-plan.md:156-165`（null 语义＋三态口径）。

- **验收五条（改了什么）**：§6 684 行新增具名断言 `::'684 任务先行零作品等待'`（真实 startup/scheduler/engine→GET→runner 链，roundSettledOf 用真实供货链，不预填 candidate、不恒 false）：①三态零作品变体（queued／取数 running／取数首抛 failed_retryable，crawl_work 零行）→ 身份＝C2 → 不发 complete、不回顶、不报完成、不供给「相似度检索完成」；②首次取数与必要相似成功、真实发布并 settle 后才唯一 complete（扩员→物化→完成同链）；③实际零结果扫描变体：等 T 终态后才完成，不因作品零行提前；④任务阶段重启同态（T 经 B04 恢复、相似轮按 017 冻结 C2 恢复、同判据等待）；⑤已完成旧范围＋新轮任务尚无作品：GET 身份＝C2（MAX(round_id)）、不误消费 C1 完成。既有 candidate 零发布、C2 关闭后 GET 得 S2→C2、旧 C1 不阻断、画师隔离断言全部保留；「无登记行按页对终态完成」改为两表口径（不被 null 卡死）；身份排序键断言补「同画师新轮任务（两表 MAX(round_id) 取新轮）」。
- **落在哪**：`m5-plan.md:565`（§6 684 行）、`:22`（§1 684 落点）、`:25`（§1 687 落点措辞已在 r8 对齐）。

### 任务已登记零作品的反例在改后如何走（输入→查询→身份→不完成）

1. **输入**：新画师 A 绑定账号、在勾选集且有抓取范围 → 真实 startup 开 C2 并建任务 T；scheduler 持久 queued（或 engine 置 running、await 取数；或首抛 failed_retryable）——A 在 crawl_work 零行。
2. **查询**：GET → `latestRelatedRoundForArtist(A)` 按 artist_id 汇集 crawl_task∪crawl_work 登记行——T 是 C2 的任务行（round_id=C2）→ **身份＝C2**（不以作品零行推出无所属范围，不回退 C1）。
3. **身份**：无 running 相似轮绑 C2 → 新建 S，冻结 `relatedRoundId=C2`、`cardsOf=[]` 冻结空成员。
4. **不完成**：`roundSettledOf(C2,A)`＝false——`roundHasUnsettledTasksForArtist(C2,A)` 按 crawl_task 状态口径（queued/running/yielding/failed_retryable 皆未定）返回 true，与有无作品行无关 → 页对空集与 settle 未满不同时成立 → 不发 complete、不回顶、不报完成、不供给完成通知（断言 `m5-plan.md:565`）。重启同态（④）；稍后 T 产生 candidate/发布/settle 后才唯一完成（②）。

### 真正无任务无作品的范围为何仍能正常完成（不被 null 卡死）

null 的定义被收窄为「crawl_task∪crawl_work 两表均无该画师任何登记行」——即从未被任何抓取轮登记任务或作品的真实空范围（例如勾选后尚无任何抓取活动的画师）。此时 `roundSettledOf(null)=true` 只表达「不存在所属抓取范围」这一事实，完成判据回落到该相似轮自身页对终态（空成员空页对即全终态）→ 正常 buildClusters（空簇）→ completeRound；不会被「所有 null 永久判 false」卡死。而有登记行（任务或作品）的画师身份恒非 null，走所属轮的三态判定——两种情形由同一查询的登记行事实区分，无第二状态机、无恒定替身（`m5-plan.md:148-155`／`:156-165`／`:565`）。

## 观察项 O1（随改）：group 事件 clusterId 语义钉定

- **改了什么**：runPending 的 group 发出条件补语义——载荷 clusterId＝本次演进中**新增或合并产生的新簇身份**（A/B 与 C/D 经 B×C 合并 → 发新合并簇 id，旧簇 id 随整体替换不再存在），事件 id 可在该轮当前簇集合中解析；§2.3 事件行同步；§6 688 增 group 断言（事件 id 可解析、合并轮旧 id 不再出现）。保持同一物化规则与单条事件链。
- **落在哪**：`m5-plan.md:187-189`（runPending）、`:343`（§2.3 事件行）、`:569`（§6 688 断言）。

## 观察项 O2（随改）：listPairFacts 消费注释补逐组物化

- **改了什么**：`listPairFacts` 消费方注释改为「SIM/RUN 逐组物化与完成物化共用」——当轮新完成＝本函数、复用＝planPairs.reused，两源同链汇入；不新建查询、缓存或第二簇表示。
- **落在哪**：`m5-plan.md:70`。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **身份协议（两表 MAX(round_id)）**：②身份只经 `crawl/repository` 画师维度只读查询注入，runner 不触 crawl 内部表；③身份即既有 `crawl_task.round_id`／`crawl_work.round_id`＋轮次登记序事实，无第二权威、无映射缓存、无兼容映射；④`latestRelatedRoundForArtist` 有具名消费方（建轮幂等键＋完成/恢复同一协议），null 对应真实「从未登记任务或作品」输入；⑤身份定义一处、任务/作品/已发布三态同一规则覆盖，不牵动簇与配对契约。
- **三态判定**：②③④复用既有 crawl_task 状态口径与 closeIfIdle 关轮前置同源，只读不写、无第二状态机；⑤口径一行写明，未新增校验面或不可达分支。
- **验收五条**：②③④断言从真实 startup/scheduler/engine→GET→runner 链进入，不用预填 candidate 或恒 false 替身；⑤五条变体落既有 §6 684 结构内，不新增判定面；⑥复用 687 恢复链与既有负向断言，不另建夹具层。
- **O1 事件语义**：②③④clusterId 取「新增/合并产生的新簇」单一规则，无新事件类、无第二簇表示；⑤载荷字段含义一处钉定，断言与定义同源。
- **O2 注释同步**：②③④仅措辞对齐现契约，不新增接口；⑤逐组/完成两时点消费同一事实源，无第二份表示。

REMEDIATION_R9: DONE bytes=94803 lines=624 sha256=e38eb28bd1e0e430a02414afdbef7c70754ce4ce0afadf959d200c76415f74a0
