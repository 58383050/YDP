# CLOSING-15 整改 r2

B02 · SEQ 1098 · 基线 [独立二审 r2](review-r2.md) · F-03 测试断言竞态

`tests/integration/platform/1098-danbooru-cookie-import.test.mjs:111–120` 在读取真实启动日志后先过滤 `type === 'login_invalidated'`，再将失效事件的完整结果与单条 `{ platform: 'D', accountUid: 'd1' }` 作深比较。断言继续检查 `d1` 的状态为 `lapsed`，通知接口恰好返回 `A02:D`。正常 Pixiv 刷新事件可以与失效事实共存。

## 运行证据

| 验证 | 实际结果 |
| --- | --- |
| 红态，`node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern 'startup records the expired Danbooru UID' tests/integration/platform/1098-danbooru-cookie-import.test.mjs` | 第 6 次出现 1 个失败。`login_invalidated` 已正确记录 D:d1，另有正常的 `refresh_cache_displayed`（P），触发旧整日志比对。`RED_ATTEMPTS=6 FAIL=1`。[红态日志](rem-r2-red-repeat.log) |
| 绿态，上述单用例连续复跑 15 次 | `STARTUP_REPEAT_ATTEMPTS=15 FAIL=0`。每次恰跑 1 项，1 通过、0 跳过。[复跑日志](rem-r2-repeat.log) |
| 定向 Node 回归，覆盖 D 站手贴与启动、P 站受控登录、端口、账号状态及出网守卫 | 32 项，32 通过、0 失败、0 跳过，exit 0。[定向日志](rem-r2-focused-node.log) |
| `node --test --test-concurrency=1` | 2,680 项，2,679 通过、0 失败、1 跳过，`FULL_NODE_EXIT=0`。[全仓日志](rem-r2-full-node.log) |
| `Get-ChildItem src,tests -Recurse -File` 按项目代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`，该测试文件 8,733 B。 |
| 需求包与四支校验器 | `PASS_PACKAGE_CHECKS_ONLY`、`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1906`。 |
| `node tools/export-contract.mjs --out artifacts/closing-15/rem-r2-contract.json --seqs 1098` | `modules=467 seq=274/1 missing=0 state=23`。[归属快照](rem-r2-contract.json) |

范围复核：src/ 与 dist/web/ 共 513 个文件，改动前后内容指纹同为 41826c20eba7ea2e174716502a171301857cae7ecd82914fbed97d5c270c9509。Git HEAD 仍为 0e4fb92d443d1e4b660072e2cb6cba92f968618a。

## 项目最高要求第 2–5 项自证

2. **模块化**。改动位于 1098 的启动集成用例。用例继续经过真实进程、SQLite、账号和通知 API，以及已有的日志契约。只使用现有导出与本地不可变变量，无新增继承、依赖或状态持有者。`CODE_COUNT=0`。
3. **禁止补丁套补丁**。收窄现有用例的事件比较范围。生产身份判读、日志写入和通知实现各沿用现有权威路径。
4. **禁止给不存在的东西加判定、校验**。过滤条件对应共享日志里真实的失效事件类型。对整个失效事件集合继续做严格断言，覆盖缺失、重复及错误归属。
5. **必须留下良好的修改空间**。事件类型在过滤条件里只写一次。用例依赖已公开的失效事件和通知契约，其他启动事件的种类与写入顺序可以独立变化。
