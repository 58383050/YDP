# Group 独立 Rust 剩余套件补跑事实报告（B48-fix5）

- 执行时间：2026-12-28 15:43:09 CST 至 2026-12-28 15:46:03 CST（UTC 2026-12-28T07:43:09Z 至 2026-12-28T07:46:03Z）；证据快照时间 2026-12-28T07:46:31Z。
- 执行席位：Group（`group/group`）。
- 主工作区：`D:\program files\tools\codeg-YDP`；分支 `main...origin/main`；HEAD `b5f40a139ad11efb51bed359cd79594f67def838`（工作区已有并行未提交改动，本轮未触碰）。
- 隔离目录：`D:\tmp\r275-l2-runner`；执行目录：`D:\tmp\r275-l2-runner\native`。
- 工具链：`cargo 1.100.1 (3acc79c0c 2026-11-05)`、`rustc 1.100.1 (20ddd0171 2026-11-25)`。
- 固定构建环境：`CARGO_NET_OFFLINE=true`、`CARGO_BUILD_JOBS=4`、`CARGO_HOME=D:\program files\tools\codeg-YDP\tmp\step22-astra\cache`、`CARGO_TARGET_DIR=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-target`、`TEMP/TMP=D:\tmp\r275-l2-runner\tmp\pure-rust-parity-temp`，以及既有 `CARGO_ENCODED_RUSTFLAGS`、`CC`、`AR`、`ZIG_CC_PATH` 配置。
- 严格边界：未修改任何产品源码或测试源码；未运行任何 Node 测试、浏览器测试或前端构建；未启动、停止或重启生产服务；未提交、未发布。

## 关键口径与结论

- Cargo metadata 实测：runner `native` 共 **24 个集成测试目标**（`tests/*.rs`）。
- L1 已运行并通过其中 4 个集成套件：`latency`、`b45`、`ledger`、`parity`，共 3,080 项；本轮**未重复运行**这 4 个套件。
- 因此本轮实际新跑的集成套件为 **20 个**（257 项）。按 Cargo 全量 28 个 suite 条目口径，除 L1 4 个集成套件外的“剩余 24 个 Cargo suite 条目”为：20 个集成套件 + 3 个单测目标（各 0 项）+ 1 个 doctest 目标（0 项）。
- **本轮剩余 24 个 Cargo suite 条目**：24/24 `ok`；passed=257，failed=0，ignored=0，measured=0，filtered=0，total=257。
- **合并 L1 后 24 个集成套件**：24/24 `ok`；passed=3,337，failed=0，ignored=0，measured=0，filtered=0，total=3,337。
- **全量 28 个 Cargo suite 条目**：28/28 `ok`；passed=3,337，failed=0，ignored=0，measured=0，filtered=0，total=3,337。
- **结论：PASS**（无失败、无忽略、无过滤；L1 4 个套件未重复执行；runner `native` 308 个文件哈希前后一致）。

## 执行命令与退出码

| 步骤 | 命令 | 工作目录 | 退出码 | 结果 |
| --- | --- | --- | ---: | --- |
| 目标枚举 | `cargo metadata --no-deps --format-version 1` | `D:\tmp\r275-l2-runner\native` | 0 | 24 个集成测试目标 |
| 剩余集成套件实跑 | `cargo test --release --test authorization --test combined --test crawl --test crawl_catalog --test desktop --test download --test gallery --test gate --test login --test matrix --test pairs_pixels --test pairs_round --test projection --test review --test review_misc --test scale --test static_formats --test storage --test storage_full --test storage_package --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 0 | 20 个套件，passed=257 / failed=0 / total=257，耗时 99,905 ms |
| 单测目标核对 | `cargo test --release --lib --bins --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 0 | 3 个套件（各 0 项），passed=0 / failed=0 / total=0，耗时 2,126 ms |
| doctest 目标核对 | `cargo test --release --doc --no-fail-fast` | `D:\tmp\r275-l2-runner\native` | 0 | 1 个套件（0 项），passed=0 / failed=0 / total=0，耗时 2,186 ms |

- 说明：首次尝试将 `--lib --bins --doc` 合并为一条命令时，Cargo CLI 以 `can't mix --doc with other target selecting options` 拒绝（exit 101，未运行任何测试）；随后拆分为上述两条合法命令完成核对。原始记录见 `rust-test-unit-doc-meta.json`。
- `--no-fail-fast` 仅作用于明确列出的目标；未传入 `latency`、`b45`、`ledger`、`parity`，因此未重复 L1 套件。

## 本次新跑 20 个集成套件明细

| 套件 | 状态 | passed | failed | ignored | total | 耗时(s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `tests\authorization.rs` | ok | 3 | 0 | 0 | 3 | 0.27 |
| `tests\combined.rs` | ok | 4 | 0 | 0 | 4 | 1.54 |
| `tests\crawl.rs` | ok | 10 | 0 | 0 | 10 | 4.83 |
| `tests\crawl_catalog.rs` | ok | 6 | 0 | 0 | 6 | 7.44 |
| `tests\desktop.rs` | ok | 6 | 0 | 0 | 6 | 1.67 |
| `tests\download.rs` | ok | 96 | 0 | 0 | 96 | 15.95 |
| `tests\gallery.rs` | ok | 15 | 0 | 0 | 15 | 4.78 |
| `tests\gate.rs` | ok | 1 | 0 | 0 | 1 | 0.16 |
| `tests\login.rs` | ok | 3 | 0 | 0 | 3 | 3.84 |
| `tests\matrix.rs` | ok | 9 | 0 | 0 | 9 | 1.10 |
| `tests\pairs_pixels.rs` | ok | 8 | 0 | 0 | 8 | 2.06 |
| `tests\pairs_round.rs` | ok | 18 | 0 | 0 | 18 | 8.49 |
| `tests\projection.rs` | ok | 4 | 0 | 0 | 4 | 2.05 |
| `tests\review.rs` | ok | 6 | 0 | 0 | 6 | 2.67 |
| `tests\review_misc.rs` | ok | 34 | 0 | 0 | 34 | 20.44 |
| `tests\scale.rs` | ok | 1 | 0 | 0 | 1 | 1.64 |
| `tests\static_formats.rs` | ok | 2 | 0 | 0 | 2 | 3.04 |
| `tests\storage.rs` | ok | 13 | 0 | 0 | 13 | 2.43 |
| `tests\storage_full.rs` | ok | 5 | 0 | 0 | 5 | 5.03 |
| `tests\storage_package.rs` | ok | 13 | 0 | 0 | 13 | 7.75 |
| **合计** | **ok** | **257** | **0** | **0** | **257** | - |

- 全部 20 个套件 `measured=0`、`filtered=0`；无失败测试。

## 本轮剩余 24 个 Cargo suite 条目明细（20 集成 + 3 单测 + 1 doctest）

| 套件 | 类型 | 状态 | passed | failed | ignored | total | 耗时(s) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `tests\authorization.rs` | integration | ok | 3 | 0 | 0 | 3 | 0.27 |
| `tests\combined.rs` | integration | ok | 4 | 0 | 0 | 4 | 1.54 |
| `tests\crawl.rs` | integration | ok | 10 | 0 | 0 | 10 | 4.83 |
| `tests\crawl_catalog.rs` | integration | ok | 6 | 0 | 0 | 6 | 7.44 |
| `tests\desktop.rs` | integration | ok | 6 | 0 | 0 | 6 | 1.67 |
| `tests\download.rs` | integration | ok | 96 | 0 | 0 | 96 | 15.95 |
| `tests\gallery.rs` | integration | ok | 15 | 0 | 0 | 15 | 4.78 |
| `tests\gate.rs` | integration | ok | 1 | 0 | 0 | 1 | 0.16 |
| `tests\login.rs` | integration | ok | 3 | 0 | 0 | 3 | 3.84 |
| `tests\matrix.rs` | integration | ok | 9 | 0 | 0 | 9 | 1.10 |
| `tests\pairs_pixels.rs` | integration | ok | 8 | 0 | 0 | 8 | 2.06 |
| `tests\pairs_round.rs` | integration | ok | 18 | 0 | 0 | 18 | 8.49 |
| `tests\projection.rs` | integration | ok | 4 | 0 | 0 | 4 | 2.05 |
| `tests\review.rs` | integration | ok | 6 | 0 | 0 | 6 | 2.67 |
| `tests\review_misc.rs` | integration | ok | 34 | 0 | 0 | 34 | 20.44 |
| `tests\scale.rs` | integration | ok | 1 | 0 | 0 | 1 | 1.64 |
| `tests\static_formats.rs` | integration | ok | 2 | 0 | 0 | 2 | 3.04 |
| `tests\storage.rs` | integration | ok | 13 | 0 | 0 | 13 | 2.43 |
| `tests\storage_full.rs` | integration | ok | 5 | 0 | 0 | 5 | 5.03 |
| `tests\storage_package.rs` | integration | ok | 13 | 0 | 0 | 13 | 7.75 |
| `unittests src\lib.rs` | unit | ok | 0 | 0 | 0 | 0 | 0.00 |
| `unittests src\bin\native-l0.rs` | unit | ok | 0 | 0 | 0 | 0 | 0.00 |
| `unittests src\main.rs` | unit | ok | 0 | 0 | 0 | 0 | 0.00 |
| `Doc-tests r275_lab` | doc | ok | 0 | 0 | 0 | 0 | 0.00 |
| **合计（24 条目）** | - | **ok** | **257** | **0** | **0** | **257** | - |

- 3 个单测目标为 `unittests src\lib.rs`、`unittests src\bin\native-l0.rs`、`unittests src\main.rs`，均 0 项；doctest 为 `Doc-tests r275_lab`，0 项。

## 合并 L1 后 24 个集成套件明细

| 套件 | 来源 | 状态 | passed | failed | ignored | total | 耗时(s) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `tests\authorization.rs` | this-run | ok | 3 | 0 | 0 | 3 | 0.27 |
| `tests\b45.rs` | L1-reused | ok | 35 | 0 | 0 | 35 | 6.60 |
| `tests\combined.rs` | this-run | ok | 4 | 0 | 0 | 4 | 1.54 |
| `tests\crawl.rs` | this-run | ok | 10 | 0 | 0 | 10 | 4.83 |
| `tests\crawl_catalog.rs` | this-run | ok | 6 | 0 | 0 | 6 | 7.44 |
| `tests\desktop.rs` | this-run | ok | 6 | 0 | 0 | 6 | 1.67 |
| `tests\download.rs` | this-run | ok | 96 | 0 | 0 | 96 | 15.95 |
| `tests\gallery.rs` | this-run | ok | 15 | 0 | 0 | 15 | 4.78 |
| `tests\gate.rs` | this-run | ok | 1 | 0 | 0 | 1 | 0.16 |
| `tests\latency.rs` | L1-reused | ok | 1 | 0 | 0 | 1 | 10.70 |
| `tests\ledger.rs` | L1-reused | ok | 884 | 0 | 0 | 884 | 18.71 |
| `tests\login.rs` | this-run | ok | 3 | 0 | 0 | 3 | 3.84 |
| `tests\matrix.rs` | this-run | ok | 9 | 0 | 0 | 9 | 1.10 |
| `tests\pairs_pixels.rs` | this-run | ok | 8 | 0 | 0 | 8 | 2.06 |
| `tests\pairs_round.rs` | this-run | ok | 18 | 0 | 0 | 18 | 8.49 |
| `tests\parity.rs` | L1-reused | ok | 2160 | 0 | 0 | 2160 | 500.56 |
| `tests\projection.rs` | this-run | ok | 4 | 0 | 0 | 4 | 2.05 |
| `tests\review.rs` | this-run | ok | 6 | 0 | 0 | 6 | 2.67 |
| `tests\review_misc.rs` | this-run | ok | 34 | 0 | 0 | 34 | 20.44 |
| `tests\scale.rs` | this-run | ok | 1 | 0 | 0 | 1 | 1.64 |
| `tests\static_formats.rs` | this-run | ok | 2 | 0 | 0 | 2 | 3.04 |
| `tests\storage.rs` | this-run | ok | 13 | 0 | 0 | 13 | 2.43 |
| `tests\storage_full.rs` | this-run | ok | 5 | 0 | 0 | 5 | 5.03 |
| `tests\storage_package.rs` | this-run | ok | 13 | 0 | 0 | 13 | 7.75 |
| **合计（24 集成套件）** | - | **ok** | **3337** | **0** | **0** | **3337** | - |

- 来源列：`L1-reused` 表示复用 L1 结果、本轮未重跑；`this-run` 表示本轮实跑。
- 其中 L1 4 套件：`tests\latency.rs` 1 项、`tests\b45.rs` 35 项、`tests\ledger.rs` 884 项、`tests\parity.rs` 2,160 项，合计 3,080 项；本轮未重复运行。
- 本轮新跑 20 个集成套件合计 257 项；3,080 + 257 = **3,337** 项，与全量 Cargo suite 条目总数一致。

## 完整性与证据

- runner `native` 文件完整性：前 308 个 / 后 308 个，SHA-256 变化 0 个，删除 0 个。
- 本轮未修改任何产品源码或测试源码；仅写入本报告及本轮新证据目录。
- 本轮未运行任何 Node 测试；未启动、停止或重启生产服务；未提交、未发布。

本轮证据目录：`artifacts/refactor/pure-rust-parity/group-rust-b48-fix5-rest-20261228-154309`

- `pre-state.json`、`post-state-final.json`：runner `native` 308 个文件大小与 SHA-256 前后快照。
- `rust-test-rest-meta.json`、`rust-test-rest.json`、`logs/rust-test-rest.stdout.log`、`logs/rust-test-rest.stderr.log`：20 个剩余集成套件原始日志与逐套件解析。
- `rust-test-unit-doc.json`、`logs/rust-test-unit.*.log`、`logs/rust-test-doc.*.log`：3 个单测目标与 1 个 doctest 目标原始日志及元数据。
- `rust-test-unit-doc-meta.json`：`--lib --bins --doc` 混合调用被 Cargo CLI 拒绝的原始记录（未运行测试）。
- `remaining-cargo-suites.json`：本轮剩余 24 个 Cargo suite 条目（257 项）汇总。
- `full-cargo-suites.json`：全量 28 个 Cargo suite 条目（3,337 项）汇总。
- `combined-l1-rest.json`：合并 L1 4 套件与本轮 20 集成套件后的 24 集成套件（3,337 项）汇总。
- `verification.json`：完整性、套件数、通过/失败数与总计校验。

---

PASS：B48-fix5 Rust 剩余套件补跑；20 个新跑集成套件 257/257 通过；剩余 24 个 Cargo suite 条目（20 集成 + 3 空单测 + 1 空 doctest）257/257；合并 L1 4 个集成套件 3,080 项后，24 个集成套件及全量 28 个 Cargo suite 条目均 3,337/3,337 通过，失败 0、忽略 0、过滤 0；L1 4 个套件未重复运行。
