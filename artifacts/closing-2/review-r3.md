# CLOSING-2 独立审核 r3

比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`，上一轮同席报告 `artifacts/closing-2/review-r2.md`，本轮整改 `artifacts/closing-2/rem-r2.md`。派单范围 B05 seq 653、654、669、672，复核 F-02、F-03 及整改差异的直接消费方。

候选指纹 `fde9c945b29ffbba14c096de55f480b63d0fe3996217fac332728139335c8e48`，覆盖相对 Git 基线变更的 43 个 `src/`、`tests/` 路径，含未跟踪文件及一处删除。按路径作序数排序，每行以一个空格连接路径与小写文件 SHA-256，删除项使用 `DELETED`，以 LF 连接并计算 SHA-256。验证使用 Node v24.21.0、系统 Chrome、临时测试库和独立 Vite 构建。

## F-02 · 尚未闭合 · 654 / 672 刷新版本与分页失同步

类别为 `REVIEW.md` §1.2、§1.5。原件 `GM_F05.json` 的 GM-081 要求手动改变画师选择后回顶，GM-250 要求普通更新保位并保留手动回顶行为。

r2 的「勾选回顶与名单保位」原复现已修复。独立 Chrome 的两种响应交付次序均实测通过，涉及第 1 页、新勾选作品可见、滚动归零和后续跳页。旧锚先到分支首跑在设置第 2 页的前置步骤超时，重跑两分支通过。独立定向 Node 验到旧锚响应未提交。普通后台刷新跨页保留当前作品的 Chrome 用例通过。证据见 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:60`、`tests/unit/web/688-completion-refresh-race.test.js:31`、`tests/e2e/waterfall/1068-keep-position.spec.js:25`。

同一版本失同步问题在两次手动勾选的回顶请求逆序抵达服务端时仍可达。r3 新增的 `src/web/waterfall/refresh-channel.js:35` 只认最新回顶对象，L45 立即丢弃先发请求的响应。L46–50 的服务端版本恢复只覆盖旧锚分支。服务端 `src/server/waterfall/snapshot.js:41` 每次重建都会增加版本并在 L58 替换该文档快照，L66–69 按当前服务端版本拒绝跳页。这里产生了实际的前后端版本分歧。

独立 Chrome 在本轮构建上播种 90 项及两位未选画师，进入第 2 页，从侧栏 Ctrl 勾选第一位。用 `page.route('**/api/waterfall/refresh', ...)` 只挡住第一次动态请求的转发。再 Ctrl 勾选第二位，第二次请求经 `route.fetch()` 到真实路由并提交首屏。随后放行第一次请求到同一路由，两个响应均由真实服务端生成。等待其送达后，在页码输入框提交 2。探针退出 1。

~~~json
{"history":[{"order":2,"anchor":false,"version":2,"page":1},{"order":1,"anchor":false,"version":3,"page":1}],"savedSelection":[1,2,3],"expectedSelection":[1,2,3],"visibleVersion":2,"pageStatus":409,"pageFailure":{"error":"stale_view"}}
~~~

截图 `D:/tmp/r275-closing2-r3-two-rebuilds.png`。本轮两种旧锚用例在 `route.fetch()` 后控制交付，覆盖的是服务端先完成请求后的响应乱序。此探针控制请求抵达次序，覆盖同一视图的另一条生产路径。

## F-03 · r2 原问题已闭合 · 835 / R-02、R-11

独立 Chrome 五例通过。从空库「用搜索框添加」和非空库「新建画师」开始，`pid555` 唯一候选 UID 9001 自动关联，`yid777` 提供两个人工候选，确认 UID 501 后写入人工绑定。原有目标路径同样通过。定向 Node 经真实路由验证链接、裸数字、紧凑前缀、未知结果、重复收录及待确认记录复用。生产调用为 `src/web/misc-search/artist-search.js:157` → `src/server/identity/identify.js:14` → `src/server/identity/binding.js:168`，人工确认复用 `src/web/artist-panel/SearchCandidates.vue:103` 的候选确认端点。证据见 `tests/e2e/artist-panel/835-identify-search.spec.js:7`、`tests/e2e/artist-panel/835-identify-search.spec.js:61` 和 `tests/unit/b12/835-compact-prefix-inputs.test.mjs:21`。新入口的默认勾选见 F-05。

## F-05 · 新增阻断 · 835 新收录入口遗漏 640 / GM-016 的默认勾选

类别为 `REVIEW.md` §1.1。原件 `GM_F05.json` 的 GM-016 要求首次收录新画师时默认在列表中勾选该画师。此项直接关联本轮开放的首次收录生产路径。强证据分支在 `src/server/identity/binding.js:174` 调用 L45 的 `registerArtist`，该函数建档、加入抓取集合并记事件。多候选分支在 L178 建待识别画师，由 L187 起的既有人工确认转为 `confirmed`。两条路径都没有写入 `artist_selection`，该事实由 `src/server/identity/repository.js:252` 管理，侧栏在 `src/server/artist-panel/query.js:61` 读取。既有文件夹与否认后独立建档的 640 用例覆盖各自入口。

独立 Chrome 对两个空库分别点击 `empty-add`，从 `panel-search` 提交 `pid555` 或 `yid777`。前者等关联回执后关闭候选区，后者点第一项确认并等候选区关闭。检查真实 SQLite 勾选集，以及刚收录画师的 `artist-select-a1` 复选框。探针退出 1。

~~~json
{"input":"pid555","artistId":1,"status":"confirmed","bindingOrigin":"auto","persistedSelection":[],"checkboxChecked":false}
{"input":"yid777","artistId":1,"status":"confirmed","bindingOrigin":"manual","persistedSelection":[],"checkboxChecked":false}
~~~

截图 `D:/tmp/r275-closing2-r3-default-selection-pid555.png`、`D:/tmp/r275-closing2-r3-default-selection-yid777.png`。

## 差异与直接消费方

| seq | 运行证据及判定 |
| --- | --- |
| 653 / GM-071 | `654-selection-rebuild-top.spec.js:48` 通过。严格、宽松各一次无锚刷新且回顶，使用 `WaterfallPage.vue:318` 起的实际控件入口。 |
| 654 / GM-081 | `654-selection-rebuild-top.spec.js:14` 通过。一次手动勾选经真实持久写入和 `ArtistPanel.vue:355` 通知瀑布流重建。两次勾选并发的翻页缺陷见 F-02。 |
| 669 / GM-224 | 同一 Chrome 用例经 `669-name-filter.js` 验到名称搜索只改变侧栏可见行，持久勾选集相等，瀑布流刷新请求计数为零。 |
| 672 / GM-250 | Chrome 普通保位、两种旧锚响应交付次序及整轮完成回顶用例通过。回顶请求本身逆序抵达时的分页缺陷见 F-02。 |

- **模块与状态。** `WaterfallPage.vue:181` 注入视图读取、提交、活动状态和锚点，`refresh-channel.js` 的两个方法分别接受保位及回顶意图，两者归同一视图刷新职责。删除 `completion-refresh.js` 后整轮完成改用同一提交路径。刷新归属状态留在通道闭包。版本信号沿既有 `store.js` 接口传入。身份端点依赖公开绑定函数，绑定依赖身份仓储接口，前端以事件和 HTTP 消费。核对了本轮新调用边、实际调用方及状态快照，未发现新增的继承、模块级可变状态或跨模块私有访问。
- **单一实现及公开面。** 请求体和视图提交归单一通道，身份关联写入仍由 `writeBinding` 负责，已有目标和新建目标共用候选展示及确认端点。`createArtistFromIdentification`、`findPendingIdentification`、`rebuildFromTop` 均有实际生产读面。F-02 的问题在当前的响应所有权处理，F-05 的问题在新入口遗漏已有的产品义务。
- **Chrome 扩围失败。** seq 24 多页卡定位在本轮和 r2 前端对照均失败。实际前端发出 `{workId:1,pageKey:"p1"}`，真实路由返回 `404 local_file_not_found`。该用例的本地文件播种和服务端 `revealTarget` 本轮未变，记录为既有对照失败。seq 648/653 原重启 spec 在两轮前端构建中也返回 `strict=null`。该 spec 在 WAL 运行中只复制主数据库，且重启进程固定从工程 `dist/web` 取静态文件。隔离对照将数据库执行 checkpoint 后复制，以本轮前端启动真实 `main.js`，得到 `saved=strict, strict=strict, active=true, restartedPref=strict`，退出 0。另外对临时主库的两份副本直接读表，实测 `{"live":"strict","beforeCheckpoint":null,"afterCheckpoint":"strict"}`。对照均单独记录，扩围原始结果保留。

## 独立门禁

| 门禁 | 独立实测 |
| --- | --- |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing2-r3-build`，退出 0，748 模块，18.93 秒。输出有 Sass 弃用和分块大小提示。日志 `D:/tmp/r275-closing2-r3-build.log`。 |
| Chrome 核心 | 系统 Chrome，独立构建，1 worker，55 通过、0 失败，56.3 秒，退出 0。日志 `D:/tmp/r275-closing2-r3-core.log`。 |
| Chrome 扩围 | 下方核心命令追加 `waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js waterfall/restart-strict.spec.js`，72 通过、3 失败，退出 1。两种旧锚次序随后重跑通过。定位与重启原 spec 的对照见上节。日志 `D:/tmp/r275-closing2-r3-e2e.log`、`D:/tmp/r275-closing2-r3-retry.log`、`D:/tmp/r275-closing2-r3-r2control.log`。 |
| 定向 Node | 下方命令实跑 36 个文件，143 通过、0 失败、0 跳过，20.32 秒，退出 0。日志 `D:/tmp/r275-closing2-r3-node-target.log`。 |
| 独立全仓 Node | `node --test --test-concurrency=1`，2624 项、2623 通过、0 失败、0 取消、1 跳过，438.02 秒，退出 0。日志 `D:/tmp/r275-closing2-r3-full.log`。 |
| 执行席全仓日志 | 核查 `D:/tmp/r275-closing2-rem-r2-full.log` 尾部，2624 项、2623 通过、0 失败、0 取消、1 跳过，492.88 秒。跳过项与独立全仓同为 r5 B1 监听占用构造用例。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1864`。四项退出 0。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |
| 体积与差异 | 按钩子后缀扫描 `src/`、`tests/`、`tools/` 的 1380 个代码文件，`CODE_COUNT=0`。最大文件 19,926 B，`repository.js` 19,247 B、`WaterfallPage.vue` 18,288 B。`git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-closing2-r3-contract.json` → `modules=455 seq=268/5 missing=0 state=21`。 |

~~~powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-r3-build'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-closing2-r3-core-shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-r3-core 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js'
node --test --test-concurrency=1 @files
~~~

扩围截图目录 `D:/tmp/r275-closing2-r3-shots/`，核心截图目录 `D:/tmp/r275-closing2-r3-core-shots/`。独立探针操作、结果和截图见 F-02、F-05。

## 结论

F-03 的关联和人工确认原问题已闭合。F-02 的刷新版本失同步仍阻断，F-05 的新画师默认勾选缺失阻断。F-02 在 r1–r3 连续出现同一文档的刷新版本归属问题，适用 `REVIEW.md` §4.1 的三轮熔断。

CLOSING2_AUDIT_R3: FAIL
