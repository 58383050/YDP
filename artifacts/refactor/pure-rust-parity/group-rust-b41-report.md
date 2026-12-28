# Group 独立 Rust 门禁事实报告（B41）

- 执行时间：2026-12-28 07:17:36–07:29:36 CST（UTC 2026-12-27T23:17:36Z–23:29:36Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `b42d18a9a7e374710a6d5246ce8efdb68fd1cdb8`（短 `b42d18a9`）加同步时未提交的 B41 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b41.txt`（289 项，SHA-256 `0CEDC5A8C9280C61F5F7F61B1C51E998D5EA1BD28AD7ECFD8E8AD9546C60FBCB`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**PASS（B41 Rust-only 门禁）。** 文件大小门禁 **289/289**（超限 0，声明大小不一致 0）；`native-l0` 初检与终检均为 **289/289 PASS**；Rust release 构建退出 **0**（0 warning / 0 error）；全量 `cargo test --release` 退出 **0**，**3,262/3,262 通过，0 失败，0 ignored**；B41 契约测试 **17/17 PASS**。

## 实际范围与增量同步

- 仅按 `scope-b41.txt` 列出的 289 个 `native/` 文件同步；未清空或重建 runner，未触碰 `target/`。
- 同步前 runner `native/` 共 **289** 个文件；主工作区 289 个候选文件与 scope 声明大小全部一致（缺失 0、声明不一致 0）。
- 实际复制 **10** 项（均为 B41 变更的 Rust 测试），未改 **279** 项，缺失源文件 **0** 项；同步后 runner `native/` 共 **289** 个文件，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁结束后复核：runner `native/` 仍为 **289** 个文件，与同步时的 B41 快照哈希逐项一致（`hashMismatches=0`、`missing=0`、`extras=0`），门禁期间 runner 文件变更 **0**。
- 同步明细见 `group-rust-b41-20261228/sync.json`；同步后复核见 `sync-verification.json` 与 `sync-verification-after.json`。

| 同步文件 | 大小（前→后） | SHA-256（前→后） |
| --- | ---: | --- |
| `native/tests/contracts/album_sources.rs` | 6,060 → 9,322 B | `48FA5D2C859D37351F5B04645E56FC9FC2FD126F9CC0ED6AEC51E8D8D2C87436` → `6E423FF9E631A71615D31F66054FD3C9373E51EF6B3740CB9AB16CB90883CFCB` |
| `native/tests/contracts/catalog.rs` | 17,112 → 18,970 B | `11B1C7381AE3A01888900CB1DDAAB176A6FB81C7302974997A96F5B2ED755E8E` → `43B41AFC1A62E4D334C210A47BF23FCACE5598A242261C9B5D98A708CDC74082` |
| `native/tests/contracts/catalog/admissions.rs` | 11,322 → 13,673 B | `B9F9F4C5A64177D49768D70107D2384EB330DC67650D14958756CA91019A3A81` → `27FC72972A4284ABC783997F55AEAF6E6F61BDE20AC42097729A4DC1A1E0F562` |
| `native/tests/contracts/catalog/proxy_routes.rs` | 3,138 → 7,831 B | `FEB56EFA15171D1F0B64A64D470F5DD7D0BB9354A3D05FFD01BC0351A7EA46F8` → `CBF8CE8EA5C95F7BA982A1EFAE4548F7E492DEFB3E64B6866650551F144B36E2` |
| `native/tests/contracts/dimensions/combined.rs` | 5,466 → 8,015 B | `E0B4DE0830C5D3FD3C60EB72C07CC869E8C9D7B71C969AE302FCB949209D8FCD` → `ED0F075A08DC08ACFBB029708F79DA9A3F124BEB04F651DAC9B36080EE06347A` |
| `native/tests/contracts/foreground_catalog.rs` | 12,232 → 13,166 B | `86519CB25DAB7FAFE59C74083397E946B99C2A2162CE9080C76F5C202444379D` → `C1D4970E54F053977B104FBBD34F466E38F3216F4F189EB7FD6B4F2118D8BC1A` |
| `native/tests/contracts/hotkeys/preview.rs` | 3,774 → 4,255 B | `519BDF37E420ABFF3CB28E77576691916B37F28BFA63F70B7796EA7E88774CB0` → `72EDD4A9230B98ADB4C91785BD48771C199F564A2C5225D6C223D054A858A33A` |
| `native/tests/contracts/identity.rs` | 18,359 → 19,594 B | `FDE94FB5A7F11A6E53270FA73F34058762DFA3422891AD42A3CE3AD1EB9425C3` → `ECDCFC0DC03434CCBF0F815FBA0D620509F105549D4F13B2F4EE515D971AAD60` |
| `native/tests/contracts/import_selection.rs` | 2,669 → 4,698 B | `5F5559288393E1282EAB543FE3E2D5C1723D3AAE50BC62C1E0F75BC2FA1B2848` → `3E58B3B80E773B67651BEC222E54D8812BA1E3178DB2258D23AFE1088238A542` |
| `native/tests/pairs_round/history.rs` | 5,685 → 8,575 B | `63B191CF619BCCB117A3D6A5E934A07D5D05A1EB9638C6FD4BEC5024EFDED806` → `D8CD83F30546FA9A89B05D22BA944AF40CBF7E5C1CC9EBA2C8A047E90DB45453` |

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **289** 项。
- 非豁免检查：**288** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用 `native-l0` 对锁文件的既有豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**；本批变更文件中最大为 `native/tests/contracts/identity.rs`，**19,594 B**。
- `native-l0` 同时执行同一 20,000 B 规则及格式、边界、`@state-holder` 等检查。

## native-l0 检查

- 初检：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe <scope-b41.txt>`，cwd `D:\tmp\r275-l2-runner`；退出码 **0**，**289 OK / 0 non-OK**，耗时 **1,048 ms**。
- 终检（release 构建后）：同一命令；退出码 **0**，**289 OK / 0 non-OK**，耗时 **1,055 ms**。
- 二进制：`native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：**0**；耗时：**2,088 ms**（复用缓存，cargo 报告 `Finished release profile [optimized] target(s) in 1.17s`）。
- 构建诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe`（41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）、`native-l0.exe`（见上）。本批仅改测试，二进制未重链接。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：**0**；耗时：**607,162 ms**（10 分 7.162 秒）。
- 汇总：**27** 个测试汇总行 / **27** 个套件；**passed=3,262，failed=0，ignored=0，measured=0，filtered=0，total=3,262**；命名通过行 **3,262**，命名失败行 **0**，命名 ignored 行 **0**。预期 **3,262**，实际 **3,262**。
- 重点套件：`tests\parity.rs` **2,149/0**（440.39 s）；`tests\ledger.rs` **855/0**（1.93 s）；`tests\pairs_round.rs` **18/0**（6.08 s）；其余套件合计 **240/0**。
- 测试诊断：**0 warning / 0 error / 0 panic**。

| 套件 | 状态 | 通过 | 失败 | ignored | 秒 |
| --- | --- | ---: | ---: | ---: | ---: |
| `src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 0 | 0.24 |
| `tests\combined.rs` | ok | 4 | 0 | 0 | 1.47 |
| `tests\crawl.rs` | ok | 10 | 0 | 0 | 4.69 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 0 | 7.87 |
| `tests\desktop.rs` | ok | 6 | 0 | 0 | 2.18 |
| `tests\download.rs` | ok | 96 | 0 | 0 | 17.99 |
| `tests\gallery.rs` | ok | 15 | 0 | 0 | 3.67 |
| `tests\gate.rs` | ok | 1 | 0 | 0 | 0.11 |
| `tests\latency.rs` | ok | 1 | 0 | 0 | 22.39 |
| `tests\ledger.rs` | ok | 855 | 0 | 0 | 1.93 |
| `tests\login.rs` | ok | 3 | 0 | 0 | 4.20 |
| `tests\matrix.rs` | ok | 9 | 0 | 0 | 1.27 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 0 | 1.90 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 0 | 6.08 |
| `tests\parity.rs` | ok | 2,149 | 0 | 0 | 440.39 |
| `tests\projection.rs` | ok | 4 | 0 | 0 | 1.68 |
| `tests\review.rs` | ok | 6 | 0 | 0 | 2.54 |
| `tests\review_misc.rs` | ok | 34 | 0 | 0 | 19.20 |
| `tests\scale.rs` | ok | 1 | 0 | 0 | 1.50 |
| `tests\static_formats.rs` | ok | 2 | 0 | 0 | 2.47 |
| `tests\storage.rs` | ok | 13 | 0 | 0 | 3.07 |
| `tests\storage_full.rs` | ok | 5 | 0 | 0 | 4.30 |
| `tests\storage_package.rs` | ok | 13 | 0 | 0 | 3.86 |
| `doctests:r275_lab` | ok | 0 | 0 | 0 | 0.00 |

## B41 契约测试（17/17 PASS）

| 编号 | 契约测试 | 源位置 | 结果 |
| --- | --- | --- | --- |
| B41-01 | `live_reselection_drains_all_forty_owners_once_in_one_rescan` | `native/tests/contracts/catalog.rs:461` | PASS |
| B41-02 | `weibo_quarantine_does_not_disable_deviantart_on_the_same_listener` | `native/tests/contracts/catalog/proxy_routes.rs:78` | PASS |
| B41-03 | `disabling_a_failed_proxy_prevents_retry_even_with_a_live_alternate` | `native/tests/contracts/catalog/proxy_routes.rs:107` | PASS |
| B41-04 | `a_new_catalog_artist_cannot_take_over_a_shared_pixiv_uid` | `native/tests/contracts/identity.rs:463` | PASS |
| B41-05 | `recorded_non_pixiv_pairs_spare_the_sibling_and_reopen_after_separation` | `native/tests/contracts/album_sources.rs:156` | PASS |
| B41-06 | `archived_url_forms_survive_reopening_with_their_exact_page_and_size` | `native/tests/contracts/album_sources.rs:178` | PASS |
| B41-07 | `conflicting_close_binding_cannot_replace_the_saved_preview_controls` | `native/tests/contracts/hotkeys/preview.rs:158` | PASS |
| B41-08 | `leaving_a_similarity_result_allows_page_and_detail_changes_before_network_completion` | `native/tests/contracts/foreground_catalog.rs:354` | PASS |
| B41-09 | `returning_to_the_first_page_reloads_the_similarity_target_while_catalog_is_held` | `native/tests/contracts/foreground_catalog.rs:364` | PASS |
| B41-10 | `snapshots_before_and_after_filter_commit_restore_distinct_complete_views` | `native/tests/contracts/dimensions/combined.rs:148` | PASS |
| B41-11 | `closing_an_unchanged_editor_after_external_commit_emits_no_preference_write` | `native/tests/contracts/dimensions/combined.rs:175` | PASS |
| B41-12 | `one_revoked_listener_prevents_partial_dispatch_in_either_argument_order` | `native/tests/contracts/catalog/proxy_routes.rs:128` | PASS |
| B41-13 | `reselected_d_owner_finishes_while_all_y_slots_are_still_busy` | `native/tests/contracts/catalog/admissions.rs:256` | PASS |
| B41-14 | `catalog_split_carries_only_the_chosen_credit_into_the_new_fetch_scope` | `native/tests/contracts/import_selection.rs:73` | PASS |
| B41-15 | `a_gallery_cover_matches_only_its_pixiv_sibling_and_is_not_reverified` | `native/tests/pairs_round/history.rs:138` | PASS |
| B41-16 | `a_manual_decision_during_the_missing_cover_gap_stops_automatic_reconciliation` | `native/tests/pairs_round/history.rs:172` | PASS |
| B41-17 | `a_persisted_rate_limit_spares_the_other_site_on_the_same_endpoint` | `native/tests/contracts/catalog/proxy_routes.rs:154` | PASS |

## 生产边界、缓存保护与并行变更

- `D:\tmp\r275-l2-runner\target\`：门禁前后均为 **2,115** 个文件、**634,911,180 B**，最新写入时间均为 `2026-12-27T11:02:15.4458649Z`；`targetRawEqual=true`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；门禁前后均为 **6,232** 个文件（文件数增量 0），字节数由 **3,097,078,717 B** 增至 **3,097,172,925 B**（+94,208 B），最新写入时间由 `2026-12-27T22:53:44.6341166Z` 更新为 `2026-12-27T23:18:44.8722420Z`（测试二进制重建/链接）。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`；`productionDbRawEqual=true`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- **并行工作区变更（WARNING，不计入 B41 失败）**：门禁运行期间，主工作区有 10 份非 B41 变更的 Rust 测试被并行工作流（B42 相关）修改：`native/tests/effective/{artists,dashboard,gallery,governance,mod,rulings}.rs`、`native/tests/ledger.rs`、`native/tests/notice_rules/mod.rs`、`native/tests/result_rules/mod.rs`、`native/tests/task_rules/mod.rs`；同时出现 B42 相关未跟踪文件。主工作区 `git status --short --branch` 行数由 434 变为 453。
- 上述并行变更发生在同步之后，未同步进入 runner；runner 仍与同步时的 B41 快照逐项一致（289/289，`hashMismatches=0`，门禁期间变更 0）。候选主工作区与 B41 快照的 10 项差异仅作并行事实记录，见 `candidate-hashes-comparison.json`。
- 本轮未修改任何产品代码或测试源码；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b41-20261228/`，本报告写入指定路径 `artifacts/refactor/pure-rust-parity/group-rust-b41-report.md`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b41-20261228/`：

- 脚本：`01-sync-and-size.ps1`、`02-rust-gate.ps1`、`03-verify.ps1`
- 日志：`logs/native-l0-initial.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`runner-after-gate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`boundary-verification.json`、`verification.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`

## 未解决、缺测和 WARNING

- 本轮 B41 Rust-only 门禁无失败、无缺测项；17 项 B41 契约全部通过。
- 并行 B42 工作区变更已记录为 WARNING；本轮未同步、未测试 B42 变更，B42 需另行批次门禁。
- 本轮仅提供隔离 Rust 门禁事实，不代替产品验收裁决；未验收、未提交、未发布。

PASS：B41 Rust-only 门禁通过；文件大小 289/289（超限 0），native-l0 289/289，cargo test --release 3,262/3,262（0 失败，0 ignored），B41 契约 17/17，失败项 0。
