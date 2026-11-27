# B09 施工方案 · 整改 r12

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四个子条：依赖接口不依赖实现；单一职责；组合优先于继承；状态纪律。单文件上限 20 KB（`.git/hooks/pre-commit` `LIMIT=20000`）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 0 候选核对

- 改前候选实测 152502 B / 947 LF / SHA-256 `1dd6a211dde5d7b82057c7a80ae6e4552c044c04899ad12f6145065f880a1bd3`，与派单一致；基线快照 `D:/tmp/b09-r12-before.md`。
- 改后候选实测 172614 B / 1034 LF；末行指纹 `PLAN_B09: DONE bytes=172503 lines=1041 sha256=b6d9b19429871c5b4f573c3dd68cc35104ebc3251721ba11ee479e5bf31ab9b7`，与 §8.2 命令输出逐字段相等；末行落定后候选未再改动。
- 卫生：单一 LF（无 CR）、无 BOM、无 U+FFFD／BEL／C0／DEL；`PLAN_B09: DONE` 语句行唯一（§8.2 正则示例行内的字面引用为 r8 起既有文本，非末行）。
- 本轮只写 `artifacts/B09/plan.md` 与本报告；其余目录只读，未跑构建／测试／提交，未改源码。r9 观察项 O-R9-3 的行号错位已按候选实测行号纠正（本报告全部行号为改后实测）。

## 1 六条逐条

### F8-01 声明重复不得绕过作品—输入图关系

- **阻断要点**：两个 A 的 md5 帖分别写指向图 B 的 `/artworks/900002` 与同址 `?ref=mirror`——原文不同、作品身份相同、作者真实；按「不同原文同指 ≥2」计数会把 A 认作 B 的原创并停查。声明折叠计数被当成了充分条件。
- **契约落点**：`plan.md:398–417`（新增「输入图归属证据」判据——verify.js 唯一判定点；yande 帖自身 md5/source 来自转载帖侧不构成页侧证据）；`plan.md:482–486`（contentIdentity 增 `inputMd5`，与上传同一次读盘指纹）；`plan.md:299–301`（WORK_PAGE_FORMS 规则组增「页声明原图资源提取＋登记证据 origin」）；`plan.md:352–356`（折叠计数改述为必要条件）；`plan.md:419–422`（matched 正例链补归属证据）；`plan.md:1007–1009`（S-22 重写）；`plan.md:825`（policy.js 职责行）；`plan.md:918`（段4 第三红例）；`plan.md:919`（段5 充分条件链）。
- **改前／改后**：改前步骤②以「独立声明数 ≥2」止步，通过后仅核作者与落点；改后在落点绑定成立后追加页侧判据——提取作品页声明原图资源（pixiv＝preload-data `illust.{workId}.urls.original`，须落在登记证据 origin 内），`sendGet(资源, { binary:true })` 读取字节与 `contentIdentity.inputMd5` 比对：相等才进入作者比对；资源缺席／越登记 origin／404/410／字节不等 → `source_claim_unsupported` 终态留证继续后站；资源暂时故障 → `verify_temporary` 恢复重查。每次核对至多两次 GET（S-16 同步登记深度，`plan.md:1001–1003`）。
- **断言**：段4 第三红例「523 同作品异图声明不构成输入图归属」——两帖不同声明原文同指同一假 Pixiv 作品页（`/artworks/900002` 与同址 `?ref=mirror`）、页落点与作者元数据真实但声明原图资源字节 md5 ≠ 输入图 md5。期望 verdict＝`source_claim_unsupported`（yande `index_only`）、零停查观测点＝iqdb/saucenao 请求计数 ≥1、无 `stopped_after_verified` 行、不进已核实组、关闭后不裁剪。
- **见红变异**：「仅按独立声明计数核实」（漏加页侧判据）——第三红例直接命中；「声明文本逐字相同才拒」（按字面折叠）——异原文变体绕过，同样由第三红例挡；「og:image 缩略图比对」——缩略图为再编码非原字节、不可判定，S-22 替代方案列明拒绝，防施工误取。

### F8-03 access 快照接到视图与分桶，终态条件补齐

- **阻断要点**：`access` 只接 runner；GET 会话视图／分桶无同一快照接线（另取生产默认值时请求计数全过）；`unverified` 终态条件漏列 `input_out_of_bounds`，合法越界组合落进行中。
- **契约落点**：`plan.md:680–682`（`createReverseSearchRoutes({ repository, runner, resolveArtistId, access })`——与 runner 装配同一实例）；`plan.md:684–686`（GET 会话四桶组合传入同一快照）；`plan.md:569–572`（`groupResults({ images, resolveArtistId, access })`——只读传入快照、不 import policy）；`plan.md:538–541`（imageStateOf/firstPendingSource 三消费面同源声明）；`plan.md:548–550`（`unverified` 条件补 `not_queried(input_out_of_bounds)`）；`plan.md:556–558`（firstPendingSource 与终态分桶同一判据声明）；`plan.md:839–841`（main 装配单点：SOURCE_ACCESS 同一实例传 runner 与 routes）；`plan.md:791`（§3.1a 登记 SOURCE_ACCESS 快照接线——定义处／无写者／三读者／缺席语义）；`plan.md:907`（段10 (b)(q)(s)）。
- **改前／改后**：改前 grouping/state 各自接开关且视图无接线、终态只列 access_disabled；改后装配单点传同一冻结实例，视图与分桶消费同一快照，终态条件含 input_out_of_bounds——越界组合与「无待续查项」同落 `unverified`。
- **断言**（同一真实创建／run 链）：①启用前第三站零 POST（段10 (o)）；②启用后 GET 会话视图显示该来源待补、续查中显示 `partial`/`inProgress`、只补第三站且前两站 checkpoint 逐字节不变（(q)＋「522 接入开启GET视图同快照待补」＋「522 接入开启后只补原关站」）；③越界组合（Yande 无命中＋IQDB 真越界＋SauceNAO 关闭）→ `unverified` 终态、firstPendingSource=null（(s)＋「522 越界组合落终态与无待续查项一致」）。
- **见红变异**：视图另取生产默认值——启用后 GET 视图断言红；分桶与续查判据分叉——(s) 落 partial 红；把 access_disabled 当终态——(q) 零补查红。

### F8-04 真实作品 GET 的门控接口与退避字段落到发送边界

- **阻断要点**：统一发送门留在 runner 而 verify.js 顶层 import httpGet 自行发送——「真正 GET 发起点 → 发送门」契约断链；临时故障返回未声明退避字段；blockedUntil「发送资格」与「未到期等待」两处表述互斥；白名单只核符号挡不住「有 import 但未受门控」。
- **契约落点**：`plan.md:279–296`（verifyCandidate 增 `sendGet` 形参＋sendGet 契约：形参 `(url, { binary })`、返回通道响应形状＋`receivedAt`、门读窗口与计时、窗口写入在 runner）；`plan.md:88–96`（§2.4 路线修订：httpGet 由 runner 顶层 import 作门内唯一 GET 包装，verify 不 import httpGet）；`plan.md:493–506`（统一发送门唯一资格函数——search 直查与 sendGet 门内消费同一实现；blockedUntil 唯一语义＝窗口到期前该 windowKey 不发送，资格未成立在发送边界等待至截止、截止后立即重核失效与 closed）；`plan.md:507–514`（窗口写入接 `verification.retryAfterMs`／search 返回字段——单一写口 saveSourceBackoff；调用传 sendGet）；`plan.md:190–192`（L188 形状补换算锚点说明）；`plan.md:368–371`（临时故障返回显式携带 `retryAfterMs`）；`plan.md:405–408`（归属证据资源暂时故障同形状）；`plan.md:989`（S-04 引用 §2.6 单一口径）；`plan.md:835`（§4.2 白名单行：runner={httpGet}、verify 不在名单）；`plan.md:974`（§6.6 gate 同步）。
- **语义统一说明（blockedUntil 三处改净）**：唯一口径＝「blockedUntil 未到期＝该 windowKey 不允许发送」，等待是资格未成立时**发送边界的唯一等待实现**（截止后立即重核失效与 closed）——`plan.md:493–502` 一处定义，S-04（`plan.md:989`）与 §2.9（`plan.md:655–658`）只引用不复述。未采纳「立即拒绝、不设等待分支」变体：F8-08 已闭合断言「526 等待中换代旧run零IQDB请求」的可观测点正是「旧 run 卡在 IQDB 窗口边界等待、释放时钟后重核失效登记而中止」——纯拒绝会使该变异不可检出，构成已闭合条目回退；单一语义要求本身已满足（一处定义、两处引用）。
- **断言**：「523 回查429进入统一发送窗口」——两张真实扫描图，第一张固定假 Pixiv 回 429 且 `Retry-After: 120`，第二张及重启窗口内同平台零新 GET，到期后真实 GET 恢复（`plan.md:920` 补全变异挡点）；F8-02 前置拒核零 GET、不经 sendGet、不占门与计时（`plan.md:295–296`、505–506）。
- **见红变异**：verify 重新 import httpGet 直发——白名单「verify 不在名单，任何 http-get.js import 即名单外＝红」＋第二图回查请求计数红；回查 429 不携带 `retryAfterMs`——第二次 GET 早发红；把整个 verifier 调用包进网络门——F8-02 两用例的「零回查 GET」请求计数红。

### F8-05 迁移图必须保留原发起会话的写入资格

- **阻断要点**：接管迁移未决图后，saveAttempt 读迁移后的所属会话——旧 run 借新会话资格写 S2 的检查点；「同代迟到可落账」与「关闭只保留已收窗口」两种口径并存。
- **契约落点**：`plan.md:605–611`（`saveAttempt({ sessionId, imageId, source, checkpoint, epoch })`——sessionId＝原发起会话；同一事务守卫＝该会话 closed 或 epoch 换代均拒账）；`plan.md:594–602`（接管契约重写——迁移不改 epoch；旧 run 迟到结果（同代/换代）经原发起会话守卫拒账、新会话检查点不变；接管后新 run 按新会话资格落账）；`plan.md:515–518`（runner checkpoint 写入携带本 run 原发起 sessionId）；`plan.md:717–719`（关闭契约段改述「读原发起会话 closed」）；`plan.md:620–622`（saveSourceBackoff——会话关闭／接管迁移不丢弃已收窗口）；`plan.md:824`（§4.1 repository 职责行）；`plan.md:960`（§6.5 段4 三处一致改写）。
- **改前／改后**：改前 `saveAttempt({ imageId, … })`＋「同代结果仍可落账到迁移后的图行」；改后签名携带 sessionId、守卫读原发起会话，「同代迟到可落账」口径在接管契约、关闭契约与验收段三处统一删除——迟到结果一律不落账，窗口照常保留。
- **断言**：「526 回查在途关闭不产生已决行」扩展为三步交错——close S1 → 同路径创建接管 S2（响应仍在途）→ 释放成功响应：`saveAttempt` 携带原发起会话 S1 拒账，S1 与 S2 均无新增已决检查点（补 S2 检查点断言），已收窗口保留。
- **见红变异**：删 sessionId 形参（读迁移后所属会话）——S2 出现旧 run 检查点红；保留「同代迟到可落账」——与 closed 拒账同输入两结果红；删窗口保留——重启后同 key 零请求断言红。

### F8-06 清扫与恢复准入必须分开

- **阻断要点**：只经 POST /sessions 创建、未调 /run 的 open 会话在重启后被整体接管并入队——自动发起从未开始的查询；running 遗留续跑与无人查看的已决收敛均缺断言。
- **契约落点**：`plan.md:446–447`（runner.start 实际启动唯一置位 rs_session.status='running'——恢复准入权威字段，非人工置态）；`plan.md:448–457`（resumeAll：先清扫遗留（全部关闭＋已决裁剪），仅 running 遗留接管未决入队，open/idle 只清扫不执行、未决留原会话待用户重开经 createSession 接管迁移；接管会话收口——存在零 attempt 行的图（reverify 清空后待首查）→ 重新入队承接「下次 run 从首站重查」（F8-08 契约），否则自动 closeSession 关闭＋裁剪）；`plan.md:638–644`（closeStaleSessions——准入字段与读者登记）；`plan.md:669–672`（§2.10 running/idle 置位语义）；`plan.md:791`（§3.1a 接线行）；`plan.md:822`（§4.1 runner 行）；`plan.md:960`（段4 断言链）。
- **改前／改后**：改前 closeStaleSessions 对全部 open/idle/running 遗留「已决裁剪＋未决接管」并由 resumeAll 全量入队；改后清扫（关闭＋裁剪）与恢复准入（running 才接管入队）分离，收敛点＝接管会话 run 收口。
- **断言**：①「526 仅创建未run重启零请求」——仅创建重启零接管零外部请求；②「526 running遗留重启收敛已决并接管未决」补强——同一次重启真实续跑到下一站并产生新检查点，零人工操作；③「526 自动接管会话收口即裁剪已决」——B 完成且无人查看→收口即裁剪（有零行待查图则续跑承接，不关带待查任务的会话）。
- **见红变异**：把 open/idle 改回可接管——零请求断言红；running 断言只验迁移结果不验真实续跑——新检查点断言红；收口不裁剪——B 完成后已决行仍存在红；收口无条件关闭——reverify 清空后的会话被关闭（下次 run 409）红，续跑条件即此拒核。

### F8-07 筛选恢复期间不得改动滚动，失败回执必须能区分成败

- **阻断要点**：现态响应一回来就排 `focusSingleHit`，滚动在外部 Bob 定位前已改变；被过滤只发 failed 而 handled 才清请求——重挂重消费旧请求；applySearch 内吞失败、按 Promise 完成与否无法区分成败。
- **契约落点**：`plan.md:738–741`（externalPending 守卫——外部请求入队至回执发出期间，既有单命中自动定焦 `focusSingleHit` 短路，不调 scrollToArtist：真实滚动与 setPanelScroll 写入面 ArtistPanel.vue:340—344/474—475、PanelList.vue:179—184/160—171 在恢复期间零触达；PanelList.vue:113—119 保存滚动恢复不受影响——它是基线本身）；`plan.md:742–747`（locate：两种回执均终结本次请求——App 收到任一回执即清空 artistPanelRequest ref，failed 也清）；`plan.md:753–756`（applySearch 既有 Promise 返回面增补确定值 `'ok'|'failed'`——catch 分支返回并收尾透传，按返回值发回执，不靠完成与否推断）；`plan.md:757–759`（App.vue 双回执统一接收）；`plan.md:843`（§4.2 App 行）；`plan.md:845`（§4.2 ArtistPanel 行）；`plan.md:946–947`（§6.4 段5/6 断言）。
- **断言**：「525 筛选恢复完成后才外部定位」——真实关闭并重挂侧栏、延迟旧 Alice 检索请求，单命中夹具（Alice 唯一命中且定焦位置≠已保存滚动）、Bob 为点击目标且被过滤：恢复期间 scrollTop 与保存值零变化、外部定位在恢复收敛后取基线；「525 被筛选过滤不假称定位且不改滚动值」；「525 外部请求回执清空」（两种回执均清）；「525 外部定位失败重挂不再定位」——失败→关闭重挂→无再次定位（immediate watch 不重消费旧请求）。
- **见红变异**：守卫缺失——Alice 定焦先于 Bob 基线移动滚动红；只允许恢复完成后取基线（不约束自动定焦）——滚动值断言红；failed 不清请求——重挂重消费红；用多命中夹具规避——单命中定焦断言红；靠 Promise 完成推断——检索失败仍发 handled 红。

## 2 I1／I3／I4 改净项

- **I1**：§5 声明行实改——`plan.md:869`「出处声明观察位集与输入图 md5（contentIdentity）」：每帖承载声明原文，独立声明折叠计数与输入图归属判定由 verify.js 实施、runner 不计数（与 `plan.md:352–356` 原文折叠一致，「每帖一个独立观察位」旧表述删除）；`plan.md:655` 窗口行数口径按 windowKey 数重算（来源键＋作品页平台键，替换「≤3 行」）；F8-03/04/05/07 的消费契约（access 接线、sendGet、saveAttempt 签名、externalPending）本轮全部落齐，不再有「声称同步、实际未改」的空转。
- **I3**：声明计数口径统一到 verifier 单一权威——`plan.md:820`（verify.js 职责行：计数、归属证据、落点、作者比对全部只在本文件实施）、`plan.md:932`（§6.3 段5 充分条件链改为「同图事实＋归属证据＋独立佐证（计数唯一实施点＝verify.js）＋作者＋落点＋命名空间」）、`plan.md:869`（§5 行）——runner/分组不再留业务计数摘要。
- **I4**：`plan.md:448–457`＋`plan.md:638–644`——open/idle 未决图不再自动发起外部查询（只清扫），恢复准入只接 running；权威字段＝`rs_session.status='running'`（runner.start 唯一置位，§2.10 `plan.md:669–672`、§3.1a `plan.md:791`）；「清扫范围」与「恢复准入」为两件可单独验证的事——分别有「526 仅创建未run重启零请求」与「526 running遗留…」独立用例；§3.1a 同步登记准入字段，满足增量资格登记要求。

## 3 未回退证明

- **F8-02**：§2.5 前置判定三出口（未登记→`not_verifiable_platform`、命名空间错配→同、形态不符→`not_work_link`）及判定顺序未改动；断言名「523 用户主页声明留证不核实且不发回查GET」「523 未登记平台声明留证不核实且不发回查GET」「523 复制声明不是第二独立观察位」逐字保留。新增文本仅明确前置拒核不触 sendGet、不占发送门与计时（`plan.md:295–296`、505–506）——不改变其判定序与出口。
- **F8-08**：`invalidateImageRun` 契约（`plan.md:456–458`）、发送门失效比对只读开图锁定值（`plan.md:497–498`）、等待截止后重核（`plan.md:499–500`）未改动；断言名「526 等待中换代旧run零IQDB请求」「526 在途reverify旧结果不落账」「526 重核单次代次跃迁」「526 重核下次运行从首站开始」「526 来源间换图上传仍为检查时字节（iqdb runner级）」逐字保留；「旧 run 卡在 Yande 与 IQDB 窗口之间、放开等待」场景依赖的发送边界等待行为保留（见 F8-04 语义统一说明）。接管会话收口的零行续跑条件（F8-06③）正是「下次 run 从首站开始」契约的自动承接，不改变该断言。
- 字节 diff 仅涉及 `artifacts/B09/plan.md` 与新增本报告；五条 seq 与 48 个验收行键无增删，[选择] S-01—S-23 编号全保留（S-02/S-04/S-16/S-22 内容修订，编号不变）。

## 4 五项要求逐条表态

| 要求 | 结论 | 依据 |
|---|---|---|
| 2 模块化 | 自证不违反 | 依赖单向：verify 只消费注入的 sendGet 与通道换算导出、runner 只经统一发送门出网（F8-04），routes/grouping 只读传入 access 快照不 import policy（F8-03）；单一职责：声明计数与归属判定单点 verify.js、发送资格单点 runner 资格函数、恢复准入单点 `rs_session.status`（I3/I4）；组合优先：无新增 extends，接管会话收口复用既有 closeSession 事务与队列；状态纪律：新增 `recoveredSessions` 与 SOURCE_ACCESS 接线均登记 §3.1/§3.1a（写者/读者/缺席语义齐备）；单文件上限：薄规格＋§4 预拆不变，前端守卫与返回面增量计入 ArtistPanel 既有预算与预登记拆分边界 |
| 3 禁止补丁套补丁 | 自证不违反 | 每条规则一个权威实现：归属证据判据只在 verify.js、发送资格只在 runner 门（一处定义、S-04/§2.9 引用）、检查点资格守卫只在 saveAttempt（原发起会话＋epoch 一条路径承载关闭/接管/换代）、准入只在 status='running'、回执终结只在 App 双事件接收；「同代迟到可落账」与「未到期等待」的第二表述已删除，不保留旧口径兼容层 |
| 4 禁止给不存在的东西加判定、校验 | 自证不违反 | 归属证据规则本批只登记 pixiv 一平台（其余平台未登记即如实 `source_claim_unsupported`，不为假想平台预置映射）；证据 origin 与真实页形不符时判否不虚构命中，施工按真实页形修正的是数据登记值而非判定逻辑；恢复准入读既有 status 字段、无人工置态；未引入「立即拒绝」的不可达等待分支；F8-02 前置拒核零 GET 不占门（不为无 GET 的路径计时） |
| 5 必须留下良好的修改空间 | 自证不违反 | 改接入开关只动装配单点一处（runner 与 routes 同一实例）；改归属证据规则只动 policy 数据登记值；verify 的发送面变更收敛在 runner 门一处（sendGet 契约）；新增平台归属规则＝WORK_PAGE_FORMS 加一组登记；access 改值不再牵动分组/续查/视图三处独立判法（同一快照单源） |

第 1 项（功能完整）在本轮的落实：六条阻断均有契约落点（`plan.md:行`）、具名用例、期望 verdict 与零停查/零请求类观测点（§1）；I1/I3/I4 改净（§2）；F8-02/F8-08 未回退（§3）。终态勾选仍按最高要求 1 第二段在 B00—B12 全部施工完成后一次性执行。

B09_PLAN_REMEDIATION_R12: DONE
