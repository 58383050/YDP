# R275 crawl 队列阻塞与僵尸 running 任务修复 L3 发布候选门禁事实报告（Group）

- 批次：B03
- 席位：Group `group/group`
- 采集日期：2026-12-22（Asia/Shanghai）
- 状态：**L3 自动阶段全部 PASS；脚本返回 `manual-required`（退出码 `3`）；未验收、未发布、未提交**
- 结论依据：在包含当前全部改动的干净隔离快照上执行 `releaseCandidate=true` 的正式 L3。隔离构建、全仓 Node、全量 Playwright、20 KB、原件、需求包与结构检查全部通过；五项人工待审未完成，不能改写为完整 L3 PASS。
- 本轮证据目录：`artifacts/B03/circle-y123-20261218/final-l3-crawl-queue/20261222-224541/`
- 报告内相对路径默认相对 `artifacts/B03/circle-y123-20261218/`。

本轮未修改 `src/`、`tests/`、`.data/r275.db` 或任何业务代码，未启动、重启或停止生产服务，未覆盖历史报告。仅新增本轮证据与本报告，并同步当前维护台账。

## 1. 结论摘要

1. **正式 L3 自动阶段：全部 PASS。** 执行 `node tools/validate.mjs l3 --batch B03 --snapshot <本轮 contract.json> --evidence <本轮 l3> --workdir D:\tmp\r275-final-l3-crawl-queue-20261222-224541 --keep`，退出码 `3`，外层耗时 `1,836,080 ms`；`l3/validation.json` 状态为 `manual-required`。退出码 `3` 表示自动检查完成但还需人工门，不是 FAIL，也不是完整 L3 通过。
2. **独立检查与命令计数：** `9/9` 项独立检查 PASS，`15/15` 项命令 PASS；脚本列出 `5` 项人工待审。
3. **全仓 Node：** 退出码 `0`，发现 `1226` 个测试文件，`4287 tests / 4286 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`。唯一跳过项是 `504 real X cookie through encrypted storage and native worker`，未计入通过。
4. **全量 Playwright：** 退出码 `0`，`128 specs`，`512 expected / 512 passed / 0 unexpected / 0 skipped / 0 flaky`，隔离端口 `15262`，耗时 `279,330.539 ms`。
5. **构建与结构：** 隔离 `npm run build` 退出码 `0`，`796 modules transformed`，`built in 17.03s`；代码体积扫描 `checked=2084`、`limit=20000`、`violations=0`；需求包、冻结原件、当前 UI 用户脚本与全部结构工具通过。`export-contract` 仍报告缺 seq `124,125`，保留为 WARNING。
6. **本轮 crawl 修复直接回归：** `queue-blocking-remediation.test.mjs` 的 8 个用例在全仓 Node 中全部 PASS，覆盖并发 rescan 限额、增量优先、full-rescan 不串入普通 task-drain、running 心跳、僵尸回收、迟到结果隔离、退避冷却与最大自动重试次数。
7. **人工门未完成：** 五项人工审查仍全部待办；自动阶段结果不替代真实桌面、生产只读四轮采样、2313 条有效矩阵逐条语义审查和五项最高要求独立核查。

## 2. 发布候选清单、隔离快照与生产边界

### 2.1 发布候选清单

- 清单：`final-l3-crawl-queue/20261222-224541/dispatch-manifest.json`
- 字段：`taskType=group-gate`、`model=group/group`、`batch=["B03"]`、`validationLayer=l3`、`releaseCandidate=true`、`readOnly=true`、`allowProduction=false`、`allowTests=false`、`allowProductCode=false`、`allowBuild=false`、`mutate=[]`
- 清单校验：`node tools/check-workflow-manifest.mjs .../dispatch-manifest.json` 退出码 `0`，输出 `PASS ... task=group-gate model=group/group layer=l3 mutate=0`，证据 `manifest-check.log`。

### 2.2 隔离快照

- 隔离工作区：`D:\tmp\r275-final-l3-crawl-queue-20261222-224541`，使用 `--keep` 保留。
- 快照来源：执行时的当前完整工作树，包含 crawl 队列阻塞与僵尸 running 任务修复的全部未提交产品与测试改动；不复制 `.git`、`.data`、`config.json` 和生产凭据，`node_modules` 在隔离工作区复用。
- 运行前根工作树输入哈希：`pre-run-input-hashes.json`，`3026` 个输入。
- 运行后根工作树输入哈希：`root-integrity-after.json`，`3026` 个输入。
- 根工作树完整性：`root-integrity-summary.json` 为 `3026/3026` 一致，`missing=0`、`extra=0`、`changed=0`。
- 隔离快照与运行前输入比较：`snapshot-integrity-summary.json` 为 `beforeCount=3026`、`missing=0`、`changed=28`、`unchanged=2998`。其中 `28` 项 changed 包含 `27` 个隔离端口改写文件（`playwright.config.js` 及 E2E 副本）和 `1` 个视觉输出 `artifacts/B10/m3/502-sections.png`；`10` 项额外视觉输出位于 `artifacts/B10/m1`、`artifacts/B10/m2`、`artifacts/B10/m3` 和 `artifacts/closing-final/astra-1345-ui`。这些差异属于隔离副本运行产物，不是根工作树业务改动。

### 2.3 生产边界

- 门禁开始前生产端口 `3001` 已由现有桌面进程监听：PID `153368`，命令 `node src\server\main.js --desktop`。本轮未启动、重启或停止该进程。
- 生产端口 `3001` 在门禁运行前后均由同一 PID `153368` 监听；隔离端口范围 `15199–15498` 运行前后均无残留监听。
- 生产库 `.data/r275.db` 在门禁期间被上述运行中的生产进程正常写入：运行前 `3,649,474,560` bytes、SHA-256 `ed50e1226d62671879b0009657b37cec5b47f4f25baf46818c58d8faf9e3b104`；运行后 `3,661,639,680` bytes、SHA-256 `fe1ef6cdfab604e5177e7c61c7bab4ef529af2e65ed099e2d420793bf145cd43`。本轮门禁使用独立隔离数据目录，未连接或修改生产库；该变化来自已存在的生产进程，不能据此宣称数据库哈希不变。
- 证据：`baseline.json`、`production-boundary-after.json`、`root-integrity-summary.json`、`snapshot-integrity-summary.json`。

## 3. 正式 L3 执行记录

```powershell
node tools/validate.mjs l3 --batch B03 `
  --snapshot artifacts/B03/circle-y123-20261218/final-l3-crawl-queue/20261222-224541/contract.json `
  --evidence artifacts/B03/circle-y123-20261218/final-l3-crawl-queue/20261222-224541/l3 `
  --workdir D:\tmp\r275-final-l3-crawl-queue-20261222-224541 `
  --keep
```

| 项目 | 实际入口 | 结果 | 证据 |
| --- | --- | --- | --- |
| 正式 L3 | `node tools/validate.mjs l3` | 退出码 `3`；`status=manual-required`；外层耗时 `1,836,080 ms`；`validation.json` 记录 `1,835,898 ms` | `l3-exit.json`、`l3-console.log`、`l3/validation.json`、`l3/report.md` |
| 独立检查 | 脚本内置 | `9/9` PASS | `l3/validation.json` |
| 命令项 | 脚本内置 | `15/15` PASS | `l3/validation.json`、`l3/logs/` |
| 人工门 | 脚本列出 | `5` 项待审，未由脚本冒充完成 | `l3/validation.json`、`l3/report.md` |

## 4. 自动阶段明细

### 4.1 构建、Node 与浏览器

| 项目 | 实测结果 | 证据 |
| --- | --- | --- |
| 隔离构建 | `npm run build` 退出码 `0`；`796 modules transformed`；`built in 17.03s`；保留 Sass 弃用与 chunk 超过 500 kB 警告 | `l3/logs/build.log` |
| 全仓 Node | `npm test` 退出码 `0`；`1226` 个测试文件；`4287 tests / 4286 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`；`duration_ms=1,525,755.3158` | `l3/logs/node-test-full.log`、`l3/validation.json` |
| 全量 Playwright | 退出码 `0`；`128 specs`；`512 expected / 512 passed / 0 unexpected / 0 skipped / 0 flaky`；隔离端口 `15262`；耗时 `279,330.539 ms` | `l3/logs/playwright.log`、`l3/validation.json` |
| Node 跳过项 | `504 real X cookie through encrypted storage and native worker` 标记 `# SKIP`，不计通过 | `l3/logs/node-test-full.log` |
| crawl 修复直接回归 | `queue-blocking-remediation.test.mjs` 的 8 个用例全部 PASS | `l3/logs/node-test-full.log` |

### 4.2 代码、原件与结构检查

| 检查 | 实测结果 | 证据 |
| --- | --- | --- |
| 代码体积 | `checked=2084`、`limit=20000`、`violations=0` | `l3/validation.json` |
| 需求包 | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`old_implementation_payloads=0`、`zip_compared=true`、`functional_tests_executed=false`；包 SHA-256 `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec` | `l3/logs/package-check.log`、`l3/validation.json` |
| 冻结原件 | `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 字节数与 SHA-256 匹配；`469175` bytes，`c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc` | `l3/validation.json` |
| 当前 UI 用户脚本 | `sources/Yande.re 瀑布流浏览-0.39.2.user.js` 字节数与 SHA-256 匹配；`723781` bytes，`38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e` | `l3/validation.json` |
| 批计划 | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` | `l3/logs/verify-batch-plan.log` |
| 有效排期/矩阵结构 | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；`S6` 为历史过渡跳过，非语义审核 | `l3/logs/verify-schedule.log` |
| B03 批表 | `PASS BATCH-TABLE B03`；表/计划 `196/196`、seq 顺序一致、原文与 fill 对齐、已实现 `196` | `l3/logs/verify-batch-table-B03.log` |
| 读者索引 | `PASS ZERO-READER keys=2545`；扫描产出 `506` 文件、消费面 `620` 文件、测试 `786` 文件 | `l3/logs/verify-readers.log` |
| 决策台账 | `PASS DECISION-LEDGER（15 项）` | `l3/logs/verify-decision-ledger.log` |
| 无 detail shell | `PASS no-detail-shell hits=0` | `l3/logs/scan-no-detail-shell.log` |
| JXL 解码器 | `JXL_DECODER_READY command=ffmpeg` | `l3/logs/preflight-jxl.log` |
| gallery-dl | 版本 `1.32.22` | `l3/logs/gallery-check.log` |
| 导出契约 | 命令退出码 `0`；`modules=620`、`seq=439/30`、`missing=2`、`state=56`，缺 seq `124,125`；保留为 WARNING | `l3/logs/export-contract.log`、`contract.json` |
| Git 空白检查 | `git diff --check`、`git diff --cached --check` 均退出码 `0` | `l3/logs/git-diff-check.log`、`l3/logs/git-diff-cached-check.log` |

## 5. 人工待审项

正式脚本状态为 `manual-required`，以下五项均未完成，不能由自动测试替代：

1. 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
2. 当前有效义务逐条语义审阅：2313 条有效矩阵的 seq、条件、禁止事项、例外与负例；不以结构 PASS 代替业务语义验收。
3. `AGENTS §7` 真实桌面快捷方式启动：新进程、运行版本、HTTP 200、首屏可阅读耗时与基本操作。
4. 真实生产只读取证：`T+0/T+5/T+10/T+15` 的健康、建表、候选、抓取、下载、重扫、封面及逐站逐口限流事实。
5. 生产边界确认：本脚本不自动重启生产，不以隔离副本、脚本退出码或历史 PASS 冒充完整 L3。

## 6. WARNING 与未解决事项

1. **人工门未完成：** 正式 L3 仍为 `manual-required`，未验收、未发布、未提交。
2. **Node 跳过项：** `504 real X cookie through encrypted storage and native worker` 跳过 1 项，未计作通过。
3. **导出契约：** `export-contract` 仍报告缺 seq `124,125`；本次命令退出码为 `0`，但该缺口未消失。
4. **构建警告：** 存在 Sass 弃用警告及超过 500 kB 的 chunk 警告；构建退出码为 `0`。
5. **结构检查边界：** `verify-schedule` 是结构校验，`S6` 使用历史过渡模式；它不代替 2313 条有效义务的逐条语义审核。
6. **生产库并发写入：** 现有生产桌面进程在门禁期间持续运行并写入 `.data/r275.db`，因此数据库哈希发生变化；本轮未连接或修改生产库，也未启停生产服务。

## 7. 本轮写入与下一步

- 本轮新增：`final-l3-crawl-queue/20261222-224541/` 证据目录、本报告，并追加当前维护台账记录。
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产配置或任何业务代码；未启动、重启或停止生产服务。
- 下一步：由主控安排五项人工门与真实桌面/生产只读四轮采样；完成人工审查并另行留证后，才可由主控收口发布候选。当前不得登记为完整 L3 通过、已验收或已发布。
