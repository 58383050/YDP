# L0 验证证据

- 状态：pass
- 开始：2026-12-26T11:17:35.488Z
- 结束：2026-12-26T11:17:35.759Z
- 耗时：270 ms
- 工作区：源工作树

## 范围

- 路径：native/Cargo.lock, native/Cargo.toml, native/examples/observe.rs, native/sites.tsv, native/src/bin/native-l0.rs, native/src/cache.rs, native/src/desktop.rs, native/src/gallery.rs, native/src/lib.rs, native/src/main.rs, native/src/sample.rs, native/src/simulation.rs, native/src/vault.rs, native/src/windows.rs, native/tests/authorization.rs, native/tests/desktop.rs, native/tests/gate.rs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (177 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (85 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
