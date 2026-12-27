# L0 验证证据

- 状态：pass
- 开始：2026-12-26T07:13:30.748Z
- 结束：2026-12-26T07:13:31.047Z
- 耗时：298 ms
- 工作区：源工作树

## 范围

- 路径：tests/integration/crawl/1033-connected-pairs.test.mjs, tests/integration/crawl/637-candidate-gate-recovery.test.mjs, tests/integration/server/db.test.js, tests/integration/similarity/683-entry-drive.test.js, tests/unit/similarity/685-paged-history.test.mjs, tests/helpers/completed-pairs.mjs
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (203 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (88 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
