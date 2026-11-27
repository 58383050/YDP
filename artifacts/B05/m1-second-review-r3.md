# B05 施工 · M1 二审增量 r3

本轮结论：**R05 已闭合；阻断 0 项，观察 2 项。** 本轮只审补充申报、补正形态、数字及引用一致性、新失配与 I1—I4。`m1-first-review-r6.md` 只核身份，未读取其结论作为依据。仓库保持只读；脚本、快照、diff 和本报告均在 `D:/tmp/b05_m1_second_r3/`。

**1. 候选指纹与本轮边界**

独立遍历 `src`、`tests` 全文件，按相对路径升序，以 `sha256[:16] + ' ' + size.padStart(8) + '  ' + path` 逐行生成清单，使用 LF 并加尾 LF 后取 SHA-256。这里的 BYTES 是清单文本长度，不是源码体积合计。

| 时点 | FILE | BYTES | SHA-256 |
|---|---:|---:|---|
| 开工 | 375 | 24853 | `a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162` |
| 收工 | 375 | 24853 | `a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162` |

另亲跑 `node D:/tmp/b05-fp.cjs`，实际输出：

```text
FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
```

收工由 `python -B D:/tmp/b05_m1_second_r3/close.py` 重算并与本席保存的 r2 收工清单比较，实际输出：

```text
CLOSE FILE=375 BYTES=24853 SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
OPEN_CLOSE_MANIFEST_BYTES_EQUAL=True
R2_CLOSE_R3_CLOSE_MANIFEST_BYTES_EQUAL=True
OPEN_CLOSE_OBJECTS_EQUAL=True
CHANGED_OBJECTS=[]
NEW_B05_FILES_DURING_REVIEW=[]
TRACKED_OPENING_INVENTORY_COUNT=50
OPEN_CLOSE_GIT_STATUS_LINES_EQUAL=True
```

开工、收工均重读下列对象的真实字节；两端 SHA、字节及 mtime 均一致：

| 对象 | 字节 | SHA-256（开工＝收工） |
|---|---:|---|
| `artifacts/B05/m1-fix-r4.md` | 8558 | `8309ef064351321d56f2004e0e69498999a90519a7a769c117398c6024010629` |
| `artifacts/B05/m1-first-review-r6.md` | 21982 | `4245b698f90e56eba80a74692c2ea2c9c78d5e3ee4ec89728990498d78bf85f7` |
| `artifacts/B05/evidence/receipts.md` | 2245 | `7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089` |
| `artifacts/B05/m1-fix-r2.md` | 16075 | `0c702ac649bd6eeda1ff50686ff87e2882ac570d1eae248810c65583a3f55f21` |
| `artifacts/B05/m1-report.md` | 20778 | `528ac51abf88bd7a53dc9e09e67c6b44df4de723dc1de90c5260794fb2921248` |
| `artifacts/B05/construction-plan.md` | 144652 | `ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227` |
| `artifacts/B05/rule-table.md` | 102100 | `b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195` |

其中本轮两份新文档为整改 r4 与一审 r6。`.md` 不属于 20 KB 钩子的十二种代码扩展名；一审文档 21982 B 不构成代码文件超限。

本轮**没有重跑 gate**。理由是本单明确允许在候选未变时不复跑，而源码清单与本席 r2 收工清单逐字节相同。r2 的 `928 tests / 927 pass / 0 fail / 1 skipped`、四校验器 PASS、357 件代码文件 ≤20000 B，是上轮本席的实跑记录，**不是本轮新产输出**。本轮不使用一审或作者的 gate 输出代替亲验。

**2. R05 红→绿及四点复核**

上轮最小补正的原文仍在 `artifacts/B05/m1-second-review-r2.md:257`：

> 最小补正建议：只补齐实改申报，不改判据/产品/账目终态。非代码对象可按以下原文→应改为修订或另附同等清晰的补充申报：

该段给出了两种可选形态。本轮按其实际要求核对，不增加“必须改旧报告”的条件。

| 复核点 | 本席所见与实测 | 判定 |
|---|---|---|
| 路径、三处内容、认领旧句是否齐全 | `m1-fix-r4.md:18-24` 逐字引 `m1-fix-r2.md:14` 并明确“这句是错的”；`:30-33` 点名 receipts 路径及前后指纹；`:47-63` 分列跨批定性、转换宿主、整行记账限制三处改动 | 满足最小补正 |
| 新增补充申报是否有效 | r4 明确补正哪份报告的哪句，并完整列出漏报文件及内容；历史报告与 receipts 的当前字节均保持不变。符合上轮允许的“另附同等清晰的补充申报”，也符合 `AGENTS.md:64` 的本轮证据只增不改要求 | 形态合法 |
| 数字、逐句引用是否真实 | 旧副本亲算 2056 B、现文亲算 2245 B，净增 189 B；两端完整 SHA 与 r4 一致；r4 引用的 receipts 第 25—29 行逐行全等 | 通过 |
| 是否新增失配、夹带口径或计划 | 新文件只补历史实改申报，三份消费端文本的现行事实一致；没有新增产品义务、公开面、schema、迁移或写路径。两处散文口径列观察项 O9/O10，不作为功能缺漏 | 无新增阻断 |

本席执行 `python -B D:/tmp/b05_m1_second_r3/audit.py`，重新检索原五份申报与新增申报，实际输出：

```text
ORIGINAL_DECLARATION_RECEIPTS_HITS m1-fix-r1.md=0
ORIGINAL_DECLARATION_RECEIPTS_HITS m1-fix-r2.md=0
ORIGINAL_DECLARATION_RECEIPTS_HITS m1-fix-r3.md=0
ORIGINAL_DECLARATION_RECEIPTS_HITS plan-change-r1.md=0
ORIGINAL_DECLARATION_RECEIPTS_HITS plan-change-fix-r1.md=0
SUPPLEMENT_RECEIPTS_HITS=16
DECLARATION_PATH_PRESENT=True
ACKNOWLEDGED_ORIGINAL_LINE14_EXACT=True
FIX_R4_LAST_LINE=FIX: 1/1
```

这重现了红条件：原申报面确实没有列 receipts。绿条件由新增 r4 的完整内容成立，不能只凭命中次数或 `FIX: 1/1` 判断。

为复核内容，本席读取上轮保存在临时目录的旧字节副本 `D:/tmp/b05_m1_second_r2/pre-r2/artifacts/B05/evidence/receipts.md`，重新计算并与现文作 diff；没有只引用旧报告中的数字：

```text
RECEIPTS_BEFORE_RECOMPUTED {"bytes": 2056, "sha256": "2a3d2cad610e57b72a0581ef52b8ff14992d212c9e8701b91aed98ad6dbb7f59"}
RECEIPTS_CURRENT_RECOMPUTED {"bytes": 2245, "sha256": "7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089"}
RECEIPTS_SIZE_DELTA=189
DECLARED_BEFORE_BYTES_AND_SHA_MATCH=True
DECLARED_AFTER_BYTES_AND_SHA_MATCH=True
RECEIPTS_QUOTE_LINE_25_EXACT=True
RECEIPTS_QUOTE_LINE_26_EXACT=True
RECEIPTS_QUOTE_LINE_27_EXACT=True
RECEIPTS_QUOTE_LINE_28_EXACT=True
RECEIPTS_QUOTE_LINE_29_EXACT=True
```

实际 diff 全部只有以下一块，三处语义变化均已在 r4 逐项申报：

```diff
--- r2-before/receipts.md
+++ current/receipts.md
@@ -22,7 +22,9 @@
 
 ## 跨批登记（M1 段无新增三列项）
 
-- seq 642 的 P 侧日期缺口属**批内偏差**（见 `m1-report.md` §5-1），不是跨批 `@Bxx` 待依赖——
-  Y/D 完整生产链已闭环、排序链乙段成立；P 侧补录接线随其生产消费链（604/609 再访问覆盖）落地时
-  走同一 `toPostedAtMs` 权威符号，无需新迁移、无新机制。
+- seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
+  原「批内偏差」定性作废）——Y/D 完整生产链已闭环、排序链乙段成立；P 侧取日期须对每个 illust
+  加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，接入时走同一
+  `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
+  账上 642 不得整行记「已实现」。
 - §10.4 预期待依赖各项（689/704—706/REQ-D019-1 等）均属 M2—M5 范围，M1 不涉。
```

补正不要求修改历史报告。依据有两点：`AGENTS.md:64` 原文为“**证据只增不改**：每批的证据放 `artifacts/<批次>/`，不在原文件上追加改写。”；本席 r2:257 已允许另附补充申报。r4:18-24 对旧句作明确否定，:30-63 给出了替代的完整申报面，旧报告仍可作为历史材料读取。

本席也检查了“只读旧报告”的实际消费风险：

```text
$ rg -n 'm1-fix-r[24]\.md|evidence/receipts\.md' src tests tools ledger
无命中，EXIT=1
```

该结果仅用于说明这些目录内不存在按此路径消费历史整改申报的产品或工具链。未来人工回填的事实入口是 receipts 与 m1-report 的现行内容，两者本来已经一致，新增 r4 又明确认领漏报。没有发现必须重写旧报告才能修复的消费链缺陷。此认定只针对本轮新增补正，不将 r4 对历史编辑的说明扩展成可重写旧证据的一般许可。

**3. I1—I4 增量判定**

| 项目 | 独立核法与证据 | 结论 |
|---|---|---|
| I1 改动完备性 | 全树 mtime 扫描在整改 r4 开工后只见 r4 与一审 r6；本席 r2 封存的 13 个对象全部逐字节匹配；源码清单完全相同；git 状态新增的第三个路径是主控转写的本席 r2 报告，其全文与本席原临时报告相等；receipts 历史漏报已被新增 r4 完整认领 | 通过，无未申报实改 |
| I2 红→绿复现 | 红：原五份申报 receipts 命中均为 0；绿：r4 点名路径、前后指纹、三处改动、否定旧句，且引用现文五行全等 | R05 已闭合 |
| I3 消费端反证 | receipts:25-29、m1-report:30/:162-180、r4:40-63 一致保留 P 侧待依赖 @B02（604/609）、Y/D 已交付、同一转换符号、642 不得整行已实现；现宿主存在、旧宿主不存在；没有发现将旧“批内偏差”继续当现行结论的本轮消费点 | 通过，无新失配 |
| I4 增量资格 | 当前增量为补充申报及审核文档，无源码、接口、数据结构、迁移、规则清单变化；无需扩大到全量功能审核 | 具备增量资格 |

I1 的原始状态差集不能简写成“git 只新增两件”。与本席 r2 收工保存的 `git-status-close.txt` 比较，实际输出是：

```text
GIT_STATUS_ADDED_VS_R2=["?? artifacts/B05/m1-first-review-r6.md", "?? artifacts/B05/m1-fix-r4.md", "?? artifacts/B05/m1-second-review-r2.md"]
GIT_STATUS_REMOVED_VS_R2=[]
R2_REPOSITORY_DELIVERY_BYTES_EQUAL_OWN_STDOUT_REPORT=True
R2_REPOSITORY_DELIVERY {"bytes": 34413, "sha256": "7a48d5aa704dd5814c8d795237c0dfa5e025d356fa289e95971a9ef0c635dc13"}
R2_CLOSING_OBJECTS_MATCH=13/13
R2_CLOSING_OBJECTS_CHANGED=[]
```

第三件是既有审核结果的仓库转写，内容与 `D:/tmp/b05_m1_second_r2/m1-second-review-r2.md` 完全相同，属于本轮使用的基线交付物，不是第二件未申报整改。其落盘时间也早于 r4 开工。相较“以 r2 报告已落盘为基线”的本轮内容 delta，确为两份新文档。

亲跑 GNU `stat` 和 `find`，实际输出：

```text
$ stat -c '%s %y %n' artifacts/B05/evidence/receipts.md artifacts/B05/m1-fix-r2.md artifacts/B05/m1-fix-r4.md artifacts/B05/m1-first-review-r6.md artifacts/B05/m1-second-review-r2.md
2245 2026-11-15 19:21:30.837195900 +0800 artifacts/B05/evidence/receipts.md
16075 2026-11-15 19:22:45.091457300 +0800 artifacts/B05/m1-fix-r2.md
8558 2026-11-15 21:14:29.597426700 +0800 artifacts/B05/m1-fix-r4.md
21982 2026-11-15 21:20:31.784212900 +0800 artifacts/B05/m1-first-review-r6.md
34413 2026-11-15 21:09:33.470585700 +0800 artifacts/B05/m1-second-review-r2.md

$ find . -path ./.git -prune -o -type f -newermt '2026-11-15 21:12:54' -print
./artifacts/B05/m1-first-review-r6.md
./artifacts/B05/m1-fix-r4.md
```

mtime 只作为改动面排查，文件未变还结合哈希和已保存字节判定。r4:74-78 当时只命中自身的输出，发生在后续一审 r6 新建之前；本席现跑命中两件，不构成其当时取证造假。

I3 的三份现文逐项核对如下：

| 事实 | receipts.md | m1-report.md | m1-fix-r4.md |
|---|---|---|---|
| P 侧归属 | :25、:27，待依赖 @B02（604/609） | :30、:163、:168-180 | :40-42、:49-51、:63 |
| Y/D 已交付与 P 未齐的边界 | :26 | :30、:166-169 | :41、:63 |
| 转换权威 | :28，`yandere.js#toPostedAtMs` | :30、:107，当前宿主 yandere；:171-172 同一符号 | :43、:53-57，旧宿主删除、现宿主折回 |
| 记账限制 | :29，不得整行已实现 | :168-170，不得整行已实现 | :44、:59-63，完整申报这句新增 |

对应现文亲读摘录：

```text
receipts.md:25 - seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
receipts.md:28   `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
receipts.md:29   账上 642 不得整行记「已实现」。
m1-report.md:168 > （`evidence/m1-fix-r1-f3-probe.txt`）；**账上应记** seq 642 为「Y/D 已实现；P 侧待依赖
m1-report.md:169 > @B02（604/609）」，**不得整行记「已实现」**（`posted_at=null` 平台的排序走 GM-020 技术异常
```

现存路径与引用再核：

```text
src/server/platform/adapters/yandere.js:22:export function toPostedAtMs(raw, unit) {
src/server/platform/adapters/danbooru.js:7:import { toPostedAtMs } from './yandere.js';
CURRENT_HOST_EXISTS=True
REMOVED_HOST_EXISTS=False
CONSUMER receipts B02=True SEQS604609=True NOT_WHOLE_IMPLEMENTED=True
CONSUMER m1-report B02=True SEQS604609=True NOT_WHOLE_IMPLEMENTED=True
CONSUMER m1-fix-r4 B02=True SEQS604609=True NOT_WHOLE_IMPLEMENTED=True
```

这些检查核的是文档消费事实及现存符号，不构成本轮重新验收 R01—R04 或重新执行日期采集链。

**4. 观察项与阻断**

阻断：**无**。R05 红条件本轮已复现，补正后已闭合；没有直接搬运旧 FAIL。

观察项延续上一轮 O1—O8 之后编号；两项均不计入 n：

| 编号 | 所见 | 影响及处理 |
|---|---|---|
| O9 | r4:31 写“旧文件已不存在，改前值无法重算，只能引用该在案记录”。旧副本确实不在仓库当前树，但本席临时目录仍有上轮取证留下的 2056 B 副本 | 本席本轮已亲算改前完整 SHA，且与申报相等。此句的可复算范围描述过宽，不是数值错误或功能缺漏；无需为了它修改历史证据 |
| O10 | r4:33 将历史 receipts 改判称作“记录层”；`ledger/README.md:100-103` 的记录层列举不含该文件，且改变判定的可核事实须按内容层处理 | 不采纳其作为一般免审规则。本轮按内容逐项复核了三处申报及消费事实，没有因该称呼跳过审核。r4:67 对历史更新的解释也不成为重写旧证据的授权；本轮采用新增补充申报本身合法。属分类措辞观察，无新增业务口径或漏审 |

本轮不重判旧观察项，也不据它们增加阻断。

**5. 五项最高要求逐条认定**

以下五项逐字取自当前 `AGENTS.md` 顶部，作为本席判据，不采用整改报告中漏掉“不”字的第 4 项转述：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| 最高要求 | 本轮认定 | 证据及边界 |
|---|---|---|
| 1 功能完整 | 满足本轮增量要求 | R05 实改申报补全；三份现文对 642 交付与依赖的边界一致，无 seq 义务变化、无把 P 缺口冒充交付。未执行终局勾选，也不将其当本轮出口 |
| 2 模块化 | 本轮无回退 | 源码与测试清单逐字节不变，无新代码文件、依赖方向或职责变化；代码体积 gate 按本单允许不重跑 |
| 3 禁止补丁套补丁 | 满足本轮增量要求 | 补正落在新增审核申报，没有增加业务实现、写者、旁路、兼容层或后置迁移；历史报告保持原字节 |
| 4 禁止多余判定、校验 | 满足本轮增量要求 | 未增加公开面、判定分支、校验或“以后可能”的回退；文档指向现存转换符号，未要求为关闭 R05 再造检查器 |
| 5 修改空间 | 本轮无回退 | 用一份明确指向原报告的补充申报完成纠正，不牵动产品与历史报告；三处现行消费事实一致，无新的可独立漂移的运行时常量或配置权威 |

这些认定针对本轮 delta；不能理解为本轮又全量验收了一遍所有方案与产品功能。

**6. 本轮未验证清单与未重判的面**

本轮为增量轮，未重判的方案/功能面清单：

- R01：已有来源真实日期回填；R02：展示平台、日期与平台 ID 同源；R03：方案范围变更、四件文件登记与拆折边界；R04：不可达校验删除。它们不属于本单重新判定范围。
- B05 方案全文及正式范围变更的全量十组判据、153/153 seq 全量覆盖、全量里程碑并集与预算审计。
- M1 39 条义务全量验收、排序/筛选/分页/冻结的其他功能面、迁移 016 幂等、视觉交互及生产采集链的行为重跑。
- 原 O1—O8 的重新判断；本轮只核此次补正及其引用一致性。

本轮具体没有执行的验证：

- `node --test`；十二种代码扩展名的逐文件 20 KB 再扫描；四条 `verify-*`。本单明确允许不重跑，采用前述源码清单全等作为边界证据，不冒称本轮亲跑了 gate。
- 没有执行将来 seq 642 的正式账目回填，也没有改 fill.json、rule-table、CSV 或任何 ledger 文件；这里的 I3 是消费事实的一致性复核。
- 没有拿一审 r6 的结论、作者自报输出作为通过依据；一审 r6 只计算字节、哈希与 mtime。
- 没有读取旧工程、旧补丁链、禁读 tag 或禁用的需求材料目录。

历史字节对照覆盖本席 r2 封存的 13 个对象、完整 src/tests 清单及保存的 receipts 旧副本；其他路径通过 git 状态差集和全树 mtime 排查，未将 mtime 单独当作完整历史字节证明。审核期间另对开工登记的 50 件文件复核字节、哈希、mtime，均未变化。

报告、脚本及实产输出：`D:/tmp/b05_m1_second_r3/m1-second-review-r3.md`、`audit.py`、`scope-audit.txt`、`receipts-before-current.diff`、`close.py`、`closing-and-consumer-checks.txt`、开工/收工 manifest 与对象快照。报告全文同时输出 stdout；没有写仓库文件。

本轮仅关闭 R05 并通过增量审核，不替代项目要求的全量二审收口。

SECOND_REVIEW: PASS/0
