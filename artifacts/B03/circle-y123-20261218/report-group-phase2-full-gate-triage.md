# 第二阶段全量门禁失败逐项独立分诊

状态：**已完成只读分诊（等待用户裁决 / Astra 明确授权；未整改、未验收通过）**

日期：2026-12-19
范围：单一 Group 只读分诊。只读产品、共享测试、原始规则、已有日志；仅写本报告与 `phase2-full-gate-triage/` 新证据。未修改产品/共享测试/配置，未提交，未递归派单，未派 Astra。

## 0. 结论摘要

本次对原始全量日志中的 44 个真实失败、3 个跳过、结构门禁三项异常及真实工作树空白做逐项只读分诊。分类允许并列，主分类统计见 §7。

- **真实缺陷候选 2 项**：`#20` 25-real-startup 在库扫描读取阻塞时身份发现未启动（符合“无关任务不得阻塞独立工作”的裁决方向，建议用户确认后授权 Astra 归因）；`#34` 801 截断图片完整性探测出现并发非确定性，截断 PNG 在并发 `sharp` 解码探测时多次被判 `completed`（已隔离复现，建议授权 Astra 定位并发解码边界）。
- **待用户裁决 4 项**：`#2–#5` 均落在 831 `pixiv.me` 用户短链规则冲突。集成测试期望识别并跟随，但既有单元测试明确断言 `pixiv.me` 用户名不作身份；代码 `input-resolve.js:329` 在进入重定向前先按作品短链门控返回 `uncertain`。不能仅凭失败标题判产品缺陷，需先裁定短链规则和适用边界。
- **旧裁决导致测试过时 9 项**：`#6/#36/#37` 835 显式关联属于人工绑定（`origin='manual'`）；`#12` 新账号首次全量任务；`#17` 点 5 进入 5 目录；`#26` quick_check 期间下载先接受待处理再自动执行；`#28` 待确认展示真实查证证据；`#33` G 固定 300ms 与共享端口独立限流；`#44` 已裁定先核动态地址仅指本机后修正静态白名单。
- **测试自身/旧夹具 17 项**：`#1/#10/#13/#15/#16/#18/#19/#21/#22/#23/#25/#27/#29/#30/#31/#32/#35`。其中 `#10/#25/#32` 是伪旧库夹具（历史结构问题），`#1` 是历史已知任务编号未更新，`#15/#16` 缺 `artist_folder` 夹具，`#23` 是“分类站”文案触发静态词面，`#35` 是监听正则少匹配 `);`；其余是旧弱夹具或旧读面/时序断言。
- **环境/隔离 12 项**：`#7/#8/#9/#11/#24` 缺隔离副本 `dist/web`；`#14/#38/#39/#40/#41/#42/#43` 受默认代理 `HTTP_PROXY=127.0.0.1:7897` 干扰，清代理隔离复跑对应测试 2/2、19/19、2/2、6/6 通过。
- **全局门禁修正**：原始日志为 **3981 tests / 3934 pass / 44 fail / 3 skipped**，旧报告“3922 pass”是误写；`stateHolders` 实际 **43** 非空；`seqMissing=124,125` 为历史索引缺口；`verify-readers` 唯一 ZERO_READER 是 `splitCandidate.denied` 返回字段（`routes.js` 只消费 `artistId`）；真实工作树 `git diff --check` 失败并含 `startup-samples.js:124`、`907-restart-force.test.mjs:35`、`启动R275.bat` 多处尾随空白；隔离副本提交后空 diff 报 PASS 为假 PASS。

当前不提交、不发布、不派 Astra；后续测试纠偏、夹具更新、环境复验、用户裁决和 Astra 整改均待主控汇总后按明确授权执行。

## 1. 实际门禁口径与旧报告差异

- 原始全量日志：`phase2-full-gate/logs/node-test-full-r2.log`，实际合计 **3981 tests / 3934 pass / 44 fail / 3 skipped**。
- 旧报告 `report-group-phase2-full-gate.md` 写成 3922 pass：与原始日志末行不一致，按原始日志为准。
- `verify-readers-copy.log`：`FAIL ZERO-READER hits=1`，唯一命中 `splitCandidate.denied (src/server/identity/split-candidate.js:177) src=0 tests=0`。
- `phase2-full-gate-contract.json`：实际 `stateHolders=43`；旧报告写“stateHolders 空”是报告误写，不是运行结果为空。
- 合同快照 `seqMissing=124,125`：历史/全局索引缺口，需与既有台账区分，不冒充本轮新增回归。
- 真实工作树 `git diff --check` 退出码 2，完整日志见 `phase2-full-gate-triage/git-diff-check-real-worktree.log`。实际空白项还包括 `tests/integration/b12/907-restart-force.test.mjs:35: trailing whitespace.`；`启动R275.bat` 第 14、33–55、62、83 行尾随空白。旧报告在隔离副本提交后对空 diff 报 PASS，属**假 PASS**，不能替代真实工作树检查。
- 原件核查、批计划/批表/历史过渡排期均 PASS；20 KB 扫描本轮只读复核 0 超限（`20kb-scan-current.log`；旧报告引用的 `20kb-scan-copy.log` 实际缺失）。
- 三跳过：`640 homepage and its static module respond while startup is reading an original`、`504 real X cookie through encrypted storage and native worker`、`r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`。

## 2. 分类口径

每项按以下维度判定，允许并列（如“测试自身 + 历史原有问题”）：

- **真实缺陷**：产品当前实现违反已确认用户裁决或有效规则，且有可执行证据。
- **旧裁决导致过时**：测试仍断言已被用户明确覆盖的旧规则。
- **测试自身**：断言、正则、夹具、桩或静态扫描与真实契约不一致。
- **环境/隔离**：缺构建物、代理/端口/隔离副本导致，非产品逻辑缺陷。
- **历史原有问题**：本轮整改前已存在，需与新增回归分开。
- **证据不足**：仅凭现有日志/只读代码不能定论，列出待最小复现或待裁决问题。

处理者建议：产品整改需用户对 Astra 的新明确授权；旧断言纠偏须后续获准测试范围的 Group 执行；环境项在合规隔离条件复验；历史问题按台账另行收口。本轮不修测试或产品。

## 3. 44 项逐项记录

> 编号固定为原始日志失败块顺序，后续不重排；详细证据与分类见 §4。

| # | 测试 / 位置 | 场景与目标 | 预期 / 实际 | 分类 | 建议处理者 | 状态 |
|---:|---|---|---|---|---|---|
| 1 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:159` | 1006/F-01 同画师同类型更新失败任务左右同一目标，旧行不可点 | 实际点击次数 `5`，期望 `2` | 测试自身；历史原有问题 | 后续获准测试范围 Group 纠偏；主控记账 | 已归因/待纠偏 |
| 2 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:69` | 831 短链 302→Pixiv 本地化主页按最终 URL 取 UID | 实际 `uncertain`，期望 `ok` | 待用户裁决（规则冲突；既有单元测试约束） | 用户裁定规则；按裁决决定测试或产品 | 已复现/待裁决 |
| 3 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:93` | 831 短链跨域到 Pixiv 终点接受 Pixiv host | 实际 `uncertain`，期望 `ok` | 待用户裁决（规则冲突；既有单元测试约束） | 用户裁定规则；按裁决决定测试或产品 | 已复现/待裁决 |
| 4 | `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:116` | 831 短链跳转环返回 unreachable 且候选空 | 实际 `uncertain`，期望 `unreachable` | 待用户裁决（规则冲突；既有单元测试约束） | 用户裁定规则；按裁决决定测试或产品 | 已复现/待裁决 |
| 5 | `tests/integration/b12/831-unknown-format-stays-unknown.test.mjs:61` | 831 网络异常 identify 返回 unreachable 而非 absent | 实际 `uncertain`，期望 `unreachable` | 待用户裁决（规则冲突；既有单元测试约束） | 用户裁定规则；按裁决决定测试或产品 | 原日志实测/待裁决 |
| 6 | `tests/integration/b12/835-short-link-work.test.mjs:27` | 835 /i/<PID> 302 到作品页后提取 PID 并关联作者 | 实际 `manual`，期望 `auto` | 旧裁决导致过时 | 后续获准测试范围 Group 纠偏；保留人工绑定断言 | 已归因/待纠偏 |
| 7 | `tests/integration/b12/888-preview-detail-rotates.test.mjs:8` | 888 详情旋转按钮累计 +90° | 等待 `waterfall-masonry` 30s 超时 | 环境/隔离（缺 `dist/web`） | 构建/实机验收后续在合规环境复验 | 已归因/未复现逻辑 |
| 8 | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8` | 913 预览跨图切换关闭后恢复瀑布流位置 | 等待 `waterfall-masonry` 30s 超时 | 环境/隔离（缺 `dist/web`） | 构建/实机验收后续在合规环境复验 | 已归因/未复现逻辑 |
| 9 | `tests/integration/b12/945-archive-confirmed-chrome.test.mjs:27` | 945 真实 Chrome 保留用户确认归档 | 等待 `panel-toggle` 超时；使用 `dist/web` | 环境/隔离（缺 `dist/web`） | 构建/实机验收后续在合规环境复验 | 已归因/未复现逻辑 |
| 10 | `tests/integration/backup/773-corrupt-recovery-mode.test.js:193` | 773 F06 旧版恢复替换主库前迁移并保留备份字节 | `restore_invalid` / `migration_incompatible` / `duplicate column name: scan_stamp` | 测试自身；历史原有问题（伪旧库） | 获准测试范围 Group 修真实历史结构夹具后复验 | 已归因/待纠偏 |
| 11 | `tests/integration/backup/781-cross-day-startup.test.mjs:47` | 781 受限堆跨日启动在备份发布前可访问 | 根页面 `404 !== 200`；`/api/health` 正常 | 环境/隔离（缺 `dist/web`） | 构建/实机验收后续在合规环境复验 | 已归因/未复现逻辑 |
| 12 | `tests/integration/crawl/1098-catalog-start.test.mjs:40` | 594/617/625 多页 Danbooru catalog 持久化与 rescan | 实际 `allTasks.length=2`，期望 `1` | 旧裁决导致过时 | 获准测试范围 Group 保留首次全量并修正断言 | 已归因/待纠偏 |
| 13 | `tests/integration/crawl/615-grill-yield.test.mjs:5` | 615 连续本地抓取任务间让出事件循环 | 实际事件约 `[1,1,'io',2,2,'io',3,3]`，期望 `[1,'io',2,3]` | 测试自身 | 获准测试范围 Group 保留真实让出断言、更新事件计数预期 | 已归因/待纠偏 |
| 14 | `tests/integration/download/1066-pixiv-unknown-size.test.js:24` | 1066 P 生产链无尺寸响应→stream=1 且带 Referer | 全量 `failed`，期望 `completed`；清代理 2/2 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 15 | `tests/integration/download/1066-response-bound-version-race.test.js:81` | 1066 选源响应晚于新版准入仍绑定新版任务 | `invalid_source_path`（`local-placement.js:29`） | 测试自身（缺 `artist_folder` 夹具） | 获准测试范围 Group 补 `upsertFolder` 等夹具 | 已复现/夹具归因 |
| 16 | `tests/integration/download/1066-response-bound-version-race.test.js:85` | 1066 响应指向旧原图时旧版在盘本地完成跳过 | 同上 `invalid_source_path` | 测试自身（缺 `artist_folder` 夹具） | 获准测试范围 Group 补夹具后复验 | 已复现/夹具归因 |
| 17 | `tests/integration/download/708-preview-overwrite.test.mjs:8` | 708/907 详情选档强制下载只覆盖服务端当前页原图 | 实际落 `画师甲/5/907_p0.jpg`，期望 `画师甲/2/907_p0.jpg` | 旧裁决导致过时 | 获准测试范围 Group 保留移动/去重/配套/回滚，改 5 目录预期 | 已归因/待纠偏 |
| 18 | `tests/integration/identity/1098-startup-pixiv-authorization.test.mjs:41` | 1098 startup 在 missing login 后本轮见恢复 Pixiv 权限 | 等待时 `candidates()` 实际 `[]`，期望 `['610']`；诊断显示最终自动确认 | 测试自身（旧读面/时序断言） | 获准测试范围 Group 按完整评审流程纠偏 | 已复现/测试归因 |
| 19 | `tests/integration/identity/1098-startup-pixiv-authorization.test.mjs:41` | 1098 startup 在无可用端口后本轮见恢复 Pixiv 权限 | 同 #18；诊断显示 `accounts=['610']`、两个作品请求完成 | 测试自身（旧读面/时序断言） | 获准测试范围 Group 按完整评审流程纠偏 | 已复现/测试归因 |
| 20 | `tests/integration/identity/25-real-startup.test.mjs:55` | 25 主入口经 Y 代理重检 159 个持久化画师含 #7 | 31s 超时，日志仅库扫描开始/失败/无关原档阻塞，无 discovery started | 真实缺陷候选；待用户裁决 | 用户裁决；明确授权后 Astra 整改，Group 定向验证 | 原日志实证/待裁决授权 |
| 21 | `tests/integration/identity/25-startup-profile-sync.test.mjs:10` | 25 启动先建表后扫描并单次对账实时待定行 | `app.candidates()` 实际 `[]`，期望 `['78']`；DB 已有 `Y/78 pending` | 测试自身（旧 `listPending` 断言/时序） | 获准测试范围 Group 保留 77 自动确认、78 待确认语义 | 已复现/测试归因 |
| 22 | `tests/integration/identity/25-startup-profile-sync.test.mjs:64` | 25 失败刷新不得凭旧记录自动确认、完成替换去旧链 | `0 !== 1`；诊断显示 DB 仍保留 `Y/66 pending` | 测试自身（旧 `listPending` 断言） | 获准测试范围 Group 保留旧记录不确认、替换去旧链语义 | 已复现/测试归因 |
| 23 | `tests/integration/identity/schema-negative.test.js:123` | 56 无固定代表作品/指定封面，列表与身份管理仍在 | 命中 `SearchCandidates.vue`，实际 `['src/web/artist-panel/SearchCandidates.vue']`，期望 `[]` | 测试自身（静态词面误报） | 获准测试范围 Group 登记该文案或调整扫描匹配 | 已归因/待纠偏 |
| 24 | `tests/integration/image/80-desktop-entry-jxl.test.mjs:71` | 80 桌面入口解码器可用时正常启动并返回可访问地址 | 根请求 `404 !== 200` | 环境/隔离（缺 `dist/web`） | 构建/实机验收后续在合规环境复验 | 已归因/未复现逻辑 |
| 25 | `tests/integration/import/789-readonly-prepare.test.js:12` | preparation 预览真实备份不改任一数据库 | `import_incompatible`（`plan.js:61`） | 测试自身；历史原有问题（伪旧库） | 获准测试范围 Group 修真实历史结构夹具后复验 | 已归因/待纠偏 |
| 26 | `tests/integration/library/640-fast-start.test.mjs:127` | 640 quick_check 待定时桌面可写、事件与分页封面可用 | 实际 `{"accepted":true,"created":false,"reason":"source_deferred"}`，期望 `created:true` | 旧裁决导致过时 | 获准测试范围 Group 验证 accepted/deferred 及后续自动执行，保留不冒充完成 | 已归因/待纠偏 |
| 27 | `tests/integration/notifications/1046-artist-display.test.mjs:10` | 1046 A04 卡片/弹窗/详情共用实时画师名 | `entryActionOf(undefined)`：旧弱夹具未产生 review-ready A04 | 测试自身（旧弱夹具/旧时序） | 获准测试范围 Group 改用完整查证证据夹具 | 已复现/测试归因 |
| 28 | `tests/integration/notifications/1046-binding-candidate-view.test.js:8` | B08-1046 候选详情只读返回待确认事实 | 实际 `evidence:[{kind:'catalog_tag',tag:'n1'}]`，期望 `[]` | 旧裁决导致过时 | 获准测试范围 Group 保留真实证据展示断言 | 已复现/待纠偏 |
| 29 | `tests/integration/notifications/1046-notification-run-history.test.js:11` | B08-1046/1047 同侧栏、重连保留历史、重启按活动待办重建 | 实际 `[['A06:all',true]]`，期望含 `['A04:1',true]` | 测试自身（旧弱夹具/旧时序） | 获准测试范围 Group 用完整查证数据重测 | 已复现/测试归因 |
| 30 | `tests/integration/notifications/25-candidate-preview.test.mjs:19` | 1046 A04 通知打开详情显示匹配文件夹名与站点标签过滤 | `entryActionOf(undefined)` | 测试自身（旧弱夹具/旧时序） | 获准测试范围 Group 改用完整查证证据夹具 | 已复现/测试归因 |
| 31 | `tests/integration/notifications/25-candidate-preview.test.mjs:107` | 25 A04 feed 携带紧凑候选预览且不带 evidence 负载 | `entryActionOf(undefined)`；后续负例未执行 | 测试自身（旧弱夹具/旧时序） | 获准测试范围 Group 改用完整查证证据夹具并保留负例 | 已复现/测试归因 |
| 32 | `tests/integration/platform/1098-unified-ports.test.mjs:88` | 1098 v41 升级保留密封凭据和自定义端口 | `duplicate column name: scan_stamp`（`db.js:105`） | 测试自身；历史原有问题（伪旧库） | 获准测试范围 Group 修真实历史结构夹具后复验 | 已归因/待纠偏 |
| 33 | `tests/integration/platform/239-site-isolation.test.mjs:30` | 821 共享 7897 的 R34 与 G 分别计槽和冷却 | 实际仅 `[['G',7897]]`，期望第二次 G 启动 | 旧裁决导致过时 | 获准测试范围 Group 保留独立队列及 G 300ms，修正时序 | 已归因/待纠偏 |
| 34 | `tests/integration/restore/801-pending-terminal-no-retry.test.js:12` | 801 待确认不重试；720 尺寸不符/截断按失败重试 | 截断任务实际 `completed`，期望 `failed`；多次独立运行间歇失败 | 真实缺陷候选；证据不足（根因待归因） | 用户裁决；明确授权后 Astra 归因整改，Group 定向验证 | 已复现/待裁决授权 |
| 35 | `tests/unit/b11/44-localhost-only.test.mjs:11` | B11-seq44 仅回环监听且无手机只读入口 | 静态正则未匹配，实际 `false`，期望 `true` | 测试自身（正则错误） | 获准测试范围 Group 修正则，保留回环监听负例 | 已归因/待纠偏 |
| 36 | `tests/unit/b12/835-homepage-evidence.test.mjs:69` | 835 真实 Pixiv 主页四种形态无测试响应头仍强证据直接关联 | 实际 `manual`，期望 `auto` | 旧裁决导致过时 | 获准测试范围 Group 更新显式关联 origin 预期 | 已归因/待纠偏 |
| 37 | `tests/unit/b12/835-input-kinds.test.mjs:46` | 835 同一画师多种等价输入重复提交只落一条自动绑定 | 实际 `manual`，期望 `auto` | 旧裁决导致过时 | 获准测试范围 Group 保留幂等/一条绑定断言，更新 origin | 已归因/待纠偏 |
| 38 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs:410` | 946⑤ 默认生产配置经 main.js 请求真实 Pixiv 主页并恢复 | 实际 `{checked:1,restored:0}`，期望 `restored:1`；清代理 19/19 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 39 | `tests/unit/download/1066-stream-no-content-length.test.js:28` | 1066 无 Content-Length 分块响应按实际字节接收 | 全量 `download_connection`；清代理 2/2 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 40 | `tests/unit/download/1066-stream-no-content-length.test.js:37` | 1066 声明字节与实际不符仍失败 | 全量 `download_http_404`；清代理 2/2 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 41 | `tests/unit/download/1066-streaming-transfer.test.js:34` | 1066 取件逐块交付不整份进内存 | 全量 `download_http_404`；清代理 6/6 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 42 | `tests/unit/download/1066-streaming-transfer.test.js:45` | 1066 块间停滞按 idle 时限失败并可区分总超时 | 全量 `download_http_404`；清代理 6/6 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 43 | `tests/unit/download/1066-streaming-transfer.test.js:57` | 1066 实际字节与 Content-Length 不符即失败不落半份 | 全量 `download_http_404`；清代理 6/6 通过 | 环境/隔离（代理干扰） | 清代理复验证据保留；后续全量门禁核对 | 已复现/环境归因 |
| 44 | `tests/unit/platform/egress-whitelist.test.js:79` | 裁定三 前端无绝对外部 URL，fetch/EventSource 仅同源 /api 相对路径 | `cover-api.js` fetch 数实际 `3`，期望 `2` | 旧裁决导致过时（已允许纠偏静态检查） | 已验证 `hdUrlOf` 仅同源相对路径；获准测试范围 Group 修静态白名单并保留外网负例 | 已核证/待纠偏 |

## 4. 逐项详细记录

> 编号与 §3 表格一致；证据文件位于 `phase2-full-gate-triage/`。

### #1 1006/F-01 失败任务入口计数

- **测试场景与目标**：验证同画师同类型更新失败任务的左右入口指向同一当前目标，旧失败行不再提供操作。
- **预期/实际**：日志 `node-test-full-r2.log:5214-5227` 显示实际 `5`，期望 `2`；断言在测试第 186 行。
- **裁决与代码位置**：台账 `pending-user-requirements-20261219.md:159` 已明确本项为历史已知测试问题：测试取第一次重扫任务 ID，未按重试后新任务更新。
- **证据**：`failure-blocks-r2.md` 块 `1006/F-01 同画师同类型更新的失败任务：左右同一目标，旧行不再可点`；原始日志第 5213-5228 行。
- **分类与处理**：测试自身，并列历史原有问题。保留最新错误合并、入口断言和旧行折叠语义，后续由获准测试范围 Group 纠偏；本轮不改测试。

### #2 831 `pixiv.me` 本地化主页短链

- **测试场景与目标**：短链 302 到 Pixiv 本地化主页后，按最终 URL 提取 UID 并产出 `ok`。
- **预期/实际**：日志 `node-test-full-r2.log:5230-5245` 实际 `uncertain`，期望 `ok`；隔离清代理复跑仍 `uncertain`（`repro-831-clear-proxy.log`）。诊断显示网络与解析本身成功：`httpGet {ok:true,status:200,finalUrl:'https://www.pixiv.net/en/users/18026',wrongEndpoint:true,redirectedOffDomain:true}`、`fetchUser {ok:true,outcome:'ok',user:{uid:'18026',name:'sample'}}`，随后 `resolve {outcome:'uncertain',candidates:[]}`。
- **裁决与代码位置**：`src/server/identity/input-resolve.js:321-331` 在非主页、非已知作品/标签链接时执行 `if (!pixivShortLinkOf(url.href)) return UNCERTAIN;`；`src/server/platform/source-url.js:277-282` 的 `pixivShortLinkOf` 只识别 `/i/<pid>` 作品短链。而 `tests/unit/b12/831-pixiv-user-url-formats.test.mjs:48` 明确断言 `parseHomepageUrl('https://pixiv.me/ykkb', BASE) === null`。
- **证据**：`repro-831-clear-proxy.log`、`diag-831.mjs` / `diag-831.log`。
- **分类与处理**：待用户裁决（规则冲突；既有单元测试约束）。历史归属未单独证实。不能只凭失败标题判产品缺陷；需用户先明确 `pixiv.me` 用户短链是否纳入身份识别、跨域 Pixiv 终点是否接受，再决定测试预期或产品边界。

### #3 831 短链跨域到 Pixiv 终点

- **测试场景与目标**：短链跨域到 Pixiv 终点时，只要终点 host 是 Pixiv 即接受，不要求与 `baseUrl` 同源。
- **预期/实际**：日志 `node-test-full-r2.log:5248-5264` 实际 `uncertain`，期望 `ok`；隔离复跑同 #2。
- **裁决与代码位置**：与 #2 同一早期门控，未进入 `resolveHomepage` 的最终 URL 校验；`baseUrl=OTHER` 下是否接受 `pixiv.me`→Pixiv 终点无明确覆盖裁决。
- **证据**：`repro-831-clear-proxy.log`、`diag-831.log`。
- **分类与处理**：待用户裁决（规则冲突；既有单元测试约束）。历史归属未单独证实。与 #2/#4/#5 建议统一裁决，避免只改单条测试造成规则分叉。

### #4 831 短链跳转环

- **测试场景与目标**：短链跳转环如实返回 `unreachable`，候选为空。
- **预期/实际**：日志 `node-test-full-r2.log:5266-5285` 实际 `uncertain`，期望 `unreachable`。
- **裁决与代码位置**：与 #2 同根因：`pixivShortLinkOf` 不识别用户短链，提前返回 `uncertain`，重定向环/失败分类未执行。
- **证据**：`repro-831-clear-proxy.log`、`diag-831.log`。
- **分类与处理**：待用户裁决（规则冲突；既有单元测试约束）。历史归属未单独证实。若用户裁定用户短链不作为身份来源，则本项与 #2/#3 预期可能反向调整。

### #5 831 网络异常保留未知

- **测试场景与目标**：输入 `http://127.0.0.1:1/users/18026`，网络异常时应返回 `unreachable` 而非缺失/未知。
- **预期/实际**：日志 `node-test-full-r2.log:5287-5305` 实际 `uncertain`，期望 `unreachable`。本轮未单独隔离复跑该文件，依据原始日志与同一入口静态代码定位。
- **裁决与代码位置**：`input-resolve.js:329` 提前返回，未执行 `fetchGet`；该输入也不属于已知作品短链。
- **证据**：原始日志第 5287-5305 行；`input-resolve.js:329`。
- **分类与处理**：待用户裁决（规则冲突；既有单元测试约束）。历史归属未单独证实。若用户仅解决 `pixiv.me` 短链，还需核对本项网络异常分类是否随新入口规则恢复。

### #6 835 `/i/<PID>` 作品短链自动关联

- **测试场景与目标**：`/i/<PID>` 302 到 `/en/artworks/<PID>` 后提取 PID 并直接关联作者。
- **预期/实际**：日志 `node-test-full-r2.log:5308-5325` 实际 `manual`，期望 `auto`；隔离复跑仍 `manual`。
- **裁决与代码位置**：用户已在台账明确“用户主动将经可靠核实的新账号关联到已有画师，视为人工绑定并受保护”（`pending-user-requirements-20261219.md:119`）。`src/server/identity/identify.js:22-26` 在显式 `artistId`/`createArtist` 条件满足时走 `importSelected`；`src/server/identity/link-import.js:41` 写 `origin:'manual'`。
- **证据**：原始日志 `node-test-full-r2.log:5308-5324`；隔离复跑 `repro-835-auto-manual.log`（7 例：5 通过、2 失败，失败即本项与 #37 的 `manual !== auto`）；`identify.js:22-26`、`link-import.js:41`。
- **分类与处理**：旧裁决导致过时。应保留人工绑定与保护断言，后续获准测试范围 Group 将本项预期更新为 `manual`，并核验强证据仍进入待确认/关联路径。

### #7 888 详情旋转

- **测试场景与目标**：详情旋转按钮累计 +90°，旋转模型不受渲染重入影响。
- **预期/实际**：日志 `node-test-full-r2.log:5326-5336` 等待 `waterfall-masonry` 30s 超时，未取得旋转结果。
- **裁决与代码位置**：隔离副本缺少 `dist/web`，前端页面资源不可得；测试未触达旋转业务逻辑。
- **证据**：`failure-blocks-r2.md` 块 `888 详情页旋转按钮令可见图像顺时针 +90°（两次累计到 180°）`。
- **分类与处理**：环境/隔离。不能作为产品缺陷证据；待共享/隔离环境具备 `dist/web` 后复验。

### #8 913 预览跨图导航位置

- **测试场景与目标**：预览跨图切换关闭后恢复瀑布流位置。
- **预期/实际**：日志 `node-test-full-r2.log:5337-5347` 等待 `waterfall-masonry` 30s 超时。
- **裁决与代码位置**：同 #7，缺构建物导致页面等待，未进入位置恢复断言。
- **证据**：`failure-blocks-r2.md` 块 `913 预览跨图切换后关闭，仍回到瀑布流原滚动位置`。
- **分类与处理**：环境/隔离。待合规环境构建后复验。

### #9 945 真实 Chrome 归档确认

- **测试场景与目标**：真实 Chrome 下保留用户确认归档。
- **预期/实际**：日志 `node-test-full-r2.log:5348-5358` 等待 `panel-toggle` 超时。
- **裁决与代码位置**：`tests/integration/b12/945-archive-confirmed-chrome.test.mjs:63` 使用 `staticRoot: path.resolve('dist/web')`，隔离副本缺 `dist/web`。
- **证据**：`failure-blocks-r2.md` 块 `945-archive-confirmed real Chrome review preserves user-confirmed archive`。
- **分类与处理**：环境/隔离。待构建或实机环境复验。

### #10 773 旧版恢复

- **测试场景与目标**：F06 兼容旧版恢复在替换主库前完成迁移，并保留原备份字节。
- **预期/实际**：日志 `node-test-full-r2.log:5359-5374` 出现 `restore_invalid`、`migration_incompatible`、`duplicate column name: scan_stamp`。
- **裁决与代码位置**：用户 26–28 已裁定使用实际旧版本结构，不能把删列的伪旧库当产品 bug（`pending-user-requirements-20261219.md:84,159`）。历史结构缺 `050_local_file_stamp.sql` 的 `scan_stamp`、`051_post_family.sql` 等迁移列。
- **证据**：`failure-blocks-r2.md` 块 `773 F06 兼容旧版恢复在替换主库前完成迁移，保留原备份字节`。
- **分类与处理**：测试自身；并列历史原有问题（伪旧库夹具）。后续获准测试范围 Group 用真实历史迁移结构生成隔离旧库后复验，保留备份字节和迁移语义。

### #11 781 受限堆跨日启动

- **测试场景与目标**：受限堆跨日启动在备份发布前根页面可访问、日备完整。
- **预期/实际**：日志 `node-test-full-r2.log:5375-5392` 根页面 `404 !== 200`，`/api/health` 正常。
- **裁决与代码位置**：隔离副本缺 `dist/web`，静态根资源不可得；服务生命周期本身未显示数据库错误。既有归档 `report-group-phase5-reliability-baseline-archive.md:208-215` 也记录 781 首次 404 是隔离副本缺 `dist`，`npm run build` 后复跑 2/2 通过。
- **证据**：`failure-blocks-r2.md` 块 `781 受限堆跨日启动在备份发布前可访问，日备完整`；`report-group-phase5-reliability-baseline-archive.md:208-215`。
- **分类与处理**：环境/隔离。待合规环境构建后复验。

### #12 594/617/625 catalog 首次全量与 rescan

- **测试场景与目标**：多页 Danbooru catalog 持久化、首次任务完成与显式 rescan 合并语义。
- **预期/实际**：日志 `node-test-full-r2.log:5393-5410`，测试第 101 行实际 `after.allTasks.length=2`，期望 `1`。
- **裁决与代码位置**：用户已裁决已有画师新增可靠核实新站点账号时立即启动该账号首次全量（`pending-user-requirements-20261219.md:118`）；因此“可靠新账号首次全量任务 + 显式 rescan 任务”为两个实际任务，不是产品丢 seq。
- **证据**：`failure-blocks-r2.md` 块 `594/617/625 source binding and production rescan persist a multi-page Danbooru catalog`。
- **分类与处理**：旧裁决导致过时。后续获准测试范围 Group 应保留“首次全量任务存在且完成位正确”“显式 rescan 追加任务”断言，修旧“只能 1 条”预期。

### #13 615 连续抓取事件让出

- **测试场景与目标**：连续本地抓取任务之间让出事件循环，避免独占主线程。
- **预期/实际**：日志 `node-test-full-r2.log:5411-5440`，实际事件序列约 `[1,1,'io',2,2,'io',3,3]`，期望 `[1,'io',2,3]`。
- **裁决与代码位置**：产品多次调用 `accountsOf` 并确实调用事件循环让步机制；旧断言要求严格单次调用序列，不代表没有让出。
- **证据**：`failure-blocks-r2.md` 块 `615 连续本地抓取也须在任务之间让出事件循环供 HTTP 读请求运行`。
- **分类与处理**：测试自身。后续获准测试范围 Group 保留真实让出与循环推进断言，用多次调用/多次让步的记录更新预期。

### #14 1066 Pixiv 无尺寸响应

- **测试场景与目标**：P 生产链无尺寸响应时使用流式取件、stream=1，并携带 Pixiv Referer。
- **预期/实际**：全量日志 `node-test-full-r2.log:5441-5459` 任务 `failed`，期望 `completed`；清代理后 `repro-tests_integration_download_1066-pixiv-unknown-size.test.js.log` 显示 2/2 通过。
- **裁决与代码位置**：全量环境默认 `HTTP_PROXY=127.0.0.1:7897` 导致本地/外部地址请求异常；不是无尺寸响应流式逻辑或 Referer 逻辑失败。
- **证据**：`repro-tests_integration_download_1066-pixiv-unknown-size.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。清代理复跑证据保留，后续全量门禁应在无代理干扰环境或受控代理下执行。

### #15 1066 响应晚于新版准入（新尺寸）

- **测试场景与目标**：选源响应晚于新版准入时，响应携带的新尺寸仍绑定新版任务。
- **预期/实际**：全量与清代理复跑均 `invalid_source_path`（`repro-tests_integration_download_1066-response-bound-version-race.test.js.log`），错误位置 `src/server/download/local-placement.js:29`。
- **裁决与代码位置**：`local-placement.js:26` 检查 `library.repo.getFolder(file.artist_id)?.rel_path !== parts[0]`；测试夹具插入 artist 但未插入 `artist_folder`。对照 `tests/integration/b12/907-restart-force.test.mjs:34-35` 明确调用 `upsertFolder`，说明夹具缺失。
- **证据**：`repro-tests_integration_download_1066-response-bound-version-race.test.js.log`。
- **分类与处理**：测试自身（缺 `artist_folder` 夹具）。后续获准测试范围 Group 补夹具后复验，保留响应绑定版本语义。

### #16 1066 响应指向旧原图（旧版本地跳过）

- **测试场景与目标**：响应仍指向旧原图时，旧版已在盘则按本地完成跳过。
- **预期/实际**：同 #15，`invalid_source_path`；清代理后仍复现，排除代理干扰。
- **裁决与代码位置**：同 `local-placement.js:26-29`，夹具缺文件夹归属记录，产品进入冲突保护。
- **证据**：`repro-tests_integration_download_1066-response-bound-version-race.test.js.log`。
- **分类与处理**：测试自身（缺夹具）。补 `artist_folder`/`upsertFolder` 后验证旧版在盘跳过。

### #17 708/907 详情选档覆盖目录

- **测试场景与目标**：详情页选择档位下载，移动/覆盖语义正确，不留重复图。
- **预期/实际**：日志 `node-test-full-r2.log:5486-5505`，实际落 `画师甲/5/907_p0.jpg`，期望 `画师甲/2/907_p0.jpg`。
- **裁决与代码位置**：用户明确详情直接下载覆盖已有图，点 2/3/4/5 移动至对应数字子目录且只留一份（`pending-user-requirements-20261219.md:134`）；测试仍按旧“覆盖 2 目录”断言。
- **证据**：`failure-blocks-r2.md` 块 `708/907 详情选档强制下载只覆盖服务端当前页原图，忽略客户端路径`。
- **分类与处理**：旧裁决导致过时。保留移动、去重、配套文件、失败回滚断言，后续 Group 改 5 目录预期。

### #18 1098 missing login 后本轮恢复 Pixiv 权限

- **测试场景与目标**：startup 因 missing login 失败后，在同一轮重试内恢复 Pixiv 权限并完成作品发现。
- **预期/实际**：日志 `node-test-full-r2.log:5506-5532`，等待时 `candidates()` 实际 `[]`，期望 `['610']`。
- **裁决与代码位置**：隔离诊断 `repro-1098-startup-auth.log` / `repro-1098-startup-auth-diag.log` 显示：等待时 `local_work_candidate` 行已 pending，`requests` 只有 `/ajax/illust/62`；最终 `accounts=['610']`，请求两个作品并确认。`candidate-reads.js:32-46` 的 `listPending` 要求 `binding_review_ready` 事件且不 only participation，等待期间该事件尚未写入，因此旧断言读到空。
- **证据**：`repro-1098-startup-auth.log`、`repro-1098-startup-auth-diag.log`、`diag-1098b.mjs`。
- **分类与处理**：测试自身（旧读面/时序断言）。授权恢复、重试请求和最终确认均真实完成；后续 Group 应按完整评审流程或 DB pending 事实断言，不误判为产品缺陷。

### #19 1098 无可用端口后本轮恢复 Pixiv 权限

- **测试场景与目标**：startup 因无可用端口失败后，在同一轮重试内恢复 Pixiv 权限。
- **预期/实际**：日志 `node-test-full-r2.log:5534-5560`，同 #18，实际 `[]`，期望 `['610']`。
- **裁决与代码位置**：诊断证据同 #18：`accountUid:'unqualified'` 首次失败后切换 fixture，等待时 DB 已有 pending 610，最终确认并发出 `/ajax/illust/61`、`/ajax/illust/62` 两个作品请求。
- **证据**：`repro-1098-startup-auth.log`、`repro-1098-startup-auth-diag.log`。
- **分类与处理**：测试自身（旧读面/时序断言）。保留“失败原因后恢复、不混用账号、最终发现作品”断言，后续 Group 纠偏等待读面。

### #20 25-real-startup stalled

- **测试场景与目标**：主入口经 Y 代理重检 159 个持久化画师，含 #7，启动身份发现应开始。
- **预期/实际**：日志 `node-test-full-r2.log:5562-5580` 31,253ms 超时。实际仅 `R275 访问地址...`、`library startup scan started`、`artist profile refresh failed D 1 no_eligible_port`、`unrelated original blocked`，未出现 `startup identity discovery started pending=159`。
- **裁决与代码位置**：`src/server/wiring/startup-jobs.js:46-71` 先调用 `library.verifyAtStartup(onIndexed)`；`src/server/library/routes.js:36-59` 等扫描和 presence 完成后才调用 `onIndexed`；`onIndexed` 才执行 `directArtists` / `discover`；`src/server/identity/startup-discovery.js:214-216` 因此未打印 discovery started。该链路说明无关库文件读取阻塞会挡住身份发现启动，与用户“不得因无关任务/扫描阻塞独立工作”的方向不符。
- **证据**：`failure-blocks-r2.md` 块 `25 main rechecks 159 persisted artists including #7 over Y proxy: stalled`；原始日志第 5562-5580 行。
- **分类与处理**：真实缺陷候选；需用户裁决。建议主控汇报客观证据，用户明确授权后由 Astra 归因整改，Group 定向验证。本轮不判最终缺陷定论。

### #21 25-startup-profile-sync 第一例

- **测试场景与目标**：启动先建表后扫描，并单次对账实时待定行，核验待确认候选。
- **预期/实际**：日志 `node-test-full-r2.log:5582-5600` 实际 `app.candidates()=[]`，期望 `['78']`；隔离诊断 `repro-25-startup-profile-sync.log` / `repro-25-startup-profile-diag.log` 仍复现。
- **裁决与代码位置**：诊断 DB 实际为 `Y/77 confirmed`、`Y/78 pending`。`src/server/identity/candidate-reads.js:32-46` 的 `listPending` 要求 `binding_review_ready` 事件；弱证据未完成 review-ready 条件，因此读面为空，不是自动确认逻辑错误。
- **证据**：`repro-25-startup-profile-sync.log`、`repro-25-startup-profile-diag.log`、`diag-25-profile.mjs`。
- **分类与处理**：测试自身（旧 `listPending` 断言/时序）。修测试时应检查 DB pending 或完整 review 流程，保留“77 自动确认、78 留待确认”语义。

### #22 25-startup-profile-sync 第二例

- **测试场景与目标**：失败刷新不得凭旧记录自动确认；完成替换应去旧链。
- **预期/实际**：日志 `node-test-full-r2.log:5603-5619` 实际 `0 !== 1`；诊断显示失败刷新后 DB 仍保留 `Y/66 pending`。
- **裁决与代码位置**：与 #21 同一 `listPending` 读面；`app.candidates()` 为 0 是因为没有 review-ready 事件，但 DB pending 事实符合“失败刷新不得自动确认/保留 pending”的裁决方向。
- **证据**：`repro-25-startup-profile-diag.log`、`diag-25-profile.mjs`。
- **分类与处理**：测试自身（旧 `listPending` 断言）。后续 Group 应直接核 DB pending/旧记录，并保留完成替换去旧链断言。

### #23 56 schema-negative 静态词面

- **测试场景与目标**：无画师固定代表作品/指定封面；列表和身份管理仍可用，不复用分类/重点/收藏。
- **预期/实际**：日志 `node-test-full-r2.log:5621-5644`，实际 `['src/web/artist-panel/SearchCandidates.vue']`，期望 `[]`。
- **裁决与代码位置**：`SearchCandidates.vue:27` 文案为“同一画师每个分类站只能绑定一个账号，请分别新建或调整勾选”，其中“分类”触发测试第 152 行 `/category|featured|favorite|分类|重点标记|单图收藏/i`。该文件不含 `cover/representative` 命中，工作树与门禁快照哈希一致。
- **证据**：`failure-blocks-r2.md` 块 `56无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏`。
- **分类与处理**：测试自身（静态扫描词面误报）。不是产品功能违规；后续 Group 登记该文案豁免或细化扫描规则，保留无固定代表作品/指定封面的业务断言。

### #24 80 桌面 JXL 入口

- **测试场景与目标**：解码器可用时桌面入口进入正常运行态并返回可访问地址。
- **预期/实际**：日志 `node-test-full-r2.log:5646-5662`，根请求 `404 !== 200`。
- **裁决与代码位置**：隔离副本缺 `dist/web`，未触达 JXL 解码器可用性判断。
- **证据**：`failure-blocks-r2.md` 块 `80 桌面入口在解码器可用时进入正常运行态并返回可访问地址`。
- **分类与处理**：环境/隔离。待合规构建环境复验。

### #25 789 备份只读预览

- **测试场景与目标**：preparation 预览真实备份，不改任一数据库。
- **预期/实际**：日志 `node-test-full-r2.log:5664-5675`，`import_incompatible`，错误位置 `src/server/import/plan.js:61`。
- **裁决与代码位置**：用户 26–28 已裁定使用真实旧版本结构（`pending-user-requirements-20261219.md:84,159`）；夹具按新版删列，缺真实历史迁移列，导致兼容性预检失败。
- **证据**：`failure-blocks-r2.md` 块 `preparation previews a real backup without modifying either database`。
- **分类与处理**：测试自身；并列历史原有问题（伪旧库夹具）。后续 Group 用真实历史迁移结构生成隔离旧库后复验，保留只读预览语义。

### #26 640 quick_check 待定时下载

- **测试场景与目标**：数据库完整性检查待定时桌面可写、事件与分页封面可用，下载应立即接受。
- **预期/实际**：日志 `node-test-full-r2.log:5677-5694`，实际 `{"accepted":true,"created":false,"reason":"source_deferred"}`，旧断言要求 `created:true`。
- **裁决与代码位置**：用户已裁决“数据库完整性检查期间点击下载，立即接受并展示待处理任务，检查通过且归属确定后自动执行；检查失败明确提示，不将暂缓冒充完成”（`pending-user-requirements-20261219.md:34`）。`src/server/download/service.js:247` 调用 `deferred.hold`；`src/server/download/deferred-request.js:4` 的 `RETRY_DELAY_MS=3000`，`:55-58` 的 `hold()` 返回 `{accepted:true, created:false, reason:'source_deferred'}`；`service.js:309` 的 `retryDeferred` 按定时器自动重试。
- **证据**：`failure-blocks-r2.md` 块 `640 desktop serves writes, events and paged covers while quick_check is pending`。
- **分类与处理**：旧裁决导致过时。后续 Group 验证 accepted、deferred 状态、后续自动执行及失败提示，不要求立即 `created:true`，保留不冒充完成断言。

### #27 1046 A04 画师显示

- **测试场景与目标**：A04 卡片、弹窗预览和详情共用实时画师名，候选账号不能冒充目标。
- **预期/实际**：日志 `node-test-full-r2.log:5695-5702`，`entryActionOf(undefined)` 抛出 `Cannot read properties of undefined (reading 'target')`；隔离复跑 12 例 5 fail/7 pass。
- **裁决与代码位置**：新裁决要求完整查证后再通知并展示真实证据（`pending-user-requirements-20261219.md:119`）。测试旧弱夹具 `autoAssociate(... displayName:'待确认')` 未产生 review-ready A04 卡片，所以入口动作读取为空。
- **证据**：`repro-notifications-1046-25.log`。
- **分类与处理**：测试自身（旧弱夹具/旧时序）。保留显示名、候选不冒充目标断言，改用完整证据夹具。

### #28 B08-1046 候选详情证据

- **测试场景与目标**：候选详情只读返回待确认事实，不合并、不改身份。
- **预期/实际**：日志 `node-test-full-r2.log:5703-5735`，实际 `evidence:[{kind:'catalog_tag',tag:'n1'}]`，旧期望 `evidence:[]`。
- **裁决与代码位置**：用户明确“待确认界面展示真实查证证据”（`pending-user-requirements-20261219.md:119`），空 evidence 预期与裁决冲突。
- **证据**：`repro-notifications-1046-25.log`。
- **分类与处理**：旧裁决导致过时。后续 Group 保留只读、不合并、不改身份断言，改为验证真实证据结构。

### #29 B08-1046/1047 通知运行历史

- **测试场景与目标**：同侧栏、同代际重连保留历史、重启后按活动待办重建。
- **预期/实际**：日志 `node-test-full-r2.log:5736-5763`，实际 `[['A06:all',true]]`，期望含 `['A04:1',true]`。
- **裁决与代码位置**：与 #27 同因，弱证据不再立即产生 A04 通知；历史通知与重连重建逻辑本身未因该断言失败而证明失效。
- **证据**：`repro-notifications-1046-25.log`。
- **分类与处理**：测试自身（旧弱夹具/旧时序）。后续 Group 用完整查证数据重测，保留历史通知和重连重建断言。

### #30 1046 A04 候选预览打开详情

- **测试场景与目标**：从 A04 通知打开详情显示匹配文件夹名，并保留站点标签过滤规则。
- **预期/实际**：日志 `node-test-full-r2.log:5764-5772`，`entryActionOf(undefined)` 抛出 `Cannot read properties of undefined (reading 'solved')`。原测试 `25-candidate-preview.test.mjs:19-33` 的有效断言仍应保留：详情 `evidence` 只展示 `folder_name`（过滤 `catalog_tag`/`site_tag`），弹窗文本显示“本地文件夹名匹配：画集_春”，且 repo 内原始证据不被改写。
- **裁决与代码位置**：同 #27；旧弱夹具无 review-ready A04 卡片，未构造可打开的入口动作。
- **证据**：`repro-notifications-1046-25.log`。
- **分类与处理**：测试自身（旧弱夹具/旧时序）。后续 Group 改用完整查证证据夹具，保留匹配文件夹名与标签过滤断言。

### #31 25 A04 feed 紧凑预览

- **测试场景与目标**：A04 feed 携带紧凑候选预览且不带 evidence 负载。
- **预期/实际**：日志 `node-test-full-r2.log:5773-5781`，`entryActionOf(undefined)` 抛出 `Cannot read properties of undefined (reading 'solved')`；后续“无 evidence payload”负例未实际执行。原测试 `25-candidate-preview.test.mjs:107-114` 对预览体积的有效断言是：`preview` 精确等于 `{artistId, artistName, platform, accountUid, displayName}`，不携带 evidence 负载。
- **裁决与代码位置**：同 #27/#30，旧弱夹具未产生 review-ready A04，导致前置入口为空。新裁决要求展示真实证据，但 feed 紧凑预览本身的负例仍有效。
- **证据**：`repro-notifications-1046-25.log`。
- **分类与处理**：测试自身（旧弱夹具/旧时序）。后续 Group 用完整查证数据构造 A04，并保留 feed 不含 evidence 负载的负例。

### #32 1098 v41 升级

- **测试场景与目标**：v41 升级保留密封凭据和已有自定义端口，字节不变。
- **预期/实际**：日志 `node-test-full-r2.log:5782-5798`，`duplicate column name: scan_stamp`，抛错于 `src/server/db.js:105`。
- **裁决与代码位置**：同 #10/#25，旧夹具用新版删列伪造旧库，缺 `050_local_file_stamp.sql` / `051_post_family.sql` 对应真实历史结构（`pending-user-requirements-20261219.md:84,159`）。
- **证据**：`failure-blocks-r2.md` 块 `1098 v41 upgrade preserves sealed credentials and existing custom ports byte for byte`。
- **分类与处理**：测试自身；并列历史原有问题（伪旧库夹具）。后续 Group 用真实历史迁移结构生成隔离旧库，保留凭据/端口字节与升级语义。

### #33 239 共享 7897 的 R34 与 G

- **测试场景与目标**：共享 7897 端口的 R34 与 G 分别计槽和冷却，不互相阻塞。
- **预期/实际**：日志 `node-test-full-r2.log:5800-5825`，实际仅 `[['G',7897]]`，期望第二次 G 启动；本轮未单独隔离复跑，台账第 170 行已记录旧测试按 100ms 期待而固定规则为 300ms。
- **裁决与代码位置**：用户裁定不同站点共享端口独立限流、互不阻塞（`pending-user-requirements-20261219.md:84,170`）；固定规则 G 冷却/节拍为 300ms，旧测试仍按 100ms tick 期望第二次 G 在观察窗内启动。
- **证据**：`failure-blocks-r2.md` 块 `821 共享 7897 的 R34 与 G 分别计槽和冷却`。
- **分类与处理**：旧裁决导致过时。后续 Group 保留独立队列和 G 300ms 实际约束，调整观察时序，不把 100ms 旧假设带回产品。

### #34 801 截断解码重试与并发探测

- **测试场景与目标**：待确认任务不再重试；720 尺寸不符与无法证明完整的截断仍按失败重试，不落半份文件。
- **预期/实际**：全量日志 `node-test-full-r2.log:5827-5844` 截断任务实际 `completed`，期望 `failed`。本轮独立重复运行 `repro-801-pending-terminal.log` 共 6 次，3 次通过、3 次失败（run 1/2/6 通过，run 3/4/5 实际 `completed`）。`diag-801-runs.log` 同样出现任务 `completed` 的间歇失败。
- **关键隔离证据**：`probe-801-truncation-concurrent.log` 显示同一截断 PNG 并发调用 `decodeProbe(trunc,{full:true})` 30 次约 **15 ok / 15 err**；串行调用 **0/30 ok**（全部拒绝）。sharp 版本 0.34.0；直接 `sharp(...).stats()` 报 `pngload_buffer: end of stream`。
- **裁决与代码位置**：`src/server/image/format.js:382-399` 的 `probeSharpImage` 在 `full` 时尝试 `raw().toBuffer()`/`stats()`，catch 后抛 `download_integrity_rejected`；`src/server/download/transfer.js:113-114` 用 `complete = declared != null && declared === received`；`src/server/download/unreadable.js:9-12` 仅允许“非图像或解码失败且 complete”移交人工；`src/server/download/worker.js:24-35` 经 `verifyOriginal` 进入该链。
- **证据**：`repro-801-pending-terminal.log`、`diag-801-runs.log`、`probe-801-truncation-concurrent.log`、`diag-801.mjs` / `diag-801-test.mjs`。
- **分类与处理**：真实缺陷候选（完整性探测并发非确定性）；根因待归因，暂不把具体责任定在 sharp/libvips 或产品封装任一侧。保留“无法证明完整的截断必须 failed/重试、不落半份”断言；建议用户裁决后授权 Astra 归因整改，Group 定向验证。

### #35 B11-seq44 仅回环监听

- **测试场景与目标**：仅回环监听，无手机只读/远程入口。
- **预期/实际**：日志 `node-test-full-r2.log:5846-5863`，测试第 18 行断言“监听沿用 config.host”实际 `false`，期望 `true`。
- **裁决与代码位置**：`tests/unit/b11/44-localhost-only.test.mjs:18` 使用 `/server\.listen\(config\.port,\s*config\.host,/`，要求 `config.host` 后有逗号；`src/server/main.js:435` 实际为 `server.listen(config.port, config.host);`（分号结尾）。同测试第 14-16 行已验证 config host 固定 `127.0.0.1` 且无 `R275_HOST` 覆盖。
- **证据**：原始日志第 5846-5863 行。
- **分类与处理**：测试自身（静态正则错误）。后续 Group 修正则，保留仅回环、无远程入口负例。

### #36 835 真实主页证据

- **测试场景与目标**：真实 Pixiv 主页四种形态无测试响应头时仍产出强证据并直接关联。
- **预期/实际**：日志 `node-test-full-r2.log:5865-5881`，对 `https://www.pixiv.net/users/9001` 实际 `origin='manual'`，期望 `'auto'`。
- **裁决与代码位置**：用户已明确主动关联经可靠核实的新账号属于人工绑定并受保护（`pending-user-requirements-20261219.md:119`）；`identify.js:22-26` → `link-import.js:41` 写 `manual` 是合规行为。
- **证据**：`repro-835-auto-manual.log`。
- **分类与处理**：旧裁决导致过时。后续 Group 更新 origin 预期，保留强证据、URL 解析与人工保护断言。

### #37 835 等价输入重复提交

- **测试场景与目标**：同一画师多种等价输入重复提交只落一条绑定，验证幂等。
- **预期/实际**：日志 `node-test-full-r2.log:5883-5899`，实际 `manual`，期望 `auto`。
- **裁决与代码位置**：同 #6/#36，显式关联走 `importSelected` 写 `origin:'manual'`。幂等断言本身仍有效，失败仅来自旧 origin 预期。
- **证据**：`repro-835-auto-manual.log`。
- **分类与处理**：旧裁决导致过时。后续 Group 保留“只落一条绑定”和重复提交幂等断言，更新 origin。

### #38 946 生产 baseUrl 恢复

- **测试场景与目标**：默认生产配置（无 baseUrl 覆盖）经 `main.js` 请求真实 Pixiv 主页并恢复账号健康。
- **预期/实际**：全量日志 `node-test-full-r2.log:5901-5921` 实际 `{checked:1,restored:0}`，期望 `{checked:1,restored:1}`；清代理隔离复跑 `repro-946-clear-proxy.log` 19/19 通过。
- **裁决与代码位置**：默认 `HTTP_PROXY=127.0.0.1:7897` 干扰全量测试请求；产品组合根/主页解析链路在清代理环境通过，不据此判产品缺陷。
- **证据**：`repro-946-clear-proxy.log`（19/19 pass）。
- **分类与处理**：环境/隔离（代理干扰）。清代理证据保留，后续全量门禁核对无代理干扰。

### #39 1066 无 Content-Length 分块响应

- **测试场景与目标**：服务器不提供 `Content-Length` 时，按实际收到的字节流式接收，不按小文件全缓冲。
- **预期/实际**：全量日志 `node-test-full-r2.log:5924-5932`，实际 `download_connection`（`http-get.js:266`）；清代理隔离复跑 `repro-tests_unit_download_1066-stream-no-content-length.test.js.log` 2/2 通过。
- **裁决与代码位置**：默认代理导致连接错误；流式响应逻辑未显示产品缺陷。
- **证据**：`repro-tests_unit_download_1066-stream-no-content-length.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。保留清代理通过证据，后续全量门禁核对。

### #40 1066 声明字节与实际不符

- **测试场景与目标**：响应声明的 `Content-Length` 与实际字节不符时必须失败，不能静默接收。
- **预期/实际**：全量日志 `node-test-full-r2.log:5933-5957`，实际 `download_http_404`，期望匹配 `/download_size_mismatch/`；清代理 2/2 通过。
- **裁决与代码位置**：代理环境把测试请求变成 404，未到字节不匹配检查。
- **证据**：`repro-tests_unit_download_1066-stream-no-content-length.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。保留清代理通过证据。

### #41 1066 逐块交付

- **测试场景与目标**：取件按块交付下游并统计进度，不把整份大响应一次读入内存。
- **预期/实际**：全量日志 `node-test-full-r2.log:5958-5966`，实际 `download_http_404`；清代理 `repro-tests_unit_download_1066-streaming-transfer.test.js.log` 6/6 通过。
- **裁决与代码位置**：默认代理干扰，未进入分块交付路径。
- **证据**：`repro-tests_unit_download_1066-streaming-transfer.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。保留清代理通过证据。

### #42 1066 块间停滞 idle 超时

- **测试场景与目标**：块间停滞按 idle 时限失败，错误可与总超时区分。
- **预期/实际**：全量日志 `node-test-full-r2.log:5967-5991`，实际 `download_http_404`，期望 `/download_idle_timeout/`；清代理 6/6 通过。
- **裁决与代码位置**：默认代理干扰，404 发生在进入流式计时前。
- **证据**：`repro-tests_unit_download_1066-streaming-transfer.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。保留清代理通过证据。

### #43 1066 实际字节与 Content-Length 不符

- **测试场景与目标**：实际字节少于或超过声明时失败，不落半份文件。
- **预期/实际**：全量日志 `node-test-full-r2.log:5992-6015`，实际 `download_http_404`，期望 `/download_size_mismatch/`；清代理 6/6 通过。
- **裁决与代码位置**：默认代理干扰，未进入落盘前完整性校验。
- **证据**：`repro-tests_unit_download_1066-streaming-transfer.test.js.log`。
- **分类与处理**：环境/隔离（代理干扰）。保留清代理通过证据。

### #44 egress-whitelist 动态本机图片地址

- **测试场景与目标**：前端展示层无绝对外部 URL 与其他网络 API；`fetch`/`EventSource` 只允许同源 `/api` 相对路径。
- **预期/实际**：全量日志 `node-test-full-r2.log:6017-6036`，`src/web/waterfall/cover-api.js` 的 fetch 数实际 `3`，期望 `2`；断言在测试第 113 行。
- **裁决与代码位置**：`src/web/waterfall/cover-api.js:23` 为 `fetch(card.localOriginal ? hdUrlOf(card) : '/api/cover/...')`；`src/web/waterfall/preview-model.js:64-70` 的 `hdUrlOf` 返回同源相对路径 `/api/preview/hd/<workId>...`，不带外部 scheme/host。用户已裁定先验证动态地址只指向本机，再修正静态路径匹配测试，并保留禁止外网直连负例（`pending-user-requirements-20261219.md:84,174`）。
- **证据**：原始日志第 6017-6036 行；`cover-api.js` / `preview-model.js` 行号见上。
- **分类与处理**：旧裁决导致过时（已允许纠偏静态检查）。真实 URL 仅同源本机，不是外部请求缺陷；后续 Group 调整白名单识别 `hdUrlOf` 同源分支并保留外网负例。

## 5. 3 个跳过项

### 5.1 640 homepage and its static module respond while startup is reading an original

- **日志位置**：`node-test-full-r2.log:2360`，`# SKIP`。
- **跳过条件**：`tests/integration/library/640-startup-library-scan.test.mjs:167-169`，`skip: !fs.existsSync(new URL('../../../dist/web/index.html', import.meta.url))`。
- **实际原因**：隔离副本缺 `dist/web/index.html`，属于缺构建物，不是业务断言通过或失败。
- **后续**：在具备隔离构建物的测试副本中启用；不得用生产共享 `dist` 并发替换。

### 5.2 504 real X cookie through encrypted storage and native worker

- **日志位置**：`node-test-full-r2.log:2729`，`# SKIP`。
- **跳过条件**：`tests/integration/platform/504-gallery-verification.test.mjs:7`，`skip: !process.env.R275_X_COOKIE_FILE`。
- **实际原因**：未提供受控测试凭据文件；按隔离规则不能复制/读取生产 Cookie，因此该真实 X 凭据加密存储与 native worker 分支本轮未运行。
- **后续**：使用独立合成/专用测试凭据或用户明确授权的隔离凭据复验；不要把缺少凭据记成产品失败。

### 5.3 r5 B1 监听不过（全部候选口被外部占用）

- **日志位置**：`node-test-full-r2.log:4560-4561`；第 4560 行先打印 `[r5 B1] 环境诊断：候选口全部被外部占用，监听不过分支跳过（集成退化分支覆盖）。`，第 4561 行 `# SKIP`。
- **实际原因**：测试需要构造“全部候选口被外部占用”的集成退化条件，当前主机环境无法同时占用全部候选口而不影响并行实机验收。
- **后续**：在独立网络命名空间/隔离端口条件下补测；本轮未强行占用端口，避免干扰实机测量。

## 6. 结构、状态、契约与空白项

### 6.1 全量 Node 统计与报告误写

- 原始日志 `phase2-full-gate/logs/node-test-full-r2.log:5202-5209` 末行统计：`tests 3981 / pass 3934 / fail 44 / skipped 3 / cancelled 0 / todo 0`，耗时 `1551066ms`。
- 旧报告 `report-group-phase2-full-gate.md:21` 写 `3922 PASS / 44 unique FAIL`，与实际 pass `3934` 不一致，属报告统计误写；44 个真实失败和 3 个跳过以原始日志失败块为准。
- 旧报告把 `stateHolders` 写成空，并称 `git diff --check` PASS，均与实际证据不符，见下。

### 6.2 `verify-readers` 唯一 ZERO_READER：`splitCandidate.denied`

- `phase2-full-gate/logs/verify-readers-copy.log:1-5,80`：扫描 479 个 src `.js` 产出文件、591 个 src 消费文件、777 个 tests 文件；判定 `ZERO_READER 1 / TEST_ONLY 74 / 通过 2366`，最后 `FAIL ZERO-READER hits=1`。
- 唯一命中：`splitCandidate.denied (src/server/identity/split-candidate.js:177) src=0 tests=0`。
- 生产返回点 `src/server/identity/split-candidate.js:177` 返回 `{ denied: true, artistId: result.account.artist_id }`；唯一相关路由 `src/server/identity/routes.js:42-49` 只读取 `result.artistId`，未读取 `result.denied`；本轮检索未发现其他读取方。
- **大白话**：这个字段目前是“写出来没人读”的零读者返回字段，属于结构/死输出清理候选（最高要求第 4 项禁止无消费方公开面），不是 44 个功能失败之一。是否本轮授权 Astra 一并删除并补回归，待主控/用户明确范围。

### 6.3 `stateHolders` 实际 43，不是空

- `phase2-full-gate/logs/export-contract-copy.log`：`SNAPSHOT modules=591 seq=434/30 missing=2 state=43`。
- 从 `phase2-full-gate-contract.json` 提取的 `stateHolders` 共 **43** 条，逐条路径/行号/登记文本见本轮证据 `phase2-full-gate-triage/contract-stateholders-summary.txt`。
- 旧报告“stateHolders 空”为误写；K5 全量测试日志第 4872-4874 行也显示 `@state-holder` 登记、读写方与快照逐条核对通过。不能据此宣称全部结构门禁通过，因 `verify-readers` 另有上述 1 个 ZERO_READER。

### 6.4 `seqMissing=124,125`

- `export-contract-copy.log` 明确 `missing seq: 124,125`，`modules=591`、`seq=434/30`。
- 该缺口是历史/全局索引缺口，不是本轮 44 个测试失败中的新增回归；本轮未发现由本阶段代码改动直接导致 124/125 产生/消费缺失的证据，仍需按验收矩阵重建任务单独收口，不能以结构索引 PASS 冒充全量有效义务完整。

### 6.5 20KB 扫描

- 旧报告引用 `logs/20kb-scan-copy.log`，但该文件在 `phase2-full-gate/logs/` 实际不存在，不能仅引用不存在的日志。
- 本轮只读补扫 `src/`、`tests/` 下 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 文件，结果 **0 个超过 20000 字节**，证据 `phase2-full-gate-triage/20kb-scan-current.log`。
- 结论：当前扫描无 20KB 超限；此项通过，但不抵消 `verify-readers`、空白和 Node 44 失败。

### 6.6 真实工作树 `git diff --check` 与隔离副本假 PASS

- 本轮在真实工作树执行 `git diff --check`，退出码 2，完整输出保存在 `phase2-full-gate-triage/git-diff-check-real-worktree.log`。实际项：
  - `src/server/identity/startup-samples.js:124: new blank line at EOF.`
  - `tests/integration/b12/907-restart-force.test.mjs:35: trailing whitespace.`（该行新增 `upsertFolder` 夹具）
  - `启动R275.bat:14`、`33–55`、`62`、`83` 多处 `trailing whitespace.`（包括 `:build_js`、launcher JS 多行和 server spawn 行）
- 旧报告 `report-group-phase2-full-gate.md:28,95-98` 在隔离副本提交后对空 diff 报 `PASS`；提交后工作树相对 HEAD 为空，不包含实际待提交改动，属于**假 PASS**，不能替代真实工作树 `git diff --check`。
- 大白话：真实待交付改动里确实有行尾空白/EOF 空行；隔离副本先提交再看 diff，相当于把问题藏进提交里再报干净，所以不能算通过。`startup-samples.js` 的 EOF 空行和 `启动R275.bat`、`907-restart-force.test.mjs` 的尾随空白需要在相应授权范围清理，不能由本只读分诊单修改。

### 6.7 已保存原件/结构校验记录

- `原件核查-copy.log`：`PASS_PACKAGE_CHECKS_ONLY`。
- `verify-batch-plan-copy.log`：`PASS V1–V7`。
- `verify-schedule-copy.log`：`PASS SCHEDULE（55 项 / 1120 条 / 历史后发 19；历史过渡模式，未验证有效矩阵）`，只证明历史过渡结构，不代表新有效验收矩阵通过。
- `verify-batch-table-B03-copy.log`：`PASS BATCH-TABLE B03`（196 项对齐）。
- 这些通过项不能覆盖 `verify-readers` FAIL、真实工作树空白 FAIL、全量 Node 44 FAIL 和 3 SKIP；因此当前第二阶段全量门禁整体仍未通过。

## 7. 分类汇总与待用户裁决

### 7.1 44 项主分类统计

| 主分类 | 数量 | 编号 |
|---|---:|---|
| 真实缺陷候选（需归因/明确授权） | 2 | #20、#34 |
| 待用户裁决（831 短链规则冲突） | 4 | #2、#3、#4、#5 |
| 旧裁决导致测试过时 | 9 | #6、#12、#17、#26、#28、#33、#36、#37、#44 |
| 测试自身/旧夹具 | 17 | #1、#10、#13、#15、#16、#18、#19、#21、#22、#23、#25、#27、#29、#30、#31、#32、#35 |
| 环境/隔离 | 12 | #7、#8、#9、#11、#14、#24、#38、#39、#40、#41、#42、#43 |
| **合计** | **44** | — |

允许并列的历史归属：`#1` 为历史已知测试问题；`#10`、`#25`、`#32` 并列历史原有伪旧库夹具问题。未在本轮新证据中确认为历史属性的项，不强行写成历史原有。

### 7.2 必须由用户裁决的事项

1. **831 `pixiv.me` 用户短链统一规则（#2–#5）**：请明确用户短链是否作为身份识别入口；跨域到 Pixiv 终点的接受条件；跳转环/网络异常时的分类应为 `unreachable` 还是保持未知。当前集成测试和既有单元测试存在直接冲突，不能只凭 4 个失败标题判定产品缺陷或测试失效。
2. **25-real-startup 是否按真实缺陷整改（#20）**：客观证据是库扫描读取阻塞时启动身份发现未启动，与“无关任务不得阻塞独立工作”的裁决方向不一致。是否批准 Astra 明确归因整改，请用户裁决；本单不擅自产品改码。
3. **801 并发完整性探测是否按真实缺陷整改（#34）**：证据显示同一截断 PNG 在并发解码探测下存在非确定性 `completed`，串行时未通过。根因尚未定在 sharp/libvips 或产品封装侧，是否批准 Astra 明确归因并保留“无法证明完整即失败”断言，请用户裁决。

### 7.3 无需重问用户业务、仅需按既有授权/流程处理的事项

- **既有用户裁决覆盖的测试纠偏**：`#6`、`#12`、`#17`、`#26`、`#28`、`#33`、`#36`、`#37`、`#44`。用户已明确相关业务规则，不再重问；后续按获准测试范围由 Group 更新断言/夹具。
- **测试自身/旧夹具修正**：`#1`、`#10`、`#13`、`#15`、`#16`、`#18`、`#19`、`#21`、`#22`、`#23`、`#25`、`#27`、`#29`、`#30`、`#31`、`#32`、`#35`。用户已明确测试纠偏/真实旧结构方向，不需要再问“是否修正”，只需主控按本轮工作流派 Group，产品代码不在本单改动。
- **环境/隔离复验**：`#7`、`#8`、`#9`、`#11`、`#14`、`#24`、`#38`、`#39`、`#40`、`#41`、`#42`、`#43`。按清代理/缺构建物证据在合规隔离环境复验，不把环境项写成业务缺陷。
- **`splitCandidate.denied` 清理**：这是零读者返回字段，按最高要求第 4 项属应清理候选；是否纳入本轮 Astra 产品整改范围，需主控/用户明确授权，本单不判为 44 项功能失败。
- **空白项清理**：`startup-samples.js:124` EOF、`907-restart-force.test.mjs:35`、`启动R275.bat` 多处尾随空白是明确真实工作树问题；清理需在相应授权范围处理，不得影响正在运行的实机验收。

### 7.4 当前收口结论

- 第二阶段全量 Node 门禁未通过，但 44 项中仅 2 项为明确真实缺陷候选，4 项待用户裁决，9 项旧裁决覆盖，17 项测试/夹具问题，12 项环境/隔离。
- 结构侧也未通过：`verify-readers` 1 个 ZERO_READER、真实工作树 `git diff --check` 失败。20KB 扫描、原件/批计划/批表/历史过渡排期有 PASS 记录，但不能覆盖上述失败。
- 本单为客观现状和初步定位；不是最终归因，也不是整改完成或验收通过。产品整改、测试纠偏、夹具更新和提交推送均需按明确授权执行。

## 8. 未执行 / 证据边界

1. **本轮角色与边界**：单一只读 Group 分诊。未修改产品代码、共享测试、共享夹具、配置或 `dist`；未修改生产数据/凭据；未提交、未推送；未递归派单；未派 Astra；未后台轮询或观测实机验收合并单。
2. **已执行的最小验证**：依据原日志和代码只读定位；对 831、835、1066、946、1046/25 通知、25-profile/1098 身份、801 截断等做隔离最小复现和诊断；补做 `src/`、`tests/` 20KB 只读扫描；在真实工作树执行 `git diff --check` 并保存输出。未重复全量 Node 回归，未启动或干扰生产服务。
3. **证据来源**：原始全量日志 `phase2-full-gate/logs/node-test-full-r2.log`、失败清单/失败块提取、`verify-readers-copy.log`、合同快照、旧门禁报告和台账 `pending-user-requirements-20261219.md`。本轮新证据均写入 `phase2-full-gate-triage/`。
4. **未实际重建/复验的项**：缺 `dist/web` 的浏览器类测试（#7、#8、#9、#11、#24 及 640-startup-library-scan SKIP）未在本轮重建构建物；773/789/1098-v41 未构造真实历史旧库复验；504 未提供独立测试凭据；r5 B1 未构造全部候选口占用；801 根因未做进一步并发栈/依赖版本归因；以上均明确标注未执行，不能冒充完成。
5. **代理类证据边界**：#14、#38、#39、#40、#41、#42、#43 的全量失败与默认 `HTTP_PROXY=127.0.0.1:7897` 相关，清代理隔离复跑已通过；本轮保留复跑日志，但未在无代理全量环境重跑整套测试。
6. **实机验收并行边界**：当前实机验收合并单可能仍在执行，本轮未触碰服务、生产库、共享 `dist` 和运行进程，避免影响其测量。待其完成并主控汇总两条验收链后，再按用户裁决和明确授权处理后续整改/复验/收口。
