LEGACY_REMEDIATION_PLAN: CLOSED（终局全量二审 PASS/13 · 2026-11-17）

# 存量整改方案收口登记（B05 · 45 条登记账）

## 1. 终局判定

| 项 | 值 |
|---|---|
| 交付物 | `ledger/legacy-remediation-plan.md` **v4** |
| 指纹 | 101040 B / 869 行 / SHA-256 `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa`（r1 登记载体修正后；r3 只改 §1.2 `1.3-17` 改法列的装配点表述） |
| 终局闸 | 二审全量 r4 `LCRM_PLAN_SECOND_REVIEW_FULL: PASS/13`（`ledger/legacy-remediation-plan-review-second-r4.md`），阻断 0 |
| 结论 | 方案可交施工；本 PASS 只判方案，不构成任何一条已落码 |

r1 只改 §3.3 三条载体路径与一处漂移说明（`waterfall/routes.js` → `waterfall/domain.js`）。

## 2. 审核链（一轮不落）

| 轮次 | 对象 | 结论 | 报告 |
|---|---|---|---|
| 一审全量 r1 | v1 | FAIL/13（B-01—B-13） | `legacy-remediation-plan-review-r1.md` |
| 一审增量 r2 | v2 | PASS/8 | `legacy-remediation-plan-review-r2.md` |
| 二审全量 r1 | v2 | FAIL/3（S-01／S-02／S-03） | `legacy-remediation-plan-review-second-r1.md` |
| 一审增量 r3 | v3 | PASS/5 | `legacy-remediation-plan-review-r3.md` |
| 二审增量 r2 | v3 | FAIL/1（S-04：δ 无下界，seq 450 反证失效） | `legacy-remediation-plan-review-second-r2.md` |
| 一审增量 r4 | v4 | PASS/6（r4-O1—O6 降观察） | `legacy-remediation-plan-review-r4.md` |
| 二审增量 r3 | v4 | PASS/1 | `legacy-remediation-plan-review-second-r3.md` |
| **二审全量 r4** | v4 | **PASS/13（终局）** | `legacy-remediation-plan-review-second-r4.md` |

链型符合 AGENTS.md §5：一审首轮全量、此后全增量；二审首轮全量、终局全量；本轮「增量 FAIL/1」未套用「全量 FAIL/1 直返全量」例外。

## 3. 施工口径（按账逐项，不重做方案）

- **P0 纯登记 16 条**（B 12＋B′ 4）：0 行代码，由主控把 B/B′ 记入批次索引；载体＝方案 §2.1／§2.3／§3.3，不改写已过审的 B05 §6.2／B03 M4 §3.3 原文。
- **P1 测试侧小改 2 条**：`1.2-9`、`1.2-13`（零产品代码）。
- **P2 单点小改 2 条**：`4-1`（`http-get.js` 代理缓存上界/失效）、`4-6`（`path-config.js` 闸门历史）。
- **P3 前端契约＋toast 拆分 2 条**：`1.1-1`（17 写点→7 setter）、`2-6`（先拆 `useResultsToasts` 再改）。
- **P4 测试可读契约 3 条**：`1.2-10／11／12`（`WaterfallPage`／`WaterfallMasonry`＋3 个 e2e）。
- **P5 服务端拆分 4 条**：`2-1`（`main.js`）、`2-2`（`renamer.js`＋`3-1` 随迁）、`2-3`（`review.js`）、`2-4`（`login.js`）。
- **不改 15 条**：`2-5／2-7／2-8／2-9／2-10／2-11／2-12／3-2／4-2／4-3／4-7／4-8／4-9／4-10／4-11`，只作登记与免责依据。

## 4. 施工前必须遵守的硬约束

1. 每档施工前跑 gate：`node --test` 0 fail、单文件体积 count=0、四校验器末行 PASS；每档出可运行证据（`文件:行`／用例名／命令＋输出）。
2. 改动层判定：P3／P4／P5 属内容层，产出新字节即触发重审（一审增量→二审增量），不得以方案 PASS 代替代码审核。
3. 20 KB 上限：P5 四个拆分的预估体积已核 < 20000 B，施工后须复测；超限只能按功能边界再拆。
4. 不改 45 条登记账的档位与分批；发现方案落点与现行代码错位（W-08 已登记的 M4 期漂移），按「施工前实读、错位即停」处理，不得就地改方案措辞绕过。
5. 观察 13 条随施工核销，不另立施工单；仍挂项只在确影响功能或结构时升阻断。

## 5. 与主线的关系

- M4 施工不因此收口登记而中断；存量整改施工在 M4 收口后按 P0→P5 顺序推进，与 M5／M6 交错时以「同文件不并发」为界。
- G 行终态（536 行勾选表）不受本条影响，仍按最高要求 1 第二段统一执行。
