# B10 M3 施工收口登记

- **批次与里程碑**：B10 M3（数据入口与偏好包，5 seq：`84, 86, 502, 1079, 1105`）
- **收口时间**：2026-11-29 01:10 +08:00
- **席位（2026-11-29 用户裁定，`AGENTS.md` §5）**：执行 + 一审 = codeg「编码+审核组」（`codex-group.cjs`，`model=group/group`）；二审 = `codex/gpt-6.2-sol / ultra`（`session: 01a22303-f9e6-7492-a01f-c0b2fdfe8b48`）
- **候选指纹**：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`（施工与二审两侧一致）

## 审核链

1. **施工取证**（`artifacts/B10/m3-closeout-build.md`，首行 `B10_M3_CLOSEOUT_BUILD: PASS`）：五行逐一给实现位置、用例与实测计数；全量门禁 2226 项、0 fail。
2. **一审 r1**（`artifacts/B10/review/B10-m3-closeout-first.md`）`FAIL/2`：
   - `F-01` 502 锚点写成 `DataSection.vue:4`，实际按钮在 `:3`；
   - `F-02` 主控只填 `fill.json` 未再生 `rule-table.md`，两载体分布不一致（15/4/0 对 10/5/4）。
3. **整改 r1**（`artifacts/dispatch/B10-m3-closeout-fix-r1.md` → 报告新增 `## F 锚点复核`）+ 主控回填（`fill.json` 五行 → `export-batch-table` 再生 `rule-table.md` → `verify-batch-table B10` PASS）。
4. **一审 r2**（`...-first-r2.md`）`FAIL/1`：仅剩施工报告 §F 中 86 的 `task-routes.js:60` 配了 `:59` 的片段（锚点本身正确）。
5. **主控分诊**（`REVIEW.md` §2 & §4.4）：该项属「措辞／引用」级别，降 `WARNING`，不再单开整改轮。
6. **二审全量**（`artifacts/B10/review/B10-m3-closeout-second.md`，`SECOND_REVIEW_FULL: PASS/0`，末行 `B10_M3_CLOSEOUT_SECOND: PASS 0 / FAIL 0`）：独立取证，五条义务全判 `已实现`，并把同一项独立归为 `W-01` WARNING。

## 终态门禁（二审隔离副本实测）

- `node --test --test-concurrency=1 --test-reporter=tap`：`1..2226`、`# pass 2225`、`# fail 0`、`# skipped 1`、exit 0。
- `node node_modules/vite/bin/vite.js build`：exit 0。
- 体积：`CODE_COUNT=0`（最大 `526-batch-persist.test.js` = 19,912 B）。
- 包核查：`PASS_PACKAGE_CHECKS_ONLY`。
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1743`。
- 归属快照：`modules=434 seq=211/19 missing=0 state=19`。

## 账目

- `artifacts/B10/fill.json`：19 行＝**已实现 15 / 待依赖 4 / 待填 0**。
- `artifacts/B10/rule-table.md`：与上同步（`node tools/export-batch-table.mjs B10` 再生）。
- `node tools/verify-batch-table.mjs B10`：末行 `PASS BATCH-TABLE B10`，统计 `已实现 15 / 待依赖 4`。
- 4 条待依赖去向：`514`/`515`/`516` → `@B04 + @B12`；`532` → `@B06 + @B12`。

## 观察（非阻断，挂账）

- `W-01`：施工报告 §F 中 86 `task-routes.js:60` 的引用片段取自 `:59`（锚点本身正确）。
- `W-02`：`@state-holder` 登记与代码未同步（`src/web/shell/theme-state.js:8–9`、`src/web/shell/exit-flow.js:7` 的模块级可变状态未登记，`ledger/legacy-audit.md:131–132` 已记），属存量登记缺口，随存量整改账处理。
- `W-03`：施工报告 22 行对 1105 的用例计数写作「16+4+1」，实际 `1105-exit.test.mjs` 14 条，合计 19 条（TAP 与之一致）。
- M2 遗留的 `src/server/platform/refresh.js:101` `markSessionInvalid` 透传 `auth.accountUid` 已在 M3 落地（现为 `markSessionInvalid('P', auth.accountUid)`），该项挂账关闭。

## 结论

`B10_M3_CLOSEOUT: CLOSED` → 推进至 B10 批次第一段收口（19/19）
