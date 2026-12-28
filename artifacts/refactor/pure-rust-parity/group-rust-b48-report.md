# Group 独立 Rust 门禁事实报告（B47-fix + B48 合并批次）

- 执行时间：2026-12-28 13:22:39 CST 至 2026-12-28 13:37:35 CST（UTC 2026-12-28T05:22:39Z 至 2026-12-28T05:37:35Z）
- 执行席位：Group（`group/group`）
- 主工作区：`D:\program files\tools\codeg-YDP`，分支 `main...origin/main`，HEAD `b5f40a13` 加同步时未提交工作区
- 固定隔离目录：`D:\tmp\r275-l2-runner`（复用既有目录，保留 `target\` 与编译缓存）
- 范围清单：
  - `artifacts/refactor/pure-rust-parity/scope-b47-fix.txt`（3 项，SHA-256 `E6F8125CE3A6871E2D18533D37D249A7BD41A5CF01D4A885972273F4F4383724`）
  - `artifacts/refactor/pure-rust-parity/scope-b48.txt`（51 项，SHA-256 `3858DEA36929652E1981DE54E637F99383873320C2863940EF10B1870D40345F`）
  - 合并去重后唯一范围 54 项（重叠 0，重复 0）
- 完整清单（`native-l0` 用）：`artifacts/refactor/pure-rust-parity/astra-b48/native-manifest.txt`（308 项，SHA-256 `5364555716FE2C5008F09205A8F84161A8C630D828BB9BDF1FF332F43167D676`）；同步前 runner 对照上轮 `astra-b47/native-manifest.txt`（308 项，SHA-256 `358A650ECFA52B2DA8003EDD75D9B0E9F08A8FA6E711931A97500A22293F22C9`）
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`；`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`
- 编译缓存：`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`；`D:\tmp\r275-l2-runner\target\` 完整保留，未清空、未修改
- 执行目录：`cargo build --release` 与 `cargo test --release` 在 `D:\tmp\r275-l2-runner\native`；`native-l0` 按其程序契约在 `D:\tmp\r275-l2-runner` 读取 `native/`
- 严格边界：未运行任何 Node 测试、Node 行为测试、浏览器测试或前端构建；未修改任何产品源码或测试源码；未提交、未发布；未启动、停止或重启生产服务

## 结论

**FAIL（B47-fix + B48 合并批次纯 Rust 隔离门禁）。**

- 文件大小门禁 **PASS**：305 个 `.rs` 文件全部 <= 20,000 B（超限 0，最大 `native/tests/download.rs` 19,768 B）。
- `native-l0` **PASS**：308/308（exit 0，197 ms）；终检 308/308（exit 0，187 ms）。
- `cargo build --release` **PASS**：exit 0，1.933 s；0 warning / 0 error / 0 panic。
- `cargo test --release` **FAIL**：exit 101，131.666 s；12 个套件，passed=175，failed=1，ignored=0，total=176（在 `tests\gate.rs` 首败后停止）。
- 补充 `cargo test --release --no-fail-fast`（完整事实）：exit 101，666.904 s；28 个套件；passed=3,333，failed=4，ignored=0，measured=0，filtered=0，total=3,337。
- 失败分布于 3 个套件：`tests\gate.rs` 1 项、`tests\latency.rs` 1 项、`tests\parity.rs` 2 项；其余 25 个套件全部通过。
- B47 上轮 15 项失败（chronology 1、display 1、live_search 13）本轮全部通过；B48 新增/收紧断言后共 4 项失败：`astra-test-migration-b48.md` 预先标注“预计可能失败”的 W75、W89 均实测失败，标注“优先隔离复验”的 W90 实测失败，另 W53 实测失败。

## 范围与增量同步

- 同步前主工作区 `native/` 308 个文件，runner `native/` 308 个文件；逐文件 SHA-256 比对差异恰为 54 项，与 `scope-b47-fix.txt`（3 项）+ `scope-b48.txt`（51 项）的并集完全一致（`PreSyncDiffEqualsScope=true`，缺失 0，范围外 0，两侧独有 0）。
- 范围声明字节数与主工作区实际大小不一致 0 项（`ScopeDeclaredMismatch=0`）。
- 同步前 runner `native/` 对照 `astra-b47/native-manifest.txt`：308/308 一致（证明 runner 处于 B47 完成态，未被并行任务改动）。
- 主工作区 `native/` 对照 `astra-b48/native-manifest.txt`：308/308 大小一致（`ManifestCheckRepoB48.Equal=true`）。
- 仅同步这 54 个唯一范围文件：54 项哈希更新（其中 `b47-fix` 3 项、`b48` 51 项），0 项新增，0 项未变；同步后 54 项哈希全部与主工作区一致（`SyncAllMatchRepo=true`）。
- 同步后 runner `native/` 共 308 个文件；与主工作区逐文件比对：diff=0、runner-only=0、repo-only=0；对照 `astra-b48/native-manifest.txt`：missing=0、extras=0、sizeMismatch=0（`RunnerPostVsB48Equal=true`）。
- 同步后逐文件快照见 `group-rust-b48-20261228/runner-after-sync.json`；门禁后复核 changed=0、added=0、removed=0。
- 54 个同步文件全部位于 `native/tests/`（测试源码），未触及产品源码或范围外文件。

## 逐套件测试结果（cargo test --release --no-fail-fast）

| 套件 | 状态 | passed | failed | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: |
| `unittests src\lib.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\bin\native-l0.rs` | ok | 0 | 0 | 0 | 0 |
| `unittests src\main.rs` | ok | 0 | 0 | 0 | 0 |
| `tests\authorization.rs` | ok | 3 | 0 | 3 | 0.27 |
| `tests\b45.rs` | ok | 35 | 0 | 35 | 7.36 |
| `tests\combined.rs` | ok | 4 | 0 | 4 | 2.15 |
| `tests\crawl.rs` | ok | 10 | 0 | 10 | 4.79 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 6 | 7.86 |
| `tests\desktop.rs` | ok | 6 | 0 | 6 | 2.65 |
| `tests\download.rs` | ok | 96 | 0 | 96 | 19.96 |
| `tests\gallery.rs` | ok | 15 | 0 | 15 | 4.41 |
| `tests\gate.rs` | **FAILED** | 0 | 1 | 1 | 0.08 |
| `tests\latency.rs` | **FAILED** | 0 | 1 | 1 | 23.08 |
| `tests\ledger.rs` | ok | 884 | 0 | 884 | 17.99 |
| `tests\login.rs` | ok | 3 | 0 | 3 | 3.94 |
| `tests\matrix.rs` | ok | 9 | 0 | 9 | 1.08 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 8 | 1.97 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 18 | 7.98 |
| `tests\parity.rs` | **FAILED** | 2,158 | 2 | 2,160 | 496.11 |
| `tests\projection.rs` | ok | 4 | 0 | 4 | 1.76 |
| `tests\review.rs` | ok | 6 | 0 | 6 | 2.47 |
| `tests\review_misc.rs` | ok | 34 | 0 | 34 | 19.45 |
| `tests\scale.rs` | ok | 1 | 0 | 1 | 1.60 |
| `tests\static_formats.rs` | ok | 2 | 0 | 2 | 2.65 |
| `tests\storage.rs` | ok | 13 | 0 | 13 | 2.37 |
| `tests\storage_full.rs` | ok | 5 | 0 | 5 | 5.19 |
| `tests\storage_package.rs` | ok | 13 | 0 | 13 | 7.32 |
| `Doc-tests r275_lab` | ok | 0 | 0 | 0 | 0 |
| **合计** | **FAIL** | **3,333** | **4** | **3,337** | 666.904 |

精确命令 `cargo test --release`（fail-fast）实际运行 12 个套件后于 `tests\gate.rs` 停止：passed=175，failed=1，ignored=0，total=176，exit 101，131.666 s。

## 失败用例与错误信息

以下 4 项为 `cargo test --release --no-fail-fast` 完整事实。错误信息逐字摘自原始日志（`group-rust-b48-20261228/logs/rust-test-no-fail-fast.stdout.log`）。

| # | 套件 | 失败用例 | 断言/位置 | 关键错误信息 |
| --- | --- | --- | --- | --- |
| 1 | `tests\gate.rs` | `manifest_rejects_overflow_unknown_owner_and_escapes`（W89） | `tests\gate.rs:35:9` | `assertion `left == right` failed: native/a.rs first line: // @state-holder unregistered_owner`；`left: true` / `right: false` |
| 2 | `tests\latency.rs` | `foreground_progress_during_online_backups_and_rescan`（W90） | `tests\latency.rs:229:5` | `P95 regression >20% (idle/busy us): [("check", 13785, 17721), ("next", 14330, 21206)]` |
| 3 | `tests\parity.rs` | `contracts::catalog::snapshots::changed_tag`（W75） | `tests\contracts\catalog\snapshots.rs:112:13` | `assertion `left == right` failed: EA-609`；`left: (162, Array [String("first")])` / `right: (162, Array [String("updated")])` |
| 4 | `tests\parity.rs` | `contracts::fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row`（W53） | `tests\desktop_fixture\mod.rs:12:5` | `Error: "没有可见控件 Y 41"` |

### 1. `tests\gate.rs::manifest_rejects_overflow_unknown_owner_and_escapes`（W89）

```text
thread 'manifest_rejects_overflow_unknown_owner_and_escapes' (56464) panicked at tests\gate.rs:35:9:
assertion `left == right` failed: native/a.rs first line: // @state-holder unregistered_owner 
  left: true
 right: false
```

- 用例构造 `// @state-holder unregistered_owner` 的未登记持有者，期望 `native-l0` 拒绝（进程失败，`right: false`）；当前 `native-l0` 只检查 `@state-holder` 标记存在即放行，进程成功（`left: true`），断言失败。
- 与 `astra-test-migration-b48.md` 预警一致：“W89 构造未登记的 @state-holder，当前门禁只检查标记是否存在”。

### 2. `tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）

```text
snapshots=245 completed_rescans=8
action=uncheck idle_us=10975 busy_us=9419 change_pct=-14.18 n=200 max_busy_us=30990
action=check idle_us=13785 busy_us=17721 change_pct=28.55 n=200 max_busy_us=25996
action=next idle_us=14330 busy_us=21206 change_pct=47.98 n=200 max_busy_us=32442
action=previous idle_us=10219 busy_us=10460 change_pct=2.36 n=200 max_busy_us=20652
action=detail_and_related idle_us=12846 busy_us=12957 change_pct=0.86 n=200 max_busy_us=22225
action=back idle_us=10181 busy_us=9837 change_pct=-3.38 n=200 max_busy_us=14064

thread 'foreground_progress_during_online_backups_and_rescan' (57628) panicked at tests\latency.rs:229:5:
P95 regression >20% (idle/busy us): [("check", 13785, 17721), ("next", 14330, 21206)]
```

- 六项交互 P95 中，`check`（+28.55%）、`next`（+47.98%）超过 20% 退化线；`uncheck`（-14.18%）、`previous`（+2.36%）、`detail_and_related`（+0.86%）、`back`（-3.38%）在阈值内。

### 3. `tests\parity.rs::contracts::catalog::snapshots::changed_tag`（W75）

```text
EA-609

thread 'contracts::catalog::snapshots::changed_tag' (50220) panicked at tests\contracts\catalog\snapshots.rs:112:13:
assertion `left == right` failed: EA-609
  left: (162, Array [String("first")])
 right: (162, Array [String("updated")])
```

- EA-609 复扫同一 PID 后按站点和 PID 回读作品标签，期望 `["updated"]`，实际仍为 `["first"]`。
- 与 `astra-test-migration-b48.md` 预警一致：“入库流程只在新作品分支写 work_meta，已有作品可能仍保留旧标签”。

### 4. `tests\parity.rs::contracts::fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row`（W53）

```text
peak=344064 uploads=2 offset=0 page=1/1 count=2 first=42 painted=true artist=Artist 5 theme=light layout=masonry panel=None fullscreen=false visible=2 visited=0 
peak=344064 uploads=2 offset=0 page=1/1 count=2 first=42 painted=true artist=Artist 5 theme=light layout=masonry panel=Some(Artists) fullscreen=false visible=2 visited=0 
peak=344064 uploads=2 offset=0 page=1/1 count=2 first=42 painted=true artist=Artist 5 theme=light layout=masonry panel=Some(Artists) fullscreen=false visible=2 visited=0 
peak=479232 uploads=3 offset=0 page=1/1 count=1 first=41 painted=true artist=Artist 2 theme=light layout=masonry panel=Some(Artists) fullscreen=false visible=1 visited=0 
peak=479232 uploads=3 offset=0 page=1/1 count=1 first=41 painted=true artist=Artist 2 theme=light layout=masonry panel=Some(Artists) fullscreen=false visible=1 visited=0 

thread 'contracts::fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row' (57200) panicked at tests\desktop_fixture\mod.rs:12:5:

Error: "没有可见控件 Y 41"
```

- 用例在选中画师 4 后按徽标，期望切到 Artist 2 并显示 `Y 41`（`visible=Y 41`）。回放末两帧已切至 `artist=Artist 2`、`count=1 first=41 visible=1`，但未找到可见控件 `Y 41`。

完整原始输出见 `group-rust-b48-20261228/logs/rust-test-no-fail-fast.stdout.log` 与 `rust-test-no-fail-fast.stderr.log`（stderr 报 `error: 3 targets failed: --test gate / --test latency / --test parity`）。

## 缓存保护、runner 完整性与边界

- `D:\tmp\r275-l2-runner\target\`：门禁前后均 **2,115 个文件 / 634,911,180 B**，最新写入时间均 `2026-12-27T11:02:15.4458649Z`，未清空、未删除、未修改。
- `D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target\`：复用缓存；文件数 6,749 → 6,749，字节 3,702,812,772 → 3,725,312,083，最新写入 `2026-12-28T05:25:44Z`（构建/测试产物更新）。
- runner `native/` 完整性：同步快照 308 项，门禁后仍 308 项；changed=0、added=0、removed=0；对照 `astra-b48/native-manifest.txt` 308/308 一致。
- 主工作区 54 个范围文件在门禁后哈希与同步时一致（`RepoScopeHashMismatchCount=0`）。
- Group 未修改任何产品源码或测试源码；仅写入本轮证据目录并同步 54 个范围文件到隔离 runner。
- Group 未运行任何 Node 测试、浏览器测试或前端构建；未启动/停止/重启生产服务；未提交、未发布。

## 命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 文件大小检查 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0，最大 `native/tests/download.rs` 19,768 B |
| `native-l0` | `native-l0.exe <astra-b48/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |
| 构建 | `cargo build --release` | `D:\tmp\r275-l2-runner\native` | 0 | 0 warning / 0 error / 0 panic |
| 测试（精确命令） | `cargo test --release` | `D:\tmp\r275-l2-runner\native` | 101 | 12 个套件已跑，175 passed / 1 failed / total 176（`tests\gate.rs` 首败后停止） |
| 测试（完整事实） | `cargo test --release --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 101 | 28 个套件，3,333 passed / 4 failed / total 3,337 |
| 文件大小终检 | PowerShell 扫描 runner `native/**/*.rs` 并比对 20,000 B | `D:\tmp\r275-l2-runner\native` | 0 | 305/305 合规，超限 0 |
| `native-l0` 终检 | `native-l0.exe <astra-b48/native-manifest.txt>` | `D:\tmp\r275-l2-runner` | 0 | 308/308 OK |

## 证据索引

全部本轮证据位于 `artifacts/refactor/pure-rust-parity/group-rust-b48-20261228/`：

- `sync-pre.json`（同步前主工作区/runner 快照差异、范围清单、清单对照、声明大小核对）
- `sync.json`（54 项同步前后大小/哈希、同步后清单核对）
- `runner-after-sync.json`（同步后 runner 308 项大小/哈希快照）
- `target-before.json`、`cache-before-gate.json`（缓存门禁前状态）
- `native-size.json`、`native-size-final.json`（文件大小检查全量与终检）
- `native-l0.json`、`native-l0-final.json`（初检/终检结果与二进制信息）
- `rust-build.json`（构建命令、环境、退出码、耗时、诊断）
- `rust-test.json`、`rust-test-no-fail-fast.json`（两轮测试退出码与耗时）
- `rust-results.json`、`rust-results-no-fail-fast.json`（逐套件统计、失败用例与错误详情）
- `verification.json`（终检完整性、缓存状态）
- `logs/`（`native-l0`、`native-l0-final`、`rust-build`、`rust-test`、`rust-test-no-fail-fast`、版本查询的原始 stdout/stderr 日志）

---

FAIL：B47-fix + B48 合并批次纯 Rust 隔离门禁；文件大小 305/305（超限 0，最大 `native/tests/download.rs` 19,768 B），`native-l0` 308/308，`cargo build --release` exit 0，`cargo test --release --no-fail-fast` 3,333 passed / 4 failed / total 3,337；4 个失败为 `tests\gate.rs::manifest_rejects_overflow_unknown_owner_and_escapes`（W89）、`tests\latency.rs::foreground_progress_during_online_backups_and_rescan`（W90）、`tests\parity.rs::contracts::catalog::snapshots::changed_tag`（W75）、`tests\parity.rs::contracts::fresh_filter::badge_opens_only_the_chosen_owner_even_with_another_unread_row`（W53）；其余 25 个套件通过，B47 上轮 15 项失败全部转绿。