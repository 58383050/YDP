# CLOSING-2 独立审核 r4

Git 比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。同席上轮 `review-r3.md`，本轮整改 `rem-r3.md`。范围为 F-02、F-05、本轮增量与直接消费方，以及派单指定的运行门禁。

## F-02 · 654 / 672

**原 r3 复现已通过，故障恢复仍未闭合。** 两次回顶均成功时，真实服务端先处理第二次请求并返回版本 2，再处理第一次请求并返回版本 3。候选识别服务端版本领先，补取对齐快照，随后页码 2 的请求返回 HTTP 200。定向 Node 用真实快照仓储复跑，断言第 2 页首作品、恰好一次回顶及分页解锁。见 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:135`、`tests/unit/web/688-completion-refresh-race.test.js:32`。

**FAIL · 版本对账失败后分页持续锁定（`REVIEW.md` §1.2、§1.5）。** `src/web/waterfall/refresh-channel.js:51–57` 发现服务端领先后只发起一次对账刷新。该刷新连接中断时，L68–73 显示错误并保留两边的版本差，L77–88 在所有在途请求结束后仍禁止分页。`src/web/waterfall/page-navigation.js:24–26` 对页码和加载更多共同提前返回。页面的刷新错误提示保留旧画面（`WaterfallPage.vue:17–21`），再次交互仍不发起分页或恢复请求。G-CAND-122 要求刷新失败保留旧已提交页面可用并给出错误，瀑布流的合法页码交互也由 G-CAND-118 / 121 锁定。

独立 Chrome 探针复用真实应用构建、回环服务和 90 项临时库。先放行两次真实回顶以取得版本 2、3，只在第三次对账请求模拟一次连接重置。错误条出现后，从同一真实端点以版本 3 请求第 2 页，实收 HTTP 200。页面随后重新提交页码 2 并点击「加载更多」，期间不再注入断线，页面仍停在版本 2 的第 1 页。

```json
{"trace":[{"order":2,"status":200,"version":2,"page":1},{"order":1,"status":200,"version":3,"page":1},{"order":3,"error":"connectionreset"}],"controlStatus":200,"controlPage":2,"visibleVersion":2,"visiblePage":1,"pending":"0","browserPageRequests":0,"totalRefreshRequests":3}
```

复现命令为 `$env:R275_E2E_WEB_ROOT='D:/tmp/r275-closing2-r4-web'; node D:/tmp/r275-closing2-r4-recovery-probe.cjs`，退出 1。日志 `D:/tmp/r275-closing2-r4-recovery-probe.log`，截图 `D:/tmp/r275-closing2-r4-recovery-error.png` 与 `D:/tmp/r275-closing2-r4-recovery-page-attempt.png`。这是本轮新增版本门禁的错误出口，同一版本失同步根因已经跨三轮，交主控按 §4.1 分诊。

## F-05 · 640 / GM-016

**原 r3 复现已通过，来源管理的首次绑定仍遗漏默认勾选。** 系统 Chrome 独立复跑了空库与已有库各两例。唯一强证据自动绑定，以及直接在搜索候选区确认弱证据，两条路径的 SQLite 勾选集与侧栏复选框均正确。定向 Node 验到重复识别、重复确认后保留取消勾选，已移除编号复用后也保留文件夹画师的用户选择。文件夹建档和否认后独立建档的既有 640 用例通过。

**FAIL · 首次收录义务只接到部分确认入口（`REVIEW.md` §1.1）。** 原件 `GM_F05.json:1` 的 GM-016 要求「首次收录新画师时，默认在画师列表中勾选该画师」。搜索遇多候选先创建待识别行（`src/server/identity/binding.js:176–179`、`src/server/identity/repository.js:290–300`）。首次候选确认时的勾选仅在 `binding.js:188–197` 执行。侧栏「来源管理」也可人工写该画师的第一个账号，真实 `POST /api/accounts`（`src/server/identity/routes.js:50–58`）走同一个 `writeBinding`。它通过 `binding.js:139–149` 将画师置为 `confirmed`，该路径没有消费首次收录勾选条件。后续候选确认也会因为画师已经 `confirmed` 而略过该条件。侧栏 `src/server/artist-panel/query.js:61` 反映已持久化的勾选集。

独立 Chrome 从空库提交 `yid777` 并看到两个待确认候选，关闭结果并重载页面。进入该待识别画师的「来源管理」，输入其中一个候选的 Y 账号 UID 501 并点击「添加」。实际写端点返回 HTTP 200，画师由 `pending_identity` 转为 `confirmed`。用户在这段流程中未触碰复选框。重新读取真实库及侧栏得到以下结果。

```json
{"before":"pending_identity","after":"confirmed","artistId":1,"writeStatus":200,"accountUid":"501","bindingOrigin":"manual","persistedSelection":[],"checkboxChecked":false}
```

复现命令为 `$env:R275_E2E_WEB_ROOT='D:/tmp/r275-closing2-r4-web'; node D:/tmp/r275-closing2-r4-collection-probe.cjs`，退出 1。日志 `D:/tmp/r275-closing2-r4-collection-probe.log`，截图 `D:/tmp/r275-closing2-r4-collection-before.png` 与 `D:/tmp/r275-closing2-r4-collection-after.png`。此项沿用 F-05，落在本轮改动的首次确认条件与其直接消费链。

## 差异与直接消费方

| seq | 原件与独立运行证据 |
| --- | --- |
| 653 / GM-071 | `654-selection-rebuild-top.spec.js:48`。严格、宽松各发一次无锚刷新，并回到顶部。 |
| 654 / GM-081 | `654-selection-rebuild-top.spec.js:14,130,135`。真实勾选写入、两种旧锚交付顺序、两次回顶逆序抵达的成功链均通过。故障恢复见 F-02。 |
| 669 / GM-224 | `654-selection-rebuild-top.spec.js:14` 经 `669-name-filter.js` 验证。名称匹配只改变侧栏可见行，真实勾选集合不变，瀑布流刷新请求数为零。 |
| 672 / GM-250 | `1068-keep-position.spec.js:25` 验证普通更新跨页保留浏览作品，`688-completion-rescroll.spec.js:39,107` 验证整轮完成回顶，两种旧锚交付顺序通过。故障恢复见 F-02。 |

刷新通道的公开面服务于同一视图文档的刷新与版本同步，视图代次、在途计数和回顶归属由通道实例持有。页面组装依赖，导航通过 `isPageBlocked` 查询就绪，`onSynchronized` 回调重走当前页码意图。跳页和加载更多共用 `runPage`。六类调用分别核到严格、选择、黑名单、整轮完成、页码、加载更多，并检查了切换文档与组件销毁的直接回归用例。新阻断位于该共用门禁的错误出口。

身份仓储的 `startIdentification`、`findPendingIdentification`、`isFirstIdentificationConfirmation` 都有生产调用方，输出归属于搜索建档来源与候选持久记录。绑定依赖仓储接口，候选确认和来源管理经两条真实路由进入 `writeBinding`。已有勾选的唯一存储写面是 `setSelection`，首次收录时机跨入口不一致，见 F-05。本轮检查的调用边采用函数或事件注入，新增状态落在实例或 SQLite，既有会话信号落在已登记的 `store.js`。范围内未发现新增继承、未登记模块级可变状态或深引用内部字段。

扩围验证覆盖同一候选的封面占位与重试、来源管理、画师重扫菜单、异常过滤、SUP-13 重启、最近一轮响应式布局，以及黑名单和分页的直接消费路径。Chrome 采用整改报告的 74 项集合。seq 24 多页卡片定位与旧 `restart-strict.spec.js` 沿用 r3 的历史夹具分诊，本轮 74 项统计未包含这两项。

## 独立门禁与候选指纹

Git HEAD 为比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。独立指纹覆盖 45 个变更的 `src/`、`tests/` 路径，含未跟踪项和删除项。Git 路径按序数排序，每行连接路径与小写文件 SHA-256，中间一个空格。删除项用 `DELETED`，以 LF 连接、无末尾 LF。审核前后核对相同 SHA-256 `3d59a4f522068dc0129fb6a1b1d567d11ab987c59af1d6fd2a672b674b8dd808`，与整改报告一致。

| 门禁 | 实测 |
| --- | --- |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing2-r4-web`，748 模块，17.73 秒，退出 0。输出含 Sass 弃用及分块体积提示。 |
| 定向 Chrome | 系统 Chrome，临时真实 SQLite、回环服务和独立构建，1 worker。74 通过、0 失败，1.3 分钟，退出 0。日志 `D:/tmp/r275-closing2-r4-chrome.log`，91 张截图 `D:/tmp/r275-closing2-r4-shots/`。另两条独立探针的失败见 F-02、F-05。 |
| 定向 Node | 下方 39 文件，165 通过、0 失败、0 跳过，18.98 秒，退出 0。日志 `D:/tmp/r275-closing2-r4-node-target.log`。另对页码导航、身份路由和仓储的 3 文件补跑，29 通过、0 失败、0 跳过，2.36 秒，退出 0。日志 `D:/tmp/r275-closing2-r4-consumers.log`。 |
| 全仓 Node 原始日志核查 | `D:/tmp/r275-rem-r3-final-full.log`，2626 项、2625 通过、0 失败、0 取消、1 跳过，436.69 秒。跳过的是既有 r5 B1 监听占用构造用例。日志 SHA-256 `02ab4b536cbc2632401245f0275a7e4cf3af46dbc89b33f3eefd35d165f515a0c`。全仓结果来自执行席串行运行，本轮独立 Node 证据为上行定向复跑。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1867`。全部退出 0。 |
| 体积与差异 | 按 pre-commit 后缀对 `src/`、`tests/`、`tools/` 扫描 1380 个文件，`CODE_COUNT=0`。最大文件 `src/server/identity/repository.js` 为 19,963 B。 `git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-closing2-r4-contract.json` → `modules=455 seq=268/5 missing=0 state=21`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-r4-web'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-closing2-r4-shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-r4-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|640-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js','tests/integration/waterfall/binding.test.js','tests/integration/library/routes.test.js','tests/integration/identity/binding.test.js'
node --test --test-concurrency=1 @files
node --test --test-concurrency=1 tests/unit/waterfall/689-page-navigation.test.js tests/integration/identity/routes.test.js tests/integration/identity/repository.test.js
```

## 结论

F-02 与 F-05 的 r3 原复现均转绿。两条仍可达的直接交互缺陷阻断本轮。候选体积、构建、既有 Chrome 用例、定向 Node 与四校验器均通过。全仓原始日志核查为 0 失败。

CLOSING2_AUDIT_R4: FAIL
