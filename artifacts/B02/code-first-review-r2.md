# B02 施工 · 代码一审 r2（整改后重审）

**FAIL（1 项阻断）**

判据＝项目最高要求五项（原文见派单，按其逐项判定）。r1 两项阻断中，阻断 2 完整闭合、阻断 1 的实质闭合成立；但整改自带的勘误登记件有 2 项「实际/证据」与代码实况不符，属 r1 同类缺陷（声明不实），须更正后方可 PASS。

---

## §0 候选哈希 + 冻结件核验

| 文件 | 实测 SHA256 前 16 | 与派单 |
|---|---|---|
| fill.json | `b0fa1846b5877749` | 一致 |
| rule-table.md | `9ddfb6d1f6f26d38` | 一致 |
| construction-report.md | `78d7e835e1a4c514` | 一致 |
| plan-errata-r1.md | `b21c51b27489ed86` | 一致 |
| code-fix-report-r1.md | `72ef7fd1923fa4c4` | 一致 |
| refresh.test.js | `2201dc221b86b959` | 一致 |

冻结件：`cat artifacts/B02/candidates/b02-plan.r6.{1,2,3}.md | sha256sum` → **`b5069e95`**，未动。**通过**。

## §1 阻断 1 闭合表（9 行逐行）

| seq | status | 三列登记（源｜目标｜证据批） | 承接依据是否由消费规则推出 | 是否偷接线 |
|---|---|---|---|---|
| 76 | 未实现 | 76｜514/515/516、84｜B10 | ✓ BATCH_PLAN.csv 实测：514/515/516(G-CAND-535/536/537)、84(G-CAND-90) 均 B10 | 无 |
| 88 | 未实现 | 88｜84、534｜B10 | ✓ 84/534 均 B10（G-CAND-90/555） | 无 |
| 595 | 未实现 | 595｜71(G-CAND-77)｜B06 | ✓ 71＝B06，原文「正式原图下载必须按图片优先级 P>Y>D…」引用属实 | 无 |
| 598 | 未实现 | 598｜71｜B06 | ✓ 同上，GM76=C 条款引用属实 | 无 |
| 604 | 未实现 | 604｜6、4｜B05（触发面 B04） | ✓ 6/4 均 B05；plan(5)「正常抓取再访问」触发链写明 | 无 |
| 609 | 未实现 | 609｜6｜B05 | ✓ 同上 | 无 |
| 610 | 未实现 | 610｜4、6｜B05 | ✓ GM-310/311 条款引用属实 | 无 |
| 611 | 未实现 | 611｜4、6｜B05 | ✓ 同上 | 无 |
| 613 | 未实现 | 613｜6｜B05（触发面 B04） | ✓ plan(3)「被后续正常抓取确实访问时」 | 无 |

- 9 行 status **全部仍「未实现」**，未借三列改写为待依赖（(b) 不成立口径逐行写明）；`r1 一审整改（2026-11-09）判定分支 D（乙）`标记恰 1 次/行，可 grep 计数。
- **偷接线复跑**：`grep -rn "createPriorityResolver|createAvailability|createAdapterRegistry|createMetadata" src/server` 除定义文件外 **0 命中**。零现接。
- **实质判定**：阻断 1 的 9 行重判闭合成立（fill 层）。但见 §3——勘误件第 2、6 项的模块级「实际」描述不实，属同一缺陷族的残留。

## §2 报告 §10 实数复算（自算，非转录）

```
N =9  (76,88,595,598,604,609,610,611,613)
MV=14 (95—104,1085—1088)
NI=5  (596,597,600,817,1095)
M =47 (75−9−14−5)；M∩N=∅，M∩MV=∅
未实现 total=70（=9+14+47），不涉及=5
```

M 未混入 9 条口径；construction-report.md:256 已显式声明初版「56 实现逐条落地」不实并按实数更正。**通过**。

## §3 plan-errata-r1.md 逐项

10 项齐备，每项均有「方案位置｜原表述｜实际｜证据」。逐项核对结果：

- **第 1、3、4、5、7 项（§1.1 priority/registry/availability/metadata/adapters 行）：属实**。0 生产 import 与我方独立 grep 一致；第 7 项「链路成立、路径不实（经 main.js platformClient 直连，不经 registry）」与 main.js import 清单吻合。
- **第 8 项（§9.3 计数）：属实**，含复算命令与输出，与我方 §2 复算一致；「P 侧证据只证事实层」的限定正确。
- **第 9、10 项（§7 补 metadata 写路径、availability 消费面两处接缝）：属实且三列完整**，与 fill 9 行同源同口径。
- **第 2 项（failure.js）：不实**。称「0 生产 import；priority 与 availability 均不 import failure；grep -rln "platform/failure" → 0 命中」。**实测**：`src/server/platform` 内 **6 个生产 import**——adapters/{danbooru:6, pixiv:12, registry:13, yandere:9}、network-health.js:12、works/availability.js:8。其 grep 口径（带 `platform/` 前缀）漏掉同级相对 import `'../failure.js'`/`'./failure.js'`，命令输出「0 命中」只证明口径错，不证明事实。
- **第 6 项（network-health.js）：不实**。称「0 生产 import；port-pool.run 的换口判定用内部 isLineFault 谓词，不 import 本模块」。**实测**：`port-pool.js:30 = import { isLineFault } from './network-health.js'`，且 `switchPort/run` 生产调用（r1 已核）。1094 的分类件链**成立**——这条错误陈述恰好把 1094 的链说没了。

波及：`code-fix-report-r1.md` §1.4 摘要句「…network-health 六个模块生产 import 均 0」同错，一并更正。**fill.json 9 行登记不受影响**——各行引用的是具体符号（pick/confirmSourceDeletion/previewFallbackPermitted/applyVisit/applyTagsFromVisit/orderFor/registerNewSource…），这些符号确实 0 生产调用方，行级判定全部维持有效。

## §4 阻断 2 闭合

- **修法性质**：refresh.test.js:148—157 为**条件等待**——`while (backfillSummary === null)` 轮询（10ms 步进）、上限 2s、超时 `assert.fail('onBound 异步链 2s 内未收口：backfillSummary 未落定（boundDetail=…）')` 带上下文。非更长 sleep、非重试掩盖、无 force-exit。**合格**。
- **三连全量（本轮实跑，原始末行）**：
  ```
  RUN1: tests 515 / pass 515 / fail 0
  RUN2: tests 515 / pass 515 / fail 0
  RUN3: tests 515 / pass 515 / fail 0
  ```
- **同域剩余 `setTimeout(` 扫描**：平台测试域命中仅 `sessions.test.js:50/:56`（各 120ms）——否定断言观察窗（mismatch/nologin 流程永不 settle，无可轮询完成标志），与已修缺陷不同型，整改席登记成立；其余轮询型均在条件辅助函数内（loginAndWait / waitFor）。**「唯一同型已修」的判定成立**。

## §5 四支机检 + TEST_ONLY

- `verify-batch-plan.mjs` → PASS V1–V7
- `verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
- `verify-batch-table.mjs B02` → 统计：未实现 70 / 不涉及 5；PASS BATCH-TABLE B02
- `verify-readers.mjs` → 判定：ZERO_READER 0 / TEST_ONLY 85 / 通过 446；PASS ZERO-READER keys=531
- 附：`scan-no-detail-shell` → PASS hits=0
- TEST_ONLY 85 项归属沿用 r1（本轮 src 零改动，分布不变）：B02 新增 31、M4 已 PASS 4、B03 既有 50。

## §6 src/ 零改动核

`git status --porcelain -- src tests migrations` 与 r1 逐项比对：**清单完全一致**（75 项：M 28 + ?? 47，含 B03 侧并行产物），无新增、无消失。本轮改动恰为整改声明的 6 文件（refresh.test.js 位于未跟踪目录内故不入 status）。产品代码零改动。**通过**。

## §7 fill 结构与派生表

- fill.json `rows` 恰 **75** 行；状态分布 70 未实现 + 5 不涉及，与报告一致。
- `rule-table.md` 为 fill 的机械产物：`node tools/export-batch-table.mjs B02` → 「75 条，已判定 75，未判定 0」，**重生成后 SHA256 不变**（`9ddfb6d1f6f26d38…`）——派生确定性成立；`grep -c "r1 一审整改…"` = 9，与 fill 同步。

## §8 阻断清单

| # | 文件:行 | 问题 | 必须怎么改 | 可复跑命令 |
|---|---|---|---|---|
| 1 | plan-errata-r1.md 第 2 项、第 6 项（及 code-fix-report-r1.md §1.4 摘要句） | 勘误件「实际/证据」不实：grep 口径漏同级相对 import。事实：failure.js 有 **6** 个生产 import 方（danbooru:6/pixiv:12/registry:13/yandere:9/network-health:12/availability:8）；network-health.js 有 **1** 个（port-pool.js:30），「port-pool 用内部谓词不 import 本模块」为假。勘误件自称「后续批次引用以本件为准」，含假陈述即把 r1 的「声明不实」缺陷原样带进权威登记 | 只改勘误件第 2、6 项（及整改报告 §1.4 同句）：「实际」改为按符号级陈述——`outcomeFromResponse` 有生产消费方（4 适配器＋network-health）；`isConfirmedDeletion/classifyOutcome/previewFallbackPermitted` 无生产调用方（唯一 import 方 availability 自身无调用链）；`isLineFault` 由 port-pool 生产消费（1094 分类件链成立，验证切换/安全回退两件仍缺链）。证据命令改为 `grep -rn "from '\.\./failure\.js'\|from '\./failure\.js'\|from '\.\./network-health\.js'\|from '\./network-health\.js'" src/server`。fill 9 行与各计数不动。改后回一审（同一会话）复核该两项 | `grep -rn "from '\.\./failure\.js'\|from '\./failure\.js'\|from '\.\./network-health\.js'\|from '\./network-health\.js'" src/server --include=*.js` |

## §9 观察项（含 7 条部分缺链行裁决）

1. **7 条部分缺链行（65/603/608/1036/1090/1091/1094）三列登记裁决**：**须补，随收口记账一次落**，不构成 r2 阻断。理由：这 7 行的乙支同样无生产链，收口记账时本就不能判「已实现」，与其到时返工，不如与 47 行 loc/ev/status 回填同批写入。承接批按同一方法从消费规则推出（不得照抄勘误件第 2/6 项的错误模块结论）：65→同 604 链（B05 seq 6/4，触发 B04）；603/608→B06 seq 71（确认删除/换源）；1036/1090/1091→B10（seq 514—516/84/534，同 76/88 消费行）；1094→按「整合入网络请求/下载重试/任务恢复流程」的原文，在 BATCH_PLAN.csv 消费行（下载/重试面，预计 B06）实测后登记；其 `isLineFault` 件已有生产链（port-pool），登记时按符号级如实分写。
2. sessions.test.js:50/:56 的 120ms 观察窗登记为「非同型」成立（否定断言，无可轮询终态）；若后续该文件再整改，可顺手换成「观察窗内断言不变式」的显式写法，非必须。
3. 勘误件第 4.51 行「以审核轮次的新登记为准，不回改本件」与本次要求其自改不冲突——本次改的是其自身事实错误，不是登记落点调整。
4. e2e 本轮未重跑（src 零改动、派单未列），r1 实测 43 passed 的结论沿用。
5. fill 70 行「未实现」属方案期记账态，47 行已实现面的回填随收口进行（fix-report §5.3 自述），届时按 §9.1 裁决一并处理 7 行。

## §10 结论边界

- 本轮**只判 B02 代码层整改质量**：阻断 2 完整闭合（条件等待＋三连 515/515/0 实测）；阻断 1 的 fill 层闭合成立（9 行重判、承接批可追、零偷接线、实数可复算）。
- **FAIL 仅因阻断 1 项**：勘误件第 2、6 项事实错误。修正为文档级小改，不触 fill/代码/冻结件；改后回一审复核，通过即本轮转 PASS，不要求重跑全量之外的任何机检。
- 账目收口另计：勾选表工作副本勾满仍是唯一定义；47 行回填＋7 行三列补登（§9.1）是收口前置，属主控收口动作与账目两审对象。