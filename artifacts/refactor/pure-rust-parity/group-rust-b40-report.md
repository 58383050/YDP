# Group 独立 Rust 门禁事实报告（B40 修复后复跑）

- 执行时间：2026-12-28 06:52:36–07:03:31 CST（UTC 2026-12-27T22:52:36Z–23:03:31Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `4b6ec1856163efffe9863aaad0e8418dca7c3f85`（短 `4b6ec185`）加当前未提交 B40 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b40.txt`（289 项，SHA-256 `D86E29B3A0B6084C725153E57EDA406FE9E83903B5F61062E739C371FA3BE4AF`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建
- 修复前 FAIL 报告已保留副本：`artifacts/refactor/pure-rust-parity/group-rust-b40-rerun-20261228/prior-group-rust-b40-report.md`

## 结论

**PASS（B40 Rust-only 门禁）。** 文件大小门禁 289/289（超限 0）；`native-l0` 初检与终检均为 **289/289 PASS**；Rust release 构建退出 0（0 warning / 0 error）；全量 `cargo test --release` 退出 **0**，**3,245/3,245 通过，0 失败，0 ignored**。B40 新增 15 个契约测试 **15/15 PASS**，修复前唯一失败的 B40-12 本轮通过。

## 实际范围与增量同步

- 仅按 `scope-b40.txt` 列出的 289 个 `native/` 文件同步；未清空或重建 runner，未触碰 `target/`。
- 同步前主工作区与 runner 有 **1** 项哈希差异：`native/tests/contracts/foreground_catalog.rs`（B40-12 测试时序修正）。
- 实际复制 **1** 项，未改 **288** 项，缺失源文件 **0** 项；同步后 runner `native/` 共 **289** 个文件，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`。
- 门禁结束后再次复核：runner `native/` 仍为 **289** 个文件，`missing=0`、`extras=0`、`hashMismatches=0`，测试期间文件变更 **0**。
- 主工作区 289 个候选源文件门禁前后 SHA-256 对比：`checked=289`，`changed=0`。

| 同步文件 | 大小（前→后） | SHA-256（前→后） |
| --- | ---: | --- |
| `native/tests/contracts/foreground_catalog.rs` | 12,225 → 12,232 B | `CAEF9F20D60E31B3FF4DD25D60F470D9A80456ED8D2478D7F5B11E45776E4A4F` → `86519CB25DAB7FAFE59C74083397E946B99C2A2162CE9080C76F5C202444379D` |

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **289** 项。
- 非豁免检查：**288** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用 `native-l0` 对锁文件的既有豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**；本批变更文件 `foreground_catalog.rs` 为 **12,232 B**。
- `native-l0` 同时执行同一 20,000 B 规则及格式、边界、`@state-holder` 等检查。

## native-l0 检查

- 初检：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe <scope-b40.txt>`，cwd `D:\tmp\r275-l2-runner`；退出码 **0**，**289 OK / 0 non-OK**，耗时 **163 ms**。
- 终检（release 构建后）：同一命令；退出码 **0**，**289 OK / 0 non-OK**，耗时 **162 ms**。
- 二进制：`native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：**0**；耗时：**1,123 ms**（复用缓存，`Finished release profile [optimized] target(s) in 1.03s`）。
- 构建诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe`（41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）、`native-l0.exe`（见上）。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
- 工作目录：`D:\tmp\r275-l2-runner`
- 退出码：**0**；耗时：**542,726 ms**（9 分 2.726 秒）。
- 汇总：**27** 个测试汇总行 / **27** 个套件；**passed=3,245，failed=0，ignored=0，measured=0，filtered=0，total=3,245**；命名通过行 **3,245**，命名失败行 **0**，命名 ignored 行 **0**。
- 重点套件：`tests\parity.rs` **2,134/0**（404.65 s）；`tests\ledger.rs` **855/0**（0.87 s）；其余套件合计 **256/0**。
- 测试诊断：**0 warning / 0 error / 0 panic**。

| 套件 | 状态 | 通过 | 失败 | 秒 |
| --- | --- | ---: | ---: | ---: |
| `src\lib.rs` | ok | 0 | 0 | 0.00 |
| `src\bin\native-l0.rs` | ok | 0 | 0 | 0.00 |
| `src\main.rs` | ok | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 0.21 |
| `tests\combined.rs` | ok | 4 | 0 | 1.42 |
| `tests\crawl.rs` | ok | 10 | 0 | 4.48 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 7.24 |
| `tests\desktop.rs` | ok | 6 | 0 | 1.51 |
| `tests\download.rs` | ok | 96 | 0 | 13.12 |
| `tests\gallery.rs` | ok | 15 | 0 | 3.22 |
| `tests\gate.rs` | ok | 1 | 0 | 0.11 |
| `tests\latency.rs` | ok | 1 | 0 | 18.93 |
| `tests\ledger.rs` | ok | 855 | 0 | 0.87 |
| `tests\login.rs` | ok | 3 | 0 | 3.39 |
| `tests\matrix.rs` | ok | 9 | 0 | 0.95 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 1.42 |
| `tests\pairs_round.rs` | ok | 16 | 0 | 5.41 |
| `tests\parity.rs` | ok | 2,134 | 0 | 404.65 |
| `tests\projection.rs` | ok | 4 | 0 | 1.63 |
| `tests\review.rs` | ok | 6 | 0 | 2.31 |
| `tests\review_misc.rs` | ok | 34 | 0 | 18.20 |
| `tests\scale.rs` | ok | 1 | 0 | 1.43 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2.46 |
| `tests\storage.rs` | ok | 13 | 0 | 3.15 |
| `tests\storage_full.rs` | ok | 5 | 0 | 3.81 |
| `tests\storage_package.rs` | ok | 13 | 0 | 3.60 |
| `doctests:r275_lab` | ok | 0 | 0 | 0.00 |

## B40 契约测试

- `astra-b40/contracts.csv` 共 **15** 行、15 个唯一测试名；本轮 **15/15 PASS**，缺失 **0**，失败 **0**。
- 修复前失败的 B40-12 `contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor` 本轮输出 `... ok`。

| ID | 契约测试（完整名见 `rust-results.json`） | 结果 |
| --- | --- | --- |
| B40-01 | `contracts::album_sources::unresolved_short_links_and_site_aliases_do_not_absorb_album_pages` | PASS |
| B40-02 | `contracts::album_sources::a_status_without_a_photo_number_does_not_choose_a_sibling` | PASS |
| B40-03 | `contracts::catalog::live_selection_claims_the_first_released_slot_in_the_same_rescan` | PASS |
| B40-04 | `contracts::catalog::origin_errors_leave_the_next_catalog_owner_eligible_on_the_same_route` | PASS |
| B40-05 | `contracts::catalog::a_rate_limited_route_defers_even_a_newly_selected_peer_across_reopen` | PASS |
| B40-06 | `contracts::catalog::proxy_routes::repeated_proxy_tunnel_failures_cool_only_the_faulting_listener` | PASS |
| B40-07 | `contracts::catalog::proxy_routes::a_live_listener_cannot_replace_a_disabled_unbound_or_reserved_route` | PASS |
| B40-08 | `contracts::dimensions::combined::rejected_filter_write_never_publishes_half_a_settings_change` | PASS |
| B40-09 | `contracts::dimensions::combined::closed_drawer_receives_the_new_list_and_axis_without_an_explicit_refresh` | PASS |
| B40-10 | `contracts::dimensions::combined::cancelling_a_stale_two_field_draft_keeps_both_external_values` | PASS |
| B40-11 | `contracts::foreground_catalog::similarity_jumps_stay_interactive_while_the_catalog_is_waiting` | PASS |
| B40-12 | `contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor` | PASS |
| B40-13 | `contracts::foreground_catalog::cancelling_a_marker_prompt_during_rescan_restores_page_navigation` | PASS |
| B40-14 | `contracts::identity::two_same_name_credits_keep_distinct_owners_and_the_manual_catalog_account` | PASS |
| B40-15 | `contracts::identity::reviewing_a_new_persons_pixiv_candidates_never_confirms_a_competing_uid` | PASS |

## 生产边界与缓存保护

- `D:\tmp\r275-l2-runner\target\`：门禁前后均为 **2,115** 个文件、**634,911,180 B**，最新写入时间均为 `2026-12-27T11:02:15.4458649Z`；`targetRawEqual=true`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；门禁前后均为 **6,232** 个文件、**3,097,078,717 B**（文件数/字节增量均为 0），最新写入时间由 `2026-12-27T22:35:43.5537354Z` 更新为 `2026-12-27T22:53:44.6341166Z`（测试二进制重建/链接）。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`；`productionDbRawEqual=true`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后（报告写入前）均为 **433** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码或测试源码；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b40-rerun-20261228/`，本报告写入指定路径 `artifacts/refactor/pure-rust-parity/group-rust-b40-report.md`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b40-rerun-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-before.json`、`runner-after.json`、`runner-after-gate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`git-status-comparison.json`、`boundary-verification.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`
- 历史副本：`prior-group-rust-b40-report.md`（修复前 FAIL 报告，12,680 B）

## 未解决、缺测和 WARNING

- 本轮 B40 Rust-only 门禁无新增失败、无缺测项；B40-12 修复后已通过，上一轮 FAIL 已消除。
- Astra B40 报告中原有未闭合项与 WARNING 保留：自动署名拆分、真实换节点与登录治理、历史自动对页、偏好包回执、跨站唤醒、实机性能等仍未由本轮 Rust 门禁证明；原速率差异及实机 WARNING 保留。本轮仅提供隔离 Rust 门禁事实，不代替产品验收裁决。
- 未验收、未提交、未发布。

## 下一步

- 主控依据本轮 PASS 证据更新当前台账并决定是否提交 B40；Astra 继续处理已登记的语义覆盖与实机 WARNING，Group 未改动产品代码或测试源码。

PASS：B40 Rust-only 门禁通过；文件大小 289/289（超限 0），native-l0 289/289，cargo test --release 3,245/3,245（0 失败，0 ignored），B40 新增契约 15/15。
