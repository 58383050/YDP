# L0 验证证据

- 状态：pass
- 开始：2026-12-26T08:16:03.799Z
- 结束：2026-12-26T08:16:05.921Z
- 耗时：2120 ms
- 工作区：源工作树

## 范围

- 路径：package.json, tools/build-backend.mjs, src/server/backend/Cargo.toml, src/server/backend/Cargo.lock, src/server/backend/index.js, src/server/backend/src/lib.rs, src/server/backend/src/reader.rs, src/server/backend/src/bridge.rs, src/server/backend/src/foreground.rs, src/server/crawl/ui-pref-routes.js, src/server/db.js, src/server/identity/profile-cache.js, src/server/lifecycle/routes.js, src/server/main.js, src/server/recovery/server.js, src/server/similarity/dedup-backfill.js, src/server/wiring/foreground.js, src/server/wiring/read-snapshot.js, src/server/wiring/panel-worker.js, src/server/wiring/view-worker.js, tests/integration/server/step22-rust-backend.test.mjs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (153 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (87 ms, exit 0)
- PASS verify-readers — `C:\Program Files\nodejs\node.exe tools/verify-readers.mjs` (1869 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
