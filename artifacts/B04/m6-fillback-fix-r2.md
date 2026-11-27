# B04 M6 回填 · 整改 r2（闭环二审 r1 `FAIL/3`）

判据源：`artifacts/B04/m6-fillback-second-review-r1.md`（26740 B，末行 `SECOND_REVIEW: FAIL/3`）。C1—C7 全 PASS；A2/A3/A4 PASS；A1 判「独立核证范围未闭合」但明写**列观察项、不新增功能阻断**。三条阻断逐条闭环如下。

## 1 `FB-B01` seq 314 状态抬高 → 降级

- 二审事实：`src/web/dashboard/TaskLastRound.vue:222` 唯一纵排条件 `@media (max-width:640px)`；实跑 `FIXED_VIEWPORT_BREAKPOINTS=['640']`、`CONTAINER_QUERY=False`、`WIDTH_OBSERVER=False`、`REFERENCED_E2E_LAYOUT_ASSERTIONS=False`（EXIT=1）；原件 `G_CURRENT_EFFECTIVE_CLEAN.json:2382` 要求按真正可用空间、不预设固定屏幕阈值。
- 处置：**先改 sweep、再同源回填**（二审要求的顺序）。
  - `artifacts/B04/m6-sweep.md` 追加 `## 改判（二审 r1 FB-B01／FB-B02）` 表，314 由 `已实现` 改 `未实现`，去向写明「既有组件内改按可用空间判定＋补布局断言」。
  - `artifacts/B04/fill.json` seq 314：`status` `已实现 → 未实现`，`ev` 首段写改判依据与二审实跑数字，保留原判据原文于其后（证据只增不改）。
- 未改代码：本批收口期不重做 M4 布局；该义务按未实现登记并写去向。

## 2 `FB-B02` seq 629 以测试注入字段代替生产读取链 → 降级

- 二审事实：`src/server/artist-panel/query.js:53` 真实画师行 `keys=[artistId,name,status,selected,formerNames,platformNames,accounts,pendingArchive]`、`tasks=null`（EXIT=1）；组件只消费 `tasks`；所引用例经 `seamPanel` 人工注入。
- 处置：同 §1 顺序。sweep 改判表把 629 由 `已实现` 改 `未实现`，去向「既有画师行读取职责补真实状态投影，以真链证据替换接缝证据」；`fill.json` seq 629 同步降级、`ev` 首段写改判依据。

## 3 `FB-B03` C8 裸 CLI 未执行 → 补跑

```
RUN1  B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md   EXIT=0
      sha256 89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB   948027 B
RUN2  B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md   EXIT=0
      sha256 89615673C820742C802BD8970DD7C3D100D751F839177DBA43738B947E362ADB   948027 B
IDEMPOTENT=True
```

两次为**裸 CLI 写盘实跑**，非内存模拟；前后 SHA 相同。

## 4 I1 改动完备性（本轮实改清单，逐处）

| # | 文件 | 改动 | 依据 |
|---:|---|---|---|
| 1 | `artifacts/B04/fill.json` | seq 314 `status` → `未实现`，`ev` 前置改判段 | `FB-B01` |
| 2 | `artifacts/B04/fill.json` | seq 629 `status` → `未实现`，`ev` 前置改判段 | `FB-B02` |
| 3 | `artifacts/B04/m6-sweep.md` | 追加 `## 改判（二审 r1 FB-B01／FB-B02）` 两行表＋说明段 | `FB-B01`／`FB-B02` |
| 4 | `artifacts/B04/m6-fillback.md` | §3 统计 `261/50/4 → 259/50/6`；§4 标题与表增两行；新增 §8 整改 r2；末行 FILLBACK 数字同步 | 上述三条 |
| 5 | `artifacts/B04/rule-table.md` | 由裸 CLI 重生成（派生账目，随 fill） | `FB-B03` |
| 6 | `artifacts/B04/evidence/m6-fillback-gate.txt` | 重生成（四校验器／幂等／候选／体积） | 同上 |

未改：`src/`、`tests/`、`ledger/SCHEDULE.md`、`AGENTS.md`、`PLAYBOOK.md`；未 `git add/commit/tag`。

## 5 自查实跑

```
verify-batch-table B04 → 统计：已实现 259 / 待依赖 50 / 未实现 6 ；PASS BATCH-TABLE B04 （EXIT=0）
verify-batch-plan        → PASS V1–V7 （EXIT=0）
verify-schedule          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）（EXIT=0）
verify-readers           → PASS ZERO-READER keys=823 （EXIT=0）
export-batch-table ×2    → 见 §3，IDEMPOTENT=True
候选                     → COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe（未变）
CODE 文件                → FILES=338 / COUNT_GT20K=0
```

## 6 五项逐条表态（本项改法为什么不违反它）

1. **功能完整**：本轮不虚增功能——两条「交付项功能未落实」的行由 `已实现` **降为** `未实现` 并写去向，正是让账与实物一致；未交付 6 条逐条有去向，符合第一段 ③。未改勾选表终态（随第二段）。
2. **模块化**：只改 `artifacts/` 下账目与报告，零代码、零新增文件层级。
3. **禁止补丁套补丁**：不新增第二套判定层；改判落回唯一账目载体（`fill.json` ＋其上游 `sweep`），无旁路、无兼容层。
4. **禁止给不存在的东西加判定**：未为降级行补任何「伪证据」或占位字段；`ev` 只写二审实跑数字与去向。
5. **必须留下良好的修改空间**：同一事实单点表示——`sweep` 定判、`fill` 从 `sweep` 派生、`rule-table` 由 `fill` 导出；本轮同步三处而非各写一套。

FIX: 3/3
