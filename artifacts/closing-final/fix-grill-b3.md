# B3 修复与验证

按 raw-grill-b3.md 条级编号核查 15 条产品裁决与 8 条后发事项。

## 首轮取证

- 203 抓取集成、135 组件、473 归属、615 调度、191 会话与 195 定位六个文件先跑 25 项，15 过、10 失败。修复后 25/25。另测 209 读取超时红转绿。
- Chrome 209/272 换代时端口页仍隐藏。196 手工正常后即时提示数实为 1，预期 0。两例修复后与 196 后台实探恢复及侧栏重挂一起通过。
- 282 真进程同库重启测试在独立临时目录两次启动 main.js，七个业务接口均在 5 秒上限内返回 200，任务及失败、恢复记录一致，分栏 0.42 保留。

## 产品裁决逐条核对

编号对应原报告条号。下列实现路径相对 src，测试文件名在 tests 下检索。涉及共享文件的结论仅覆盖列出的行为，工作区同期还有其他批次改动。

|序号|原条|根因、处理和实证|
|---|---|---|
|01|D013 1 未达成|旧汇总遇未知分母直接丢掉已确认值。server/crawl/task-event-repository.js 按轮、画师和 PID 取最新基本详情，保留 complete 与 total，web/dashboard/source-labels.js 分开判定。203-page-info-fetcher.test.mjs、135-source-progress-labels.test.js、209-grill-run.spec.js 验证 3/null 呈现“已确认3张／总数未知”，无法验证分子时仍未知。|
|02|D013 3|原任务读面只有汇总。counters.js → task-view.js → source-progress.js → TaskSourceProgress.vue 传递并展示逐作品 pidPages。仅单画师读面携带明细，汇总须有可靠数字，不增未知数量卡，不改抓取、重核或下载算法。203、209 及 211-pixiv-results.test.js 核对明细与原有指标。|
|03|D014 1|旧任务选择与深链能跨服务进程留存。web/shell/store.js 的 setNotificationsUi 识别已建立的 runId 换代，清任务、轮次、滚动和旧批次，DashboardPage.vue 回端口监控并替换旧深链。191-grill-session.test.mjs 的 272 测同代保留和换代清理，209-grill-run.spec.js 在同一浏览器页面切换通知快照 runId，检查重新进入任务页。|
|04|D014 3|旧接口缺跨进程实证，连续处理任务可挤占 I/O，前端读取也无独立截止。server/crawl/engine.js 在作品和任务边界让出事件循环，task-view.js 按轮建立画师计数。615-grill-yield.test.mjs 从 [1,2,3] 变为 [1,io,2,3]。ui-prefs-restart.test.js 的 282 对同一临时库先后启动两个真实进程，两轮各并发读七接口，核对任务、失败与恢复事件、PID 91 和分栏偏好。详见下节。|
|05|D015 3|原画师匹配依赖账号故障。server/attribution/confirm.js 的 correctionAccount 统一识别账号归属和 D 标签纠正对象，review.js 投影 identityAccount，undo.js 共用解析。panel-model.js 以平台和 UID 关联身份待办与排序，不按合作参与者推导。473-owner-proof.test.mjs、191-grill-session.test.mjs 的 143 及 191-grill-new.spec.js 覆盖无故障身份项、同 UID 异平台及作品排除。|
|06|D015 4|work_owner_pending 可凭空 evidence 确认。review.js 分派证据要求，confirm.js 在写入前核来源标识、作者或可回查作品证据，source-links.js 排除空白与非法平台链接。473-owner-proof.test.mjs 验证仅参与记录时 400、保持待核，追加证据后才能人工确认。review-workbench-decide.spec.js 验证审核入口与裁决。正例夹具补入来源事实。|
|07|D016 1|manual 重读误发，左栏卸载丢基线。exception-feed.js 仅在异常模式且已有基线的后台更新计算差集，panel-feed.js 经 store 保存上次可验证集合。191-grill-session.test.mjs、191-grill-new.spec.js 验证人工重读不发，关栏后新增两人三待办，重挂只计两人。|
|08|D016 3|原定位只认 DOM。ArtistPanel.vue 核对异常模式、就绪、读取成功和当前成员后才调用 scrollToArtist。195-click-locate-new.test.mjs 与 191-grill-new.spec.js 验证先选后滚动，不代选其他画师。|
|09|D016 4|旧 pickBatch 缺行仍生成编号。NotificationSidebar.vue 取本批与当前可定位行交集，失效时不冒报，允许取消。195-click-locate-new.test.mjs、191-grill-new.spec.js 覆盖名单由二减一和无效定位。|
|10|D017 1|来源误判会把人工刷新也投给普通区。沿用第 07 项的唯一差集，复用 shell/exception-notice.js 与普通区注册，左侧不增提示。191-grill-new.spec.js 核对右侧合并人数，191-grill-session.test.mjs 检查来源。|
|11|D017 2|旧通知模型重建时仍有外部批次。store.js 换代清 exceptionNew、定位、基线及提示，NotificationSidebar.vue 取消旧选择，继续走原有合并、已读、解决与清理逻辑。1046-notification-run-history.test.js、191-sidebar-batch-resolve.test.mjs 及 191-grill-new.spec.js 验证会话与卡片生命周期。|
|12|D017 3|重挂可能重投上轮新增。换代后首次成功读取仅建立基线，同代重挂沿用已有基线。191-grill-session.test.mjs 与 191-grill-new.spec.js 验证旧卡消失、真实待办按不同画师计数，不复制审核事项。浏览器换代由路由模拟，另有第 04 项真进程验证。|
|13|D017 4|旧卡可命中普通列表同 ID。复用第 08、09 项的候选与执行时核验。195-click-locate-new.test.mjs 和 191-grill-new.spec.js 验证点击先列候选，选择后只定位，失效不跳审核页。|
|14|D018 1|集合归零无法证明后台解决。server/artist-panel/query.js 仅在探活成功时提供已解决 issue，panel-model.js 的 exceptionCauses、resolvedCauses 逐一核对前值，exception-feed.js 区分静默退出与提示。196-background-clear-exit-notice.test.mjs、exception-filter.spec.js 覆盖丢行、空集、待归档、手工正常、404 后真实探活恢复与重复空集。|
|15|D018 2|左侧组件卸载时计时器被清而提示留存。App.vue 按提示序号管理 tokens.notice.durationMs 的 3000 毫秒期限，PanelList.vue 沿用列表顶部 sticky 状态区。exception-filter.spec.js 覆盖三秒内关开、到期消失、草稿和业务快照不变。|

## 后发条款逐条取证

|序号|原条|本轮证据与边界|
|---|---|---|
|16|后发工程决定 1|入口 package.json、src/server/main.js 和当前 Vite 构建独立运行。282 用新数据目录起两次服务。需求包核查显示 business_code_files=1、old_implementation_payloads=0。本轮未读旧项目，无法由运行结果追溯每一历史提交的来源。|
|17|后发工程决定 2|对包内 01_唯一授权代码基底 与 sources/frozen 下同名 JS 执行 Get-FileHash，SHA256 均为 C2E1AEE9F250F17069E2DDA5E74B00F4C5DA7D20FB88FAEA0AC4E42EA75696CC。未读取 F 盘或其他历史副本。|
|18|后发工程决定 3|waterfall.spec.js 的 B05-R5 计算样式实测多列原比、8px 间隔、4px 圆角、gainsboro 与主题遮罩，另跑 663 刷新锚点、r13-visual-alignment.spec.js、preview.spec.js 和 preview-keys.spec.js。证据限当前 Chromium 所测视口与交互。|
|19|后发工程决定 5|以当前 src 构建、真实临时服务、当前单测和浏览器重新建立本次基线，见下列计数。没有采用历史 PASS 或重新发起 Grill，未对历史架构审批作追溯结论。|
|20|后发工程决定 6|第 01—15 项覆盖任务、归属写入安全、通知与恢复。设置见第 22 项，下载跑 tests/integration/download，含 1066-pixiv-unknown-size.test.js 真实适配器接模拟响应，核对 stream=1 和 Referer。生产超时仍待核，不据此宣称全产品负载或故障恢复验收通过。|
|21|G557 原则 4|waterfall/preview-keys.spec.js 的 692、698、701 验证首尾不循环、快捷键、滚轮节流和放大态。waterfall.spec.js 的 17—19、36、38、42、47 核对取消项未恢复。与第 18 项共同提供功能保护证据，未穷尽所有原版交互。|
|22|G557 样例 4|G548—556 对应 seq 527—535。逐项跑 527-settings-drawer、528-no-batch-download-settings、529-extension-overlay、530-modal-restore 和 530-nested-escape、531-no-legacy-compat-settings、532-display-prefs 和 532-layout-remediation、533-extension-tabs、534-explicit-tab、535-drawer-entry-order。528、531 在 tests/unit/web，其余在 tests/e2e/settings。覆盖抽屉、撤项、扩展遮挡与恢复、显示偏好、页签与入口顺序。|
|23|G557 样例 5|回查 02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json 的 G394、G428 与撤销记录（3548、3746、3762、3777 附近）。R176 撤销的特殊键盘行为不再作为义务，dashboard 的 Toast 组件检索 keydown、keyup、tabindex、focus 无专用绑定。R182 由 results-toasts.spec.js 的 411/412、411-01/02/11 验证切页或 hidden 清除、返回不补。G394 由 results-search.spec.js 的 360/361 验证不显示匹配人数。|

## 接口与超时

- 原报告 H 的七条读取为 /api/dashboard/tasks、对应真实任务 ID 的详情、/api/dashboard/results、/api/ui-prefs/task_split_ratio、/api/artist-panel、/api/review/items?status=open、/api/notifications。282 两次均在各请求 5 秒截止前返回 200，任务状态 done，事件序列 recovery、failure，分栏从未设置到 0.42 后重启读回。这里验证的是已入账记录的跨进程读取。
- [选择] web/shell/local-read.js 为每次本地读取生成独立的 15 秒 AbortSignal，留出忙时响应余量。无限等待会使通知握手或页面加载悬挂。main.js、TasksPage.vue、ResultsPage.vue、notification-api.js、open-items-api.js 接入，超时走原错误处理，不重放写入。209-grill-read.test.mjs 核验请求独立性。另用 node:http 在 127.0.0.1 随机端口接受请求且不响应，fetch 传 localReadOptions()，输出 TimeoutError 15004（毫秒）。
- 生产 3001 只读探测 health 两次均在 curl 3 秒截止时超时，末次 HTTP 000、3.014198 秒。未改生产数据库，未部署或重启生产。调度让出和读截止解决了可复现分支，尚不能确定存量生产进程超时的唯一原因，也没有该实例修复后的在线数据。

## 最终验证

- Node 24.21，隔离数据和库目录，仅测试子进程清除 HTTP_PROXY、HTTPS_PROXY 以便模拟适配器接管请求。最终相关回归 1158 tests / 1158 pass / 0 fail / 0 skipped，95040.7075 ms。执行范围如下。

```powershell
node --test --test-concurrency=3 "tests/unit/b03/*.test.mjs" "tests/unit/web/*.test.*" "tests/unit/b10/*.test.*" "tests/unit/crawl/*.test.*" "tests/unit/attribution/*.test.*" "tests/integration/artist-panel/*.test.*" "tests/integration/attribution/*.test.*" "tests/integration/b03/*.test.*" "tests/integration/crawl/*.test.*" "tests/integration/download/*.test.*" "tests/integration/notifications/*.test.*" "tests/integration/account-health/*.test.*" "tests/integration/settings/*.test.*" "tests/integration/b12/83[15]-*.test.*" tests/integration/identity/614-startup-during-scan.test.mjs tests/integration/identity/616-startup-during-rename.test.mjs tests/integration/identity/schema-negative.test.js "tests/integration/b12/833-*.test.mjs" "tests/integration/image/1066-*.test.*"
```

- Vite 构建通过，有大分块提示。Playwright Chromium 双 worker，97 passed (1.5m)。共用工作区另有进程使用默认测试端口，故在临时副本改用 15983，数据、库、构建与截图均隔离，已关闭该服务。浏览器选择范围如下。

```text
artist-panel/exception-filter review-workbench-decide dashboard/199-valid-detail dashboard/task-identity dashboard/task-split-ratio dashboard/results-search dashboard/results-toasts settings/52[79]- settings/53[02345]- waterfall/waterfall.spec waterfall/r13-visual-alignment artist-panel/191-grill dashboard/209-grill waterfall/preview.spec waterfall/preview-keys.spec
```

- 额外全仓 unit/integration 尝试在 77 AVIF 组之后长时间无输出，已中止。早轮出现 831、835、1066 代理干扰和 484、614、616、56 夹具或时序问题，上述相关回归已含这些文件。614、616 等待真实 drain 完成，56 排除成果事件字段误命中。没有全仓通过结论。
- python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip 输出 PASS_PACKAGE_CHECKS_ONLY files=102 G=536 nonG=572 business_code_files=1 old_implementation_payloads=0 zip_compared=true。
- node tools/verify-batch-plan.mjs → PASS V1–V7。verify-schedule.mjs → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）。verify-batch-table.mjs 分别检查 B03、B04、B08、B10，均 PASS BATCH-TABLE。verify-readers.mjs → PASS ZERO-READER keys=2210。
- Get-ChildItem src,tests -Recurse -File 按 pre-commit 列出的代码后缀筛选 Length 大于 20000，CODE_COUNT=0。git -c core.whitespace=cr-at-eol diff --check 无输出。本报告未改终局矩阵或批次账，未提交。

## 最高要求第 2—5 项自证

2. 模块化。01—04 中仓储提取事实、展示层格式化、会话层处理换代，05—06 经审核接口传递账号事实，07—15 的集合判定可脱离 Vue 测试，组件负责展示、计时与定位。16—23 复用现有测试。本轮未新增继承与模块级可变状态，临时状态在实例闭包或既有 store，代码体积检查为零超限。
3. 禁止补丁套补丁。逐 PID 数据走既有任务详情，归属在原确认写入口拦截，新增和清零都由原异常读面产生，普通区沿用既有通知模型。无迁移、覆写链或并行写入口。
4. 禁止无对象校验。未知页数、空证据、换代残留、人工刷新、失效候选和无解决证明均有具体反例。读取截止有真实调用和无响应端点实测，未为未裁决待办发明映射。
5. 修改空间。页数文本、身份解析、异常成员匹配、读请求截止各有一处定义。提示复用现有时长令牌，重挂无需另建定时器或重复通知规则。治理条款以原规则和用例定位，未新增业务配置副本。
