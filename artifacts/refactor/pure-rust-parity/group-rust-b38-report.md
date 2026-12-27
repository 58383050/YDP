# Group 独立 Rust 门禁事实报告（B38 复跑）

- 执行时间：2026-12-28 05:50:17–05:58:38 CST（UTC 2026-12-27T21:50:17Z–21:58:38Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `f45c265e` 加当前未提交 B38 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b38.txt`（288 项，SHA-256 `2DF2F12DAB25151D551001B78DF36CE829BA5F8778446CC28B8B68A849AB4688`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**PASS（B38 Rust-only 门禁复跑）。** 文件大小门禁通过；`native-l0` 初检与构建后终检均为 **288/288 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**3,208/3,208 通过，0 失败，0 ignored**。上轮唯一失败项 B38-12 `decoding::same_length_and_midpoint_do_not_identify_a_replaced_image` 已转为 `ok`。

## 增量同步与隔离校验

- 同步前扫描：scope 288 项，重复 0，源文件缺失 0；主工作区与 runner 仅 `native/tests/pairs_pixels/decoding.rs` 哈希不同（2,938 B → 3,569 B）。
- 仅按 `scope-b38.txt` 同步：实际复制 **1** 项（`native/tests/pairs_pixels/decoding.rs`，2,938 B → 3,569 B；SHA-256 `0459A84D865BBE960FA685C529B833F69AA16CC3A1380712CF0D574952F52A80` → `253E11A4291915B4BE1C0A5240F11EDAFEFFCE19086DE653E7F90951F6555A7B`），未改 **287** 项，缺失源 **0** 项。
- 变更核对：Astra 的 B38-12 修正仅调整该测试的 PNG 夹具与断言：改用无压缩、无滤波 PNG，共用中央四行，显式断言编码后等长且中点字节相同；保留同路径替换后 dHash 改变、还原后完整指纹一致的断言。产品代码未改。
- 同步后 runner `native/` 文件数 **288**，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`；门禁结束后再次校验仍为 **288** 且 `missing/extras/hashMismatches=0`。
- 主工作区 288 个候选源文件门禁前后 SHA-256 对比：`changed=0`，同步与门禁未改动主工作区候选源码。

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **288** 项。
- 非豁免检查：**287** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用既有非代码锁文件豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**。
- 本批变动文件中最大：`native/tests/pairs_round.rs`，**16,148 B**；修正后的 `native/tests/pairs_pixels/decoding.rs` 为 **3,569 B**，`native/tests/pairs_pixels.rs` 为 **3,423 B**，均符合上限。

## native-l0 检查

- 初检（构建前）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,077 ms**。
- 终检（release 构建后）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,057 ms**。
- 被测二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。
- 该检查覆盖 scope 清单逐项大小、尾随空白、可变状态 `@state-holder` 登记、Rust 源码禁止边界及目录无额外/缺失/重复文件。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**2,091 ms**（复用既有缓存，cargo 报告 `Finished release profile [optimized] target(s) in 1.12s`）。
- 诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。本批未改产品源码，两产物哈希与 B37 一致。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**473,407 ms**（7 分 53.4 秒）。
- 测试套件：**27** 个 `test result` 汇总；**3,208 passed / 0 failed / 0 ignored / 0 measured / 0 filtered**（总计 **3,208**），命名测试通过行 **3,208**，失败行 **0**。
- 分层结果：
  - `tests\parity.rs`：**2,104/2,104 PASS**，368.39 s。
  - `tests\ledger.rs`：**855/855 PASS**，0.85 s。
  - 其余套件合计：**249/249 PASS**。
- B38 新增 15 个测试（6 个新文件）：**15 PASS / 0 FAIL**（`b38Test.newTestsPassed=15`、`newTestsMissing=[]`）。
- 上轮失败项已转绿：`decoding::same_length_and_midpoint_do_not_identify_a_replaced_image ... ok`（`tests\pairs_pixels.rs`，来源 `native/tests/pairs_pixels/decoding.rs`）；同文件 `decoding::concurrent_lossless_formats_preserve_each_distinct_fingerprint`、`decoding::rejected_content_never_poisons_a_replacement_at_the_same_path` 均为 `ok`。
- 诊断：构建 **0 warning / 0 error**；测试日志 **0 warning / 0 error / 0 panic**。
- 上轮结果对照：上轮为 **3,207/3,208**（唯一失败项 `decoding::same_length_and_midpoint_do_not_identify_a_replaced_image`，`Error: download_incomplete`）；本轮全量 **3,208/3,208** 通过，无失败项。

## 生产边界与缓存保护

- `D:\tmp\r275-l2-runner\target\` 完整保留：门禁前后均为 **2,115** 文件、**634,911,180 B**，最新写入时间保持 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- 独立编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\` 被复用：文件数门禁前后均为 **6,232**，字节数 **3,096,901,911 → 3,096,917,783**（+15,872 B，来自测试阶段重新链接的测试二进制），最新写入时间更新为 `2026-12-27T21:50:36.6569180Z`。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后均为 **446** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码、测试源码或生产数据；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b38-rerun-20261228/`，旧版报告已备份为该目录下 `prior-group-rust-b38-report.md`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b38-rerun-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-after.json`、`native-size.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`
- 历史报告备份：`prior-group-rust-b38-report.md`

PASS：Rust-only 门禁通过；文件大小门禁 288/288（超限 0），native-l0 288/288，cargo test --release 3,208/3,208，失败 0。
