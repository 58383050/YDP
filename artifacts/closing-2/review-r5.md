# CLOSING-2 独立审核 r5

比较基线为 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`，上一轮同席报告为 `artifacts/closing-2/review-r4.md`，候选说明为 `artifacts/closing-2/rem-r4.md`。审核覆盖 653、654、669、672，复核 F-02、F-05（640 / GM-016）及本轮改动的直接消费方。

## F-02 · 分页恢复带入后台新发布作品

**未闭合。类别为冻结分页映射被替换，属 `REVIEW.md` §1.1。** r4 的分页锁死复现已通过。系统 Chrome 以真实回环服务和临时 SQLite 验证，两次回顶逆序、首次对账连接重置后，重新提交页码和加载更多都取得第 2 页，分别展示 40 和 80 张，错误提示清除。相关用例见 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:136` 及 `tests/unit/web/688-completion-refresh-race.test.js:61`。

G-CAND-122 规定，后台合法发布不得改变当前冻结视图的成员、顺序和页码映射。翻看冻结视图的其他页时，如果服务器无法提供匹配旧版本的内容，应明确报告失败并保留旧页。受影响的是 r5 新增的分页对账出口。`src/web/waterfall/page-navigation.js:24–46` 在普通跳页或加载更多前调用 `reconcileForPage`。`src/web/waterfall/refresh-channel.js:97–102` 发现版本差后以 `keepSeek: true` 走同一刷新请求。该请求从 `src/server/waterfall/routes.js:58–71` 进入 `src/server/waterfall/view.js:52–56`，按当前已发布数据重建快照。客户端提交新快照（`refresh-channel.js:59–67`），随后向新版本发起原页码或追加请求。服务端只接受目标文档的当前版本（`src/server/waterfall/snapshot.js:57–69`）。

独立探针在 r4 的原复现上加一个真实后台发布。两次回顶逆序交付，浏览器保留版本 2、旧第 1 页，对账请求连接重置。随后将一张历史补录作品通过抓取仓储标为已发布。服务端版本 3 的第 2 页在发布前后都返回 HTTP 200，首张始终为作品 41。已提交的版本 2 请求第 2 页返回 409。用户只重试分页，页面发出第四次刷新，创建版本 4，把后来发布的作品 91 放进第 2 页并清除错误。

| 操作 | 分页响应 | 第 2 页首张 | 刷新错误 |
| --- | --- | --- | --- |
| 页码框提交 2 | HTTP 200 / version 4 | 91 | 清除 |
| 加载更多 | HTTP 200 / version 4 | 91 | 清除 |

两例均保留了断线前后截图，且浏览器未报页面异常。下列命令退出 1，断言为 `G-CAND-122: paging brought a later release into the frozen view without a refresh action`。日志 `D:/tmp/r275-closing2-r5/frozen-retry.log`，截图 `freeze-jump-before.png`、`freeze-jump-after.png`、`freeze-more-before.png`、`freeze-more-after.png`，均在同一临时目录。

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-r5/web'
node D:/tmp/r275-closing2-r5/frozen-retry.cjs
```

**同一根因也破坏 G-CAND-121 的失败原子性。** 第二次独立探针在断线后发布 40 张排序靠前的作品，视口内的旧作品因而归入新快照第 2 页。用户提交页码 3。分页对账先提交版本 4 第 2 页，随后目标页请求返回 503。待跳转标记清除时，实际已提交状态从 `{version:2,page:1}` 变为 `{version:4,page:2}`，卡片 ID 保留。原因是 `refresh-channel.js:60` 先提交，随后 `page-navigation.js:46,61–64` 的取页和报错已处于新快照。用上方环境变量执行 `node D:/tmp/r275-closing2-r5/failed-jump.cjs`，退出 1。日志 `failed-jump.log` 与截图 `freeze-atomic-before.png`、`freeze-atomic-after.png` 在同一目录。

同一版本归属问题已在 r3 达到 `REVIEW.md` §4.1 熔断线。此次证据定位到分页恢复对新快照的提交，交主控按该条分诊。

## F-05 · 首次绑定默认勾选

**闭合。** `src/server/identity/routes.js:36,50–58` 的候选确认和来源管理共用 `writeBinding`。新建人工绑定、人工改判和人工覆盖自动绑定均进入 `src/server/identity/binding.js:27–32` 的确认分支。`repository.js:295–300` 在同一事务内消费首次确认资格，由已有 `setSelection` 写入选中状态，侧栏读面由 `src/server/artist-panel/query.js:61` 反映。

Chrome 的 `tests/e2e/artist-panel/835-identify-search.spec.js:63` 实测来源管理首绑后，SQLite 勾选集与列表复选框同时选中。定向 Node 真路由覆盖搜索候选确认（`tests/unit/b12/835-compact-prefix-inputs.test.mjs:48`）、首次来源绑定后的取消勾选、追加来源、全部解绑、重复搜索和重新绑定（同文件 L105），以及已移除编号复用后保留文件夹画师用户选择（L151）。既有文件夹首次收录与否认后独立建档两项 640 用例通过。

## 规则覆盖与直接消费方

| seq | 独立运行证据 |
| --- | --- |
| 653 / GM-071 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`，严格与宽松各一次无锚重建并回顶。 |
| 654 / GM-081 | 同文件 L14、L130、L136，真实勾选重建并回顶，两种旧视口响应次序与回顶逆序用例通过。故障出口见 F-02。 |
| 669 / GM-224 | 同文件 L14 配合 `tests/e2e/waterfall/669-name-filter.js`，名称过滤只改侧栏可见行，保持持久化勾选集，瀑布流刷新请求为零。 |
| 672 / GM-250 | `tests/e2e/waterfall/1068-keep-position.spec.js:25` 验证普通刷新跨页保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:39,107` 验证整轮完成无锚回顶。故障出口见 F-02。 |

刷新通道持有文档代次和版本，用导出的就绪方法与同步回调连接分页执行器。跳页与加载更多共用请求、提交和收尾，因共用入口而同时出现 F-02。身份确认共用绑定事务，仓储持有首次确认记录和勾选写面。已检查的新增接口均核对了生产调用方，新增可变状态落在通道实例、SQLite 或已登记的 `store.js`。本轮差异未见新增继承或消费方深读内部字段。跨层义务缺口见 F-02。

Chrome 扩围覆盖封面占位和补齐、来源管理、侧栏重扫菜单、异常过滤、SUP-13 重启、最近一轮布局、黑名单和分页。沿用 r4 的范围，历史夹具中的 seq 24 多页卡片定位与原 `restart-strict.spec.js` 未计入本轮 77 项（对照见 `review-r3.md:51`）。

## 独立门禁与候选指纹

按 Git 路径序数排序，将相对基线变更、未跟踪和删除的 46 个 `src/`、`tests/` 路径写成「路径 空格 小写 SHA-256 或 DELETED」，以 LF 连接，无末尾 LF。审核前后独立计算均与整改报告一致，SHA-256 为 `c8edc645c3c07c190631f3dfaff01604feb70b9322ca94dcccb4a21c2ea2d4be`，HEAD 保持比较基线。

| 门禁 | 实测 |
| --- | --- |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing2-r5/web`，748 模块，18.04 秒，退出 0。Sass 弃用及分块体积提示见 `build.err`。 |
| 定向 Chrome | 系统 Chrome，1 worker，真实回环服务和临时 SQLite，77 通过、0 失败，1.3 分钟，退出 0。`chrome.log` 和 `shots/` 下 105 张截图。独立冻结映射探针结果见 F-02。 |
| 定向 Node | 44 文件，209 通过、0 失败、0 跳过，23.19 秒，退出 0，见 `node-target.log`。 |
| 执行席全仓原始日志 | `D:/tmp/r275-rem-r4-gate-full.log`，2629 项、2628 通过、0 失败、0 取消、1 跳过，488.99 秒。SHA-256 `5c5fa31bbefdba805a9d654344b5d010480df3db13fc213ca088d343584c9f73`，与整改报告一致，stderr 为 0 B。跳过的是既有 r5 B1 外部监听占用构造用例。 |
| 独立全仓 Node | `node --test --test-concurrency=1 --test-reporter=tap` → 2629 项、2628 通过、0 失败、0 取消、1 跳过，430.59 秒，退出 0。跳过项与执行席一致。`full.log` SHA-256 `1dfc531d726a3b119d2d02937f2709db71ab6d69f98bbce1f29fdde659f6204d`，stderr 为 0 B。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1868`。全部退出 0。 |
| 文件体积与差异 | 对 `src/`、`tests/`、`tools/` 按提交钩子后缀检查 1380 个文件，`CODE_COUNT=0`。最大文件 `src/server/identity/repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-closing2-r5/contract.json` → `modules=455 seq=268/5 missing=0 state=21`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |

复跑命令如下。除表中另列的执行席原始日志，日志与输出均在 `D:/tmp/r275-closing2-r5/`。

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-r5/web'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-closing2-r5/shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-r5/e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|640-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js','tests/integration/waterfall/binding.test.js','tests/integration/library/routes.test.js','tests/integration/identity/binding.test.js','tests/unit/waterfall/689-page-navigation.test.js','tests/integration/identity/routes.test.js','tests/integration/identity/repository.test.js','tests/integration/identity/schema-negative.test.js','tests/integration/server/http.test.js'
node --test --test-concurrency=1 --test-reporter=tap @files
node --test --test-concurrency=1 --test-reporter=tap
```

## 结论

F-05 闭合。F-02 的原分页锁死已解除，分页恢复仍因带入后台新发布作品和改变失败跳转的已提交页而阻断。独立 Chrome 回归、定向和全仓 Node、构建、体积及四校验器通过。

CLOSING2_AUDIT_R5: FAIL
