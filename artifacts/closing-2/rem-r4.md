# CLOSING-2 r4 整改报告

范围为 `review-r4.md` 的 F-02、F-05 及直接消费链。比较基线为 Git HEAD `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。候选指纹覆盖 46 个变更的 `src/`、`tests/` 路径，含未跟踪与删除项。按路径序数排序，以「路径 空格 SHA-256 或 DELETED」逐行拼接，行间用 LF，末行无 LF。SHA-256 为 `c8edc645c3c07c190631f3dfaff01604feb70b9322ca94dcccb4a21c2ea2d4be`。本轮写入范围以派单正文「允许写」段为准，包含两处源码目录、测试与本报告。

## 根因整改与运行证据

| 阻断 | 根因与实现 | 可运行证据 |
| --- | --- | --- |
| F-02 · G-CAND-118/121/122 | 在途状态与版本差是两件事。刷新通道只在刷新在途时拦住分页，并继续记录已知版本差。刷新失败保留已提交页面及错误。再次操作时，分页执行器持有原有单飞槽并请求通道保位对账，成功后用新快照执行跳页或追加。再次失败清理本次跳页意图，释放在途槽供用户重试。触点为 `src/web/waterfall/refresh-channel.js:77`、`src/web/waterfall/page-navigation.js:24`、`src/web/waterfall/WaterfallPage.vue:160`。 | `tests/unit/web/688-completion-refresh-race.test.js:61` 两例使用真实快照仓储和分页执行器。 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:136` 两例在真实回顶请求逆序后模拟一次对账连接重置，断言旧页、错误提示、后续 HTTP 200、第 2 页 40 张或连续浏览 80 张，以及提示清除。 |
| F-05 · 640 / GM-016 | 默认勾选在 `afterBind` 的确认分支统一执行，来源管理和候选确认共享。仓储在同一事务内消费搜索首次确认资格，保留识别来源供后续候选复用。用户取消勾选后，新增来源、解绑至待识别、重复搜索及重新绑定均保留选择。触点为 `src/server/identity/binding.js:27`、`src/server/identity/repository.js:295`。 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:105` 用真实路由与临时 SQLite 运行多候选搜索、`POST /api/accounts`、取消勾选、再次绑定、解绑、重复搜索与重绑。 `tests/e2e/artist-panel/835-identify-search.spec.js:63` 验证来源管理完成写入后，SQLite 持久选择和侧栏复选框同时勾选。 |

F-02 同类排查覆盖页码提交和加载更多的共同执行器，以及选择、严格切换、整轮完成、黑名单的刷新入口。F-05 同类排查覆盖两个人工绑定端点及人工改判分支。首次确认逻辑跟随共享确认出口。

首轮 Chrome 验证还复现了对账成功通知在在途导航期间重入、提前取消跳页的情况。最终候选在 `consumeSeek` 入口先检查在途槽，在当前导航释放槽后才验证下一意图。Node 恢复用例也连接了同一个同步回调。

首轮全仓串行触发 seq 56 封面词面守卫，命中 `recoverPage` 中的 `cover` 子串。接口统一改名为 `reconcileForPage`，定向复验守卫通过。

一次 Chrome 扩围复跑中，旧视口竞态用例在首屏卡片提交前发起初始跳页，仍停第 1 页。测试已补首屏 40 张卡片的就绪断言，再运行原有竞态步骤。

一次全仓复跑的旧 HTTP 回归命中了 `fetch failed / bad port`，详见 `D:/tmp/r275-rem-r4-verified-full.log`。比对本机 Node 24.21.0 内置 undici 的 `badPorts` 后，在共用测试夹具 `tests/integration/_listen.js` 补齐遗漏端口 `4190` 与 `6679`。双向集合差均为空，`tests/integration/server/http.test.js` 4 项通过。此改动只影响测试回环端口分配。

| seq | 运行证据 |
| --- | --- |
| 653 / GM-071 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`，严格与宽松各一次无锚重建并回顶。 |
| 654 / GM-081 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,130,136`，真实勾选回顶、旧锚交付顺序与对账断线恢复。 |
| 669 / GM-224 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14`，名称筛选仅改变侧栏可见行，勾选集保持，瀑布流刷新数为零。 |
| 672 / GM-250 | `tests/e2e/waterfall/1068-keep-position.spec.js:25` 保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:39,107` 整轮完成回顶，`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:130,136` 竞争顺序与故障出口。 |

## 最高要求 2–5 自证

2. **模块化**。刷新通道负责刷新归属和版本就绪，导航只消费注入的就绪接口并执行分页。确认后的业务动作归 `afterBind`，识别记录和勾选的持久化经仓储接口。新增代码使用函数组合。刷新状态随通道实例持有，首次确认资格随 SQLite 记录持久化。
3. **禁止补丁套补丁**。自动对账和分页触发的对账复用同一刷新请求、归属校验及提交路径。人工绑定以同一确认出口触发首次勾选，两个端点共用同一事务写链。
4. **禁止给不存在的东西加判定、校验**。对账恢复由真实分页调用触发，仅在当前文档存在已知版本差时取数。确认分支用待识别状态和搜索来源识别适用记录，已有候选确认记录继续参与首次资格判定。
5. **必须留下良好的修改空间**。版本差由刷新通道独立判定，跳页与追加共享执行器和快照参数构造。默认勾选时机由共享确认分支负责，首次资格更新与后续查找共用同一搜索建档记录。

## 验证

| 验证 | 实测 |
| --- | --- |
| Node 红态 | 修复前运行新增场景，两例分页操作后仍停第 1 页，一例确认后勾选集为 `[]`。日志 `D:/tmp/r275-rem-r4-red-node.log`。 |
| Chrome 红态 | 使用 r4 审核候选构建，三例失败。分页两例等待页请求超时，身份例勾选集为 `[]`。日志 `D:/tmp/r275-rem-r4-red-chrome.log`。 |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-rem-r4-verified-web`，22.23 秒。日志 `D:/tmp/r275-rem-r4-verified-build.log`。 |
| 定向 Node | 44 个文件，209 通过、0 失败、0 跳过，26.33 秒。日志 `D:/tmp/r275-rem-r4-gate-node-target.log`。 |
| 定向 Chrome | 系统 Chrome、真实回环服务和临时 SQLite，1 worker。77 通过、0 失败，1.4 分钟，退出 0。日志 `D:/tmp/r275-rem-r4-gate-chrome.log`，截图 105 张，位于 `D:/tmp/r275-rem-r4-gate-shots/`。沿用 r4 审核的验证集合，集合之外有历史夹具的 seq 24 多页卡片定位与 `restart-strict.spec.js`。 |
| 全仓串行 Node | `node --test --test-concurrency=1 --test-reporter=tap` → 2629 项、2628 通过、0 失败、0 取消、1 跳过，488.99 秒。跳过为既有 r5 B1 外部监听占用构造用例。日志 `D:/tmp/r275-rem-r4-gate-full.log`，SHA-256 `5c5fa31bbefdba805a9d654344b5d010480df3db13fc213ca088d343584c9f73`，stderr 为 0 B。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1868`。 |
| 体积、差异与快照 | 按提交钩子后缀扫描 `src/`、`tests/`、`tools/` 共 1380 文件，`CODE_COUNT=0`，最大 `repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。 `node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-rem-r4-gate-contract.json` → `modules=455 seq=268/5 missing=0 state=21`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |

- F-02 截图在 `654-selection-rebuild-top/`，跳页使用 11、13，加载更多使用 16、18，分别记录断线保留旧页和恢复至第 2 页。
- F-05 截图在 `835-identify-search/`，13、15 分别记录搜索待识别画师与来源管理首次绑定后的勾选状态。

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-rem-r4-verified-web'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-rem-r4-gate-shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-rem-r4-gate-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|640-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js','tests/integration/waterfall/binding.test.js','tests/integration/library/routes.test.js','tests/integration/identity/binding.test.js','tests/unit/waterfall/689-page-navigation.test.js','tests/integration/identity/routes.test.js','tests/integration/identity/repository.test.js','tests/integration/identity/schema-negative.test.js','tests/integration/server/http.test.js'
node --test --test-concurrency=1 @files
node --test --test-concurrency=1 --test-reporter=tap
```

执行席验证完成，交独立审核。Git HEAD 保持比较基线。

