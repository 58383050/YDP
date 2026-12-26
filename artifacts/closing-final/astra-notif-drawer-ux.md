# 通知栏呼出与关闭交互

2026-12-14。按本次用户裁定更新右侧通知栏。左侧画师列表保持原有移出 400 ms 收起行为。没有修改生产数据库、服务端、账目或冻结原件。

## 交付与证据

| 用户要求 | 实现 | 可运行证据 |
| --- | --- | --- |
| 移出及失焦保持展开，点击外部收起 | `src/web/shell/NotificationSidebar.vue:4,205,228,368-373` 删除离开计时器。捕获点击时按宿主包含关系判断，保留内部操作、关闭按钮及外部点击的原有动作 | `tests/unit/web/1059-sidebar-single-scroll.test.js:51`，`tests/e2e/artist-panel/654-closing-7-ux.spec.js:77` 点击栏内标题、Tab 移焦、移出等待 500 ms，再点外部 |
| 分层 Esc | `NotificationSidebar.vue:206,229,374-380` 在 document 冒泡阶段消费通知栏的 Esc。模态优先，已处理的事件放行。通知收起后，下一次由既有 `src/web/shell/TopBar.vue:147,197-201` 的 window 监听退出仪表盘 | 同一单测文件第 64 行，同一 Chrome 文件第 91 行，分别检查每次按键后的两层状态 |
| 右侧整边呼出 | `src/web/shell/ViewportEdge.vue:15,35` 右侧从视口顶到底，沿用 `NotificationSidebar.vue:71,363` 的 enter 和展开入口 | 同一 Chrome 文件第 66 行，1200 × 800 视口依次从 (1197,1)、(1197,210)、(1197,799) 呼出并用 Esc 收起 |

[选择] 右侧命中区取 4 CSS px，沿用现有 4 px 尺度，允许鼠标距右侧 3 px 时触发。原 1 px 要求精确命中末列。保留同一边缘节点，Esc 后鼠标停在边缘不会立即重开。左缘仍为 1 px 且从顶栏下方开始。

## 红态与绿态

1. 先写测试。旧实现上 `node --test tests/unit/web/1059-sidebar-single-scroll.test.js` 为 4 pass / 2 fail，仍绑定 scheduleCollapse 且无 Esc 处理。旧构建运行 `654-closing-7-ux --grep 右缘通知`，Chrome 3 failed。顶部触发及移出后均找不到面板，首次 Esc 后面板数量仍为 1。
2. 更新两个 Vue 组件。挂载夹具 810、1054 注入 EventTarget，1059 渲染夹具提供可见性跟踪器的 stop 方法。`node --test tests/unit/web/1059-sidebar-single-scroll.test.js tests/unit/web/810-similarity-background.test.js tests/unit/web/1054-a01-run-fence.test.js` 得到 13 pass / 0 fail。
3. Vite 构建到临时目录。Chrome 复跑使用项目 Playwright 配置的 Chrome 通道，关闭额外的全局 webServer，所选用例均自行调用 startWaterfallEnv 启动独立临时库和 HTTP 服务。首轮全局测试服务在失败后未自动退出，核对启动时间与 15199 监听后已清理。静态目录、截图、输出和快照均在 `D:\tmp\r275-notif-ux-1214a`。命令 `node node_modules/@playwright/test/cli.js test 654-closing-7-ux 504-notification-account-tab 504-notification-history --workers=1 --reporter=list --config="$dir/pw.mjs" --output="$dir/green"`，设置 `R275_E2E_WEB_ROOT=$dir/web`，实际 9 passed (20.0s)，退出码 0。含左侧三例、右侧三例、导入反查及两例通知跳转。

## 全仓验证

改前改后运行需求包校验及四校验器。结果为 PASS_PACKAGE_CHECKS_ONLY、PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B03 和 B08、PASS ZERO-READER keys=2227。按代码后缀检查 src、tests，CODE_COUNT=0。最大改动文件 NotificationSidebar.vue 为 18996 B。指定文件 git diff --check 无输出。

`node tools/export-contract.mjs --out "$dir/contract.json" --seqs 654,1059` 输出 SNAPSHOT modules=541 seq=405/2 missing=0 state=33。

相关单测 `node --test --test-concurrency=4 "tests/unit/web/*.test.js" "tests/unit/notifications/*.test.js" "tests/unit/b03/191-*.test.mjs" "tests/unit/b03/195-*.test.mjs"` 共 334 pass / 0 fail。加入 `tests/integration/notifications/*.test.js` 后 370 pass / 1 fail，失败为下表抓取任务状态。

全仓首跑 `node --test --test-concurrency=4` 为 3517 tests / 3485 pass / 31 fail / 1 skipped。继承环境代理时，831 的 MockAgent 尚有未消费的请求，去掉测试进程的 HTTP_PROXY 和 HTTPS_PROXY 后该例通过。改用 `$env:NO_PROXY='*'` 后执行 `node --test --test-concurrency=6`，得到 **3517 tests / 3512 pass / 4 fail / 1 skipped**。两轮 seq 80 的 npm 恢复服务在测试清理时滞留，分别核实临时目录 r275-jxl-npm-3Nzqdk、r275-jxl-npm-oXNZHw 及对应健康响应 db_corrupt、端口 1060、5531 后仅结束对应测试服务，seq 80 两轮均通过。

以下四例按用例名选出单独复跑，4 fail。均未经过本次两个 Vue 组件，未修改对应实现或放宽断言。日志在上述临时目录 node.log、retest.log、isolated.log。全仓门禁未通过，不声明批次收口或独立审核通过。

| 断言位置（tests/integration/ 下） | 实测差异 |
| --- | --- |
| `import/783-cover-drain.test.js:26` | busyCount 期望 1，实际 0，另报 pick is not a function |
| `library/640-startup-library-scan.test.mjs:302` | 期望 skipped 为空，实际含 artist_uncertain |
| `notifications/1048-crawl-failure-provider.test.js:55` | 调用通知 API 前的抓取任务期望 queued，实际 failed_retryable |
| `waterfall/683-artist-of-crawl-work.test.js:109` | 轮次模块导出比断言多 artistRoundWorks |

## 第 2—5 项自证

2. 模块化。ViewportEdge 只负责边缘命中并发出 enter，NotificationSidebar 管理自身开合，TopBar 保留仪表盘路由职责。使用既有 store 接口和 DOM 事件，无新增继承、模块级可变状态或深引用。监听随组件销毁成对移除。代码体积检查为 0 件超限。
3. 禁止补丁套补丁。删除通知栏的移出事件、计时器及取消路径。把手和右缘共用 expand，关闭按钮、外部点击和 Esc 共用 collapse。没有额外的路由覆写。
4. 禁止无对象校验。两个事件处理方法均有挂载入口。内部点击、模态、已处理按键、收起后按键都有实际用例，未添加预留公开接口。
5. 修改空间。右缘命中范围只在 ViewportEdge 定义。通知栏不读取仪表盘状态，仪表盘也无需感知通知栏。开关仍以 notificationsUi.expanded 为唯一状态。
