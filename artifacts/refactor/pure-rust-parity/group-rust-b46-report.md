# Group 独立 Rust 门禁事实报告（B43-fix + B44 + B45 + B46 合并批次）

- 执行时间：2026-12-28 10:13:25 CST 至 2026-12-28 10:28:05 CST（同步采集至终检采集；UTC 2026-12-28T02:13:25Z 至 2026-12-28T02:28:05Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b42d18a9` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单（4 个，共 49 条声明，去重后 39 个唯一路径）：
  - `scope-b43-fix.txt`（2 项，SHA-256 `84951EF847823EDAF24E934716C8C1974FC949F4924CDC25902A3E18F68282FD`）
  - `scope-b44.txt`（14 项，SHA-256 `2021BD9EE9466DA8387D3752D851A0AEABD869A3A934BD42F6DB53C32813C845`）
  - `scope-b45.txt`（7 项，SHA-256 `42F9BBA9C31F65FEB6A6F53671774516D7C6D926EF019F03764542393D8783FF`）
  - `scope-b46.txt`（26 项，SHA-256 `AF5EA7F63570E7CE36E48D085A49B988473376CC09495CECE293C88A40168617`）
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b43-fix/package.txt`（308 项，SHA-256 `832E7CD6B38026AF5492FC35DE57CA913451CAFA5FD94B67E5345784D348DB8F`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B43-fix + B44 + B45 + B46 合并 Rust-only 门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,804 B）。
- `native-l0` **PASS**：初检 308/308（exit 0，1,092 ms），终检 308/308（exit 0，1,120 ms）；完整清单 missing=0、extras=0、sizeMismatch=0。
- `cargo build --release` **PASS**：exit 0，28.296 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，57.523 s；首败即停，完成 5 个套件，**passed=37，failed=1，ignored=0，total=38**。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，510.948 s；28 个套件；**passed=3,332，failed=1，ignored=0，measured=0，filtered=0，total=3,333**。
- 失败套件：`tests\b45.rs`（34 passed / 1 failed）；其余 27 个套件全部通过（`tests\parity.rs` 2,156/2,156，`tests\ledger.rs` 884/884）。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 298 个文件；逐文件 SHA-256 比对差异恰为 39 项，与 4 个范围清单并集完全一致（`preSyncDiffEqualsScope=true`）。
- 仅同步这 39 个唯一范围文件：**29 项哈希更新，10 项新增，0 项未变**；未触及任何范围外文件。
- 同步后 runner `native/` 共 **308** 个文件，对照完整清单 308 项：missing=0、extras=0、sizeMismatch=0、hashMismatch=0。
- 同步后逐文件快照见 `group-rust-b46-20261228/runner-after-sync.json`；门禁后复核 changed=0、added=0、removed=0。

| 同步文件 | 类型 | 大小（前→后，B） | SHA-256（后） |
| --- | --- | ---: | --- |
| `native/src/gallery/manage/artists.rs` | hash | 17534 → 17642 | `70B15049588C7E244B1D7385BBAE23C164A57177FB99CD2E1C6CBD7FC7793826` |
| `native/src/gallery/replay.rs` | hash | 14516 → 15857 | `A2C864079EDBD0999464676D43997AB2E4CF3C7726F7640FAEEEE8BCB1D91BF4` |
| `native/tests/b45.rs` | missing | — → 2133 | `292FB2246A41811AA9F7278559599468DB244A0A067ECF1C587AE8CEC0DB4593` |
| `native/tests/b45/archive.rs` | missing | — → 4843 | `B7E4EF28046962D7AF563EF0A5127ACA3C11CCEB4F5BB1BCDD15B63250786E20` |
| `native/tests/b45/monitor.rs` | missing | — → 10223 | `77FD1311DB99C3BAC14AD93B4E867575E09AD606FD235B3A97ADB40AC6F20111` |
| `native/tests/b45/network.rs` | missing | — → 13041 | `CDBF1F87CE5E04E889940BD482C1F53EE5A3055F9F369AA3B845BE6C6F946A2C` |
| `native/tests/b45/panel.rs` | missing | — → 8841 | `BA282CABC91308FEA25B2E34C0C01172203FE3C8FEB5BDC08959EF47240CE8A7` |
| `native/tests/b45/reader.rs` | missing | — → 5974 | `790258B34041F94DF672716AF74E267E95C6731F44BDB26EA9B00475977EFFEE` |
| `native/tests/b45/storage.rs` | missing | — → 9261 | `6314E1B220ABC0615AB65E8CD9B7131B7B4EFBF78CB46D16E37609B2683FE3B1` |
| `native/tests/contracts/album_sources.rs` | hash | 9322 → 12182 | `B42289AE216607FBD2904AAF079E2F1BD9E075CD813836E1BB560958E53CAF81` |
| `native/tests/contracts/arrival_pages.rs` | hash | 3015 → 3360 | `AFECFB78943894B18C1CC5E81613B5F6010186438643C344E35CF7ADEDAB541D` |
| `native/tests/contracts/catalog.rs` | hash | 18992 → 18771 | `4C16ED640B92CD1AC8DE8DC74107525240036A1DC72129B259B6FD89B535ABF6` |
| `native/tests/contracts/catalog/admissions.rs` | hash | 15866 → 16948 | `3233858617D88105A43515E118981F44B9E5D2F115DDBC91245C0BE1C37478E8` |
| `native/tests/contracts/catalog/proxy_routes.rs` | hash | 7831 → 11262 | `10317C197EA641D1C6F8EF8BFCBB59CDBBEFAC4C59513CE2D2A7C1E26EA1F85A` |
| `native/tests/contracts/catalog/receipts.rs` | missing | — → 2066 | `DD6CB27315BDD80421A86314D700082ACA50D7AB62946DB777DB26F0D5398413` |
| `native/tests/contracts/catalog_restart.rs` | hash | 9193 → 10772 | `5B07251885EFC3E40F512E343FFB40E8F289658FBCFF47E7A8D30D645B9F9D5B` |
| `native/tests/contracts/chronology.rs` | hash | 6973 → 7458 | `DB096D5AE02757457BE8106BFC25D29543D9DA256EAA841D04DA4E2746E254CB` |
| `native/tests/contracts/dimensions/combined.rs` | hash | 8015 → 9321 | `4A7C5140C3C2803BEF206A45B199EC3317319481E95177C5F73E7B212485C186` |
| `native/tests/contracts/dimensions/nested.rs` | hash | 1666 → 2302 | `D316B7DE4BDB2F822F3E793247E1C75C41465FDE8D9DAAD88795927B0068376C` |
| `native/tests/contracts/failure_groups.rs` | hash | 3283 → 3609 | `4E81B0F42BF0E76333B8C74BF82062AA1A39F01881D3075B5F3D534D054BA319` |
| `native/tests/contracts/foreground_catalog.rs` | hash | 13644 → 18075 | `F9767DB72D51B2BDDEA87C01234575EE259049DF786BC791E2E0F68848B55223` |
| `native/tests/contracts/identity.rs` | hash | 19594 → 19616 | `F21650F6FC8CE7D1977AB48FF0349AED20A71D0DBD722E591C313857E7B13554` |
| `native/tests/contracts/identity/occupied.rs` | missing | — → 1626 | `68F9DE20BE3A8D1A1375CC18E00BFEE473A807C246B040FDFC21B23E14F220C6` |
| `native/tests/contracts/identity/split_ownership.rs` | missing | — → 1776 | `83C2C9E12C8216A34BC9F99B91CC49ED20503569EAD66167CC3C9BAB7FDCEBFD` |
| `native/tests/contracts/import_selection.rs` | hash | 4698 → 5429 | `723B6ED5835CC2E1C9B93D81F92DAE2CF3609F63794874A4C16C3C9B3E4598FC` |
| `native/tests/contracts/live_view.rs` | hash | 4826 → 7035 | `1D241C18C65C9823298ABE9E21980B03CB9D20B60E159ED6A163FFE981EA2B9B` |
| `native/tests/contracts/login_formats.rs` | hash | 3812 → 4220 | `8BE7A064A5C2AEFE5B37DBB0E29302968747D43467C9165F28D93C18F703DCED` |
| `native/tests/contracts/lookup.rs` | hash | 5467 → 6046 | `D30B394D230EEBBF054408B188D0BFE7066E5A5DA39B251780374E2113D924EA` |
| `native/tests/contracts/restored_reader.rs` | hash | 3879 → 4585 | `03F9B11393034529F631488A133903608BF29BB8C3FA2416D2AE24ED253DD3D7` |
| `native/tests/contracts/similarity.rs` | hash | 12401 → 13075 | `4F08DBA06565B3B0BA37E534FB717032D7C4D053F3C1F47271E9A12EBCA99CD6` |
| `native/tests/contracts/sustained.rs` | hash | 4331 → 4581 | `B51792B8AD75257B2C189FF22B8A0ADAAB5E051C07D8276B9A9AC48621B61E81` |
| `native/tests/contracts/version_choice.rs` | hash | 2737 → 3784 | `7F2E788F42540E67384F4662E1C4A7F4CEA97D5D1056046C9F5B3D9E0B47966F` |
| `native/tests/originals/mod.rs` | hash | 9040 → 10622 | `BEF6E6015924A57D53B86DCD7FD2AF77C9FD88B67B5D454F4F59C35B4D6D644A` |
| `native/tests/pairs_pixels/decoding.rs` | hash | 3569 → 4845 | `BBAADAF72207C4F64463CBD3A0A62E8E2CFA6C321D67C14B874ED9ECA48968C2` |
| `native/tests/pairs_pixels/reencoding.rs` | hash | 3054 → 3692 | `84C342B136425611D5F362F47F263DFE7C850C8431FAD12CC7724AA4E875C987` |
| `native/tests/pairs_round/history.rs` | hash | 8575 → 10716 | `AFEF858C410C89E569B34BA519FFABAE52891F224AB20A15C27DB36825C8210E` |
| `native/tests/pairs_round/recovery.rs` | hash | 2966 → 3651 | `F1BB609E5E3A3D59DB806924CAF8DBE33AAE16689E9D0D79360E790D316D293E` |
| `native/tests/reconciliation/mod.rs` | hash | 13858 → 15511 | `1C6D076D3E2688BB2EBE6191B6BF6FFBE229AEC8A125F186B82B8D8C135BCFB5` |
| `native/tests/reverse_search/resume.rs` | hash | 6845 → 9387 | `1169214FD18033AC58E7C19D99B114C70EA67FFA56D66751CAA20292F378966D` |

## 文件大小检查

- 检查对象：`D:\tmp\r275-l2-runner\native` 下全部 `.rs` 文件。
- 结果：**305 个 Rust 文件，超 20,000 B 数量 0**；最大文件 `native/tests/download.rs`，**19,804 B**。
- 门禁后复核：仍为 305 个 Rust 文件，最大 19,804 B，超限 0。
- `native-l0` 同时校验完整清单 308 项的大小、尾随空白、状态持有者与边界规则，初检/终检均 308 OK / 0 non-OK。

## native-l0

| 轮次 | 命令/工作目录 | 退出码 | 结果 | 耗时 |
| --- | --- | ---: | --- | ---: |
| 初检（build 前） | `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe D:\program files\tools\codeg-YDP\artifacts\refactor\pure-rust-parity\astra-b43-fix\package.txt`，cwd `D:\tmp\r275-l2-runner` | 0 | 308 OK / 0 non-OK | 1,092 ms |
| 终检（test 后） | 同上 | 0 | 308 OK / 0 non-OK | 1,120 ms |

## cargo build --release

- 命令：`cargo build --release`（cwd `D:\tmp\r275-l2-runner\native`，使用固定 `CARGO_TARGET_DIR`、`CARGO_HOME`、Zig CC/AR、`llvm-dlltool.cmd`、`rust-lld`、隔离 TEMP）。
- 退出码：**0**；耗时：**28.296 s**。
- 诊断：0 warning / 0 error / 0 panic；stderr 两行：`Compiling r275-lab v0.1.0`、`Finished release profile [optimized] target(s) in 27.29s`。

## cargo test --release

- 命令：`cargo test --release`；退出码：**101**；耗时：**57.523 s**。
- 首败即停：完成 5 个套件，**passed=37，failed=1，ignored=0，total=38**；失败于 `tests\b45.rs`。
- 命令：`cargo test --release --no-fail-fast`；退出码：**101**；耗时：**510.948 s**。
- 完整事实：28 个套件，**passed=3,332，failed=1，ignored=0，measured=0，filtered=0，total=3,333**。

| 套件 | 状态 | passed | failed | total |
| --- | --- | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 |
| `tests\b45.rs` | **FAILED** | 34 | 1 | 35 |
| `tests\combined.rs` | ok | 4 | 0 | 4 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 |
| `tests\download.rs` | ok | 96 | 0 | 96 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 |
| `tests\gate.rs` | ok | 1 | 0 | 1 |
| `tests\latency.rs` | ok | 1 | 0 | 1 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 |
| `tests\login.rs` | ok | 3 | 0 | 3 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 |
| `tests\parity.rs` | ok | 2,156 | 0 | 2,156 |
| `tests\projection.rs` | ok | 4 | 0 | 4 |
| `tests\review.rs` | ok | 6 | 0 | 6 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 |
| `tests\scale.rs` | ok | 1 | 0 | 1 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 |
| `tests\storage.rs` | ok | 13 | 0 | 13 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 |

## 失败用例与错误信息

1. `tests\b45.rs` — `monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`
   - 位置：`tests\desktop_fixture\mod.rs:12:5`
   - 错误：`Error: "意外显示 端口监控"`
   - 失败时回放快照：
     ```text
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=None fullscreen=false visible=18 visited=0 
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Notices) fullscreen=false visible=18 visited=0 
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=18 visited=0 
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=18 visited=0 
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=18 visited=0 
     peak=5898240 uploads=40 offset=0 page=1/4 count=40 first=1 painted=true artist=Studio 01 theme=light layout=masonry panel=Some(Crawl) fullscreen=false visible=18 visited=0 
     ```

## 缓存保护、runner 完整性与边界

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；文件数 6,468 → 6,539，字节 3,540,585,469 → 3,628,640,981，构建/测试产物更新。
- runner `native/` 完整性：同步快照 308 项，门禁后仍 308 项；changed=0、added=0、removed=0。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录并同步 39 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\program files\tools\codeg-YDP` | 0 | 305/305 合规，超限 0 |
| `native-l0` 初检 | `native-l0.exe <astra-b43-fix/package.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error |
| 测试（首败即停） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 37 passed / 1 failed / total 38 |
| 测试（全量事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 3,332 passed / 1 failed / total 3,333 |
| `native-l0` 终检 | `native-l0.exe <astra-b43-fix/package.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b46-20261228/`：

- `sync.json`（范围清单、39 项同步前后大小/哈希、全量清单核对）
- `runner-after-sync.json`（同步后 runner 308 项大小/哈希快照）
- `target-before.json`、`cache-before-gate.json`（缓存门禁前状态）
- `native-size.json`、`native-size-final.json`（文件大小检查全量与终检）
- `native-l0-initial.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（构建命令、环境、退出码、耗时、诊断）
- `rust-test.json`、`rust-test-no-fail-fast.json`（两轮测试退出码与耗时）
- `rust-results.json`、`rust-results-no-fail-fast.json`（逐套件统计、失败用例与错误详情）
- `verification.json`（终检完整性、缓存状态）
- `logs/`（`native-l0`、`rust-build`、`rust-test`、`rust-test-no-fail-fast` 的原始 stdout/stderr 日志）

---

FAIL：B43-fix + B44 + B45 + B46 合并 Rust-only 门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,804 B），`native-l0` 308/308，`cargo build --release` exit 0，`cargo test --release --no-fail-fast` 3,332 passed / 1 failed / total 3,333；失败项：`tests\b45.rs` 的 `monitor::scrolling_an_overflowing_task_history_keeps_the_target_expanded`（`Error: "意外显示 端口监控"`）。