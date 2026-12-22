# R275 第四阶段 L2 独立门禁复验 r3（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`report-astra-phase4-l2-last12-fix.md`、当前维护台账、`docs/validation.md`
- 结论：**PASS（本轮指定 L2 门禁全部退出码 0；1 项真实 X 凭据用例按环境跳过，未计作通过）**

## 1. 汇总

- 正式隔离 Node：`4192` tests / `4191` pass / `0` fail / `1` skipped / `0` cancelled / `0` todo，退出码 `0`，runner duration `1531153.0444 ms`，外层耗时 `1531322 ms`。
- 隔离构建：退出码 `0`，Vite `792 modules transformed`；仅保留既有 Sass 弃用与 chunk 超过 500 kB 警告。
- 原件、批计划、有效排期、B05 批表、读者索引、20KB 扫描、`git diff --check` 与暂存 diff 检查均退出码 `0`。
- 剩余失败项：`0`。唯一跳过项为未设置 `R275_X_COOKIE_FILE` 的真实 X cookie 测试，不记作通过。

## 2. 范围与隔离

本轮只读产品与测试，未修改产品、测试、配置或矩阵，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。仅新增本报告、本轮证据目录，并同步维护台账。

- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 工作树状态数：`687`；暂存数：`0`
- 运行环境：Node `v24.21.0`，Python `3.10.3`
- 正式快照根：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305`
- Node 快照：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305\node-clean\repo`
- 正式 Node 数据目录：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305\node\data\node-full-built-r3`
- 正式 Node 临时目录：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305\node\data\tmp-node-full-built-r3`
- 正式 Node 图库根：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305\node\data\library-built-r3`
- 隔离构建物：`D:\tmp\r275-phase4-l2-gate-r3-clean2-20261220-212305\node-clean\repo\dist\web\index.html`
- 环境隔离：清除代理环境变量与 `R275_X_COOKIE_FILE`，设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_E2E_RUN_ROOT`、`R275_E2E_SCREENSHOTS`、`R275_E2E_WEB_ROOT`、`TMP`、`TEMP`。
- 快照完整性：`3225` 个非 `node_modules`/证据输入文件与工作树逐文件 SHA-256 一致，缺失 `0`、差异 `0`、额外 `0`；证据输入 `28638` 个文件；无 junction/reparse point；根目录特殊保留路径 `NUL` 按既有口径跳过。
- 历史 `artifacts` 中会被 Node 默认发现器误执行的历史测试入口已排除；`tests` 目录下不匹配发现规则的数据/夹具已保留。
- 为使依赖前端入口的 Node 用例使用独立构建物，正式运行前在快照内执行 `npm.cmd run build`，未使用主工作树 `dist`。

### 2.1 隔离准备诊断记录

- 首次诊断快照错误排除了全部 `artifacts`，导致依赖既有证据文件的用例缺文件；该次 `4190` 项中 `4171` 通过、`17` 失败、`2` 跳过，仅作诊断，不作为正式门禁。
- 清洁快照未带 `dist/web` 时，同一命令 `4190` 项中 `4183` 通过、`5` 失败、`2` 跳过，退出码 `1`；失败项为 `888`、`913`、`945`、`781`、`80`，均涉及前端入口等待或根路径 `404`。
- 在隔离快照内构建独立 `dist/web` 后，用全新数据目录重跑同一命令，正式结果为 `4192/4191/0/1`，退出码 `0`；原 `5` 项均通过，`640` 不再因缺构建物跳过。

## 3. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node（正式隔离快照，单用例 120s 上限） | `node --test --test-concurrency=1 --test-timeout=120000` | **0** | `4192` tests / `4191` pass / `0` fail / `1` skipped / `0` cancelled / `0` todo |
| 隔离构建（正式 Node 前置） | `npm.cmd run build` | **0** | Vite `792 modules transformed`；`dist/web/index.html` 已生成 |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、`functional_tests_executed=false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | **0** | 记录 `1120`、批次 `13`、判断性归属 `64`；`PASS V1–V7` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | **0** | `14 PASS + 1 预期 SKIP`（S6 历史过渡）；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | **0** | `T1–T7 PASS`；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | **0** | `ZERO_READER 0` / `TEST_ONLY 75` / 通过 `2418`；`PASS ZERO-READER keys=2493` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | **0** | 无输出；超限 `0` |
| 工作树空白检查 | `git diff --check` | **0** | 无输出；无尾随空白或冲突标记 |
| 暂存区空白检查（补充） | `git diff --cached --check` | **0** | 无输出；暂存 diff 为空 |

## 4. 全量 Node 结果

正式输出位于 `node-full.stdout.log`，结构化结果位于 `node-full-result.json`。

```text
ℹ tests 4192
ℹ suites 0
ℹ pass 4191
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 1531153.0444
```

唯一跳过项：

- `tests/integration/platform/504-gallery-verification.test.mjs:7`：`504 real X cookie through encrypted storage and native worker`；未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据，未计作通过。

无剩余失败项。

## 5. 未覆盖与边界

- `tests/e2e/phase4/phase4-tag-badge-layer.spec.js` 当前仍不存在；本轮指定命令未将其记为通过，也未重跑 E2E。
- 本轮未重跑瀑布流 E2E；其 `116/116` 结果仍引用 r2 的独立证据，不替代本轮 Node 或结构门禁结果。
- 本轮结果仅证明第四阶段指定 L2 门禁通过，不替代 L3 发布候选门禁、全量浏览器测试、真实桌面启动或发布验收。

## 6. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase4-l2-gate-r3.md`
- 快照与完整性：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r3/snapshot.json`、`snapshot-root.txt`、`baseline-sha256.json`
- 正式全量 Node：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r3/node-full-result.json`、`node-full.stdout.log`、`node-full.stderr.log`、`node-env.json`
- 无构建物诊断：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r3/node-full-no-build-result.json`、`node-full-no-build.stdout.log`、`node-full-no-build.stderr.log`
- 隔离构建：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r3/build-result.json`、`build.stdout.log`、`build.stderr.log`
- 原件与结构门禁：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r3/structure-gates-result.json` 及各命令的 `*.stdout.log`、`*.stderr.log`

## 7. 结论与下一步

- **PASS**：本轮第四阶段 L2 r3 指定门禁全部通过；正式全量 Node 无失败，仅保留 1 项真实 X 凭据环境跳过。
- **未验收/未发布**：第四阶段最终验收与发布仍未收口；主控可按本轮结果继续阶段收口，并保留缺失 tag badge 规格与真实 X 凭据跳过状态。
- **保护边界**：未修改产品或测试，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`，未批量暂存、清理或覆盖并行工作。
