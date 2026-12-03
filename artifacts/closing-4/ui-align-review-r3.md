# CLOSING-4 · UI 原版视觉对齐独立审核 r3

## 候选与范围

批次 B05，seq 24、38、653、654、669、672。以上一轮独立报告 `artifacts/closing-4/ui-align-review-r2.md` 为基线，核对 `ui-align-rem-r2.md` 的四项整改及其直接消费方。

候选是 HEAD `9f79dd0d87a14676f520bbee3a45175d0a2e4788` 上的当前工作树。`src/`、`tests/` 共 1,405 个文件（排除测试生成截图），6,925,436 B，SHA-256 清单指纹 `6759760114995c40a05d4f33c09e159d1f2c181a1a9ae09c9b70f96505f6550c`。隔离副本逐文件与工作树验同。对比 r2 清单，产品改动为九个文件，另有十五个测试文件改动。本轮清单也收录了 r2 排除的 `tests/e2e/.local-verify.config.js`，实际运行使用独立配置。

## 四项阻断复核

### F-01 · Y 站六类详情标签

冻结原件第 7352–7358、7370–7385、9624 行给出 `circle`、`faults` 的类型和色值。候选 `src/web/shell/tokens.json:122–123` 使用 `#26C6DA`、`#AB3B3Ada`，经 `PreviewDialog.vue:107–108` 注入，`PreviewToolbar.vue:263–272` 将底色落在对应分类。系统 Chrome 用例 `tests/e2e/waterfall/r13-visual-alignment.spec.js:80,125–136` 经本地 Y 响应、真实适配器与元数据入库后打开详情。断言覆盖 artist `rgb(255, 220, 176)`、copyright `rgb(249, 213, 255)`、character `rgb(196, 255, 199)`、general `rgb(194, 231, 255)`、circle `rgb(38, 198, 218)`、faults `rgba(171, 59, 58, 0.855)` 及对应类名。Chrome 最终日志第 134 行记录通过。F-01 关闭。

### F-05 · 真实组合根接线闭合，切换筛选后角标丢失

`src/server/main.js:205,386,390` 装配下载域与 HTTP。`src/server/wiring/download-domain.js:132` 返回 `domain.cardStatesOf`，`src/server/http/routes.js:195–200` 注入同一函数，`src/server/waterfall/routes.js:89–105` 按 `(items)` 调用。`tests/e2e/waterfall/r16-status-colors.spec.js:76–131` 用真实 `main.js`、临时库和未经替换的状态端点，检查失败任务投影和红色「失败」角标。独立探针首屏复现正确输出 `BEFORE {"badge":"失败","background":"rgb(255, 82, 82)","stateRequests":3}`，上轮丢失接线与函数签名错误均已闭合。

**新增阻断 F-08 · R-16 角标在正常筛选重建后丢失（REVIEW.md §1.1、§1.2）。** 新接通的 `taskState` 仅由 `src/server/waterfall/routes.js:105` 的状态端点出料。点击「宽松」时，`src/web/waterfall/WaterfallPage.vue:327–343` 发起视图重建，`:304–316` 用 `payload.items` 替换卡片。`src/server/waterfall/view.js:41–46` 的视图快照没有任务态。`WaterfallPage.vue:212,385–393` 的同步由下载事件触发，旧卡重建时没有恢复这项数据。此处直接消费本轮接通的 `taskState`，卡片仍可见且失败事实持续，角标消失。

复现命令在 `D:/tmp/r275-cl4-audit-r3-4xRMqf/candidate` 执行 `node probe-refresh.mjs ../after-refresh.png`。探针通过真实下载仓库播种失败任务，启动隔离 `main.js`，系统 Chrome 仅访问回环服务。首屏显示红色「失败」后点「宽松」，输出 `AFTER {"refreshHttp":200,"refreshWork":3,"cardVisible":true,"badgeCount":0,"browserStateRequests":3,"projectionHttp":200,"taskState":"failed"}`。页面的状态请求数保持 3，之后主动查询同一真实端点仍返回 `failed`。相同命令重跑得到相同结果，见 `probe-refresh.log`。涉及 `src/web/waterfall/download-badge.js:16–20` 和 `WaterfallCard.vue:32,100–101` 的角标消费契约。

### F-06 · 成功角标文案

`artifacts/B12/rulings.md:321` 指定绿色「已保存」。`src/web/waterfall/download-badge.js:18` 出料「已保存」，`WaterfallCard.vue:32,284–286` 按 `downloaded` 呈现。`tests/e2e/waterfall/waterfall.spec.js:220,255–263` 检查真实本地存在的图在亮/暗主题都取 `rgb(76, 175, 80)`，并断言文案。`tests/unit/waterfall/r16-status-badge.test.js:6–12` 核对同一函数的状态输出。两者均通过，F-06 关闭。

### F-07 · 仅由测试消费的读面与分支

`rg -n '\btagTypesOf\b' src tests tools` 退出 1，零匹配。`src/web/waterfall/foreground-color.js:5–15` 只接收 RGB 分量。`rg -n 'adaptiveForeground\(' src tests` 显示唯一生产调用方 `WaterfallCard.vue:126` 和三组像素断言 `tests/unit/waterfall/req-d019-1-foreground.test.js:12–14` 均传 `{r,g,b}`。原点名的导出和十六进制分支均已删除。

同一整改面的标签公开 API 仍有测试专用入口，属 `REVIEW.md` §1.4。`src/server/platform/works/metadata.js:60–62,113` 保留 `tagsOf` 并将其公开，实际只做 `tagFactsOf(workId).tags`。`rg -n '\btagsOf\b' src tests tools` 在生产目录仅命中定义和返回对象，在测试目录命中 `tests/unit/platform/works-metadata.test.js:41,109,112–119` 等调用与断言。`rg -n 'createMetadata\(' src` 确认两个生产装配点分别消费 `applyTagsFromVisit`（`metadata.js:15,22`）和 `tagFactsOf`（`waterfall/repository.js:17,88`）。对照 `git show HEAD:src/server/waterfall/repository.js` 可见 `tagsOf` 原有生产消费者，此轮候选改走合并标签投影后留下了仅供测试消费的包装。r2 快照已包含该包装，`ui-align-rem-r2` 本轮还修改了同一返回对象及 `works-metadata.test.js:109` 的公开契约断言。按同一问题类别复核，F-07 的前景分支关闭，标签读面整改仍有一处同类缺口。

## seq 回归证据

下列用例均在系统 Chrome 的最终整组运行中通过。规则编号以 `ledger/BATCH_PLAN.csv:25,39,654–655,670,673` 定位。

| seq | 规则与实际证据 |
| --- | --- |
| 24 | G-CAND-29、GM-114。`tests/e2e/waterfall/waterfall.spec.js:202` 点击卡片右键定位并检查 Explorer 启动参数。`24-paging.spec.js:129` 分别核对同作品 p0、p1 的定位路径。 |
| 38 | G-CAND-43。`tests/e2e/waterfall/waterfall.spec.js:169,187,202` 核对来源 URL 复制与本地路径复制入口缺席，右键定位仍可触发。 |
| 653 | GM-071。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 实际滚动后切换严格、宽松，各重建一次并回顶。 |
| 654 | GM-081。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131,136,140` 核对手动改变选中画师回顶、两种响应顺序和后续分页。 |
| 669 | GM-224。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 核对搜索只过滤侧栏，选中范围与瀑布流稳定。`tests/e2e/shell/654-r13-topbar.spec.js:4` 验证侧栏隐藏勾选画师后顶栏胶囊保持正确。 |
| 672 | GM-250。`tests/e2e/waterfall/1068-keep-position.spec.js:27` 核对普通后台更新跨页后保位；`688-completion-rescroll.spec.js:34,92` 核对整轮完成不带锚且回顶；`654-selection-rebuild-top.spec.js:14,48` 核对手动切换回顶。 |

## 独立运行门禁

- 前端在隔离候选中运行 `node node_modules/vite/bin/vite.js build --outDir dist/web`，749 modules，16.65 秒，退出 0。Vite 的 app root 为 `src/web`。我首轮把相对 `--outDir` 当成候选根目录相对路径，导致部分夹具读取空的目标目录。将本轮构建产物移到隔离候选的 `dist/web` 后重跑全组，工作树的 `dist/` 未参与验证。构建日志有 Sass 弃用与 Vite 分块体积告警。
- Chrome 158.0.8127.89。隔离候选运行 `node node_modules/@playwright/test/cli.js test --config playwright.audit.mjs --project chromium --output ../results-final --reporter=list,json shell/ waterfall/ settings/`，`178 passed (1.6m)`，退出 0。临时配置沿用仓库 Chromium 项目，使用三 worker，由用例夹具各启本地服务。首轮路径错误造成 7 项失败，纠正后同组全过。最终产物在 `D:/tmp/r275-cl4-audit-r3-4xRMqf`，`chrome-final.log` 为逐例日志，`chrome-final.json` 为机读报告，`shots-final/` 有 158 张夹具截图，另有 13 张设置用例截图。
- 定向 `node --test` 运行作品元数据、RGB 前景、下载角标、任务状态和 Pixiv 组合装配五个文件，17 通过、0 失败。
- 全仓串行首轮为 2,641 项，2,639 通过、1 失败、1 跳过，552.89 秒。`tests/integration/b12/888-preview-detail-rotates.test.mjs:24` 在错误静态目录下等待瀑布流超时。正确指定本轮构建产物后，该用例在全仓复跑中通过（2.32 秒）。
- 独立副本 `node-candidate/` 中最终运行 `node --test --test-concurrency=1`，2,641 项，2,640 通过、0 失败、1 跳过，448.55 秒，退出 0，见 `node-final.log:2701–2709`。跳过项为 `tests/unit/platform/port-qualification.test.js:204` 的监听失败场景，候选端口被占用导致本机无法构造该条件，见日志第 2115–2116 行。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1872`。四条均退出 0。读面校验器同时将 `createMetadata.tagsOf` 列为 `TEST_ONLY (src=0 tests=9)`，上节按实际调用面核对。
- `Get-ChildItem src,tests,tools -Recurse -File` 按提交钩子后缀和 `> 20000 B` 过滤，`CODE_COUNT=0`，`src/server/main.js` 为 19,869 B。`node tools/export-contract.mjs --seqs 24,38,653,654,669,672 --out <临时目录>/contract.json` → `modules=458 seq=270/6 missing=0 state=21`。
- 需求包离线核查 `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 个文件，ZIP 对照通过。冻结原件 SHA-256 为 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`。

## 五项判据与结论

1. **功能完整**。六个 seq 各有独立浏览器证据。F-01 和 F-06 关闭，F-05 的两处接线缺陷关闭。F-08 证明存续的失败任务在视图重建后丢失角标，R-16 展示义务仍有阻断。
2. **模块化**。标签事实在作品元数据域投影，详情工具条只负责展示。下载域经组合根提供函数，瀑布流仅按签名消费。移走该下载读面只失去任务态投影，文件状态仍由原本的图库读面负责。九个本轮改动的产品文件未增 `extends` 或未登记模块级可变状态。`CODE_COUNT=0`。
3. **禁止补丁套补丁**。成功文案由一个角标函数出料，六类配色来自详情样式，任务态的生产事实来自下载域。F-08 表明任务事实在不同视图进入路径的交付不一致。
4. **禁止给不存在的东西加判定、校验**。十六进制分支和 `tagTypesOf` 已删。F-07 同一元数据返回面的 `tagsOf` 仅在测试中消费。
5. **必须留下良好的修改空间**。标签与分类共用同列和 `tagFactsOf`，颜色值集中在 token，角标文案集中在 `statusBadge`。`tagsOf` 是同一投影的冗余公开面，移走它对生产方没有影响。

F-01、F-05 的原接线问题、F-06 闭合。F-07 的两处点名代码已移除，同一标签读面仍有测试专用入口。F-08 经两次独立系统 Chrome 实测复现。当前候选存在两项阻断。

CLOSING4_AUDIT_R3: FAIL
