# CLOSING-2 r6 整改报告

范围为 B05 seq 653、654、669、672，整改项为 `review-r6.md` F-02。比较基线为 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。按 r6 审核算法，对相较基线变化的 46 个 `src/` 与 `tests/` 路径生成候选指纹，SHA-256 为 `45ff9f78a0e5acbd7975212f2a0503ca36f73833a3752e30e47db6a182a39f89`。

## F-02 对账断线时收尾已排队的跳页

对账连接重置后，刷新通道已经解除分页阻塞，但原回调仍以浏览器是否追上服务端版本为条件。浏览器保留版本 2，服务端已写入版本 3，导致当时排队的跳页无人重新消费。

- `src/web/waterfall/refresh-channel.js:85–92` 在当前视图的最后一个刷新结束时通知 `onIdle`。对账仍由同文件 L53–57 的刷新竞态处理。核对在途计数、分页阻塞以及重新消费入口后，发现 `track` 原回调是这条路径唯一额外要求版本追平的出口。
- `src/web/waterfall/WaterfallPage.vue:197` 通过既有分页入口重新消费。按 G-CAND-121 与 G-CAND-122，`src/web/waterfall/page-navigation.js:24–53` 使用已提交的文档和版本请求第 2 页，遇到 `409 stale_view` 清理意图与分页槽，由页面 L174–181 显示「冻结视图已失效（HTTP 409）」。已提交版本 2、第 1 页和卡片顺序保留。
- 红态用例先于产品修改运行。Node `688-completion-refresh-race.test.js` 为 11 通过、1 失败，排队用例观测到分页请求为 `undefined`。系统 Chrome 新用例为 1 失败，断线后等候 `/api/waterfall/page` 响应 5 秒超时。Chrome 红态原始日志为 `D:/tmp/r275-closing2-rem-r6/chrome-red.log`。

| seq / 规则 | 实现位置与可运行证据 |
| --- | --- |
| 653 / GM-071 | `src/web/waterfall/refresh-channel.js:101` 无锚重建。 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 验证严格与宽松各重建一次并回顶。 |
| 654 / GM-081、G-CAND-121/122 | `src/web/waterfall/WaterfallPage.vue:340` 回顶，L197 唤醒已排队的跳页。 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:140` 在第三次刷新在途时提交一次页码 2，确认「正在准备第 2 页」及零分页请求。断开第三次刷新后验证只有一次版本 2、第 2 页的真实分页请求，服务端返回 409，准备提示消失，页码框回到 1，保留第 1 页原有卡片顺序。 `tests/unit/web/688-completion-refresh-race.test.js:66` 使用实际冻结仓储验证同一版本差、意图和槽清理以及零回顶。 |
| 669 / GM-224 | `src/web/artist-panel/ArtistPanel.vue:159` 投影视图。 `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 经 `669-name-filter.js` 验证搜索只筛选侧栏、持久化勾选集保持一致且零刷新。 |
| 672 / GM-250 | `src/web/waterfall/refresh-channel.js:38` 构造刷新请求。 `tests/e2e/waterfall/1068-keep-position.spec.js:25` 验普通更新跨页保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:39,107` 验整轮完成回顶。 |

## 最高要求第 2–5 项自证

2. **模块化**。刷新通道的输出都服务于刷新请求的归属与生命周期。分页执行器的输出都服务于翻页请求和收尾。组件用注入回调组合两者，仅调用各自导出的工厂和方法。状态由现有刷新实例、组件和已登记的 `store.js` 持有，新增继承、模块级可变状态和深引用均为零。Node 用例脱离 UI 运行，体积门禁为 `CODE_COUNT=0`。
3. **禁止补丁套补丁**。直接修正刷新通道归零时的既有通知。版本归属、409 提示以及意图清理各沿原有执行路径。
4. **禁止给不存在的东西加判定、校验**。`onIdle` 的直接生产调用方为瀑布流页面。通知范围使用原有视图归属判断与在途计数。队列检查、取页与错误处理由现有分页入口执行。
5. **必须留下良好的修改空间**。在途数仍由刷新通道实例负责。跨通道只传递空闲通知，分页消费同一个已提交快照和同一个跳页意图槽。

## 验证

| 门禁 | 实测 |
| --- | --- |
| 构建 | Vite 转换 748 个模块，耗时 18.73 秒，退出 0。Sass 弃用与分块大小提示见 `build.err`。 |
| 定向 Chrome | 系统 Chrome，真实回环服务与临时 SQLite，1 worker，31 通过、0 失败，41.5 秒，退出 0。沿用 r6 独立审核的六个 spec 和 seq 24 多页卡片定位排除项。 |
| 定向 Node | 5 文件，37 通过、0 失败、0 跳过，退出 0。 |
| 全仓串行 Node | `node --test --test-concurrency=1 --test-reporter=tap` → 2632 项、2631 通过、0 失败、0 取消、1 跳过，424.13 秒，退出 0。跳过项为既有 r5 B1 外部监听占用构造用例。 `full.log` SHA-256 为 `2d6fed0bb8cb7275a83e8bbd6522bdafb549b259ccaa96f8a526107f8ae33fa0`，stderr 为 0 B。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1867`。全部退出 0。 |
| 体积与差异 | 按提交钩子后缀扫描 `src/`、`tests/`、`tools/` 共 1380 个代码文件，`CODE_COUNT=0`，最大 `repository.js` 为 19,957 B。 `git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672 --out D:/tmp/r275-closing2-rem-r6/contract.json` → `modules=455 seq=268/4 missing=0 state=21`，退出 0。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G，退出 0。 |

验证日志、构建和截图位于 `D:/tmp/r275-closing2-rem-r6/`。绿态截图在 `shots/654-selection-rebuild-top/`，序号 16 为在途提示，17 为断线后收到 409 并保留旧页。红态截图在 `shots-red/654-selection-rebuild-top/`，序号 04 记录超时后的悬挂。

```powershell
$run = 'D:/tmp/r275-closing2-rem-r6'
node node_modules/vite/bin/vite.js build --outDir "$run/web"
$env:R275_E2E_WEB_ROOT = "$run/web"
$env:R275_E2E_SCREENSHOTS = "$run/shots"
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output "$run/e2e" 654-selection-rebuild-top 1068-keep-position 688-completion-rescroll waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/688-refresh-body.test.js tests/unit/waterfall/689-page-navigation.test.js tests/integration/waterfall/view.test.js tests/integration/waterfall/binding.test.js
node --test --test-concurrency=1 --test-reporter=tap
```

执行席整改及验证完成，待独立审核。Git HEAD 保持比较基线，暂存区为空。
