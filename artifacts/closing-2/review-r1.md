# CLOSING-2 独立审核 r1

比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`，候选为当前工作区 CLOSING-2A＋2B。`src/`、`tests/` 相对基线的 32 个变更文件（含未跟踪文件），按路径与文件 SHA-256 计算的候选指纹为 `dd81fb48ea531cafa11806cf6dd6d9e45db19d98920b044c6e7aaaa1fccfad65`。审核范围为 314、622、625、653、654、669、672、835（R-11）、SUP-11、SUP-13。依据 `AGENTS.md` 最高要求、`REVIEW.md` §1—§3、规则账与后发裁决。验收使用本地临时服务和数据。

## 2A · 314 / 625 / 622

- **314 / G-CAND-328。** `src/web/dashboard/TaskLastRound.vue:153` 声明组件内联尺寸查询容器，`:224` 以 `< 30em` 同时切换排列和分隔线。`314-last-round-responsive.spec.js:14` 在同一 1440 px 视口拖动分栏至 `0.8000`，观察 Y→P→D 横排变纵排、分隔线从左边改至顶部、卡片无水平溢出。切换前后的当前任务及来源进度均保持纵排。Chrome 1/1。
- **625 / GM-219。** 行事件由 `src/web/artist-panel/ArtistRow.vue:128` 经 `PanelList.vue:39` 到 `ArtistPanel.vue:281`，账号按钮 `SourceButtons.vue:25` 停止该事件冒泡。`ArtistRescanMenu.vue:46` 仅在确认后发起真实 `POST /api/crawl/rescan`。`625-rescan-context-menu.spec.js:8` Chrome 1/1，加载、菜单和取消时零 POST 且队列为空，确认请求体为 `{ artistId }`，端点返回 `queued: true, merged: false`，行内随后显示「全量重扫排队中」。独立补跑 `waterfall/dpy.spec.js` 1/1，图片右键执行其独立确认流程。真实队列只读投影 `629-panel-crawl-facts.test.mjs` 3/3。
- **622 / GM-145。** `src/web/waterfall/WaterfallCard.vue:21` 在失败位置显示重试按钮，`:113` 与 `:138` 把点击和匹配的 `cover-ready` 接到同一个 `loadCover`。`622-cover-failure-placeholder.spec.js:14` Chrome 2/2，两种恢复均单次补取、解码出 2 px 封面、卡片矩形前后相等、浏览器弹窗和页面模态均为零。740 / 748 的离线、在途通知与重连回归 6/6。另检查封面响应与预览入口的边界，见审核发现。

## 2B · 654 / 672 / 653 / 669

- **654 / GM-081、672 / GM-250。** `ArtistPanel.vue:350` 在至少一项勾选写入成功后更新版本信号，`src/web/waterfall/WaterfallPage.vue:139` 进入 `:332` 的无锚刷新。Chrome `654-selection-rebuild-top.spec.js:14` 从实测 `scrollY=600` 勾选另一画师，观测到恰好一次无 `anchorWorkId` 的 POST、新画师作品出现、持久集合扩大及 `scrollY=0`。`1068-keep-position.spec.js:25` 通过，普通刷新在作品被挤到第二页时仍将其保留在可见区。
- **653 / GM-071、669 / GM-224。** 同一 spec 的 `:48` 验证严格与宽松双向切换各一次新请求并回顶，`:14` 同时验证名称搜索只改变侧栏可见行，持久勾选集合相等、瀑布流刷新请求计数为零。`artist-panel/selection.spec.js` 7/7，覆盖单项、批量、失败回退及键位作用域。刷新之间的优先级另见审核发现。

## 2B · 835 / R-11

- `src/shared/identify-id.js:2` 和 `:9` 统一登记四项前缀，按大小写无关的紧凑语法解析并保留字符串 ID。`src/web/misc-search/artist-search.js:149` 区分链接、裸数字与已登记前缀，已入库裸 UID 保留本地优先。`src/web/artist-panel/panel-model.js:12` 做平台及稳定 UID 等值匹配。`src/server/identity/input-resolve.js:265` 共用语法和结构化键，接入既有 P/Y/D 作品与画师查询。新增适配仍需登记来源并接入其站点查询，未知前缀仍可用于普通名称检索。
- `835-compact-prefix-inputs.test.mjs` 2/2，835 家族及侧栏模型、请求归属共 32/32。实际端点覆盖链接、裸 PID、`uid`、`pid`、`yid`、`did`、混合大小写及本地稳定 UID。补跑 `panel-shell.spec.js` 的 seq 66 Chrome 用例 1/1，核实已入库 UID 精确定位。Chrome 独立探针亦观察到 `pid555` 返回唯一 UID `9001` 但无账号关联，`yid777` 返回两个候选但均无待确认编号。现有用例的自动关联和待确认分支由直接传 `artistId` 的测试请求触发，见 F-03。

## 2B · SUP-11 / SUP-13

- **SUP-11 / D020-4。** `tests/e2e/artist-panel/exception-filter.spec.js:195` 延迟面板和待办的读取，在真实主动处置后、UI 自动退出前取快照，再放行读取。`:216` 起验证异常筛选自动退出、旧关键词恢复并生效、提示出现并消失，`:238` 对五类表的全行与下载文件字节作完整相等比较。Chrome 1/1，`sup-11-exception-exit-snapshot.test.js` 1/1。共享播种对裁决点名的两项偏好覆盖不足，见 F-04。
- **SUP-13 / D003-4。** `tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js:59` 在同源同库上停止并拉起真实 `src/server/main.js`，Chrome 验证普通列表、空搜索框、异常筛选退出后仍无草稿、带 `q` 的请求为零。`sup-13-restart-snapshot.test.js` 1/1，观测的是 SQLite 关闭、重开和幂等迁移。当前交付未在同一次真实重启中对五类已存数据作比较，见 F-04。

## 独立复跑与结构门禁

| 门禁 | 命令与实测 |
| --- | --- |
| 构建 | `npm.cmd run build -- --outDir D:/tmp/r275-closing2-audit-build` 退出 0，749 模块，`built in 18.68s`。Sass 弃用与 Vite 分块提示。 |
| 指定 Chrome E2E | `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-audit-e2e 314-last-round-responsive 622-cover-failure-placeholder 625-rescan-context-menu 654-selection-rebuild-top sup-13-restart-search-empty artist-panel/selection.spec.js exception-filter.spec.js 1068-keep-position`。系统 Chrome，`20 passed (33.1s)`，退出 0。使用本轮构建和临时静态宿主。 |
| 联动 Chrome E2E | 同配置补跑 `task-last-round.spec.js waterfall/dpy.spec.js artist-panel/row-state.spec.js`，`10 passed (9.5s)`。首次补跑中 `task-last-round.spec.js:11` 固定使用 15199，临时宿主当时监听 15436，连接被拒。临时宿主切至 15199 后整组通过。`panel-shell.spec.js --grep '66 .*UID'` 另 1/1。 |
| 定向 Node | `node --test --test-concurrency=1` 对 `835-compact-prefix-inputs.test.mjs`、两份 `sup-11` / `sup-13` 快照、`m7-negatives.test.js`、740 / 748、629 独立跑得 21 通过、0 失败，其中 `m7-negatives` 8/8。835 家族及模型和请求归属回归 32/32。额外 `525-artist-focus.test.js`、`525-search-session.test.js`、`tests/integration/waterfall/view.test.js` 共 29/29。三组包含重叠的 835 用例。 |
| 全仓日志核查 | `Get-Content D:/tmp/r275-2b-node.log -Tail 12` 实见 `tests 2622 / pass 2621 / fail 0 / skipped 1 / cancelled 0`。跳过项为端口环境无法构造的监听测试。全仓数据取自所给日志，独立复跑范围见上一行。 |
| 校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B04` 与 `B05` 均 → `PASS BATCH-TABLE`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1860`。所有退出 0。需求包离线核查另得 `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |
| 文件体积 | 对 `src/`、`tests/`、`tools/` 的钩子规定扩展名测量，`CODE_COUNT=0`。`src/server/main.js` 19,869 B，`src/web/waterfall/WaterfallPage.vue` 19,524 B。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 314,622,625,653,654,669,672,835 --out D:/tmp/r275-closing2-audit-contract.json` → `modules=456 seq=268/8 missing=0 state=21`。缺口为零表示 seq 文件归属齐全。 |

- **依赖与职责。** 核对相对基线新增的五条生产 import 边及反向可达性，新增环为零。共享 ID 模块只负责输入语法和键表，由搜索会话、侧栏行投影与身份解析分别消费。`ArtistRescanMenu` 负责确认、提交和反馈，通过公开组件事件、`refresh` 函数和通知函数接线。卡片渲染与取图保留既有边界。未见新增深引用、`extends` 或零消费公开面。
- **状态和单一写口。** `selectionRevision` 由既有 `store.js` 状态持有，经 `bumpSelectionRevision` 单点写入，通过 `getWaterfallUi` 的既有视图供瀑布流监听。实际勾选仍由原持久集合供货。新增组件状态只在实例内，共享前缀表与各条目冻结，未见新增未登记的模块级可变状态。重扫复用原队列，封面两种恢复复用 `loadCover`，前缀来源只在共享表定义。实际请求契约和行为缺口以下列发现为准。

## 审核发现

### F-01 · 622 失败占位拦截原有详情入口

`src/web/waterfall/WaterfallCard.vue:21` 的失败分支用占据封面区域的按钮接管点击，`:27` 只调用 `loadCover`。基线 `f09de67` 的同一占位点击会发出 `open`，经 `WaterfallMasonry.vue:26` 到 `WaterfallPage.vue:371` 打开详情。seq 749 / GM-307 明确要求占位仍可点击详情，属于本次改动的直接回归。

Chrome 以单张真实卡片、封面端点返回 `404 cover_unavailable` 复现。点击占位后 `coverReads=2`、`previewDialogs=0`，等待详情超时。使用下方统一探针命令，筛选 `cover-preview`，退出 1。验收应同时证明失败时可重试、可打开该作品详情，并保留原位补图。

### F-02 · 654 / 672 勾选回顶可能停在第 2 页

`src/web/waterfall/WaterfallPage.vue:139` 监听勾选变化，`:332` 等待无锚刷新后直接滚到 0。`src/web/waterfall/refresh-channel.js:40` 会因较高版本已应用而返回 `superseded`。`WaterfallPage.vue:333` 没有处理这一结果，导致页码与滚动位置分离。

Chrome 在第 2 页、`scrollY=600` 勾选新画师。探针只延迟真实无锚响应交付，再从现有黑名单保存入口触发保位刷新，两个请求均经真实路由。无锚响应为 `{page:1,version:2}`，保位响应为 `{anchor:41,page:2,version:3}`。放行无锚响应后，实际 `data-wf-page=2`、`scrollY=0`、`newlySelectedWorkVisible=0`。使用统一探针命令，筛选 `selection-race`，退出 1。验收需观察第 1 页的内容实际提交，并保留普通刷新独立保位的行为。

### F-03 · 835 / R-11 搜索框识别结果无法关联或提交人工确认

`src/web/misc-search/artist-search.js:153` 仅发送 `{ text }`，链接同入口也仅发送 `{ url }`。`src/server/identity/identify.js:19` 在缺少 `artistId` 时只返回候选投影。`src/web/artist-panel/SearchCandidates.vue:35` 仅在存在 `candidateId` 时呈现确认按钮，`:42` 的无目标提示没有接续操作。`tests/unit/b12/835-compact-prefix-inputs.test.mjs:68` 为自动关联与多候选测试直接注入 `artistId`，绕过了搜索框的请求契约。

Chrome 实际通过搜索框提交 `pid555` 和 `yid777`，请求原样交给真实本地识别端点。唯一候选显示 UID `9001`，已关联账号数为 0。多候选有两项，均显示「未产生待确认候选（无目标画师）」，确认按钮数为 0。使用统一探针命令，筛选 `identify-ui`，退出 1。R-11 要求用户从该入口得到既有的唯一关联或多候选人工确认结果。本地平台和 UID 只读精确定位已另证通过。

### F-04 · SUP-11 / SUP-13 五类持久数据的运行证据缺段

`tests/integration/artist-panel/_persistent-snapshot.js:38` 只播种 `waterfall_strict` 和 `waterfall_columns`。D020-4 点名的分栏比例 `task_split_ratio`（`src/server/crawl/task-routes.js:15`）与主题 `waterfall_theme`（`src/web/shell/theme-state.js:19`）在共享种子中为空，`exception-filter.spec.js:238` 因此无法检出自动退出删除或覆盖这两项既有值。快照已读整张 `ui_pref` 表，缺口在场景前提。

`tests/integration/artist-panel/sup-13-restart-snapshot.test.js:67` 比较关库与重开，未运行应用启动路径。`tests/e2e/artist-panel/sup-13-restart-search-empty.spec.js:38` 只播种画师、账号及账号状态，`:96` 前后没有五类数据比较。用统一探针命令筛选 `restart-snapshot`，补播种非默认主题、分栏比例、抓取记录及下载文件后复跑真实重启。空搜索仍通过，五类比较实际报 `differences=["crawl"]`，抓取任务 `fail_count` 变化、事件 3→5。该差异沿启动链的合法恢复和抓取路径发生。本条判交付证据缺段，现有两份测试无法验证真实重启里的持久性义务。验收场景需同时携带五类已存数据和两项明确偏好，并控制启动任务的预期写入，保留真实进程重启与搜索断言。

探针命令在仓库根目录运行，沿用本次独立构建。配置及四份探针在 `D:/tmp`。合跑退出 1，`3 failed / 1 passed (15.8s)`。通过的重启诊断用例断言空搜索并打印快照差异，差异用于上文的证据核查。

```powershell
$env:R275_E2E_WEB_ROOT='D:/tmp/r275-closing2-audit-build'
$env:R275_E2E_SCREENSHOTS='D:/tmp/r275-closing2-audit-screenshots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-probe-config.cjs --workers 1 --output D:/tmp/r275-closing2-audit-probe-results cover-preview selection-race identify-ui restart-snapshot
```

本轮阻断 4 项。

CLOSING2_AUDIT_R1: FAIL
