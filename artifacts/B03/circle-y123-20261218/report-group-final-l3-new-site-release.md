# R275 新站发布候选最终 L3 门禁事实报告（Group）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-23（Asia/Shanghai）
- 状态：**L3 自动阶段 FAIL；未验收、未发布、未提交**
- 结论依据：在包含当前全部工作树改动的干净隔离快照上执行 `releaseCandidate=true` 的正式 L3。隔离构建、20 KB、原件、需求包与结构检查通过；全仓 Node 在 `821-start-rate.test.mjs` 出现断言失败后不能自然退出，Playwright 未进入。因此本轮没有全仓 Node 最终计数或 Playwright 执行计数，也没有返回 `manual-required`。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-new-site-release/20261223-024707/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。

## 1. 结论摘要

1. **正式 L3 自动阶段 FAIL。** 执行 `node tools/validate.mjs l3` 返回退出码 `1`，`l3/validation.json` 状态为 `fail`。脚本列出的 `5` 项人工待审未完成；由于自动阶段已失败，不能登记为 `manual-required` 或完整 L3 PASS。
2. **隔离前置检查通过。** 清单 `releaseCandidate=true` 校验通过；隔离构建退出码 `0`；20 KB 检查 `2104` 个文件、`0` 超限；需求包、冻结原件、当前 UI 用户脚本、批计划、有效矩阵结构、B03 批表、读者索引、无 detail shell、JXL 与 gallery-dl 检查均通过。
3. **全仓 Node 失败并阻塞退出。** Node 作用域发现 `1233` 个测试文件；正式运行到 `tests/unit/platform/821-start-rate.test.mjs` 时，日志观察到两项失败，随后测试子进程长时间零 CPU 且无子进程，无法产生最终 `tests/pass/fail/skipped` 汇总。为避免无限等待，本轮只终止了本轮隔离验证进程树并保留失败证据。
4. **定向复核确认 G 站启动间隔断言不匹配。** 在保留的同一隔离快照执行 `821-start-rate.test.mjs`，结果为 `7 tests / 5 pass / 1 fail / 1 cancelled`。其中 `212/821 G and R34 share a proxy but have independent start clocks` 期望 G 在 `10300/10600/10900` 启动，实际仅观察到 `10600`；另一用例等待 `300 ms` 时钟推进超时。该定向结果用于记录失败事实，不改写正式全仓 Node 结果。
5. **全量 Playwright 未执行。** L3 在 Node 阶段停止，虽然隔离范围发现 `129` 个 E2E spec，但没有 Playwright 运行计数，不能引用历史 E2E 结果替代本轮。

## 2. 发布候选清单与隔离边界

### 2.1 发布候选清单

- 清单：`final-l3-new-site-release/20261223-024707/dispatch-manifest.json`
- 字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer=l3`、`releaseCandidate=true`、`readOnly=true`、`allowProduction=false`、`allowTests=false`、`allowProductCode=false`、`allowBuild=false`、`mutate=[]`
- 校验命令：`node tools/check-workflow-manifest.mjs artifacts/B03/circle-y123-20261218/final-l3-new-site-release/20261223-024707/dispatch-manifest.json`
- 校验结果：退出码 `0`；`PASS ... task=group-gate model=group/group layer=l3 mutate=0`，证据 `manifest-check.log`

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-new-site-release-20261223-024707`，使用 `--keep` 保留。
- 快照来源：执行时当前完整工作树，包含启动端口快速重试、429 节点顺延冷却、G 站 400ms、candidate 发布门禁、新站入流提示与完整相似簇筛选的全部当前改动。
- 隔离规则：不复制 `.git`、`.data`、`config.json` 和生产凭据；使用独立数据目录、端口和构建物，`node_modules` 仅在隔离工作区复用。
- 快照输入：`HEAD=526238a2599274db91349bb00ae7000c5be26823`；基线状态见 `baseline.json`、`git-status-before.txt`、`head.txt`。

### 2.3 生产边界

- 门禁开始前，生产端口 `3001` 由既有 PID `43684` 监听，命令为 `node src\server\main.js --desktop`。
- 门禁结束并终止本轮隔离进程树后，生产端口 `3001` 仍由同一 PID `43684` 监听；本轮未启动、重启或停止生产服务。
- 既有生产进程在门禁期间继续运行，`.data/r275.db` 从 `3,734,593,536` bytes 变为 `3,763,449,856` bytes。本轮正式 L3 和定向 Node 复核均使用隔离数据目录，没有连接生产库；不能把该文件变化归为本轮门禁写入。
- 证据：`baseline.json`、`production-boundary-after.json`。

## 3. 正式 L3 执行记录

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-new-site-release/20261223-024707/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-new-site-release/20261223-024707/l3 `
  --workdir D:\tmp\r275-final-l3-new-site-release-20261223-024707 `
  --keep
```

| 项目 | 实际结果 | 证据 |
| --- | --- | --- |
| 正式 L3 | 退出码 `1`；`status=fail`；外层耗时 `2,661,782 ms` | `l3-exit.json`、`l3-console.log`、`l3/validation.json` |
| 自动命令 | 已记录 `14` 项，`13` 项退出码 `0`；`node-test-full` 因本轮终止隔离进程树未自然退出 | `l3/validation.json`、`l3/logs/` |
| 人工门 | 脚本仍列出 `5` 项待审，但因自动阶段失败未进入 `manual-required` | `l3/validation.json`、`l3/report.md` |
| 进程处置 | 全仓 Node 在失败后卡住；只终止本轮验证根 PID `149268` 及其隔离子进程树 | `first-attempt-hang.json` |

## 4. 自动阶段事实

### 4.1 构建、Node 与浏览器

| 项目 | 实测结果 | 证据 |
| --- | --- | --- |
| 隔离构建 | `npm run build` 退出码 `0`；`800 modules transformed`；`built in 16.11s` | `l3/logs/build.log` |
| 全仓 Node 范围 | `1233` 个测试文件；命令为 `node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"` | `l3/validation.json` |
| 全仓 Node 结果 | 失败且未完成；日志观察到 `821 G leaves excess catalogs queued and permits images independently` 与 `212/821 G and R34 share a proxy but have independent start clocks` 失败；无最终汇总计数 | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 进程状态 | `821-start-rate` 子进程 PID `156876` 创建于 `03:12:24`；在约十九分钟观察窗内 CPU 保持 `0.59375` 秒、无 CPU 增量且无子进程 | `first-attempt-hang.json` |
| 定向复核 | `node --test --test-concurrency=1 --test-timeout=30000 <snapshot>/tests/unit/platform/821-start-rate.test.mjs` 退出码 `1`；`7 tests / 5 pass / 1 fail / 1 cancelled`；失败断言期望 G 时间点 `10300/10600/10900`，实际仅 `10600`；另一用例等待 `300 ms` 推进超时 | `diagnostic-821.log` |
| 全量 Playwright | 未执行；L3 在 Node 阶段停止；仅发现 `129` 个 spec，无 expected/pass/fail 计数 | `l3/validation.json` |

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
| 导出契约 | 命令退出码 `0`；`modules=632`、`seq=439/30`、`missing=2`、`state=62`；缺 seq `124,125`，保留为 WARNING | `l3/logs/export-contract.log`、`contract.json` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` 均退出码 `0` | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |

## 5. 失败事实与阻塞

1. **正式 L3 失败点：** 全仓 Node 在 `tests/unit/platform/821-start-rate.test.mjs` 出现失败，随后测试子进程不退出，无法产生 Node 最终汇总，也无法进入 Playwright。
2. **可复核断言差异：** `212/821 G and R34 share a proxy but have independent start clocks` 的期望仍按 G 在 `300 ms` 节奏启动，实际只观察到 `10600`；定向复核中等待 `300 ms` 推进的另一用例超时。本报告只记录事实，不作业务根因裁决。
3. **人工门未完成：** 五项最高要求独立核查、2313 条有效义务逐条语义审查、真实桌面快捷方式启动、生产只读 `T+0/T+5/T+10/T+15` 采样和生产边界人工确认均未完成。
4. **未进入的自动阶段：** 全量 Playwright 未执行；因此本轮没有全仓 Node 与 Playwright 的通过计数。

## 6. WARNING 与剩余事项

1. 导出契约仍报告缺 seq `124,125`。
2. 构建存在 Sass 弃用与 chunk 体积提示，但构建退出码为 `0`。
3. 既有生产进程持续写入 `.data/r275.db`，生产库文件大小在门禁期间变化；本轮未连接或修改生产库。
4. 正式 L3 必须由主控安排 Astra 核查 `821-start-rate.test.mjs` 的失败与卡住事实，处理完成后重建干净快照并重新执行完整 L3；Group 本轮不修改产品代码或测试。

## 7. 本轮写入与下一步

- 本轮新增：`final-l3-new-site-release/20261223-024707/` 证据目录、本报告，并在当前维护台账追加本轮失败事实。
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产配置或任何业务代码；未启动、重启或停止生产服务。
- 下一步：由主控决定交 Astra 处理 Node 失败；整改后必须重新执行完整 `releaseCandidate=true` L3。当前不得登记为自动阶段 PASS、完整 L3 通过、已验收或已发布。
