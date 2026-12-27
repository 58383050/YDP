# Group 纯 Rust 门禁事实报告（B12）

2026-12-27 · Group（`group/group`） · HEAD `982680e` 加当前未提交 B12 工作区 · Rust `1.100.1`

## 结论

**PASS。** 固定隔离目录复用、B12 scope-only 增量同步、20,000 B 文件限制、`native-l0` 172/172、Rust release 编译与 Rust 全量测试均通过。全量测试共 **760 项：760 通过 / 0 失败 / 0 ignored**；其中 `parity` 套件 **605/605**，既有 699 项 **699/699**，B12 新增 45 项 **45/45**，修复后的 `live_view` 16 项 **16/16**。

本结论仅覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制。
- [scope-b12.txt](scope-b12.txt) 共 172 行、172 个唯一路径，重复 0；SHA-256 为 `2BE0181F3A0CC2855DE3184A239E0C9C07284CB33E0C6B53310311AA96A4B8EF`。
- 按清单逐文件比较 SHA-256 后增量同步：复制 10 项、保持不变 162 项。
- 复制项：`native/tests/contracts/album_blocks.rs`、`native/tests/contracts/albums.rs`、`native/tests/contracts/append.rs`、`native/tests/contracts/block_pages.rs`、`native/tests/contracts/frozen_views.rs`、`native/tests/contracts/layout.rs`、`native/tests/contracts/live_view.rs`、`native/tests/contracts/mod.rs`、`native/tests/contracts/paging.rs`、`native/tests/contracts/seeking.rs`。
- runner 同步前有 168 个 `native` 文件；同步后为 172 个，`missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁后源工作区与 runner 的 172/172 项 SHA-256 仍一致，runner 仍为 172 项且无多余文件。
- 编译 target 与临时目录继续位于固定 runner：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`、`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`。

证据：[scope-summary.json](group-rust-b12-20261227/scope-summary.json)、
[runner-before.json](group-rust-b12-20261227/runner-before.json)、
[candidate-hashes-before.json](group-rust-b12-20261227/candidate-hashes-before.json)、
[sync.json](group-rust-b12-20261227/sync.json)、
[sync-verification.json](group-rust-b12-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b12-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b12-20261227/runner-after.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 非豁免文件大小扫描 | 171 项检查，超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,635 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0` | 退出 0；172/172 行 `OK`；164 ms |
| release 编译后最终 `native-l0` | 退出 0；172/172 行 `OK`；205 ms |

最终 `native-l0.exe` 为 1,549,824 B，SHA-256
`522B9FCA3A44F6432A72898506A501B2B75E808437AD3E348140BAE6C733F886`；门禁前后哈希一致。

证据：[native-size.json](group-rust-b12-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b12-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b12-20261227/native-l0-final.json)、
[native-l0-final.stdout.log](group-rust-b12-20261227/logs/native-l0-final.stdout.log)。

## Rust release 编译

使用项目既有 Windows x64 GNU Rust `1.100.1`、离线 Cargo 缓存、Zig C 编译器、`llvm-dlltool`、`rust-lld` 和 4 个构建任务；工作目录为 `D:\tmp\r275-l2-runner`。

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 通过；936 ms（固定 target 命中缓存） |

工具链版本：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。构建 stderr 中无 `warning:` 或 `error:` 诊断。

`r275-lab.exe` 为 41,744,384 B，SHA-256
`4C01BE638D19D4E874B688AC085DFF064AF18A03F9B5AAACFE08964003C04A40`。

证据：[rust-build.json](group-rust-b12-20261227/rust-build.json)、
[rust-build.stderr.log](group-rust-b12-20261227/logs/rust-build.stderr.log)、
[binaries.json](group-rust-b12-20261227/binaries.json)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 0 | **760 项：760 通过 / 0 失败 / 0 ignored**；165,726 ms |

全量日志包含 26 个测试汇总（含 0 项 doc-test 汇总），汇总计数与 760 条命名通过行一致。测试日志中无 `warning:`、`error:` 或 panic。

- 既有 699 项：**699/699**。
- B12 新增 45 项：**45/45**；其中 `append` 13/13、`block_pages` 12/12、`album_blocks` 10/10、`frozen_views` 10/10。
- B11 `live_view` 复验 16 项：**16/16**。
- `parity` 套件：**605/605**。
- B12 清单 [contracts.csv](astra-b12/contracts.csv) 的 61 个 `TestId` 全部出现在通过行中，缺失 0。

证据：[rust-test.json](group-rust-b12-20261227/rust-test.json)、
[rust-test.stdout.log](group-rust-b12-20261227/logs/rust-test.stdout.log)、
[rust-test.stderr.log](group-rust-b12-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b12-20261227/rust-results.json)、
[b12-contracts-results.json](group-rust-b12-20261227/b12-contracts-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`；SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后均无监听。
- 未修改 B12 scope 中的产品或测试文件；门禁后源工作区与 runner 的 172/172 项哈希仍全部一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动。

边界证据：[prestate.json](group-rust-b12-20261227/prestate.json)、
[poststate.json](group-rust-b12-20261227/poststate.json)、
[candidate-hashes-after-gate.json](group-rust-b12-20261227/candidate-hashes-after-gate.json)。

## 最终判定

**PASS**。关键数据：固定 runner 增量同步 172 项（复制 10、不变 162），runner 最终 172 项，`extras/missing=0`、172/172 哈希一致；20,000 B 限制检查 171 个非豁免文件、超限 0、最大 19,635 B；`native-l0` 初检与终检均为 172/172；Rust release 编译退出 0；Rust 全量测试退出 0，760/760 通过、0 失败、0 ignored；`parity` 605/605；既有 699/699；B12 新增契约 45/45；`live_view` 16/16；生产库哈希与端口状态前后不变。
