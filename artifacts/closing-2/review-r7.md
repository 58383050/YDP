# CLOSING-2 独立审核 r7

- 审核范围为 B05 seq 653、654、669、672。Git 比较基线为 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`，增量基线为 `review-r6.md`，整改记录为 `rem-r6.md`。
- 将 46 个变更路径按 r6 清单顺序重算 SHA-256，得到 `45ff9f78a0e5acbd7975212f2a0503ca36f73833a3752e30e47db6a182a39f89`，与整改记录一致。对比 r6 的逐路径哈希，本轮变更涉及 `WaterfallPage.vue`、`refresh-channel.js`、`654-selection-rebuild-top.spec.js` 和 `688-completion-refresh-race.test.js`。
- 验证完成后重算 46 个路径，指纹相同。HEAD 保持比较基线，暂存区为空。

## F-02 复核

**F-02 已闭合。** 问题类别为对账断线后跳页意图悬挂，对应 `REVIEW.md` §1.1。G-CAND-121 要求跳页失败时结束正在准备状态、给出原因并保留已提交页。G-CAND-122 要求按冻结版本取页。原件位于 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:740,746`。

独立 Chrome 探针沿用 r6 的两次勾选回顶逆序交付流程。浏览器提交版本 2，真实回环服务与临时 SQLite 对应的服务端已生成版本 3。第三次对账刷新在途期间只提交一次页码 2，确认界面提示“正在准备第 2 页”、分页请求为零，再重置刷新连接。

| 探针 | 实际结果 |
| --- | --- |
| 整改前构建 `D:/tmp/r275-closing2-rem-r6/web-red` | 首次分页响应等待 5 秒超时，退出 1。空闲后分页请求仍为零，“正在准备第 2 页”仍在，页码输入保留 2。 |
| r7 独立构建 | 退出 0。断线后自动发出一次版本 2、第 2 页的分页请求，真实路由返回 `409 stale_view`。提示“冻结视图已失效（HTTP 409）”，准备提示消失，输入框恢复 1。仍显示已提交版本 2、第 1 页和原 40 张卡片的相同顺序，刷新总数保持 3，无浏览器页面异常。 |
| 对账断线后冻结版本仍有效 | 退出 0。只提交一次，自动请求版本 1 并得到 HTTP 200，第 2 页首张为原作品 41，准备提示消失。 |
| 冻结后发布 40 张排序靠前的新记录 | 退出 0。跳页和加载更多分别返回 HTTP 200，视图保持版本 1。第 2 页首张为原作品 41，追加后共 50 张原作品，新发布作品混入数为零，刷新请求为零。 |

`refresh-channel.js:81–92` 在当前视图的在途刷新归零后解除分页阻塞并发出 `onIdle`，`WaterfallPage.vue:157–200` 将该通知接到现有 `consumeSeek`。`page-navigation.js:24–53,58–72` 以已提交的快照发起分页。失败时清理本次意图、释放分页槽，`PageInput.vue:23–25,48–52` 随意图清理收起准备提示并回写真实页码。只有分页成功才提交画面和滚动。对账期间刷新通道继续按现有版本判定执行对账，范围代次与销毁守卫仍适用。

截图复核观察。画师侧栏展开时，现有侧栏覆盖左侧错误文案，整改前构建与 r7 均可见这一布局。关闭侧栏后用相同断线流程实拍，409 原因可读，页码输入已恢复为 1。该布局沿用既有提示位，列为观察。

## 规则覆盖与直接消费方

| seq | 原件义务与本轮可运行证据 |
| --- | --- |
| 653／GM-071 | 严格、宽松两次切换各发一次无锚重建并回顶。Chrome `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`。 |
| 654／GM-081 | 手动勾选写入实际勾选集，重建后回到首屏。Chrome 同文件 L14、L130–142 覆盖常规重建、两种响应顺序、对账成功和对账断线时排队跳页收尾。 |
| 669／GM-224 | 搜索仅筛选侧栏可见行。Chrome 同文件 L14 经 `669-name-filter.js` 检查持久勾选集保持相等，并检查瀑布流没有刷新请求。 |
| 672／GM-250 | 普通刷新携带视口锚，作品从第 1 页重排至第 2 页时仍保位。Chrome `1068-keep-position.spec.js:27` 以名单保存触发真实保位刷新。Chrome `688-completion-rescroll.spec.js:34,92` 验证整轮完成走无锚刷新并回顶。 |

直接消费方包括页码输入、加载更多、画师勾选、严格切换、黑名单刷新和相似度完成订阅。Chrome 覆盖两个分页入口在断线后的 409 和 503、迟到响应被丢弃，以及多文档各自分页。Node `688-completion-refresh-race.test.js:66` 以实际冻结仓储验证排队意图收尾，检查取页参数、失败提示、旧画面、意图槽、分页槽和回顶次数。

最高要求 2–5 核对。刷新工厂的请求、归属、在途计数和空闲通知共同服务于刷新生命周期。分页工厂的跳页、追加与意图清理共同服务于分页。移走各自职责时相应输出一起失去调用目的。两工厂经页面注入回调组合，`onIdle` 与 `isPageBlocked` 均有直接生产读点。刷新状态留在工厂实例内，页码意图由既有 `store.js` 管理。本轮没有新增继承、深引用或模块级可变状态。更改沿用同一在途计数、单一取页入口和单一意图槽，版本追平仍由刷新通道负责。

## 独立验证

日志、构建、归属快照、探针和截图位于 `D:/tmp/r275-closing2-r7-audit/`。独立 Chrome 沿用 r6 六个相关 spec 和系统 Chrome，覆盖范围沿用 seq 24 多页卡片定位的排除项。另运行上表四项探针及侧栏关闭后的截图取证。

| 门禁 | 实测 |
| --- | --- |
| 构建 | Vite 转换 748 个模块，18.00 秒，退出 0。 |
| 定向 Chrome | 31 通过、0 失败，40.7 秒，退出 0。自动截图 55 张。排队用例见 `chrome.log` 第 10 行。 |
| 定向 Node | 5 文件，37 通过、0 失败、0 跳过，退出 0。 |
| 四校验器 | `verify-batch-plan.mjs` → `PASS V1–V7`，`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`verify-readers.mjs` → `PASS ZERO-READER keys=1867`。全部退出 0。 |
| 20 KB 上限及差异检查 | 按提交钩子后缀扫描 `src/`、`tests/`、`tools/` 共 1380 文件，`CODE_COUNT=0`，最大 `src/server/identity/repository.js` 为 19,957 B。`git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672 --out D:/tmp/r275-closing2-r7-audit/contract.json` → `modules=455 seq=268/4 missing=0 state=21`，退出 0。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |
| 执行席原始全仓日志 | 直接核对 `D:/tmp/r275-closing2-rem-r6/full.log`。SHA-256 `2d6fed0bb8cb7275a83e8bbd6522bdafb549b259ccaa96f8a526107f8ae33fa0` 与整改记录一致。2632 项，2631 通过、0 失败、0 取消、1 跳过，424.13 秒。第 15146 行为排队回归用例通过，第 12368 行为既有 r5 B1 外部监听占用用例跳过，`full.err` 为 0 B。 |
| 独立全仓 Node | 2632 项，2631 通过、0 失败、0 取消、1 跳过，425.05 秒，退出 0。排队回归用例通过，跳过项与执行席一致。独立 `full.log` SHA-256 `d2c61ecb6861a636c73052824e27c9bcc6af6a6c4186729229993702d5ea459c`，`full.err` 为 0 B。 |

复跑命令在仓库根目录执行。

```powershell
$run = 'D:/tmp/r275-closing2-r7-audit'
node node_modules/vite/bin/vite.js build --outDir "$run/web"
$env:R275_E2E_WEB_ROOT = "$run/web"
$env:R275_E2E_SCREENSHOTS = "$run/shots"
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output "$run/e2e" 654-selection-rebuild-top 1068-keep-position 688-completion-rescroll waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/688-refresh-body.test.js tests/unit/waterfall/689-page-navigation.test.js tests/integration/waterfall/view.test.js tests/integration/waterfall/binding.test.js
node --test --test-concurrency=1 --test-reporter=tap
node "$run/green/queued-jump.cjs"
node "$run/queued-jump-same-version.cjs"
node "$run/frozen-success.cjs"
node "$run/green-panel-closed/queued-jump.cjs"
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-rem-r6/web-red'
node "$run/red/queued-jump.cjs"
```

对照截图为 `green/queued-jump-before-failure.png`、`red/queued-jump-after-failure.png` 及 `green-panel-closed/queued-jump-after-failure.png`。

## 结论

上轮唯一阻断 F-02 已关闭。四个 seq 均有本轮独立运行证据，回归验证、全仓测试与结构门禁通过。审核范围内新增阻断 0 项，布局观察 1 项。

CLOSING2_AUDIT_R7: PASS
