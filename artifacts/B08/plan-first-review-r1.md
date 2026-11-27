# B08 施工方案 · 一审 r1（首轮全量）

- 席位：一审（首轮全量）；日期：2026-11-19。
- 被审对象：`artifacts/B08/plan.md` 整文件实测 **33085 B / 283 LF / SHA-256 `0d17a5739035e7c9364d6d904ecd598f946abbba637ec2533636265f3f263292`**，与派单 §0-attn 绑定闸一致，本报告判定绑定此指纹。
- 允许写面：仅本报告；其余目录只读，未跑构建/测试/提交。
- 判据＝项目最高要求五项（派单头已照抄原文，本报告不复制全文）。
- 读取范围：`artifacts/B08/plan.md` 全篇、`D:/tmp/b08-obligations.md` 全篇、`artifacts/B08/rule-table.md` 24 行、`ledger/BATCH_PLAN.md` §2 B08 行与 §6.1、断言引用点实读 `src/`／`tests/`；未读其他批次方案与审核报告（`artifacts/B05/m5-plan.md` 仅 Test-Path 验存在，未读内容）。

## 1 记录卫生（派单 §2.5）

- 末行唯一性 ✓：倒数第二行为空行，末行唯一 `PLAN_B08: DONE bytes=32974 lines=280 sha256=01084ca5…544`，格式合规。
- 字符卫生 ✓：U+FFFD=0；BEL=0；其它非打印 C0=0；CR=0 / LF=283（CR＝LF 成立）。
- `[选择]` 与正文指针 ✓：§7-1↔§2.2/§3 store 行、§7-2↔§3 组件行/§6-1058、§7-3↔§2.1 事件表/§2.2 重取段、§7-4↔§2.2 A01 承接/§5.2、§7-5↔§1-1/§4 SearchCandidates 行、§7-6↔§1-1045/§2.1 端点表/§4 ArchivePendingDialog、§7-7↔§4 迁移行（现仓迁移最大 016，020 预写合理）、§7-8↔§1-31/§2.1 诊断包段、§7-9↔§2.1 `labelOf`、§7-10↔§2.2 `badgeState` 计数语义，全部可回指。
- 末行自指不符 → **O-rec（观察，不阻断）**：整文件 33085 B / 283 LF vs 末行自指 32974/280；属主控披露的中途登记值＋ACL 拒写（EPERM）。本轮按 §0-attn 以整文件 SHA 绑定判 FAIL 与否，自指不符不计指纹阻断；须在整改或施工前由执行席修正。

## 2 seq 覆盖完备性（派单 §2.1，24/24）

判定基准：义务表 `EXPECTED=24 EXTRACTED=24 MISSING=0`（`D:/tmp/b08-obligations.md:5`），批次定义一致（`ledger/BATCH_PLAN.md:42` B08＝24 条＝M09 5＋GM_F13 1＋DOMAIN 1＋S 1＋GENERAL 16，依赖 B04、B05）。1044 缺位＝G16 归 @B02，与义务表一致。

| seq | 规则ID | 归属判定 | 落点/依赖点核验（`文件:行` 实读） | 断言可运行 | 结论 |
|---:|---|---|---|---|---|
| 1 | G-CAND-01 | 本批实现 ✓ | 新建 `notifications/snooze.js`/`repository.js`/`POST /api/notifications/snooze`；渲染面 `SearchCandidates.vue` 在档（`src/web/artist-panel/PanelList.vue:21` 挂载；outcome 文案 `src/web/artist-panel/SearchCandidates.vue:53-68`，即补充来源搜索结果区） | §6-1 unit（期限序列/到期重显/计数推进/已找到不提醒）＋integration（POST 持久、重启 until 生效）＋e2e（暂缓隐藏、到期重显）✓ | 成立 |
| 31 | G-CAND-36 | 本批实现（门控与内容段；导出本体 B04 已建）✓ | 既有锚全在：`src/server/logs/diagnostics.js:6`、`src/server/logs/journal.js:43`（redact 唯一实现）、`src/server/logs/routes.js:53`（`POST /api/logs/export`）、`src/server/crawl/task-view.js:28`（`createTaskView`） | §6-31：30 天窗（`journal.js:12` `RETENTION_MS`）＋任务状态集＋Cookie/Token 注入 0 命中＋无自动调用＋无技术日志浏览页 ✓（密码/敏感路径形状未具名 → O-31a 观察） | 成立 |
| 34 | G-CAND-39 | 本批实现（负向断言）✓ | 音频五词面 `src/` 现状 0 命中（实测），基线可成立 | §6-34 断言「不恢复重复弹窗」由既有用例承载：`tests/unit/crawl/queue.test.js:61`（全量重扫完成无弹窗）＋既有用例全数保留 ✓ | 成立 |
| 39 | G-CAND-44 | 本批实现（负向断言）✓ | 既有 `GET /api/review/records/export`＝`src/server/attribution/routes.js:70` ✓；「决定清单导出」词面 `src/` 现状 0 命中 | §6-39 路由面枚举＋UI 词面 0＋决定历史不动；「G-CAND-36 仍有效且不等同」由 §6-31（诊断包）＋§6-39（无第二导出）组合承载 ✓ | 成立 |
| 105 | G-CAND-111 | 本批实现＋依赖 @B05（在途）✓ | 新建 `similarity-badge.js`＋`NotificationSidebar.vue`；依赖点＝B05 §2.6 契约（`GET /api/waterfall/similarity/round`＋`waterfall-changed`），现仓实锚：`src/server/http/routes.js:104`、`src/server/waterfall/routes.js:10` 均载明「similarity/round 随 M5」；`stream.js` 现有 `PANEL/REVIEW/CRAWL_CHANGED`（`stream.js:8/11/17`），无 waterfall-changed——方案已标「B05 施工后接出」 | §6-105 七句逐条（红/绿/计数/实时重算/部分发布/空态/无弹窗无 F17 布局）；状态面以契约替身注入，B05 交付后真链复核 ✓（符合 §6.1 待依赖定义：本批已交付部分附断言） | 成立 |
| 810 | GM-321 | 本批实现＋依赖 @B05（在途）✓ | 与 seq 1043 同一 A01 条目面；位次与实时更新断言独立成条 | §6-810 e2e（离开即更新；位次＝重要区上端 A02 之后）✓ | 成立 |
| 1043 | G15 | 本批实现＋依赖 @B05（在途）✓ | 依赖点同 105（契约名＋现仓注释锚）；后台继续执行/统一重排归 B05，本面只承载条目与文案 | §6-1043 e2e（运行中文案＋真实进度、完成按 `reordered` 区分、合并同条目无第二弹窗、离开实时）＋位次经 §6-810 ✓ | 成立 |
| 1045 | G17 | 本批实现 ✓ | A03 单卡特例（§2.1 `buildCards` 注释）；决定动作既有 `PATCH /api/accounts/:id`＝`src/server/identity/routes.js:54-55`；Q237 既有显示＝`src/web/artist-panel/RowStatus.vue:18`（`pendingArchive`，字段源 `src/server/artist-panel/query.js:62`）测试不动；提供方＝`src/server/identity/repository.js:160` `listAllAccounts`（含 status）＋组合根过滤（无同名专用读面 → O-pa 观察） | §6-1045 integration（count＝真实数、显式确认、无自动归档、Q237 不动）＋e2e（卡→集中入口）✓ | 成立 |
| 1046 | G19 | 本批实现 ✓ | 候选确认/拒绝既有＝`src/server/identity/routes.js:30-37`；弱证据候选集＝`src/server/identity/repository.js:262-290`（binding_candidate pending）；直达入口＝既有候选确认面（SearchCandidates.vue 调 `POST /api/binding-candidates/:id/confirm`，`SearchCandidates.vue:85`） | §6-1046 integration＋e2e＋互不冒充词面断言（两侧标识 token 未具名 → O-1046ident 观察）✓ | 成立 |
| 1047 | G22 | 本批实现（登记与负向）＋依赖 @B06（在途）✓ | `zone-registry` A06→普通区；Q266—Q268 审核事实留 B06；`restore` 待确认域现仓不存在（B06 未施工），§5.2 缺口登记 | §6-1047 unit（A06→普通区）＋integration（缺提供方零卡不 stub）✓；**但 §5.3 M 切分未列 1047 → E1 阻断（见 §7）** | 归属成立／施工排期缺 |
| 1048 | G24 | 本批实现 ✓ | registry B01—B03/B05/B06→不入、B04→普通区；抓取失败读面＝B04 已收口（`src/server/crawl/task-view.js:28` 在档） | §6-1048 unit＋integration（注入失败事实→普通区卡）＋负向（不入栏码零卡）✓ | 成立 |
| 1049 | G25 | 本批实现 ✓ | registry B07→不入、B08—B12→普通区 | §6-1049 unit＋负向（B07 零卡；「本地缺失专用界面」词面 0，`src/` 现状 0 命中）✓（扫描面未写明 → O-negscope） | 成立 |
| 1050 | G26 | 本批实现（负向断言）✓ | 属性化断言不依赖词面 | §6-1050 聚合出卡码集合 ⊆ 登记内码＋12 不入码 GET 零出现（对 34 码属性化）✓ | 成立 |
| 1051 | G27 | 本批实现（登记与负向）＋依赖 @B06（在途）✓ | registry C01—C03/D01—D03→不入、C04→普通区；download 等待恢复态现仓不存在（B06 未施工），§5.2 缺口登记；「等待网络恢复自动继续」归 download 域边界 | §6-1051 unit ✓；C04 数据面缺提供方如实标注 ✓ | 成立 |
| 1052 | G28 | 本批实现 ✓ | registry 34 项唯一数据面 | §6-1052 unit：34 码全登记＋逐码断言；计数算术核验：重要 4（A01/A02/A09/A15）＋普通 18（A03—A08、A10—A14、B04、B08—B12、C04）＋不入 12（B01—B03/B05—B07、C01—C03、D01—D03）＝34 ✓ | 成立 |
| 1053 | G29 | 本批实现 ✓ | `IMPORTANT_ORDER` 固定序 | §6-1053 unit（[A02,A01,A15,A09]）＋e2e（仅实际存在渲染、无空白预留、上端顺序）✓ | 成立 |
| 1054 | G30 | 本批实现 ✓ | N01 合并＝cards 同 code 同 key 更新 count/lastAt（真实状态由活体事实每 GET 重算，不存陈旧态）；A03 单卡特例；N02/N03/N19＝notification-model；N04＝GET 活体重建 | §6-1054 unit×2＋integration（重启重建＋提供方业务数据零删改）✓ | 成立 |
| 1055 | G-N05-N08 | 本批实现 ✓ | notification-model＋侧栏收起/展开两态 | §6-1055 unit（未读数字、可见即已读、未解决清理拒绝、已解决逐条/一键、进度刷新不制造未读、已读≠已处理）＋e2e ✓ | 成立 |
| 1056 | G-N09-N12 | 本批实现 ✓ | 新卡置顶/保位、分组折叠、target 判空白名单、未读按卡片数 | §6-1056 unit 六条 ✓ | 成立 |
| 1057 | G-N13-N16 | 本批实现 ✓ | 复发未读（进度除外）、整组未读计 1、待办实时递减原地已解决 | §6-1057 unit＋e2e（浮层覆盖不挤压——瀑布流布局尺寸断言不变）✓ | 成立 |
| 1058 | G-N17-N19 | 本批实现 ✓ | 可见键集合由 IntersectionObserver 产出（§7-2） | §6-1058 unit 三条 ✓ | 成立 |
| 1059 | G-SIDEBAR-SCROLL | 本批实现 ✓ | 同一内容流自然滚动 | §6-1059 e2e（同容器、可滚出视野）＋负向（侧栏样式 sticky|fixed 词面 0；现仓 src 有 23 处 fixed 词面属其他浮层与 tag-cn.json 词典——断言面须限定侧栏样式 → O-negscope）✓ | 成立 |
| 1089 | G-CAND-111 | 本批实现（与 105 同一实现）✓ | 同 §1-105 落点；断言引用 §6-105 全集，单一实现两行共用（不构成补丁套补丁） | 引用式断言成立 ✓ | 成立 |
| 1103 | S10-2 | 本批实现 ✓ | open 审核项只读注入；依赖点＝`src/server/attribution/review.js:216` `listView`（导出 `:258`）既有；`#/review/?issue=` 深链既有＝`src/web/shell/routes.js:20-23`；F13 侧栏唯一集中入口；现仓无「来源核对/作者冲突/身份核验」单列主导航（实测 0 命中；`SourceButtons.js:78` 为行内状态标签，非聚合入口） | §6-1103 integration＋负向（无第二聚合入口；审核业务端点与导出面不动）✓ | 成立 |

**24/24 逐条有归属、有落点、有具名断言；归属判定全部成立。**「依赖 @Bxx」行（105/810/1043/1089→@B05 在途；1047/1051 数据面→@B06 在途）均写明依赖点而非裸批次号，且与 §6.1 待依赖定义（本批已交付部分附断言、完整功能等依赖批）一致。

## 3 义务段完整性（派单 §2.2，39/39 逐段）

分段核验＝义务表 `<br>` 分段逐段（3+3+3+3+3+2+16×1+4+2＝39）。判定口径：每段落到 §1/§6 具名断言或边界句，或明确无行为落地义务。

| seq | 段 | 判定 |
|---:|---|---|
| 1 | choice:A ／ topic（延期非 404 轮询）／ rule | seg1 选择记录无行为义务；seg2 由 §1-1＋§7-5 域边界句承载（snooze 只做补源提醒延期，404 轮询不在域内）；seg3 → §6-1 全句 ✓ |
| 31 | choice:A ／ topic 空 ／ rule | seg1 无行为；seg2 空无义务；seg3 → §6-31（内容段/脱敏/不自动上传/无浏览页/留存审计）✓ |
| 34 | choice:B ／ topic 空 ／ rule | seg1 无行为；seg2 空无义务；seg3 三句 → 声音提示＝词面扫描；规则不变＝既有用例保留；不恢复重复弹窗＝`tests/unit/crawl/queue.test.js:61` 既有断言承载 ✓ |
| 39 | choice:B ／ topic 空 ／ rule | seg1 无行为；seg2 空无义务；seg3 三句 → 无新导出＝路由枚举；证据与决定历史保存＝既有落点不动；G-CAND-36 仍有效且不等同＝§6-31＋§6-39 组合承载 ✓ |
| 105 | choice:DIRECT ／ topic ／ rule | seg1 无行为；seg2/seg3 → §6-105 七句全落（含「部分发布不算完成」「不提前 F17 布局」）✓ |
| 810 | choice:B ／ rule | seg1 无行为；seg2 → §1-810＋§6-810＋§6-1043 ✓（历史渠道不另建＝负向承载） |
| 1043 | rule（单段） | 全句逐条：固定上端＝§6-810 位次断言；运行中文案/真实进度/离开实时/完成文案按 reordered/合并同条目＝§6-1043；后台继续与统一重排＝B05 域边界（§1-1043 引 B05 面）；顺序依 G29＝§6-1053 ✓ |
| 1045—1059 | 各 1 段 | 逐条对应 §1 同名行＋§6 同号断言（核验明细见 §2 表）✓ |
| 1089 | title ／ rule ／ decision_ref ／ status | seg1 title 与 seg2 rule 同义（与 105 同题同一实现，§1-1089 引 §6-105 全集）；seg3/seg4 为账目元数据无行为义务 ✓ |
| 1103 | rule ／ name 空 | seg1 → §1-1103＋§6-1103（取消单列导航现仓无对象，由「无第二聚合入口」负向承载）；seg2 空 name 无义务 ✓ |

**39/39 段可追，0 漏句，无阻断。**

## 4 关键面深核（派单 §2.3）

### 4.1 右侧通知边栏归属表 ✓
- 重要区固定顺序 A02>A01>A15>A09：§6-1053 unit 断言 `IMPORTANT_ORDER`＋e2e 上端顺序 ✓。
- 分区统计逐项归属：34 码逐码在 §1-1045/1046/1047/1048/1049/1051/1052/1053 与 §6-1052 落到具名断言；4/18/12 算术核验通过（见 §2 seq 1052 行）✓。
- 不入栏项（G24—G28 的 12 码）：§6-1050 属性化断言（出卡码集合 ⊆ 登记内码＋12 不入码 GET 零出现）＋§6-1048/1049 分码负向 ✓。
- 每项有提供方与批次：§5.1 表逐项列提供方与状态（B03/B04 已收口、@B05/@B06 在途、B02/B07 未开工只登记不接线）✓。

### 4.2 S10-2 与 A01 固定落点 ✓
- S10-2 唯一集中入口：§1-1103「F13 侧栏为唯一集中入口」＋§6-1103 负向「无第二个待办聚合入口」；现仓无既有单列导航冲突 ✓。
- A01 固定落点：§6-810 位次＝重要区上端 A02 之后＋§6-1053 `IMPORTANT_ORDER`；与 B05 在途契约的关系＝只消费 B05 §2.6、不自造第二读面（§7-4），且 105/810/1043/1089 均标「依赖 @B05（在途）」、M3 排最后 ✓。本席按派单禁读他批方案，契约一致性核到现仓注释锚（`http/routes.js:104`、`waterfall/routes.js:10` 均载 similarity/round 随 M5）为止，未发现冲突路径。

### 4.3 通知生命周期 N01—N19 ✓
- 状态集与迁移：§2.3 阶段表（产生/已读/已解决/清理/复发/重启）＋§2.2 纯函数迁移面（applyCards/markVisibleRead/clearSolved/toggleGroup/unreadCardCount）。未读/已读由 readKeys 集合互斥表达，已解决由 solvedMarks 承载（已读≠已处理二者正交，义务规则本身即按标记语义定义，非互斥枚举）——与规则语义一致，不判缺。
- 各行为均有可运行断言：未读计数（§6-1055/1056）、可见即已读（§6-1055/1058）、可清（§6-1055 未解决拒绝＋已解决逐条/一键）、复发未读（§6-1057）、浮层不挤压图库（§6-1057 e2e 瀑布流尺寸断言）、同流滚动（§6-1059 e2e）✓。

### 4.4 负向规则缺席断言 ✓（附扫描面观察）
- 缺席/零词面/零调用形态齐（§6 前言＋各负向行）；`src/` 基线实测：音频五词面 0、技术日志浏览页 0、决定清单导出 0、本地缺失专用界面 0——断言当前均可成立。
- 扫描面限定：§6-34 显式「于 src/」为范式，其余词面断言未统一写明扫描面；且 §6-1059 的 sticky|fixed 在 src 现有 23 处命中（tag-cn.json 词典＋既有浮层样式）、裸词 F17 在 `src/web/artist-panel/RowStatus.vue:26` 现有 1 处注释命中——扫描面不写明即存在自伤路径 → **O-negscope（观察）**。

## 5 结构与纪律（派单 §2.4 ①—⑥）

1. **依赖顺序**：§5.1 逐项提供方＋提供批次 ✓；M3（依赖 @B05）排最后、B06/B02/B07 缺口只登记不排程 ✓；B05 在途消费项标待依赖 ✓。**例外：M 切分漏列 seq 1047 且 M1 计数（11）与所列 13 项不符 → E1 阻断（§7）。**
2. **单一职责**：§4 每文件一句职责逐条核过，无「还…还…顺手…」拼接（NotificationSidebar.vue 的枚举为同一宿主面构成项）；职责列与 §2 接口面一一对应 ✓。
3. **状态纪律**：§3 新增持有者逐项登记（store 新键、侧栏组件实例、repository 持久行）；豁免仅 `store.js`/`panel-stream.js`（现仓两文件在档，`panel-stream.js:6` handlers Map 与方案登记一致）；服务端聚合无模块级可变状态 ✓。**例外：visibleKeys 在 §3 组件行与 §2.2/§3 store 行两处登记为持有内容 → O-viskeys（观察）。**
4. **组合优先**：grep 全仓 `extends` ＝ **2 处**，均为既有（`src/server/library/rename-undo.js:6`、`tests/unit/web/exit-flow.test.js:51`）；方案零新增 extends，复用全为注入/事件/组合根装配 ✓。
5. **20 KB**：§4 红线段四文件实测与所列逐字一致（store.js 15633 B、main.js 4717 B、App.vue 4217 B、SearchCandidates.vue 5876 B）；预拆边界（侧栏条目渲染、徽标、模型已预拆）在方案阶段给出，超限即拆承诺在案 ✓。
6. **补丁套补丁与 `[选择]`**：A03/A04 决定动作复用 identity 既有端点（`identity/routes.js:30-55` 实锚）、诊断包注入既有导出本体（`diagnostics.js` 既有）不另起第二实现；现仓无 notifications 域与 NotificationSidebar（零第二套实现风险）；§7 十项 `[选择]` 均有理由＋备选；未标注事项核为义务直接推导（普通区 lastAt 降序←N09、端点/事件命名←既有同型）或既有已 PASS 架构复用 ✓。

## 6 观察清单（不阻断）

| 编号 | 内容 | 处置建议 |
|---|---|---|
| O-rec | 末行自指（32974/280）与整文件实测（33085 B/283 LF）不符；主控披露为中途登记值＋ACL 拒写。本轮以整文件 SHA `0d17a573…` 绑定，不判指纹 FAIL | 整改或施工前由执行席修正末行自指三值 |
| O-negscope | 词面 0 命中断言未统一标注扫描面（§6-31/39/1049/1059）；sticky|fixed 在 src 现有 23 处命中（`src/server/tag-cn.json` 词典词条＋`ArtistPanel.vue:513`/`FastScroll.vue:171`/`OtherSourcesPopover.vue:106` 既有浮层），裸词 F17 在 `RowStatus.vue:26` 现有 1 处注释命中 | 整改时统一写明「于 `src/`（或具名文件/样式块）」；§6-1059 限定侧栏组件样式块；§6-105 扫「F17 布局」词面而非裸 F17 |
| O-viskeys | 可见键集合持有者双登记：§3 侧栏组件行「IntersectionObserver 实例与可见键集合」 vs §2.2/§3 store 行 `notificationsUi.visibleKeys[]`（同一事实两处表示） | §3 组件行改为「IntersectionObserver 实例（产出写入 store.notificationsUi.visibleKeys）」，store 为唯一会话持有者 |
| O-31a | §6-31 脱敏注入断言仅枚举 Cookie/Token 形状；义务段另含 密码/敏感路径/其他凭据（`journal.redact` 已实现覆盖：`journal.js:24-32`） | 断言注入行补 密码/敏感路径 形状各一条 |
| O-pa | §5.1「A03＝identity/repository.js（pending_archive 账号读面）」——现无同名专用导出；既有承载为 `listAllAccounts`（`src/server/identity/repository.js:160`，含 status 字段）＋组合根过滤 | 依赖点写明具名函数与过滤位置，避免施工时误增第二读面 |
| O-1046ident | §6-1046「入口标识词面断言」未具名两侧标识 token（A03 集中对话框 vs A04 既有候选确认面） | 整改或施工前固定两词面（如 A03 对话框标识不得含 A04 候选确认词面、反之亦然） |

## 7 阻断清单

### E1 · §5.3 M 切分漏列 seq 1047（G22），M1 计数自证遗漏

- **方案行**：`artifacts/B08/plan.md:216`（M1 行）：seq 列表 `1052,1053,1048,1049,1050,1051,1054,1045,1046,1103（服务端半区）＋31,34,39（11）`；`:217`（M2）、`:218`（M3）均无 1047。
- **违反项**：seq 1047（G22）施工排期缺失；结构项 ①（M 切分完备性）。
- **可达反例**：施工按 §5.3 三张 M 表执行并逐 M 收口——1047 不在任何 M 的交付范围内，§6-1047 两条断言（unit A06→普通区；integration 提供方未注入→A06 零卡不 stub）无排期路径，第一段收口时 seq 1047 无证据归属 M。计数自证：M1 全 seq 口径 7（1052/1053/1048/1049/1050/1051/1054）＋3 负向（31/34/39）＝10 ≠ 标注（11）；仅当计入 1047 才等于 11——登记时漏抄一个 seq。
- **整改要求**：1047 补入 M1（zone-registry 登记与零卡断言属 M1 服务端域），计数标注与列表口径对齐，并复核三 M 并集＝24。

## 8 判定

- 首轮全量核验完成：seq 覆盖 24/24 有归属有断言、义务段 39/39 可追、深核四项与结构纪律②③④⑤⑥成立；**阻断 1（E1）**，观察 6（O-rec/O-negscope/O-viskeys/O-31a/O-pa/O-1046ident）。
- 按派单 §3 判定纪律：阻断已给方案行＋违反项＋可达反例；观察不凑数、不降级。整改后按链型进一审增量（本轮为首次全量，PASS 后进二审全量）。

B08_PLAN_FIRST_REVIEW_R1: FAIL/1
