# CLOSING-7 整改 r1

基线 HEAD 为 `3a0687922ee2eb689b105480f9aa7423c600bc21`。红态前端取自进入本轮时的工作树，含上一轮 CLOSING-7 的侧栏和导入候选。运行资料位于 `D:/tmp/r275-closing7-rem-r1/`。

## 功能与证据

| 编号 | 实现 | 可运行证据 |
| --- | --- | --- |
| 654 / F-01 | `src/web/App.vue:24` 和 `src/web/shell/NotificationSidebar.vue:4` 各以同一悬停区域容纳边缘触发节点和展开的侧栏。`ArtistPanel.vue:221` 与 `NotificationSidebar.vue:246` 接上现有收起计时。 | `tests/e2e/artist-panel/654-closing-7-ux.spec.js:12` 覆盖左右两侧直接回到内容区、在原横坐标向上离开。第 32 行用例覆盖进栏、移出后重入取消计时、再移出收起。`panel-shell.spec.js` 验证键盘焦点与 Esc。 |
| R-23 / seq 4 | `src/web/shell/SettingsDrawer.vue:26` 顶部挂载 `src/web/waterfall/BlacklistEditor.vue:2`。复制粘贴图标取自冻结原件 2441–2442 行，胶囊半径和标签芯片对齐原件 66、8809–8811 行。 | `tests/e2e/waterfall/blacklist.spec.js:20` 验证直接露出、胶囊、回车添加、芯片删除、剪贴板导入复制、实际图库重建。第 87 行覆盖在途响应到达前关闭抽屉。其余用例覆盖并发编辑、失败重试语义。 |
| R-25 | `src/web/shell/topbar-model.js:9` 使用既有 `DASHBOARD_ENTRY`。 `src/web/shell/TopBar.vue:194` 统一切换仪表盘与瀑布流的 hash，Esc 沿同一入口退出。 | `tests/e2e/shell/topbar.spec.js:71` 验证按钮名、再次点击返回及 Esc。设置抽屉打开时，第一下 Esc 关闭抽屉，下一下退出仪表盘。 |

## 红态

- `red-real.log`，系统 Chrome 158.0.8127.89，真实鼠标事件，左右各两条路径各跑 5 次。旧构建 **16 过 / 4 失败**，失败点均为移出后 1500 ms 仍未收起。覆盖左上移、右上移和右回内容区。
- `red.log`，R-23 在设置抽屉内找不到「本地标签黑名单」区。R-25 按钮实际无障碍名称为 `S04`，期望为「仪表盘」。
- 拓展仪表盘回归时，原日志用例的 `header` 同时匹配顶栏与扩展设置头部。用例断言改用实际顶栏的按钮名称。来源筛选与提示区滑块两个超时均在旧构建复现，见 `baseline-dashboard.log` 和 `baseline-dashboard-results/**/trace.zip`。前者在宽屏完成八项选择，再检验窄屏折行。后者将视口增高，使通知把手避开测试拖动轨迹。保留原几何与交互断言，三例连同 R-25 定向复验 **4 过 / 0 失败**，见 `e2e-targeted.log`。

## 绿态与门禁

- `node node_modules/vite/bin/vite.js build --outDir "$run/server/dist/web" --emptyOutDir` 退出 0，耗时 25.23 s，见 `build.log`。
- 系统 Chrome 158.0.8127.89 全组选定用例 **242 过 / 0 失败**，耗时 2.5 分钟，退出 0，见 `e2e-final.log`。包括派单五组及设置抽屉、偏好包、保位、勾选回顶、瀑布流消费方。
- `node --test --test-concurrency=1` → **2647 项 / 2646 通过 / 0 失败 / 1 跳过**，退出 0，耗时 464.38 s，见 `node-final.log`。首轮测试枚举后，并行 CLOSING-8 将 `842-local-credential-key.test.mjs` 更名为 `839-local-credential-key.test.mjs`，旧路径触发 `MODULE_NOT_FOUND`。文件名稳定后完整重跑。
- 四条边缘路径各 5 次复验 **20 过 / 0 失败**，见 `e2e-edge-final.log`。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。 `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 `node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。 `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。
- `src/, tests/` 按钩子代码后缀扫描 → `CODE_COUNT=0`，最大 19,957 B。 `git -c core.whitespace=cr-at-eol diff --check` → 退出 0。
- `node tools/export-contract.mjs --out "$run/contract.json" --seqs 654` → `SNAPSHOT modules=461 seq=271/1 missing=0 state=21`。门禁原始输出见 `gates.log`。

## Chrome 复跑

```powershell
$run = 'D:/tmp/r275-closing7-rem-r1'
$env:R275_E2E_WEB_ROOT = "$run/server/dist/web"
$env:R275_E2E_SCREENSHOTS = "$run/verify-screenshots"
node node_modules/@playwright/test/cli.js test --config "$run/playwright.config.mjs" '654-closing-7-ux.spec.js' 'panel-shell.spec.js' 'blacklist.spec.js' 'tests/e2e/shell/' 'tests/e2e/dashboard/' '527-settings-drawer.spec.js' '84-preference-overlap.spec.js' '1068-keep-position.spec.js' '654-selection-rebuild-top.spec.js' 'waterfall.spec.js' --workers=2 --reporter=list "--output=$run/verify-results"
node node_modules/@playwright/test/cli.js test --config "$run/playwright-red.config.mjs" '654-closing-7-ux.spec.js' --grep '400ms' --workers=1 --repeat-each=5 "--output=$run/verify-edge-results"
```

全组复跑让 Playwright 启动临时服务，固定端口测试只走回环地址，独立库与静态构建路径由临时配置指定。边缘重复用例使用各自的临时库和动态端口。实跑 `e2e-final.log` 复用了前一轮启动并经 PID 核验的同一临时服务，测试结束后已关闭。

- 黑名单抽屉和芯片截图见 `final-screenshots/blacklist/` 的 01、02。
- 两种仪表盘退出截图见 `final-screenshots/topbar/` 中 `R-25` 的 `dashboard`、`escape`、`toggle`。
- 左右侧栏展开、取消和退出截图见 `final-screenshots/654-closing-7-ux/`。

## 结构自查

2. 侧栏展开、定时、取消各留在原职责。画师侧栏只消费宿主传入的布尔属性，通知侧栏由现有宿主接收原生事件。黑名单编辑器只维护名单及其 I/O，设置抽屉消费其重读方法。仪表盘切换沿顶栏路由入口。新增状态为组件实例的悬停值，未新增继承或模块级可变状态。
3. 移除黑名单独立模态和开关，保留一个编辑器、一条保存链及既有服务端规范化入口。仪表盘点击和 Esc 使用同一 hash 切换。
4. 扩展现有接口和事件，黑名单的写入回执继续走既有版本信号。用例以真实界面和服务端回执判定。
5. 400 ms 继续取单一布局令牌。仪表盘名称消费既有文案常量。黑名单写入和保存后重建各有单一出口。

CLOSING7_REM_R1: PASS
