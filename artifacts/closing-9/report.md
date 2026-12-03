# CLOSING-9 执行报告

| 派单项 | 实现位置 | 可运行证据 | 进度 |
| --- | --- | --- | --- |
| R-24 端口账号 | 现有会话按平台持有，登录协议只支持 P/D。账号读面只有平台、UID、用户名和登录状态，缺少邮箱。 | `src/server/platform/sessions.js:11`、`src/server/platform/accounts/login.js:20`、`src/server/platform/routes.js:25` | 待裁定 Y 登录及按端口使用会话的范围。 |
| R-26 Y/D 卡片 | `src/server/crawl/port-observer.js:246`、`src/web/dashboard/PortCard.vue:153` | `dashboard-routes.test.js` 的 `GET /api/dashboard/ports` 检查无观测时两口及未知状态。Chrome 用例「262 / R-26：浏览器显示 D 7907 和 Y 8377」检查卡片和来源标识。 | 已实现。 |
| 图库切换后自动导入 | `src/server/library/routes.js:34`、`src/server/migration/job.js:97`、`src/server/wiring/migration-domain.js:25` | `262-gallery-switch-import.test.mjs` 分别验证受控复制、手动准备后的核验切换。Chrome 用例「262：核验切换后刷新已打开的画师列表」通过真实接口和 SSE 验证即时出现新画师。 | 自动扫描、结果记账、画师列表刷新已实现。迁移区显示导入数量需编辑派单范围外的 `src/web/settings/MigrationPanel.vue`。 |

## 验证

- 全仓 `node --test --test-concurrency=1` 退出码 0，实测 2,649 例、2,648 通过、0 失败、1 跳过，耗时 573.7 秒。
- 红态定向 Node 实测 5 例、3 失败。失败分别是 Y/D 卡片数据为空、复制切换后目标画师未收录、手动切换后目标画师未收录。
- 绿态定向 Node 命令 `node --test --test-concurrency=1 tests/integration/migration/517-offline-startup-presence.test.js tests/integration/migration/262-gallery-switch-import.test.mjs tests/integration/crawl/dashboard-routes.test.js` 实测 7 通过、0 失败。
- Chrome 定向 E2E 实测 7 通过、0 失败。Playwright 按 `262-source-ports-and-gallery-import 502-data-management-entry 502-data-management-sections 530-nested-escape` 筛选，用系统 Chrome、临时 Vite 构建、回环 HTTP 与隔离数据库运行。截图在 `D:/tmp/r275-closing9-e2e/` 下，文件名为 `source-ports.png`、`gallery-switch.png`、`imported-artist.png`。
- 迁移续传定向 `node --test --test-concurrency=1 tests/integration/migration/520-switch-state-resume.test.js tests/integration/migration/262-gallery-switch-import.test.mjs` 实测 6 通过、0 失败。路径已提交、扫描前发生中断时，重启复核并完成导入。
- 四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1872`。体积检查 `CODE_COUNT=0`，`main.js` 为 19,959 B。
- 需求包检查 `PASS_PACKAGE_CHECKS_ONLY`，536 G 行与授权原件校验通过。
- 归属快照 `node tools/export-contract.mjs --seqs 262 --out D:/tmp/r275-closing9-contract.json`，实测 `modules=461 missing=0 state=21`。

## 结构自检

2. 服务端提供端口归属，卡片复用原组件。迁移通过注入调用图库公开扫描方法和现有面板事件。扫描结果随原迁移检查点持有。
3. 手动扫描与迁移后的扫描复用同一图库链路，文件存在性核查仍走原接口。
4. 只有图库根提交后执行扫描，预检及包目录切换沿用各自的路径。已记录扫描结果的迁移续传无需重复扫描。
5. Y/D 端口映射集中在端口观测域，导入统计集中在迁移结果，由既有事件触发画师列表重读。

R-24 和迁移区导入统计仍待确认，派单整体为部分交付。
