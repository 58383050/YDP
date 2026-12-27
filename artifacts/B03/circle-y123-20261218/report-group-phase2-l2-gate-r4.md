# 第二阶段 L2 独立门禁复验 r4

日期：2026-12-20  
席位：`group/group`  
仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（`main...origin/main [ahead 2]`）  
Node.js：`v24.21.0`  
Python：`3.10.3`  
PowerShell：`5.1.19041.6456`  
证据目录：`artifacts/B03/circle-y123-20261218/phase2-l2-gate-r4/20261220-113707/`  
隔离快照：`D:\tmp\r275-phase2-l2-gate-r4-20261220-113707\repo`

## 结论

**本轮用户指定的第二阶段 L2 独立门禁复验 r4 全部通过，无剩余失败项。**

- 全量 Node 回归正常结束，退出码 `0`，统计为 **4042 tests / 4041 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo**，耗时 `1511273.4183 ms`。
- 原件与结构门禁、20KB 体积扫描和 `git diff --check` 全部退出码 `0`。
- 执行前后对仓库 `src`、`tests`、`tools` 共 2,153 个文件计算 SHA256，前后清单一致；本轮未修改产品源码或测试源码。
- 本轮未运行隔离构建和浏览器 E2E，不据此宣称完整 L2、L3、已验收、已发布或已提交。

## 隔离与范围

本轮从当前共享工作树建立新的最小隔离快照，包含当前 `src`、`tests`、`tools`、`docs`、`ledger`、`sources`、`_intake`、`dist`、配置和测试引用的 57 个 `artifacts` 夹具；`node_modules` 以联接指向仓库只读依赖，全量 Node 测试的 `TEMP`/`TMP` 隔离在证据目录下的 `temp/node-full`，并清除代理及 `R275_DATA_DIR`、`R275_VALIDATION_ROOT`、`R275_X_COOKIE_FILE`、`R275_E2E_PORT` 环境变量。

工作树原有大量未提交并行修改保持原样。本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。除本报告外，仅新增本轮证据目录。

## 命令与退出码

| 命令 | 退出码 | 客观结果 |
|---|---:|---|
| `node --test --test-concurrency=1 --test-timeout=120000`（隔离快照） | `0` | `4042 tests / 4041 pass / 0 fail / 1 skipped / 0 cancelled / 0 todo`；耗时 `1511273.4183 ms` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `0` | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`G=536`、`nonG=572`、`do_not_reask=123`、`byte_preserved_entries=38`、`module_G_coverage=536`、`old_implementation_payloads=0`、`zip_compared=true`、`functional_tests_executed=false` |
| `node tools/verify-batch-plan.mjs` | `0` | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | `0` | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；候选模式，非语义审核 |
| `node tools/verify-batch-table.mjs B03` | `0` | `PASS BATCH-TABLE B03`；`196/196`，已实现 `196` |
| `node tools/verify-readers.mjs` | `0` | `PASS ZERO-READER keys=2444`；`ZERO_READER 0`、`TEST_ONLY 74` |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | `0` | 超限文件 `0` 个 |
| `git diff --check` | `0` | 无输出 |

## 剩余失败项

无。全量 Node 回归和全部指定结构门禁均为零失败。

## 跳过项

- `tests/integration/platform/504-gallery-verification.test.mjs:7` 的 `504 real X cookie through encrypted storage and native worker` 被跳过；跳过条件为未设置 `R275_X_COOKIE_FILE`。该项不是通过项，保持缺测。

## 证据索引

证据均位于 `artifacts/B03/circle-y123-20261218/phase2-l2-gate-r4/20261220-113707/`：

- 全量 Node：`node-full-regression-timeout120s.stdout.log`、`node-full-regression-timeout120s.stderr.log`、`node-full-regression-timeout120s-result.json`
- 结构门禁：`structural-gates-results.json` 及各项 `.stdout.log` / `.stderr.log` / `size-scan-over-20kb.log`
- 环境与基线：`environment.txt`、`snapshot-setup.txt`、`git-status-before.txt`、`git-status-after.txt`、`git-log.txt`
- 完整性核对：`source-test-tools-sha256-before.txt`、`source-test-tools-sha256-after.txt`、`source-integrity.txt`
- 目标路径差异：`target-diff-before.diff`、`target-diff-cached-before.diff`、`target-diff-after.diff`、`target-diff-cached-after.diff`、`target-diff-status.txt`

## 范围声明

本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。除本报告外，仅新增本轮证据目录；工作树中其他并行改动保持原样。
