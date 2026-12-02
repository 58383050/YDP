# CLOSING-2 独立审核 r6

| 项目 | 范围 |
| --- | --- |
| 批次 | B05 |
| 规则序号 | 653、654、669、672 |
| Git 比较基线 | f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59 |
| 增量审核基线 | `artifacts/closing-2/review-r5.md` |
| 整改记录 | `artifacts/closing-2/rem-r5.md` |

## F-02 冻结分页与失败原子性

**F-02 未闭合。类别为刷新故障后分页意图悬挂，属于 `REVIEW.md` §1.1，违反 G-CAND-121。** 原件要求在当前冻结视图按需读取并自动跳转，失败或取消时清除进行中标记、给出原因、保留原已提交页和画面。G-CAND-122 要求分页沿用原冻结版本，无法取得同版数据时明确失败。原件位于 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:740` 和 L746。

r5 报告的两个具体复现已转绿。用户在对账失败后重新发起跳页或加载更多时，`page-navigation.js:24–49` 直接读取已提交版本，失败分支不提交新视图。`WaterfallPage.vue:174–181` 显示真实 409 或 503 原因。Chrome 的四例确认分页只请求版本 2，刷新请求总数保持 3，旧第 1 页和卡片顺序保留。四项 Node 用例同时核对失败时没有回顶或留下在途槽。

同一对账故障下，已经排队的跳页仍未收尾。用系统 Chrome、真实回环路由及临时 SQLite 让两次勾选回顶逆序交付，浏览器提交版本 2、服务端最后写入版本 3。拦住第三次刷新，在其在途时提交页码 2，确认页码框显示“正在准备第 2 页”，再让该刷新连接重置。独立探针得到以下结果。

| 时点 | 已提交版本／页 | 输入框 | 页码框提示 | 分页请求 | 刷新提示 |
| --- | --- | --- | --- | --- | --- |
| 对账在途，提交页码 2 后 | 2／1 | 2 | 正在准备第 2 页 | 0 | 无 |
| 对账断线，等待提示清除 3 秒后 | 2／1 | 2 | 正在准备第 2 页 | 0 | 刷新失败（Failed to fetch） |
| 再按一次 Enter 后 | 2／1 | 1 | 已清除 | 1，版本 2 的第 2 页，HTTP 409 stale_view | 冻结视图已失效（HTTP 409） |

三时点均保留原卡片顺序，Chrome 无页面异常。首次提交一直显示正在准备，必须重复确认才结束。复跑命令如下，退出 1，断言为 `G-CAND-121: the submitted page is still shown as preparing after reconciliation failed`。日志为同目录的 `queued-jump.log` 和 `queued-jump.err`，三张截图为 `queued-jump-before-failure.png`、`queued-jump-after-failure.png`、`queued-jump-after-retry.png`。

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-r6/web'
node D:/tmp/r275-closing2-r6/queued-jump.cjs
```

`PageInput.vue:104–107` 写入待跳页意图，`WaterfallPage.vue:140–145,160` 把它交给分页。刷新在途时 `page-navigation.js:24–26` 提前返回，未占用分页槽，也未执行分页请求的失败收尾。断线后 `refresh-channel.js:77–91` 将在途数减为零，但因浏览器版本 2 落后于已知服务端版本 3，跳过 `onSynchronized`，因此 `WaterfallPage.vue:197` 无机会重新消费。分页槽一直为空，L144 的监听也不会触发。`PageInput.vue:23–25,48–52,62–64` 由仍存在的跳页意图显示“正在准备”。整改中的 Chrome 用例在 `654-selection-rebuild-top.spec.js:184–197` 同样先提交了跳页，断线后只检查 `data-wf-pending`。该属性在 `WaterfallPage.vue:10` 读取的是分页在途槽，和页码框的跳页意图不同。测试随后用第二次页码操作或加载更多继续验证 r5 的故障路径，漏掉了首个意图。

另跑同版本对照。只发起一次勾选回顶，拦住去往服务端的请求。页码框在刷新在途时提交 2，再断开连接。刷新收尾后，分页自动读取仍有效的版本 1，HTTP 200，提交第 2 页，正在准备提示消失。执行 `node D:/tmp/r275-closing2-r6/queued-jump-same-version.cjs` 退出 0，日志 `queued-jump-same-version.log`，截图 `queued-jump-same-version.png`。

r5 至 r6 删除了分页触发刷新的出口，解决了重新分页时的映射替换和半提交。上述挂起属于同一 F-02 的直接消费路径，仍需按 `REVIEW.md` §4.1 由主控分诊。

## 规则覆盖与直接消费方

| seq／规则 | 独立运行证据 |
| --- | --- |
| 653／GM-071 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`。严格、宽松各发一次无锚重建，均回顶。 |
| 654／GM-081 | 同文件 L14、L130–145。真实勾选写入、重建与回顶通过，锚点响应两种交付顺序通过。对账失败时排队的跳页见 F-02。 |
| 669／GM-224 | 同文件 L14、L34–37 调用 `tests/e2e/waterfall/669-name-filter.js`。名称搜索只改变侧栏可见行，持久勾选集相等，瀑布流刷新请求为零。 |
| 672／GM-250 | `tests/e2e/waterfall/1068-keep-position.spec.js:27` 验普通后台更新跨页保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:34,92` 验整轮完成回顶。 |

单独验证同版数据可用时的成功路径。Chrome 打开版本 1 后，在 SQLite 中发布 40 张排序靠前的历史作品。提交第 2 页、再点加载更多，真实分页端点两次均返回 200，版本仍为 1。第 2 页首张是原作品 41，追加后共 50 张原作品，新增作品混入数为 0，刷新请求为 0。执行 `node D:/tmp/r275-closing2-r6/frozen-success.cjs` 退出 0，沿用上面的构建环境变量。日志 `frozen-success.log`，截图 `frozen-success-after-more.png`。

直接消费方覆盖页码输入、加载更多、勾选、严格切换、黑名单和相似度完成事件。分页执行器的取页、提交和收尾共同对应翻页意图，刷新通道的保位、回顶和对账共同对应刷新归属。页面以注入回调装配两个通道，状态分别保存在组件、刷新通道实例及已登记的 `store.js`。核对两个工厂的生产调用方及快照，新增继承、模块级可变状态和深引用均为零。移除 `reconcileForPage` 后未发现生产读点遗留，跳页和加载更多共用一个分页请求及提交链。两通道在刷新失败时的交接缺口见 F-02。

Chrome 范围沿用 `rem-r5.md` 的六个 spec，排除已在 r5 单独归档的 seq 24 多页卡片定位。本轮另跑上述三项独立探针。

## 独立门禁与候选指纹

审核前对 46 个相较 `f09de67` 变更的 `src/` 和 `tests/` 路径计算指纹，包含未跟踪和删除项。按 Git 路径序数排序，将“路径 空格 小写 SHA-256 或 DELETED”以 LF 连接，无末尾 LF。候选 SHA-256 为 `c711bf2145296a75427832dbe940eb52e3d20029b1733de91243daadc4ae69ee`，与 `rem-r5.md` 一致。全部验证结束后重算相同的 46 个路径，SHA-256 相同。HEAD 仍为比较基线，暂存区为空。

| 门禁 | 独立实测 |
| --- | --- |
| 构建 | Vite 748 模块，18.44 秒，退出 0。Sass 弃用和分块体积提示见 `build.err`。 |
| 定向 Chrome | 系统 Chrome、1 worker、真实回环服务和临时 SQLite，30 通过、0 失败，38.4 秒，退出 0。日志 `chrome.log`，截图目录 `shots/` 共 50 张。另跑两绿一红三项独立探针，红态见 F-02。 |
| 定向 Node | 5 文件，36 通过、0 失败、0 跳过，2.87 秒，退出 0。日志 `node-target.log`。 |
| 执行席全仓原始日志 | 直接读取 `D:/tmp/r275-closing2-rem-r5/full.log` 的 TAP 摘要及用例行，2631 项，2630 通过、0 失败、0 取消、1 跳过，473.89 秒。stderr 0 B。SHA-256 `480b2980afd05ec5f94f74106d79d0045b7453aefe8945fa53fd8e588710bd50`，和整改记录一致。唯一跳过是既有 r5 B1 外部监听占用用例。 |
| 独立全仓 Node | `node --test --test-concurrency=1 --test-reporter=tap` → 2631 项，2630 通过、0 失败、0 取消、1 跳过，472.00 秒，进程退出 0。跳过项与执行席一致。`full.log` SHA-256 `e40362e8fa3eeb926de3adf110b50f8176d18099c210a2c68439abecf800ad4c`，stderr 0 B。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1867`。全部退出 0。 |
| 文件体积与差异 | 按提交钩子代码后缀扫描 `src/`、`tests/`、`tools/` 共 1380 文件。`CODE_COUNT=0`，最大文件 `src/server/identity/repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672 --out D:/tmp/r275-closing2-r6/contract.json` → `modules=455 seq=268/4 missing=0 state=21`，退出 0。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |

审核的构建、日志及截图位于 `D:/tmp/r275-closing2-r6/`。主要复跑命令如下。

```powershell
$run = 'D:/tmp/r275-closing2-r6'
node node_modules/vite/bin/vite.js build --outDir "$run/web"
$env:R275_E2E_WEB_ROOT = "$run/web"
$env:R275_E2E_SCREENSHOTS = "$run/shots"
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output "$run/e2e" 654-selection-rebuild-top 1068-keep-position 688-completion-rescroll waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/688-refresh-body.test.js tests/unit/waterfall/689-page-navigation.test.js tests/integration/waterfall/view.test.js tests/integration/waterfall/binding.test.js
node --test --test-concurrency=1 --test-reporter=tap
```

## 结论

r5 的冻结视图被替换与取页失败前提前提交均已修复。独立 Chrome 仍能复现 F-02 的同一故障链遗漏了断线前排队的跳页。刷新失败后页码框一直显示“正在准备”，用户必须再次确认才收到该跳页的失败结果。按 G-CAND-121 保留 1 项阻断。构建、定向 Chrome 与 Node、独立全仓 Node、文件体积及四校验器均通过。

CLOSING2_AUDIT_R6: FAIL
