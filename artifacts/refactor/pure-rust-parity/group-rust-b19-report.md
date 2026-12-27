# Group 纯 Rust 门禁事实报告（B19）

2026-12-27 · Group（`group/group`） · HEAD `6858892` 加当前未提交 B19 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B19 scope-only 增量同步、20,000 B 文件限制、`native-l0` 206/206、Rust release 编译、Rust 全量测试均通过。Rust 全量测试退出 **0**，共 **1,094 项：1,094 通过 / 0 失败 / 0 ignored**，`parity` 套件 **899/899**，与 Astra 预期（1,094 项、parity 899）一致。

B18 已通过的 1,060 项 **1,060/1,060** 全部在列，B18 原唯一失败 `contracts::fresh_filter::bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart` 已通过。B19 映射的 34 项为 **34/34**：修订 1 项 1/1，新增 33 项 33/33（`parity` 28、`download` 5）。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。
- [scope-b19.txt](scope-b19.txt) 共 206 行、206 个唯一路径，重复 0；SHA-256 为 `DC5482E8244A4E63C6FA7DF69BCEA808F53DA501CCC68F5297689E08E9505A89`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 7 项、保持不变 199 项、源缺失 0。
- 复制的 7 项：`native/tests/contracts/dimensions.rs`、`native/tests/contracts/dimensions/editor.rs`、`native/tests/contracts/dimensions/pages.rs`、`native/tests/contracts/dimensions/predicates.rs`、`native/tests/contracts/fresh_filter.rs`、`native/tests/interrupted/mod.rs`、`native/tests/interrupted/recovery.rs`。
- runner 同步前有 2,317 个 `native` 文件：202 个 B18 scope 文件，加 2,115 个位于 `native/target` 的 19:01–19:02 中断构建残留缓存（非 B18 门禁产物）。同步后为 2,321 个，其中 206 项清单文件 `missing=0`、`hashMismatches=0`，`extras=2,115` 全部位于 `native/target/`。
- **`native/target` 处置（保留缓存、不删除）**：`native-l0` 要求 `native/` 下只含清单列出的文件，`native/target` 使其报 `unlisted`（迁移前探针退出 1，206 行 `OK` 后失败）。将该目录原样迁出到 `D:\tmp\r275-l2-runner\target`：2,115 个文件、634,911,180 B，迁移前后逐文件 SHA-256 一致（缺失/变更 0、多余 0），源目录已不在 `native/` 内。门禁实际编译缓存仍为既有 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`（约 2,949 MB，未清理，`cargo build` 仅 1.11 s 增量完成）。
- 迁移后 runner `native/` 为 206 个文件，`missing=0`、`extras=0`、`hashMismatches=0`；门禁后源工作区与 runner 的 206/206 项 SHA-256 仍一致，源工作区 206 项门禁前后哈希变化 0。

证据：[scope-summary.json](group-rust-b19-20261227/scope-summary.json)、
[prestate.json](group-rust-b19-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b19-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b19-20261227/runner-before.json)、
[sync.json](group-rust-b19-20261227/sync.json)、
[sync-verification.json](group-rust-b19-20261227/sync-verification.json)、
[native-l0-before-relocation.json](group-rust-b19-20261227/native-l0-before-relocation.json)、
[native-target-before-relocation.json](group-rust-b19-20261227/native-target-before-relocation.json)、
[native-target-after-relocation.json](group-rust-b19-20261227/native-target-after-relocation.json)、
[sync-verification-post-relocation.json](group-rust-b19-20261227/sync-verification-post-relocation.json)、
[candidate-hashes-after-gate.json](group-rust-b19-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b19-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b19-20261227/sync-verification-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 205 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B19 新增模块（相对 scope-b18） | 4 个，最大 `native/tests/interrupted/recovery.rs`，5,919 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（B18 遗留二进制，迁移后） | 退出 0；206/206 行 `OK`；1,096 ms |
| release 编译后最终 `native-l0` | 退出 0；206/206 行 `OK`；1,041 ms |

B19 新增的 4 个模块：`native/tests/contracts/dimensions/editor.rs` 3,610 B、`native/tests/contracts/dimensions/pages.rs` 3,624 B、`native/tests/contracts/dimensions/predicates.rs` 3,351 B、`native/tests/interrupted/recovery.rs` 5,919 B。

证据：[native-size.json](group-rust-b19-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b19-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b19-20261227/native-l0-final.json)、
[native-l0-initial.stdout.log](group-rust-b19-20261227/logs/native-l0-initial.stdout.log)、
[native-l0-final.stdout.log](group-rust-b19-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；2,090 ms（增量 1.11 s），无 `warning:` 或 `error:` |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。

本轮只变更测试目标，两个 release 二进制与 B18 字节一致：`r275-lab.exe` 为 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b19-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b19-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b19-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **1,094 项：1,094 通过 / 0 失败 / 0 ignored**；212,054 ms |

全量日志包含 26 个测试汇总（含 3 个 0 项汇总），汇总计数与 1,094 条命名通过行、0 条命名失败行一致。测试日志无 `warning:`、无 `error:`、无 panic。

分套件通过数：`tests/parity.rs` 899（全部 `contracts::*`）、`tests/download.rs` 75、`tests/gallery.rs` 15、`tests/storage.rs` 13、`tests/review_misc.rs` 11、`tests/crawl.rs` 10、`tests/matrix.rs` 9、`tests/storage_package.rs` 9、`tests/pairs_round.rs` 8、`tests/crawl_catalog.rs` 6、`tests/desktop.rs` 6、`tests/review.rs` 6、`tests/storage_full.rs` 5、`tests/combined.rs` 4、`tests/projection.rs` 4、`tests/authorization.rs` 3、`tests/login.rs` 3、`tests/pairs_pixels.rs` 3、`tests/static_formats.rs` 2、`tests/gate.rs` 1、`tests/latency.rs` 1、`tests/scale.rs` 1、`src/lib.rs` 0、`src/bin/native-l0.rs` 0、`src/main.rs` 0。

- B18 已通过 1,060 项：**1,060/1,060** 在当前通过名单中，缺失 0。
- B18 原唯一失败 `contracts::fresh_filter::bulk_cancel_preserves_hidden_checks_and_unread_state_across_restart`：**已通过**。
- B19 映射 34 项：**34/34**；修订 1/1（`fresh_filter`），新增 33/33（`dimensions::predicates` 9、`dimensions::pages` 8、`dimensions::editor` 11、`interrupted::recovery` 5）。
- `parity` 全套件：**899/899**。
- 实测总数 1,094、`parity` 899，与 Astra 报告预期一致。

证据：[rust-test.json](group-rust-b19-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b19-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b19-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b19-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b19-20261227/previous-tests-results.json)、
[b19-contracts-results.json](group-rust-b19-20261227/b19-contracts-results.json)、
[rust-diagnostics.json](group-rust-b19-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B19 scope 中的产品或测试文件；门禁后源工作区与 runner 的 206/206 项哈希仍全部一致，源工作区 206 项哈希变化 0。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 一致（483 行，差异 0）。
- 隔离目录仅做两项变更：按清单增量同步 7 个测试文件；将 `native/target` 原样迁至 `runner/target` 以恢复 `native/` 清单布局（逐文件哈希一致，无删除）。
- 本轮改动仅新增证据目录 `artifacts/refactor/pure-rust-parity/group-rust-b19-20261227/`、本报告，并在当前台账 B19 下追加 Group 结果。

边界证据：[prestate.json](group-rust-b19-20261227/prestate.json)、
[poststate.json](group-rust-b19-20261227/poststate.json)、
[candidate-hashes-before.json](group-rust-b19-20261227/candidate-hashes-before.json)、
[candidate-hashes-after-gate.json](group-rust-b19-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS。** 关键数据：固定 runner 按 scope-b19 增量同步 206 项（复制 7、不变 199），`native/target` 中断构建残留缓存 2,115 文件/634,911,180 B 原样迁至 `runner/target`（逐文件哈希一致，未清空）；runner `native/` 最终 206 项，`extras/missing=0`、206/206 哈希一致；20,000 B 限制检查 205 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 206/206；Rust release 编译退出 0；Rust 全量测试退出 0，**1,094/1,094 通过，0 失败，0 ignored**；`parity` 899/899；B18 的 1,060 项 1,060/1,060 在列且原唯一失败已修复；B19 映射 34 项 34/34（修订 1/1、新增 33/33）；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**PASS**：Rust 1,094/1,094 通过（parity 899/899），B19 契约 34/34，native-l0 206/206，20,000 B 超限 0，失败项 0。
