# B02 代码一审 r3（复核 r2 整改）

> 主控落盘：本文件为 cn2 审核会话（session r275-b02-code-review1）2026-11-09 16:27 输出的审核报告正文，原文未改。候选哈希：fill.json `74430edd7516b80e…`、rule-table.md `f89bf823d07904a0…`。

**FAIL（2 项阻断）**

判据＝项目最高要求五项（原文见派单，按其逐项判定）。r2 的两处事实更正本身全部复核成立；阻断出自本轮新增核查面：7 行三列登记中有两处引用与实况不符（seq 1091 的批次标注、seq 603 的 GM 编号错配）。

---

## §0 哈希复算 + git 状态

| 文件 | 实测 SHA256（前 16） | 与送审值 |
|---|---|---|
| fill.json | `74430edd7516b80e` | 一致 |
| rule-table.md | `f89bf823d07904a0` | 一致 |
| plan-errata-r1.md | `08b0a9fae0281b44` | 一致 |
| code-fix-report-r1.md | `451066bc48176205` | 一致 |
| code-fix-report-r2.md | `4a4798fdcdb3a6b0` | 一致 |
| construction-report.md | `78d7e835e1a4c514` | 一致 |

冻结件实算：`cat artifacts/B02/candidates/b02-plan.r6.{1,2,3}.md | sha256sum` → **`b5069e952714cb6573411a0450f6acabb37f46c231cb975efc746f389182c815`**，未动。

git 状态（`git status --porcelain`）：`src/`＋`tests/`＋`migrations/` 共 **75 项，与 r1/r2 记录逐项相同**（本轮 r3 开工前后无新增）；`ledger/` 3 个 M（BATCH_PLAN.md/README.md/SCHEDULE.md）经 diff 核实为 **2026-11-09 用户/主控裁定的规程登记**（判定分支 D、承接三条、跨批锚定），非 B02 整改产物，与 r2 §3「ledger 未触碰」声明一致。本轮候选字节与送审值 **6/6 一致**。

## §1 两处事实更正复核（逐符号）

| 符号 | r2 自述 | 我的实测（grep 覆盖 `./x.js`＋`../x.js`） | 判定 |
|---|---|---|---|
| `outcomeFromResponse` | 有生产消费方（4 适配器＋network-health） | import 6 行全落 failure.js（danbooru:6、pixiv:12、registry:13、yandere:9、network-health:12、availability:8）；调用点 danbooru:13、pixiv:23、registry:86/103/108/116/124、yandere:17、network-health:23；pixiv/danbooru/yandere 经 main.js platformClient 直连有生产链 | **一致 ✓** |
| `isConfirmedDeletion` | 唯一 import 方 availability 自身无链 | 仅 availability.js:8 import、:42 调用；availability 全仓 **0 生产引用**（仅 failure.js:3 注释提及） | **一致 ✓** |
| `classifyOutcome` | 同上 | 仅 availability.js:8、:23 | **一致 ✓** |
| `previewFallbackPermitted` | 无生产调用方（仅测试消费） | src/server 内仅 failure.js:58 定义，0 消费 | **一致 ✓** |
| `isLineFault` | port-pool.js:30 import，消费 ：232/:280 | 实测一致（:30 import；:232、:280 两处判定调用） | **一致 ✓** |
| `pickHealthyLine` / `verifyLine` | 仅测试消费 | src/server 生产 0 命中 | **一致 ✓** |

works/availability.js 自身：`grep -rn "works/availability" src/server` → 仅 failure.js:3 注释，**无生产调用方**，与 r2 一致。四模块（priority/registry/availability/metadata）import 级 grep 均 0 命中（failure.js:8 为注释、metadata.js:11 为形参，非 import），r2 §1.3 主动闭合的 priority 矛盾分句更正成立。**§1 无阻断。**

## §2 算式与口径（自算）

```
N=16（76,88,595,598,604,609,610,611,613 ＋ 65,603,608,1036,1090,1091,1094）
   = r1 的 9 ＋ r2 新登记的 7，逐 seq 与两轮整改单一一对应
MV=14（95—104,1085—1088）  NI=5（596,597,600,817,1095）
M=40 = 75−16−14−5；M∩N=∅；status 分布 70 未实现＋5 不涉及（与 r1 完全相同）
```

- **M=40 的语义**：成立。construction-report §10 的「已实现 47（**含 7 条部分缺链**）」中恰把 65/603/608/1036/1090/1091/1094 计入 47；r2 把这 7 条移入 N，40=47−7，被移出的正是同 7 个 seq。
- **口径演进**：成立。16＋40＋14＋5 与 9＋47＋14＋5 是同一覆盖（75 行不变、状态分布不变）下的纯分类演进，只变分类、不变覆盖。报告 §10 附注句「不另行三列登记」是 r1 时点的历史记录，r2 §2 已显式登记演进与优先级——见观察项 O1。
- **无阻断。**

## §3 七条三列登记（逐行）

| seq | status | 三列目标（含 G 编号） | 目标批次实查（BATCH_PLAN.csv） | 判定 |
|---|---|---|---|---|
| 65 | 未实现 | 6（G-CAND-06）、4（G-CAND-04）｜B05 | 6→B05、4→B05 | ✓ |
| 603 | 未实现 | 71（G-CAND-77）｜B06 | 71→B06 | ✓（但 ev 尾「seq 595 GM-208」引用错配 → **阻断 2**） |
| 608 | 未实现 | 71（G-CAND-77 引文逐字核对原件属实）｜B06 | 71→B06 | ✓ |
| 1036 | 未实现 | 514/515/516、84、534｜B10 | 全 B10（G-CAND-535/536/537/90/555） | ✓ |
| 1090 | 未实现 | 同 1036｜B10 | 全 B10 | ✓ |
| 1091 | 未实现 | 514/515/516｜B10 | 全 B10 | 三列本身合规；但同句「标签维消费另见 seq 610/611 **B05**」——**610/611 批次列实查=B02**（GM-310/311）→ **阻断 1** |
| 1094 | 未实现 | 71（GM_F08/GM_F12 链路）｜B06 | 71→B06 | ✓（符号级分写与 §1 实测一致） |

7 行 status 全部维持「未实现」，未借登记改写状态。rule-table 派生：脚本只写回仓内路径，按禁令改用**文本比对**——75 行 loc/ev 逐行比对 **0 失配**、标记恰 16 处（r1 9＋r2 7），未触碰仓库文件。

## §4 「就地更正 r1 报告」裁决

**裁决：允许**（附既已满足的前提）。

理由：
1. 「证据只增不改」的客体是**原件**（需求包、冻结方案、规则原文）与**运行证据**（`artifacts/<批次>/` 的验收产物）。整改报告是整改任务的**当前状态陈述文件**，不是证据原件——它的正确性本身受一审检验，发现其陈述错误时纠正它正是审核闭环的一部分。
2. **可回查性成立**：r2 送审时旧字节哈希（code-fix-report-r1 `72ef7fd1…`、plan-errata `b21c51b2…`）已登记于 r2 派单与 r2 审核报告 §0，可证明改动范围仅限被点名词句；且 r2 §1 以「原表述｜更正后」两段**全文保留**了错误原文（我已比对引文与被更正处语义对应），「更正前原文」没有丢失。
3. 反之若禁止就地更正、强制另开附录，会形成「整改报告说错、附录说对」的双口径并存，恰恰违反第 5 项（同一事实多处表示）。

前提（已满足，今后同类更正照此办理）：更正必须 (a) 在更正记录中全文引用被更正原句，(b) 更正前后哈希均有审核轮次登记，(c) 不触碰 fill 判定字段与冻结件。

## §5 同型穷尽清单

| # | 断言位置 | 复跑命令 | 实测 | 判定 |
|---|---|---|---|---|
| 1 | plan-errata #1（priority 0 生产 import） | `grep -rn "import [^;]*from '[^']*priority\.js'" src/server` | 0 命中 | 成立 |
| 2 | plan-errata #2（failure 6 import 方＋符号分层） | `grep -rn "from '\.\./failure\.js'\|from '\./failure\.js'" src/server` | 6 行，与所列文件：行号一致 | 成立；证据枚举漏 yandere:17、registry:116/124 调用点 → O2 |
| 3 | plan-errata #3（registry 0 import；`grep -rln "adapters/registry"` 0 命中） | 同上两口径 | import 0；内容串 0 命中 | 成立 |
| 4 | plan-errata #4（availability 0 import；仅 failure.js 注释） | `grep -rn "works/availability" src/server` | 仅 failure.js:3 注释 | 成立 |
| 5 | plan-errata #5（metadata 0 import；`works/metadata` 0 命中） | 同上 | 0 命中 | 成立 |
| 6 | plan-errata #6（network-health 1 import 方；验证切换面仅测试消费） | `grep -rn "from '\./network-health\.js'\|from '\.\./network-health\.js'"` ＋ `pickHealthyLine/verifyLine` | port-pool.js:30 一行；两符号生产 0 | 成立 |
| 7 | code-fix-r1:32（9 行同款「对应函数 0 生产 import」） | 见 #1/#2 | 对 76/88/604/609/610/611/613 成立；对 595/598 的 isConfirmedDeletion/classifyOutcome import 级不成立（有 availability import）、符号级（无全链生产消费）成立 | 表述不精确 → O3（已被同文件 ：112 符号级更正覆盖，结论不变） |
| 8 | code-fix-r1:112—113（更正后符号级陈述） | 见 §1 | 逐符号一致 | 成立 |
| 9 | code-fix-r1:114 / code-fix-r2:49（priority 0 命中，仅 failure.js:8 注释、metadata.js:11 形参） | 同 #1 | 一致 | 成立 |
| 10 | construction-report:141（「1099 独立导航入口 0 命中」） | `grep -rn "1099\|导航" tests/` | sessions.test.js:123 路由枚举用例＋platform-accounts.spec.js:26「无新增导航项」断言在册 | 成立（断言存在性核过；测试重跑不在本轮，见 O4） |
| 11 | code-fix-r2 §1 证据块（6 行/1 行/preview 0 命中） | 同 #2/#6 | 一致 | 成立 |

**同型穷尽结论：无「不成立」级阻断**；两处表述不精确见 O2/O3。

## §6 整体自洽与原件对照

- **fill 结构**：75 行、70 未实现＋5 不涉及（实查）；rule-table 为 fill 机械派生（§3 文本比对）。
- **报告 §10/§11/§12**：§10 实数与 fill 一致；§11 移交 14 条与 fill MV 14 一致；§12 补记记 r1 整改（与 code-fix-report-r1 一致），r2 文档级更正按 r2 §5.2 由 r2 件接续、报告哈希未变（未就地改），自洽。§12 末行「e2e 5 passed」为 B02 平台 scope（r1 实测全量 43 中 B02 占 5），口径成立。
- **原件对照（seq−1 索引逐条回原件）**：65（G-CAND-71，G_CURRENT_EFFECTIVE_CLEAN.json :435 行 id 实查相符）、71（G-CAND-77「只有P经可靠确认永久下架/删除…」逐字属实）、595（GM-060）、598（GM-076/Q76-C）、603（GM-208）、604（GM-209）、608（GM-296）、609（GM-309）、610（GM-310 自定义 Y＞D＞P）、611（GM-311）。fill 的 index 约定 1-based 全部对上：GM-060=2、GM-076=5、GM-208=10、GM-296=15。**唯一错配＝「seq 595 GM-208」**（见阻断 2）。
- **git**：src/tests 75 项与 r1/r2 相同；ledger 3 M 为 2026-11-09 规程裁定登记，非 B02 产物。

## §7 阻断清单

| # | 定位 | 判据 | 证据 | 应改成什么 |
|---|---|---|---|---|
| 1 | `artifacts/B02/fill.json` seq 1091 ev：「标签维消费另见 seq 610/611 **B05**」 | 派单 §1.3：目标/互指 seq 的批次以 `ledger/BATCH_PLAN.csv` 批次列实查为准，不一致即阻断 | 实查 `awk` BATCH_PLAN.csv：610（GM-310）、611（GM-311）批次列均＝**B02**，非 B05。按批次列读法该句与实况不符；按「最终验收证据所在批」读法虽与 610/611 自身三列一致，但账目表述不得依赖读者消歧 | 改为无歧义写法，如「标签维消费另见 seq 610/611（B02 同批，未实现；其最终验收证据所在批 B05 seq 4/6）」；改后 `rule-table.md` 重生成（预期仅 1091 行变化） |
| 2 | `fill.json` seq 603 ev 尾＋`plan-errata-r1.md` #10＋`code-fix-report-r2.md` §2 表 603 行，三处同款「seq 595 **GM-208** 对象分工」 | 第 1 项（引用可回查）＋原件判据：`GM_F03.json` 实查 GM-208=idx9（1-based 10）＝**seq 603 本条**，seq 595＝**GM-060**（idx1） | fill 595 自身 ev 正确写「seq 603（GM-208）裁全部来源永久不可访问时的卡片保留」；fill 603 同 ev 前文也写「仍按**本条**原文判定（GM-208）」——同句自认 GM-208=本条，句尾又把它配给 seq 595，自相矛盾且与原件错配 | 三处统一改为「seq 595（GM-060）换源判定」或「seq 595 与 GM-208（本条）的对象分工」；status/三列目标不动；rule-table 重生成 |

两处均为文档级小改（fill 两行 ev、勘误件一句、r2 报告一处、rule-table 重生成），不触产品代码、不改任何状态与三列目标；改后按内容层规则回一审复核（同一会话），通过即本轮转 PASS。

## §8 观察项

1. **O1**：construction-report §10 附注「状态不改、不另行三列登记（按整改单口径只重判 9 条）」为 r1 时点历史记录，与 fill 现状（7 行已登记）表面冲突；r2 §2 已显式登记口径演进并声明接续。裁决：**不阻断**；随收口 40 行回填时将 §10 对齐为 16/40 口径（r2 §5.2 已预留「r3 补改」选项，可并入回填一次落，不必单开一轮）。
2. **O2**：plan-errata #2 证据枚举漏 yandere.js:17、registry.js:116/:124 三个调用点。结论不受影响（registry 自身无生产调用链，其内部调用不构成生产消费；该断言是「有消费方」的存在性陈述）。可在下次触碰该件时顺手补全，非必须。
3. **O3**：code-fix-report-r1:32 的「每行同款 0 生产 import」对 595/598 import 级不精确（isConfirmedDeletion/classifyOutcome 有 availability import），符号级成立且已被同文件 ：112 覆盖，不影响任何行判定。
4. **O4（本轮未覆盖项）**：本轮未重跑 `npm test`／机检——src/tests 字节与 r2 送审态相同（r2 已三连 515/515/0＋四支 PASS），本轮变更面仅 fill/文档；若主控要求运行证据，可在整改后复跑一轮作为 r4 入口。
5. **O5**：ledger 3 个 M（判定分支 D、承接三条、跨批锚定登记）属 2026-11-09 裁定规程，与 B02 整改无关；其中「跨批锚定」要求共享文件用符号锚不写裸行号——fill 现有行多为 `文件:行`，属 B03 账目 r12 提出的存量口径问题，收口回填时可一并评估，本轮不判。

## 结论

- 本轮候选字节与送审值 **6/6 一致**，冻结件仍 `b5069e95`。
- r2 两处事实更正**全部复核成立**（§1 逐符号一致）；口径演进算式成立（§2）；7 行三列的目标 seq 与批次实查 5/7 完全合规，2 处引用级缺陷构成阻断（§7）。
- 就地更正裁决：**允许**，前提（引文保留＋哈希留痕＋不触判定字段）已满足并沿例（§4）。

FINAL: FAIL / 2