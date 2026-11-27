# B09 施工方案 · 一审增量 r11（核整改 r11 对二审全量 r8 八条阻断 F8-01—F8-08 的闭合）

## 0 对象指纹（全部命中，进入逐条核验）

- 整文件：`artifacts/B09/plan.md` 实测 152502 B / 947 LF / SHA-256 `1dd6a211dde5d7b82057c7a80ae6e4552c044c04899ad12f6145065f880a1bd3`＝派单声明。
- 正文口径（去末行及前后 LF）：152391 B / 946 行 / `b43f56afb4c64cd8a6962f3385838168f6e9eef5da0ed1c27450210c295a02d6`＝派单声明。
- 末行自指：`PLAN_B09: DONE bytes=152392 lines=946 sha256=2596664e…` 实测 body+LF 的 SHA-256＝`2596664e8c262cc8d4c76fe985da8e4a0ae5c0a14a724e0be6bdabc09e43db66`，逐字段相等；`PLAN_B09:` 全文 3 处中仅 L947 为指纹行（另两处为 §8.2 口径散文与复现命令内字符串），末行唯一。
- 禁字符：U+FFFD=0、BEL=0、C0（除 LF）=0、CR=0。
- r8 基线快照 `D:/tmp/b09-r8full-before.md` 实测 144031 B / 913 LF / `eed9321f632b394b3dac5ca70a42259de0a5689c6a115e1ed8f37e0a059c6b1d`＝整改报告 §0 声明，diff 基线成立。

## 1 八条阻断逐条结论

| 项 | 结论 | 改后行号（实测在 diff 内） | 挡住行 | 第二实现 | 断言与红例可达性 |
|---|---|---|---|---|---|
| F8-01 | 闭合 | L330—334（verify.js 步骤②折叠）、L434（claims 消费指向）、L825（§6.2 段4）、L914（S-22） | L331「独立声明＝不同声明原文；不同帖逐字同文只计一次——复制声明不是第二观察位」→ 两帖复制同文时不同声明数＝1＜2 → `source_claim_unsupported`（L339），不核实、不停止、不归组 | 无：折叠判据仅 verify.js 步骤②一处；§2.6 L434、S-22 L914 均指向同一权威（§5 陈旧措辞见 O-R11-1） | 「523 复制声明不是第二独立观察位」（L825）；红例可达：同一 socket 两帖逐字复制同指另一有效假 Pixiv 作品页、页锚定与作者元数据全真，折叠后判 `source_claim_unsupported` |
| F8-02 | 闭合 | L193—198、L205—209（selectVerifyTarget 声明型 target）、L826（§6.2 段5） | L195—197「target 不要求已解析出作品身份……由 verify.js 前置判定产出 not_work_link/not_verifiable_platform 并随 attempt 留证，不在选标处吞掉缺席理由」；前置判定出口 L306—321（不出网、顺序固定） | 无：形态门槛唯一在 verify.js 前置判定（L193—194、L290—292 双处声明同一单点），selectVerifyTarget 不再做形态过滤 | 「523 用户主页声明留证不核实且不发回查GET」「523 未登记平台声明留证不核实且不发回查GET」（L826）；红例可达：单候选响应 `/users/123` 或未登记作品链 → target 选出 → 前置判定拒核、零 GET、attempt 留 reason、index_only 继续后续来源 |
| F8-03 | 闭合 | L171—175（access 注入）、L400（runner 工厂形参）、L413—415（gate 行分类）、L436—438（逐源判法）、L473/L483—486（imageStateOf）、L489—492（firstPendingSource）、L814(q)（§6.1 段10）、L906（S-14） | L414—415「not_queried(access_disabled) 是可续查 gate 行……access=true 后同 run/resume 重查并 upsert（前序检查点保持）」；L436「not_queried(access_disabled) 且 access=true 或无行 → 查」 | 无：终态分类（L413）不再含 access_disabled；续查资格只由 access 与行状态派生 | 「522 接入开启后只补原关站」（L814 载体列）；红例可达：先装配 access=false 留三站 gate 行，再装配 access=true 同 run/resume，第三站走同一发送门＋假站装配只补一站、关闭时零 POST、原 access_disabled 行保留 |
| F8-04 | 闭合 | L188—190（verification.retryAfterMs）、L277—278（verify 顶层 import）、L439—448（统一发送门 windowKey）、L539（saveSourceBackoff 形参）、L547—550（window_key PK）、L578—581（activeRetryWindows）、L827（§6.2 段6）、L881/L742（白名单符号）、L896（S-04）、L894（S-02） | L439—443「每条出网请求——来源 search 与作品回查 GET——发送前消费……blockedUntil[windowKey] 未到期」＋L445—448 响应携带 retryAfterMs 即写窗落库 | 无：未新建第二窗口，windowKey 统一进原 `rs_source_backoff`/blockedUntil 权威；换算仍走 §2.1 唯一 `retryAfterMs`（B10） | 「523 回查429进入统一发送窗口」（L827）；红例可达：固定假回查 origin，第一图回查 429＋Retry-After:120 → 窗口落库；第二图来源间隔满足但回查门未到 → 窗口内零回查；重启经 `activeRetryWindows` 仍零、窗口后恢复 |
| F8-05 | 闭合 | L439—448（发送门含 closed）、L533—536（saveAttempt 同事务守卫）、L632（关闭契约段）、L814(n)(r)、L867（§6.5 段4） | L632「关闭契约＝关闭后禁止任何新出网请求（search 与作品回查 GET 同门），已在途响应允许返回但只保留已收窗口——saveSourceBackoff 先落库，随后 saveAttempt 在同一事务读 closed 并返回 accepted=false」 | 无：新请求禁令与迟到检查点拒绝由同一 closed 状态承载（发送门＋仓储同事务守卫），无旁路 | 「522 来源与回查间关闭零新GET」（L814(r)）、「526 搜索与回查间关闭零新GET」「526 回查在途关闭不产生已决行」（L867）；红例 A 可达：search 在途→close→放声明→回查门判 closed 零新 GET；红例 B 可达：回查在途→close→放响应→accepted=false→重启接管后已决行数不变 |
| F8-06 | 闭合 | L403—405（resumeAll 唯一入口）、L562—566（closeStaleSessions 收敛 open/idle/running＋同事务接管）、L590—593（closed 进入路径）、L674—675、L867 | L563—566「全部 status ∈ {'open','idle','running'} 会话走 closeSession 同一事务：裁剪已决图＋置 closed。仍有未决图的旧会话在同一事务内按接管契约迁移到新会话，返回 takeover；resumeAll 只消费这些可继续会话（同一重启完成……）」 | 无：启动清扫复用 closeSession 同一事务路径（L569），resumeAll 为唯一启动入口（L403、L746） | 「526 running遗留重启收敛已决并接管未决」（L867）；红例可达：running 遗留开局（A verified+stopped、B 未决）→ 一次重启 A 已决不留、B 指纹/attempt/epoch 迁移入队可继续，不要求二次重启或用户重开 |
| F8-07 | 闭合 | L648—656（immediate watch 只入队＋等筛选收敛＋被过滤不假称定位）、L657—664（prefill 先切 search 模式＋回执收敛后发）、L853—854（§6.4 段5/6） | L650—652「外部请求等待当前筛选收敛——exception 等待 fetchOpenItems，search 且 panelSearch 非空等待既有 applySearch，之后 nextTick。检索响应迟到也不先滚动、不提前清空请求」；L657「panelMode==='exception' 时先 setPanelMode('search')，再既有 setPanelSearch＋applySearch」 | 无：外部定位与预填走 ArtistPanel 既有 mounted/fetchOpenItems/restoreSearch/applySearch 流程，无第二流程 | 「525 筛选恢复完成后才外部定位」「525 被筛选过滤不假称定位且不改滚动值」（L853）、「525 异常筛选预填先切搜索模式」（L854）；红例 A 可达：搜索 Alice 延迟回执、外部定位 Bob——收敛后 Bob 被过滤 → emit failed、不改 scrollTop；红例 B 可达：exception 模式收预填 → 断言先切 search、一次姓名检索且视图脱离异常集 |
| F8-08 | 闭合 | L406—408（invalidateImageRun）、L441—444（发送门比对锁定 epoch 与失效登记）、L570（reverify 返回 oldEpoch）、L605—607（routes 调用）、L689（§3.1 epochInvalidations）、L697（§3.1a 登记）、L729（§4.1 runner 职责）、L872（§6.5 段9） | L441—443「资格判据＝runEpoch 未被 invalidateImageRun 登记（只比对开图锁定值）……等待截止后立即重核失效与 closed，任一不成立则零新请求并中止本图剩余来源」；迟到写入另被 L533—536 同事务守卫拒绝 | 无：失效登记唯一写者＝routes reverify（§3.1a L697），唯一读者＝统一发送门；epoch 自增仍单点 resetAttempts | 「526 等待中换代旧run零IQDB请求」「526 在途reverify旧结果不落账」（L872）；红例可达：旧 run 卡 Yande 与 IQDB 窗口之间 → running reverify（单次 epoch+1、返回 oldEpoch）→ 放开等待 → 发送门比对锁定代次失效 → 旧代零 IQDB、新代从 Yande 开始、已收窗口按原顺序保存 |

报告证据四要素（改行号/改前→改后摘录/断言名/红例可达性）八条齐备；两处行号引用有 2 行漂移（F8-05 引 630 实为 632、F8-07 引 851/852 实为 853/854），改动本体与摘录均与最终候选一致，记 O-R11-3。

## 2 回归面

- numstat：`git diff --no-index --numstat`＝134 增 / 100 删。
- hunk 归属：44 个 hunk 全部落在本轮声明的整改面与同步面——§2.4/§2.5/§2.6/§2.7/§2.9/§2.10/§2.11/§2.12、§3.1/§3.1a、§4.1/§4.2、§6.1/§6.2/§6.4/§6.5/§6.6、S-02/S-04/S-14/S-22、§8.1①②、末行；无未声明面改动。
- 五 seq／48 义务段：§6 表头 12＋8＋9＋10＋9＝48，与 r8 基线逐字同构；`D:/tmp/b09-obligations.md` EXPECTED=5/EXTRACTED=5/MISSING=0、SEGMENTS_TOTAL=48；`artifacts/B09/rule-table.md` 五行 522—526 未变。
- `[选择]`：S-01—S-23 共 23 条，新旧计数与编号逐一相等，无增删改号。
- 结构面同步：§3.1（blockedUntil 改 `Map<windowKey, epochMs>`、新增 `epochInvalidations`）、§3.1a（closed 进入路径、saveAttempt epoch/closed 守卫、epochInvalidations 定义处/唯一写者/读者/缺席语义）、§4（verify.js/runner/repository 三行职责含 F8 标注）与新增状态值一致。
- 末行唯一 ✓；U+FFFD/BEL/C0/CR＝0 ✓。

## 3 I1—I4

- **I1（改动完备性）**：八条声称落点逐条映射到 diff hunk，全部在 diff 内（见 §1 表「改后行号」列）；应改未改＝无。整改报告 §2 声称「§5」在同步面内，但 §5 无任何 hunk——该声明失准且 §5 L776 仍留旧口径措辞，并入 O-R11-1。
- **I2（红→绿复现）**：八个 r8 原反例全部按同一输入重走并在新契约下转绿，挡住行逐条具名（见 §1 表「挡住行」列）；F8-06 红例在同一次重启内断言（L867），F8-08 红例「旧 run 卡两站之间→重核→放开等待→旧代零 IQDB」在 L872 显式登记。
- **I3（新符号具名唯一消费）**：`retryAfterMs`（verify.js 产出、runner 写窗、白名单符号断言三处消费面一致）；`windowKey`（发送门唯一消费、`saveSourceBackoff` 唯一写口、`activeRetryWindows` 唯一重启读面）；`invalidateImageRun`/`epochInvalidations`（routes 唯一写者、发送门唯一读者，§3.1a 登记）；`access`（runner 工厂形参，`firstPendingSource` 消费具名于 L467）。`imageStateOf(attempts, access)` 的视图链分桶调用方仍未具名——继承 r8 O-F8-2 观察线，记 O-R11-2。
- **I4（整改面纪律）**：改动全部落在八条阻断涉及面＋声明同步面，未动未审面；未改源码、未跑构建/测试/提交（本轮只读核查与唯一报告写入）。

## 4 观察清单（非阻断，O-R11）

| 编号 | 位置 | 观察 |
|---|---|---|
| O-R11-1 | `plan.md:776`（§5 contentIdentity.claims 行）；整改报告 §2 | §5 行仍写「B01 每帖一个独立观察位」，与 §2.5 L330—331／§2.6 L434 的新语义（独立声明＝不同声明原文折叠、复制同文不是第二观察位）不一致，属同一事实两处表示的陈旧残留；该行显式指向 §2.6 权威、无行为反例，不阻断。整改报告 §2 声称「§5…同步更新」与实测（§5 无 hunk）不符，后续修订或施工回填时应把该行措辞对齐折叠语义并修正报告范围表述。 |
| O-R11-2 | `plan.md:473`、`plan.md:489`、§2.8 | `imageStateOf(attempts, access)` 新增 access 形参后，视图链（grouping 四桶派生）的具名调用方未登记；access=true 后 access_disabled 图应落 partial→inProgress（L486），分桶调用若不带 access 将退回 unverified 桶。继承 r8 O-F8-2（"imageStateOf 的分桶调用可在实施顺序中具名补"），施工须具名该调用并传 access；无断言依赖此视图态，非数据损失。 |
| O-R11-3 | 整改报告 §1 表 F8-05/F8-07 行 | 两处「改行」引用相对最终候选漂移 2 行（630→632；851/852→853/854），改动本体、摘录与断言名均真实存在；后续报告行号一律按最终候选实测复核后登记。 |

## 5 五项最高要求逐条表态

1. **功能完整**：成立。八条阻断逐条闭合且挡住行、断言名、红例可达性齐备；五 seq／48 义务段覆盖未丢；gate 判据（本轮为方案层，无运行义务）按批次收口第一段归属后续施工。
2. **模块化**：成立。新增加的 windowKey、失效登记、access 注入均为显式签名或 §3/§3.1a 已登记状态，消费面单一（§3 I3 逐项核）；无新增 `extends`；四子条无回退。
3. **禁止补丁套补丁**：成立。发送窗口未新建第二窗口而是统一进原 `rs_source_backoff` 权威；关闭守卫由发送门与 `saveAttempt` 同一 closed 语义承载；启动恢复复用 closeSession 同一事务路径；折叠判据仍 verify.js 单点（§5 陈旧措辞为索引残留，O-R11-1，无第二实现）。
4. **禁止给不存在的东西加判定、校验**：成立。access 为生产装配快照注入、无新用户配置；声明型 target 只使既有核验前置可达；未新增相似度阈值、字节猜测比对或未来来源分支。
5. **必须留下良好的修改空间**：成立（带 O-R11-1）。关系门槛只改 verify/assess 契约、窗口只改统一发送门与窗口行键、启动恢复只改 runner 入队与仓储事务、前端只改同一 externalRequest 消费链；§5 L776 陈旧措辞须在后续修订对齐以免同一事实两处表示。

B09_PLAN_FIRST_REVIEW_R11_INCREMENTAL: PASS/3
