# Group 纯 Rust 门禁事实报告（B22）

2026-12-27 · Group（`group/group`） · HEAD `7bb46f2` 加当前未提交 B22 工作区 · Rust `1.100.1`

## 结论

**FAIL。** 固定隔离目录复用、B22 scope-only 增量同步、20,000 B 文件限制、`native-l0` 216/216、Rust release 编译均通过；Rust 全量测试退出 **101**，共 **1,237 项：1,235 通过 / 2 失败 / 0 ignored**，`parity` 套件 **1,040/1,042**，与 Astra 预期总数（1,237 项、parity 1,042）一致，但存在 2 项失败。

失败项：

- `contracts::inventory::reading::album_sizes`（EA-867、EA-947）
- `contracts::inventory::sequential_return`（EA-913）

两项在单独复跑时均再次退出 101，非并行偶发。B21 已通过的 1,147 项 **1,147/1,147** 仍在通过名单中（缺失 0）。B22 映射的 90 个唯一测试为 **88/90**；100 条 EA 关联行中 **97/100** 通过、3 条失败（2 项失败测试关联 3 条 EA）。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。`D:\tmp\r275-l2-runner\target` 门禁前后均为 2,115 文件、634,911,180 B，文件数与字节数一致。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 复用未清理，前后均为 6,225 文件，字节数由 3,092,574,951 B 变为 3,092,746,051 B（+171,100 B），文件数增量 0。
- [scope-b22.txt](scope-b22.txt) 共 216 行、216 个唯一路径，重复 0；SHA-256 为 `437667270ADFF979F4132910A8B679A7116EE7F930EAFB3A48437D87F17E1929`。相对 `scope-b21.txt` 新增 4 个测试文件、移除 0；声明字节变化 1 项：`native/tests/contracts/mod.rs` 2,264 -> 2,279 B。
- 新增 4 项：`native/tests/contracts/inventory.rs`（7,178 B）、`native/tests/contracts/inventory/operations.rs`（9,350 B）、`native/tests/contracts/inventory/ownership.rs`（14,647 B）、`native/tests/contracts/inventory/reading.rs`（11,794 B）。
- 按清单逐文件比较 SHA-256 后增量同步：复制 5 项、保持不变 211 项、源缺失 0。
- 复制的 5 项：上述 4 个新增文件与 `native/tests/contracts/mod.rs`。
- runner 同步前 `native/` 为 212 个文件（与 B21 终态一致）；同步后为 216 个文件，其中 216 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。
- 门禁后源工作区与 runner 的 216/216 项 SHA-256 仍一致，源工作区 216 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b22-20261227/scope-summary.json)、
[cache-before.json](group-rust-b22-20261227/cache-before.json)、
[prestate.json](group-rust-b22-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b22-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b22-20261227/runner-before.json)、
[sync.json](group-rust-b22-20261227/sync.json)、
[sync-verification.json](group-rust-b22-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b22-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b22-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b22-20261227/sync-verification-after.json)、
[cache-after.json](group-rust-b22-20261227/cache-after.json)、
[cache-comparison.json](group-rust-b22-20261227/cache-comparison.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 215 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B22 新增模块（相对 scope-b21） | 4 个，最大 `native/tests/contracts/inventory/ownership.rs`，14,647 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（同步后、release 编译前） | 退出 0；216/216 行 `OK`；1,123 ms |
| release 编译后最终 `native-l0` | 退出 0；216/216 行 `OK`；1,046 ms |

B22 新增的 4 个模块：`native/tests/contracts/inventory.rs` 7,178 B、`native/tests/contracts/inventory/operations.rs` 9,350 B、`native/tests/contracts/inventory/ownership.rs` 14,647 B、`native/tests/contracts/inventory/reading.rs` 11,794 B。`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（与 B21 一致；本轮产品源码未变，该二进制未重编）。

证据：[native-size.json](group-rust-b22-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b22-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b22-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b22-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b22-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 增量 1,082 ms，无 warning / error |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`（与 B21 一致）。

证据：[rust-build.json](group-rust-b22-20261227/rust-build.json)、
[rust-build.stdout.log](group-rust-b22-20261227/logs/rust-build.stdout.log)、
[rust-build.stderr.log](group-rust-b22-20261227/logs/rust-build.stderr.log)、
[rust-build-diagnostics.json](group-rust-b22-20261227/rust-build-diagnostics.json)、
[binaries.json](group-rust-b22-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **1,237 项：1,235 通过 / 2 失败 / 0 ignored**；225,221 ms（其中测试目标重编译 19.21 s） |

全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,235 条命名通过行、2 条命名失败行一致。

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0 |
| `src/main.rs` | 0 | 0 | 0 | 0 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.23 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.37 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.63 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.27 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.53 |
| `tests/download.rs` | 75 | 0 | 0 | 11.47 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.14 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.11 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.72 |
| `tests/login.rs` | 3 | 0 | 0 | 3.38 |
| `tests/matrix.rs` | 9 | 0 | 0 | 1 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.52 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.05 |
| `tests/parity.rs` | 1,040 | 2 | 0 | 126 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.61 |
| `tests/review.rs` | 6 | 0 | 0 | 2.33 |
| `tests/review_misc.rs` | 11 | 0 | 0 | 2.86 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.23 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.29 |
| `tests/storage.rs` | 13 | 0 | 0 | 3.03 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 3.89 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.13 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0 |

- B21 已通过 1,147 项：**1,147/1,147** 在当前通过名单中，缺失 0。
- B22 唯一测试 90 项：**88/90** 通过、2 失败、0 缺失；100 条 EA 关联行中 97 通过、3 失败。
- `parity` 全套件：**1,040/1,042**（B21 的 952 + B22 新增 90；2 项失败）。
- 全量运行诊断：0 warning、4 条 error 行（2 条 `Error:` + 2 条 cargo 失败汇总）、2 条 panic 行；编译诊断 0 warning / 0 error。

### 失败详情

1. `contracts::inventory::reading::album_sizes`（EA-867、EA-947；`native/tests/contracts/inventory/reading.rs#L25`）
   - 动作序列：`open`、`visible=640x480`、`right`、`visible=900x600`、`absent=640x480`、`right`、`visible=1600x900`、`absent=900x600`。
   - 全量运行最后帧：`detail=3:p1 ... visible=1 visited=2`；随后 `Error: "没有可见控件 1600x900"`，panic 位于 `tests/desktop_fixture/mod.rs:12:5`。
   - 单独复跑：退出 101，0 通过 / 1 失败 / 1,041 filtered out，0.74 s（cargo 2,162 ms）。
2. `contracts::inventory::sequential_return`（EA-913；`native/tests/contracts/inventory.rs#L83`）
   - 动作序列：`next`、`open`、`right`、`visible=2 / 40`、`left`、`visible=1 / 40`、`back`。
   - 全量运行最后帧：`page=2/4 count=40 first=41 ... detail=42 ... visible=1 visited=2`；随后 `Error: "没有可见控件 1 / 40"`，panic 位于 `tests/desktop_fixture/mod.rs:12:5`。
   - 单独复跑：退出 101，0 通过 / 1 失败 / 1,041 filtered out，0.73 s（cargo 2,098 ms）。

证据：[rust-test.json](group-rust-b22-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b22-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b22-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b22-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b22-20261227/previous-tests-results.json)、
[b22-contracts-results.json](group-rust-b22-20261227/b22-contracts-results.json)、
[rust-diagnostics.json](group-rust-b22-20261227/rust-diagnostics.json)、
[failed-rerun.json](group-rust-b22-20261227/failed-rerun.json)、
[rerun-album_sizes.stderr.log](group-rust-b22-20261227/logs/rerun-album_sizes.stderr.log)、
[rerun-sequential_return.stderr.log](group-rust-b22-20261227/logs/rerun-sequential_return.stderr.log)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B22 scope 中的产品或测试文件；门禁后源工作区与 runner 的 216/216 项哈希仍全部一致，源工作区 216 项哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（427 行，差异 0）。随后仅新增本报告与证据目录，并在当前台账 B22 下追加 Group 结果。
- 隔离目录仅做一项变更：按清单增量同步 5 个测试文件（4 个新增 + 1 个修改）；未删除或迁移 runner 内任何缓存目录（`target/` 与 `tmp\pure-rust-parity-target` 均保留）。

边界证据：[prestate.json](group-rust-b22-20261227/prestate.json)、
[poststate.json](group-rust-b22-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b22-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b22-20261227/candidate-hashes-after-gate.json)、
[cache-comparison.json](group-rust-b22-20261227/cache-comparison.json)。

## 最终判定

**FAIL。** 关键数据：固定 runner 按 scope-b22 增量同步 216 项（复制 5、不变 211），runner `native/` 最终 216 项，`extras/missing=0`、216/216 哈希一致；20,000 B 限制检查 215 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 216/216；Rust release 编译退出 0；Rust 全量测试退出 101，**1,235/1,237 通过，2 失败，0 ignored**；`parity` 1,040/1,042；B21 的 1,147 项 1,147/1,147 在列；B22 唯一测试 88/90，失败 2 项为 `contracts::inventory::reading::album_sizes` 与 `contracts::inventory::sequential_return`；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**FAIL**：Rust 1,235/1,237 通过（parity 1,040/1,042），native-l0 216/216，20,000 B 超限 0，失败 2 项（contracts::inventory::reading::album_sizes、contracts::inventory::sequential_return）。