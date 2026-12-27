# Group 独立 Rust 门禁事实报告（B39）

- 执行时间：2026-12-28 06:13:41–06:23:00 CST（UTC 2026-12-27T22:13:41Z–22:23:00Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `513e2823` 加当前未提交 B39 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b39.txt`（288 项，SHA-256 `2A3397D8D175EEB5A0FC547F734D047446B073F425C08A4AE10C5FE17C24360F`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 未清空、未修改
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**PASS（B39 Rust-only 门禁）。** 文件大小门禁通过；`native-l0` 初检与构建后终检均为 **288/288 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **0**，**3,230/3,230 通过，0 失败，0 ignored**；B39 的 22 个新增契约测试 **22/22 PASS**，无失败项。

## 增量同步与隔离校验

- 同步前扫描：scope 288 项，重复 0，源文件缺失 0，runner 缺失 0；主工作区与 runner 有 **9** 项哈希不同，与 Astra B39 仅修改 9 个测试文件的交接一致。
- 仅按 `scope-b39.txt` 同步：实际复制 **9** 项，未改 **279** 项，缺失源 **0** 项；同步过程中未清空或重建 runner，未触碰 `target/`。
- 变更核对：主工作区 B39 差异为 9 个测试文件、`+463/-6` 行，产品源码未改；9 个文件均为 `native/tests/` 下的测试文件。
- 同步后 runner `native/` 文件数 **288**，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`；门禁结束后再次校验仍为 **288** 且 `missing/extras/hashMismatches=0`。
- 主工作区 288 个候选源文件门禁前后 SHA-256 对比：`changed=0`；同步与门禁未改动主工作区候选源码。

| 同步文件 | 大小（前→后） | SHA-256（前→后） |
| --- | ---: | --- |
| `native/tests/contracts/album_sources.rs` | 2,921 → 4,306 B | `00F5F0EE9E7059D807DC93872C88583FCD577D9BFE8367EA85AB100D64B2BF4A` → `E26ECC9A60BD18C0E45C273D3BDA24283C4275C0CA271518EE3402ADCFE73BD2` |
| `native/tests/contracts/catalog.rs` | 10,282 → 13,113 B | `D6CDF449DEBDABC9C64AA4FFC930672E22DBC4179B125659E72AEB43378791D8` → `6969B3AC6676B4F94E21469C72A5E6323397963FF73BA84444C385252D06FF39` |
| `native/tests/contracts/dimensions/editor.rs` | 3,621 → 5,337 B | `0099D08813E097A80B076CEE1E8F066F798EF1DAC8D05FC75D8D0A18E9703BE4` → `D58D4ADEED949BE8EDA9BE3DA80466C0CEFD5016C9342EDF127C20E04F266F1D` |
| `native/tests/contracts/foreground_catalog.rs` | 8,685 → 11,174 B | `8E904F295C16BFCFB7B72C0A3D5FE66969D6BAB62D14FB1DC803EAE1563A36C4` → `B060EAE6F6B8FA8AFD516FEFFE1BF8020D3F042E580DAC6F4018305698CB8743` |
| `native/tests/contracts/identity.rs` | 11,228 → 14,580 B | `02675ACA068EF1B611A5933631D39C070646CDFE7BA38B9F703ECB3DB7EDB7E9` → `DA00A54D878F660C7A60240E304DF959A63132665D2532EE7CA8B560FD2B8429` |
| `native/tests/contracts/route_limits.rs` | 8,647 → 10,322 B | `0F626376FBA88EC3BAD715A630056513D3AEBE1D33523023A0D5A2972C4BC674` → `B3FDA223F735C2E5D9DDDCDD21990429C2EAD261DA6413A2B6C64747D90D90D9` |
| `native/tests/originals/mod.rs` | 6,576 → 9,040 B | `AA94A401E3E2A50745F9279F1A656425B02241A796046AA5EE2C07DA504AB522` → `B8CC0BCF28AA3BD3C7C1B504E3B10C2538B2080F96217F04CBD3DF3AFB027404` |
| `native/tests/pairs_round/history.rs` | 3,419 → 5,685 B | `EE824792C488050D58EA366FE1BA95376C1202C3E873A35A0C4515A966F33602` → `63B191CF619BCCB117A3D6A5E934A07D5D05A1EB9638C6FD4BEC5024EFDED806` |
| `native/tests/reconciliation/mod.rs` | 10,834 → 13,858 B | `4C47B82D231911D52603C02429455A459652EA3DC6D4BA88DAB607129F4EFBF4` → `C1FD32135FE2720407ECCF7F2E89D0A93BAA479BB4EC6268BC6C5B0C1DF9B60E` |

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **288** 项。
- 非豁免检查：**287** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用既有非代码锁文件豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**。
- 本批变动文件中最大：`native/tests/contracts/identity.rs`，**14,580 B**；9 个变动文件全部低于 20,000 B。

## native-l0 检查

- 初检（构建前）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,053 ms**。
- 终检（release 构建后）：退出码 **0**，stdout `OK` 行 **288**，非 `OK` 行 **0**，耗时 **1,058 ms**。
- 被测二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。
- 该检查覆盖 scope 清单逐项大小、尾随空白、可变状态 `@state-holder` 登记、Rust 源码禁止边界及目录无额外/缺失/重复文件。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**2,081 ms**（复用既有缓存，cargo 报告 `Finished release profile [optimized] target(s) in 0.98s`）。
- 诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。本批未改产品源码，两产物哈希与 B38 一致。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**515,714 ms**（8 分 35.7 秒）。
- 测试套件：**27** 个 `test result` 汇总；**3,230 passed / 0 failed / 0 ignored / 0 measured / 0 filtered**（总计 **3,230**），命名测试通过行 **3,230**，失败行 **0**。
- 分层结果：
  - `tests\parity.rs`：**2,119/2,119 PASS**，374.11 s（较 B38 的 2,104 增加 15）。
  - `tests\ledger.rs`：**855/855 PASS**，0.94 s。
  - 其余套件合计：**256/256 PASS**（较 B38 的 249 增加 7）；3 个单元测试目标与 1 个 doctest 汇总均为 0 测试。
- B39 契约测试：按 `astra-b39/contracts.csv` 的 22 个唯一测试名核对，**22/22 PASS**，`newTestsMissing=[]`，失败 **0**。
  - `contracts::album_sources`（1）、`contracts::catalog`（2）、`contracts::dimensions::editor`（3）、`contracts::foreground_catalog`（2）、`contracts::identity`（4）、`contracts::route_limits`（3）共 15 项全部通过。
  - `originals`（2）、`history`（3）、`reconciliation`（2）共 7 项全部通过。
- 诊断：构建 **0 warning / 0 error**；测试日志 **0 warning / 0 error / 0 panic**。
- 对照 B38：由 **3,208/3,208** 增至 **3,230/3,230**，新增 **22** 项测试全部通过，无失败项。

## 生产边界与缓存保护

- `D:\tmp\r275-l2-runner\target\` 完整保留：门禁前后均为 **2,115** 文件、**634,911,180 B**，最新写入时间保持 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- 独立编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\` 被复用：文件数门禁前后均为 **6,232**，字节数 **3,096,917,783 → 3,097,021,719**（+103,936 B，来自测试二进制重建/链接），最新写入时间更新为 `2026-12-27T22:14:46.8535194Z`。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`，未修改。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后（报告写入前）均为 **433** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码、测试源码或生产数据；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b39-20261228/`，本报告写入新路径 `artifacts/refactor/pure-rust-parity/group-rust-b39-report.md`。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b39-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`
- 日志：`logs/phase1-sync.{stdout,stderr}.log`、`logs/run-gate.{stdout,stderr}.log`、`logs/phase2-post.{stdout,stderr}.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-after.json`、`native-size.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`

PASS：Rust-only 门禁通过；文件大小门禁 288/288（超限 0），native-l0 288/288，cargo test --release 3,230/3,230，失败 0。
