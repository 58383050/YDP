# Group 独立 L2 复验事实报告

2026-12-26 · Group (`group/group`) · Step 22 · HEAD `2deda9851b68f3ac5664b41b3735921f42b6d7c9` + 当前未提交 Step 22 工作区 · Node `v24.21.0` · `availableParallelism=14`

## 结论

**PASS（Step 22 阶段 L2 复验），保留全核并发 WARNING。**

- 固定复用 `D:\tmp\r275-l2-runner`，按本轮 24 路径清单增量同步：`checked=24 / copied=3 / unchanged=21`，未做全量复制，未同步清单外文件。
- 结构门禁 `16/16` 退出 `0`；`verify-readers` 为 `PASS ZERO-READER keys=2672`；20 KB 扫描检查 `2082` 个文件、违规 `0`；隔离 `npm run build` 退出 `0`。
- 全核默认并发全量 Node 退出 `1`：`4297 tests / 4293 pass / 3 fail / 1 skipped / 0 cancelled`，耗时 `387140 ms`。3 个失败文件均为计时/共享状态敏感用例，逐文件独立串行复跑 `12/12` 通过。
- 原稳定失败文件 `tests/integration/waterfall/689-local-cluster.test.mjs` 在全核中 `4/4` 通过，并在两次全新隔离目录中分别 `4/4` 通过；本轮未再出现跨轮 `clusterId` 稳定失败。
- Step 22 新契约 `tests/integration/server/step22-rust-backend.test.mjs` 在全核中 `5/5` 通过。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，复用既有目录；`reusedExistingDirectory=true`、`initializedThisRun=false`、`fullCopyPerformedThisRun=false`、`scopeOnlySync=true`、`outsideScopeSynced=false`。
- 本轮仅复制 3 个变更文件：`src/server/similarity/cluster-store.js`、`src/server/similarity/cluster.js`、`tests/integration/waterfall/689-local-cluster.test.mjs`；其余 21 个清单文件哈希一致未复制。见 [sync.json](l2-group-recheck-20261226-170346/sync.json) 与 [candidate-hashes.json](l2-group-recheck-20261226-170346/candidate-hashes.json)。
- `node_modules` 为指向源仓库 `node_modules` 的 junction，未复制依赖。
- 隔离数据目录：`artifacts/refactor/step-22/l2-group-recheck-20261226-170346/node-run-r1/node-data`；隔离端口：`15445`；隔离构建物：`D:\tmp\r275-l2-runner\dist\backend\r275_backend.node`。见 [isolation.json](l2-group-recheck-20261226-170346/isolation.json)。
- B02/B04/B07 的规则表与 `fill.json` 共 6 个输入均匹配源文件、保持只读，门禁前后 SHA-256 未变；本轮 `copiedThisRun=false`。

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 | 是 |

原始记录见 [preloaded-rules.json](l2-group-recheck-20261226-170346/preloaded-rules.json) 与 [state-comparison.json](l2-group-recheck-20261226-170346/state-comparison.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-recheck-20261226-170346/structure-exits.tsv)，机器结果见 [structure-results.json](l2-group-recheck-20261226-170346/structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、有效排期、读者索引、决策台账、无详情壳扫描 | `0` | PASS |
| JXL 预检、gallery-dl 版本、需求包检查 | `0` | PASS |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，`checked=2082`、`limit=20000`、`violations=0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，耗时 `16314 ms` |

关键原始输出：

- `verify-readers`：`PASS ZERO-READER keys=2672`。见 [verify-readers.log](l2-group-recheck-20261226-170346/logs/verify-readers.log)。
- 20 KB 扫描：`{"checked":2082,"limit":20000,"violations":[]}`。见 [code-size.log](l2-group-recheck-20261226-170346/logs/code-size.log)。
- 隔离构建：`node tools/build-backend.mjs --if-needed && vite build` 退出 `0`；日志记录 `Reusing current Rust backend`，`vite v5.4.21` 转换 `752` 个模块。构建产物 `4419584` 字节，SHA-256 `78C7F842BC5C4F257ACD01ABE3AD2B17971071B2EE3CFFBC4DC6E7AC1AE64FBF`。见 [build.log](l2-group-recheck-20261226-170346/logs/build.log)。

## 全核全量 Node

有效执行命令未设置 `--test-concurrency`：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 并发：Node 默认（`node-default`），`availableParallelism=14`
- 隔离端口：`15445`；数据目录：`artifacts/refactor/step-22/l2-group-recheck-20261226-170346/node-run-r1/node-data`
- 退出码：`1`
- 计数：`4297 tests / 4293 pass / 3 fail / 1 skipped / 0 cancelled`
- 耗时：`387140 ms`
- 原始日志：[node-test-full-r1.log](l2-group-recheck-20261226-170346/node-test-full-r1.log)
- 机器结果：[node-test-exit-r1.json](l2-group-recheck-20261226-170346/node-test-exit-r1.json)

3 个全核失败文件及失败事实：

1. `tests/integration/b03/perf-step25-red.test.js` — `P25-01 desktop target to rendered waterfall and concurrent startup probes`，断言 `shortcut target to decoded first cover` 为 `false`。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs` — `862 启动只登记一次增量轮，不注册每日全局新一轮定时器`，期望一条 `incremental` 轮，实际为 `[]`。
3. `tests/integration/image/80-static-jxl-chain.test.js` — `80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502`，截断图实际返回 `200`，期望 `502`。

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`，不计作通过。

目标文件 `689-local-cluster` 的 4 个测试在全核日志中均以 `✔` 通过，包括：

- `689 strict restores only clustered originals at the latest member, including same-byte peers`
- `689 completed rounds keep the same cluster identity only for the same member pages`

Step 22 新契约 5 个测试在全核日志中均以 `✔` 通过。

## 串行隔离复跑

仅对上述 3 个全核失败文件逐文件执行 `node --test --test-concurrency=1 <file>`，每个文件使用独立数据目录与独立空闲端口：

| 文件 | tests | pass | fail | 耗时 | 结果 |
| --- | ---: | ---: | ---: | ---: | --- |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 6301 ms | PASS |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 1788 ms | PASS |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 6218 ms | PASS |
| **合计** | **12** | **12** | **0** | | **PASS** |

汇总见 [serial-recheck-failed-3/summary.json](l2-group-recheck-20261226-170346/serial-recheck-failed-3/summary.json)。

`tests/integration/waterfall/689-local-cluster.test.mjs` 另用两次全新数据目录和独立端口串行复跑：

| 复跑 | tests | pass | fail | 耗时 | 端口 | 结果 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `689-r1` | 4 | 4 | 0 | 2431 ms | `15372` | PASS |
| `689-r2` | 4 | 4 | 0 | 2408 ms | `15383` | PASS |

见 [serial-recheck-689-r1/summary.json](l2-group-recheck-20261226-170346/serial-recheck-689-r1/summary.json) 与 [serial-recheck-689-r2/summary.json](l2-group-recheck-20261226-170346/serial-recheck-689-r2/summary.json)。

## 边界核对

- `.data/r275.db`：门禁前后字节数 `8773267456`、mtime/ctime 完全一致；门禁脚本未打开或写入该数据库。
- 生产端口 `3001`：门禁前后均无监听，未启动、停止或重启生产服务。
- 隔离端口 `15445`、验证端口范围 `15199–15498` 门禁后均无监听；无残留 Node runner 进程。见 [poststate-validation-ports.json](l2-group-recheck-20261226-170346/poststate-validation-ports.json)。
- 源仓库 24 个候选文件、runner 对应 24 个文件、源 `dist`、6 份规则输入在门禁前后均未变化；工作树 `git status` 前后一致。见 [state-comparison.json](l2-group-recheck-20261226-170346/state-comparison.json)。
- Group 未修改产品代码或测试；仅在本轮证据目录和本报告写入门禁脚本、日志与事实。
- 本轮指示未包含浏览器 E2E 或 L3，未执行；本报告不宣称整体验收或发布候选通过。

## 最终判定

**PASS（Step 22 阶段 L2 复验），保留全核并发 WARNING。**

`689-local-cluster` 的原稳定失败已在全核及两次独立串行复跑中消失；结构门禁、只读规则表、20 KB、`verify-readers`、隔离构建和 Step 22 新契约均通过。全核并发全量 Node 仍以退出码 `1` 结束，3 个计时/共享状态敏感用例在逐文件隔离串行后全部通过，故按本轮 L2 口径判为 PASS，同时保留该全核并发 WARNING，不登记为全核全绿。
