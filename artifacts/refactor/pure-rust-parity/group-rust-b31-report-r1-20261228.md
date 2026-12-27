# Group 级 Rust 门禁事实报告（B31）

2026-12-28 01:21–01:31 CST · Group（`group/group`）· HEAD `44046a3` 加当前未提交 B31 工作区 · Rust `1.100.1`

## 结论

**FAIL（B31 Rust-only 门禁）。** 本轮严格只执行 Rust 门禁，未运行任何 Node 测试、浏览器测试或 Node 行为测试。固定隔离目录 `D:\tmp\r275-l2-runner` 按 `scope-b31.txt` 增量同步 258 项：复制哈希变化 4 项、补齐缺失 5 项，其余 249 项未改动，同步后与门禁后 runner `native/` 均为 258 项，`missing/extras/hashMismatches=0`。20,000 B 文件大小门禁检查 258 项（非豁免 257 项），超限 0，最大 19,804 B（`native/tests/download.rs`），`native/Cargo.lock` 沿用既有豁免规则；`native-l0` 初检与终检均为 **258/258 PASS**；Rust release 构建退出 0、0 warning / 0 error；全量 `cargo test --release` 退出 101，**2,162/2,163 通过，1 失败，0 ignored**，其中 `parity` **1,928/1,929** 通过、1 失败。唯一失败项为 B31 新增的 `contracts::inventory::dashboard::dashboard_returns_to_detail`（EA-277-06），单项复跑可稳定复现。B30 既有 2,053 项全部保持通过（missing 0）；B31 新增 110 项中 109 项通过、1 项失败。生产库哈希与 3001 端口监听状态前后不变；未暂存、提交、发布或清理并行工作区改动。

## 执行范围与环境

- 主工作区：`D:\program files\tools\codeg-YDP`
- 固定隔离目录：`D:\tmp\r275-l2-runner`
- 同步清单：`artifacts/refactor/pure-rust-parity/scope-b31.txt`（258 项，去重后 258，SHA-256 `4C5A0CD2B0FB365DAF40580E4181AC797FE985E8BE613F324E0F11793AF33DEB`）
- 相对 `scope-b30.txt`：新增 5 项、变更 4 项、移除 0 项
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；离线、`--locked`、`CARGO_BUILD_JOBS=4`
- 构建缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；隔离目录既有 `D:\tmp\r275-l2-runner\target\` 保留且未清空、未删除
- 本轮修复来源：Astra 的 B31 纯 Rust 契约测试迁移（[astra-test-migration-b31.md](astra-test-migration-b31.md)）；相对 runner 复制 9 项（4 项哈希变化 + 5 项新增）
- 本轮未修改任何 `native/` 产品、测试源码或生产数据；仅在隔离目录执行同步、构建与测试，并在主工作区新证据路径写入事实记录

## 增量同步与哈希校验

- 逐项比较主工作区与 runner 的 SHA-256，仅复制哈希不一致或缺失的清单文件：
  - 哈希变化复制 4 项：
    - `native/tests/contracts/catalog/admissions.rs`（11,322 B；`AA3EA081AF48…` → `B9F9F4C5A641…`）
    - `native/tests/contracts/catalog/endpoints.rs`（9,918 B；`A95EE19D37F9…` → `495A8B674F5D…`）
    - `native/tests/contracts/catalog.rs`（10,263 B；`EA8A25CBD32F…` → `EB608BBDE487…`）
    - `native/tests/contracts/inventory.rs`（7,790 B；`2C72654810AF…` → `A68D4907E400…`）
  - 缺失补齐 5 项：
    - `native/tests/contracts/catalog/batch_evidence.rs`（5,964 B；`24ECB88B14D1507AAAD4F38F29DC3D48C575C3E51A13608A671D496BB23BFA1A`）
    - `native/tests/contracts/catalog/checkpoints.rs`（5,813 B；`263DE3854206D6D4F2C230040EC9B75C5A718EF53A7E061E6212236C6EB893B7`）
    - `native/tests/contracts/catalog/ownership.rs`（6,624 B；`FE38C2AA9366AFF6A911339DBB04F089CBBC49E55362C3296F07FD058A7DAA32`）
    - `native/tests/contracts/inventory/dashboard.rs`（5,370 B；`B95477ABE1F74E7B763A8C771D8C55D3AF90333D1C249EF525C84DC3EEC7CA9B`）
    - `native/tests/contracts/inventory/selected_task.rs`（6,336 B；`8BA0F2329F83D6D4EA0C017C7CA80F9D770B450E3AFB049F8987B19A230C252F`）
  - 未改动 249 项；源文件缺失 0，清单重复路径 0
- 同步后校验：runner `native/` 258 项；`missing=0`、`extras=0`、`hashMismatches=0`
- 门禁后复核：runner `native/` 258 项；`missing=0`、`extras=0`、`hashMismatches=0`；主工作区 258 项候选哈希较门禁前变化 0

## 文件大小门禁（<= 20,000 B）

- 检查清单 258 项；非豁免 257 项，豁免 1 项（`native/Cargo.lock`，104,558 B，沿用既有豁免规则）
- 超限 0；清单声明长度与实际长度不匹配 0
- 最大非豁免文件：`native/tests/download.rs`，19,804 B（声明 19,804 B）
- 本轮 9 个同步文件均未超限：`catalog/admissions.rs` 11,322 B、`catalog/batch_evidence.rs` 5,964 B、`catalog/checkpoints.rs` 5,813 B、`catalog/endpoints.rs` 9,918 B、`catalog/ownership.rs` 6,624 B、`catalog.rs` 10,263 B、`inventory/dashboard.rs` 5,370 B、`inventory/selected_task.rs` 6,336 B、`inventory.rs` 7,790 B

## native-l0 检查

- 初检（既有 release 二进制）：退出 0，**258/258 OK**，非 OK 行 0，耗时 1,111 ms
- 终检（release 构建后）：退出 0，**258/258 OK**，非 OK 行 0，耗时 1,050 ms
- 检查二进制：`D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\release\native-l0.exe`，1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`

## Rust release 构建与全量测试

- 构建命令：`cargo build --release --locked --manifest-path native/Cargo.toml --bins --example observe`
  - 退出码 0，耗时 2,100 ms（cargo 输出 `Finished release profile ... in 1.60s`）
  - 诊断：warning 0，error 0
  - 产物：`r275-lab.exe` 41,827,840 B，SHA-256 `5A8FCCE02562328FBC58BAC1F163534CAF8AE4C229EE0EF4DD4FA81996FC3254`；`native-l0.exe` 1,549,824 B，SHA-256 `1AD20A224873EF6F975B34E115DE58178AD94B525D940525B0FADA0321342D8B`
- 测试命令：`cargo test --release --locked --manifest-path native/Cargo.toml --no-fail-fast -- --nocapture`
  - 退出码 101，耗时 443,030 ms（约 7 分 23 秒）
  - 26 个 suite，**2,162 passed / 1 failed / 0 ignored / 2,163 total**；命名通过行 2,162，命名失败行 1
  - `contracts::*`（parity）：**1,928 passed / 1 failed / 1,929 total**
  - 诊断：warning 0；error 行 3（子进程 `Error: "没有可见控件 Y 41"`、`error: test failed, to rerun pass --test parity`、`error: 1 target failed:`）；panic 1（`tests\desktop_fixture\mod.rs:12:5`）
- 非零测试 suite 分布：`authorization` 3、`combined` 4、`crawl` 10、`crawl_catalog` 6、`desktop` 6、`download` 92、`gallery` 15、`gate` 1、`latency` 1、`login` 3、`matrix` 9、`pairs_pixels` 3、`pairs_round` 8、`parity` 1,928 通过 / 1 失败、`projection` 4、`review` 6、`review_misc` 29、`scale` 1、`static_formats` 2、`storage` 13、`storage_full` 5、`storage_package` 13；零测试 suite：`src/lib.rs`、`src/bin/native-l0.rs`、`src/main.rs`、`doc-tests/r275_lab`

## 失败项详情

- 失败用例：`contracts::inventory::dashboard::dashboard_returns_to_detail`
  - 来源：`native/tests/contracts/inventory/dashboard.rs#L67`（EA-277-06，B31 新增；[contracts.csv](astra-b31/contracts.csv) 中唯一失败入口）
  - 动作序列：`["next","click=900,32",LIST,"back","click=944,32",EMPTY,"back",DASH,JOB,DASH,PAGE,"open","visible=Y 41","back",DASH,RUN,"back","open","visible=Y 41"]`，期望末帧含 `detail=41 `
  - 实测过程（子进程 stderr 帧序列）：首次 `open` 正常进入详情（`detail=41 similar= image=Y tags=Y original=false … visible=1 visited=1`）；`back` 返回列表（`panel=None … visible=18 visited=1`）；随后 `DASH` 打开抓取面板（`panel=Some(Crawl)`），`RUN` 断言通过，`back` 关闭面板回到 `panel=None`；再次 `open` 后帧状态为 `panel=Some(Crawl)` 而非详情，最终 `visible=Y 41` 断言失败
  - 报错：子进程 `Error: "没有可见控件 Y 41"`；测试夹具 `run()` 断言失败于 `tests\desktop_fixture\mod.rs:12:5`
  - 复现性：单项复跑 `cargo test --release --locked --manifest-path native/Cargo.toml --test parity -- --nocapture dashboard_returns_to_detail` 退出 101，`0 passed; 1 failed; 0 ignored; 0 measured; 1928 filtered out`，stderr 报错与末段帧序列一致（耗时 2,196 ms）

## B31 契约与回归对比

- B31 契约（`astra-b31/contracts.csv`，109 个唯一入口）：**108 通过 / 1 失败 / 0 缺失**；EA 关联行 **109 行，108 通过，1 失败**
  - 失败：`contracts::inventory::dashboard::dashboard_returns_to_detail`（EA-277-06）
- B31 新增 parity 用例共 **110 项**（较 B30 基线新增）：**109 通过 / 1 失败**
  - 模块分布：`contracts::catalog::admissions` 1、`contracts::catalog::batch_evidence` 22、`contracts::catalog::checkpoints` 12、`contracts::catalog::endpoints` 6、`contracts::catalog::ownership` 19、`contracts::inventory::dashboard` 19、`contracts::inventory::selected_task` 31
  - 其中 1 项补充入口 `contracts::inventory::dashboard::scrolled_covers_survive_both_dashboard_exits_without_reupload` 不在 `contracts.csv` 中，实测通过
- 与 B30 基线（[group-rust-b30-rerun-20261228](group-rust-b30-rerun-20261228/)）对比：B30 既有 2,053 项全部保留通过（`missing=0`），`prevFailed=0`；新增 109 通过 / 1 失败
- 与 B29 基线对比：B29 既有 1,935 项全部保留通过（`missing=0`）；本轮新增 227 通过 / 1 失败

## 生产边界与工作区保护

- 未运行 Node 测试、浏览器测试或 Node 行为测试；本轮只执行 PowerShell 增量同步/哈希/大小检查、`native-l0`、`cargo build --release`、`cargo test --release` 及 1 次 Rust 单项诊断复跑
- 未修改 `.data/r275.db`：门禁前后长度均为 8,794,128,384 B，mtime 均为 `2026-12-27T05:24:04.4182478Z`，SHA-256 均为 `81D03F8D57D48C174BC34824203C4570C0CFFB4C411CE751B6D8137AA0370213`
- 未启动、停止或重启生产服务；3001 端口监听前后均为 0
- 主工作区 `git status --short --branch` 门禁前后均为 433 行，差异 0；未暂存、提交、发布或清理并行工作区改动
- 隔离目录既有 `target/` 前后均为 2,115 文件 / 634,911,180 B，未清空、未删除；`tmp\pure-rust-parity-target` 前后均为 6,225 文件，字节数 3,094,351,325 → 3,094,568,731（+217,406 B，文件数变化 0）

## 证据索引

本轮全部证据位于新路径 [group-rust-b31-20261228](group-rust-b31-20261228/)：脚本 [phase1-sync.ps1](group-rust-b31-20261228/phase1-sync.ps1)、[run-gate.ps1](group-rust-b31-20261228/run-gate.ps1)、[phase2-post.ps1](group-rust-b31-20261228/phase2-post.ps1)；日志目录 [logs/](group-rust-b31-20261228/logs/)（`native-l0-initial/final`、`rust-build`、`rust-test`、`rust-test-single-dashboard` 的 stdout/stderr）；结果 JSON 包括 `prestate.json`、`poststate.json`、`scope-summary.json`、`sync.json`、`sync-verification.json`、`sync-verification-after.json`、`native-size.json`、`native-l0-initial.json`、`native-l0-final.json`、`rust-build.json`、`rust-test.json`、`rust-results.json`、`rust-diagnostics.json`、`rust-build-diagnostics.json`、`b31-contracts-results.json`、`previous-b30-tests-results.json`、`previous-b29-tests-results.json`、`candidate-hashes-before.json`、`candidate-hashes-after-gate.json`、`cache-before.json`、`cache-after.json`、`cache-comparison.json`、`git-status-comparison.json`、`runner-before.json`、`runner-after.json`、`binaries.json`。上一轮 B30 报告 [group-rust-b30-report.md](group-rust-b30-report.md) 及其证据目录未改动。

## 最终判定

**FAIL（B31 Rust-only 门禁）。** 固定 runner 按 `scope-b31` 增量同步 258 项（复制 9、未改 249），runner `native/` 258 项且 `missing/extras/hashMismatches=0`；20,000 B 限制检查 258 项（非豁免 257 项）、超限 0、最大 19,804 B；`native-l0` 初检与终检均为 258/258；Rust release 构建退出 0 且无警告无错误；Rust 全量测试退出 101，**2,162/2,163 通过（1 失败，0 ignored），parity 1,928/1,929**；失败项 1：`contracts::inventory::dashboard::dashboard_returns_to_detail`（EA-277-06），单项复跑可复现；B30 既有 2,053 项无回归，B31 新增 110 项中 109 通过；生产库哈希与端口状态前后不变；未运行 Node 测试，未提交未发布。

FAIL：Rust 2,162/2,163 通过（parity 1,928/1,929），native-l0 258/258，20 KB 超限 0，失败项 1：contracts::inventory::dashboard::dashboard_returns_to_detail（EA-277-06）。
