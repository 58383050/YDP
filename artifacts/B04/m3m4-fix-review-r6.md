# B04 · M3+M4 整改 r7 —— 施工一审 r6（同一席续审，只读仓库）

> 会话：`r275-b04-m3m4-review-l4`（续 r5 `PASS/0` 的同一会话）。只读仓库：本轮只写本报告一个文件，未改 `src/`、`tests/`、`tools/`、其它 artifacts；未 `git add/commit/stash/checkout`；未派 agent。
> 判据 = 项目最高要求（AGENTS.md 五项原文）：① 功能完整（每条规则落地且有可运行证据，不丢 seq 覆盖）② 模块化（依赖单向、领域可脱离 UI 测、单文件 ≤20 KB）③ 禁止补丁套补丁（同一业务规则只有一个权威实现，不用覆写/旁路/兼容层/后置迁移）④ 禁止给不存在的东西加判定、校验（不放无调用方公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退）⑤ 必须留下良好的修改空间（小改动不牵涉太多更改、同一事实不得多处重复表示）。
> 本轮态度：r5 过宽被二审 r3 纠正，本轮既不因前车之鉴偏向从严、也不偏向从宽，按件判。E01 的语义问题是派单点名「最可能的分歧点」，本报告 §2.1 正面回答。

---

## ① 候选前后哈希与 gate 实跑输出

**候选字节身份**（主控复核基线 = 本轮前后实测，脚本已补入 `task-last-round.spec.js`，75 件）：

```text
BEFORE（本轮开工，node D:/tmp/srfixhash2.cjs | tail -1）
TOTAL_BYTES=573298 FILES=75 MISSING=0
AFTER （本轮收尾，写报告后复跑）
TOTAL_BYTES=573298 FILES=75 MISSING=0
FILE_HASH_MISMATCH=0
```

`git status --short -- src tests tools` 与开工时逐项一致（29 件 `M`、46 件 `??`，全为预置候选工作树，非本轮改动）；7 个 r7 改动文件 mtime 均为 18:39—18:42、`fill.json` 18:44、`rule-table.md` 18:56，全部早于本轮审核；r1—r5 报告 mtime 13:05/13:54/14:16/15:51/17:16 未动。只读边界成立。

**自己实跑的 gate（贴实际输出，均为本轮前台实跑，不引用旧证据文件）**：

| gate | 命令 | 本轮实际输出 | 退出码 |
|---|---|---|---:|
| 全量单测/集成 | `node --test` | `ℹ tests 819` / `ℹ pass 818` / `ℹ fail 0` / `ℹ skipped 1` / `duration_ms 15093.77` | 0 |
| 目标集成 E08/E09 | `node --test tests/integration/crawl/task-routes-round.test.js`（r7 证据复跑） | `ℹ pass 5` / `ℹ fail 0` | 0 |
| 全量 Playwright | `node node_modules/@playwright/test/cli.js test --workers=1`（PowerShell） | `153 passed (2.1m)` | 0 |
| 体积机检 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | `SIZE_OVER_20000=0`（空清单） | 0 |
| 校验器 1 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| 校验器 2 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| 校验器 3 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=798` | 0 |
| 校验器 4 | `node tools/verify-batch-table.mjs B04` | `PASS T2…T7` / `统计：已实现 98 / 未实现 214 / 待依赖 3` / `PASS BATCH-TABLE B04` | 0 |
| 候选哈希 | `node D:/tmp/srfixhash2.cjs \| tail -1` | `TOTAL_BYTES=573298 FILES=75 MISSING=0` | 0 |

- 目标 e2e `task-last-round.spec.js` 单跑 = `1 passed (3.1s)`（r7 证据 `m3m4-srfix-r7-e2e-target.txt`，本轮未单独重跑，已含在全量 153 内）。
- 真库真实投影探针 `m3m4-srfix-r7-probe.mjs`（本轮亲自执行）：`P_SOURCE_KEYS` 8 键含 `dupPages`、`P_DETAIL_FIELD_COUNT=7`、`P_DUP_PAGES=1`、`PROBE_EXIT=0`。
- 本轮自建反例 `D:/tmp/r6-counterexample.mjs`（本轮亲自执行，输出见 §2.1）后复跑哈希仍 `573298/75/0`，未污染候选。

**环境噪音如实登记、不作产品缺陷**：
- 本轮全量 Playwright **首跑即 `153 passed / EXIT=0`**，未复现 r7 证据中的 `task-scroll.spec.js:132` 30s 超时抖动；r7 首跑 `152 passed / 1 failed` + 隔离重跑 `1 passed` + 全量复跑 `153 passed` 三重记录属资源抖动，按派单不作为产品缺陷。
- 本轮未复现 `EPERM` 只读沙箱；Playwright 走 PowerShell（`webServer: node src/server/main.js` 需 Windows PATH），`--workers=1`（规避默认 7 worker V8 OOM）。
- `verify-readers` 输出的两条 `TEST_ONLY`（`createErrorReport.capture/flush`）为既存条目，与本轮 `dupPages` 无关。
- Playwright 生成 `test-results/.last-run.json`（45 B，19:42）：必要 gate 的运行产物，不在 75 件候选清单内、不在 `src/tests/tools/artifacts` 产品面，非本轮有意写入，如实登记。

---

## ② E01 / E02 逐条判定

### 2.1 E01（`M3M4-SR3-E01`，功能，第 1 项）：**表面关闭 / 口径缺陷 → 阻断**

**机械闭合部分：真实、逐项核过（这些不构成阻断）**

| 核点 | 实测 | 判定 |
|---|---|---|
| `counters.js:93—100` `dupPages` 只数 `facts.pages` 中 `state==='previous'`，与 `newPages` 同一 `for` 循环、同一 `p.source`、同一 `byWork/byPage` 基底 | `dupPagesBySource.set(p.source, …)`；无 `checked - newPages`（`:92` 仅禁止性注释，代码无该表达式） | 真 |
| 不可核实来源同口径 `null` | `counters.js:104—109` 与 `completeWorks/partialWorks/pendingPages` 一并置 `null`；E08 `:84`、E09 `:114`、payload D `:69` 三处钉死 | 真 |
| `task-view.js:131` 只透传 | `dupPages: metSource(key)?.dupPages ?? null`，与相邻 6 项同形，无新分支 | 真 |
| `labels.js:307—315` 7 字段、注释与实现一致 | `Object.freeze` 7 项，含 `dupPages:'已重复图片页'`；`:302—306` 注释口径即 `state==='previous'`，与代码一致（但「与 G-CAND-212 示例对应」的宣称不实，见下） | 真 |
| `TaskLastRound.vue` 无硬编码 6 | `:36` `v-for="k in detailKeys"`；`:81—82` `detailKeys = Object.keys(LAST_ROUND_DETAIL_FIELDS)` | 真 |
| 断言非伪覆盖 | `task-last-round.spec.js:27` `toHaveCount(7)`、`:28—30` 7 标签逐个 `toContainText`（含「已重复图片页」）、`:32/:34` 两条反例；`task-routes-round.test.js:76—79` 8 键 `deepEqual`、`:110—111` `newPages=1` 且 `dupPages=1`（真实非 0） | 真 |
| 不污染既有指标 | `pageKeys` 只收 `state==='new'`（`:95`）、`workCounts` 由 `completeWorks/partialWorks` 累加（`:61—62/:83—88`）、`newPageTotal=pageKeys.size`（`:118`）、`kpis` 由二者派生（`:215—219`）；`dupPages` 仅在 `sources[source]`，不进任何一处 | 真 |
| `_task-payload.js:67—69` 夹具 | Y/P 补真值、D 未知全 `null`（含 `dupPages:null`），「未知」场景未失真 | 真 |
| 第二处「重复」口径 | 全 `src/` 扫 `dupPages|已重复`：仅 `counters.js`（唯一累加）、`task-view.js`（透传）、`labels.js`（标签）三处，无第二套判定 | 真 |
| 生产者/消费者/`verify-readers` | 生产者 `counters.js:98/:103`，消费者 `task-view.js:131` → `TaskLastRound.vue:36—37` → e2e `toContainText`；`verify-readers` `PASS ZERO-READER keys=798`，无该面的 ZERO-READER/TEST_ONLY 行 | 真 |

**但「机械闭合」不等于「E01 关闭」。以下为本轮正面判定。**

**（a）原件口径（`G_CURRENT_EFFECTIVE_CLEAN.json:1322`，G-CAND-212，MP04=B，已 Locked）**：

> 「同一 Pixiv PID 多个图片页经过现有合法逐页筛选与**跨来源匹配**时，S04 直接分项显示真实"新增图片张数""**已重复图片张数**""待确认/未知图片张数"……示例五页：**p0/p1 经原规则已确认与 Y 来源收录图片重复**，p2/p3 确实本轮新增，p4 尚未可靠确认 → 显示**新增 2 张、已重复 2 张、待确认 1 张**。三项须互斥，**以可信页身份及现有去重证据为准**，未知不得计入新增或重复……此决定只是展示统计口径，不制定新的跨源相似度、图片匹配或自动合并算法。」

`G-CAND-329`（`:2396`）：「……**所有数字必须真实且口径准确**」。`R275-GRILL-D013_用户裁决.json:12`：「G-CAND-212/214/219 **已锁定**其它统计字段」——本条为已锁定规则，权威顺序 #4 生效。`06_后发工程决定与裁决/` 全库检索 `212/已重复/重复图片/口径/裁定` = 0 命中；`09_需求补全与用户裁决/` 仅 D013 确认锁定，无重定义；`09_当前仍待核实的需求缺口.md` 无本条。`ledger/SCHEDULE.md`、`BATCH_PLAN.md` 无口径裁定。**权威链中不存在把「已重复」重定义为「此前已收录」的裁决。**

**（b）实现口径（`counters.js:90—91` + `settlement.js:39—47`）**：`pageStatesFromRows` 只以 `row.created_at >= windowStartedAt ? NEW : PREVIOUS` 切态，按 `page_key` 取最后一行；**完全不读 `page_basis` / `content_key` / 是否 `merged_page`**。`dupPages` = 本轮窗口之前创建的版本行数。这是**时间口径**，不是「跨来源去重证据」口径。

**（c）正面回答：不等价，且构成口径缺陷，非「可接受的等价表述」。**

派单把原件「已重复」注为「原本已确认属于其它来源」、把实现注为「此前已收录」——两者是不同分类轴：原件按**页身份是否与已收录图片归同**（与谁重复、由现有去重证据判定）；实现按**版本行创建时刻是否早于本轮窗口**。二者在原件自带示例上给出不同数字。本轮用真内存库 + 真实 `taskDetail` 投影把 G-CAND-212 的示例落成可运行反例（`D:/tmp/r6-counterexample.mjs`，跨来源归同证据按 `admission.js` 的真实载体 `page_basis='md5_equal'` 构造，本轮亲自执行）：

```text
WINDOW_STARTED_AT=1699999999000
VERSION_ROWS=[{"page_key":"p0","source":"P","page_basis":"pages_response","created_at":1700000000000},
              {"page_key":"p0","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
              {"page_key":"p1","source":"P","page_basis":"pages_response","created_at":1700000000000},
              {"page_key":"p1","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
              {"page_key":"p2","source":"P","page_basis":"pages_response","created_at":1700000000000},
              {"page_key":"p3","source":"P","page_basis":"pages_response","created_at":1700000000000}]
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":2,"dupPages":0,...}
Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":2,"dupPages":0,...}
G-CAND-212 原件示例要求：p0/p1 已重复=2 张、p2/p3 新增=2 张
r7 实产：P.newPages=2 P.dupPages=0 / Y.newPages=2 Y.dupPages=0
跨来源重复证据（md5_equal）在库=2
EXIT=0
```

即：**原件要求「已重复 2 张」的 p0/p1（库中 `md5_equal` 证据 2 行俱在），r7 计入 `newPages`、`dupPages=0`**。反向亦错：`task-routes-round.test.js:89—115`（E09）把「同源 P、上一轮已收录、`pageBasis:'pages_response'`」的 p0 判为 `dupPages=1`，而原件「已重复」是「与 Y 来源收录图片重复」的跨来源归同，同源旧页不属此类。**两个方向都不等价，故非等价表述。**

我也核过对 r7 最有利的读法并予排除：
- *「此决定只是展示统计口径，不制定新算法」* → 该句是**不要求新建算法**，不是允许改用无关事实；它明写「**以可信页身份及现有去重证据为准**」，而 `created_at` 不是去重证据。示例本身是验收口径：实现必须能产出「新增2/已重复2/待确认1」，反例显示产不出。
- *「现有事实模型没有跨来源重复判定器，取 `previous` 是唯一可测事实」*（`m3m4-srfix-r7.md:112` 原话）→ **与代码不符**：`src/server/platform/works/admission.js` 文件头即「**去重与跨源两级（work／页）归同的唯一权威**」，`:61—70` `findWorkByContentKey`（跨源 md5）、`:81—90` `findSamePageRowByContentKey`（页级 md5 对碰）、`:191—196` `pageBasis='md5_equal'`、`:200—211` `result='merged_page'`；`versions.js:27—35` 把 `content_key`/`page_basis`/`source`/`created_at` 真实持久化进 `work_version`；`settlement.js:65` 经 `listVersions` 读的正是这些行。跨来源归同事实**已存在且已在读面内**，r7 只是未取用。「不虚构一个当前事实模型不存在的判定器」这句前提为假。
- *「口径局限已如实登记在 §1.4 与 `labels.js:302—306`」* → 如实登记局限值得肯定，但 G-CAND-329 要求「**口径准确**」，披露不等于满足；`labels.js:304` 还把原件示例改写成「p0/p1 **原本已确认**、重复计数 → 已重复 2 张」，**删去了原件「与 Y 来源收录图片重复」这一跨来源限定**，使注释看起来与实现相符，属对原件的失真转述。
- *「按派单裁定取此前已收录页＝重复收录页」*（`m3m4-srfix-r7.md:112`）→ 在可审计记录（`artifacts/`、`ledger/`、`06_/`、`09_/` 全库检索 `此前已收录页＝重复收录页` 等）**仅命中 r7 报告自身**，无独立裁定文件；当前一审派单不含该裁定，反而明确要求一审「判……是否等价……正面回答」。AGENTS.md §5「一审逐条拿编号去原件核对，**判据不是方案文档自洽**」——即便存在整改派单的口头指引，也不能替代对已锁定原件的核对，更不能据此把 seq 315 记为完整已实现。

**（d）违反二审 r3 对 E01 的验收定义（这是把口径缺陷升为阻断的直接依据）。** `m3m4-second-review-r3.md:200`：「删除前者不能关闭后者的展示义务；**后续服务事实尚未接入，也应如实处理未知和交付归属，不能继续把 315 登记为完整已实现**」；`:202`：「`task-last-round.spec.js:32` 禁止出现"去重"文案……**不能证明合法去重成果已经保留**」。r3 的 E01 义务是「保留合法图片页重复成果」并「未接入时如实处理未知与交付归属」，不是「补一个标签 + 任意非 0 值」。r7 的处置恰好相反：`fill.json` seq 315 `status=已实现`，`plan` 明写「以页级 `previous` 事实补『已重复图片页』」并「判已实现」，用一个不同事实的值登记为完整已实现。**E01 未按其定义关闭 = 表面关闭。**

**（e）结论**：E01 **表面关闭**。机械部分全部真实（上表 10 项），但「已重复图片页」承载的数字与 G-CAND-212/329 已锁定口径不等价，可运行反例（原件自带示例）证明数字错误；seq 315 记为「已实现」违反二审 r3 `:200/:202`；权威链无口径重定义裁决。违反**第 1 项（功能完整：规则落地且数字口径准确、证据须对应义务段）**。诚实路径本应如 r3 所指出：字段存在、未知承载 `null`、按「后续服务事实尚未接入」登记 `待依赖 @Bxx`，而非以时间口径的实测值冒名已锁定指标并记「已实现」。

### 2.2 E02（`M3M4-SR3-E02`，证据，第 1 项）：**关闭**

- `task-last-round.spec.js` 实测 **47 行**（`wc -l` = 47；本轮亲自 Read 全文逐行核对）。
- `fill.json` 5 行 `ev` 指针本轮逐行落点核对：seq 313 `:21`（`toHaveCount(3)` 三来源卡）、seq 315 `:27`（`toHaveCount(7)`）＋`:28—30`（7 标签）＋`:32/:34`（两反例）、seq 321 `:41—44`（三 KPI）＋`:46`（`toHaveCount(5)`）、seq 325 `:46`、seq 432 `:41—44`——全部落在真实行且描述与断言一致；integration 115 行文件的 `:62/:76—79/:81—84/:86/:89/:94—104/:110—111/:114` 亦逐行对得上。
- 本轮自写分段扫描器（按每次 `task-last-round.spec.js` 出现处到下一个文件路径 token 之间取窗口，避免把别的文件行号误判）：`fill.json OCCURRENCES=8 GT47=0 BAD=[]`、`rule-table.md OCCURRENCES=8 GT47=0 BAD=[]`。无 `>47` 残留；`grep :180/:191/:195` 的命中经文件名上下文核对为 `task-page.spec.js:180` 等**另一较长文件**的合法指针，非本缺陷残留。
- seq 315 `plan` 已删「SR2-E01 方案 A」无出处措辞：`fill.json`/`rule-table.md` 含「方案 A」= 0/0；`verify-batch-table B04` T4/T5/T6/T7 全 PASS。
- E02 关闭，**不升格、不降格**，是本轮按件判「不偏向从严」的落点。

---

## ③ 新发现缺陷与报告诚实性

**本轮不新增第 2 条阻断**，以免夸大（派单「不偏向从严」）。以下报告诚实性问题均服务于 E01 的口径替换，作为 §2.1 阻断的支撑证据登记，不单列编号：

1. **「按派单裁定」无出处**（`m3m4-srfix-r7.md:112`）：可审计记录全库检索无独立裁定文件；当前一审派单不含该裁定、反而要求一审判定等价性。该归属无法被证实，不能作为口径替换依据。
2. **「唯一可测的页身份事实就是 `work_version.created_at` 与轮次窗口的关系」「不虚构一个当前事实模型不存在的『跨来源重复判定器』」（`m3m4-srfix-r7.md:112`）与代码相矛盾**：`admission.js:1/:61—90/:191—211` 即跨来源 work／页归同唯一权威，`versions.js:27—35` 已持久化 `content_key`/`page_basis`，`settlement.js:65` 已在读该行集。这是事实性错误陈述，而非「如实登记局限」。
3. **`labels.js:304` 失真转述原件**：把 G-CAND-212 示例的「p0/p1 经原规则已确认**与 Y 来源收录图片重复**」改写为「p0/p1 原本已确认、重复计数」，删去跨来源限定以迁就实现。

**报告诚实性其余项核过、如实**：§0.1 历史 FINAL 更正与实档一致（本轮亲自 `grep ^FINAL:`：r1 `FAIL/3`、r2 `FAIL/2`、r3 `PASS/0`、r4 `FAIL/3`、r5 `PASS/0`），且如实指出派单括号「r2 FAIL/3」亦误；§0.2「方案 A」删除属实（0 命中）；§0.3/§6 字节账 `573298-569398=3900`、`569398-569244=154` 算术自洽（+154 B 半成品、+3900 B 七处改动为 r7 自述，本轮无法重建改前逐文件态，见「未验证项」）；§3 全量数字（819/818/0/1、153 passed、size 0、四校验器 PASS、哈希 573298/75/0）与本轮实跑一致。

---

## ④ 五项逐条表态

| 最高要求 | 结论 | 依据 |
|---|---|---|
| **1 功能完整** | **不通过（唯一阻断）** | E01「已重复图片页」口径与已锁定 G-CAND-212/329 不等价，原件自带示例的可运行反例产出错误数字（`dupPages=0` 而非 2）；seq 315 记「已实现」违反二审 r3 `:200/:202`「后续服务事实尚未接入……不能继续把 315 登记为完整已实现」。E02 已关闭、gate 全绿、其余 seq 覆盖不丢，均不改变本项判定。 |
| **2 模块化** | **满足** | 依赖单向 `settlement→counters→task-view→labels→Vue`；`dupPages` 领域逻辑可由 E08/E09 真库集成脱离 UI 测（本轮 `node --test` 819 全绿）；`Get-ChildItem … -gt 20000` = `SIZE_OVER_20000=0`；未压缩/代码生成/`--no-verify`/上调阈值。 |
| **3 禁止补丁套补丁** | **满足** | `dupPages` 落在既有唯一权威 `metricsFor`（`counters.js:93—103`），投影/标签/断言均改既有面，无覆写、旁路、兼容层、后置迁移；无第二处「重复」口径。 |
| **4 禁止给不存在的东西加判定、校验** | **满足** | 新增字段有真实生产者（`counters.js:98/:103`）与真实消费者（`task-view.js:131`→`TaskLastRound.vue:36—37`→e2e 断言）；`verify-readers` `PASS ZERO-READER keys=798`，无该面 ZERO-READER/TEST_ONLY；E09 令 `previous` 分支真实可达并断言 `1`；无不可达分支/「以后可能」回退。**注**：字段测的是 `previous` 时间事实、标签却是「已重复」——这是 §2.1 的第 1 项口径缺陷，不是「给不存在的东西加判定」，按件不混入本项。 |
| **5 必须留下良好的修改空间** | **满足** | `dupPages` 与 `newPages` 是同一 `facts.pages` 事实上 `state==='previous'`／`state==='new'` 两个**互斥互补切面**（非同一事实的两次表示）：同一循环、同一基底、单一累加处（`:98`）；字段集由 `labels.js` 单一对象定义、Vue 由 `Object.keys` 渲染无硬编码 6；载荷单一夹具；加一项指标只牵动「统计→投影→标签→断言」一条竖切。 |

---

## ⑤ 未验证项与观察项（分列，不互相升降）

**未验证项**（本轮确实未独立复现，非缺陷）：

- U-1：r7 §0.3/§6 的 `569398 → 573298`（+3900 B）**逐文件增删明细**：本轮只核了算术自洽与收尾哈希，未重建改前 75 文件态、未逐文件比对 +3900 B 的来源；`rule-table.md` 是否确由 `export-batch-table.mjs B04` 重生成（r7 自述）本轮未独立重跑导出器（仅跑 `verify-batch-table` 校验）。
- U-2：r7 三份历史反例文本（`probe-before`／`counter-*`）的**历史运行时点**归属无法由当前文件认证；本轮亲自复跑的是 `probe.mjs`（改后）与自建 `r6-counterexample.mjs`。
- U-3：整改派单（r7 执行者所据）的**正文**不在可审计记录内；「按派单裁定」是否存在口头指引本轮无法证实或证伪，仅能判定「可审计记录中无该裁定、当前一审派单不含该裁定」。
- U-4：`admission.js` 跨来源归同事实（`content_key`/`page_basis`）**接入 S04 展示**的具体工作量与归属批次未评估；本轮只判定「该事实已存在、已在 `settlement.js` 读面内、r7 未取用」，不代替方案决定。

**观察项**（不构成阻断，不得升格）：

- O-1：r7 §1.4 与 `labels.js:302—306` 已如实承认「不区分本来源重复／他来源先收录」——披露局限值得肯定，但按 §2.1 不构成口径等价。
- O-2：`task-view.js` 中 `newPages` 取 `snapSource`（`roundSnapshot` → `listWorksByRound` 全量），`dupPages` 取 `metSource`（`roundMetrics` → `listSettledWorks` 已结算），二者投影源不同；此为既存设计（`newCount`/`checked` 等亦然），非 r7 引入，本轮未见由此产生的回归。
- O-3：r7 首跑 Playwright `task-scroll.spec.js:132` 30s 超时、复跑 153 全绿；本轮首跑即 153 全绿，未复现，按派单记为环境抖动。
- O-4：`test-results/.last-run.json` 为 Playwright gate 产物，非候选、非产品面，已如实登记（§①）。
- O-5：`labels.js:304` 对原件示例的失真转述、§1.4 的事实性错误陈述，按 §③ 作为 E01 阻断的支撑证据登记，不另立阻断、也不降格为纯观察。
- O-6：r7 §0.1 已自行更正「前四轮均 FAIL/3」并指出派单括号「r2 FAIL/3」亦误，本轮复核一致；属记录层已处理事项。

---

## 附录 A：反例脚本（自包含，二审可独立复现，不依赖 `D:/tmp`）

§2.1(c) 的反例输出来自下列脚本。它只用仓库内真实模块（`tests/integration/crawl/_task-fixture.js` 真 `:memory:` 库、`src/server/platform/works/versions.js` 的真实写入器 `insertVersion`、真实 `f.view.taskDetail()` 投影），按 `admission.js:195` 的真实载体 `page_basis='md5_equal'` 构造跨来源归同页；未驱动 `admitSourceRecord` 全流程（跨来源归同的判定结果由该载体直接给出，不影响「`dupPages` 是否消费该事实」这一被测点）。把下文存为任意 `.mjs` 后在仓库根 `node <file>` 即可复现，仓库零改动：

```js
// G-CAND-212 原件自带示例（p0/p1 与 Y 来源收录图片重复、p2/p3 本轮新增）落到真实投影
import { pathToFileURL } from 'node:url';
const base = pathToFileURL(process.cwd() + '/').href;   // 仓库根
const { createTaskFixture, NOW } = await import(base + 'tests/integration/crawl/_task-fixture.js');
const { createVersions } = await import(base + 'src/server/platform/works/versions.js');

const noopT = { after() {} };
const f = createTaskFixture(noopT, { now: NOW });
f.addArtist(1, '甲');
const round = f.addRound({ batchId: 'b-r6-ce', startedAt: NOW - 1000 });
const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
const workId = 51;
f.addWork({ roundId: round.id, artistId: 1, source: 'P', workId });
f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId });
f.repository.settleRoundWorks(round.id);
f.db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, NOW - 5000);
const versions = createVersions(f.db);
// p0/p1：本轮经跨来源 md5 对碰确认与 Y 收录图片重复（admission.js 的 merged_page 载体）
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-51', pageKey: 'p0', pageBasis: 'pages_response', now: NOW });
versions.insertVersion({ workId, source: 'Y', sourcePid: 'sy-51', pageKey: 'p0', pageBasis: 'md5_equal', now: NOW });
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-51', pageKey: 'p1', pageBasis: 'pages_response', now: NOW });
versions.insertVersion({ workId, source: 'Y', sourcePid: 'sy-51', pageKey: 'p1', pageBasis: 'md5_equal', now: NOW });
// p2/p3：本轮确实新增
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-51', pageKey: 'p2', pageBasis: 'pages_response', now: NOW });
versions.insertVersion({ workId, source: 'P', sourcePid: 'sp-51', pageKey: 'p3', pageBasis: 'pages_response', now: NOW });

const rows = f.db.prepare(
  'SELECT page_key, source, page_basis, created_at FROM work_version WHERE work_id = ? ORDER BY id',
).all(workId);
const d = f.view.taskDetail(task.id);
const p = d.lastRound.sources.find((s) => s.key === 'P');
const y = d.lastRound.sources.find((s) => s.key === 'Y');
console.log('VERSION_ROWS=' + JSON.stringify(rows));
console.log('P_SOURCE=' + JSON.stringify(p));
console.log('Y_SOURCE=' + JSON.stringify(y));
console.log('G-CAND-212 要求：已重复 2 张 / 新增 2 张');
console.log('r7 实产：P.newPages=' + p.newPages + ' P.dupPages=' + p.dupPages +
            ' / Y.newPages=' + y.newPages + ' Y.dupPages=' + y.dupPages);
console.log('跨来源重复证据（md5_equal）在库=' + rows.filter((r) => r.page_basis === 'md5_equal').length);
```

本轮实跑（`node D:/tmp/r6-counterexample.mjs`，与上文同源）输出：

```text
VERSION_ROWS=[{"page_key":"p0","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p0","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
 {"page_key":"p1","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p1","source":"Y","page_basis":"md5_equal","created_at":1700000000000},
 {"page_key":"p2","source":"P","page_basis":"pages_response","created_at":1700000000000},
 {"page_key":"p3","source":"P","page_basis":"pages_response","created_at":1700000000000}]
P_SOURCE={"key":"P","newCount":1,"checked":1,"newPages":2,"dupPages":0,"completeWorks":1,"partialWorks":0,"pendingPages":0}
Y_SOURCE={"key":"Y","newCount":1,"checked":1,"newPages":2,"dupPages":0,"completeWorks":1,"partialWorks":0,"pendingPages":0}
G-CAND-212 要求：已重复 2 张 / 新增 2 张
r7 实产：P.newPages=2 P.dupPages=0 / Y.newPages=2 Y.dupPages=0
跨来源重复证据（md5_equal）在库=2
```

---

## 阻断项（编号、现象、复现、违反项、为何阻断）

**M3M4-FR6-E01 — E01 表面关闭：「已重复图片页」为时间口径，非 G-CAND-212 已锁定的跨来源去重证据口径；seq 315 被登记为完整已实现。**

- **现象**：`counters.js:90—100` + `settlement.js:39—47` 把「已重复图片页」实现为 `created_at < round.started_at` 的 `previous` 页数；G-CAND-212（`G_CURRENT_EFFECTIVE_CLEAN.json:1322`）要求的是「以可信页身份及现有去重证据为准」「p0/p1 经原规则已确认与 Y 来源收录图片重复」的跨来源归同张数。二者分类轴不同，`labels.js:304` 以删去「与 Y 来源收录图片重复」的方式转述原件以迁就实现。
- **复现命令 / 文件:行**：
  ```text
  node D:/tmp/r6-counterexample.mjs
  # 真内存库 + 真实 taskDetail：p0/p1 带 page_basis='md5_equal'（admission.js 跨来源归同载体），
  # 全部本轮 created_at=NOW；输出 P.newPages=2 P.dupPages=0 / Y.newPages=2 Y.dupPages=0
  # 原件 G-CAND-212 示例要求「已重复 2 张、新增 2 张」→ 实现给「已重复 0」。
  ```
  反向：`node --test tests/integration/crawl/task-routes-round.test.js`（E09 `:89—115`）把同源 P 上一轮 `pages_response` 页判为 `dupPages=1`（原件口径不属「已重复」）。
  权威核对：`grep -rn "已重复\|212\|裁定" _intake/.../06_后发工程决定与裁决/ _intake/.../09_需求补全与用户裁决/` → 无口径重定义；`R275-GRILL-D013_用户裁决.json:12` 确认 212 已锁定；`m3m4-second-review-r3.md:200/:202` 明令「后续服务事实尚未接入……不能继续把 315 登记为完整已实现」「不能证明合法去重成果已经保留」；`artifacts/B04/fill.json` seq 315 `status=已实现`。
- **违反第几项**：**第 1 项（功能完整）**——已锁定规则的数字口径不准确（G-CAND-329 `:2396`「所有数字必须真实且口径准确」），证据（E09/probe/断言）测的不是义务段要求的那个事实，seq 315 却记为「已实现」。连带：把「已重复」标签贴在 `previous` 事实上，与第 5 项「同一事实不得多处重复表示」的精神相悖（一个事实两种命名口径），但根因与阻断均归第 1 项，不重复计数。
- **为何构成阻断**：功能是否落地只能拿编号回原件核对（AGENTS.md §5「判据不是方案文档自洽」）。本条为已 Locked 规则，其自带示例即验收口径；可运行反例证明实现产出的数字与要求不符，且二审 r3 明确禁止在事实未接入时登记完整已实现。gate 全绿、E02 关闭、机械字段齐备只能证明「补了一个字段和一个非 0 值」，不能证明「合法图片页重复成果已经保留」。按派单「按件判、不偏向从严」，本轮不追加第 2 条阻断，但此条不得降格为观察项。

---

FINAL: FAIL/1
