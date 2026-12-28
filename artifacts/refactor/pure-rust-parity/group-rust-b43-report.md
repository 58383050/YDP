# Group 独立 Rust 门禁事实报告（B42-fix2 + B43 合并批次）

- 执行时间：2026-12-28 09:25:05 CST 至 2026-12-28 09:52:47 CST（prestate/verification 采集时间；UTC 2026-12-28T01:25:05.1655883Z 至 2026-12-28T01:52:47.3576852Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `b42d18a9a7e374710a6d5246ce8efdb68fd1cdb8`（短 `b42d18a9`）加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`scope-b42-fix2.txt`（6 项，SHA-256 `0885A9009C1B84BBD52FE24CF47EAE673F805CEAB0208C62A3CC973AE11D50DD`）与 `scope-b43.txt`（19 项，SHA-256 `80501FDFD498DF6AFD7B4F171F3E7159B471FA385BCCC377EA16028434861B58`），合并增量 25 项
- 完整清单（native-l0 用）：`b42-fix2/package.txt`（298 项，SHA-256 `0811EBC19843505D88B582966C2094D18BB7749D389016C387FD932813E5E948`；已复制为证据目录 `scope-combined-full.txt`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/` 目录与完整清单
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布

## 结论

**FAIL（B42-fix2 + B43 合并 Rust-only 门禁）。**

- 文件大小门禁 **PASS**：295 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19804 B）；非豁免文件超限 0；完整清单声明大小不一致 0。
- `native-l0` **PASS**：初检 298/298（exit 0，204 ms），终检 298/298（exit 0，222 ms）。
- `cargo build --release` **PASS**：exit 0，27.353 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，696.323 s；首败即停，完成 18 个套件，**passed=3217，failed=2，ignored=0，total=3219**。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，846.787 s；27 个套件；**passed=3295，failed=2，ignored=0，measured=0，filtered=0，total=3297**。
- 失败套件：`tests\parity.rs`（2153 passed / 2 failed）；其余 26 个套件全部通过。
- 与上轮 B42-fix 报告对比：上轮总用例 3,291（passed=3,259 / failed=32），本轮总用例 3297（passed=3295 / failed=2）；`tests\ledger.rs` 本轮 884/884 通过。

## 失败用例与错误信息

1. `contracts::artist_boundaries::toolbar_returns`
   - 位置：`tests\desktop_fixture\mod.rs:12:5`
   - 错误：`Error: "意外显示 文件夹修改日期"`
   - 原始回放序列：
     ```text
     EA-506-01 ["theme", "next", "artists", "label=画师名 / 别名 / UID", "paste=Batch", "label=用户名", "visible=Batch 005", "hover=200,450", "scroll=-850", "absent=Batch 005", "absent=文件夹修改日期", "scroll=1200", "scroll=1200", "visible=Batch 005", "visible=文件夹修改日期", "label=重置筛选", "visible=画师名 / 别名 / UID", "visible=文件夹修改日期", "url="]
     ```
2. `contracts::lookup::editing_the_search_box_invalidates_the_previous_post_result`
   - 位置：`tests\desktop_fixture\mod.rs:12:5`
   - 错误：`Error: "没有可见控件 yid42"`

## 范围与增量同步

- 同步前 runner 与主工作区 `native/` 均 298 个文件；逐文件 SHA-256 比对差异恰为 25 项，与 `scope-b42-fix2.txt` + `scope-b43.txt` 集合完全一致（`preSyncDiffEqualsScope=true`）。
- 仅同步这 25 项：**25 项哈希更新**，0 项新增，0 项未变；缺失源文件 0，声明大小不一致 0。
- 同步后 runner `native/` 共 **298** 个文件，对照完整清单 **298** 项：missing=0、extras=0、hashMismatch=0、declaredMismatch=0。
- 门禁后复核：runner 与同步后快照逐项一致（`runnerUnchangedSinceSync=True`，变化 0）；25 项范围文件复检 `scopeRecheckBadCount=0`。

| 同步文件 | 类型 | 大小（前→后，B） | SHA-256（后） |
| --- | --- | ---: | --- |
| `native/src/gallery.rs` | hash | 19325 → 19600 | `F023B9440F57354212EB40133F3EC1BFFA618FBD6E28181E49A2681E160F4418` |
| `native/src/interaction.rs` | hash | 11765 → 12014 | `9DA61AEEC9E78B02A8C6DBA3103326FFFCD15C9DBBD4C03133DD64185FEA17AD` |
| `native/tests/contracts/catalog/snapshots.rs` | hash | 7097 → 7164 | `AAA5F992CDF069B93CB7D0E65E9BB841718C829A52D713FEF2E7E1808A3F6BA1` |
| `native/tests/contracts/dpy.rs` | hash | 8696 → 8951 | `CFED0613DA5C84C59F37471516115CDF66096D0B309A26ECE3DE316064FB6263` |
| `native/tests/contracts/inventory/surface_boundaries.rs` | hash | 8612 → 8654 | `E99F8CFB85834C3E561A9ED8A8D6D8DAD4BA0BD9778166E148483EAEA04D1E2A` |
| `native/tests/contracts/marker_events.rs` | hash | 5215 → 5381 | `B6979F9CB69214D85490C05A454A6E473791D97B4343FDE9A56EDB621BEFD5C3` |
| `native/tests/contracts/artist_boundaries.rs` | hash | 8940 → 9330 | `4C26F6A8771BA63E64DB7262962A8225392B6FE8C15030FDD2715107C53F28AD` |
| `native/tests/contracts/binding_scope.rs` | hash | 7098 → 7193 | `58E2260D2000E65AE23304544ADBEC282A686613F3CBC6FA0E3F71EC08460C65` |
| `native/tests/contracts/catalog/admissions.rs` | hash | 13673 → 15866 | `E2D63BF11DAC605CF0C1AA31E2B3EB117E6EA6D967AD43A0909FB93757628D8C` |
| `native/tests/contracts/feed.rs` | hash | 10476 → 10801 | `8503CA1CB61E4F008B8C4E6520E53AB16788F883AA4C14BBF5359DE49716087E` |
| `native/tests/contracts/inventory/original_files.rs` | hash | 6719 → 7242 | `0062DDB7ACF5D8F5F4CFA8DD128C92C5CDEC30F8C434DC36DEC4C4F6D92D582C` |
| `native/tests/contracts/inventory/targeting.rs` | hash | 5414 → 7031 | `923D7A18F50BB4266CAD25A734189D270595F061DFEB2EC7A08300F90FECB956` |
| `native/tests/contracts/layout.rs` | hash | 9674 → 9852 | `8C92113F66455B2B9F38F9C1CE1EDB9E1F13FB0CDD442716653DE7D3410BFD55` |
| `native/tests/contracts/library_copy.rs` | hash | 6664 → 6881 | `A9C09B0A113FD02490C57FA7C995555CC0B4779F85272384DC34932C74809F3E` |
| `native/tests/contracts/lookup.rs` | hash | 5187 → 5467 | `23AED732742B3A82B1EAF67FD09F074A0E125144C95ECC2580205ECC4A357865` |
| `native/tests/contracts/packages.rs` | hash | 9028 → 9800 | `787500C2BCBABAB08C15121A9F5492917B157654BECEC514C1A8A93D7B3BECBB` |
| `native/tests/contracts/progress.rs` | hash | 6922 → 7794 | `8B833EEEB85316B537125F6BDFCC7A2451F38D8A4B7C7683F07F78DC5911CDBB` |
| `native/tests/contracts/range_selection.rs` | hash | 6644 → 6655 | `BC769E6CE32F5AD879464125151A52D4CE6022549BEE979DAA37644A81BB3716` |
| `native/tests/contracts/scheduler_hold.rs` | hash | 4243 → 6180 | `7DD0ACCF3185135E53D221F1F742DB2A750FB68E91324AF9866EA39AB0970C6C` |
| `native/tests/contracts/settings.rs` | hash | 7009 → 7080 | `04A8FC011D540015CF6163329C2AD232238EFB9F86F3E88FD968D60FD8FFA8EA` |
| `native/tests/contracts/similarity.rs` | hash | 12042 → 12401 | `584B07E2A91ABE70594D648E7F9021A0260390879B857B47849289B5437F26C3` |
| `native/tests/contracts/transfer.rs` | hash | 3349 → 3577 | `54AF0469862ECB3BBD0691897AEE453C6FF8CE88AA57CE519D9855EF650E8BC3` |
| `native/tests/contracts/viewer.rs` | hash | 5901 → 7577 | `82FE2C515E25822D5F25F1CC7FFA5CF7F02958D98EDE8A1F6F9091F7511009AB` |
| `native/tests/crawl.rs` | hash | 14844 → 15543 | `823C8B65F925D2B80E01113D9A34BDE74E3763564A7B73A89768D9647351EBAF` |
| `native/tests/crawl_catalog.rs` | hash | 19138 → 19566 | `2CCE4068E10DEFBBBE392A392E60728077AC6AC1F0C8F5316EA5B2E5C7A722EA` |

## 文件大小检查

- 检查范围：`D:\tmp\r275-l2-runner\native` 下全部 **295** 个 `.rs` 文件。
- 上限：20,000 B；超限 **0** 个；最大文件：`native/tests/download.rs` = **19804 B**。
- 非豁免文件（除 `native/Cargo.lock`）超限：**0** 个；完整清单声明大小不一致：**0** 个。
- 结果：**PASS**。

## native-l0

| 轮次 | 命令/工作目录 | 退出码 | 结果 | 耗时 |
| --- | --- | ---: | --- | ---: |
| 初检（build 前） | `native-l0.exe scope-combined-full.txt`，cwd `D:\tmp\r275-l2-runner` | 0 | 298 OK / 0 non-OK | 204 ms |
| 终检（build 后） | `native-l0.exe scope-combined-full.txt`，cwd `D:\tmp\r275-l2-runner` | 0 | 298 OK / 0 non-OK | 222 ms |

## cargo build --release

- 命令：`cargo build --release`（cwd `D:\tmp\r275-l2-runner\native`，`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`）
- 退出码：**0**；耗时：**27.353 s**；warning=0，error=0，panic=0。
- 结果：**PASS**。

## cargo test --release

### 主轮（首败即停）

- 命令：`cargo test --release`；退出码：**101**；耗时：**696.323 s**。
- 完成套件：18；**passed=3217，failed=2，ignored=0，measured=0，filtered=0，total=3219**。

### 补充完整轮（--no-fail-fast）

- 命令：`cargo test --release --no-fail-fast`；退出码：**101**；耗时：**846.787 s**。
- 套件：27；**passed=3295，failed=2，ignored=0，measured=0，filtered=0，total=3297**。
- 命名测试行：passed=3295，failed=2，ignored=0；panic 块 2 个；诊断 warning=0，error=2，panic=0。

| 套件 | 状态 | passed | failed | ignored | filtered | 耗时（s） |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 0 | 0 | 0.57 |
| `tests\combined.rs` | ok | 4 | 0 | 0 | 0 | 2.42 |
| `tests\crawl.rs` | ok | 10 | 0 | 0 | 0 | 6.24 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 0 | 0 | 8.72 |
| `tests\desktop.rs` | ok | 6 | 0 | 0 | 0 | 2.42 |
| `tests\download.rs` | ok | 96 | 0 | 0 | 0 | 22.94 |
| `tests\gallery.rs` | ok | 15 | 0 | 0 | 0 | 4.55 |
| `tests\gate.rs` | ok | 1 | 0 | 0 | 0 | 0.14 |
| `tests\latency.rs` | ok | 1 | 0 | 0 | 0 | 22.23 |
| `tests\ledger.rs` | ok | 884 | 0 | 0 | 0 | 26.41 |
| `tests\login.rs` | ok | 3 | 0 | 0 | 0 | 4.58 |
| `tests\matrix.rs` | ok | 9 | 0 | 0 | 0 | 1.42 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 0 | 0 | 2.2 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 0 | 0 | 8.06 |
| `tests\parity.rs` | FAILED | 2153 | 2 | 0 | 0 | 681.55 |
| `tests\projection.rs` | ok | 4 | 0 | 0 | 0 | 2.05 |
| `tests\review.rs` | ok | 6 | 0 | 0 | 0 | 2.83 |
| `tests\review_misc.rs` | ok | 34 | 0 | 0 | 0 | 22.24 |
| `tests\scale.rs` | ok | 1 | 0 | 0 | 0 | 1.67 |
| `tests\static_formats.rs` | ok | 2 | 0 | 0 | 0 | 2.77 |
| `tests\storage.rs` | ok | 13 | 0 | 0 | 0 | 2.87 |
| `tests\storage_full.rs` | ok | 5 | 0 | 0 | 0 | 5.82 |
| `tests\storage_package.rs` | ok | 13 | 0 | 0 | 0 | 5.83 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0 | 0 |

## 缓存保护、生产边界与并发变更

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2115** 个文件 / **634911180** B，最新写入时间均 `2026-12-27T11:02:15.4458649Z`；`targetRawEqual=True`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；文件数 6468 → 6468，字节 3540162557 → 3540585469（+422912 B，构建/测试产物更新）。
- 主工作区 `.data\r275.db`：门禁前后长度均 **8794329088** B，mtime 均 `2026-12-28T00:33:49.3215658Z`；`productionDbRawEqual=True`，未修改。
- 3001 端口监听数：门禁前后均 **0 → 0**；Group 未启动、停止或重启任何生产服务。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录与同步 25 个范围文件到隔离 runner。
- **WARNING（并行工作区变更，不计入本轮门禁失败）**：门禁期间主工作区出现 13 个非本轮范围文件内容变化（mtime UTC 2026-12-28T01:41:57Z–01:48:33Z，即 CST 09:41:57–09:48:33）；另有新 git 状态项 `native/tests/contracts/catalog_restart.rs`、`live_view.rs`、`restored_reader.rs`、`version_choice.rs`、`originals/mod.rs`、`reverse_search/resume.rs`、`native/tests/b45.rs`、`native/tests/b45/`、`native/tests/contracts/identity/`。这些改动未同步到隔离 runner，不影响本轮快照；runner 仍与同步后快照逐项一致。
- `native/src/gallery/replay.rs`：15830 B，mtime `2026-12-28T01:48:33.3182945Z`
- `native/tests/contracts/album_sources.rs`：10595 B，mtime `2026-12-28T01:48:33.3261378Z`
- `native/tests/contracts/catalog.rs`：18984 B，mtime `2026-12-28T01:45:03.3693444Z`
- `native/tests/contracts/catalog/proxy_routes.rs`：9380 B，mtime `2026-12-28T01:45:03.3743468Z`
- `native/tests/contracts/catalog_restart.rs`：10772 B，mtime `2026-12-28T01:42:59.3683452Z`
- `native/tests/contracts/foreground_catalog.rs`：16982 B，mtime `2026-12-28T01:47:37.4964027Z`
- `native/tests/contracts/identity.rs`：19650 B，mtime `2026-12-28T01:45:03.3443409Z`
- `native/tests/contracts/live_view.rs`：7035 B，mtime `2026-12-28T01:47:37.5009269Z`
- `native/tests/contracts/restored_reader.rs`：4585 B，mtime `2026-12-28T01:48:33.3221378Z`
- `native/tests/contracts/version_choice.rs`：3303 B，mtime `2026-12-28T01:42:59.3833474Z`
- `native/tests/originals/mod.rs`：9585 B，mtime `2026-12-28T01:47:37.4824031Z`
- `native/tests/pairs_round/history.rs`：8951 B，mtime `2026-12-28T01:41:57.3607523Z`
- `native/tests/reverse_search/resume.rs`：7689 B，mtime `2026-12-28T01:42:59.3884032Z`

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b43-20261228/`：

- `cache-after.json`（701 B）
- `cache-before-gate.json`（701 B）
- `logs/native-l0-final.stderr.log`（0 B）
- `logs/native-l0-final.stdout.log`（25798 B）
- `logs/native-l0-initial.stderr.log`（0 B）
- `logs/native-l0-initial.stdout.log`（25798 B）
- `logs/rust-build.stderr.log`（123 B）
- `logs/rust-build.stdout.log`（0 B）
- `logs/rust-test.stderr.log`（3016 B）
- `logs/rust-test.stdout.log`（230046 B）
- `logs/rust-test-no-fail-fast.stderr.log`（4309 B）
- `logs/rust-test-no-fail-fast.stdout.log`（236989 B）
- `native-l0-final.json`（1198 B）
- `native-l0-initial.json`（1202 B）
- `native-size.json`（77803 B）
- `poststate.json`（93581 B）
- `prestate.json`（95701 B）
- `runner-after.json`（54621 B）
- `rust-build.json`（846 B）
- `rust-results.json`（9017 B）
- `rust-results-no-fail-fast.json`（12504 B）
- `rust-test.json`（598 B）
- `rust-test-no-fail-fast.json`（663 B）
- `scope-combined-full.txt`（12004 B）
- `sync.json`（17991 B）
- `sync-verification.json`（749 B）
- `toolchain.json`（837 B）
- `verification.json`（16484 B）

---

FAIL：B42-fix2 + B43 合并 Rust-only 门禁；文件大小 295/295（超限 0），native-l0 298/298，cargo build --release exit 0，cargo test --release --no-fail-fast 3,295 passed / 2 failed / total 3,297；失败项：contracts::artist_boundaries::toolbar_returns（意外显示 文件夹修改日期）、contracts::lookup::editing_the_search_box_invalidates_the_previous_post_result（没有可见控件 yid42）。
