# Group 独立 Rust 门禁事实报告（B42）

- 执行时间：2026-12-28 08:22:46–08:38:40 CST（UTC 2026-12-28T00:22:46Z–00:38:40Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `b42d18a9a7e374710a6d5246ce8efdb68fd1cdb8`（短 `b42d18a9`）加同步时未提交的 B42 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b42.txt`（18 项，SHA-256 `D12C615AD8675C4624FB1FAF80FAAB23689BA3964FED38CBEF8ACFE1C39A77E8`）；并确认 `scope-b41.txt`（289 项，SHA-256 `0CEDC5A8C9280C61F5F7F61B1C51E998D5EA1BD28AD7ECFD8E8AD9546C60FBCB`）已完整同步
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码

## 结论

**FAIL（B42 Rust-only 门禁）。**

- 文件大小门禁 **PASS**：293 个 Rust 文件全部 <= 20,000 B（超限 0，最大 19,804 B）；非豁免 295 项超限 0；声明大小不一致 0。
- `native-l0` **PASS**：初检 296/296、终检 296/296。
- `cargo build --release` **PASS**：退出 0（0 warning / 0 error / 0 panic）。
- `cargo test --release` **FAIL**：退出 101；27 个套件；**passed=3,267，failed=24，ignored=0，measured=0，filtered=0，total=3,291**；全部 24 个失败集中在 `tests\ledger.rs`（860 passed / 24 failed），其余 26 个套件通过。

## 实际范围与增量同步

- 仅按 `scope-b42.txt` 列出的 18 个 `native/` 文件增量同步；同步前先确认 `scope-b41.txt` 的 289 项已完整同步。
- 同步前 runner `native/` 共 **289** 个文件；与 B41 门禁快照 `group-rust-b41-20261228/runner-after-gate.json` 逐项比对：**289/289 SHA-256 一致**（missing=0，hashDiff=0），B41 无需补同步。
- 同步前 runner 289 个文件与 `scope-b41.txt` 清单逐项比对：missing=0、extras=0。
- 实际复制 **18** 项：**7** 项缺失新增（`b42_3.rs`、`b42_4.rs`、`ledger/reader.rs`、`ledger/surfaces.rs`、`notice_rules/b42_0.rs`、`result_rules/b42_2.rs`、`task_rules/b42_1.rs`），**11** 项哈希更新（`effective/artists.rs`、`effective/dashboard.rs`、`effective/gallery.rs`、`effective/governance.rs`、`effective/mod.rs`、`effective/rulings.rs`、`ledger.rs`、`notice_rules/mod.rs`、`result_rules/mod.rs`、`result_rules/paging.rs`、`task_rules/mod.rs`）；未改 0 项；缺失源文件 0 项。
- 同步后 runner `native/` 共 **296** 个文件（293 个 `.rs` + `Cargo.lock`、`Cargo.toml`、`sites.tsv`）；对照完整清单 `scope-b42-full.txt`（296 项，SHA-256 `53B45D93E69002512C363F44BF7C857BA5910C43763B66BF6D08F9410206DD6A`）：`missing=0`、`extras=0`、`hashMismatch=0`、`declaredMismatch=0`。
- 门禁结束后复核（`verification.json`）：runner `native/` 仍为 **296** 个文件，`missing=0`、`extras=0`、`hashMismatches=0`，与同步后快照逐项一致。

| 同步文件 | 同步类型 | 大小（前→后） | SHA-256（前→后） |
| --- | --- | ---: | --- |
| `native/tests/effective/artists.rs` | hash | 3,373 → 10,260 B | `E36697506AFB7D39E9537BACFBBB4114B91A6989867D9760F598CB2815A91F3E` → `74C2F86F46F8EC065D5AEE653C0F7270C42693F798DE99960A8CF87143EDCE39` |
| `native/tests/effective/b42_3.rs` | missing | — → 825 B | — → `6FBA12516F7FF89587EC360747AF32594D39357FA464A16E9007BF8D67B0440F` |
| `native/tests/effective/b42_4.rs` | missing | — → 8,309 B | — → `255934F9E8383B4260A336D60EBC4BCDB5C3C8EA10DD642501F0475726A82717` |
| `native/tests/effective/dashboard.rs` | hash | 3,423 → 7,792 B | `C47EC050B16CED0D04252A2AA761B8913FD533201C834CC2D5B4F65B64001A69` → `85A3D4864B0E697C39AC254E701FF101441EE3134DEE243CBF22F71CD0150183` |
| `native/tests/effective/gallery.rs` | hash | 2,397 → 10,500 B | `A20FEAC041B2E26E2A9A081655DC71AEFCD0DDCEC7D59AF1C04217C1EB80CECC` → `CE5ECF94A18572137874CD5149D0DDCABC1277119F50577515A0138A2C4B3A47` |
| `native/tests/effective/governance.rs` | hash | 1,753 → 5,835 B | `9796B80754359DA9971A4360D6B66C428D5C59C11C3EC44D5F63F956D454A452` → `080C8290C45B0DAAAACA3880269268F1E770DFEF21CB88070BD8E7983FB5AD4B` |
| `native/tests/effective/mod.rs` | hash | 5,558 → 5,646 B | `7B20C90A06C29BE57F1FCC5C1E73F7EAA157720855BD1D1E7BAEC378354EDC4B` → `31A7DC223EE574127500342524C20D0450035312BDDEE24E8B514D4FC6F8F53A` |
| `native/tests/effective/rulings.rs` | hash | 9,814 → 14,679 B | `B03F9479487E7D3D3C91B4B4A45F4709AE414414CB0F6B48B6349767EE168F8E` → `1317B89B71789EAAE68968223643D984F230D730C59FB155A8306B8C3A9DF661` |
| `native/tests/ledger/reader.rs` | missing | — → 5,765 B | — → `D43C88CF0F6EFCD43D8DD01A5F70154D357A8EDB2A07AFF845952806D17F3CC9` |
| `native/tests/ledger/surfaces.rs` | missing | — → 11,553 B | — → `9163A8A7D181F1F6BC4C1F1C5743D291D18F1F18BC1996F8FEC82567ADD5E546` |
| `native/tests/ledger.rs` | hash | 16,609 → 17,341 B | `10D864EABB7BD2E43F4134E34E9976E81F8C03E3DEADEC607E3663B3D5A701BC` → `4ED04AF53125737145DE565632F177426BF661FC44FB35A425C2A77873CBCE14` |
| `native/tests/notice_rules/b42_0.rs` | missing | — → 11,141 B | — → `4BF217068C7CFF034B39A971AF9181503335D66AF975B005D5C729093EC1E7E7` |
| `native/tests/notice_rules/mod.rs` | hash | 16,511 → 17,255 B | `0DCBF5EB916B398AA47952B57E23DF1E4AE06E647620079276B7BD3FDA43F8CF` → `633D05402FA1FA979527A074897E42B2FC8385880D11CD9354CA3C08598435B0` |
| `native/tests/result_rules/b42_2.rs` | missing | — → 11,356 B | — → `89BB5D6AA0BE1795C84EBB60BAE3ECF333C5AC941113756D831150FE0A13B368` |
| `native/tests/result_rules/mod.rs` | hash | 14,022 → 14,345 B | `51C30733C305C99D5F182FCC6547ED9A657136599031BAFD95C7E7AC7ABFDE7A` → `E66DB711568DF1A3C1EEF51AEA1FFCE02B8B5E4DB66FC870EB23DA216B1B69EA` |
| `native/tests/result_rules/paging.rs` | hash | 2,186 → 5,341 B | `827FCD9C6FDCF8F1F11377A2AC6B365F15C42F929449D22832E962F81FB55FDD` → `2C4AD62AA68F80F2F7C551CFF2677FE697F51BD0DEAE6767812D81A4AB39EA1A` |
| `native/tests/task_rules/b42_1.rs` | missing | — → 12,900 B | — → `BF1780EA05C6366B5AA32BEF4A49A8F4B370F5B2CCB999AE9CBA2E103E142E6D` |
| `native/tests/task_rules/mod.rs` | hash | 9,149 → 9,284 B | `2593456CFDCD4D610D21FC4A9CBD731D2D4EA930300D658391980D0E3E44B7A5` → `4AD5AF472291623DD8F20CBF0C85F05788BA01BD1FF7B193407D6E20D4094927` |

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：runner `native/` 全部 **296** 个文件。
- Rust 文件：**293** 个；超限 **0** 个；最大 Rust 文件 `native/tests/download.rs`，**19,804 B**（声明 19,804 B）。
- 非豁免文件：**295** 个；超限 **0** 个；豁免 1 项 `native/Cargo.lock`（104,558 B，沿用 `native-l0` 对锁文件的既有豁免）。
- 声明大小不一致：**0** 项。
- 本轮 B42 变更的 18 个文件中最大为 `native/tests/ledger.rs`，**17,341 B**。
- 详见 `native-size.json`；`native-l0` 同时执行同一 20,000 B 规则。

## native-l0

- 初检：`native-l0.exe scope-b42-full.txt`，cwd `D:\tmp\r275-l2-runner`，退出 **0**，耗时 1,064 ms；stdout 296 行，**296 OK / 0 non-OK**；stderr 0 B。
- 终检（release 构建后）：退出 **0**，耗时 1,054 ms；stdout 296 行，**296 OK / 0 non-OK**；stderr 0 B。
- `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`，mtime `2026-12-27T09:32:18.9885656Z`（本轮未重链接）。

## Rust release 构建

- 命令：`cargo build --release --locked`；工作目录：`D:\tmp\r275-l2-runner\native`；退出 **0**；耗时 **2,089 ms**。
- 诊断：**0 warning / 0 error / 0 panic**（`rust-build-diagnostics.json`）。
- 产物：
  - `r275-lab.exe`：41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`，mtime `2026-12-27T09:54:01.4716310Z`。
  - `native-l0.exe`：1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`，mtime `2026-12-27T09:32:18.9885656Z`。
- 本轮仅改测试，二进制未重链接。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --no-fail-fast -- --nocapture`；工作目录：`D:\tmp\r275-l2-runner\native`。
- 退出码：**101**；耗时：**539,201 ms**（8 分 59.201 秒）。
- 汇总：**27** 个测试套件；**passed=3,267，failed=24，ignored=0，measured=0，filtered=0，total=3,291**；命名通过行 3,267，命名失败行 24，命名 ignored 行 0。
- 诊断：0 warning / 23 error 行 / 24 panic 块（其中 `effective::gallery::completed_preview_and_formal_save_share_bytes_without_a_second_request` 为纯断言失败，无 `Error:` 行）。
- 失败分布：**24 个失败全部位于 `tests\ledger.rs`**（860 passed / 24 failed / 0 ignored，16.39 s）；其余 26 个套件全部 `ok`（含 3 个 0 用例单元测试套件与 1 个 0 用例 Doc-tests 套件）。

| 套件 | 状态 | 通过 | 失败 | ignored | 秒 |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 0 | 0.23 |
| `tests\combined.rs` | ok | 4 | 0 | 0 | 1.45 |
| `tests\crawl.rs` | ok | 10 | 0 | 0 | 4.58 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 0 | 7.49 |
| `tests\desktop.rs` | ok | 6 | 0 | 0 | 2.05 |
| `tests\download.rs` | ok | 96 | 0 | 0 | 17.48 |
| `tests\gallery.rs` | ok | 15 | 0 | 0 | 4.44 |
| `tests\gate.rs` | ok | 1 | 0 | 0 | 0.12 |
| `tests\latency.rs` | ok | 1 | 0 | 0 | 19.71 |
| `tests\ledger.rs` | FAILED | 860 | 24 | 0 | 16.39 |
| `tests\login.rs` | ok | 3 | 0 | 0 | 3.39 |
| `tests\matrix.rs` | ok | 9 | 0 | 0 | 0.97 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 0 | 1.49 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 0 | 5.67 |
| `tests\parity.rs` | ok | 2,149 | 0 | 0 | 395.09 |
| `tests\projection.rs` | ok | 4 | 0 | 0 | 1.67 |
| `tests\review.rs` | ok | 6 | 0 | 0 | 3.82 |
| `tests\review_misc.rs` | ok | 34 | 0 | 0 | 20.64 |
| `tests\scale.rs` | ok | 1 | 0 | 0 | 1.67 |
| `tests\static_formats.rs` | ok | 2 | 0 | 0 | 2.50 |
| `tests\storage.rs` | ok | 13 | 0 | 0 | 2.70 |
| `tests\storage_full.rs` | ok | 5 | 0 | 0 | 4.24 |
| `tests\storage_package.rs` | ok | 13 | 0 | 0 | 3.88 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0.00 |

## 24 个失败用例与错误信息（均在 `tests\ledger.rs`）

1. `effective::gallery::missing_original_list_has_an_empty_selection_and_a_real_placeholder` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 无本地原图"`
2. `effective::gallery::completed_preview_and_formal_save_share_bytes_without_a_second_request` — 位置 `tests\effective\gallery.rs:190:9` — 错误：`` assertion `left == right` failed |   left: 0 |  right: 1 ``
3. `effective::gallery::reader_reopens_near_last_work_without_reselecting_an_artist` — 位置 `tests\ledger\reader.rs:11:9` — 错误：`["geometry"] expected page=3/4 count=40 first=81  in peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0`
4. `effective::rulings::lat_m04_04` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "意外显示 hidden_field"`
5. `notice_rules::joined_away` — 位置 `tests\notice_rules\b42_0.rs:201:5` — 错误：`assertion failed: before.as_array().unwrap().iter().any(|c| c["code"] == "A01")`
6. `result_rules::paging::groups_expand_independently_and_fold_after_page_return` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
7. `result_rules::paging::last_page_disappears_when_only_twenty_owners_qualify` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
8. `result_rules::paging::restart_resets_the_result_page_and_does_not_add_nonparticipants` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
9. `retained_order` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 Y 41"`
10. `surfaces::embedded_notices_have_no_extra_close_or_read_controls` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
11. `surfaces::empty_history_cannot_expand_or_borrow_another_artist` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 更早抓取历史 · 暂无记录"`
12. `surfaces::excluding_an_announced_owner_removes_the_notice_without_backfill` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
13. `surfaces::leaving_results_discards_a_previously_visible_notice` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
14. `surfaces::narrow_metrics_are_vertical_and_clicks_leave_the_selected_source_intact` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
15. `surfaces::offscreen_arrivals_stay_silent_after_filter_changes_and_view_switches` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
16. `surfaces::ordinary_chinese_name_matches_full_pinyin_and_initials_without_aliases` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 小明"`
17. `surfaces::priority_editor_exposes_explicit_save_and_cancel_without_writing_on_open` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 来源优先级"`
18. `surfaces::reopening_starts_on_ports_without_global_tabs` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 端口监控"`
19. `surfaces::returning_to_results_never_backfills_offscreen_arrivals` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
20. `surfaces::source_count_tracks_or_selection_and_last_removal_restores_all` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
21. `surfaces::search_intersects_sources_and_clear_preserves_the_selected_site` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
22. `surfaces::successful_notice_click_removes_only_the_addressed_owner` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`
23. `surfaces::task_groups_are_exclusive_and_can_all_close` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 最近一轮抓取成果"`
24. `surfaces::visible_arrival_expires_without_removing_the_artist` — 位置 `tests\desktop_fixture\mod.rs:12:5` — 错误：`Error: "没有可见控件 抓取成果"`

## 生产边界、缓存保护与并行变更

- `D:\tmp\r275-l2-runner\target\`：门禁前后均为 **2,115** 个文件、**634,911,180 B**，最新写入时间均为 `2026-12-27T11:02:15.4458649Z`；`targetRawEqual=true`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；文件数 **6,232 → 6,234**（+2），字节数 **3,097,172,925 → 3,111,680,226 B**（+14,507,301 B），最新写入时间 `2026-12-27T23:18:44.8722420Z` → `2026-12-28T00:23:55.6489975Z`（测试二进制重建/链接）。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`；`productionDbRawEqual=true`，未修改。
- 主工作区 `native/` git 状态：门禁前后完全一致（27 行：21 项已修改 + 6 项未跟踪，均为 B42 既有工作区状态）；`nativeStatusEqual=true`。Group 未修改任何产品/测试源码。
- **3001 端口并发变化（WARNING，不计入 Rust 门禁失败）**：门禁前 3001 端口监听数 **0**，门禁后 **1**；监听 `127.0.0.1:3001`，进程 `node.exe` PID **38088**，命令行 `"C:\Program Files\nodejs\node.exe" src\server\main.js --desktop --await-assets`，进程创建时间 `2026-12-28 08:22:54 CST`（UTC `2026-12-28T00:22:54.806Z`）。该进程不是 Group 启动、停止或重启的（Group 脚本只读取端口状态），已记录为 WARNING，未干扰该进程。
- 主工作区存在非 `native/` 的未提交改动（`artifacts/`、`docs/` 等），Group 未触碰；仅同步 B42 scope 内文件到隔离目录。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b42-20261228/`：

- 脚本：`01-sync-and-size.ps1`、`02-rust-gate.ps1`、`03-parse-results.ps1`、`04-verify.ps1`（修正 JSON 数组展开并将 3001 端口并发变化记为 WARNING 后重跑，退出 0）
- 日志：`logs/native-l0-initial.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`cache-before-gate.json`、`candidate-hashes-before.json`、`runner-before.json`、`runner-after.json`、`sync.json`、`sync-verification.json`、`native-size.json`、`verification.json`、`scope-b42-full.txt`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`

## 未解决、缺测和 WARNING

- **FAIL**：`cargo test --release` 退出 101，`tests\ledger.rs` 24 个失败（详见上表）；本轮 Rust 门禁不通过。
- 其余 Rust 门禁项（文件大小、`native-l0`、`cargo build --release`、范围同步与缓存/生产库边界）均通过。
- **WARNING**：门禁期间 3001 端口出现并发 `node.exe`（PID 38088，`src\server\main.js --desktop --await-assets`），非 Group 启动，未停止或重启；不影响本轮 Rust 测试结果，但需主控知悉。
- 本轮仅提供隔离 Rust 门禁事实；24 个失败用例的根因定位、测试设计/产品整改与最终验收裁决交 Astra/主控。未运行任何 Node 测试；未修改产品源码或测试源码；未提交、未发布。

FAIL：B42 Rust-only 门禁未通过；Rust 文件大小 293/293（超限 0），native-l0 296/296，cargo build --release exit 0，cargo test --release 3,267/3,291（24 失败，全部在 tests\ledger.rs），失败项 24。
