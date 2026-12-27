# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · Step 22 · HEAD `2deda9851b68f3ac5664b41b3735921f42b6d7c9` + 当前未提交 Step 22 工作区 · Node `v24.21.0` · `availableParallelism=14`

## 结论

**FAIL（Step 22 阶段 L2）。**

- 固定隔离目录复用、21 个 Step 22 路径增量同步、只读规则表、16 项结构门禁、20 KB 扫描、`verify-readers` 和隔离构建均通过。
- 全核全量 Node 使用 Node 默认并发，未设置并发上限：`4296 tests / 4290 pass / 5 fail / 1 skipped / 0 cancelled`，退出码 `1`，耗时 `386267 ms`。
- 5 个失败文件及 Step 22 新契约分别使用独立数据目录、独立端口串行复跑：`6 files / 17 tests / 16 pass / 1 fail / 0 skipped / 0 cancelled`。
- `862`、`80`、`clash-listener-sync-mihomo`、`798` 在串行隔离下转绿；`tests/integration/waterfall/689-local-cluster.test.mjs` 连续两次串行仍稳定失败。
- Step 22 新契约 `tests/integration/server/step22-rust-backend.test.mjs`：`5/5` 通过。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，已存在并复用；`initializedThisRun=false`、`reusedExistingDirectory=true`、`fullCopyPerformedThisRun=false`。
- 按 [scope-final.txt](scope-final.txt) 增量同步 21 个路径：`checked=21`、`copied=21`、`unchanged=0`。同步后 21 个候选文件与源工作区逐文件 SHA-256 一致；`src`、`tests`、`tools` 三棵树一致。见 [sync.json](l2-group-20261226-161853/sync.json)。
- `node_modules` 为指向源仓库 `node_modules` 的 junction，未复制依赖。
- 隔离数据目录：`artifacts/refactor/step-22/l2-group-20261226-161853/node-run-r3/node-data`；隔离端口：`15238`；隔离构建物：`D:\tmp\r275-l2-runner\dist\backend\r275_backend.node`。见 [isolation.json](l2-group-20261226-161853/isolation.json)。
- B02/B04/B07 的规则表与 `fill.json` 共 6 个输入保持只读，门禁前后 SHA-256 未变：

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 | 是 |

原始记录见 [preloaded-rules.json](l2-group-20261226-161853/preloaded-rules.json) 与 [state-comparison.json](l2-group-20261226-161853/state-comparison.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-20261226-161853/structure-exits.tsv)，机器结果见 [structure-results.json](l2-group-20261226-161853/structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、有效排期、决策台账、无详情壳扫描 | `0` | PASS |
| `verify-readers` | `0` | PASS，`PASS ZERO-READER keys=2672` |
| JXL 预检、gallery-dl 版本、需求包检查 | `0` | PASS |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，检查 `2082` 个文件，上限 `20000` 字节，违规 `0` |
| `export-contract` | `0` | PASS |
| 隔离 `npm run build` | `0` | PASS，耗时 `146648 ms`（`2m26.648s`） |

结构门禁合计 `16/16` 项退出码为 `0`。`verify-readers` 原始日志见 [verify-readers.log](l2-group-20261226-161853/logs/verify-readers.log)，20 KB 原始输出见 [code-size.log](l2-group-20261226-161853/logs/code-size.log)，构建日志见 [build.log](l2-group-20261226-161853/logs/build.log)。

隔离构建产物 `D:\tmp\r275-l2-runner\dist\backend\r275_backend.node`：`4419584` 字节，SHA-256 `78C7F842BC5C4F257ACD01ABE3AD2B17971071B2EE3CFFBC4DC6E7AC1AE64FBF`。源仓库 `dist` 在门禁前后逐文件哈希一致，未被改写。

## 全核全量 Node

有效执行命令未设置 `--test-concurrency` 上限：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 并发：Node 默认（`node-default`），`availableParallelism=14`
- 隔离端口：`15238`；数据目录：`artifacts/refactor/step-22/l2-group-20261226-161853/node-run-r3/node-data`
- 退出码：`1`
- 计数：`4296 tests / 4290 pass / 5 fail / 1 skipped / 0 cancelled`
- 耗时：`386267 ms`
- 原始日志：[node-test-full-r3.log](l2-group-20261226-161853/node-test-full-r3.log)
- 机器结果：[node-test-exit-r3.json](l2-group-20261226-161853/node-test-exit-r3.json)

5 个失败文件及失败测试：

1. `tests/integration/b12/862-no-daily-global-round.test.mjs` — `862 启动只登记一次增量轮，不注册每日全局新一轮定时器`
2. `tests/integration/image/80-static-jxl-chain.test.js` — `80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502`
3. `tests/integration/platform/clash-listener-sync-mihomo.test.mjs` — `clash-sync 真实 Mihomo 隔离热重载冒烟：补齐缺失端口后 127.0.0.1:<port> 立即开放监听`
4. `tests/integration/restore/798-pending-confirm.test.js` — `798 HTTP：候选内容端点按内容返回纯文本或图像字节，确认/删除/重试端点作用于 id`
5. `tests/integration/waterfall/689-local-cluster.test.mjs` — `689 strict restores only clustered originals at the latest member, including same-byte peers`

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`，不计作通过。

## 串行隔离复跑

仅对上述 5 个失败文件及 Step 22 新契约逐文件执行 `node --test --test-concurrency=1 <file>`；每个文件使用独立数据目录与独立空闲端口。汇总见 [serial-recheck/summary.json](l2-group-20261226-161853/serial-recheck/summary.json)。

| 文件 | tests | pass | fail | 结果 |
| --- | ---: | ---: | ---: | --- |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | PASS |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | PASS |
| `tests/integration/platform/clash-listener-sync-mihomo.test.mjs` | 1 | 1 | 0 | PASS |
| `tests/integration/restore/798-pending-confirm.test.js` | 4 | 4 | 0 | PASS |
| `tests/integration/waterfall/689-local-cluster.test.mjs` | 3 | 2 | 1 | **FAIL** |
| `tests/integration/server/step22-rust-backend.test.mjs` | 5 | 5 | 0 | PASS |
| **合计** | **17** | **16** | **1** | **FAIL** |

`689-local-cluster` 的稳定失败：

- 全核失败后串行复跑：`2/3 pass`，退出码 `1`。
- 使用全新隔离数据目录与端口 `15330` 独立再跑一次：仍为 `2/3 pass`，退出码 `1`。见 [serial-recheck-689-r2/summary.json](l2-group-20261226-161853/serial-recheck-689-r2/summary.json)。
- 两次均在 `689 strict restores only clustered originals at the latest member, including same-byte peers` 失败，断言为 `lenient 与 strict 同序`；实际与期望仅在 `clusterId` 上不同（`c2` 对 `c1`）。
- 对照 Step 21 全核日志，该用例当时通过；本轮在 Step 22 工作树下全核与两次串行均失败。根因归因留给 Astra，不在本轮 Group 报告中推断。

## 浏览器与边界

- 本轮指示未包含浏览器 E2E，未执行 E2E 或 L3；不据此宣称整体验收或发布候选通过。
- 生产端口 `3001`：门禁前后均无监听，未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后仅记录元数据，字节数 `8773267456`、mtime/ctime 均未变化；本门禁未打开或写入该数据库。
- 隔离端口 `15238` 门禁后无监听；无残留 `r275-l2-runner` 或 Step 22 Node 进程。
- 源 21 个候选文件、runner 对应文件、源 `dist` 和六份规则输入在门禁前后均未变化。
- Group 未修改产品代码或测试；仅在本证据目录写入脚本、日志和报告。

## 证据说明

- 前两次全核尝试因 Group 夹具环境构造错误作废，不纳入结论：`node-test-full-invalid-null-env.log`（`null` 环境变量被 `spawn` 转成字符串）与 `node-test-full-invalid-missing-base-env.log`（直接使用覆盖对象，遗漏 `PATH`/`ComSpec` 等基础环境）。有效结果为修正后的 `node-test-exit-r3.json`。
- 汇总文件：[summary.json](l2-group-20261226-161853/summary.json)；边界核对：[state-comparison.json](l2-group-20261226-161853/state-comparison.json)。

## 最终判定

**FAIL（Step 22 阶段 L2）**。结构门禁、只读规则表、20 KB、`verify-readers`、隔离构建和 Step 22 新契约 `5/5` 通过，但 `689-local-cluster` 在独立串行复跑中连续两次稳定失败，存在 1 个稳定回归失败项，不能进入下一层或宣称阶段通过。
