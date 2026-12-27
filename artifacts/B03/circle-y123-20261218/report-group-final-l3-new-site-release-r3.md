# R275 新站发布候选最终 L3 门禁事实报告（Group，r3）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-23（Asia/Shanghai）
- 状态：**L3 自动阶段全部 PASS；脚本返回 `manual-required`（退出码 `3`）；未验收、未发布、未提交**
- 结论依据：在包含当前全部工作树改动的全新隔离快照上执行 `releaseCandidate=true` 的正式 L3。自动命令 `15/15` 退出码为 `0`，机械检查 `9/9` 状态为 `0`；全仓 Node 为 `4316 tests / 4315 pass / 0 fail / 1 skipped`，全量 Playwright 为 `513 expected / 513 pass / 0 unexpected / 0 skipped / 0 flaky`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/`
- 报告内相对路径默认相对仓库根目录。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。

## 1. 结论摘要

1. **正式 L3 自动阶段全部 PASS。** `node tools/validate.mjs l3` 退出码为 `3`，`l3/validation.json` 的 `status=manual-required`、`error=null`。退出码 `3` 表示自动阶段完成但尚需人工验收，不等同于完整 L3 PASS。
2. **全仓 Node 测试通过。** 发现并执行 `1233` 个测试文件；结果为 `4316 tests / 4315 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`。
3. **全量 Playwright E2E 通过。** 执行全部 `129` 个 spec；结果为 `513 expected / 513 passed / 0 unexpected / 0 skipped / 0 flaky`。
4. **自动前置检查全部通过。** 隔离构建、20 KB、需求包、冻结原件、当前 UI 用户脚本、批计划、有效矩阵结构、B03 批表、读者索引、决策台账、无 detail shell、JXL、gallery-dl、导出契约与 Git 空白检查均通过。
5. **人工待审项尚未完成。** 脚本返回 `5` 项人工门定义，本轮只证明自动阶段 PASS，不替代逐条语义审查、真实桌面启动与真实生产只读采样。

## 2. 发布候选清单与隔离边界

### 2.1 发布候选清单

- 清单：`artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/dispatch-manifest.json`
- 字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer=l3`、`releaseCandidate=true`、`readOnly=true`、`allowProduction=false`、`allowTests=false`、`allowProductCode=false`、`allowBuild=false`、`mutate=[]`
- 校验命令：`node tools/check-workflow-manifest.mjs artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/dispatch-manifest.json`
- 校验结果：退出码 `0`；`PASS ... task=group-gate model=group/group layer=l3 mutate=0`，证据 `manifest-check.log`

### 2.2 干净隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-new-site-release-r3-20261223-041425`，使用 `--keep` 保留。
- 启动前确认该绝对路径不存在；正式 L3 在全新目录中复制当前完整工作树。
- 快照输入核对：`2444` 个非排除输入中，`2417` 个与根工作树 SHA-256 完全一致，`27` 个仅发生脚本登记的 E2E 端口改写，`0` 缺失，`0` 意外差异。证据：`snapshot-compare.json`。
- 端口改写：`tests/e2e/` 与 `playwright.config.js` 中的 `15199` 被隔离脚本替换为 `15496`；逐文件按同一规则复算后全部匹配。
- 隔离规则：不复制 `.git`、`.data`、`config.json` 和生产凭据；使用独立数据目录、端口和构建物，`node_modules` 仅在隔离工作区复用。
- 快照输入：`HEAD=526238a2599274db91349bb00ae7000c5be26823`；基线见 `baseline.json`、`head.txt`、`git-status-before.txt`。

### 2.3 根工作树与生产边界

- 门禁开始与结束的 `git diff --stat` 一致；暂存区 diff 均为空；`git status --short --branch` 一致。根工作树输入 `2444` 个文件的聚合 SHA-256 前后均为 `db095a6ec14f227d1a829feb481f748569822f13e8b14138c788190d1818d7fc`。证据：`baseline.json`、`production-boundary-after.json`、`root-diff-stat-*`、`git-status-*`。
- 门禁开始前，生产端口 `3001` 由既有 PID `43684` 监听，命令为 `node src\server\main.js --desktop`。
- 门禁结束并自然退出后，生产端口 `3001` 仍由同一 PID `43684` 监听；本轮未启动、重启或停止生产服务。
- 既有生产进程持续运行，`.data/r275.db` 大小从 `3,790,000,128` bytes 变为 `3,806,203,904` bytes。本轮未连接或写入该库，正式 L3 使用隔离数据目录。
- E2E 隔离端口 `15496` 在门禁结束后无监听。证据：`production-boundary-after.json`。

## 3. 正式 L3 执行记录

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/l3 `
  --workdir D:\tmp\r275-final-l3-new-site-release-r3-20261223-041425 `
  --keep
```

| 项目 | 实际结果 | 证据 |
| --- | --- | --- |
| 正式 L3 | 退出码 `3`；`status=manual-required`；外层耗时 `1,764,829 ms`；起止 `04:14:56–04:44:21` | `l3-exit.json`、`l3-console.log`、`l3/validation.json` |
| 自动命令 | 共 `15` 项；`15/15` 退出码 `0` | `l3/validation.json`、`l3/logs/` |
| 机械检查 | 共 `9` 项；`9/9` 状态 `0` | `l3/validation.json` |
| 人工门 | 脚本列出 `5` 项定义并返回 `manual-required` | `l3/validation.json` |

## 4. 自动阶段事实

### 4.1 构建、Node 与浏览器

| 项目 | 实测结果 | 证据 |
| --- | --- | --- |
| 隔离构建 | Vite `5.4.21`；`800 modules transformed`；`built in 17.13s`；退出码 `0`；存在 Sass 弃用与 chunk 体积提示 | `l3/logs/build.log` |
| 全仓 Node 范围 | `1233` 个测试文件；命令为 `node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"` | `l3/validation.json` |
| 全仓 Node 结果 | `4316 tests / 4315 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`；耗时 `1,495,958.7207 ms` | `l3/logs/node-test-full.log`、`l3/validation.json` |
| Node 跳过项 | `504 real X cookie through encrypted storage and native worker`，`# SKIP`；隔离环境未提供真实 X cookie | `l3/logs/node-test-full.log` |
| 全量 Playwright 范围 | `129` 个 spec | `l3/validation.json` |
| 全量 Playwright 结果 | `513 expected / 513 passed / 0 unexpected / 0 skipped / 0 flaky`；Playwright 耗时 `237,661.509 ms` | `l3/logs/playwright.log`、`l3/validation.json` |

### 4.2 代码、原件与结构检查

| 检查 | 实测结果 | 证据 |
| --- | --- | --- |
| 代码体积 | `checked=2104`、`limit=20000`、`violations=0` | `l3/validation.json` |
| 需求包 | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`old_implementation_payloads=0`、`zip_compared=true`；`1,037,045` bytes，SHA-256 `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec` | `l3/logs/package-check.log`、`l3/validation.json` |
| 冻结原件 | `469175` bytes，SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`，记录一致 | `l3/validation.json` |
| 当前 UI 用户脚本 | `723781` bytes，SHA-256 `38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e`，记录一致 | `l3/validation.json` |
| 批计划 | `PASS V1–V7` | `l3/logs/verify-batch-plan.log` |
| 有效矩阵结构 | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；这是结构校验，不是语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `PASS BATCH-TABLE B03`；表/计划 `196/196` | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `PASS ZERO-READER keys=2579` | `l3/logs/verify-readers.log` |
| 决策台账 | `PASS DECISION-LEDGER（15 项）` | `l3/logs/verify-decision-ledger.log` |
| 无 detail shell | `PASS no-detail-shell hits=0` | `l3/logs/scan-no-detail-shell.log` |
| JXL 解码器 | `JXL_DECODER_READY command=ffmpeg` | `l3/logs/preflight-jxl.log` |
| gallery-dl | 版本 `1.32.22` | `l3/logs/gallery-check.log` |
| 导出契约 | 退出码 `0`；`modules=632`、`seq=439/30`、`missing=2`、`state=62`；缺 seq `124,125`，保留为 WARNING | `l3/logs/export-contract.log`、`contract.json` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` 均退出码 `0` | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |

## 5. 人工待审项

自动阶段全部 PASS 后，L3 脚本返回 `manual-required`。以下人工门均未完成：

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 阶段有效义务逐条审阅：对 seq、条件、禁止事项、例外与负例进行语义和可运行证据审查；不得以结构 PASS 代替。
3. 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：T+0、T+5、T+10、T+15 的健康、建表、候选、抓取、下载、重扫、封面与逐站逐口限流、积压、错误、耗时和 CPU 事实。
5. 人工确认本脚本未自动重启生产，且不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。

## 6. WARNING、剩余事项与下一步

1. Node 有 `1` 项真实 X cookie 用例因隔离环境未提供凭据而跳过；未计作通过。
2. 导出契约仍报告缺 seq `124,125`。
3. 构建存在既有 Sass 弃用与 chunk 超过 500 kB 提示，但退出码为 `0`。
4. 既有生产进程持续写入 `.data/r275.db`，生产库文件大小在门禁期间变化；本轮未连接或修改生产库。
5. 本轮仅完成自动阶段；下一步由主控安排人工门、真实桌面启动与真实生产只读四轮采样。完成前不得登记为完整 L3 通过、已验收或已发布。

## 7. 本轮写入与证据

- 新增报告：`artifacts/B03/circle-y123-20261218/report-group-final-l3-new-site-release-r3.md`
- 新增证据：`artifacts/B03/circle-y123-20261218/final-l3-new-site-release-r3/20261223-041425/`
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产配置或任何业务代码；未启动、重启或停止生产服务。
