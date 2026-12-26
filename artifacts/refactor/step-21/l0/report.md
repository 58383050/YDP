# L0 验证证据

- 状态：pass
- 开始：2026-12-26T07:34:52.367Z
- 结束：2026-12-26T07:34:56.821Z
- 耗时：4453 ms
- 工作区：源工作树

## 范围

- 路径：src/server/cover/fetcher.js, src/server/image/format.js, src/server/similarity/comparator.js, tests/unit/similarity/681-fingerprint-reuse.test.mjs, tools/build-similarity-native.mjs, src/server/image/raster.js, src/server/similarity/native/dct.rs, src/server/similarity/native/raster.node, src/server/similarity/native/raster.rs, src/server/similarity/native/sampling.rs, tests/integration/image/step21.test.mjs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (176 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (102 ms, exit 0)
- PASS verify-readers — `C:\Program Files\nodejs\node.exe tools/verify-readers.mjs` (3290 ms, exit 0)
- PASS preflight-jxl — `C:\Program Files\nodejs\node.exe C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js run preflight:jxl` (866 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
