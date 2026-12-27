# Group 纯 Rust 门禁事实报告（B23）

2026-12-27 · Group（`group/group`） · HEAD `51451dd` 加当前未提交 B23 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B23 scope-only 增量同步、20,000 B 文件限制、`native-l0` 221/221 与 Rust release 构建均通过；Rust 全量测试退出 **101**，共 **1,358 项：1,355 通过 / 3 失败 / 0 ignored**，其中 `parity` **1,163 项：1,161 通过 / 2 失败**。测试总数与 `parity` 数量均与 Astra 预期（1,358 / 1,163）一致，无缺失或多余测试，但存在 3 项失败，因此本轮门禁判定为 **FAIL**。

失败分布：

- B22 既有 1,237 项中，1,236 项仍在当前通过名单；1 项 `interrupted::recovery::short_response_is_retried_without_a_range_or_a_second_user_action` 在全量运行中失败，但精确单独复跑 1/1 通过、稳定性复跑 5/5 通过。
- B23 唯一测试 121 项：119 通过 / 2 失败 / 0 缺失；2 项失败（`archives::snapshot_restores_links_tags_and_cluster_without_the_donor`、`controls::combined_inbox`）在精确复跑及稳定性复跑中均稳定失败。
- B23 EA 关联行 135 行：131 通过 / 4 失败（上述 `archives` 测试对应 EA-6-05、EA-5-04、EA-779 三行，`combined_inbox` 对应 EA-976 一行）。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。`D:\tmp\r275-l2-runner\target` 门禁前后均为 2,115 文件、634,911,180 B，文件数与字节数一致。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 复用未清理，前后均为 6,225 文件，字节数由 3,092,746,563 B 变为 3,092,987,013 B（+240,450 B），文件数增量 0。
- [scope-b23.txt](scope-b23.txt) 共 221 行、221 个唯一路径，重复 0；SHA-256 为 `54FFE42424EDEB848A379D56EB50C11B9D8C044AD6A0583A183CD6A3DC7A1A54`。相对 `scope-b22.txt` 新增 5 项、移除 0；声明字节变化 3 项：`native/tests/contracts/inventory/operations.rs` 9,350 -> 9,372 B、`native/tests/contracts/inventory.rs` 7,185 -> 7,266 B、`native/tests/contracts/local_image.rs` 4,595 -> 4,606 B。
- 新增 5 项：`native/tests/contracts/inventory/archives.rs`（4,579 B）、`native/tests/contracts/inventory/authorization.rs`（3,711 B）、`native/tests/contracts/inventory/browsing.rs`（9,102 B）、`native/tests/contracts/inventory/controls.rs`（9,100 B）、`native/tests/contracts/inventory/original_files.rs`（6,719 B）。
- 按清单逐文件比较 SHA-256 后增量同步：复制 8 项（上述 5 个新增文件与 3 个变更文件）、保持不变 213 项、源缺失 0。
- runner `native/` 同步前 216 个文件、同步后及门禁后均 221 个文件；221 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。
- 门禁后源工作区与 runner 的 221/221 项 SHA-256 仍一致，源工作区 221 项门禁前后哈希变化 0（`candidateChangedSinceBefore=[]`）。

证据：[scope-summary.json](group-rust-b23-20261227/scope-summary.json)、
[cache-before.json](group-rust-b23-20261227/cache-before.json)、
[prestate.json](group-rust-b23-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b23-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b23-20261227/runner-before.json)、
[sync.json](group-rust-b23-20261227/sync.json)、
[sync-verification.json](group-rust-b23-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b23-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b23-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b23-20261227/sync-verification-after.json)、
[cache-after.json](group-rust-b23-20261227/cache-after.json)、
[cache-comparison.json](group-rust-b23-20261227/cache-comparison.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 文件大小扫描 | 221 项检查，其中非豁免 220 项、豁免 1 项；超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B23 新增模块（相对 scope-b22） | 5 个，最大 `native/tests/contracts/inventory/browsing.rs`，9,102 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（同步后、release 编译前） | 退出 0；221/221 行 `OK`；1,124 ms |
| release 编译与全量测试后最终 `native-l0` | 退出 0；221/221 行 `OK`；1,036 ms |

B23 新增的 5 个模块：`archives.rs` 4,579 B、`authorization.rs` 3,711 B、`browsing.rs` 9,102 B、`controls.rs` 9,100 B、`original_files.rs` 6,719 B（均位于 `native/tests/contracts/inventory/`）。`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[native-size.json](group-rust-b23-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b23-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b23-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b23-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b23-20261227/logs/native-l0-final.stdout.log)、
[binaries.json](group-rust-b23-20261227/binaries.json)。

## Rust release 构建

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 2,101 ms；构建诊断 0 warning / 0 error |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。产物 `r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`），`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。

证据：[rust-build.json](group-rust-b23-20261227/rust-build.json)、
[rust-build-diagnostics.json](group-rust-b23-20261227/rust-build-diagnostics.json)、
[rust-build.stdout.log](group-rust-b23-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b23-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b23-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **1,358 项：1,355 通过 / 3 失败 / 0 ignored**；237,176 ms |

`parity` 套件：**1,163 项：1,161 通过 / 2 失败 / 0 ignored**。全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,355 条命名通过行、3 条命名失败行一致。

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0 |
| `src/main.rs` | 0 | 0 | 0 | 0 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.24 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.42 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.49 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.18 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.57 |
| `tests/download.rs` | 74 | 1 | 0 | 11.48 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.15 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.11 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.87 |
| `tests/login.rs` | 3 | 0 | 0 | 3.41 |
| `tests/matrix.rs` | 9 | 0 | 0 | 1.04 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.50 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.10 |
| `tests/parity.rs` | 1,161 | 2 | 0 | 135.62 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.64 |
| `tests/review.rs` | 6 | 0 | 0 | 2.43 |
| `tests/review_misc.rs` | 11 | 0 | 0 | 2.74 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.37 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.32 |
| `tests/storage.rs` | 13 | 0 | 0 | 3.04 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 3.81 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.07 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0 |

- B22 已通过 1,237 项：**1,236/1,237** 仍在当前通过名单中，缺失 1 项为 `interrupted::recovery::short_response_is_retried_without_a_range_or_a_second_user_action`（全量失败，独立复跑通过）。
- B23 唯一测试 121 项：**119/121** 通过、2 失败、0 缺失；135 条 EA 关联行 **131/135** 通过、4 失败。
- B23 分模块：`archives` 4 项（3/1）、`authorization` 17 项（17/0）、`browsing` 41 项（41/0）、`controls` 46 项（45/1）、`original_files` 13 项（13/0）。
- 全量运行诊断：0 warning、5 error（均为测试失败输出）、3 panic；release 构建诊断 0 warning / 0 error。

### 失败项 1：download 恢复（B22 既有）

- 测试：`interrupted::recovery::short_response_is_retried_without_a_range_or_a_second_user_action`（`tests/download.rs`；B22 报告中 `tests/download.rs` 为 75/75 通过）。
- 全量运行：失败；panic 位置 `tests\interrupted\recovery.rs:31:41`；错误 `called Result::unwrap() on an Err value: Os { code: 10035, kind: WouldBlock, message: "无法立即完成一个非阻止性套接字操作。" }`。
- 精确单独复跑：退出 0，1/1 通过（5,177 ms；测试二进制计时 2.98 s；74 filtered out）。
- 稳定性复跑：5/5 通过，退出码均为 0（5,147 / 5,116 / 5,101 / 5,125 / 5,120 ms）。
- 事实判定：全量并发运行时出现一次 `WouldBlock`，独立复跑 6/6 通过；是否为时序/并发不稳定及后续处置待 Astra 判定。

### 失败项 2：archives 快照恢复（B23 新增，EA-6-05、EA-5-04、EA-779）

- 测试：`contracts::inventory::archives::snapshot_restores_links_tags_and_cluster_without_the_donor`（`tests/parity.rs`；源码位置 `native/tests/contracts/inventory/archives.rs#L22`）。
- 全量运行：失败；精确单独复跑：退出 101，0/1 通过（3,128 ms）；稳定性复跑：2/2 失败（3,094 / 3,101 ms）。
- panic 位置：`tests\desktop_fixture\mod.rs:12:5`；错误：`Error: "没有可见控件 archived_rain"`。
- 失败动作序列：`["artists","label=画师名 / 别名 / UID","paste=P/91737","visible=Studio 01","back","open","visible=archived_rain","absent=导出标签"]`。
- 帧状态：`panel=None` -> `panel=Some(Artists)` -> `panel=None`；`visible=0`、`count=0`、`uploads=0`、`painted=false`、`peak=0`，未找到 `archived_rain`。

### 失败项 3：controls combined_inbox（B23 新增，EA-976）

- 测试：`contracts::inventory::controls::combined_inbox`（`tests/parity.rs`；源码位置 `native/tests/contracts/inventory/controls.rs#L81`）。
- 全量运行：失败；精确单独复跑：退出 101，0/1 通过（3,119 ms）；稳定性复跑：2/2 失败（3,113 / 2,084 ms）。
- panic 位置：`tests\desktop_fixture\mod.rs:12:5`；错误：`Error: "没有可见控件 暂缓"`。
- 失败动作序列：`["click=1170,415","visible=待审核","visible=暂缓","label=定位审核项","visible=查看依据"]`。
- 帧状态：`panel=None` -> `panel=Some(Notices)`；`visible=18`、`count=40`、`page=1/4`、`painted=true`，`暂缓` 不可见。

证据：[rust-test.json](group-rust-b23-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b23-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b23-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b23-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b23-20261227/previous-tests-results.json)、
[b23-contracts-results.json](group-rust-b23-20261227/b23-contracts-results.json)、
[rust-diagnostics.json](group-rust-b23-20261227/rust-diagnostics.json)、
[rerun-failures.json](group-rust-b23-20261227/rerun-failures.json)、
[rerun-stability.json](group-rust-b23-20261227/rerun-stability.json)、
[logs/](group-rust-b23-20261227/logs/) 内全量、精确复跑与稳定性复跑日志。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 221 项源哈希变化 0，源工作区与 runner 221/221 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（432 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/` 与 `tmp\pure-rust-parity-target`，后者仅增加 240,450 B 编译产物。

边界证据：[prestate.json](group-rust-b23-20261227/prestate.json)、
[poststate.json](group-rust-b23-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b23-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b23-20261227/candidate-hashes-after-gate.json)、
[cache-comparison.json](group-rust-b23-20261227/cache-comparison.json)。

## 最终判定

**FAIL。** 关键数据：固定 runner 按 scope-b23 增量同步 221 项（复制 8、不变 213），runner `native/` 最终 221 项，`extras/missing=0`、221/221 哈希一致；20,000 B 限制检查 220 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 221/221；Rust release 编译退出 0；Rust 全量测试退出 101，**1,355/1,358 通过，3 失败，0 ignored**；`parity` 1,161/1,163；B22 的 1,237 项中 1,236 项仍在列；B23 唯一测试 119/121、EA 关联行 131/135；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**FAIL**：Rust 1,355/1,358 通过（parity 1,161/1,163），native-l0 221/221，20,000 B 超限 0，失败 3 项（download 恢复 1 项全量失败/独立复跑 6/6 通过；parity 2 项稳定失败）。
