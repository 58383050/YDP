# Group 独立 Rust 门禁事实报告（B40）

- 执行时间：2026-12-28 06:34:58–06:45:28 CST（UTC 2026-12-27T22:34:58Z–22:45:28Z），另含单测复跑与 probe
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，HEAD `4b6ec185` 加当前未提交 B40 工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 范围清单：`artifacts/refactor/pure-rust-parity/scope-b40.txt`（289 项，SHA-256 `EFEB838D7CEA51CEEE8618AA774F681DC761E6ED5D6D21C589E2CDA76E80BDD5`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`--locked`、`CARGO_BUILD_JOBS=4`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 未清空、未修改
- 本轮严格只执行 Rust 门禁：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建

## 结论

**FAIL（B40 Rust-only 门禁）。** 文件大小门禁通过（0 超限）；`native-l0` 初检与构建后终检均为 **289/289 PASS**；Rust release 构建退出 0 且 0 warning / 0 error；全量 `cargo test --release` 退出 **101**，**3,244/3,245 通过，1 失败，0 ignored**。唯一失败为 B40 新增契约测试 **B40-12**：`contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor`。B40 的 15 个新增契约测试 **14/15 PASS，1 失败**。

## 增量同步与隔离校验

- 同步前扫描：scope 289 项，重复 0，源文件缺失 0；主工作区与 runner 有 **6** 项哈希不同（其中 `native/tests/contracts/catalog/proxy_routes.rs` 为 runner 缺失），与 Astra B40 仅改 6 个测试文件（5 改 + 1 新增）一致。
- 仅按 `scope-b40.txt` 同步：实际复制 **6** 项，未改 **283** 项，缺失源 **0** 项；同步过程中未清空或重建 runner，未触碰 `target/`。
- 变更核对：主工作区 B40 差异为 6 个测试文件（`git diff` 已跟踪 5 文件 `+292/-16`，另 1 个未跟踪新增 `native/tests/contracts/catalog/proxy_routes.rs`），产品源码未改（`git status -- native` 仅 `native/tests/`）。
- 同步后 runner `native/` 文件数 **289**，与 scope 对比 `missing=0`、`extras=0`、`hashMismatches=0`；门禁结束后再次校验仍为 **289** 且 `missing/extras/hashMismatches=0`。
- 主工作区 289 个候选源文件门禁前后 SHA-256 对比：`changed=0`；同步与门禁未改动主工作区候选源码。

| 同步文件 | 大小（前→后） | SHA-256（前→后） |
| --- | ---: | --- |
| `native/tests/contracts/album_sources.rs` | 4,306 → 6,060 B | `E26ECC9A60BD18C0E45C273D3BDA24283C4275C0CA271518EE3402ADCFE73BD2` → `48FA5D2C859D37351F5B04645E56FC9FC2FD126F9CC0ED6AEC51E8D8D2C87436` |
| `native/tests/contracts/catalog.rs` | 13,113 → 17,112 B | `6969B3AC6676B4F94E21469C72A5E6323397963FF73BA84444C385252D06FF39` → `11B1C7381AE3A01888900CB1DDAAB176A6FB81C7302974997A96F5B2ED755E8E` |
| `native/tests/contracts/catalog/proxy_routes.rs` | 新增 → 3,138 B | — → `FEB56EFA15171D1F0B64A64D470F5DD7D0BB9354A3D05FFD01BC0351A7EA46F8` |
| `native/tests/contracts/dimensions/combined.rs` | 2,994 → 5,466 B | `49435CB0981561F010717FAA6D1E0A87C6ABABF1B4EA3D2A76C98E1297C0DA5C` → `E0B4DE0830C5D3FD3C60EB72C07CC869E8C9D7B71C969AE302FCB949209D8FCD` |
| `native/tests/contracts/foreground_catalog.rs` | 11,174 → 12,225 B | `B060EAE6F6B8FA8AFD516FEFFE1BF8020D3F042E580DAC6F4018305698CB8743` → `CAEF9F20D60E31B3FF4DD25D60F470D9A80456ED8D2478D7F5B11E45776E4A4F` |
| `native/tests/contracts/identity.rs` | 14,580 → 18,359 B | `DA00A54D878F660C7A60240E304DF959A63132665D2532EE7CA8B560FD2B8429` → `FDE94FB5A7F11A6E53270FA73F34058762DFA3422891AD42A3CE3AD1EB9425C3` |

## 文件大小门禁（<= 20 KB）

- 上限：**20,000 B**；检查范围：scope 内 **289** 项。
- 非豁免检查：**288** 项；豁免：**1** 项（`native/Cargo.lock`，104,558 B，沿用既有非代码锁文件豁免）。
- 超限：**0** 项；声明大小与实际大小不一致：**0** 项。
- 最大非豁免文件：`native/tests/download.rs`，**19,804 B**。
- 本批变动文件中最大：`native/tests/contracts/identity.rs`，**18,359 B**；6 个变动文件全部低于 20,000 B。

## native-l0 检查

- 初检（构建前）：退出码 **0**，stdout `OK` 行 **289**，非 `OK` 行 **0**，耗时 **173 ms**。
- 终检（release 构建后）：退出码 **0**，stdout `OK` 行 **289**，非 `OK` 行 **0**，耗时 **155 ms**。
- 被测二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`。
- 该检查覆盖 scope 清单逐项大小、尾随空白、可变状态 `@state-holder` 登记、Rust 源码禁止边界及目录无额外/缺失/重复文件。

## Rust release 构建

- 命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**0**；总耗时：**1,144 ms**（复用既有缓存，cargo 报告 `Finished release profile [optimized] target(s) in 1.06s`）。
- 诊断：**0 warning / 0 error**。
- 产物：`r275-lab.exe` 41,827,840 B（SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`）；`native-l0.exe` 1,549,824 B（SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`）。本批未改产品源码，两产物哈希与 B39 一致。

## 全量 Rust 测试

- 命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`（cwd：`D:\tmp\r275-l2-runner`）。
- 退出码：**101**；总耗时：**518,243 ms**（8 分 38.2 秒）。
- 测试套件：**27** 个 `test result` 汇总；**3,244 passed / 1 failed / 0 ignored / 0 measured / 0 filtered**（总计 **3,245**），命名测试通过行 **3,244**，失败行 **1**。
- 分层结果：
  - `tests\parity.rs`：**2,133/2,134 PASS，1 FAILED**，380.38 s（较 B39 的 2,119 增加 15，含 B40 新增 15 项）。
  - `tests\ledger.rs`：**855/855 PASS**，0.91 s。
  - 其余套件合计：**256/256 PASS**（与 B39 持平）；3 个单元测试目标与 1 个 doctest 汇总均为 0 测试。
- B40 契约测试：按 `astra-b40/contracts.csv` 的 15 个唯一测试名核对，**14/15 PASS**，`newTestsMissing=["leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor"]`，失败 **1**。
  - 通过 14 项：`album_sources`（2）、`catalog`（3）、`catalog::proxy_routes`（2）、`dimensions::combined`（3）、`foreground_catalog` 其余 2 项（`similarity_jumps_stay_interactive_while_the_catalog_is_waiting`、`cancelling_a_marker_prompt_during_rescan_restores_page_navigation`）、`identity`（2）。
  - 失败 1 项：`contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor`（B40-12）。
- 诊断：构建 **0 warning / 0 error**；测试日志 **0 warning / 3 error / 1 panic**（错误为失败子进程 `Error: "没有可见控件 Y 121"` 及 cargo 的 2 行失败汇总）。
- 对照 B39：由 **3,230/3,230** 变为 **3,244/3,245**，新增 **15** 项测试中 14 通过、1 失败。

## 失败项事实（B40-12）

- 测试：`contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor`（`native/tests/contracts/foreground_catalog.rs:337-343`；`contracts.csv` ID `B40-12`，SourceKeys `F039:103 F462:7`，Expected「切走旧详情后尾页及邻图可画出」）。
- 动作序列：`for operation in ["run","rescan"]` 调用 `during_request(operation, &["open","right","visible=Y 2","back","next","next","next","open","visible=Y 121","right","visible=Y 122","left","visible=Y 121"], &["page=4/4 count=40 first=121 ","detail=121 "])`。
- 全量运行失败现象：`logs/rust-test.stderr.log:369` 子进程输出 `Error: "没有可见控件 Y 121"`；随后测试线程 panic 于 `tests\contracts\foreground_catalog.rs:290:34: no foreground checkpoint`（`during_request` 的 `frames.next().expect(...)`，子进程提前报错退出后不再输出 checkpoint）。
- 单独复跑（确定性，非偶发）：`cargo test --release --locked --manifest-path native/Cargo.toml --test parity contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor -- --nocapture` → 退出 **101**，`0 passed; 1 failed; ... 2133 filtered out`，**0.81 s**（证据：`rerun-single.ps1`、`logs/rerun-single.log`）。
- 手工 probe（隔离临时库 `D:\tmp\b40-probe-1`，`r275-lab.exe seed src/server/db/migrations` 后执行同一 headless 动作序列）：`right` 后帧 `detail=122`，紧随的 `left` 后帧仍为 `detail=122`，下一步 `visible=Y 121` 报 `Error: "没有可见控件 Y 121"`。即 `left` 未产生从 122 回 121 的导航。
- 事实关联（供 Astra 归因，非 Group 结论）：`native/src/gallery/preview.rs:41-43` 的 `admit()` 要求同一键导航间隔 `now - t >= 0.5` 秒；replay 仅在 `idle` 动作时把 `input.time` 前进 4 秒（`native/src/gallery/replay.rs:138-141`）。该新测试在 `right` 与 `left` 之间未插入 `idle`（对比既有通过用例 `native/tests/contracts/foreground_catalog.rs:247`、`native/tests/browsing.rs:56` 均在 right→left 之间插入 `idle`），`left` 因 0.5 s 节流被拒绝。是否调整测试或产品由 Astra/主控裁决，Group 未改动任何测试或产品文件。

## 生产边界与缓存保护

- `D:\tmp\r275-l2-runner\target\` 完整保留：门禁前后均为 **2,115** 文件、**634,911,180 B**，最新写入时间保持 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改（原始 JSON 文本相等，见 `boundary-verification.json`）。
- 独立编译缓存 `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\` 被复用：文件数门禁前后均为 **6,232**，字节数 **3,097,021,719 → 3,097,078,717**（+56,998 B，来自测试二进制重建/链接），最新写入时间更新为 `2026-12-27T22:35:43.5537354Z`。
- 主工作区 `.data\r275.db`：门禁前后长度均为 **8,794,128,384 B**，mtime 均为 `2026-12-27T05:24:04.4182478Z`，未修改。
  - 说明：`poststate.json` 的 `productionDbUnchanged=false` 与 `cache-comparison.json` 的 `targetLatestWriteUnchanged=false` 是 PowerShell 7 `ConvertFrom-Json` 把 ISO 时间串自动转成 DateTime 后与字符串比较产生的假阴性；原始文本逐字节相等，已在 `boundary-verification.json` 中复核为 `productionDbRawEqual=true`、`targetRawEqual=true`。
- 3001 端口监听数：门禁前后均为 **0**；未启动、停止或重启生产服务。
- 主工作区 `git status --short --branch`：门禁前后（报告写入前）均为 **430** 行，差异 **0**；未暂存、未提交、未发布、未清理并行工作区文件。
- 本轮未修改任何产品代码、测试源码或生产数据；新增证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b40-20261228/`，本报告写入新路径 `artifacts/refactor/pure-rust-parity/group-rust-b40-report.md`。
- 附带临时 probe 目录 `D:\tmp\b40-probe-1`（隔离临时库，不在工作区，未删除）。

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b40-20261228/`：

- 脚本：`phase1-sync.ps1`、`run-gate.ps1`、`phase2-post.ps1`、`rerun-single.ps1`
- 日志：`logs/phase1-sync.log`、`logs/run-gate.log`、`logs/phase2-post.log`、`logs/native-l0-initial.{stdout,stderr}.log`、`logs/native-l0-final.{stdout,stderr}.log`、`logs/rust-build.{stdout,stderr}.log`、`logs/rust-test.{stdout,stderr}.log`、`logs/rerun-single.log`
- 同步与边界 JSON：`prestate.json`、`poststate.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`candidate-hashes-before.json`、`candidate-hashes-after.json`、`candidate-hashes-comparison.json`、`runner-after.json`、`native-size.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`boundary-verification.json`、`git-status-comparison.json`
- 构建与测试 JSON：`toolchain.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`binaries.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`

FAIL：Rust-only 门禁未通过；文件大小门禁 289/289（超限 0），native-l0 289/289，cargo test --release 3,244/3,245，失败 1（B40-12 contracts::foreground_catalog::leaving_an_old_detail_for_the_last_page_paints_only_the_current_neighbor）。