# CLOSING-4 · UI 原版视觉对齐独立审核 r2

## 候选与范围

前轮基线为 [ui-align-review.md](ui-align-review.md)，整改说明为 [ui-align-rem-r1.md](ui-align-rem-r1.md)。当前工作树基线 HEAD 为 `9f79dd0`。本轮覆盖 F-01～F-04、R-13～R-16 及整改差异的直接调用方，涉及 seq 24、38、653、654、669、672。用户裁决见 [rulings.md](../B12/rulings.md)。

候选清单记录 `src/`、`tests/`、`tools/` 中的 Git 可见输入及构建配置、规则账、裁决与前轮报告，共 1437 个文件、7835750 B，SHA-256 为 `5e20c615037c231443c03f7dc2a2fd2ac228ef4a32dc3315056b797cd39e4bbe`。清单排除本地 Playwright 配置和已生成的截图。隔离 `main.js` 执行目录的 `src/` 逐文件比对差异为 0。

## 独立执行

- 前端构建运行 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-cl4-audit-r2-20261203-150713/web`，退出 0，749 模块，46.58 秒。观察到 Sass 弃用告警和 Vite 分块大小告警。
- 系统 Chrome `158.0.8127.89` 执行 `node node_modules/@playwright/test/cli.js test --config <运行目录>/playwright.audit.mjs --project chromium --output <运行目录>/results --reporter line 'shell/' 'waterfall/' 'settings/'`，退出 0，`177 passed (2.0m)`。临时配置继承仓库 Chromium 项目，使用三个 worker，由各测试夹具启动本地服务。通过 `R275_E2E_WEB_ROOT` 使用本轮构建，`R275_E2E_SCREENSHOTS` 产出 157 张截图。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1872`。四条均退出 0。
- `src/`、`tests/`、`tools/` 按钩子代码后缀统计，`CODE_COUNT=0`。`node tools/export-contract.mjs --seqs 24,38,653,654,669,672 --out <运行目录>/contract.json` → `modules=458 seq=270/6 missing=0 state=21`。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 个文件并与 ZIP 对照。冻结原件 SHA-256 为 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`。
- 临时运行目录为 `D:/tmp/r275-cl4-audit-r2-20261203-150713`。独立 Chrome 探针使用 `R275_E2E_WEB_ROOT=<运行目录>/web`，在仓库调用 `node <运行目录>/probe.mjs`，浏览器仅允许回环请求，确认 `CHROME_NON_RESOURCE_ERRORS []`。`six-tag-types.png`、`r16-real-main.png` 分别记录详情标签和真实服务角标。
- 定向 `node --test` 运行九份适配器、元数据、来源优先级、瀑布流排序、外链、下载旋转落盘和 R-16 状态相关文件，41 通过、0 失败，见 `focused-node.log`。
- `node --test --test-concurrency=1` → 退出 0，`2642 tests / 2641 pass / 0 fail / 1 skipped`，680.02 秒。跳过项为 `tests/unit/platform/port-qualification.test.js:204` 的 `r5 B1 监听不过`，原因是本机候选口占用使该负向场景无法构造。见 `node.log`。

## 问题复核与联动检查

### F-01 · R-13 标签分类配色部分恢复，仍有缺口

`src/server/platform/adapters/yandere.js:69–95` 请求并接收标签类型，经 `record-fetcher.js:91`、`metadata.js:19–26,55–56,73–114`、`waterfall/repository.js:88` 送入详情。`r13-visual-alignment.spec.js:80` 独立实跑通过，画师、版权、角色及普通标签四类已区分。

冻结原件 `Yande.re 瀑布流浏览-0.37.5.user.js:7352–7358,7370–7385,9624` 为圆社 `circle` 和瑕疵 `faults` 声明 `#26C6DA` 和 `#AB3B3Ada`，并把分类色送入详情胶囊。候选在 `src/web/waterfall/PreviewToolbar.vue:68,132–140` 收到两类事实，`:244–261` 为画师、版权、角色指定分类色。探针经本地 Y 响应、真实抓取适配器、入库与详情渲染，输出 `circle_tag`、`fault_tag` 和 `normal_tag` 均为 `rgb(194, 231, 255)`。DOM 分别有 `tag_type_circle`、`tag_type_faults`、`tag_type_general`。F-01 继续开放，类别为现行视觉义务缺失（REVIEW §1.1）。

### F-02 · Y 悬停打开入口闭合

`src/web/waterfall/CardActions.vue:3,43–44` 显隐按 `postPageHref(card)`，`WaterfallCard.vue:112–114` 经 `external-links.js:30–35,50–53` 打开平台作品页。`tests/e2e/waterfall/r13-visual-alignment.spec.js:142` 使用 `origin_url=NULL` 的 Y 4100，系统 Chrome 实际点击并创建新标签，地址为 `https://yande.re/post/show/4100`、`window.opener` 为 `null`。右键内容回链仍依自己的字段，Y 内容回链与作品 ID 的定向回归通过。

### F-03 · 旋转图标前景与动作条遮罩闭合

`src/web/waterfall/WaterfallCard.vue:21,116–133` 从已加载封面取像素，经 `foreground-color.js:19` 计算并传给 `CardActions.vue:13`。`tests/e2e/waterfall/rotate-download.spec.js:47` 分别用全白、全黑封面，实测前景 `rgb(0, 29, 53)`、`rgb(255, 255, 255)`，动作条 `rgba(0, 0, 0, 0.4)` 和 `blur(10px)`。同组旋转身份、下载角度及原件遮罩用例通过。

### F-04 · 整改报告的 seq 映射闭合

整改报告将 seq 38 归还 G-CAND-43 的定位与两项禁止义务。`38-page-input.spec.js:183` 对应 seq 117 的页码输入合法性，放在页码回归下核验。seq 672 新增普通后台更新保位与相似度整轮重排证据。Chrome 独立结果见本报告 seq 对照。工作副本第 25、39 行及 B05 `rule-table.md` 仍有旧封面定位指针，记账回填列为既有待办，需以本轮右键证据为准。

### F-05 · R-16 下载任务角标在真实组合根丢失

`src/server/main.js:205,386,390` 将 `createDownloadWiring()` 返回值交给 HTTP。`src/server/wiring/download-domain.js:126–134` 的返回面缺少 `cardStatesOf`，导致 `src/server/http/routes.js:195–200` 注入 `null`，`src/server/waterfall/routes.js:89–105` 回送空任务态。该接线还存在参数形状不一致。HTTP 注入的是函数 `download.cardStatesOf`，路由在第 92 行调用 `cardStates?.statesOf(items)`，函数形状会触发 `TypeError: cardStates?.statesOf is not a function`。

探针在临时真库创建失败任务，以独立构建和隔离的 `main.js` 启动。库内 `workId=3` 状态为 `failed`，真实下载投影也给出 `[["3#","failed"]]`。系统 Chrome 请求同一个卡片端点得到 HTTP 200、`taskState:null`，失败卡片角标列表为空。调用真实路由并传入 HTTP 所用的函数形状，复现上述 TypeError。候选 `tests/e2e/waterfall/r16-status-colors.spec.js:18,29–43` 替换了状态端点响应，覆盖前端取色。类别为生产跨层契约断裂（REVIEW §1.1、§1.2），与 r1 之后新增的 R-16 接线直接相关。

### F-06 · R-16 成功角标文案与裁决不符

`artifacts/B12/rulings.md:321` 指定绿色成功角标文案「已保存」。`src/web/waterfall/download-badge.js:18` 返回「已下载」，`tests/e2e/waterfall/waterfall.spec.js:255–256` 也断言「已下载」。隔离 `main.js` 连同实际本地文件在系统 Chrome 输出 `success={"label":"已下载","background":"rgb(76, 175, 80)"}`。绿色已通过，文案义务仍缺失（REVIEW §1.1）。

### F-07 · 整改引入仅由测试消费的公开面与分支

`src/server/platform/works/metadata.js:65–66,118` 新增并公开 `tagTypesOf`。运行 `rg -n '\btagTypesOf\b' src tests tools`，除定义和导出外只有 `tests/unit/platform/works-metadata.test.js:109,133,136` 读取。生产瀑布流在 `src/server/waterfall/repository.js:88` 已经由 `tagFactsOf` 一次取得标签和分类。类别为只供测试读取的公开面（REVIEW §1.4）。

同类调用面见 `src/web/waterfall/foreground-color.js:5–12`。`rg -n 'adaptiveForeground\(' src tests` 显示生产调用方只有 `WaterfallCard.vue:126`，从画布像素构造 RGB 对象。保留的十六进制字符串分支只由 `tests/unit/waterfall/req-d019-1-foreground.test.js:13–17` 驱动。全白、全黑封面的真实路径由 RGB 用例与 Chrome 覆盖。

## 其余裁决验证

- **R-13**。系统 Chrome 通过 `tests/e2e/shell/654-r13-topbar.spec.js:4` 和 `tests/e2e/waterfall/r13-visual-alignment.spec.js:10,80`，覆盖顶栏计数及画师胶囊、Justified 等高行与 8 px 间距、悬停三个按钮及 2/3/4 档位、设置抽屉和详情控件。Justified 由用例显式选择。`tests/integration/download/738-redownload-tier-angle-rot.test.js` 验证档位 3、角度文件及真实临时落盘。
- **R-14**。`src/server/platform/source-priority-defaults.js:2–8` 为图片和标签共用 `Y > P > D` 子序列，名称维另保留 `Y > D > P`。优先解析器、标签转移和真实瀑布流行验证均通过，见 `tests/unit/platform/priority.test.js:81`、`tests/unit/platform/works-metadata.test.js`、`tests/integration/waterfall/sort-key.test.js:5`。
- **R-15**。`src/web/waterfall/external-links.js:8–26,45–48` 生成 Pixiv 编码路径。`tests/e2e/waterfall/tag-display.spec.js:205` 的点击参数回归通过，独立探针使用原生新标签确认地址 `https://www.pixiv.net/tags/%E6%A5%B5%E4%B8%8A%E3%81%AE%E4%B9%B3%20%2F%20test/artworks` 且 `openerIsNull:true`。目标页面由本地拦截响应。
- **R-16 分组**。`src/server/waterfall/view.js:29–46` 从同一簇成员集合投影数量，`src/web/waterfall/WaterfallCard.vue:30–31` 渲染右上角。`tests/e2e/waterfall/cluster.spec.js:19` 通过，三张卡各显示 `3`，无「对照 · N」和折叠开关。隔离运行页面也未出现右下角下载汇总框。

## seq 证据对照

| seq 与权威规则 | 独立 Chrome 证据 |
| --- | --- |
| 24 · G-CAND-29、GM-114 | `src/web/waterfall/CardContextMenu.vue:18` → `WaterfallPage.vue:357` → `src/server/waterfall/routes.js:76–84`。`tests/e2e/waterfall/waterfall.spec.js:202` 单卡定位；`24-paging.spec.js:129` 单独核对 p0、p1 对应路径。 |
| 38 · G-CAND-43 | `tests/e2e/waterfall/waterfall.spec.js:169,187` 核对来源 URL 与本地路径的复制入口缺席，`:202` 和 `24-paging.spec.js:129` 核对保留的定位。 |
| 653 · GM-071 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 实际滚动后严格、宽松各重建一次并回顶。 |
| 654 · GM-081 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,136,140` 核对勾选回顶与在途响应、排队分页。 |
| 669 · GM-224 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 核对搜索只改侧栏，勾选集合和瀑布流范围稳定。`tests/e2e/shell/654-r13-topbar.spec.js:4` 核对被搜索隐藏的勾选项仍在胶囊中。 |
| 672 · GM-250 | `tests/e2e/waterfall/1068-keep-position.spec.js:27` 跨页普通后台更新保留当前作品；`688-completion-rescroll.spec.js:34,85–86,92` 核对整轮重排的无锚回顶；`654-selection-rebuild-top.spec.js:14,48` 核对手动勾选、筛选回顶。 |

定位用例使用临时真库、本地文件、HTTP 和 Explorer 进程调用记录，Windows 资源管理器窗口由注入桩隔离。`1068` 和 `688` 分别观察普通更新及整轮完成对实际浏览位置的结果。

## 五项判据

1. **功能完整**。六个 seq 均有独立证据。R-13 圆社、瑕疵配色仍缺失，R-16 任务角标和成功文案存在阻断。
2. **模块化**。下载任务态读面移走后只影响卡片下载状态投影。标签类型读写聚在作品元数据，标签样式在详情工具条。复核范围内无新增继承或未登记模块级可变状态，`CODE_COUNT=0`。下载读面与 HTTP 路由的函数签名须统一，见 F-05。
3. **唯一业务实现**。四类已呈现标签经同一元数据列和详情渲染。打开平台作品页、计算旋转前景和读取相似簇成员均可追到单一实现。R-16 接线已按 F-05 揭示实际运行差异。
4. **真实调用面**。标签事实和前景色各有实际生产路径，仅由测试消费的公开面与字符串分支见 F-07。
5. **修改空间**。标签名与类型存同列，相似组大小与分组成员同源，成功角标文案集中于 `statusBadge`。下载状态需从下载域到 HTTP 使用一致的调用契约，避免在卡片层另推任务事实。

## 结论

F-02、F-03、F-04 已闭合。F-01 继续开放，本轮新增阻断 F-05、F-06、F-07，共四项。前端构建、Chrome 三组用例、全仓串行测试、体积与四校验器均已运行，独立临时真库和 Chrome 探针复现了候选套件漏检的义务缺口。

CLOSING4_AUDIT_R2: FAIL
