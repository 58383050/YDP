# R275 第五阶段轻量 L2 独立门禁（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 阶段：第五阶段（备份与可靠性 `05-01`～`05-03`）
- 依据：`report-astra-phase5-remediation.md`、当前维护台账、`docs/validation.md`
- 结论：**目标测试集合与结构门禁通过；原目录参数写法有 1 项命令语法 WARNING；未发布、未提交**

## 1. 本轮目标与边界

按主控指定范围执行第五阶段轻量 L2 独立门禁：只运行第五阶段受影响 Node 测试目录、指定守卫文件、隔离构建、第五阶段 E2E、原件与结构门禁、20KB 体积扫描和 `git diff --check`。

本轮未运行全仓 `4190` 项 Node 测试，未执行 L3 发布候选门禁，未修改产品、测试、配置或矩阵，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。

## 2. 基线与隔离

- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 快照时工作树状态数：`703`；暂存数：`0`
- 隔离快照根：`D:\tmp\r275-phase5-l2-gate-20261220-223718`
- 隔离仓库：`D:\tmp\r275-phase5-l2-gate-20261220-223718\repo`
- 独立 Node 数据目录：`D:\tmp\r275-phase5-l2-gate-20261220-223718\data\node`
- 独立 E2E 数据目录：`D:\tmp\r275-phase5-l2-gate-20261220-223718\data\e2e`
- 独立临时目录：`D:\tmp\r275-phase5-l2-gate-20261220-223718\data\tmp`
- 独立图库根：`D:\tmp\r275-phase5-l2-gate-20261220-223718\data\library`
- 独立 E2E 截图目录：`D:\tmp\r275-phase5-l2-gate-20261220-223718\data\screenshots`
- 隔离构建物：`D:\tmp\r275-phase5-l2-gate-20261220-223718\repo\dist\web\index.html`
- 快照完整性：非 `node_modules` 输入文件 `2379` 个，逐文件 SHA-256 缺失 `0`、差异 `0`；重解析点 `0`；`node_modules` 复制到副本。
- E2E 使用端口 `15199`；运行结束后端口 `15199` 已释放。

隔离副本未携带主工作树 `.data`、`dist`、`config.json`、`.env*` 或临时日志；测试数据、临时文件、图库根、截图和构建物均在本次快照根内。

## 3. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
| --- | --- | ---: | --- |
| 隔离构建 | `npm.cmd run build` | **0** | Vite `792 modules transformed`；`dist/web/index.html` 已生成 |
| Node 原命令（目录参数） | `node --test --test-concurrency=1 --test-timeout=120000 tests/integration/backup tests/integration/restore tests/integration/notifications tests/unit/platform/egress-whitelist.test.js tests/unit/web/topbar-model.test.js tests/integration/identity/schema-negative.test.js` | **1** | `19` tests / `16` pass / `3` fail / `0` skipped；3 个失败均为 Node 将目录参数当作模块路径后的 `MODULE_NOT_FOUND` |
| Node 等价文件展开 | `node --test --test-concurrency=1 --test-timeout=120000` + 3 个受影响目录下 `56` 个 `*.test.js`/`*.test.mjs` 文件 + 上述 3 个守卫文件，共 `59` 个测试文件 | **0** | `143` tests / `143` pass / `0` fail / `0` skipped / `0` cancelled / `0` todo |
| 第五阶段 E2E | `node_modules\.bin\playwright.cmd test tests/e2e/artist-panel/phase5-error-history.spec.js --workers=1 --reporter=line,json` | **0** | `3` expected / `0` unexpected / `0` skipped / `0` flaky |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、functional_tests_executed `false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | **0** | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | **0** | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187` 行、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行；S6 历史过渡 SKIP |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | **0** | `PASS BATCH-TABLE B05`；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | **0** | `PASS ZERO-READER keys=2493`；`ZERO_READER 0` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | **0** | 无匹配；超限 `0` |
| 工作树空白检查 | `git diff --check` | **0** | 无输出 |
| 暂存区空白检查（补充） | `git diff --cached --check` | **0** | 无输出；暂存 diff 为空 |

## 4. Node 命令写法事实

主控给出的原始命令把 `tests/integration/backup`、`tests/integration/restore`、`tests/integration/notifications` 三个目录直接传给 `node --test`。当前环境 Node.js `v24.21.0` 不接受目录参数，三个目录被当作模块文件加载，分别报 `MODULE_NOT_FOUND`；同一次命令中的三个明确文件共 `16` 项全部通过。因此原命令退出码为 `1`，但这不是产品断言或测试用例失败。

为验证同一目标目录的实际测试集合，按 Node 测试发现规则将三个目录展开为 `56` 个 `*.test.js`/`*.test.mjs` 文件，再加三个明确守卫文件，共 `59` 个测试文件，使用相同的 `--test-concurrency=1` 与 `--test-timeout=120000` 参数重跑：

```text
tests 143
pass 143
fail 0
cancelled 0
skipped 0
todo 0
duration_ms 58792.91
```

完整展开后的命令行、工作目录、退出码和日志路径记录在 `node-phase5-expanded-result.json`。Astra 报告中的 `142/142` 是其交付时自测记录；本轮当前工作树独立实测为 `143/143`，两者不混用。

## 5. 构建与 E2E 事实

- 构建退出码 `0`，Vite `792 modules transformed`，耗时约 `17.981s`。
- 构建 stderr 保留既有 Sass 旧 API / `@import` 弃用警告和 chunk 超过 `500 kB` 警告，未导致构建失败。
- E2E 使用隔离构建物、独立数据目录、端口 `15199` 和系统 Chrome；Playwright 统计为 `expected 3`、`unexpected 0`、`skipped 0`、`flaky 0`，退出码 `0`。
- 覆盖用例：主行当前错误与累计次数、当前错误进入最新任务且旧失败保留在任务历史详情、B04 通知卡合合同一错误并指向最新任务。

## 6. 结果分类

- **通过**：等价展开后的第五阶段 Node 测试集合 `143/143`；隔离构建；第五阶段 E2E `3/3`；原件与包结构检查；批计划；有效排期/矩阵结构；B05 批表；读者索引；20KB 扫描；`git diff --check`；补充 `git diff --cached --check`。
- **WARNING**：原始 Node 目录参数写法在 Node.js `v24.21.0` 下退出 `1`，原因是 CLI 不接受目录作为测试入口；后续复验应使用文件展开列表或等价 glob。
- **未验收/未执行**：全仓 `4190` 项 Node 测试按用户要求未运行；L3 发布候选门禁、全量浏览器测试、真实桌面启动、真实 24 小时连续运行、真实历史生产备份取样和 11:25 旧实例退出原因取证均不在本轮范围，不能由本轮结果替代。
- **未发布/未提交**：本轮未提交、未推送、未发布；未修改产品、测试、配置或矩阵。
- **保护事项**：未启动或重启生产服务，未修改 `.data/r275.db`，未批量暂存、清理或覆盖并行工作。

## 7. 证据路径

本轮证据目录：`artifacts/B03/circle-y123-20261218/phase5-l2-gate/20261220-223718/`

- 快照与完整性：`snapshot.json`、`baseline-files.json`
- 构建：`build-result.json`、`build.stdout.log`、`build.stderr.log`
- Node 原命令：`node-phase5-result.json`、`node-phase5.stdout.log`、`node-phase5.stderr.log`
- Node 等价展开：`node-phase5-expanded-result.json`、`node-phase5-expanded.stdout.log`、`node-phase5-expanded.stderr.log`
- E2E：`e2e-phase5-result.json`、`e2e-phase5.stdout.log`、`e2e-phase5.stderr.log`
- 原件与结构门禁：`structure-gates-result.json`、`structure-*.stdout.log`、`structure-*.stderr.log`

## 8. 下一步

主控可据本轮等价展开后的 `143/143`、E2E `3/3` 与全部门禁退出 `0` 推进第五阶段 L2 收口；后续派单或复验命令需避免把目录直接传给 `node --test`，改为文件展开列表或等价 glob。全仓 `4190`、L3、真实长期运行与最终发布仍按原流程另行执行。
