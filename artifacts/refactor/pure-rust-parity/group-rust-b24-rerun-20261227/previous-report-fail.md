# Group 纯 Rust 门禁事实报告（B24）

2026-12-27 21:23:53–21:29:02 CST · Group（`group/group`） · HEAD `f67a951` 加当前未提交 B24 工作区 · Rust `1.100.1`

## 结论

**FAIL（Rust-only 门禁）。** 本轮按固定隔离目录 `D:\tmp\r275-l2-runner` 完成 scope-only 增量同步与纯 Rust 门禁：B24 scope 228/228 同步一致；20,000 B 文件限制超限 0；`native-l0` 初检与终检均为 **228/228 PASS**；Rust release 构建退出 0、无警告无错误；`cargo test --release` 退出 **101**，共 **1,468 项：1,465 通过 / 3 失败 / 0 ignored**，其中 `parity` **1,255 项：1,252 通过 / 3 失败**。测试总数与 `parity` 数量均与 Astra 预期（1,468 / 1,255）一致；B23 既有 1,358 项全部仍在通过名单中；B24 新增 110 项中 107 项通过、3 项失败。失败项均为 B24 新增契约测试。

本结论只覆盖本轮纯 Rust 门禁，不代表 Node、浏览器、L2/L3、完整业务验收或发布结论。本轮未运行任何 Node 测试。

## 固定隔离目录与增量同步

- 固定复用 `D:\tmp\r275-l2-runner`，未新建时间戳 runner，未全量复制，未清空任何 `target/` 缓存。`D:\tmp\r275-l2-runner\target` 门禁前后均为 2,115 文件、634,911,180 B，文件数与字节数完全一致。既有编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target` 未清理，前后均为 6,225 文件，字节数由 3,092,982,405 B 变为 3,093,294,343 B（+311,938 B）。
- [scope-b24.txt](scope-b24.txt) 共 228 行、228 个唯一路径，重复 0，文件大小 8,559 B；SHA-256 为 `CB76FE2CDC932D9F8024204FC344A0399275F3C8B8688C5FCE9CF41FA0E74675`。相对 `scope-b23.txt` 新增 7 项、移除 0；声明字节变化 2 项：`native/tests/contracts/inventory.rs` 7,266 -> 7,368 B、`native/tests/reverse_search/mod.rs` 4,028 -> 4,041 B。
- B24 新增 7 项：`native/tests/contracts/inventory/adjudication.rs`（5,373 B）、`artist_scope.rs`（6,339 B）、`login_switch.rs`（2,913 B）、`preferences.rs`（5,612 B）、`task_history.rs`（6,126 B）、`toolbar.rs`（3,558 B）、`native/tests/reverse_search/handoff.rs`（5,600 B）。
- 同步前 runner `native/` 为 221 个文件；按清单增量同步复制 9 项、保持不变 219 项、源缺失 0。
- runner `native/` 同步后及门禁后均为 228 个文件；228 项清单文件 `missing=0`、`hashMismatches=0`、`extras=0`。门禁后源工作区与 runner 的 228/228 项 SHA-256 仍一致，源工作区 228 项门禁前后哈希变化 0（`candidateChangedSinceBefore=[]`）。

证据：[scope-summary.json](group-rust-b24-20261227/scope-summary.json)、
[cache-before.json](group-rust-b24-20261227/cache-before.json)、
[prestate.json](group-rust-b24-20261227/prestate.json)、
[candidate-hashes-before.json](group-rust-b24-20261227/candidate-hashes-before.json)、
[runner-before.json](group-rust-b24-20261227/runner-before.json)、
[sync.json](group-rust-b24-20261227/sync.json)、
[sync-verification.json](group-rust-b24-20261227/sync-verification.json)、
[candidate-hashes-after-gate.json](group-rust-b24-20261227/candidate-hashes-after-gate.json)、
[runner-after.json](group-rust-b24-20261227/runner-after.json)、
[sync-verification-after.json](group-rust-b24-20261227/sync-verification-after.json)、
[cache-after.json](group-rust-b24-20261227/cache-after.json)、
[cache-comparison.json](group-rust-b24-20261227/cache-comparison.json)。

## 20,000 B 限制与 native-l0

`native-l0` 的现行限制为每文件不超过 `20_000` 字节，`native/Cargo.lock` 按既有规则豁免。

| 检查 | 结果 |
| --- | --- |
| 文件大小扫描 | 228 项检查，其中非豁免 227 项、豁免 1 项；超限 0，声明字节数不一致 0 |
| 最大非豁免文件 | `native/tests/download.rs`，19,652 B |
| B24 新增模块（相对 scope-b23） | 7 个，最大 `native/tests/contracts/inventory/artist_scope.rs`，6,339 B |
| 豁免文件 | `native/Cargo.lock`，104,558 B |
| 首次 `native-l0`（同步后、release 编译前） | 退出 0；228/228 行 `OK`；非 `OK` 行 0；1,098 ms |
| release 编译与全量测试前最终 `native-l0` | 退出 0；228/228 行 `OK`；非 `OK` 行 0；1,036 ms |

两次 `native-l0` 的 stderr 均为空；stdout 均包含 `native/Cargo.lock 104558 OK` 及 228 条清单结果。`native-l0.exe` 为 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[native-size.json](group-rust-b24-20261227/native-size.json)、
[native-l0-initial.json](group-rust-b24-20261227/native-l0-initial.json)、
[native-l0-final.json](group-rust-b24-20261227/native-l0-final.json)、
[logs/native-l0-initial.stdout.log](group-rust-b24-20261227/logs/native-l0-initial.stdout.log)、
[logs/native-l0-final.stdout.log](group-rust-b24-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe` | 0 | 2,099 ms；警告 0，错误 0 |

工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`，`rustc 1.100.1 (20ddd0171 2026-11-25)`。工作目录为 `D:\tmp\r275-l2-runner`，使用既有 `tmp\pure-rust-parity-target` 缓存与离线依赖。

产物：

- `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`。
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

证据：[rust-build.json](group-rust-b24-20261227/rust-build.json)、
[rust-build-diagnostics.json](group-rust-b24-20261227/rust-build-diagnostics.json)、
[binaries.json](group-rust-b24-20261227/binaries.json)、
[logs/rust-build.stdout.log](group-rust-b24-20261227/logs/rust-build.stdout.log)、
[logs/rust-build.stderr.log](group-rust-b24-20261227/logs/rust-build.stderr.log)。

## Rust 全量测试

| 命令 | 退出码 | 结果 |
| --- | ---: | --- |
| `cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture` | 101 | **1,468 项：1,465 通过 / 3 失败 / 0 ignored**；256,567 ms |

`parity` 套件：**1,255 项：1,252 通过 / 3 失败 / 0 ignored**，147.89 秒。全量日志包含 26 个测试汇总（含 3 个 0 项单元测试汇总与 1 个 0 项 doc-test 汇总），汇总计数与 1,465 条命名通过行、3 条命名失败行一致。`review_misc` 套件 29/29 通过（B23 既有 11 项 + B24 新增 18 项）。

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| `src/lib.rs` | 0 | 0 | 0 | 0 |
| `src/bin/native-l0.rs` | 0 | 0 | 0 | 0 |
| `src/main.rs` | 0 | 0 | 0 | 0 |
| `tests/authorization.rs` | 3 | 0 | 0 | 0.22 |
| `tests/combined.rs` | 4 | 0 | 0 | 1.42 |
| `tests/crawl.rs` | 10 | 0 | 0 | 4.58 |
| `tests/crawl_catalog.rs` | 6 | 0 | 0 | 7.33 |
| `tests/desktop.rs` | 6 | 0 | 0 | 1.69 |
| `tests/download.rs` | 75 | 0 | 0 | 11.28 |
| `tests/gallery.rs` | 15 | 0 | 0 | 3.20 |
| `tests/gate.rs` | 1 | 0 | 0 | 0.10 |
| `tests/latency.rs` | 1 | 0 | 0 | 18.69 |
| `tests/login.rs` | 3 | 0 | 0 | 3.35 |
| `tests/matrix.rs` | 9 | 0 | 0 | 0.95 |
| `tests/pairs_pixels.rs` | 3 | 0 | 0 | 0.49 |
| `tests/pairs_round.rs` | 8 | 0 | 0 | 3.10 |
| `tests/parity.rs` | 1,252 | 3 | 0 | 147.89 |
| `tests/projection.rs` | 4 | 0 | 0 | 1.62 |
| `tests/review.rs` | 6 | 0 | 0 | 2.25 |
| `tests/review_misc.rs` | 29 | 0 | 0 | 7.40 |
| `tests/scale.rs` | 1 | 0 | 0 | 1.75 |
| `tests/static_formats.rs` | 2 | 0 | 0 | 2.29 |
| `tests/storage.rs` | 13 | 0 | 0 | 2.84 |
| `tests/storage_full.rs` | 5 | 0 | 0 | 3.87 |
| `tests/storage_package.rs` | 9 | 0 | 0 | 3.26 |
| `doc-tests/r275_lab` | 0 | 0 | 0 | 0 |

- B23 既有 1,358 项：**1,358/1,358** 仍在当前通过名单中，缺失 0；新增通过 107 项，新增失败 3 项。
- B24 唯一测试 110 项（`parity` 92 项、`review_misc` 18 项）：**107/110** 通过、3 失败、0 缺失；144 条 EA 关联行 **141/144** 通过、3 失败。
- B24 分模块：`adjudication` 9/9、`artist_scope` 12/12、`login_switch` 8/8、`preferences` 28/30（2 失败）、`task_history` 15/15、`toolbar` 17/18（1 失败）、`reverse_search::handoff` 18/18。
- 全量运行诊断：0 warning、5 error 行（3 条控件不可见 + 2 条 cargo 汇总 error）、3 panic；release 构建诊断 0 warning / 0 error。

### 失败项（3）

| 测试 | EA | 路径 | 失败事实 |
| --- | --- | --- | --- |
| `contracts::inventory::preferences::display_controls` | `EA-528-05` | `native/tests/contracts/inventory/preferences.rs#L40` | 1200x1600、Settings 下执行至 `visible=复制名单`，报错 `没有可见控件 复制名单`；此前步骤 `visible=纵向瀑布流`、`visible=显示图片尺寸`、`visible=详情页预加载`、`label=横向排列`、`visible=基准宽度`、`label=标签与分辨率筛选` 已通过。 |
| `contracts::inventory::preferences::inspection_in_dark` | `EA-502-04` | `native/tests/contracts/inventory/preferences.rs#L22` | 1200x1600、暗色主题、Settings -> 数据管理 -> 只读检查与比较下执行至 `visible=比较两份`，报错 `没有可见控件 比较两份`；`visible=第二份备份文件` 已通过。 |
| `contracts::inventory::toolbar::overlay_keeps_reader` | `EA-119` | `native/tests/contracts/inventory/toolbar.rs#L25` | 翻至第 2 页、打开画师列表、`back` 后 `open`，执行至 `visible=Y 41`，报错 `没有可见控件 Y 41`；`visible=画师名 / 别名 / UID`、`visible=已选 1` 已通过。 |

三条 panic 均位于 `tests\desktop_fixture\mod.rs:12:5`。失败用例均属于 B24 新增测试，B23 既有用例无失败。

证据：[rust-test.json](group-rust-b24-20261227/rust-test.json)、
[logs/rust-test.stdout.log](group-rust-b24-20261227/logs/rust-test.stdout.log)、
[logs/rust-test.stderr.log](group-rust-b24-20261227/logs/rust-test.stderr.log)、
[rust-results.json](group-rust-b24-20261227/rust-results.json)、
[previous-tests-results.json](group-rust-b24-20261227/previous-tests-results.json)、
[b24-contracts-results.json](group-rust-b24-20261227/b24-contracts-results.json)、
[failures.json](group-rust-b24-20261227/failures.json)、
[rust-diagnostics.json](group-rust-b24-20261227/rust-diagnostics.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行纯 Rust 门禁。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 228 项源哈希变化 0，源工作区与 runner 228/228 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（433 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/` 与 `tmp\pure-rust-parity-target`。

边界证据：[prestate.json](group-rust-b24-20261227/prestate.json)、
[poststate.json](group-rust-b24-20261227/poststate.json)、
[git-status-comparison.json](group-rust-b24-20261227/git-status-comparison.json)、
[cache-comparison.json](group-rust-b24-20261227/cache-comparison.json)。

## 最终判定

**FAIL（Rust-only 门禁）。** 固定 runner 按 scope-b24 增量同步 228 项（复制 9、不变 219），runner `native/` 同步后与门禁后均为 228 项，`extras/missing/hashMismatches=0`，源工作区 228 项哈希未变；20,000 B 限制检查 227 个非豁免文件、超限 0、最大 19,652 B；`native-l0` 初检与终检均为 228/228；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 101，**1,465/1,468 通过，3 失败，0 ignored**；`parity` **1,252/1,255**；B23 的 1,358 项全部保留，B24 唯一测试 107/110、EA 关联行 141/144；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**FAIL**：Rust 1,465/1,468 通过（parity 1,252/1,255），失败 3 项：`contracts::inventory::preferences::display_controls`、`contracts::inventory::preferences::inspection_in_dark`、`contracts::inventory::toolbar::overlay_keeps_reader`；native-l0 228/228，20,000 B 超限 0。