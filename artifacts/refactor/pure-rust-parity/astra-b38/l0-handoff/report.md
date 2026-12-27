# L0 验证证据

- 状态：pass
- 开始：2026-12-27T21:33:31.220Z
- 结束：2026-12-27T21:33:31.621Z
- 耗时：400 ms
- 工作区：源工作树

## 范围

- 路径：native/tests/contracts/catalog_restart.rs, native/tests/contracts/chronology.rs, native/tests/contracts/diagnostics.rs, native/tests/contracts/dimensions/nested.rs, native/tests/contracts/dimensions.rs, native/tests/contracts/dpy.rs, native/tests/contracts/import_selection.rs, native/tests/contracts/layout.rs, native/tests/contracts/lookup.rs, native/tests/contracts/mixed_arrivals.rs, native/tests/contracts/mod.rs, native/tests/contracts/restored_reader.rs, native/tests/contracts/route_limits.rs, native/tests/contracts/similarity.rs, native/tests/pairs_pixels/decoding.rs, native/tests/pairs_pixels.rs, native/tests/pairs_round/history.rs, native/tests/pairs_round/recovery.rs, native/tests/pairs_round.rs, native/tests/reverse_search/resume.rs, artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md, artifacts/refactor/pure-rust-parity/scope-b38.txt, artifacts/refactor/pure-rust-parity/astra-test-migration-b38.md, artifacts/refactor/pure-rust-parity/astra-b38/cases-01.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-02.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-03.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-04.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-05.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-06.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-07.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-08.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-09.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-10.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-11.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-12.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-13.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-14.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-15.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-16.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-17.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-18.csv, artifacts/refactor/pure-rust-parity/astra-b38/cases-19.csv, artifacts/refactor/pure-rust-parity/astra-b38/changed-groups.csv, artifacts/refactor/pure-rust-parity/astra-b38/changes.csv, artifacts/refactor/pure-rust-parity/astra-b38/check-base.txt, artifacts/refactor/pure-rust-parity/astra-b38/check-contracts.txt, artifacts/refactor/pure-rust-parity/astra-b38/check-final.txt, artifacts/refactor/pure-rust-parity/astra-b38/check-handoff.txt, artifacts/refactor/pure-rust-parity/astra-b38/check-initial.txt, artifacts/refactor/pure-rust-parity/astra-b38/check-setup.txt, artifacts/refactor/pure-rust-parity/astra-b38/contracts.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-01.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-02.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-03.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-04.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-05.csv, artifacts/refactor/pure-rust-parity/astra-b38/files-06.csv, artifacts/refactor/pure-rust-parity/astra-b38/later-review.csv, artifacts/refactor/pure-rust-parity/astra-b38/native-l0-final.txt, artifacts/refactor/pure-rust-parity/astra-b38/native-l0.txt
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (163 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (85 ms, exit 0)
- PASS verify-batch-table-B03 — `C:\Program Files\nodejs\node.exe tools/verify-batch-table.mjs B03` (134 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
