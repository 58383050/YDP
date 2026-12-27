# Group 纯 Rust 门禁事实报告（B29）

2026-12-27 23:48–23:57 CST · Group（`group/group`） · HEAD `07a4982` 加当前未提交 B29 工作区 · Rust `1.100.1`

## 结论

**FAIL（B29 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b29.txt` 增量同步 249 项（复制 10、不变 239），同步后与门禁后 runner `native/` 均为 249 项，`missing/extras/hashMismatches=0`，源工作区 249 项候选哈希前后变化 0；20,000 B 文件大小门禁检查 248 个非豁免文件，超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **249/249 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 Rust 测试退出 101，**1,934/1,935 通过，1 失败，0 ignored**，其中 `parity` **1,700/1,701**（1 失败）。失败项为 B29 新增测试 `contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call`：夹具 SQL 插入 `log_entry.category='storage'`，违反数据库 CHECK 约束 `category IN ('crawl','task','port','platform','ui')`，在 `native/tests/contracts/mod.rs:107` 的 `execute_batch(sql).unwrap()` 处 panic。B28 基线 1,891 项全部保留并通过，B29 新增 44 项中 43 通过、1 失败；B29 契约 46 个唯一入口中 45 通过、1 失败，244 条 EA 关联中 239 通过、5 失败（均来自同一失败测试）。生产库哈希与端口状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b29.txt`（249 项，去重后 249，SHA-256 `8FDD96EF9E76FC62D8F55AF59C64AD5AB0A3B53A44B8F0E1BA9E51ED8814B965`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；目标目录既有 `D:\tmp\r275-l2-runner\target\` 未清空、未删除
- 本轮变更来源：新增 6 个测试文件 `native/tests/contracts/{library_copy,preview_lifetime,source_integrity,task_history}.rs`、`native/tests/portability/mod.rs`、`native/tests/reconciliation/mod.rs`；更新 4 个已有文件 `native/tests/contracts/mod.rs`、`native/tests/download.rs`、`native/tests/static_formats.rs`、`native/tests/storage_package.rs`；其余 239 项与 B28 runner 一致
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试

## 增量同步与哈希校验

- 按 `scope-b29.txt` 逐项比对源工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 新增复制 6 项：
    - `native/tests/contracts/library_copy.rs`（6,664 B，`204E237D95C8480BA6653A74AB0E64FB83F4A677A9114B078B97E81419421D44`）
    - `native/tests/contracts/preview_lifetime.rs`（6,746 B，`F66D9805B54E4E89F6CE6FFBBB45FD68E9664242280B826F952F826AE6CE2B3B`）
    - `native/tests/contracts/source_integrity.rs`（8,561 B，`BF4DA5C52CC96BFE43FD707E061480C62F2039DDABE91B660D03276E285571E7`）
    - `native/tests/contracts/task_history.rs`（6,988 B，`8E3C87B5AF7FC42DA0F2FD447F7777BF23D296F2204150DCD0AFBB6128F91223`）
    - `native/tests/portability/mod.rs`（6,591 B，`F0521FA6E607A1EE73ACE95F25772EA7BA247A559977BE33F9DE214D8B10BBF1`）
    - `native/tests/reconciliation/mod.rs`（10,834 B，`4C47B82D231911D52603C02429455A459652EA3DC6D4BA88DAB607129F4EFBF4`）
  - 修改复制 4 项：
    - `native/tests/contracts/mod.rs`（2,359 → 2,439 B，`7C6A364B3BE5A9803A5E807B0705092C4673399EA301AD6A49A61D539CFD60A5` → `1999825DD3AA808864ED614AC4186E82EC6617C46F686F8680A7BD49F33559F9`）
    - `native/tests/download.rs`（19,652 → 19,804 B，`16F26FDDD7993B14DCFDCAB15F8046C98BDB22AAC92044E4DBC3ECCE934A5091` → `B308CCEEA226FCA426C0DB5E218695CE37E2B14811A5B535979801F525F976DB`）
    - `native/tests/static_formats.rs`（4,772 → 5,171 B，`C7D5CA5EC53CDECCEC13799240E023837065579236ECFB3DEA36CF667FB7D875` → `A61C865781AC946DD68E2DF7FF89D433FBF37867DF68D1F8D64D9A069C632F5F`）
    - `native/tests/storage_package.rs`（18,478 → 18,495 B，`C4E287E817C477CD54B238F4576B5240BFE234AD9D5FCFD8475F85CDC632956B` → `227C9ED1CB2B8D65B9473A1E65FCAFDDBE0DD044D56EE79BDB1DB7B4255967A6`）
  - 不变 239 项
  - 缺失源文件 0
- 相对 `scope-b28.txt`：新增 6、修改 4、删除 0
- 同步后校验：runner `native/` 文件数 249；missing 0、extras 0、hashMismatches 0
- 门禁后再次校验：runner `native/` 文件数 249；missing 0、extras 0、hashMismatches 0
- 源工作区 249 项候选文件在门禁前后 SHA-256 变化 0；声明字节数与实际字节数不一致 0
- 未向 runner 复制清单外文件；未清理 runner 中既有 `target/` 或 `tmp/pure-rust-parity-target`

证据：[sync.json](group-rust-b29-20261227/sync.json)、[sync-verification.json](group-rust-b29-20261227/sync-verification.json)、[sync-verification-after.json](group-rust-b29-20261227/sync-verification-after.json)、[scope-summary.json](group-rust-b29-20261227/scope-summary.json)、[runner-before.json](group-rust-b29-20261227/runner-before.json)、[runner-after.json](group-rust-b29-20261227/runner-after.json)、[candidate-hashes-before.json](group-rust-b29-20261227/candidate-hashes-before.json)、[candidate-hashes-after-gate.json](group-rust-b29-20261227/candidate-hashes-after-gate.json)。

## 文件大小门禁（<= 20,000 B）

- 限制：20,000 B；沿用 `native-l0` 既有规则豁免 `native/Cargo.lock`
- 检查文件：249 项（非豁免 248 项，豁免 1 项）
- 超限：0
- 清单声明字节数与实际字节数不一致：0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B
- 本轮新增 6 个测试文件均在限制内：`reconciliation/mod.rs` 10,834 B、`source_integrity.rs` 8,561 B、`task_history.rs` 6,988 B、`preview_lifetime.rs` 6,746 B、`library_copy.rs` 6,664 B、`portability/mod.rs` 6,591 B
- 本轮更新的 4 个文件：`storage_package.rs` 18,495 B、`static_formats.rs` 5,171 B、`contracts/mod.rs` 2,439 B、`download.rs` 19,804 B，均在限制内

证据：[native-size.json](group-rust-b29-20261227/native-size.json)。

## native-l0

- 复用既有 `native-l0.exe`（1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`），以 `scope-b29.txt` 为清单在隔离目录执行
- 初检：退出 0，**249/249 OK**，非 OK 行 0，耗时 1,109 ms
- 终检：退出 0，**249/249 OK**，非 OK 行 0，耗时 1,047 ms

证据：[native-l0-initial.json](group-rust-b29-20261227/native-l0-initial.json)、[native-l0-final.json](group-rust-b29-20261227/native-l0-final.json)、[logs/native-l0-initial.stdout.log](group-rust-b29-20261227/logs/native-l0-initial.stdout.log)、[logs/native-l0-final.stdout.log](group-rust-b29-20261227/logs/native-l0-final.stdout.log)。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 退出 0，耗时 2,101 ms
- 诊断：0 warning、0 error
- 工具链：`cargo 1.100.1`、`rustc 1.100.1`；离线、4 作业

证据：[rust-build.json](group-rust-b29-20261227/rust-build.json)、[rust-build-diagnostics.json](group-rust-b29-20261227/rust-build-diagnostics.json)、[binaries.json](group-rust-b29-20261227/binaries.json)、[logs/rust-build.stdout.log](group-rust-b29-20261227/logs/rust-build.stdout.log)、[logs/rust-build.stderr.log](group-rust-b29-20261227/logs/rust-build.stderr.log)。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 退出 101，耗时 391,750 ms（约 6 分 32 秒）
- 汇总：26 个测试入口/文档测试汇总，**1,934 passed / 1 failed / 0 ignored**，总计 1,935
- 命名测试行：1,934 passed / 1 failed；其中 `contracts::*`（`parity`）**1,700/1,701**
- 测试诊断：0 warning、2 error（`error: test failed, to rerun pass --test parity`、`error: 1 target failed`）、1 panic

| 套件 | 通过 | 失败 | ignored | 秒 |
| --- | ---: | ---: | ---: | ---: |
| doc-tests/r275_lab | 0 | 0 | 0 | 0.00 |
| src/bin/native-l0.rs | 0 | 0 | 0 | 0.00 |
| src/lib.rs | 0 | 0 | 0 | 0.00 |
| src/main.rs | 0 | 0 | 0 | 0.00 |
| tests/authorization.rs | 3 | 0 | 0 | 0.22 |
| tests/combined.rs | 4 | 0 | 0 | 1.41 |
| tests/crawl.rs | 10 | 0 | 0 | 4.56 |
| tests/crawl_catalog.rs | 6 | 0 | 0 | 7.33 |
| tests/desktop.rs | 6 | 0 | 0 | 1.55 |
| tests/download.rs | 92 | 0 | 0 | 12.57 |
| tests/gallery.rs | 15 | 0 | 0 | 3.21 |
| tests/gate.rs | 1 | 0 | 0 | 0.10 |
| tests/latency.rs | 1 | 0 | 0 | 18.47 |
| tests/login.rs | 3 | 0 | 0 | 3.38 |
| tests/matrix.rs | 9 | 0 | 0 | 0.99 |
| tests/pairs_pixels.rs | 3 | 0 | 0 | 0.45 |
| tests/pairs_round.rs | 8 | 0 | 0 | 2.67 |
| tests/parity.rs | 1,700 | 1 | 0 | 270.73 |
| tests/projection.rs | 4 | 0 | 0 | 1.61 |
| tests/review.rs | 6 | 0 | 0 | 2.30 |
| tests/review_misc.rs | 29 | 0 | 0 | 6.84 |
| tests/scale.rs | 1 | 0 | 0 | 1.33 |
| tests/static_formats.rs | 2 | 0 | 0 | 2.45 |
| tests/storage.rs | 13 | 0 | 0 | 3.34 |
| tests/storage_full.rs | 5 | 0 | 0 | 3.80 |
| tests/storage_package.rs | 13 | 0 | 0 | 3.57 |

证据：[rust-test.json](group-rust-b29-20261227/rust-test.json)、[rust-results.json](group-rust-b29-20261227/rust-results.json)、[rust-diagnostics.json](group-rust-b29-20261227/rust-diagnostics.json)、[logs/rust-test.stdout.log](group-rust-b29-20261227/logs/rust-test.stdout.log)、[logs/rust-test.stderr.log](group-rust-b29-20261227/logs/rust-test.stderr.log)。

## 失败项详情（1 项）

- 测试：`contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call`（套件 `tests/parity.rs`）
- panic 位置：`tests\contracts\mod.rs:107:10`，即 `inject()` 中 `Connection::open(...).execute_batch(sql).unwrap()`
- 原始错误：`called Result::unwrap() on an Err value: SqliteFailure(Error { code: ConstraintViolation, extended_code: 275 }, Some("CHECK constraint failed: category IN ('crawl', 'task', 'port', 'platform', 'ui')"))`
- 触发 SQL：`native/tests/contracts/task_history.rs:105-111` 插入 `log_entry(ts,category,level,message,detail_json) VALUES(7,'storage','ERROR','private-location','{"token":"private-token"}')`，其中 `category='storage'` 不在 schema 允许集合内；仓库内同类夹具如 `inventory/archives.rs:78`、`inventory/operations.rs:105` 使用合法类别 `'ui'`
- 关联 EA 行（5 条，均属该测试）：`EA-1018` ×1、`EA-263-05` ×2、`EA-268-05` ×2
- 性质：新增测试夹具与 schema 约束不一致导致测试在准备阶段失败，未进入被测行为断言；产品代码本轮未改动

证据：[logs/rust-test.stderr.log](group-rust-b29-20261227/logs/rust-test.stderr.log)、[b29-contracts-results.json](group-rust-b29-20261227/b29-contracts-results.json)、[rust-results.json](group-rust-b29-20261227/rust-results.json)。

## 与 B28 基线及 B29 契约对比

- B28 基线（[group-rust-b28-20261227](group-rust-b28-20261227/rust-results.json)）：1,891/1,891 通过，0 失败
- 本轮保留 B28 已通过用例：1,891/1,891，缺失 0
- 本轮新增命名测试：44 项（43 通过、1 失败）；新增失败 1
- B29 契约（[astra-b29/contracts.csv](astra-b29/contracts.csv)）：46 个唯一入口，244 条 EA 关联；**45/46 唯一入口通过，1 失败，0 缺失；239/244 关联行通过，5 失败**
  - 新增测试按模块分布：`reconciliation`（`download`）17/17、`library_copy` 7/7、`source_integrity` 6/6、`preview_lifetime` 5/5、`portability`（`storage_package`）4/4、`task_history` 4/5（1 失败）
  - 2 个扩展入口均通过：`download::cancel_one_inflight_preserves_original_and_other_transfer`、`static_formats::original_bytes_reach_cover_detail_and_fingerprint`
- 除 `task_history` 失败项外，其余 25 个测试入口/文档测试全部通过

证据：[previous-tests-results.json](group-rust-b29-20261227/previous-tests-results.json)、[b29-contracts-results.json](group-rust-b29-20261227/b29-contracts-results.json)、[rust-results.json](group-rust-b29-20261227/rust-results.json)。

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release`。
- 未修改 `.data/r275.db`。门禁前后元数据与 SHA-256 一致：8,794,128,384 B，mtime `2026-12-27T05:24:04.4182478Z`，SHA-256 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`。
- 未启动、停止或重启生产服务；端口 `3001` 门禁前后监听数均为 0。
- 本轮未修改 `native/`、产品或测试源码；门禁前后候选 249 项源哈希变化 0，源工作区与 runner 249/249 哈希一致。
- 未暂存、提交、发布或清理并行工作区中的其他改动；门禁采样前后 `git status --short --branch` 完全一致（434 行，差异 0）。
- 隔离目录仅做 scope 增量同步与 Rust 构建/测试；未清空或删除 `target/`。`D:\tmp\r275-l2-runner\target` 前后均为 2,115 文件 / 634,911,180 B；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节由 3,093,857,325 B 变为 3,094,059,845 B（文件数 +0，字节 +202,520 B；未清空任何缓存）。

边界证据：[prestate.json](group-rust-b29-20261227/prestate.json)、[poststate.json](group-rust-b29-20261227/poststate.json)、[git-status-comparison.json](group-rust-b29-20261227/git-status-comparison.json)、[cache-before.json](group-rust-b29-20261227/cache-before.json)、[cache-after.json](group-rust-b29-20261227/cache-after.json)、[cache-comparison.json](group-rust-b29-20261227/cache-comparison.json)。

## 证据索引

本轮全部证据位于新路径 [group-rust-b29-20261227](group-rust-b29-20261227/)：脚本 [phase1-sync.ps1](group-rust-b29-20261227/phase1-sync.ps1)、[run-gate.ps1](group-rust-b29-20261227/run-gate.ps1)、[phase2-post.ps1](group-rust-b29-20261227/phase2-post.ps1)；日志目录 [logs/](group-rust-b29-20261227/logs/)（native-l0 初检/终检、rust-build、rust-test 的 stdout/stderr 以及三段执行日志）。上轮证据保留于 [group-rust-b28-20261227](group-rust-b28-20261227/)，未覆盖。

## 最终判定

**FAIL（B29 Rust-only 门禁）。** 固定 runner 按 `scope-b29` 增量同步 249 项（复制 10、不变 239），runner `native/` 同步后与门禁后均为 249 项，`missing/extras/hashMismatches=0`，源工作区 249 项哈希未变；20,000 B 限制检查 248 个非豁免文件、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 249/249；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 101，**1,934/1,935 通过，1 失败，0 ignored**；`parity` **1,700/1,701**；B28 基线 1,891 项全部保留，B29 新增 44 项中 43 通过、1 失败；B29 契约 45/46 唯一入口通过、239/244 EA 关联通过；失败项为 `contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call`（`task_history.rs:107` 夹具 `category='storage'` 违反 schema CHECK 约束）；生产库哈希与端口状态前后不变；未跑 Node 测试、未提交未发布。

**FAIL**：Rust 1,934/1,935 通过，失败 1（`contracts::task_history::save_failure_is_queryable_without_leaking_local_file_or_making_an_http_call`，SQLite CHECK 约束 `category='storage'`）；native-l0 249/249 PASS；20,000 B 超限 0。
