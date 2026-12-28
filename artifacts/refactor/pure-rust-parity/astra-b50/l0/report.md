# L0 验证证据

- 状态：pass
- 开始：2026-12-28T10:57:53.010Z
- 结束：2026-12-28T10:57:53.526Z
- 耗时：515 ms
- 工作区：源工作树

## 范围

- 路径：native/src/bin/handoff-diff.rs, native/src/cache.rs, native/src/desktop.rs, native/src/download.rs, native/src/download/files.rs, native/src/download/folders.rs, native/src/download/pending.rs, native/src/filters.rs, native/src/gallery.rs, native/src/gallery/hotkeys.rs, native/src/gallery/manage.rs, native/src/gallery/manage/drawer.rs, native/src/gallery/manage/filters.rs, native/src/gallery/manage/library.rs, native/src/gallery/manage/results.rs, native/src/gallery/manage/results/arrivals.rs, native/src/gallery/manage/results/transitions.rs, native/src/gallery/manage/reveal.rs, native/src/gallery/manage/settings.rs, native/src/gallery/manage/sources.rs, native/src/gallery/navigation.rs, native/src/gallery/navigation/shortcuts_strip.rs, native/src/gallery/notices.rs, native/src/gallery/preferences.rs, native/src/gallery/preview.rs, native/src/gallery/replay.rs, native/src/interaction.rs, native/src/main.rs, native/src/review.rs, native/src/review/attribution.rs, native/src/review/feed.rs, native/src/review/health.rs, native/src/review/moderation.rs, native/src/sample.rs, native/tests/effective/attribution.rs, native/tests/effective/controls.rs, native/tests/effective/covers.rs, native/tests/effective/health.rs, native/tests/effective/mod.rs, native/tests/effective/pending.rs, native/tests/effective/portability.rs, native/tests/ledger.rs, native/tests/ledger/arrivals.rs, native/tests/ledger/dashboard.rs, native/tests/ledger/handoff_diff.rs, artifacts/refactor/pure-rust-parity/scope-b50.txt, artifacts/refactor/pure-rust-parity/astra-test-migration-b50.md, artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md, artifacts/refactor/pure-rust-parity/astra-b50/cases.csv, artifacts/refactor/pure-rust-parity/astra-b50/check-attribution.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-b50.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-candidates.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-candidates2.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-close.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-controls.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-covers.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-final.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-folders.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-inflight.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-initial.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-journal.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-ledger.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-locate.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-motion.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-preferences.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-recovery.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-second.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-sources.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-startup.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-strip.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-transitions.txt, artifacts/refactor/pure-rust-parity/astra-b50/check-ui.txt, artifacts/refactor/pure-rust-parity/astra-b50/effective-1.csv, artifacts/refactor/pure-rust-parity/astra-b50/effective-2.csv, artifacts/refactor/pure-rust-parity/astra-b50/effective-3.csv, artifacts/refactor/pure-rust-parity/astra-b50/effective-4.csv, artifacts/refactor/pure-rust-parity/astra-b50/ledger-1.csv, artifacts/refactor/pure-rust-parity/astra-b50/ledger-2.csv, artifacts/refactor/pure-rust-parity/astra-b50/native-l0-b50.txt, artifacts/refactor/pure-rust-parity/astra-b50/native-l0-close.txt, artifacts/refactor/pure-rust-parity/astra-b50/native-l0-recovery.txt, artifacts/refactor/pure-rust-parity/astra-b50/native-l0-startup.txt, artifacts/refactor/pure-rust-parity/astra-b50/native-l0.txt, artifacts/refactor/pure-rust-parity/astra-b50/package.txt
- 测试：—
- 批次：—
- 快照：—
- 浏览器：—

## 命令

- PASS git-diff-check — `git diff --check` (257 ms, exit 0)
- PASS git-diff-cached-check — `git diff --cached --check` (87 ms, exit 0)
- PASS verify-batch-table-B03 — `C:\Program Files\nodejs\node.exe tools/verify-batch-table.mjs B03` (147 ms, exit 0)

## 独立检查

- PASS code-size

## 人工门

- 五项最高要求逐项独立核查：功能完整、模块化四子条与 20 KB、单一规则、无空判、修改空间。
- 阶段有效义务逐条审阅：seq、条件、禁止事项、例外与负例均可运行，不以结构 PASS 代替。

结构工具和脚本退出码不替代阶段/终局的业务语义审查。
