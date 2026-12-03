# CLOSING-4 整改 r3

批次 B05，seq 24、38、653、654、669、672。范围为独立审核 r3 遗留的 F-08 和 F-07。

## 整改证据

- **F-08**　`WaterfallPage.vue:187–194` 在刷新通道成功提交新视图后调用既有 `syncDownloadStates()`，复用相同端点及版本与响应顺序保护。普通刷新、严格／宽松和勾选回顶共用这条提交路径。`tests/e2e/waterfall/r16-status-colors.spec.js:150` 使用真实 `main.js`、临时数据库及真实下载状态端点。在首屏角标出现后关闭测试页的 SSE 连接，避免后续事件掩盖筛选重建的行为。修复前单跑此例，宽松重建版本更新、原卡片仍可见，随后角标断言报 `element(s) not found`，`1 failed`。
- **F-07**　将标签断言迁至 `tagFactsOf(workId).tags` 后先运行作品元数据单测，`tests/unit/platform/works-metadata.test.js:109` 的公开接口断言因仍含 `tagsOf` 失败。已删除 `metadata.js:109` 返回面中的包装和对应函数，并迁移另外四个测试文件的调用。`rg -n '\btagsOf\b' src tests tools` 返回 1，零匹配。

## seq 回归证据

| seq | 系统 Chrome 已通过的用例 |
| --- | --- |
| 24 | `tests/e2e/waterfall/waterfall.spec.js:202` 验证右键定位走既有端点，`tests/e2e/waterfall/24-paging.spec.js:129` 验证多页卡片各自定位。 |
| 38 | `tests/e2e/waterfall/waterfall.spec.js:187` 验证无路径复制，`:202` 验证右键定位可用。 |
| 653 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48` 验证严格、宽松各重建一次并回顶，`tests/e2e/waterfall/r16-status-colors.spec.js:150` 验证宽松重建后失败角标仍显示。 |
| 654 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,131,136,140` 验证手动勾选回顶与交错响应后的分页。 |
| 669 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 验证名称搜索只筛选侧栏，`tests/e2e/shell/654-r13-topbar.spec.js:4` 核对顶栏选中画师。 |
| 672 | `tests/e2e/waterfall/1068-keep-position.spec.js:27` 验证普通刷新保位，`tests/e2e/waterfall/688-completion-rescroll.spec.js:34,92` 验证整轮完成回顶，`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14` 验证手动勾选回顶。 |

## 验证门禁

- 在隔离副本运行 `node node_modules/vite/bin/vite.js build --outDir <隔离副本>/dist/web`，转换 749 个模块，17.69 秒完成。日志包含 Sass 弃用和 Vite 分块体积告警。
- 系统 Chrome `158.0.8127.89`。在隔离副本运行 `node node_modules/@playwright/test/cli.js test --config playwright.isolated.mjs --project chromium --output <临时目录>/results-green --reporter=list,json shell/ waterfall/ settings/`，`179 passed (1.7m)`，退出 0。分组为 shell 20、waterfall 110、settings 49，失败、跳过、重试通过均为 0。隔离配置沿用仓库 Chromium 项目，设置 3 个 worker，由用例启动本地服务。[修复前失败日志](D:/tmp/r275-cl4-rem-r3-21d8c67f/chrome-red-confirmed.log) · [修复后整组日志](D:/tmp/r275-cl4-rem-r3-21d8c67f/chrome-green.log)
- 新增用例交互截图。[切换前](D:/tmp/r275-cl4-rem-r3-21d8c67f/shots-green/r16-status-colors/03-653-R-16-真实-main.js-切换宽松筛选重建后保留失败角标-before-filter.png) · [切换后](D:/tmp/r275-cl4-rem-r3-21d8c67f/shots-green/r16-status-colors/04-653-R-16-真实-main.js-切换宽松筛选重建后保留失败角标-after-filter.png)
- `node --test tests/unit/platform/works-metadata.test.js tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/platform/works.test.js tests/unit/b11/1080-no-title-sync.test.mjs tests/unit/b11/1039-no-work-title.test.mjs tests/unit/download/r16-card-states.test.js tests/unit/waterfall/r16-status-badge.test.js` → 23 通过、0 失败。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。
- 用提交钩子后缀检查 `src/`、`tests/`、`tools/`，`CODE_COUNT=0`。`WaterfallPage.vue` 18,821 B，`metadata.js` 5,285 B，`r16-status-colors.spec.js` 7,140 B。
- 离线需求包核查 `PASS_PACKAGE_CHECKS_ONLY`（102 文件，ZIP 对照通过）。归属快照 `modules=458 seq=270/6 missing=0 state=21`。
- 隔离副本和工作树的 `src/`、`tests/` 逐文件哈希一致，排除测试生成的截图目录后共 1,405 文件。按路径排序的 SHA-256 清单指纹为 `bdd245e3cac27087af1d2ad8e749272e83abfb153e35df5b57caf3fa556dfbc8`。
- 在隔离副本运行 `node --test --test-concurrency=1`，2,641 项、2,640 通过、0 失败、1 跳过，486.28 秒，退出 0。`tests/unit/platform/port-qualification.test.js:204` 因本机全部候选监听端口被占用，依用例原有逻辑跳过。[全仓日志](D:/tmp/r275-cl4-rem-r3-21d8c67f/node-green.log:2701)

## 五项判据

1. **功能完整**。R-16 用例覆盖真实首屏失败角标及宽松重建后的同一卡片、文案和红色。原有定位、复制入口、筛选与滚动用例纳入同一浏览器运行。
2. **模块化**。刷新通道继续负责提交归属，页面在成功提交后转调状态同步，下载查询和合并继续由 `download-states-api.js` 负责。本轮新增模块级可变状态和 `extends` 均为 0，体积门禁通过。
3. **禁止补丁套补丁**。刷新与下载事件共用一个任务态端点和同步函数，标签读取共用 `tagFactsOf`。
4. **禁止给不存在的东西加判定、校验**。复用 `applyView` 的现有提交结果及状态同步已有的失效判定，删除仅由测试调用的 `tagsOf`。
5. **必须留下良好的修改空间**。刷新入口共用一处同步接线，任务态投影和标签投影均有单一读取路径。
