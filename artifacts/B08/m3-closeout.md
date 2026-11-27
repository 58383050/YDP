# B08 M3 施工收口登记

- **批次与里程碑**：B08 M3（A01 相似检索徽标与实时条目，最后 4 seq：`105, 810, 1043, 1089`，同步补齐 `1053, 1054` 的 A01 证据）
- **收口时间**：2026-11-27 23:57 +08:00
- **执行席**：`codex/gpt-6.2-sol / medium`（`session: 01a21d8a-b54f-7690-85dd-4b908cc58792`，依用户 22:02 裁定在 Claude 5h 额度重置前启用降级组合）
- **审核席**：`codex/gpt-6.2-sol / xhigh`（`session: 01a21d9b-ee6f-76a0-acaa-70586ee557dc`）
- **审核链**：r1 `FAIL/5`（`F01`–`F05`；最高要求 2–5 全通过）→ 整改 r1 → r2 `PASS 2 / FAIL 3`（`F01`/`F05` 关闭）→ 整改 r2 → r3 `PASS 1 / FAIL 2`（`F04` 关闭，r2 全部 4 条原始探针 `F02_BASELINE_RETRY`、`F03_DOUBLE_OPEN`、`F03_NOTIFICATION_REVISION`、`F04_REBUILD_RETRY` 全数转正；仅余两条三故障叠加合成边缘场景）

## 主控分诊裁决（依 `REVIEW.md` §2 & §4.4）
- **r3 两条新造三故障叠加场景降级为非阻断 `WARNING` 挂账**：
  1. `F02`（正常断线补取、启动历史抑制、首次 `/rounds` 503 回退单轮水位补取均已通过；仅余「启动前已存在两轮逆序完成 + 同刻首次 `/rounds` 503 而单轮 GET 200 + 随后重连」三条件叠加边缘）→ 挂账 `WARNING`；
  2. `F03`（单次重连双顺序、二次 `open` 含首快照失败、握手期 `ui.revision` 补读均已通过；仅余「旧连接 `open` 收事件后快照永挂 + 后端重启 + 新连接二次 `open` 收事件」跨重启双 `open` 叠加边缘）→ 挂账 `WARNING`。
- 最高要求第 2–5 项连续三轮全 PASS；全部真实用户路径、325 项定向回归与 Chrome 实机烟测均通过，依 `REVIEW.md` 三轮收敛准则正式收口。

## 终态门禁与账目
- **构建与实机烟测**：`npm.cmd run build` exit 0（729 modules）；Chrome 烟测（`artifacts/B08/m3/browser-smoke.mjs`）0 console/page error，截图 `a01-running.png`、`a01-completed-away.png`、`a01-cleared.png`。
- **测试**：Codex r3 独立复跑定向回归 **325 pass / 0 fail / 0 skip**。
- **体积门禁**：代码文件 `>20000 B` 计数 `CODE_COUNT=0`；`src/server/main.js = 19,430 B`、`src/web/shell/store.js = 17,275 B`。
- **四校验器**：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`（24/24 满齐：20 已实现 / 4 待依赖）、`PASS ZERO-READER keys=1733`。
- **归属快照**：`artifacts/B08/m3/contract-snapshot.json`（`modules=420 seq=190/6 missing=0 state=16`）。
- **终态候选指纹**：`FILE=1146 BYTES=81226 SHA=d54f0f0b99a0cb02edda1b14394907869a3f7d2a268285c3a419da84c62cc2bf`。

## 结论

`B08_M3_CLOSEOUT: CLOSED`（B08 全部 3 个里程碑交付完毕，进入 B08 批次第一段收口 `artifacts/B08/m4-stage1-closeout.md`）
