# 第二阶段 L2 独立门禁复验 r2

日期：2026-12-20
席位：`group/group`
仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（`main...origin/main [ahead 2]`）
Node.js：`v24.21.0`
Python：`3.10.3`
证据目录：`artifacts/B03/circle-y123-20261218/phase2-l2-gate-r2/20261220-102111/`
隔离快照：`D:\tmp\r275-phase2-l2-gate-r2-20261220-102111\repo`

## 结论

**L2 门禁未通过，不登记为全绿、未验收、未发布、未提交。**

- 全量 Node 回归正常结束，未复现 r1 的挂起路径；退出码 `1`，统计为 **4042 tests / 4026 pass / 15 fail / 1 skipped / 0 cancelled**，耗时 `1510751 ms`。
- 按测试名核对，r1 报告列出的 15 项稳定失败未再出现在 r2 失败列表中；但 r2 仍有 15 项失败。其中 13 项在 8 个失败文件的定向复跑中稳定复现，2 项仅在本次全量运行出现、定向复跑通过。
- 指定的原件、结构、20KB 体积和 `git diff --check` 门禁全部退出码 `0`。
- 本报告只覆盖用户指定的 Node 回归与结构门禁；未运行隔离构建和浏览器 E2E，不据此宣称完整 L2、L3 或发布通过。

## 隔离与范围

共享工作树的 `artifacts/` 下存在大量归档仓库副本；Node 24 在不传路径参数时会按默认发现规则递归进入这些目录。为执行用户给定的无路径命令并满足 L2 隔离要求，本轮从当前工作树建立最小隔离快照，包含当前 `src`、`tests`、`tools`、配置、文档、台账、来源目录及 57 个测试引用 artifact 夹具，排除归档仓库副本；快照内共 1,164 个 `*.test.js` / `*.test.mjs` 文件。`TEMP`、`TMP`、`TMPDIR` 指向证据目录下的 `temp/node-full/`。

执行前后 `git status --short --branch` 均为 539 行；`src`、`tests`、`tools` 共 2,153 个文件的 SHA256 前后无差异（`source-test-tools-sha256-before.txt` 与 `source-test-tools-sha256-after.txt`）。

## 命令与退出码

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `node --test --test-concurrency=1 --test-timeout=120000`（隔离快照） | `1` | `4042 tests / 4026 pass / 15 fail / 1 skipped / 0 cancelled`；耗时 `1510751 ms` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `0` | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`G=536`、`nonG=572`、`do_not_reask=123`、`byte_preserved_entries=38`、`module_G_coverage=536`、`old_implementation_payloads=0`、`zip_compared=true`、`functional_tests_executed=false` |
| `node tools/verify-batch-plan.mjs` | `0` | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | `0` | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；候选模式，非语义审核 |
| `node tools/verify-batch-table.mjs B03` | `0` | `PASS BATCH-TABLE B03`；`196/196` |
| `node tools/verify-readers.mjs` | `0` | `PASS ZERO-READER keys=2444`；`ZERO_READER 0 / TEST_ONLY 74 / 通过 2370` |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | `0` | 超限文件 `0` 个 |
| `git diff --check` | `0` | 无输出 |

## 全量 Node 失败项

定向复跑命令为：

```text
node --test --test-concurrency=1 --test-timeout=120000 tests/integration/download/1066-pixiv-unknown-size.test.js tests/integration/identity/562-account-standard-name.test.mjs tests/integration/identity/names.test.js tests/integration/migration/520-resume-all-roots.test.js tests/tools/validation-plan.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/download/1066-stream-no-content-length.test.js tests/unit/download/1066-streaming-transfer.test.js
```

定向复跑退出码 `1`，统计为 **72 tests / 59 pass / 13 fail / 0 skipped / 0 cancelled**。以下 15 项为本次全量运行的失败项：

| # | 测试位置 | 实际 / 期望 | 定向复跑 |
|---:|---|---|---|
| 1 | `tests/integration/download/1066-pixiv-unknown-size.test.js:24` | 实际 `failed`；期望 `completed`（断言 `:129`） | 稳定复现 |
| 2 | `tests/integration/identity/562-account-standard-name.test.mjs:29` | 实际 `null`；期望 `P 主名`（断言 `:35`） | 稳定复现 |
| 3 | `tests/integration/identity/562-account-standard-name.test.mjs:39` | 实际 `人工旧主名`；期望 `D 名`（断言 `:47`） | 稳定复现 |
| 4 | `tests/integration/identity/562-account-standard-name.test.mjs:51` | 实际 `null`；期望 `P 名`（断言 `:56`） | 稳定复现 |
| 5 | `tests/integration/identity/562-account-standard-name.test.mjs:63` | 实际 `人工旧主名`；期望 `X 名`（断言 `:72`） | 稳定复现 |
| 6 | `tests/integration/identity/562-account-standard-name.test.mjs:75` | 实际 `null`；期望 `候选 P`（断言 `:89`） | 稳定复现 |
| 7 | `tests/integration/identity/names.test.js:162` | 实际 `['Y_OLD']`；期望 `['P_OLD', 'Y_OLD']`（断言 `:169`） | 稳定复现 |
| 8 | `tests/integration/migration/520-resume-all-roots.test.js:106` | 实际 `blocked`；期望 `done`（断言 `:114`） | 复跑通过 |
| 9 | `tests/tools/validation-plan.test.mjs:325` | `EPERM`：`rmSync` 清理临时目录失败（`:344`） | 复跑通过（短临时目录） |
| 10 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs:410` | 实际 `{ checked: 1, restored: 0 }`；期望 `{ checked: 1, restored: 1 }`（断言 `:422`） | 稳定复现 |
| 11 | `tests/unit/download/1066-stream-no-content-length.test.js:28` | `Error: download_http_404`（`src/server/platform/http-get.js:271`） | 稳定复现 |
| 12 | `tests/unit/download/1066-stream-no-content-length.test.js:37` | 实际 `Error: download_http_404`；期望 `/download_size_mismatch/` | 稳定复现 |
| 13 | `tests/unit/download/1066-streaming-transfer.test.js:34` | `Error: download_http_404`（`src/server/platform/http-get.js:271`） | 稳定复现 |
| 14 | `tests/unit/download/1066-streaming-transfer.test.js:45` | 实际 `Error: download_http_404`；期望 `/download_idle_timeout/` | 稳定复现 |
| 15 | `tests/unit/download/1066-streaming-transfer.test.js:57` | 实际 `Error: download_http_404`；期望 `/download_size_mismatch/` | 稳定复现 |

## 跳过项

- `tests/integration/platform/504-gallery-verification.test.mjs:7` 的 `504 real X cookie through encrypted storage and native worker` 被跳过；原因是未设置 `R275_X_COOKIE_FILE`。该项不是通过。

## 证据索引

证据均位于 `artifacts/B03/circle-y123-20261218/phase2-l2-gate-r2/20261220-102111/`：

- 全量 Node：`node-full-regression-timeout120s.stdout.log`、`node-full-regression-timeout120s.stderr.log`、`node-full-regression-timeout120s-result.json`
- 失败定向复跑：`node-failing-files-rerun.stdout.log`、`node-failing-files-rerun.stderr.log`、`node-failing-files-rerun-result.json`
- 结构门禁：`structural-gates-results.json`、`python-original-check.stdout.log`、`verify-batch-plan.stdout.log`、`verify-schedule.stdout.log`、`verify-batch-table-B03.stdout.log`、`verify-readers.stdout.log`、`size-scan-over-20kb.log`、`git-diff-check.stdout.log`
- 执行基线：`environment.txt`、`git-status-before.txt`、`git-status-after.txt`、`git-log.txt`、`source-test-tools-sha256-before.txt`、`source-test-tools-sha256-after.txt`
- 目标路径 diff：`target-diff-before.diff`、`target-diff-cached-before.diff`、`target-diff-after.diff`、`target-diff-cached-after.diff`

## 范围声明

本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。除本报告外，仅新增本轮证据目录；工作树中其他并行改动保持原样。
