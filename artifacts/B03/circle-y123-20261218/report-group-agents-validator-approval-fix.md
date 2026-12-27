# B03 · 校验工具授权记录入口修复报告

**日期**: 2026-12-19。

**范围**: 仅 `tools/check-dispatch.mjs`、`tools/lib/approval-record.mjs`（及既有 `tools/lib/scope.mjs` 关联判定）、`tests/tools/approval-record.test.mjs`、本报告；不改 `src/`、业务测试、共享验收矩阵、`dist/`、运行/生产数据；不提交、不启动服务、不递归派单。

**结论**: 已保留九份历史批准记录复验，新增当前主控显式 `--approval-record <path>` 入口；记录须仓库内 `artifacts/` 现存文件、结构化 `BATCH/SEQ/MUTATE`、真实批次与 seq、精确具体路径，并须与派单 `APPROVAL=` 对应。既有 52 项工具测试 + 新增 13 项共 65 项全绿；三项文件均 < 20 KB；scoped diff 无空白问题。

## 1. 实际差异

| 文件 | 实际改动 | 关键位置 |
|---|---|---|
| `tools/check-dispatch.mjs` | 新增可重复 `--approval-record <path>` 参数解析；九份历史 `APPROVAL_RECORDS` 原样保留；新记录仅在派单显式 `APPROVAL=<record>` 时生效；记录非法退出 2，普通校验失败退出 1；用法注释同步。 | `tools/check-dispatch.mjs:13`、`:22`、`:41`、`:125`、`:151`、`:158`、`:182` |
| `tools/lib/approval-record.mjs` | 新增授权记录解析模块：路径规范化（拒绝 `..`、盘符、仓库外、通配、目录、只读区）、结构化范围校验（真实批次、真实 seq 归属、`src/` 须 SEQ、多批须每批真实 seq 锚点、精确文件路径、拒绝 `_intake/`、`sources/frozen/`），导出 `loadApprovalRecords`。 | `tools/lib/approval-record.mjs:7`、`:10`、`:19`、`:40`、`:119` |
| `tools/lib/scope.mjs` | 既有判定未弱化：`judgeScope` 仍做 BATCH/SEQ/MUTATE 三判、只读与仓库外保护、批准记录按声明批次子集与 SEQ 关联；新记录走同一 `judgeScope` 精确匹配。 | `tools/lib/scope.mjs:311`（`judgeScope`）、`:379`（批准关联过滤） |
| `tests/tools/approval-record.test.mjs` | 新增 13 例端到端 CLI 与函数测试，覆盖合法、多记录、新文件、未显式提供、无匹配、错误批次/seq/只读/通配/穿越/非法/目录、真实但不匹配、未声明、记录不一致、仓库外记录、多批锚点、九份历史、目录/通配目标。 | `tests/tools/approval-record.test.mjs:40` 起 |
| 本报告 | 记录差异、CLI 用法、负例与实测输出。 | 本文件 |

## 2. 使用方法

授权记录格式（仓库内 `artifacts/` 现存文件）：

```text
BATCH=B03
SEQ=3
MUTATE=src/server/example.js,artifacts/B03/example/report.md
```

派单须声明对应记录：

```text
APPROVAL=artifacts/B03/circle-y123-20261218/your-approval.md
```

CLI：

```powershell
node tools/check-dispatch.mjs --strict `
  --approval-record artifacts/B03/circle-y123-20261218/your-approval.md `
  artifacts/B03/circle-y123-20261218/your-dispatch.md
```

规则：

- `--approval-record` 可重复，一次提供多份；仅在派单含 `APPROVAL=<同一路径>` 时生效，不自动放行派单未声明的记录。
- 记录文件须为仓库内 `artifacts/` 下的现存单文件；拒绝 `..`、盘符、仓库外、通配、目录、尾斜杠、`_intake/`、`sources/frozen/`。
- `BATCH` 须为 `ledger/BATCH_PLAN.csv` 真实批次；`SEQ` 须真实且属于声明批次；含 `src/` 路径必须有 `SEQ`；多批记录每批都要真实 seq 锚点。
- `MUTATE` 须为具体文件路径（可尚不存在，用于批准新建文件），禁止通配；只读分区不能作为批准目标。
- 工具只核结构与关联，不推断用户是否真实授权；真实授权证据由主控负责。

## 3. 实测命令与输出

### 3.1 新入口合法记录（本单派单）

```text
node tools/check-dispatch.mjs --strict artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-approval-fix.md
PASS .../dispatch-group-agents-validator-approval-fix.md five-lines=11
PASS .../dispatch-group-agents-validator-approval-fix.md scope BATCH=B03 SEQ= MUTATE=5 条
PASS .../dispatch-group-agents-validator-approval-fix.md method-words=0
EXIT=0
```

### 3.2 错误批次记录 CLI 负例

```text
node tools/check-dispatch.mjs --strict --approval-record .../bad-batch.md .../dispatch.md
FAIL approval-record .../bad-batch.md: BATCH=B99 不在 ledger/BATCH_PLAN.csv；SEQ 3 归属 B03，不在批准批次 B99
EXIT=2
```

### 3.3 历史九份记录仍可核（真实旧派单）

```text
node tools/check-dispatch.mjs --strict artifacts/dispatch/B10-m3-login-shutdown.md
PASS .../B10-m3-login-shutdown.md scope BATCH=B10 SEQ=84,1105 MUTATE=4 条
PASS ... approval artifacts/B10/m3/shared-login-change-declaration.md — src/server/platform/accounts/login.js
PASS ... approval artifacts/B10/m3/shared-routes-change-declaration.md — src/server/http/routes.js
```

### 3.4 工具测试全量

```text
node --test --test-concurrency=1 <tests/tools/*.test.mjs>
tests 65
pass 65
fail 0
skipped 0
```

### 3.5 体积与 diff

- `tools/check-dispatch.mjs` 8595 B；`tools/lib/approval-record.mjs` 5498 B；`tests/tools/approval-record.test.mjs` 8985 B，均 < 20 KB。
- `git diff --check -- tools/check-dispatch.mjs tools/lib/approval-record.mjs tests/tools/approval-record.test.mjs` 无输出。
- 测试夹具目录 `approval-record-fixtures` 已由 `test.after` 清理，复查 `Test-Path` 为 `False`。

## 4. 负例覆盖

- 未显式提供记录：新路径仍 FAIL（退出 1）。
- 无匹配记录：`judgeScope` 报出未覆盖 MUTATE（退出 1）。
- 错误批次（B99）、错误 seq（131 不属 B03）、只读（`_intake/extracted/**`）、通配、目录穿越、非法路径（`.`）、缺 SEQ、目录目标：记录加载即退出 2。
- 真实但不匹配批次的记录：只不覆盖，不冒充授权（退出 1）。
- 显式提供但派单未 `APPROVAL=`：不得静默放行（退出 1）。
- 记录路径为目录、盘符外、`../` 仓库外、`docs/../` 穿越：退出 2。
- 多批记录缺真实 seq 锚点：退出 2。
- 记录目标为通配或目录：退出 2。
- 九份历史记录均可经显式入口加载。

## 5. 边界

- 未修改产品代码、业务测试、共享矩阵；未触生产服务或数据；未提交、未派子任务。
- 工具仅做结构/关联校验，PASS 不代表用户真实授权，主控须以真实证据为准。
- 既有 52 项工具测试保持通过，未弱化原严格单批/多批检查。
