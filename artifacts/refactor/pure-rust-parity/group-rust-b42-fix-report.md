# Group 独立 Rust 门禁事实报告（B42-fix）

- 执行时间：2026-12-28 08:58:02 CST 至 2026-12-28 09:14:36 CST（UTC 2026-12-28T00:58:02.4477476Z 至 2026-12-28T01:14:36.5062909Z；收口验证 2026-12-28 09:16:30 CST）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `b42d18a9a7e374710a6d5246ce8efdb68fd1cdb8`（短 `b42d18a9`）加同步时未提交的 B42-fix 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b42-fix.txt`（44 项，SHA-256 `80B9E2EC904432A618EB2FB889A02222E8F1C6245BE79062CF266AE77A36582D`）
- 完整清单（native-l0 用）：`artifacts/refactor/pure-rust-parity/b42-fix/package.txt`（298 项，SHA-256 `8A69BEB5F70911DEF20B9D9B23BF3A39481BBC09BF27F6A72914F8571C27CBA7`；已原样复制到 `scope-b42-fix-full.txt`，哈希 `8A69BEB5F70911DEF20B9D9B23BF3A39481BBC09BF27F6A72914F8571C27CBA7`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布

## 结论

**FAIL（B42-fix Rust-only 门禁）**

- 文件大小门禁 **PASS**：295 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,804 B）；非豁免 297 项超限 0；声明大小不一致 0。
- `native-l0` **PASS**：初检 298/298（exit 0），终检 298/298（exit 0）。
- `cargo build --release` **PASS**：exit 0，69.7 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，120.1 s；首败即停于 `tests\desktop.rs`（完成 8 个套件，passed=28，failed=1）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，763.4 s；27 个套件；**passed=3,259，failed=32，ignored=0，measured=0，filtered=0，total=3,291**。
- 失败套件：`tests\desktop.rs`（5 passed / 1 failed）与 `tests\parity.rs`（2,118 passed / 31 failed）；其余 25 个套件全部通过。
- 与 B42 原门禁对比：原 24 个 `tests\ledger.rs` 失败已全部通过（`tests\ledger.rs` 884/884）；本轮新出现 32 个失败（desktop 1 + parity 31），总用例数仍为 3,291。

## 范围与增量同步

- 仅按 `scope-b42-fix.txt` 的 44 项同步；源文件大小与清单声明全部一致（不一致 0，缺失源文件 0）。
- 实际复制 **44** 项：**2** 项新增缺失（`native/src/gallery/manage/library.rs`、`native/src/gallery/manage/results.rs`），**42** 项哈希更新；未变 0 项。
- 同步后 runner `native/` 共 **298** 个文件，对照完整清单 298 项：missing=0、extras=0、hashMismatch=0、declaredMismatch=0。

| 同步文件 | 同步类型 | 大小（前→后，B） | SHA-256（后） |
| --- | --- | ---: | --- |
| `native/Cargo.lock` | hash | 104,558 → 104,760 | `1EE80E5A9D6B83962238FB45E4930EA68045AA2A0F6D998128368F0438E6A901` |
| `native/Cargo.toml` | hash | 1,581 → 1,659 | `667C1CC6790287301FC57D1BE4AB890BF86E19AB4D37BCC76D800E3EAF887881` |
| `native/src/catalog.rs` | hash | 4,716 → 4,892 | `7BE0280F41A8EF3BED842221C43911B499632953B1E7EDBE5DB5A981028C496F` |
| `native/src/download.rs` | hash | 8,453 → 8,600 | `7F5C394610AD15A2C0F07484586DE5EB83432E1E041F8EDDC8BCC5035F125BEF` |
| `native/src/download/queue.rs` | hash | 17,081 → 17,152 | `5C0AB23F87637EBA240BE810456640A64A9323CEFDBD26E7C27E92E62DD621B8` |
| `native/src/download/transfer.rs` | hash | 6,026 → 7,086 | `7E816CD607F5BC5F12957C1FDC676657D803C0AC7AA8C66311E9EE4D1C413072` |
| `native/src/gallery.rs` | hash | 19,006 → 19,325 | `E9B5EABBE2829A1710A9C25919C2BD3D5F4A25195712008FDBDC104AD737F9B8` |
| `native/src/gallery/manage.rs` | hash | 15,311 → 17,267 | `84726CFDAABD5A1750A735CAB612ADAF12CECF253FF67118501DD7B5234E01A9` |
| `native/src/gallery/manage/artists.rs` | hash | 16,606 → 17,534 | `E5DE986FF9BDAE75FF40FE437A7F8F8AC00A68B830C8925A94EDEB3E5824652A` |
| `native/src/gallery/manage/catalog.rs` | hash | 2,889 → 4,149 | `5BE36E7E30507A85A4C2EB899FE0728DBCB697765EA3D9E1224F23071B32863E` |
| `native/src/gallery/manage/drawer.rs` | hash | 12,028 → 12,336 | `20ED9039255F4B8E7601A0724D9C59930577D00E108CE56DCE623A869A62A231` |
| `native/src/gallery/manage/library.rs` | missing | — → 5,764 | `68DDF0E07B6757CF25676AEF43E05996C3FA9A17A1CDFA2C8E37987C1D57FDB8` |
| `native/src/gallery/manage/results.rs` | missing | — → 10,029 | `C2D2FC5BCBFDB2C9A3BF9833990B5F8DCD9172C55BB8944B416718EE86B0C83E` |
| `native/src/gallery/manage/settings.rs` | hash | 8,080 → 8,338 | `6CDBF61429285B769C10DE524EEFF4D98318AD0EE4094051F699B6EE93501EA2` |
| `native/src/gallery/replay.rs` | hash | 14,009 → 14,516 | `4C10AF54255779BFCD0C2850587017FD257069991661799C1E4DCA909DCDEB87` |
| `native/src/interaction.rs` | hash | 11,181 → 11,765 | `F7E9E6E650B544057FFDD2EAF890BE75AA4683757A13D222627684F90AAFD8AA` |
| `native/src/interaction/hd.rs` | hash | 6,611 → 6,768 | `B5D60CED0BDAC070FB51B93CD033568B05F57601D7A9D50FCCB9A0195EA56F61` |
| `native/src/runtime.rs` | hash | 3,075 → 3,173 | `88F60D21E6167C46E0C35F9943011F7D58EA8E2DE3487FA92BEF9F23E8D82BE0` |
| `native/src/sample.rs` | hash | 14,479 → 15,089 | `30DF4489CAB19F5E0E28EAD92648ED608CEAC33BD55300A3E690609C0D6F5ED1` |
| `native/tests/combined.rs` | hash | 8,074 → 8,118 | `A5E31BEB6CE7C9B426541C9E80E504E5950156433B6A2E025C05AE6886C630AD` |
| `native/tests/contracts/catalog.rs` | hash | 18,970 → 18,992 | `5178A0E1E5526051EF5094185C81AE873928C78D234542722F504C265D9E74A4` |
| `native/tests/contracts/catalog/observation.rs` | hash | 8,071 → 8,093 | `887AA748EE39E41A9241BDB55A3DA3445494C97C8687774DE8EB3E5443778EE1` |
| `native/tests/contracts/catalog/paged_history.rs` | hash | 4,183 → 4,205 | `516B840C7AD4989DAC2804FA5674F948599779005F75A7D8787EFF20613308D9` |
| `native/tests/contracts/catalog/participants.rs` | hash | 11,195 → 11,233 | `38143B3EE65B5D8E360F57DA54648E577724C00F43EC53D9F7E7FD7BCC58BC2A` |
| `native/tests/contracts/columns.rs` | hash | 4,766 → 4,788 | `5EEFB77862C654AD5D5B29C15E366AEBE2ACEFE85CA21A20FED271EE20145943` |
| `native/tests/contracts/foreground_catalog.rs` | hash | 13,166 → 13,644 | `599AEC03DC624E9D48DC2F90C236387692DA9221C7793E5E544F79D8F93A252B` |
| `native/tests/contracts/inventory.rs` | hash | 7,790 → 7,944 | `CAF1996A67D09B6CC0A74957E64F6391227737EF0C993FB7B1496625468C13F4` |
| `native/tests/contracts/inventory/archives.rs` | hash | 4,733 → 4,755 | `468295913213DC0E5CCA09B6ED2ACAB8E27EBC27C33ABB5125A028BE76808ADD` |
| `native/tests/contracts/inventory/controls.rs` | hash | 9,132 → 9,286 | `7E05EBCD668561C950DAD477DC19BB5DEE5FCB6DC5CC4A02ED53FEE031EB99BA` |
| `native/tests/contracts/inventory/dashboard.rs` | hash | 7,429 → 7,825 | `FCF54AD6E92422AFEE47CDAA6F82008914C64764D7DA42607333FF0E0FA948F1` |
| `native/tests/contracts/inventory/inspection.rs` | hash | 4,766 → 4,788 | `A6FA89A583EE91B8378EB763C70C5AF7B62CA52ADC4AF2B3FBEAFDBA74044961` |
| `native/tests/contracts/inventory/preferences.rs` | hash | 5,626 → 5,648 | `DE640EF9CCAD39A81280013687100E9512A158BF78BF7022B2C1598BFAF854FC` |
| `native/tests/contracts/inventory/selected_task.rs` | hash | 9,116 → 9,158 | `BA973351889CD9CC646DEC3148BB8F726D448F34B2B768BBEA2B000AA5D72D5F` |
| `native/tests/contracts/inventory/separation.rs` | hash | 9,502 → 9,524 | `F4213259F2329CFAD22D3E647E957181B607321E75B8ACD439C692FF775EF642` |
| `native/tests/contracts/inventory/surface_boundaries.rs` | hash | 8,282 → 8,612 | `22F024BC6D35DBDD8E20ACB8176E3EACB96CCE219842D58C1F1CB28A60DE52B1` |
| `native/tests/contracts/inventory/task_history.rs` | hash | 6,126 → 6,170 | `FBE58BDA7DCA133D3C3585BA18C3A71D2B71DFAFC301AC14A352E01FC067712E` |
| `native/tests/contracts/inventory/toolbar.rs` | hash | 3,601 → 3,755 | `816BF0A858CE7C6505C398C11CE50B6C45AB0FA20CA74807ABEBFB69D9A2B64A` |
| `native/tests/contracts/issue_boundaries.rs` | hash | 6,139 → 6,183 | `97751DDBAE20666EFE8BE9AC140EEEADEED33B4C251D214567F63943D3D83A43` |
| `native/tests/effective/gallery.rs` | hash | 10,500 → 10,659 | `1683CB8D69488DC0DAADDE6D4145DC5F7207E6D355C0EB4928C3B36DFEB9E155` |
| `native/tests/ledger/reader.rs` | hash | 5,765 → 5,840 | `057211E1B87BD0DD4F191651A6F85AC0343F3A615D58FE57CC496B949ECFD9CE` |
| `native/tests/ledger/surfaces.rs` | hash | 11,553 → 11,575 | `4E694FE1006EA0F915000791A65B1C10D865087F62B0C81EA97A94824A1A7579` |
| `native/tests/notice_rules/b42_0.rs` | hash | 11,141 → 11,402 | `36113800E7781E7051F1E1E6BF83B40981EF5B4E0F07E05A5DEF629FD517602C` |
| `native/tests/result_rules/b42_2.rs` | hash | 11,356 → 11,378 | `9A6068B8FFFBBC6E71239DD00AB9FB13BE192AC33CA38634B139F77F849F9AFB` |
| `native/tests/task_rules/b42_1.rs` | hash | 12,900 → 12,922 | `6EC0A8C3C8C6505AA2EBCF003F98B129F2F5149095A11626526E4D5C82873C22` |

## 文件大小检查

- 检查对象：`D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件 **295** 个；阈值 20,000 B；超限 **0** 个。
- 最大 Rust 文件：`native/tests/download.rs` **19,804 B**（上限 20,000 B）。
- 非豁免文件（排除既有豁免 `native/Cargo.lock`）**297** 个，超限 **0** 个，最大 `native/tests/download.rs` 19,804 B。
- 与完整清单声明大小不一致 **0** 项。

| 排名 | 文件 | 大小（B） | 声明（B） |
| ---: | --- | ---: | ---: |
| 1 | `native/tests/download.rs` | 19,804 | 19,804 |
| 2 | `native/tests/contracts/identity.rs` | 19,594 | 19,594 |
| 3 | `native/src/gallery.rs` | 19,325 | 19,325 |
| 4 | `native/tests/crawl_catalog.rs` | 19,138 | 19,138 |
| 5 | `native/tests/contracts/catalog.rs` | 18,992 | 18,992 |
| 6 | `native/tests/storage_package.rs` | 18,495 | 18,495 |
| 7 | `native/src/crawl/feeds.rs` | 18,003 | 18,003 |
| 8 | `native/src/gallery/navigation.rs` | 17,860 | 17,860 |
| 9 | `native/src/gallery/manage/artists.rs` | 17,534 | 17,534 |
| 10 | `native/tests/ledger.rs` | 17,341 | 17,341 |

## native-l0 与 release 构建

- `native-l0` 初检（构建前，复用既有 `native-l0.exe`，大小 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）：exit 0，298/298 行 OK，非 OK 0 行，耗时 1.06 s。
- `cargo build --release`：exit 0，耗时 69.7 s；0 warning / 0 error / 0 panic。构建日志显示编译 `pinyin v0.11.0` 与 `r275-lab v0.1.0`。
- `native-l0` 终检（构建后新二进制，大小 1,549,824 B，SHA-256 `DA72AFB9FD9A440EAB46B68EFEED604A75D4CC903F91D5054700307C0C80892E`）：exit 0，298/298 行 OK，非 OK 0 行，耗时 1.60 s。
- 产物 `r275-lab.exe`：42,246,656 B，SHA-256 `301FF16E63B169E2629568949DE74A3EC71600ABE5066E110DD13E449288A0B2`，mtime `2026-12-28T00:59:49.7439501Z`。
- 产物 `native-l0.exe`：1,549,824 B，SHA-256 `DA72AFB9FD9A440EAB46B68EFEED604A75D4CC903F91D5054700307C0C80892E`，mtime `2026-12-28T00:59:20.1537348Z`。

## 测试结果

- 主命令 `cargo test --release`：exit 101，耗时 120.1 s；完成 8 个套件，passed=28，failed=1，ignored=0，total=29；在 `tests\desktop.rs` 失败后 cargo 停止。
- 补充完整命令 `cargo test --release --no-fail-fast`：exit 101，耗时 763.4 s；27 个套件，**passed=3,259，failed=32，ignored=0，measured=0，filtered=0，total=3,291**；具名通过行 3,259、失败行 32、panic 块 32、未匹配 panic 块 0。

### 套件明细（`--no-fail-fast`）

| 套件 | 状态 | passed | failed | ignored | 耗时（s） |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0.00 |
| `tests\authorization.rs` | ok | 3 | 0 | 0 | 0.28 |
| `tests\combined.rs` | ok | 4 | 0 | 0 | 1.77 |
| `tests\crawl.rs` | ok | 10 | 0 | 0 | 5.50 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 0 | 8.54 |
| `tests\desktop.rs` | FAILED | 5 | 1 | 0 | 2.09 |
| `tests\download.rs` | ok | 96 | 0 | 0 | 24.23 |
| `tests\gallery.rs` | ok | 15 | 0 | 0 | 5.30 |
| `tests\gate.rs` | ok | 1 | 0 | 0 | 0.15 |
| `tests\latency.rs` | ok | 1 | 0 | 0 | 24.97 |
| `tests\ledger.rs` | ok | 884 | 0 | 0 | 23.44 |
| `tests\login.rs` | ok | 3 | 0 | 0 | 4.24 |
| `tests\matrix.rs` | ok | 9 | 0 | 0 | 1.19 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 0 | 1.71 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 0 | 7.01 |
| `tests\parity.rs` | FAILED | 2,118 | 31 | 0 | 581.83 |
| `tests\projection.rs` | ok | 4 | 0 | 0 | 2.12 |
| `tests\review.rs` | ok | 6 | 0 | 0 | 2.70 |
| `tests\review_misc.rs` | ok | 34 | 0 | 0 | 21.10 |
| `tests\scale.rs` | ok | 1 | 0 | 0 | 1.43 |
| `tests\static_formats.rs` | ok | 2 | 0 | 0 | 2.76 |
| `tests\storage.rs` | ok | 13 | 0 | 0 | 3.21 |
| `tests\storage_full.rs` | ok | 5 | 0 | 0 | 5.62 |
| `tests\storage_package.rs` | ok | 13 | 0 | 0 | 4.78 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0.00 |

### 失败用例明细（32 项）

| 序号 | 套件 | 失败用例 | 位置 | 错误信息 |
| ---: | --- | --- | --- | --- |
| 1 | `tests\desktop.rs` | `headless_navigation_paints_real_textures_and_keeps_clusters_together` | `tests\desktop.rs:73:5` | assertion `left == right` failed；left/right 各 684,032 字节，50 字节不同，首个差异索引 278,532（left=1，right=2） |
| 2 | `tests\parity.rs` | `contracts::catalog::snapshots::binding_history` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 3 | `tests\parity.rs` | `contracts::catalog::snapshots::changed_tag` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 4 | `tests\parity.rs` | `contracts::catalog::snapshots::checked_again` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 5 | `tests\parity.rs` | `contracts::catalog::snapshots::detailed_evidence` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 6 | `tests\parity.rs` | `contracts::catalog::snapshots::explicit_revisit` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 7 | `tests\parity.rs` | `contracts::catalog::snapshots::failed_not_zero` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 8 | `tests\parity.rs` | `contracts::catalog::snapshots::failure_association` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 9 | `tests\parity.rs` | `contracts::catalog::snapshots::first_scan` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 10 | `tests\parity.rs` | `contracts::catalog::snapshots::history_overlap` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 11 | `tests\parity.rs` | `contracts::catalog::snapshots::history_source` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 12 | `tests\parity.rs` | `contracts::catalog::snapshots::history_units` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 13 | `tests\parity.rs` | `contracts::catalog::snapshots::independent_lookup` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 14 | `tests\parity.rs` | `contracts::catalog::snapshots::independent_progress` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 15 | `tests\parity.rs` | `contracts::catalog::snapshots::last_event_vs_round` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 16 | `tests\parity.rs` | `contracts::catalog::snapshots::no_cancel` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 17 | `tests\parity.rs` | `contracts::catalog::snapshots::old_round_only` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 18 | `tests\parity.rs` | `contracts::catalog::snapshots::no_global_history` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 19 | `tests\parity.rs` | `contracts::catalog::snapshots::not_republished` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 20 | `tests\parity.rs` | `contracts::catalog::snapshots::old_work` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 21 | `tests\parity.rs` | `contracts::catalog::snapshots::older_pair` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 22 | `tests\parity.rs` | `contracts::catalog::snapshots::registered_guest` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 23 | `tests\parity.rs` | `contracts::catalog::snapshots::rescan_replay` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 24 | `tests\parity.rs` | `contracts::catalog::snapshots::retrying` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 25 | `tests\parity.rs` | `contracts::catalog::snapshots::round_receipts` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 26 | `tests\parity.rs` | `contracts::catalog::snapshots::separate_rounds` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 27 | `tests\parity.rs` | `contracts::catalog::snapshots::stages_separate` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 28 | `tests\parity.rs` | `contracts::catalog::snapshots::true_chronology` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 1" |
| 29 | `tests\parity.rs` | `contracts::dpy::scrolling_never_advances_the_marker` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 Y 6" |
| 30 | `tests\parity.rs` | `contracts::inventory::surface_boundaries::compact_row` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 完整重扫" |
| 31 | `tests\parity.rs` | `contracts::inventory::surface_boundaries::leading_order` | `tests\desktop_fixture\mod.rs:12:5` | Error: "没有可见控件 目录任务" |
| 32 | `tests\parity.rs` | `contracts::marker_events::reading_multiple_details_does_not_submit_a_marker` | `tests\contracts\mod.rs:142:9` | [] expected "first=6 " in peak=5898240 uploads=40 offset=0 page=2/4 count=40 first=46 painted=true artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 |

说明：`headless_navigation_paints_real_textures_and_keeps_clusters_together` 的原始日志中 `left`/`right` 为各 2,146,665 / 2,146,725 字符的字节数组；逐项比较为各 684,032 字节，50 处不同，首个差异索引 278,532（left=1，right=2），最后差异索引 286,698。其余 31 项失败均来自 `tests/parity.rs`，其中 27 项为 `contracts::catalog::snapshots::*`（均报 `Error: "没有可见控件 Y 1"`），1 项 `contracts::dpy::scrolling_never_advances_the_marker`（`没有可见控件 Y 6`），2 项 `contracts::inventory::surface_boundaries::*`（`没有可见控件 完整重扫` / `目录任务`），1 项 `contracts::marker_events::reading_multiple_details_does_not_submit_a_marker`（`[] expected "first=6 " in ... page=2/4 first=46`）。

## 与 B42 原门禁对比

- B42 原门禁：passed=3,267，failed=24（全部在 `tests\ledger.rs`），total=3,291。
- 本轮 B42-fix：`tests\ledger.rs` 884 passed / 0 failed；原 24 个失败用例中仍失败 **0** 个。
- 本轮新失败 **32** 个（`tests\desktop.rs` 1 + `tests\parity.rs` 31）；总用例数保持 3,291。

## 生产边界、缓存保护与并发变更

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115** 个文件 / **634,911,180 B**，最新写入时间 `2026-12-27T11:02:15.4458649Z`；`targetRawEqual=true`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`：复用缓存；文件数 **6,234 → 6,468**，字节 **3,111,680,226 → 3,540,162,557 B**（重建/链接 pinyin 依赖与测试二进制）。
- 主工作区 `.data\r275.db`：门禁前后长度均 **8,794,329,088 B**，mtime 均 `2026-12-28T00:33:49.3215658Z`；`productionDbRawEqual=true`，未修改。
- 端口 3001：门禁前后监听均为空（before=[]、after=[]）；Group 未启动、停止或重启任何生产服务。
- runner `native/` 门禁后复核：**298** 个文件，missing=0、extras=0、hashDiffs=0，与同步后快照逐项一致；44 项范围文件复检 bad=0。
- **WARNING（非 Group 行为）**：门禁期间主工作区 `native/` 出现 14 个并发测试文件修改（mtime 集中在 UTC 2026-12-28T01:13:23Z–01:14:24Z，即 CST 09:13–09:14）；这些文件不在 `scope-b42-fix.txt` 内，未同步到隔离 runner，未影响本轮结果。清单：
  - `native/tests/contracts/artist_boundaries.rs`（8,807 B，mtime `2026-12-28T01:14:24.6283157Z`）
  - `native/tests/contracts/binding_scope.rs`（7,193 B，mtime `2026-12-28T01:13:23.3397436Z`）
  - `native/tests/contracts/feed.rs`（10,675 B，mtime `2026-12-28T01:13:23.2891357Z`）
  - `native/tests/contracts/inventory/targeting.rs`（7,031 B，mtime `2026-12-28T01:14:24.6363174Z`）
  - `native/tests/contracts/layout.rs`（9,770 B，mtime `2026-12-28T01:13:23.3207411Z`）
  - `native/tests/contracts/library_copy.rs`（6,881 B，mtime `2026-12-28T01:13:23.3772639Z`）
  - `native/tests/contracts/lookup.rs`（5,339 B，mtime `2026-12-28T01:13:23.3147389Z`）
  - `native/tests/contracts/packages.rs`（9,821 B，mtime `2026-12-28T01:14:24.6403192Z`）
  - `native/tests/contracts/range_selection.rs`（7,378 B，mtime `2026-12-28T01:14:24.6323197Z`）
  - `native/tests/contracts/settings.rs`（7,080 B，mtime `2026-12-28T01:13:23.2827607Z`）
  - `native/tests/contracts/similarity.rs`（12,401 B，mtime `2026-12-28T01:13:23.2956514Z`）
  - `native/tests/contracts/transfer.rs`（3,577 B，mtime `2026-12-28T01:14:24.6243151Z`）
  - `native/tests/crawl.rs`（15,543 B，mtime `2026-12-28T01:14:24.6541520Z`）
  - `native/tests/crawl_catalog.rs`（19,392 B，mtime `2026-12-28T01:13:23.3824155Z`）
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录与同步 44 个文件到隔离 runner。
- 收口后复核（2026-12-28 09:18 CST）：主工作区又有 4 个非范围测试文件出现并发修改（`native/tests/contracts/inventory/original_files.rs`、`native/tests/contracts/progress.rs`、`native/tests/contracts/scheduler_hold.rs`、`native/tests/contracts/viewer.rs`）；44 项范围文件仍与隔离 runner 逐字节一致（bad=0），不影响本轮门禁快照。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b42-fix-20261228/`：

- 脚本：`01-sync-and-size.ps1`、`02-rust-gate.ps1`、`03-parse-results.ps1`、`04-verify.ps1`、`05-generate-report.py`
- 日志：`logs/01-sync-and-size.log`、`logs/02-rust-gate.log`、`logs/03-parse-results.log`、`logs/04-verify.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`、`logs/rust-test-no-fail-fast.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`cache-before-gate.json`、`runner-after.json`、`sync.json`、`sync-verification.json`、`native-size.json`、`verification.json`、`scope-b42-fix-full.txt`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-build-diagnostics.json`、`binaries.json`、`rust-test.json`、`rust-test-no-fail-fast.json`、`rust-results.json`、`rust-results-no-fail-fast.json`

## 未解决、缺测和 WARNING

- **FAIL**：`cargo test --release` exit 101；完整运行 passed=3,259 / failed=32 / total=3,291，失败集中于 `tests\desktop.rs`（1）与 `tests\parity.rs`（31）；本轮 Rust 门禁不通过。
- 其余 Rust 门禁项（文件大小、`native-l0`、`cargo build --release`、范围同步与缓存/生产库边界）均通过。
- **WARNING**：门禁期间主工作区 14 个非本轮范围的测试文件被并发修改（见上节），Group 未触碰、未同步、未运行；需主控/Astra 知悉。
- 本轮仅提供隔离 Rust 门禁事实；32 个失败用例的根因定位、测试设计、产品整改与最终验收裁决交 Astra/主控。未运行任何 Node 测试；未修改产品源码或测试源码；未提交、未发布。
