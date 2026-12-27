# Group 独立 Rust 门禁事实报告（B37 复跑）

- 执行时间：2026-12-28 05:02–05:12 CST（UTC 2026-12-27T21:02:30Z–21:12:32Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `3654bf5e` 加当前未提交 B37 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b37.txt`（282 项，SHA-256 `FC217A501DF6AA61FC39F38FF4DAA1131234FE638E3EA5A155BEB59775A1ABA3`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**PASS（B37 Rust-only 门禁）。** 文件大小门禁通过；`native-l0` 初检与构建后终检均为 **282/282 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**3,180/3,180 通过，0 失败，0 ignored**。上轮唯一失败项 B37-10 已转为 `ok`。

## 增量同步与隔离校验

- 同步前扫描：scope 282 项，重复 0，源文件缺失 0；主工作区与 runner 仅 `native/tests/contracts/restored_reader.rs` 哈希不同。
- 仅按 `scope-b37.txt` 同步：实际复制 **1** 项（`native/tests/contracts/restored_reader.rs`，2,560 B → 2,743 B；SHA-256 `1E597AD2F3DCD996A5B3334509F8AC7012BA92E4B5D8277BD999576F92CF4174` → `6BCBD1E34BDA2D89F36F25A938FB7CCDBAB6E4F44AE9556F834C9325BD707283`），未改 **281** 项，缺失源 **0** 项。
- 变更核对：Astra 的 B37-10 修正仅调整该测试的数据准备与断言顺序：先将 `released` 记录置为 `settled` 并推进 `work_id=45`，翻到第 2/4 页后再推进 `work_id=46/47`，随后分别验证 `daily` 与手动导出两条备份路径恢复后仍保留全部页面并显示新站记录。
- 同步后 runner `native/` 文件数 **282**，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`；门禁结束后再次校验仍为 **282** 且 `missing/extras/hashMismatches=0`。
- 主工作区 282 个候选源文件门禁前后 SHA-256 对比：`changed=0`，同步与门禁未改动主工作区候选源码。

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **282** 项。
- 非豁免检查：**281** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用既有非代码锁文件豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**。
- 修正后的 `native/tests/contracts/restored_reader.rs` 为 **2,743 B**，符合上限。

## native-l0 检查

- 初检（构建前）：退出码 **0**，stdout `OK` 行 **282**，非 `OK` 行 **0**，耗时 **1,046 ms**。
- 终检（release 构建后）：退出码 **0**，stdout `OK` 行 **282**，非 `OK` 行 **0**，耗时 **1,050 ms**。
- 被测二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。
- 该检查覆盖 scope 清单逐项大小、尾随空白、可变状态 `@state-holder` 登记、Rust 源码禁止边界及目录无额外/缺失/重复文件。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**2,100 ms**（复用既有缓存，cargo 报告 `Finished release profile in 1.11s`）。
- 诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**491,579 ms**（8 分 11.6 秒；测试阶段重新编译 `r275-lab` 用时 33.99 s）。
- 测试套件：**27** 个 `test result` 汇总；**3,180 passed / 0 failed / 0 ignored / 0 measured / 0 filtered**，命名测试通过行 **3,180**，失败行 **0**。
- 分层结果：
  - `tests\parity.rs`：**2,086/2,086 PASS**，359.22 s。
  - `tests\ledger.rs`：**855/855 PASS**，0.88 s。
  - 其余套件合计：**239/239 PASS**。
- B37-10 目标测试：`contracts::restored_reader::a_read_batch_stays_read_and_a_newer_batch_survives_both_backup_paths ... ok`。
- 诊断：测试日志 **0 warning / 0 error / 0 panic**；构建日志 **0 warning / 0 error**。
- 上轮结果对照：上轮为 **3,179/3,180**，唯一失败即上述 B37-10 测试；本轮该测试转绿，全量 **3,180/3,180** 通过，无失败项。

## 生产边界与缓存保护

- `D:\tmp\r275-l2-runner\target\` 完整保留：门禁前后均为 **2,115** 文件、**634,911,180 B**，最新写入时间保持 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- 独立编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\` 被复用：门禁前后均为 **6,232** 文件、**3,096,772,063 B**（文件数/字节数增量 0），cargo 在测试阶段更新其最新写入时间至 `2026-12-27T21:03:32.2907517Z`。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后均为 **440** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码、测试源码或生产数据；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b37-rerun-20261228/`，旧版报告已备份为该目录下 `prior-group-rust-b37-report.md`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b37-rerun-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-after.json`、`native-size.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`
- 历史报告备份：`prior-group-rust-b37-report.md`

PASS：Rust-only 门禁通过；文件大小门禁 282/282（超限 0），native-l0 282/282，cargo test --release 3,180/3,180，失败 0。
