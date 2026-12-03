# CLOSING-9 整改 r1

## 阻断项与证据

| 阻断 | 整改落点 | 可运行证据 |
| --- | --- | --- |
| F-01 · R-24 端口账号 | `src/server/platform/egress-ports.js:3` 统一登记八个 P 候选口与 Y/D 端口；`src/server/platform/routes.js:26–48` 按端口提供账号读、登录、退出三条路由；`src/server/platform/sessions.js:8` 以平台或端口为作用域持有已核验会话并保存邮箱；`src/server/platform/accounts/login.js:148–151` 登录流程以 `{ kind: 'port', port }` 走所选代理口，`:199–208` 登录完成后读名字与邮箱；`src/web/dashboard/PortCard.vue:86` 展开时渲染账号区；`src/web/dashboard/PortAccount.vue:1` 显示名字、邮箱并提供登录/退出。 | `tests/integration/platform/262-port-accounts.test.mjs:6` 真实 HTTP 路由覆盖 P 两口与 Y/D，断言一口退出不影响另一口、慢校验后继续轮询、未知端口 404。`tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:30` 在 Chrome 逐张执行十卡登录/退出；`:69` 经真实 `main.js` 验证十个端口均返回未登录。 |
| F-02 · R-27 反查早停 | `src/server/wiring/artist-rename.js:25–47` 每份样本返回后先核对与目录名相符的当前来源名，命中即 `return null` 结束该画师后续取样；无命中才继续既有汇总、冲突判断与改名事务。 | `tests/integration/library/640-startup-library-scan.test.mjs:42` 的用例在 `:61` 断言 P/Y/D 各只请求 101；`:64` 的用例在 `:88` 断言 101 不符、102 命中后不再请求 D 103。 |
| F-03 · seq 520 迁移启动复核 | `src/server/wiring/migration-domain.js:33–34` 把启动续传结果归一为「可放行」；`src/server/main.js:400–403` 只在可放行时执行启动扫描，`:421–422` 同一结果控制启动自动改名。 | `tests/integration/migration/520-switch-state-resume.test.js:22` 真实子进程复现路径已提交、文件内容复核失败，断言保持 `migration_state_inconsistent`、原画师与原文件索引不被改写、目标盘新增画师不入库。 |
| F-04 · 生产消费面 | `src/web/settings/MigrationPanel.vue:76–78` 渲染迁移扫描新增/移除目录数；`src/server/library/routes.js:41–43` 生产服务不再公开 `scanner`，`:35` 的 `rescan` 成为扫描与存在性核查的唯一实现；测试需要独立扫描输出的夹具在 `tests/integration/library/_library-with-scanner.js:1` 直接装配扫描器。 | Chrome 切换用例断言「新增 1，移除 0」且画师即时出现在已打开列表。`node tools/verify-readers.mjs` 不再含 `createLibraryServices.scanner`；生产新增成员均有实际读点。 |

## 执行口径

- [选择] 端口会话只在当前 R275 进程内持有。各端口浏览器使用临时独立配置，退出清掉所选口的本地会话。与复用平台级浏览器、覆盖全局会话的做法相比，这避免同平台卡之间共享登录状态；既有抓取任务的授权账号选择方式不变。
- 平台未给出可读邮箱时卡片显示「未获取」。真实站点的认证、邮箱读取和不同登录方式未用生产凭据实测；Node 登录用例注入浏览器及校验响应，Chrome 覆盖实际页面、真实服务的未登录分支及模拟账号后的操作链。
- 端口账号操作挂在既有平台 HTTP 路由；仪表盘沿用既有端口观测读面，未新增第二套端口映射或第二套图库扫描规则。

## 运行记录

- 独立前端构建 `node node_modules/vite/bin/vite.js build --outDir <临时目录> --emptyOutDir` 退出码 0，`754 modules transformed`；日志只有既有 Sass 弃用与包体积提示。
- Chrome `262-source-ports-and-gallery-import.spec.js` 使用该独立构建、临时图库与临时服务，**4/4 passed**：Y/D 卡、十卡账号交互、生产组合根十卡未登录状态、迁移扫描反馈与自动导入。
- 定向 Node **23/23 pass / 0 fail**：端口账号、640 启动扫描、520 迁移复核、262 图库切换、仪表盘路由、946 启动改名与字段用例。
- 全仓串行 `node --test --test-concurrency=1`：**2654 tests / 2653 pass / 0 fail / 1 skipped**，耗时 459.37 秒。
- `CODE_COUNT=0`（仅计 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，与 `pre-commit` 同口径）；`src/server/main.js = 19,772 B`。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1874`。`verify-readers` 仅剩既有 `TEST_ONLY createStreamHandlers.*`（位于未改动的 `src/web/shell/stream-wiring.js`），无本单新增。
- 归属快照：`SNAPSHOT modules=463 seq=273/2 missing=0 state=22`。

## 五项自查

1. **功能完整**。F-01 有真实 HTTP 与 Chrome 十卡证据并注明真实站点边界；F-02 至 F-04 均有真实图库数据、进程或运行时 UI 的回归证据。seq 262 与 640 的原有用例复跑通过。
2. **模块化**。端口与来源归属由 `egress-ports.js` 供路由与端口观测读取，会话状态由 `sessions.js` 以 `@state-holder` 登记持有；卡片只执行 HTTP 操作。启动组合根通过迁移导出的就绪结果协调图库扫描。新增代码无 `extends`、无未登记模块级可变状态，代码体积检查 0 件超限。
3. **权威实现**。端口登录沿用既有受控窗口与登录作业；手动刷新、切换与启动扫描复用同一 `rescan`；启动反查仍走同一存在性核验与改名事务。未加覆写、旁路或兼容层。
4. **公开面和校验**。账号路由只服务十张受管端口卡；迁移扫描统计由界面读取；扫描器的生产公开面已收回，未留仅测试读取的公开成员。
5. **修改空间**。Y/D 端口归属各登记一次，P 端口沿用候选常量；迁移就绪事实只由作业结果给出；前端直接呈现扫描计数，同一事实不在多处重复表示。

按派单保留工作树候选，未提交 Git。
