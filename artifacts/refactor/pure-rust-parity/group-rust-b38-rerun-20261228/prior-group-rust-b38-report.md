# Group 独立 Rust 门禁事实报告（B38）

- 执行时间：2026-12-28 05:34:59–05:44:54 CST（UTC 2026-12-27T21:34:59Z–21:44:54Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `f45c265e` 加当前未提交 B38 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b38.txt`（288 项，SHA-256 `4C30C5A235865E45DFCB1977DB5F99397B463B0DF9A64201298860FC9313363A`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**FAIL（B38 Rust-only 门禁）。** 文件大小门禁通过；`native-l0` 初检与构建后终检均为 **288/288 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **101**，**3,207/3,208 通过，1 失败，0 ignored**。唯一失败项：`decoding::same_length_and_midpoint_do_not_identify_a_replaced_image`（`native/tests/pairs_pixels/decoding.rs`，B38 新增测试），失败信息 `Error: "download_incomplete"`。

## 增量同步与隔离校验

- 同步前扫描：scope 288 项，重复 0，源文件缺失 0。
- 仅按 `scope-b38.txt` 同步：实际复制 **20** 项（6 个新增文件 + 14 个哈希变更文件），未改 **268** 项，缺失源 **0** 项。
- 新增 6 项：`native/tests/contracts/dimensions/nested.rs`、`native/tests/contracts/import_selection.rs`、`native/tests/contracts/mixed_arrivals.rs`、`native/tests/pairs_pixels/decoding.rs`、`native/tests/pairs_round/history.rs`、`native/tests/pairs_round/recovery.rs`。
- 哈希变更 14 项：`contracts/catalog_restart.rs`、`contracts/chronology.rs`、`contracts/diagnostics.rs`、`contracts/dimensions.rs`、`contracts/dpy.rs`、`contracts/layout.rs`、`contracts/lookup.rs`、`contracts/mod.rs`、`contracts/restored_reader.rs`、`contracts/route_limits.rs`、`contracts/similarity.rs`、`pairs_pixels.rs`、`pairs_round.rs`、`reverse_search/resume.rs`。
- 同步后 runner `native/` 文件数 **288**，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`；门禁结束后再次校验仍为 **288** 且 `missing/extras/hashMismatches=0`。
- 主工作区 288 个候选源文件门禁前后 SHA-256 对比：`changed=0`，同步与门禁未改动主工作区候选源码。
- `D:\tmp\r275-l2-runner\target\` 未被清空或修改：门禁前后均为 **2,115** 文件、**634,911,180 B**，最新写入时间保持 `2026-12-27T11:02:15.4458649Z`。

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **288** 项。
- 非豁免检查：**287** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用既有非代码锁文件豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**。
- 本批变动文件中最大：`native/tests/pairs_round.rs`，**16,148 B**，符合上限。

## native-l0 检查

- 初检（构建前）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,054 ms**。
- 终检（release 构建后）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,050 ms**。
- 被测二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。
- 该检查覆盖 scope 清单逐项大小、尾随空白、可变状态 `@state-holder` 登记、Rust 源码禁止边界及目录无额外/缺失/重复文件。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**2,077 ms**（复用既有缓存，cargo 报告 `Finished release profile in 0.96s`）。
- 诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。本批未改产品源码，两产物哈希与 B37 一致。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**101**；总耗时：**512,701 ms**（8 分 32.7 秒；测试阶段重新编译 `r275-lab` 用时 38.04 s）。
- 测试套件：**27** 个 `test result` 汇总；**3,207 passed / 1 failed / 0 ignored / 0 measured / 0 filtered**（总计 **3,208**），命名测试通过行 **3,207**，失败行 **1**。
- 分层结果：
  - `tests\parity.rs`：**2,104/2,104 PASS**，369.17 s。
  - `tests\ledger.rs`：**855/855 PASS**，0.86 s。
  - 其余套件合计：**248/249 PASS**（1 失败即 `tests\pairs_pixels.rs` 中的失败项）。
- B38 新增 15 个测试（6 个新文件）：**14 PASS / 1 FAIL**。通过：`contracts::dimensions::nested` 2 项、`contracts::import_selection` 2 项、`contracts::mixed_arrivals` 3 项、`decoding` 2 项、`history` 2 项、`recovery` 3 项。
- 唯一失败项：`decoding::same_length_and_midpoint_do_not_identify_a_replaced_image`（`tests\pairs_pixels.rs` 测试二进制，来源 `native/tests/pairs_pixels/decoding.rs`）。
  - 失败位置：`tests\pairs_pixels.rs:20:5`（`metrics` 辅助函数断言 CLI 退出成功），stderr：`Error: "download_incomplete"`。
  - 单测过滤重跑：`cargo test --release --locked --manifest-path native/Cargo.toml --test pairs_pixels -- decoding::same_length_and_midpoint_do_not_identify_a_replaced_image --nocapture`，退出码 **101**，`0 passed; 1 failed; 7 filtered out`，稳定复现（日志 `logs/b38-01-repro.{stdout,stderr}.log`）。
  - 事实定位：该测试在 `native/tests/pairs_pixels/decoding.rs:18` 将正常 PNG 用 `bytes.resize(32768, 0)` 补零到 32,768 B 后再调用 `matrix fingerprint same.png`；`native/src/media.rs:108-115` 对 `ImageFormat::Png` 要求字节以 IEND 块 `\0\0\0\0IEND\xaeB\x60\x82` 结尾，否则返回 `download_incomplete`。补零后的样本不再以 IEND 结尾，CLI 非零退出，测试在 `metrics` 处断言失败。此处仅记录事实，未修改产品代码或测试源码，需由 Astra/裁决方确认是测试样本构造与 PNG 完整性校验的契约冲突，还是实现缺陷。
- 诊断：构建 **0 warning / 0 error**；测试日志 **0 warning**、3 条错误行（`Error: "download_incomplete"`、`error: test failed, to rerun pass --test pairs_pixels`、`error: 1 target failed:`）、1 条 panic 行（即上述失败测试），均来自唯一失败项，无其他错误或 panic。

## 生产边界与缓存保护

- 独立编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\` 被复用：文件数门禁前后均为 **6,232**，字节数 **3,096,772,063 → 3,096,901,911**（+129,848 B，来自测试阶段重新链接的测试二进制），最新写入时间更新为 `2026-12-27T21:35:46.8593406Z`。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后均为 **443** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码、测试源码或生产数据；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b38-20261228/`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b38-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`、`logs/b38-01-repro.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-after.json`、`native-size.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`

FAIL：Rust-only 门禁未通过；文件大小门禁 288/288（超限 0），native-l0 288/288，cargo test --release 3,207/3,208，失败 1 项（decoding::same_length_and_midpoint_do_not_identify_a_replaced_image，Error: "download_incomplete"）。