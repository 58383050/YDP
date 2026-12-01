# B11 M1 施工收口登记

- **里程碑**：B11 M1（`7, 8, 16, 28, 33, 40, 44, 78, 81, 82`，全部为「不提供／不新增 X」类禁止义务，GRILL 副产物）
- **收口时间**：2026-11-29 03:05 +08:00
- **席位**：执行＋一审 = codeg「编码+审核组」；二审 = `codex/gpt-6.2-sol / ultra`
- **产品改动**：`src/` 零改动（与 B10 收口时同哈希，二审两侧独立核对）

## 交付物

十份按 seq 命名的守卫用例：

| seq | 用例 |
|---|---|
| 7 | `tests/unit/b11/7-no-source-write.test.mjs` |
| 8 | `tests/unit/b11/8-no-popular-pool.test.mjs` |
| 16 | `tests/integration/b11/16-no-library-scale.test.mjs` |
| 28 | `tests/unit/b11/28-no-auto-hibernate.test.mjs` |
| 33 | `tests/unit/b11/33-no-version-check.test.mjs` |
| 40 | `tests/unit/b11/40-no-sleep-prevention.test.mjs` |
| 44 | `tests/unit/b11/44-localhost-only.test.mjs` |
| 78 | `tests/unit/b11/78-no-tray-autostart.test.mjs` |
| 81 | `tests/integration/b11/81-no-rights-fields.test.mjs` |
| 82 | `tests/integration/b11/82-migration-rollback.test.mjs` |

## 审核链

- 红单（`artifacts/B11/m1-red.md`）：10 条全部已有实现守护，`covered=10`。
- 一审 r1 `FAIL/4`（四条恒真断言）→ 整改 r1 `closed=4/4` → 一审 r2 `PASS 4/0`。
- 二审 r1 `FAIL/5` → 整改 r2（按 seq 拆十份用例，`missing=0`）＋主控账目按原件重写 → 一审 r3 `FAIL/2` → 整改 r3（seq16 判据概念化）＋账目十行重写 → 一审 r4 `FAIL/1`（空库 500 当通过）→ 整改 r4 → 一审 r5 `FAIL/1`（整路径豁免）→ **§4.1 熔断重设计**（单张 (path, field) 白名单，`paths=0`）→ 一审 r6 `FAIL/1`（判据签名错致恒假）→ 整改 r6（加判据自检）→ 一审 r7 `PASS 3/0` → 二审 r2 `PASS 9 / FAIL 1`。

## 主控分诊（`REVIEW.md` §2 & §4.4）＋ 用户裁定（2026-11-29）

- 二审 r2 唯一 FAIL 为 seq16：守卫夹具以桩件替代真实供方，`/api/library/status` 被序列化成 `{}`、`/api/dashboard/ports`、`/api/dashboard/runtime` 返 500，扫描对象是空壳，真实应用下三端点均返回带数值的正常体。
- 用户裁定原话「对于功能没意义就直接过了」：该条属禁止类义务，产品侧无行为承担，守卫的真实出面证据延后到 B12 库面收敛时补强，不阻断 M1 收口。
- 处置：`fill.json` `16` 判 `已实现`，`plan` 内如实记载「证据为禁止面扫描守卫，真实出面证据待 B12 补强」；本项列入观察挂账。

## 门禁与账目

- 二审隔离副本：`node --test` 2146 项 / 2145 pass / **0 fail** / 1 skip；`vite build` exit 0；`CODE_COUNT=0`；包核查 PASS；四校验器 PASS；归属快照 `missing=0`。
- `fill.json` 10 行＝**已实现 9 / 待依赖 1**（`8` → `@B12` seq 830 画师来源主页直达）；`rule-table.md` 同步，`PASS BATCH-TABLE B11`（余 6 条属 M2）。

## 观察挂账

- seq16 守卫的真实出面证据（见上，待 B12）。
- 二审 r2 附带：全量统计剔除 B03 历史快照样本（口径已在报告注明）。

## 结论

`B11_M1_CLOSEOUT: CLOSED`（10 条＝已实现 9／待依赖 1）→ 推进 B11 M2（`1039, 1074, 1080, 1093, 1106, 1107`）
