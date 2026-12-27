# Group L3 全量门禁复核事实报告

2026-12-27 · Group（`group/group`） · HEAD `ece8050d138dd064947734b706724ebc38dd54c0` + 当前未提交 pure-rust parity 工作区 · Node `v24.21.0`（`availableParallelism=14`） · Rust `1.100.1`

## 结论

**FAIL（本轮 L3 全量门禁复核）。**

固定隔离目录增量同步、只读规则输入、16 项结构/构建门禁、20 KB 扫描、`verify-readers`、隔离 `build`、全核 Node 全量测试及敏感用例串行复核、`native-l0` 110/110、Rust release 构建与全量 Rust 测试均已执行。

Astra 修复的两处 Rust 编译错误已消除：`cargo build --release --locked ... --bins --example observe` 退出 0，并生成 `r275-lab.exe`。但全量 Rust 测试退出 101，共 121 项中 120 项通过、1 项失败；失败用例 `crawl_form_commits_only_a_real_loopback_catalog_reply` 在单线程隔离复跑中再次失败。该稳定失败是本次 L3 复核的唯一阻断项。

## 固定隔离目录与只读输入

- runner：`D:\tmp\r275-l2-runner`；复用既有目录，未新建时间戳目录，未全量复制。
- 同步清单：`artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt`，共 110 项。
- 增量同步：`copied=2`（`native/src/sample/new_site.rs`、`native/src/theme.rs`），`unchanged=108`；runner 的 `native/` 仍为 110 个文件，`extras=0`、`missing=0`。
- 源工作区与 runner 的 110 个 scope 文件在门禁前后哈希一致；`src` / `tests` / `tools` 无源文件缺失或内容差异。证据见 [sync.json](group-l3-recheck-20261227/sync.json)、[candidate-hashes.json](group-l3-recheck-20261227/candidate-hashes.json) 和 [sync-runner.log](group-l3-recheck-20261227/sync-runner.log)。
- B02/B04/B07 六份规则输入在源工作区和 runner 中均为只读，门禁前后 SHA-256 未变且源/runner 一致：

| 输入 | SHA-256 |
| --- | --- |
| `artifacts/B02/rule-table.md` | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` |
| `artifacts/B02/fill.json` | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` |
| `artifacts/B04/rule-table.md` | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` |
| `artifacts/B04/fill.json` | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` |
| `artifacts/B07/rule-table.md` | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` |
| `artifacts/B07/fill.json` | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` |

只读输入证据见 [preloaded-rules-before.json](group-l3-recheck-20261227/preloaded-rules-before.json)、[preloaded-rules-after-sync.json](group-l3-recheck-20261227/preloaded-rules-after-sync.json) 和最终汇总 [summary.json](group-l3-recheck-20261227/summary.json)。

## 结构、构建与静态门禁

16 项门禁全部退出 0，逐项结果见 [structure-exits.tsv](group-l3-recheck-20261227/structure-exits.tsv) 和 [structure-results.json](group-l3-recheck-20261227/structure-results.json)：

- `git diff --check`、`git diff --cached --check`
- `verify-batch-plan`、`verify-schedule --effective --coverage`
- `verify-readers`、`verify-decision-ledger`、`scan-no-detail-shell`
- `preflight:jxl`、`gallery:check`、R275 包检查
- B02/B04/B07 规则表校验
- 20 KB 扫描、`export-contract`、隔离 `build`

关键事实：

- **20 KB 扫描**：全仓检查 2,090 个文件，上限 20,000 B，违规 0；native 检查 110 个文件，违规 0。最大非豁免文件为 `native/tests/download.rs`，19,593 B；`native/Cargo.lock` 为 104,558 B，按既有门禁规则豁免。见 [code-size.log](group-l3-recheck-20261227/logs/code-size.log) 与 [native-size.json](group-l3-recheck-20261227/native-size.json)。
- **`verify-readers`**：退出 0，`PASS ZERO-READER keys=2678`。见 [verify-readers.log](group-l3-recheck-20261227/logs/verify-readers.log)。
- **隔离 `build`**：退出 0，`built in 15.34s`；仅有既有的大分块警告。构建只写入 runner 的 `dist/`。见 [build.log](group-l3-recheck-20261227/logs/build.log)。

## Node 全核全量测试

命令未设置 `--test-concurrency` 上限，使用 Node 默认并发（`availableParallelism=14`）：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

工作目录为 `D:\tmp\r275-l2-runner`，隔离端口 `16327`，数据目录为本轮新证据目录下的 `node-data/`。

| 项目 | 结果 |
| --- | --- |
| 退出码 | 1 |
| 测试数 | 4,313 |
| 通过 | 4,307 |
| 失败 | 5 |
| 跳过 | 1 |
| 取消 / todo | 0 / 0 |
| Node 汇总耗时 | 375,835.3483 ms |
| 外层耗时 | 375,950 ms |

全核失败文件：

1. `tests/integration/b03/perf-step25-red.test.js`：P25-01 启动至首图计时预算失败。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs`：启动登记增量轮的固定 800 ms 探针未读到登记记录。
3. `tests/integration/backup/773-corrupt-recovery-mode.test.js`：损坏主库 WAL 启动恢复时序断言失败。
4. `tests/integration/image/80-static-jxl-chain.test.js`：JXL 截断图在并发负载下返回 200 而非 502。
5. `tests/integration/platform/239-clash-probe-kernel.test.mjs`：隔离内核共享探测口只返回一个节点结果。

以上 5 个文件均属于明确的计时、启动时序、共享端口或并发资源敏感用例。逐个使用 `--test-concurrency=1` 和独立数据目录、独立端口串行复跑：**5 文件 / 20 项 / 20 通过 / 0 失败 / 0 跳过**。因此，全核退出 1 作为并发/时序 **WARNING** 保留，所有 5 个失败文件均已在隔离串行条件下通过，不构成稳定失败结论。

唯一跳过项为 `504 real X cookie through encrypted storage and native worker`，原因为 `# SKIP`；未计作通过。原始证据见 [node-test-full.log](group-l3-recheck-20261227/node-test-full.log)、[node-test-exit.json](group-l3-recheck-20261227/node-test-exit.json) 和 [serial-recheck/summary.json](group-l3-recheck-20261227/serial-recheck/summary.json)。

## Rust 门禁

工具链为项目既有 Windows x64 GNU Rust `1.100.1`，target、临时文件与数据均在固定 runner 下：

| 检查 | 退出码 | 事实 |
| --- | ---: | --- |
| `cargo fmt --manifest-path native/Cargo.toml -- --check` | 0 | 通过，1,122 ms |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过，26,288 ms；已生成 `r275-lab.exe` |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | 25 个测试套件；120 通过 / 1 失败 / 0 ignored；121 项，122,234 ms |
| `cargo test --release --locked --manifest-path native/Cargo.toml --test combined -- --test-threads=1 --nocapture` | 101 | 单线程复跑 `combined`：2 通过 / 1 失败，10,177 ms |
| `native-l0.exe artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt` | 0 | **110/110**，1,059 ms |

release 产物 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\r275-lab.exe` 已存在：41,658,368 B，SHA-256 `C32D980B1453937F0437CA17207028FEEC7D38DA13EA87326D448C35F5C7BD18`。见 [binary-r275-lab.exe.json](group-l3-recheck-20261227/binary-r275-lab.exe.json)。

全量 Rust 测试因 `--no-fail-fast` 继续执行完其余测试套件，最终只有 `tests/combined.rs` 失败。失败事实如下，完整运行与单线程复跑一致：

```text
test crawl_form_commits_only_a_real_loopback_catalog_reply ... FAILED
thread '<unnamed>' panicked at tests\combined.rs:154:27:
no catalog request: 无法立即完成一个非阻止性套接字操作。 (os error 10035)
error: test failed, to rerun pass `--test combined`
```

该用例等待真实 loopback catalog 请求 6 秒；全量运行和 `--test-threads=1` 单文件复跑均未收到请求并以同一错误退出，故不是仅由并发引起的 Node 类波动，而是当前可重复的 Rust 测试失败。原始证据见 [rust-results.json](group-l3-recheck-20261227/rust-results.json)、[rust-test.stdout.log](group-l3-recheck-20261227/logs/rust-test.stdout.log)、[rust-test.stderr.log](group-l3-recheck-20261227/logs/rust-test.stderr.log) 与 [rust-test-serial.json](group-l3-recheck-20261227/rust-test-serial.json)。

## 隔离与生产边界

- 生产端口 3001：门禁前后均无监听；未启动、停止或重启生产服务。
- `.data/r275.db`：门禁前后元数据一致（8,773,267,456 B，mtime `2026-12-26T08:08:23.138Z`）；本轮未打开或写入生产库。
- 源工作区 `dist/`：门禁前后文件大小与时间戳一致；构建仅写入 runner。
- 隔离端口 `16327`、串行复跑端口 `16058`、`16304`、`16262`、`16017`、`16464` 在门禁结束后均无监听。
- 源工作区 110 个 scope 文件、runner 110 个副本及 6 份规则输入门禁前后哈希未变。
- 本轮未执行浏览器 Playwright E2E、真实桌面 T+0/T+5/T+10/T+15 采样、逐像素验收或发布操作；这些项目未计入通过。

边界原始记录见 [prestate.json](group-l3-recheck-20261227/prestate.json)、[poststate.json](group-l3-recheck-20261227/poststate.json) 与 [summary.json](group-l3-recheck-20261227/summary.json)。

## 最终判定与下一步

**FAIL**：两处 Rust 编译错误修复已验证，`r275-lab.exe` release 构建成功，结构、20 KB、`verify-readers`、隔离 `build`、Node 全核及敏感用例串行复核、`native-l0` 110/110 均通过；但全量 Rust 测试 120/121，唯一失败在单线程复跑中再次复现，未满足全量 Rust 测试门禁。

下一步由 Astra 在授权范围内定位并处理 `native/tests/combined.rs` 中 `crawl_form_commits_only_a_real_loopback_catalog_reply` 未在 6 秒内产生真实 loopback catalog 请求的问题，重新通过该测试后复跑 Rust 全量测试及完整 L3 门禁。本轮未修改产品代码、未暂存、未提交、未发布。
