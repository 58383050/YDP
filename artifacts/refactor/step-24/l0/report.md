# L0 验证证据

- 状态：pass
- 开始：2026-12-26T10:10:17.164Z
- 结束：2026-12-26T10:10:19.665Z
- 耗时：2500 ms
- 工作区：源工作树

## 范围

- 路径：package.json, 启动R275.bat, src/server/main.js, src/desktop/.gitignore, src/desktop/Cargo.lock, src/desktop/Cargo.toml, src/desktop/build.rs, src/desktop/icons/icon.ico, src/desktop/src/main.rs, src/desktop/tauri.conf.json, tools/build-desktop.mjs, tools/desktop-window.cjs, tests/integration/desktop/step24-tauri-shell.test.mjs, tests/integration/crawl/1098-catalog-start.test.mjs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (169 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (90 ms, exit 0)
- PASS verify-readers — `C:\Program Files\nodejs\node.exe tools/verify-readers.mjs` (2229 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
