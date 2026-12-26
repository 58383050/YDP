# L0 验证证据

- 状态：pass
- 开始：2026-12-26T06:57:04.696Z
- 结束：2026-12-26T06:57:07.279Z
- 耗时：2581 ms
- 工作区：源工作树

## 范围

- 路径：src/server/backup/check.js, src/server/backup/create.js, src/server/backup/format.js, src/server/db.js, src/server/import/merge.js, src/server/import/plan.js, src/server/similarity/new-site-gate.js, src/server/similarity/pair-store.js, src/server/similarity/pairing.js, src/server/similarity/runner.js, src/server/wiring/startup-jobs.js, tools/build-similarity-native.mjs, src/server/db/migrations/065_similarity_matrix.sql, src/server/similarity/matrix-view.js, src/server/similarity/matrix.js, src/server/similarity/native/matrix.node, src/server/similarity/native/matrix.rs, tests/integration/similarity/step18-20.test.mjs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (184 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (84 ms, exit 0)
- PASS verify-readers — `C:\Program Files\nodejs\node.exe tools/verify-readers.mjs` (2300 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
