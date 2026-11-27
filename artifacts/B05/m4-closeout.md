# B05 M4 收口登记（第一段，2026-11-17）

**结论：M4 施工收口（最高要求 1 第一段三项齐）。** 终局闸二审全量 r8 = `M4_BUILD_SECOND_REVIEW_FULL: PASS/27`（阻断 0，27 条非阻断观察），报告 `artifacts/B05/m4-build-second-review-r8.md`。

- ① **交付 seq 有可运行证据**：19 条 seq（663、690—707）逐条「实现位置＋可运行证据＋状态」见 `artifacts/B05/m4-build-report.md` §2；r8 逐条独立复跑复核，未采信历史 PASS。
- ② **gate 全绿**（r8 自跑复核）：`node --test` 1024 tests／1023 pass／**0 fail**／1 skip；M4 相关 e2e 五 spec 合计 **64 passed**；代码扩展名 `>20000 B` **COUNT=0**；四校验器末行 PASS（`V1–V7`／`SCHEDULE（55 项 / 1120 条 / 后发 19）`／`BATCH-TABLE B05`／`ZERO-READER keys=951`）。
- ③ **未交付项有归属**：691（版本侧替换与下载执行）、695（服务端排除清单／列表侧排除）、699（下载执行）、704（分享式短链）、705（跨页复用加载范围）五行 `@B06`，真实缺口已登记，不用占位冒充完成；本 M 不承接的 seq 不列此表。

## 审核链记录（全量/增量链型）

| 轮 | 类型 | 结果 | 报告 |
|---|---|---|---|
| 施工一审 r1 | 全量 | FAIL/2（F-1 放大态切图重置缩放档、F-2 位移未随 zoom-out 归零） | `m4-build-first-review-r1.md` |
| 整改 r1 | — | F-1／F-2 闭合（回原件 `showNextPost` 语义） | `m4-build-remediation-r1.md` |
| 施工一审 r2 | 增量 | PASS/8 | `m4-build-first-review-r2.md` |
| 施工二审 r1 | 全量 | FAIL/4（S-01 迟到请求、S-02 内容权威、S-03 缺页偷换、S-04 前导防抖） | `m4-build-second-review-r1.md` |
| 整改 r2 | — | S-01—S-04 逐条改；方案升 v3.2（变更单 2） | `m4-build-remediation-r2.md` |
| 施工一审 r3 | 增量 | PASS/8 | `m4-build-first-review-r3.md` |
| 施工二审 r2 | 增量 | FAIL/2（S-01 复活、S-04 调用方未修） | `m4-build-second-review-r2.md` |
| 整改 r3 | — | 请求代次 + `onKeyup` 入口先更新门状态 | `m4-build-remediation-r3.md` |
| 施工一审 r4 | 增量 | PASS/4 | `m4-build-first-review-r4.md` |
| 施工二审 r3 | 增量 | PASS/3 | `m4-build-second-review-r3.md` |
| 施工二审 r4 | 全量 | FAIL/2（S-05 列数档收窄 0—8、S-06 译表改写已选文本） | `m4-build-second-review-r4.md` |
| 整改 r4 | — | S-05 恢复原件 0—20 档、S-06 译表就绪后才可交互 | `m4-build-remediation-r4.md` |
| 施工一审 r5 | 增量 | PASS/1 | `m4-build-first-review-r5.md` |
| 施工二审 r5 | 增量 | PASS/1 | `m4-build-second-review-r5.md` |
| 施工二审 r6 | 全量 | FAIL/1（**新阻断 S-07**：HTTP 200 后解码失败未闭合） | `m4-build-second-review-r6.md` |
| 整改 r5 | — | 发布前 `Image().decode()` 判定，失败与 `res.ok===false` 共用唯一出口 | `m4-build-remediation-r5.md` |
| 施工一审 r6 | 增量 | PASS/0 | `m4-build-first-review-r6.md` |
| 施工二审 r7 | 增量 | PASS/1（O-R7-01 覆盖阶段观察） | `m4-build-second-review-r7.md` |
| 施工二审 r8 | 全量（终局闸） | **PASS/27** | `m4-build-second-review-r8.md` |

链型收口位置：`二审全量 PASS`。方案 v3.2 全程未改（`63664 B / ccc746ce…104d29`），三张变更单与实现一一对应。

## 挂账（不阻断）

- r8 的 **27 条观察**（含 r6 的 26 项去重观察复判与 r7 的 O-R7-01 覆盖阶段观察）全部判非阻断，逐条理由见 `m4-build-second-review-r8.md` §3／§4；随 M5 施工或记账回填时批量核销，不占 M4 收口条件。
- 未解决的历史残留：R01（707 浏览器用例与方案锚）、R03（415 专用 e2e 精度）、O-R7-01（关闭后迟到坏字节未走到 `canDecode` 的边界）——均为测试覆盖/证据边界，非功能缺漏。

## 记账（已回填，2026-11-17）

`artifacts/B05/fill.json` 已写入 M4 的 **19 行**（seq 663、690—707），来源＝`m4-build-report.md` §2 逐 seq 表＋终局闸 r8。判定口径按 `ledger/BATCH_PLAN.md` §6.1（义务段含未交付段者整行不判已实现）：

- **已实现 13**：663（M1 期判 out，M4 补做后复判）、690—694、697、698、700—703、707
- **待依赖 5**：695／699／704／705／706 → `@B06`（各行 ev 的「未交付段」写明依赖点）
- **不涉及 1**：696（M1 已交付，本 M 只抽共用构造点）

`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`（已判定 123 / 未判定 30，未判定均为 M5 范围）。G 行终态仍随最高要求 1 第二段统一执行，本次不判 G 行。

**流程变更（用户 2026-11-17 裁定）**：回填并入施工交付，不再单派回填单、不另立回填一审——施工报告 §2 即逐 seq 对照表，审核链同轮核 seq 与 `loc`，主控在 M 收口时直接写 `fill.json`。

## 下一步

1. **M5 方案（薄规格）**：成果内页 121 seq；只写接口契约、依赖顺序表、文件归属，不写逐文件字节预算与逐测试清单。
2. 观察 27 条与存量整改 P0—P5 的交错顺序按 `ledger/legacy-remediation-plan-closeout.md` 执行。
3. 存量整改施工进行中（P0 已登记、P1／P2／P5 在跑），索引 `ledger/legacy-remediation-progress.md`。
