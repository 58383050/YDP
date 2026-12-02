# CLOSING-2 r5 整改报告

本轮处理 `review-r5.md` 的 F-02，核对 seq 653、654、669、672 及分页和刷新入口。Git 比较基线为 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。沿用 r5 审核指纹算法，对 46 个变更的 `src/` 和 `tests/` 路径按序数排序，以「路径 空格 小写 SHA-256 或 DELETED」逐行拼接，行间用 LF，末行无 LF。候选 SHA-256 为 `c711bf2145296a75427832dbe940eb52e3d20029b1733de91243daadc4ae69ee`。

## F-02 · 冻结分页与失败原子性

分页此前会在对账失败且已知服务端版本领先时，先用当前已发布作品重建并提交快照，再读取目标页。这让浏览操作改写冻结映射，也让目标页返回 503 前已经提交新版本。跳页与加载更多共用该路径。

- **G-CAND-122** · `src/web/waterfall/page-navigation.js:24` 以已提交视图构造唯一的分页请求，记录文档、版本和组件代次用于响应归属判断。`src/web/waterfall/refresh-channel.js:95` 删除分页对账入口，刷新通道内部仍负责刷新请求竞争产生的对账。
- **G-CAND-121** · `src/web/waterfall/page-navigation.js:33` 只在成功响应和归属检查通过后提交。异常出口清理本次跳页意图与等待标记，保留原版本、页码、卡片与位置。`src/web/waterfall/WaterfallPage.vue:174` 将服务端的 `409 stale_view` 显示为「冻结视图已失效（HTTP 409）」，503 复用现有错误提示位。
- **红态** · 修改实现前，`tests/unit/web/688-completion-refresh-race.test.js:61` 的四例均失败。503 两例实际提交 `{version:4,page:2}`，预期保留 `{version:2,page:1}`。Chrome 使用 r5 审核候选构建，`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:140` 的四例均失败。预期 409 的两例收到 200，503 的两例目标页请求版本为 4。
- **回归断言** · Chrome 通过回环服务和临时 SQLite 完成逆序刷新、连接重置和后台历史补录发布。分别操作页码与加载更多，断言只有三个既有刷新请求，分页使用版本 2。409 由真实路由返回，503 在目标页路由注入。两种失败均清除等待标记，给出对应提示，并保留版本 2、第 1 页、页码框与旧卡片 ID 顺序。Node 另核对请求目标、意图清理和无回顶，使用真实冻结快照仓储复现供应端版本差。

| seq | 实现位置与可运行证据 |
| --- | --- |
| 653 / GM-071 | `src/web/waterfall/refresh-channel.js:101` 无锚重建。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 验证严格、宽松各一次重建并回顶。 |
| 654 / GM-081 | `src/web/waterfall/WaterfallPage.vue:340` 的回顶入口与 `src/web/waterfall/page-navigation.js:24` 的冻结分页。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131,136,142` 覆盖勾选回顶、逆序刷新、对账成功后跳页以及断线后的两种分页失败。 |
| 669 / GM-224 | `src/web/artist-panel/ArtistPanel.vue:159` 投影侧栏可见行。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 调用 `tests/e2e/waterfall/669-name-filter.js`，从实际侧栏输入验证可见行、持久化勾选集和零瀑布流刷新。 |
| 672 / GM-250 | `src/web/waterfall/refresh-channel.js:38` 构造带锚保位或无锚回顶请求。`tests/e2e/waterfall/1068-keep-position.spec.js:27` 验证普通更新跨页保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:34,92` 验证整轮完成回顶，`tests/unit/web/688-completion-refresh-race.test.js:61` 验证断线后的失败原子性。 |

## 最高要求第 2–5 项自证

2. **模块化**。分页执行器负责本次分页请求、成功提交和失败收尾，刷新通道负责刷新归属与竞态对账，页面装配依赖并把 HTTP 错误转成现有提示。分页消费注入的在途状态函数，刷新通道实例持有自己的在途状态。改动沿用函数组合和现有接口，新增继承、模块级可变状态均为零。领域快照与分页行为可用 Node 验证。
3. **禁止补丁套补丁**。删除分页发起重建的路径及其专用 `keepSeek` 开关。跳页和加载更多通过同一个 `runPage` 应用冻结版本，失败沿同一个异常出口收尾。
4. **禁止给不存在的东西加判定、校验**。删除失去生产调用方的 `reconcileForPage` 导出。409 处理对应 `src/server/waterfall/routes.js:46` 的真实分页冲突响应，竞态对账只由刷新结果的版本差触发。
5. **必须留下良好的修改空间**。请求参数与归属取自同一已提交视图，两个分页入口共用参数构造和提交条件。旧页由现有已提交视图保持，失败无需额外快照或回滚副本。

## 验证

| 门禁 | 实测 |
| --- | --- |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing2-rem-r5/web` → 748 模块，18.01 秒，退出 0。构建输出 Sass 弃用与分块大小提示。 |
| 定向 Node | 刷新竞态、刷新请求体、分页导航、瀑布流视图与绑定共 5 文件，36 通过、0 失败、0 跳过。 |
| 定向 Chrome | 系统 Chrome，1 worker，30 通过、0 失败，40.2 秒，退出 0。覆盖勾选、严格切换、保位与回顶、黑名单、分页及完成事件。历史夹具的 seq 24 多页卡片定位沿用 r5 审核范围排除。日志 `D:/tmp/r275-closing2-rem-r5/chrome.log`。 |
| 全仓串行 Node | `node --test --test-concurrency=1 --test-reporter=tap` → 2631 项、2630 通过、0 失败、0 取消、1 跳过，473.89 秒。跳过项为既有 r5 B1 外部监听占用构造用例。日志 `D:/tmp/r275-closing2-rem-r5/full.log`，SHA-256 `480b2980afd05ec5f94f74106d79d0045b7453aefe8945fa53fd8e588710bd50`，stderr 为 0 B。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1867`。 |
| 体积与差异 | `src/`、`tests/`、`tools/` 按提交钩子后缀共 1380 文件，`CODE_COUNT=0`，最大 `src/server/identity/repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672 --out D:/tmp/r275-closing2-rem-r5/contract.json` → `modules=455 seq=268/4 missing=0 state=21`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |

截图位于 `D:/tmp/r275-closing2-rem-r5/shots/654-selection-rebuild-top/`。17、22 分别记录跳页 409、503 后的原页，27、32 分别记录加载更多 409、503 后的原页。对应测试另存断线后及分页前的截图。

```powershell
$run = 'D:/tmp/r275-closing2-rem-r5'
$env:R275_E2E_WEB_ROOT = "$run/web"
$env:R275_E2E_SCREENSHOTS = "$run/shots"
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output "$run/e2e" 654-selection-rebuild-top 1068-keep-position 688-completion-rescroll waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
node --test --test-concurrency=1 tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/688-refresh-body.test.js tests/unit/waterfall/689-page-navigation.test.js tests/integration/waterfall/view.test.js tests/integration/waterfall/binding.test.js
node --test --test-concurrency=1 --test-reporter=tap
```

执行席整改和验证完成，待独立审核。Git HEAD 保持比较基线。
