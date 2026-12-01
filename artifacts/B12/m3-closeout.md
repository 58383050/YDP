# B12 M3 收口登记

日期：2026-12-01　范围：`SEQ=946,832`（PF-118、PF-004）
候选：工作区未提交，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`
指纹：`files=1358`、`23a74c423afd052ed3e1f7f580b92c3be0ded5d6ff8df727b19c289381947712`（r19 施工与 r8 二审两次独立重算一致）

**结论：`M3_CLOSEOUT: PASS`** —— 六条阻断全部闭合，二审增量 PASS/0。

## 一、审核链

| 轮次 | 席位 | 结论 |
| --- | --- | --- |
| 一审 r17 | codeg 编码+审核组 | `M3_R17_FIRST_END: closed=5/5 fail=0 warn=2` |
| 二审 r6 | codex/gpt-6.2-sol | `M3_SECOND_R6_END: closed=0/2 fail=3 warn=2` |
| 一审 r18 | codeg 编码+审核组 | `M3_R18_FIRST_END: closed=3/3 fail=0 warn=3` |
| 二审 r7 | codex/gpt-6.2-sol | `M3_SECOND_R7_END: closed=0/2 fail=6 warn=0` |
| 一审 r19 | codeg 编码+审核组 | `M3_R19_FIRST_END: closed=6/6 fail=0 warn=1` |
| 二审 r8 | codex/gpt-6.2-sol | `M3_SECOND_R8_END: closed=6/6 fail=0 warn=1`（终局） |

施工报告：`artifacts/B12/m3-r19.md`（§1—§6 逐条红→绿，§7 技术出口，§8 五项表态）。

## 二、六条闭合内容

| 项 | 闭环事实 | 证据 |
| --- | --- | --- |
| F-01 端点身份 | `sameEndpoint` 比 origin＋path＋六个身份参数；替换参数即 `wrongEndpoint` | `http-get.js:232-241`；`946-r19-closures.test.mjs:136-215`；回放 D2／D3／K |
| F-02 对照遍历 | 候选数组逐个查询，首个 `present` 即确认；全不可用为 `control_unavailable` | `artist-existence.js:63-101`；同文件 `:217-258`；回放 B2／B3 |
| F-03 逐来源过闸 | 逐来源判定与缺失联动先跑完，整体改名闸在循环之后 | `artist-rename.js:130-154`；同文件 `:260-286`；回放 I |
| F-04 Y 独立归属 | 按归属行 `yid` 直选来源，不要求同 work 有 P 行 | `artist-unavailable.js:39-58`；同文件 `:288-313`；回放 E2 |
| F-05 登录受限 | `requiresLogin` 在 challenge／404 正文之前判定 | `pixiv-user-verdict.js:18-27`；同文件 `:315-337`；回放 J |
| F-06b 反查死字段 | 请求 `source`／`workId`、D／Y 空 `accountUid`、`work.sourcePid` 均无读点 | `work-artist.js:6-78`；`danbooru.js:49-57`；同文件 `:339-372` |

## 三、分诊与观察挂账

按 `REVIEW.md` §4.5 对 r7 的六条逐项分诊，落纸于 `artifacts/review-dispatch/B12-m3-second-r7-triage.md`：

- `F-06a`（`names[0].name` 与 `observation.name` 同值、D／Y 空 `accountUid`）判 `观察` —— 与 r18 一审 W-01／W-03 同一事实，二审无新证据。r19 施工顺带收敛，本轮记 W-01 一条。
- **挂账 W-01**：`artist-existence.js:17` 与 `pixiv-user-verdict.js:20` 各写一次 `requiresLogin` 守卫。r8 实测两处结论一致，按 §2 挂观察，不阻断；后续若再动该链，须收成一处或写明分工。

## 四、技术出口

- 定向 gate：`215 / pass 215 / fail 0`（二审 r8 独立复跑；施工报告更窄的 `946*/832*` 子集为 `147/147`，二者不矛盾）
- 全量串行：`2451 / pass 2450 / fail 0 / skipped 1`（r8 复跑一遍，`duration_ms 378870`）
- 四校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1807`
- 单文件体积：`CODE_COUNT=0`（最大代码文件 19912 B）
- 归属快照：`SNAPSHOT modules=445 seq=252/2 missing=0 state=20`
- 需求包：`PASS_PACKAGE_CHECKS_ONLY`（102 文件、536 G、572 nonG）

## 五、账目影响

- **832**：M2 已记 `已实现`，M3 未改其状态；本轮只确认改名链未被 F-01 的端点比较改动破坏。
- **946**：仍为 `未实现`。M3 闭合的是 R-07（画师存在性）与 R-08（启动改名）的六条阻断；R-06 的作品级状态机（`source_confirmed_deleted` 生产方、`failed_temporary` 写入、`classifyOutcome(http_404)` 抛错、Y `200+[]` 判 ok）属 `B12-DEBT-10` 剩余部分，本轮未结项，按 r7／r8 报告口径保留欠账。
- `fill.json`／`rule-table.md` 未在 M3 期间改写（施工与审核均声明只读）；946 的 `gap` 描述按本节缩窄。

## 六、熔断说明

M3 在一审 r19／二审 r7 时已越过 `REVIEW.md` §4.1 的三轮线（画师存在性同族根因自 r5 起）。未转重设计的原因：r19 一次整改即让六条同时从红转绿，r8 独立复跑 22 个回放场景、215 条定向用例无回归，属「已收敛」而非「反复局部打补丁」。本轮按「收窄」路径收口，并把熔断事实记入 `REVIEW.md` §5 反例。若 946 的作品级部分（DEBT-10）再出现同族反复，按 §4.1 直接转重设计，不再逐轮修。

## 七、遗留

- `B12-DEBT-10` 剩余：R-06 作品级状态机（946）。
- `B12-DEBT-11` 的 ⑤ 项（生产探活 baseUrl 注入与 `/users/<uid>` 主页形态）未见本轮证据，需在 M4 或专项单核实后决定该项是否闭合。
- 观察 W-01（登录受限守卫两处）挂账，不占轮次。
