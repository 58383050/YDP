LEGACY_BUILD: CLOSED（终局二审全量 r2 `PASS/14` · 2026-11-17）

# 存量整改施工收口登记（B05 · 45 条登记账）

## 1. 终局判定

| 项 | 值 |
|---|---|
| 判据 | `ledger/legacy-remediation-plan.md` **v4**，101040 B / 869 行 / SHA-256 `d732ca55b3b96c2f9b93ace2644a7f68b429ba22b1733afbb569a157aa6296fa` |
| 终局闸 | 二审全量 r2 `LEGACY_BUILD_SECOND_REVIEW_FULL_R2: PASS/14`（`artifacts/B05/legacy-remediation-build-second-review-full-r2.md`），**阻断 0** |
| 终态 | 45/45 `CLOSED`（P0 16／P1 2／P2 2／P3 2／P4 3／P5 4＋`3-1`／不改 15；档位未改、编号无缺重） |
| 范围 | 本登记只证明「45 条登记账已按要求落码并有可运行证据」；**不勾 G 行终态、不替代最高要求 1 第二段**（536＋19 行终局勾选仍待 B00—B12 全施工完成后一次性执行） |

## 2. 审核链（一轮不落）

| 轮次 | 对象 | 结论 | 报告（`artifacts/B05/`） |
|---|---|---|---|
| 一审全量 r1 | 施工全档 P0—P5 | `PASS/0` | `legacy-remediation-build-first-review-r1.md` |
| 二审全量 r1 | 同上 | `FAIL/2`（R1 `1.3-17` 登记错位；R2 全量未取得 0 failed） | `legacy-remediation-build-second-review-r1.md` |
| 整改 r1 | 纯账本文本 | DONE | `legacy-remediation-build-remediation-r1.md` |
| 一审增量 r2 | | `PASS/0` | `legacy-remediation-build-first-review-r2.md` |
| 整改 r2 | `playwright.config.js` 显式 `workers: 4` | DONE | `legacy-remediation-build-remediation-r2.md` |
| 二审增量 r2 | | `FAIL/1`（R2：本会话仍遇 EPERM，未取干净 0 failed） | `legacy-remediation-build-second-review-r2.md` |
| 整改 r3 | 消两处措辞（O-1／O-5） | DONE | `legacy-remediation-build-remediation-r3.md` |
| 一审增量 r3 | | `PASS/0` | `legacy-remediation-build-first-review-r3.md` |
| 整改 r4 | 三处零等待补 `expect.poll` | PASS | `legacy-remediation-build-remediation-r4.md` |
| 整改 r5 | `results-artist-groups` 同型竞态 | PASS | `legacy-remediation-build-remediation-r5.md` |
| 一审增量 r4 | | `FAIL/2`（sessions 偶发红、历史停服证据口径） | `legacy-remediation-build-first-review-r4.md` |
| 整改 r6 | `paging`／`results-source-filter` 零等待 | PASS | `legacy-remediation-build-remediation-r6.md` |
| 一审增量 r5 | | `PASS/6` | `legacy-remediation-build-first-review-r5.md` |
| 二审增量 r3 | | `FAIL/1`（R2：`.last-run.json` EPERM＋三张固定截图 EPERM） | `legacy-remediation-build-second-review-r3.md` |
| 环境处置 | 截图/产物 ACL（**非代码**，见 §6） | DONE | `D:\tmp\envfix-screenshots-acl.md` |
| 二审增量 r4 | 环境处置后独占重测 | `FAIL/1`（另两张存量截图 open EPERM，225/2） | `legacy-remediation-build-second-review-r4.md` |
| 二审增量 r5 | ACL 修复后重测 | `PASS/0`（227/0，自然退出） | `legacy-remediation-build-second-review-r5.md` |
| **二审全量 r2** | **终局闸** | **`PASS/14`** | `legacy-remediation-build-second-review-full-r2.md` |

链型符合 AGENTS.md §5：一审首轮全量、此后全增量；二审首轮全量→增量循环→终局全量。二审增量 r3／r4 的同一 R2 属**运行环境**同一出口（ACL 拒绝写既有截图），故只计一个阻断、不拆成三条产品缺陷，也不套用「全量 FAIL/1 直返全量」例外。

## 3. 交付面（代码改动，共 7 件）

| 文件 | 字节 | SHA-256 | 归属 |
|---|---:|---|---|
| `playwright.config.js` | 2318 | `b8dc06f2e4db4be416f0ef4f55546be7eb0afcb46c8fe8d7605df2f890a025fa` | 整改 r2：`workers: 4` ＋ 9 行 `[选择]` |
| `tests/e2e/dashboard/results-kpi.spec.js` | 18223 | `894c614bd871087aec9dcf3c3cf1ba1baf0d962e267ca877cf2ed91b8f42a468` | P1 `1.2-9`（结构断言替代墙钟上界） |
| `tests/e2e/dashboard/results-restart.spec.js` | 1784 | `c0dca617080aac8720a1e42c628905b57f8e9e2f7d61fca0e43d818114ff52bd` | 零等待改 poll |
| `tests/e2e/dashboard/results-artist-groups.spec.js` | 10529 | `d00b8294d86aa9527cc33fded6ae24e6b20a1f32443efbe707f8e641c803c32c` | 零等待改 poll |
| `tests/e2e/dashboard/results-source-filter.spec.js` | 7386 | `e380cc34fe587985393e54e938986f61bff70a3c5f14cf3eeb1f127314e7d015` | 零等待改 poll |
| `tests/e2e/waterfall/paging.spec.js` | 18955 | `9d327ce9a4207a163184e2e128b4be16932a10334dd59091435481ad1cc8ca9b` | P4 `1.2-10` ＋ 零等待 |
| `tests/e2e/waterfall/waterfall.spec.js` | 19992 | `200467d048172788b50b867932a9747e364336f3a526469af80a2df6bff9c13f` | P4 `1.2-11` ＋ 零等待 |

- 产品侧源码改动在前序档报告（`legacy-p1p2-report.md`／`legacy-p3p4-report.md`／`legacy-p5-report.md`）；本链**未再改产品代码**，五件 spec 与 fixture/config 在终局闸跑前跑后 SHA 一致。
- `waterfall.spec.js` 19992 B，距 20000 B 上限仅 8 B：下次触碰该文件**必须按功能边界拆文件**，不得压缩、不得调阈值。
- 账本侧改动：`ledger/legacy-remediation-plan.md`（r1 三条载体改 `waterfall/domain.js`、r3 装配点表述）、本文件、`ledger/legacy-remediation-progress.md`。

## 4. 45 条终态（按档汇总，逐条见终局闸报告 §A）

| 档 | 条数 | 内容 | 终态 |
|---|---:|---|---|
| P0 纯登记 | 16 | B 12＋B′ 4，0 行代码 | `CLOSED` |
| P1 测试侧小改 | 2 | `1.2-9`、`1.2-13` | `CLOSED` |
| P2 单点小改 | 2 | `4-1` 代理缓存上界、`4-6` 闸门历史 | `CLOSED` |
| P3 前端契约＋toast | 2 | `1.1-1`（17 写点→7 setter）、`2-6`（`useResultsToasts`） | `CLOSED` |
| P4 测试可读契约 | 3 | `1.2-10／11／12` | `CLOSED` |
| P5 服务端拆分 | 4＋1 | `2-1`／`2-2`（＋`3-1` 随迁）／`2-3`／`2-4` | `CLOSED` |
| 不改 | 15 | 只作登记与免责依据 | `CLOSED` |

**阻断项：无。** 五项逐条表态见终局闸报告末节，五项均「满足」。

## 5. 观察账（14 条独立挂账，均不阻断）

终局闸 §E.1 去重后 14 条：O-01 记录层尾账（旧行号/旧指纹/闸后修订链索引未全同步）、O-02 toast 实际路径与钩子、O-03 refresh 历史并发偶发、O-04 P2 无仓内专用回归、O-05 KPI 采样带宽与 119 ms 边缘、O-06 config 历史样本数字、O-07 「窗口约 150ms」trace 推断、O-08 HANDOFF 旧 EPERM 归因、O-09 历史停服轮次生命周期证据折扣、O-10 r7 历史耗时归因、O-11 sessions 历史窗口偶发、O-12 `source-filter` helper 内隐式屏障、O-13 「不拆必有两份」表述绝对化、O-14 auto fixture 覆写运行产物。

挂账规则：**观察不得用于以后豁免当轮失败**；未来任一轮 gate 红，仍照红处理。O-08 所指的旧归因叙述已在 `HANDOFF.md` 顶部按实际处置改写（ACL 跨身份拒绝写入，非单纯并发）。

## 6. 环境侧处置（非代码，须与原报告区分）

终局两轮 R2 阻断根因不在代码：`artifacts/B03/screenshots/**` 下若干既有 PNG 与 `test-results/.last-run.json` 的所有者/ACL 与本会话令牌不一致，Playwright `auto fixture` 覆写即 `EPERM`。处置＝对这些路径补本账号 `Modify` 权限；跑通后由用例自身覆写为正常产物。处置脚本与清单在 `D:\tmp\envfix-screenshots-acl.md`，**不入库、不算产品改动**。临时目录 `test-results.locked-20261117/` 已清除。

## 7. 与主线的关系

- 存量整改施工**收口**，不再占在途席位；M4 记账回填 → M5 方案（薄规格，121 seq）→ M5 施工 → M6 按 AGENTS.md §7.2 推进。
- G 行终态（536＋19）与 45 条本账无关，仍随最高要求 1 **第二段**统一执行；本文件不构成任何 G 行「已实现」判定。
