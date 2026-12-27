# 第二阶段 L2 独立门禁报告

日期：2026-12-20
席位：`group/group`
仓库 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`（`main...origin/main [ahead 2]`）
Node.js：`v24.21.0`
Python：`3.10.3`
证据根目录：`artifacts/B03/circle-y123-20261218/phase2-l2-gate/20261220-082229/`

## 结论

**L2 门禁未通过，不能登记为全绿或验收通过。**

- 指定原命令 `node --test --test-concurrency=1` 在共享工作树和隔离副本中均未能跑完，稳定停在 `tests/integration/identity/1098-yande-corroboration.test.mjs` 的 `wrong owner` 路径，最后只能人工终止，退出码 `-1`。
- 为取得可统计结果，隔离副本改用带单用例上限的补充命令 `node --test --test-concurrency=1 --test-timeout=120000`。原始统计为 **4030 tests / 4011 pass / 18 fail / 1 skipped / 0 cancelled**，退出码 `1`。
- 原始 18 项失败中，2 项由隔离副本缺少只读数据导致，补齐后定向复跑通过；1 项 `port-observer` 为全量运行中的瞬时失败，隔离定向复跑 4 次均通过。剩余 **15 项稳定失败**：9 项为产品/测试断言失败，6 项为当前 `AGENTS.md` 与工具段落契约不一致。
- 指定结构、原件、排期、批表、读者、20KB 体积和 `git diff --check` 门禁全部退出码 `0`。

## 命令与退出码

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `node --test --test-concurrency=1`（共享工作树，指定原命令） | `-1` | 未完成；在 `1098-yande-corroboration.test.mjs` 挂起后人工终止，耗时 `1520986 ms` |
| `node --test --test-concurrency=1`（隔离副本，指定原命令） | `-1` | 未完成；同一测试再次挂起后人工终止，耗时 `608080 ms` |
| `node --test --test-concurrency=1 --test-timeout=120000`（最小隔离副本，补充统计） | `1` | `tests 4030` / `pass 4011` / `fail 18` / `skipped 1` / `cancelled 0`，耗时 `1601008 ms` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `0` | `PASS_PACKAGE_CHECKS_ONLY`；`files=102`、`G=536`、`nonG=572`、`do_not_reask=123`、`byte_preserved_entries=38`、`module_G_coverage=536`、`old_implementation_payloads=0`、`zip_compared=true`、`functional_tests_executed=false` |
| `node tools/verify-batch-plan.mjs` | `0` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | `0` | `PASS SCHEDULE`；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48`；`S6` 为历史过渡模式，非语义验收 |
| `node tools/verify-batch-table.mjs B03` | `0` | `PASS BATCH-TABLE B03`；`196/196` |
| `node tools/verify-readers.mjs` | `0` | `PASS ZERO-READER keys=2444` |
| `Get-ChildItem src,tests -Recurse -File | Where-Object { ... -and $_.Length -gt 20000 }` | `0` | 超限 `0` 个 |
| `git diff --check` | `0` | 无输出 |

## 全量 Node 失败清单

### 1. 命令级挂起

- `tests/integration/identity/1098-yande-corroboration.test.mjs:45` 循环中的 `1098 Y single backlink and verified Pixiv author: wrong owner` 路径。
- 共享工作树和隔离副本各挂起一次；挂起快照见 `node-hang-snapshot.json`、`node-isolated-hang-snapshot.json`。
- 带 120 秒单用例上限的补充运行中，同一用例通过（`3354 ms`），说明该挂起在当前证据下不可稳定复现，但原命令确实不能完成。

### 2. 稳定失败：产品/测试断言（9 项）

以下 9 项均不属于上一轮 L2 已登记的既有失败；其中除两条 `835-link-first-author` 为基线后新增用例外，其余在上一轮 L2 日志中均曾通过。

| # | 测试位置 | 实际/期望 | 基线区分 |
|---:|---|---|---|
| 1 | `tests/integration/b12/835-homepage-work-endpoint.test.mjs:88`（断言 `:116`） | 候选 `queued=false`；期望 `queued=true` | 上一轮 L2 通过 |
| 2 | `tests/integration/identity/835-link-first-author.test.mjs:53`（断言 `:60`） | 合作作品自动产生个人账号绑定；期望 `[]` | 上一轮 L2 日志无此新增用例 |
| 3 | `tests/integration/identity/835-link-first-author.test.mjs:93`（断言 `:104`） | 社团 credit 进入个人待确认候选；期望 `[]` | 上一轮 L2 日志无此新增用例 |
| 4 | `tests/integration/identity/b03-r1-seq88.test.js:43`（断言 `:60`） | `false !== true` | 上一轮 L2 通过 |
| 5 | `tests/integration/notifications/1046-binding-candidate-view.test.js:30`（断言 `:37`） | 待归档画师名 `n2`；期望 `乙` | 上一轮 L2 通过 |
| 6 | `tests/unit/b03/26-rename-timeline.test.mjs:38`（断言 `:47`） | `formerNames=['新名']`；期望 `['旧名']` | 上一轮 L2 通过 |
| 7 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:216`（断言 `:262`） | 多候选未全部满足 `queued && candidateId` | 上一轮 L2 通过 |
| 8 | `tests/unit/b12/835-homepage-evidence.test.mjs:123`（断言 `:130`） | `false !== true` | 上一轮 L2 通过 |
| 9 | `tests/unit/b12/835-multi-candidate.test.mjs:29`（断言 `:37`） | 实际 `[false, true]`；期望 `[true, true]` | 上一轮 L2 通过 |

### 3. 稳定失败：当前 AGENTS 文档与工具契约（6 项）

初始最小隔离副本缺少根 `AGENTS.md` 时，这 6 项报 `ENOENT`；补齐当前 `AGENTS.md` 后定向复跑仍失败，错误均为：

```text
Error: AGENTS.md 五项段落定位失败
```

位置：

- `tests/tools/approval-record.test.mjs:1`（模块初始化调用 `requiredLines()`）
- `tests/tools/highest-history.test.mjs:18`
- `tests/tools/highest-history.test.mjs:28`
- `tests/tools/highest-history.test.mjs:39`
- `tests/tools/highest-history.test.mjs:61`
- `tests/tools/highest-history.test.mjs:82`

这些用例在上一轮 L2 基线中通过；当前失败属于当前工作树文档与 `tools/lib/highest.mjs` 的契约不一致，不是既有历史失败。

### 4. 非稳定或隔离环境失败（不计入 15 项稳定失败）

| 用例 | 全量运行结果 | 复跑结果 | 归类 |
|---|---|---|---|
| `tests/integration/crawl/port-observer.test.js:85` | 断言 `:103` 失败 | 定向单文件 4 次均通过（每次 `8 pass / 0 fail`） | 全量瞬时失败，未稳定复现 |
| `tests/tools/validation-plan.test.mjs:304` | `EPERM` 清理临时目录 | 改用短临时目录定向复跑通过 | 隔离临时路径环境问题 |
| `tests/unit/web/681-comparator-vectors.test.js:1` | 缺少 `artifacts/B05/m5/comparator-vectors.json` | 补齐只读依赖后定向复跑通过 | 隔离副本依赖不完整 |

### 5. 跳过项

- `tests/integration/platform/504-gallery-verification.test.mjs`：`504 real X cookie through encrypted storage and native worker` 被跳过；隔离环境未提供 `R275_X_COOKIE_FILE`。这是环境跳过，不是通过。

## 证据索引

原始日志与机器结果均位于 `artifacts/B03/circle-y123-20261218/phase2-l2-gate/20261220-082229/`：

- Git/范围：`git-status.txt`、`git-log.txt`、`target-diff.diff`、`target-diff-cached.diff`
- 挂起现场：`node-hang-snapshot.json`、`node-hang-processes.json`、`node-isolated-hang-snapshot.json`、`node-isolated-hang-processes.json`
- Node 全量：`node-full-regression.log`、`node-full-regression-isolated.log`、`node-full-regression-minimal-timeout120s.log`
- Node 统计/复跑：`node-full-regression-isolated-result.json`、`node-full-regression-minimal-timeout120s-result.json`、`node-environment-rerun.log`、`node-remaining-failures-rerun.log`、`node-port-observer-repeat-{1,2,3}.log`
- 失败摘要：`minimal-failure-blocks.txt`、`v1-failure-blocks.txt`
- 结构门禁：`python-original-check.log`、`verify-batch-plan.log`、`verify-schedule.log`、`verify-batch-table-B03.log`、`verify-readers.log`、`size-scan-over-20kb.log`、`git-diff-check.log`
- 隔离构建：`isolated-minimal-build.log`、`isolated-minimal-build-result.json`

隔离副本：

- 最小隔离工程：`D:\tmp\r275-phase2-l2-gate-minimal-20261220-093347\repo`
- 早期隔离副本（仅用于挂起复核）：`D:\tmp\r275-phase2-l2-gate-20261220-084806\repo`

## 范围声明

本轮未修改产品源码或测试源码，未提交、未推送，未启动或重启生产服务，未读取或修改生产 `.data/r275.db`。仅新增本报告及本轮独立证据文件。
