# L0 验证证据

- 状态：pass
- 开始：2026-12-26T15:21:13.957Z
- 结束：2026-12-26T15:21:14.299Z
- 耗时：340 ms
- 工作区：源工作树

## 范围

- 路径：native/Cargo.lock, native/Cargo.toml, native/examples/observe.rs, native/sites.tsv, native/src/bin/native-l0.rs, native/src/cache.rs, native/src/catalog.rs, native/src/crawl.rs, native/src/crawl/clock.rs, native/src/crawl/feeds.rs, native/src/crawl/protocol.rs, native/src/crawl/store.rs, native/src/desktop.rs, native/src/gallery.rs, native/src/identities.rs, native/src/interaction.rs, native/src/lib.rs, native/src/login.rs, native/src/login/bilibili.rs, native/src/login/window.rs, native/src/main.rs, native/src/matrix.rs, native/src/matrix/tile.rs, native/src/matrix/view.rs, native/src/matrix/write.rs, native/src/raster.rs, native/src/runtime.rs, native/src/sample.rs, native/src/simulation.rs, native/src/storage.rs, native/src/storage/snapshot.rs, native/src/storage/worker.rs, native/src/surface.rs, native/src/vault.rs, native/src/windows.rs, native/tests/authorization.rs, native/tests/combined.rs, native/tests/crawl.rs, native/tests/desktop.rs, native/tests/gate.rs, native/tests/latency.rs, native/tests/login.rs, native/tests/loopback/mod.rs, native/tests/matrix.rs, native/tests/projection.rs, native/tests/scale.rs, native/tests/storage.rs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (209 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (111 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
