# B05 M6 批次收口登记二审 r4（增量）

## §0 对象指纹

复核二审 r3 的 F-01、F-02 所涉 seq 47、674、688，以及收口登记。按本次放宽裁定，功能完整及模块化四子条与 20 KB 上限为阻断判据，记录层微瑕及最高要求 3—5 挂账。

| 对象 | 字节 | 实算 SHA-256 |
|---|---:|---|
| `artifacts/B05/fill.json` | 101386 | `37527122FD7FE2F78C8B6430110F84B952125AFCE34F67D2E34D78CD3E2A47F0` |
| `artifacts/B05/rule-table.md` | 176799 | `8F66F7B264B5311F993E1F1F7ED4097379772753ADCC7CBCE7CF57954CCAEC5D` |
| `artifacts/B05/m6-stage1-closeout.md` | 5924 | `1A891810FFAA40EA9AEDBEE378C2714468A7D328C80DB0F00B2C1AFFE42F6963` |
| `artifacts/B05/m6/m6-closeout-first-review-r4.md` | 5555 | `08111B3EBCBEB6D4475FB294FFEC4776D1A99CB479DAF1D470E8DE2BE706BF6C` |
| `artifacts/B05/m6/m6-closeout-second-review-r3.md` | 18315 | `12AF8F7F370EF9AD90445F15560984B6F75A1E9FC4E5265E7E2E7FE7BD3572F7` |

现行 fill、规则表和登记的三个指纹均与一审 r4 §0 所列一致。一审 r4 实物的机读结论唯一，末行为 `M6_CLOSEOUT_FIRST_REVIEW_R4: PASS/0`。

## §1 S01—S04 逐条实测

### S01 · 两条缺陷闭合

| 缺陷／seq | 原文分段、现行记录和承接 | 判定 |
|---|---|---|
| F-01／47（G-CAND-52） | `ledger/rules.jsonl:47` 约束独立浏览历史与变相恢复收藏，保留重启、滚动位置及 GM-040 DPY 标记。现行 `fill.json:144` 为「待依赖」、`["@B06"]`。ev 保留 `tests/e2e/waterfall/waterfall.spec.js:197` 无最近历史和 `tests/integration/waterfall/prefs-restart.test.js:92` 位置锚点等既有证据，DPY 标记实际运行归 @B06 逐账号供方。 | 闭合 |
| F-01／674（GM-323） | `ledger/rules.jsonl:674` 要求漏抓、补录按既定规则排序，保留独立的 DPY 标记点更新及成功失败规则。现行 `fill.json:679` 为「待依赖」、`["@B06"]`。ev 保留 `tests/unit/waterfall/sort-key.test.js:57`、`:117` 的补扫及补录不置顶证据，DPY 标记点实际运行归同一供方。 | 闭合 |
| F-02／688（GM-319） | `ledger/rules.jsonl:688` 要求整轮持续计算保存、轮中卡片稳位、完成后统一重排且不保锚、真重排才提示，新作入流受 GM-324／325 发布门槛约束。现行 `fill.json:796` 为「待依赖」、`["@B06","@B08"]`。ev 保留 `tests/unit/similarity/688-order-change.test.js:58` 的重排判定和 `tests/unit/web/688-completion-refresh-race.test.js:127` 的完成回顶等既有证据，生产检索和通知分别归 @B06 封面缓存、@B08 通知接入。 | 闭合 |

F-01 的生产边界经 `src/server/main.js:210`、`src/server/wiring/dpy.js:10` 实读确认，`accountBoundaryOf` 为空时 `src/server/dpy/computation.js:80` 在计算及落账前抛出 503。供方已由 `ledger/SCHEDULE.md:267` 的 DPY-ACCOUNT-PROVIDER-01 交给 @B06。

F-02 的生产装配在 `src/server/main.js:233` 传入空封面供方，`src/server/wiring/similarity.js:31` 仅在供方存在时装配执行链。`src/web/main.js:51` 登记 @B08 通知出口，`:54` 的会话装配未传入 `notify`。承接范围见 `ledger/SCHEDULE.md:148` 的封面缓存和 `:179` 的通知。三行状态和证据与 `artifacts/B05/rule-table.md:32`、`:99`、`:113` 对齐。

### S02 · 计数与登记

直接解析 fill 的 `rows`，按 status 分组得 **153 行，106 已实现／33 待依赖／12 未实现／2 不涉及**。`depends` 中 `@B05/Mx` 计数为 0。登记 §1 表③与 §2 的计数一致，§2 对三条整改的批次归属相符。§5 第 60、61 行已回填一审 r3、二审 r2 的 PASS/0，第 62、63 行记录二审 r3 FAIL/2 和本次归属修订。一审 r4 实物已通过，但 §5 第 64 行仍写「待派」，本项的登记同步结论以 §3 O-01 为准。

### S03 · 校验器复跑

| 命令 | 实际末行 | 退出码 |
|---|---|---:|
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |

批次表 T1—T7 均通过，表与计划各 153 条，键集合、序列和原文一致。排期 S1—S6 均通过，覆盖漏 0、多 0。

### S04 · 增量边界与模块化

以二审 r3 §0 的 fill 哈希验证当时的临时导出镜像，按 seq 比较两版结构化记录，实得 `CHANGED_SEQ=47,674,688`。其余 150 行的比对用于验明变更边界，沿用 r3 的审核结论。

`node D:/tmp/b05-fp.cjs` 复算得 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与二审 r3 和一审 r4 的源码及用例候选一致。接口依赖、模块职责、组合装配和状态持有者均沿用同一候选。本轮按钩子列出的后缀复扫 `src`、`tests` 的 647 件代码文件，超过 20000 字节为 0。运行复核限 S03 的两项只读校验器，S01 使用 r3 已验证的测试证据和现行装配锚点。

## §2 缺陷

阻断 0 项。F-01、F-02 的已交付段及跨批承接均已据实入账。

## §3 观察

- **O-01 审核链同步仍有一处滞后。** `m6-stage1-closeout.md:64` 的一审 r4 仍为「（待派）」，报告列为「—」。实际报告 `m6/m6-closeout-first-review-r4.md:57` 末行已是 PASS/0，并绑定当前候选。按本次放宽裁定列为记录层挂账。
- **O-02 待依赖汇总口径。** `m6-stage1-closeout.md:23` 将 33 行汇总为 @B06／@B08。结构化实算为 @B06 19、@B06＋@B08 3、@B08 3、@B12 2、@B02 1、空值 5。空值五行的实际承接见 r3 S03。三条整改的结构化依赖均齐。
- **O-03 历史缺陷编号。** `m6-stage1-closeout.md:46` 仍列 S22-1、S23-1，`review-m5/B05M5-build-second-r23.md:219`、`:221` 对应的原编号为 S23-1 与 S23-2，沿用 r3 的记录层挂账。

M6_CLOSEOUT_SECOND_REVIEW_R4: PASS/0
