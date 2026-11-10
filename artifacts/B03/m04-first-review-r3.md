B03_M4_FIRST_REVIEW_R3_PASS
B03_M4_FIRST_REVIEW_R3_DONE

# B03 / M4 施工方案 一审报告 r3（只读，核二审 3 项阻断整改 + 28 条全量复审）

判据＝项目最高要求五项原文（AGENTS.md 顶部，缺一不可）。结论口径：0 阻断＝PASS；≥1 阻断＝FAIL；非阻断不构成 FAIL。本报告复核 `m04-second-review-r1.md` 三项阻断（SR-B01—SR-B03）之整改、二审登记 3 项非阻断是否改准、B-01 已通过部分是否被改坏，并对 28 条逐条回原件全量复审。**三项阻断均实质闭合，0 阻断**，故判 **PASS**。作者自述报告（`m04-plan-report-r3.md`）只作登记、不作判据；判据回 `02_现行规则原件_已修正/`，方案写得漂亮不算证据。本审只读，未运行任何构建/测试/校验器/Playwright。

---

## 1. 审核对象与实算

### 1.1 目录内实际候选（以最新一版为准，旧版须已删）

`ls artifacts/B03/candidates/`：`m04-plan` 系仅存 `m04-plan.48251464.1.md`（19886 B）、`m04-plan.48251464.2.md`（19994 B）两卷。`ls artifacts/B03/candidates/m04-plan.0b8bbceb.* m04-plan.c60e265e.*` → `No such file or directory`（r1、r2 两版均已删），候选层恒一份逻辑候选。卷 2 §11 仍为「本候选未宣布 PASS」。

### 1.2 实算哈希表（本审独立计算，不采信作者自述）

| 项 | 实算值 | 复现命令 |
|---|---|---|
| 卷 1 字节 | 19886 B | `wc -c artifacts/B03/candidates/m04-plan.48251464.1.md` |
| 卷 1 SHA256 | `c884013500f2e2225a28f61c037bc80696414d039ab9cb2ddd481c5ab6b21c42` | `sha256sum ...48251464.1.md` |
| 卷 2 字节 | 19994 B | `wc -c artifacts/B03/candidates/m04-plan.48251464.2.md` |
| 卷 2 SHA256 | `25df69fec62f9ff6803796e3e8152bf964fad6df136947d1f64adbb5cac7b58e` | `sha256sum ...48251464.2.md` |
| 1→2 拼接字节 | 39880 B | `wc -c ...1.md ...2.md` |
| 1→2 拼接 SHA256 | `4825146471ae9d43b63b4b43af387add2d5f5da7b8ae2df2bc06f611fb9aa741` | `cat ...1.md ...2.md \| sha256sum` |
| 拼接前 8 位 | `48251464` | 与两卷文件名 sha8 一致 |

注：作者报告 §0 登记值与本审实算一致，但本审以自身实算为准，不以自述替代。

### 1.3 环境与读取清单

| 项 | 值 |
|---|---|
| HEAD | `dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`（`git rev-parse HEAD`），分支 `main`（`git rev-parse --abbrev-ref HEAD`） |
| 工作区 | `git status --porcelain` 仅 9 项未跟踪：两候选卷、r1/r2 一审报告、r1/r2/r3 整改报告、二审报告、`artifacts/B04/`；本审未改候选/报告/`construction-plan.md`/`fill.json`/`ledger/`/`src/`/`tests/`/`artifacts/B04/`，本报告为唯一写入文件 |

实际读取（均只读）：候选两卷全文（卷 1 §0—§5 共 141 行、卷 2 §6—§11 共 138 行）；`m04-second-review-r1.md`（二审 FAIL，3 阻断）；`m04-first-review-r1.md`、`m04-first-review-r2.md`（前序一审）；`m04-plan-report-r3.md`（作者自述，登记用）；`artifacts/B03/rule-table.md`（M4 28 行）；`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（按 28 个 G-CAND id 检索）、`GM_F01.json`（GM-131 / 552）；`artifacts/B03/construction-plan.md`（§5.1 端点、§8 M2/M4 行、§10）；`artifacts/B03/evidence/m1-deferred.md` §1（552 移交）；现有 `src/server/db/migrations/001_identity.sql`、`002_attribution.sql`、`src/server/library/repair.js`、`src/server/library/routes.js`（含 `:68` 接缝与 `:63` 注释）。禁读件（tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`）未读。

### 1.4 28 条原文回溯原件（已核，附复现）

以规则 ID 查 `G_CURRENT_EFFECTIVE_CLEAN.json`，与 `rule-table.md`「原文」列 normalize 空白后逐字比对：

```
python -B -c "import json,re;d=json.load(open('_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json',encoding='utf-8'));byid={e['id']:e for e in d};M4={63,472,473,474,475,476,477,478,479,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499};norm=lambda s:re.sub(r'\s+',' ',s).strip();txt=lambda e:('choice: '+e.get('choice','')+'<br>topic: '+e.get('topic','')+'<br>rule:<br>'+'<br>'.join('  - '+x for x in e['rule'])) if isinstance(e.get('rule'),list) else ('choice: '+e.get('choice','')+'<br>topic: '+e.get('topic','')+'<br>rule: '+e.get('rule',''));rows={};[rows.__setitem__(int(c[1]),(c[2],c[5])) for ln in open('artifacts/B03/rule-table.md',encoding='utf-8') if ln.startswith('| ') for c in [[x.strip() for x in ln.strip().strip('|').split('|')]] if len(c)>=10 and c[1].isdigit() and int(c[1]) in M4];m=sum(norm(rows[s][1].replace('<br>',' '))==norm(txt(byid[rows[s][0]]).replace('<br>',' ')) for s in M4);print('MATCH',m,'DIFF',len(M4)-m,'/',len(M4))"
→ MATCH 28 DIFF 0 / 28
```

原文逐字比对 28/28 MATCH，0 DIFF。此仅证原文转录一致，不代替方案正确性；逐条判据回原件语义（§5）。

---

## 2. 三项阻断逐项裁定（对原件，不接受「补一句说明」式假闭合）

### SR-B01（476/477）— **闭合**

原件依据：`G_CURRENT_EFFECTIVE_CLEAN.json` 之 G-CAND-497（seq 476，「真实的成员关系可以建立、延续、退出、终止或重新加入」「没有可信时间则明确未知，不补造日期」「历史关系是否当前有效依据可信事实而不是任意默认」）、G-CAND-498（seq 477，「两种顶层关系类别：已核实成员/合作关联」「『曾经成员』不是第三类关系，而是『已核实成员』这类成员关系的历史状态」「成员关系可以具有确证的在任、已退出或历史有效性信息」「不新增项目合作与单作品参与的独立顶层关系类别」「不得把过去成员当当前成员」）。

| 核点 | 新候选位置（复现/原件位置） | 裁定 |
|---|---|---|
| 退出事实与退出日期是否解耦 | 卷 1:63 新增 `status TEXT CHECK('active','ended') NOT NULL DEFAULT 'active'`（生命周期位，与 007 新增列同生），`ended_at TEXT`（「NULL=退出时间未知或在任，不补造，**不再承担有效状态语义**」）；卷 1:95 §3.2 关系历史行「退出=置 status='ended'（ended_at 已知则同置，未知保持 NULL，不补造）」。生效状态只由 status 承载、日期只由 ended_at 承载 → 解耦 | **闭合** |
| 日期未知时能否表达「已退出」 | 卷 1:95「已退出＝status='ended'」「『曾经成员』＝verified_member 且 status='ended'（与退出时间是否已知无关）」「『当前成员』＝verified_member 且 status='active'」；status='ended' 且 ended_at=NULL 即可表达退出而日期未知 | **闭合** |
| 是否偷偷新增顶层关系类别 | 卷 1:63 `kind TEXT CHECK('verified_member','collaboration')` 仍两类，status 明注「不构成第三类关系，477 无第三类断言不变」；卷 2:17 §6 477 行「007 kind CHECK 两类 + status 生命周期位（不构成第三类）」用例 `477 无第三四类反例`；status='active'/'ended' 恰对应 G-CAND-498 允许的「在任、已退出」历史状态，未增第三/第四顶层类别 | **闭合** |
| 验收是否含「日期未知 + 重启后仍为历史成员 + 时间保持未知」 | 卷 2:16 §6 476 行 integration `476 退出日期未知仍为历史成员`（退出事实可信、ended_at 保持 NULL，重启后复断言不变）；卷 1:95 §3.2 注「`476 退出日期未知仍为历史成员`（重启后复断言，§6）」。「日期未知」＝退出日期未知/ended_at 保持 NULL；「重启后仍为历史成员」＝用例名＋「重启后复断言不变」；「时间保持未知」＝ended_at 保持 NULL 且该断言重启后不变。三要素齐备（后二者经「重启后复断言不变」语义表达，非逐字独立短语，属同源等价，判闭合） | **闭合** |

非「补一句说明」：整改落到数据模型（新增 status 列）、状态机判定（§3.2 改写）、验收用例（新增 `476 退出日期未知仍为历史成员`、477 扩断言），为实质改动，非加一句注释。status 列由 007 新增、CHECK 与列同生，不构成「后置迁移修缮基线」（与 r2 已通过的方案 B 口径一致）。

### SR-B02（497）— **闭合**

原件依据：G-CAND-518（seq 497，「必须首先生成待纠错文件清单：包含…预期文件数量/大小/摘要…」「在用户对具体清单及范围明确批准前不得实施任何历史文件移动」「只有批准后才允许执行：…源文件存在性及 SHA256 核验、完整备份…中途失败恢复/回滚」「登记数据/下载任务回执一致性更新」）。现有 `src/server/library/routes.js:63-77` 实况：`const plan = body?.plan`、`approved: body?.approved === true`、`params.id` 仅进入返回值——即二审所指「清单 A 已批准 / 执行清单 B 无服务端关联」。`src/server/library/repair.js:22-46` 实况：`buildRepairPlan` 产出 `expectedDigest`（摘要）与 `count`（数量），**无 expectedSize（大小）**——印证二审所指缺项。

| 核点 | 新候选位置 | 裁定 |
|---|---|---|
| 批准事实与执行事实是否有服务端持久关联 | 卷 2:110 §9.2-5 ①「批准（#4 confirm 于 file_repair）时 review.js 经 buildRepairPlan 生成标准清单快照，连同规范化 JSON 的 sha256 写入 `review_decision.payload`（append-only，批准范围＝payload.items 全集）」、②「handler 经 main.js 注入的 `review.js#repairApproval.read(:id)`（`:id`＝批准 decision id）取批准清单」；卷 2:36 §6 497 行、卷 1:126 §4 不建段同述。批准记录持久、执行按 decision id 读取 → 关联成立 | **闭合** |
| 是否仍靠 UI 调用顺序 | 卷 2:110 ②「`body.plan`/`body.approved` 不再作为执行依据」；卷 2:126 §10「apply handler 改经注入…按 `:id` 读批准清单并登记回执；`body.plan`/`body.approved` 不再作为执行依据」；卷 2:133 不变量「repair 执行只信批准记录（decision.payload 快照+digest 封印），请求体清单不作执行依据」。执行不再依赖调用先后或请求体 | **闭合** |
| `routes.js:68` 接缝是否写清改法 | 卷 1:106 §3.3 登记 `library/routes.js`（apply handler，经组合根注入）→ `attribution/review.js#repairApproval`（read/recordExecution），明注「library 不 import attribution，依赖经 main.js 注入，方向不破坏」；卷 2:110 §9.2-5 四点全文；卷 2:120 §10 main.js 注入 repairApproval；卷 2:126 §10 routes.js 改法；卷 1:133 §5 ReviewItem.vue 执行按钮携 `:id`＝批准 decision id。改法落在既有 handler，非新增入口/鉴权 | **闭合** |
| 撤销 / 内容变化 / 重复执行三分支 | 卷 2:110：内容变化＝「请求携 planDigest 与现算不符→409 plan_changed」＋「digest 封印＋执行器既有源文件 SHA256/目标安全重核、不符整体回滚」；撤销＝「#5 撤销（status='undone'）→reader 拒绝→409 plan_not_approved」；重复执行＝「回执拒绝→409 repair_already_executed（已迁移文件由执行器 source_missing 拒绝、0 文件操作兜底）」。卷 2:36 §6 497 用例 `497 执行闭合（按批准清单/撤销拒绝/重复拒绝/回执含 decisionId）` | **闭合** |
| `buildRepairPlan` 预期大小是否由既有清单生成职责提供 | 卷 2:125 §10「`src/server/library/repair.js` \| `buildRepairPlan` 每项补 `expectedSize`（源文件字节数）\| 497 清单『预期文件大小』由清单生成权威职责提供；digest 校验与执行逻辑不变」；卷 2:110 §9.2-5「含每项预期大小」。落在既有 `buildRepairPlan`（repair.js:22）而非调用侧补齐，满足原件「预期文件数量/大小/摘要」 | **闭合** |
| §10 是否列 `library/repair.js` | 卷 2:125 §10 修改既有表列出 `library/repair.js`，卷 2:126 列出 `library/routes.js`，卷 2:110 §9.2-5「（§10 列明）」 | **闭合** |

非「补一句说明」：整改是持久清单快照（decision.payload）、digest 封印、注入读取器、三分支 409、回执审计（recordExecution 含 decisionId 追加进 review_item.evidence）、expectedSize 落回既有职责——均为结构性设计。依赖经组合根注入保持单向（library 不 import attribution），清单只有 decision.payload 一处权威，非旁路/第二清单存储。

### SR-B03（552）— **闭合**

原件依据：`GM_F01.json` 之 GM-131「同一画师、同一平台的重复相同原图选择较早上传来源并保存其他来源关联；跨平台展示优先级另按 P>Y>D。」（「另」＝两独立判定）。`artifacts/B03/evidence/m1-deferred.md:10` §1：「552 | GM-131 | `src/server/attribution/ownership.js` | M4（归属与审核）」——整条移交 M4、主落点 ownership.js。

| 核点 | 新候选位置 | 裁定 |
|---|---|---|
| 同平台「较早主记录＋其余关联保留」与跨平台 `P>Y>D` 是否分成两判定 | 卷 1:29 §1.2「GM-131 两项独立判定：①同画师同平台重复相同原图→主记录取上传较早来源、其余来源关联保留；②跨平台展示优先级 P>Y>D」；卷 1:96 §3.2 新增「同平台主记录选择／跨平台展示优先级（552）」行「①…主记录＝上传较早来源，其余来源作关联保留不丢弃；②跨平台展示 P>Y>D 独立排序，与①互不混同」「时间比较只用于同平台之内；平台优先级不以他平台更早上传让位」；卷 1:77 §3.1 ownership.js 职责含「两判定分离」 | **闭合** |
| 两个夹具是否都在 | 卷 2:44-48 §6.1「移交接收验收」：`552 同平台重复相同原图较早来源胜出`（另一条作关联保留不丢弃）、`552 跨平台 P 优先于更早的 Y`（其余关联保留），「两夹具各自重启后…判定结果与其余关联保留均不变」；卷 2:61 §7.1 新增 `attribution/source-preference.test.js`；卷 2:101 §9.1「552/542 归属面 \| M1 移交接收 \| B03/M4（本批取证）」 | **闭合** |
| `ownership.js` 是否仍是唯一落点 | 卷 1:77 §3.1「归属判定唯一定义点…同平台主记录选择与跨平台展示优先级 P>Y>D（552，两判定分离，§6.1）」；卷 1:96 §3.2 该行唯一定义点＝ownership.js；卷 2:42 §6.1「落 `ownership.js`」；与 m1-deferred §1 主落点一致，未旁落他域 | **闭合** |

非「补一句说明」：整改新增 §3.2 独立判定行、§6.1 接收验收节（两夹具＋其余关联保留＋重启不变）、新测试文件 `source-preference.test.js`、§7.1/§9.1/§0 出口①同步登记；552 接收验收作为「非 28 条 seq」单列（§6.1），不挤占/不丢 §6 的 28 行覆盖。

---

## 3. 二审 3 项非阻断是否按裁定改准 + B-01 不破坏核验

### 3.1 二审登记 3 项非阻断（均改准）

| 二审非阻断 | 裁定要求 | 新候选位置 | 结论 |
|---|---|---|---|
| approve/reject 未进选择表 | 补进选择表 | 卷 2:81 §8 新增 S5「`POST /ai-proposals/:id/:verdict` 的 `:verdict` 取值 \| `approve\|reject` 两值 \| 理由（491 plan(2)(3) 未写枚举）\| 替代（单一 action 布尔）」；卷 2:73 §8 标题「5 项」；卷 1:14 §0 `[选择]` 5 项；卷 2:109 §9.2-4「取舍已补进卷 2 §8 S5」 | **已改准** |
| SUP-06 反向注入描述不准确 | 改「受理失败」 | 卷 2:66 §7.2「绕过并入直接插入第二条→UNIQUE(kind,subject_key) 约束拒绝、**受理失败**→`sup-06` 用例的『受理成功且仅一条』断言 FAIL（受理失败即变异被检出）→还原→PASS」，不再用「第二条存在」断言 | **已改准** |
| 「新增 11」/「零重复」措辞 | 改「M4 实现 11 个」 | 卷 1:13 §0「端点 \| M4 实现 11 个（§4：construction-plan §5.1 已列 5＋本批新增 6，§9.2-3…）」；卷 1:110 §4 标题「11 个＝construction-plan §5.1 已列 5 个＋本批新增 6 个（§9.2-3），无重复注册」 | **已改准** |

3 项均按二审裁定改准，且 S5 补齐理由与替代方案，符合 AGENTS.md §4.4 `[选择]` 标记要求。

### 3.2 B-01 已通过部分未被 r3 改坏（重点 5）

| 核点 | 新候选位置（复现） | 结论 |
|---|---|---|
| 八类 kind 清单唯一且覆盖全部正文用法 | 卷 2:77 §8 S1 仍为八类（逐类标注 seq）；`grep -noE "kind='[a-z_]+'\|work_owner_pending\|work_coop\|source_link\|artist_label\|account_ownership\|source_conflict\|society_tag_conflict\|file_repair\|cross_source_suspect" ...1.md ...2.md \| sed 's/:[0-9]*:/:/' \| sort \| uniq -c` → 全部 `kind='...'`／类名均落八类内，`cross_source_suspect` 仅卷 2:11（seq 63 负向行）2 次 | **未改坏** |
| KINDS 唯一权威、不在迁移加 CHECK | 卷 1:68 §2.2 整段未改（「`review_item.kind` 的枚举唯一权威＝`review.js` 的 KINDS 常量…**不在迁移加 CHECK**…007/008 的 CHECK 只随各自迁移新增的列走」）；`002_attribution.sql:10-15` 佐证基线既有列无 CHECK；旧对齐声明 `grep -nE "迁移 CHECK 唯一权威\|一致性由.*同型用例\|schema-negative" ...1.md ...2.md` → 0 命中 | **未改坏** |
| 495 前提可经真实 API 构造 | 卷 1:115 §4 #2 支撑列「495 冲突闸门前提（open source_conflict 事项经真实 API 建立：kind='source_conflict'、subjectKey=pid、evidence 必填）」；卷 1:90 §3.2 闸门行；卷 2:34 §6 495 三用例（含 409 conflict_paused、无冲突不受累） | **未改坏** |
| 63 锚点 / 496 / 498 接线 | 卷 2:11（63 `cross_source_suspect` 缺席子集断言）、卷 2:35（496 `society_tag_conflict`）、卷 2:37（498 `source_link`）逐字未改，分别对照 G-CAND-69 / G-CAND-517 / G-CAND-519 语义一致 | **未改坏** |

r2 已通过的 B-01 四个闭合点（八类清单、方案 B 单一权威、495 前提、63 锚点）及连带 496/498 接线均保持，r3 未触碰。

### 3.3 全文全量复审其余项

- **§6 28 行完整性**：`awk 'NR>=11 && NR<=38 && /^\| [0-9]/' ...2.md \| wc -l` → **28 行**；28 个 seq 与 §1.1 点名、fill.json rows 键序一致，无缺号/无重复。三阻断相关行 476/477/497 为扩写（各保留原用例并补前提/分支/预期大小），其余 25 行未改。§6.1 的 552 夹具另列，不占 28 行。
- **`[选择]` 总数与内容**：`grep -cE '^\| S[0-9]+ \|' ...2.md` → **5 项**（S1—S5）；卷 1:14 §0 记 5 项、卷 2:73 §8 标题 5 项，三处一致。S1—S4 取值/理由/替代与 r2 一致零改选；新增 S5（§3.1）。
- **三列接缝表**：卷 2:87-102，表头「源 seq｜目标 seq｜最终验收批」，`awk 'NR>=88 && NR<=102 && /^\| /' ...2.md \| wc -l` → **14 个数据行**；含 474→B03/M5（批内）、552/552→B03/M4、SUP-06→B08、184→B03/M4 与 B08、63→B05/B06；474/486/478/499/479/63 外批断言在卷 2:69-71 §7.3 写明「夹具驱动 + 接缝未实现」，不写成端到端已通。552/542 行不再是「仅接收登记」——SR-B03 已补 §1.2/§3.2/§6.1 两判定与两夹具。
- **SUP-06 / 撤销 / 审计三件事**：SUP-06＝卷 1:39 出口②＋卷 2:65-67 §7.2 正向（UNIQUE(kind,subject_key)＋受理并入、不依赖通知）＋反向注入（§3.1 已改「受理失败」）＋卷 2:133 不变量「UNIQUE(kind,subject_key) 是 SUP-06 的结构防线」；撤销＝卷 1:94 §3.2 撤销链（只追加、undo 新行按 before 恢复、409 not_undoable 真实反馈）＋卷 1:116 #5；审计＝卷 1:40/53（review_decision 只追加、before/supersedes/at）、卷 2:31 §6 492 `492 审计字段与只追加`。r3 在 497 上新增 receipt/decisionId 审计回执，与既有审计链同源（append-only evidence），未旁路。

---

## 4. 阻断项清单（0 项 → PASS）

- **阻断项：0 个**。二审 3 项阻断 SR-B01、SR-B02、SR-B03 逐点裁定全部**闭合**（§2，实质改动非「补一句说明」）；28 条全量复审 28/28 通过（§5）；B-01 已通过部分未改坏（§3.2）；二审 3 项非阻断已改准（§3.1）。按派单口径「0 阻断＝PASS」判 **PASS**。
- **新增非阻断项：3 个（本审实算发现，均登记、不隐瞒、不构成 FAIL）**——依 r1/r2/二审一贯口径，计数/措辞/引用类文档不一致登记为非阻断（r2 O-01「接缝表 13 vs 14 行」即同类且 r2 判 PASS）：

| 编号 | 问题 | 实算证据 | 为何非阻断 |
|---|---|---|---|
| N3-01 | §0 计数与 §7.1/§10 不同步：新测试文件 §0 记 15，§7.1:61 与 §10:114 记 16；修改既有产品 §0:12 记 9、§10:116 标题记「9 产品」，但 §10 修改既有表实列 11 个 `src/` 产品行（120-130） | `sed -n '12p;14p' ...1.md`；`sed -n '61p;114p;116p' ...2.md`；`awk 'NR>=118 && NR<=131 && /^\| \`src\//' ...2.md \| wc -l` → 11 | 属一页结论/章节标题的汇总计数陈旧。§7.1 逐文件枚举（unit 6 + integration 9 + e2e 1 = 16，含新增 `source-preference.test.js`）、§10 表逐文件枚举（11 产品 + 1 测试）均为正确权威列表；不影响 28 条落点/验收、不丢 seq 覆盖、不引入第二权威、不加无调用方校验。注：作者报告 §3 自称「新测试文件 15→16，§0/§7.1/§10 同步」，但 §0 仍为 15，该自述与候选不符，如实登记。 |
| N3-02 | 修改既有产品计数陈旧同上（9 vs 表列 11，r3 因 SR-B02 新增 `library/repair.js`、`library/routes.js` 两行未回填标题/§0 计数） | 卷 2:125、126 两行在表内；§10:116 标题「9 产品」、§0:12「修改既有产品文件 9」 | 同 N3-01，表内两文件均已逐行登记「为什么必须动」，改法落点完整，仅汇总数字未回填。 |
| N3-03 | 预留接缝引文出处误植：卷 2:110 §9.2-5 称「在 construction-plan §8 M2 行『清单与批准标记由 M4 的审核工作流提供』的预留接缝上接线」，但该引文实际出自 `src/server/library/routes.js:63` 注释；`construction-plan.md` §8 M2 行（:580）为「565—593（29 条）\| library 域、repair \| 临时图库目录上的真实文件 I/O 用例绿」，无此引文 | `grep -rn "清单与批准标记由 M4" src/ artifacts/B03/construction-plan.md` → 仅 `src/server/library/routes.js:63`；`sed -n '580p' artifacts/B03/construction-plan.md`；`sed -n '63p' src/server/library/routes.js` | 引用出处不精确，但被引的预留接缝本身真实存在且更硬（routes.js:63 源码注释 + repair.js:3 注释 + construction-plan §8 M4 行含 seq 497），不改 SR-B02 闭合结论，反为接缝存在提供实证。 |

- **前序结转非阻断**：r1 N-01…N-10、r2 O-01/O-02、二审 3 项非阻断中，3 项已改准（§3.1）；其余 N 项属 `construction-plan.md`／`SCHEDULE.md` 内容层差异登记，仍应在 M6 回填时按 AGENTS.md §5 回一审收口，不因本报告 PASS 自动生效。

---

## 5. 28 条逐条复核表（回原件，全量复审）

「原文可核位置」＝`rule-table.md` 行号 → `G_CURRENT_EFFECTIVE_CLEAN.json` 按规则 ID 检索（28/28 全等已核，见 §1.4）。seq 480/500—501 属 M5，不在本里程碑，故 472—479 后接 481—499 无缺号。

| seq | 规则ID / 原文可核位置 | 落点是否成立 | 验收是否可执行 | 裁定 |
|---:|---|---|---|---|
| 63 | G-CAND-69 / `rule-table.md:20` | 成立：卷 2:11 负向核验 KINDS 八类无 `cross_source_suspect`、全仓无创建该类事项代码路径；承载归 B05/B06（卷 2:99 §9.1） | `63 提醒类型枚举 0 命中`（双 0 命中） | 通过 |
| 472 | G-CAND-493 / `:94` | 成立：卷 1:62 societies.js 建档 + 007 society/society_account（含 472 plan(1) 数据模型断言） | `472 社团独立建档`/`472 五类单项线索反例`/`472 证据门与未确认保留` | 通过 |
| 473 | G-CAND-494 / `:95` | 成立：卷 2:13 ownership.js#applyOwnerDecision（confirm 主作者） | `473 主作者归入与参与关联`/`473 四类反例不指定主作者`/`473 待核确认后归入` | 通过 |
| 474 | G-CAND-495 / `:96` | 成立（SRV 读面）：卷 2:14 societies.js#listForPanel + query.js 混排；行内标识渲染留 M5（卷 2:91 §9.1） | `474 混排与类型标识读面`/`474 不合并成员账号` | 通过 |
| 475 | G-CAND-496 / `:97` | 成立：卷 2:15 review.js 受理 `work_owner_pending` + #1 查询 | `475 待核入口与主作者待核实呈现`/`475 反例不猜测归属` | 通过 |
| 476 | G-CAND-497 / `:98` | 成立（SR-B01 闭合）：卷 1:63 status 生命周期位 + 卷 1:95 解耦判定 + 卷 2:16 societies.js 关系生命周期 | `476 多对多与历史留存`/`476 无可信时间不补造`/`476 退出重加入历史`/`476 退出日期未知仍为历史成员`（重启后复断言不变） | **通过（SR-B01 整改）** |
| 477 | G-CAND-498 / `:99` | 成立（SR-B01 闭合）：卷 2:17 007 kind CHECK 两类 + status 生命周期位（不构成第三类） | `477 两类枚举与历史状态`（含 status='ended' 不判在任）/`477 无第三四类反例`/`477 单作品不扩正式成员` | **通过（SR-B01 整改）** |
| 478 | G-CAND-499 / `:100` | 成立：卷 2:18 review.js 受理集合边界；右侧重要区挂载归 B08 | `478 可信社团作品不入待核集合`/`478 不虚构确认状态` | 通过 |
| 479 | G-CAND-500 / `:101` | 成立：卷 2:19 ownership.js#resolveArchiveTarget（经 naming.js）；落盘执行归 B06 | `479 社团唯一归档目标`/`479 反例不猜测归档`/`479 视图引用同一身份落盘一次` | 通过 |
| 481 | G-CAND-502 / `:103` | 成立：卷 2:20 review.js work_coop 结论应用（同 PID 范围、按页依据留痕） | `481 整 PID 范围与一页依据留痕` | 通过 |
| 482 | G-CAND-503 / `:104` | 成立：卷 2:21 review.js 纠错分支 + ownership.js 链路生效 | `482 纠错建新链解除旧链`/`482 原 Y 与审计保留`/`482 缺证据不猜 PID` | 通过 |
| 483 | G-CAND-504 / `:105` | 成立：卷 2:22 review.js（artist_label）+ ownership.js | `483 正确关联并取消错属`/`483 证据不足仅屏蔽留待核` | 通过 |
| 484 | G-CAND-505 / `:106` | 成立：卷 2:23 review.js → binding.js#writeBinding（§3.3 登记，绑定唯一写路径不变） | `484 确认即绑定与账号级继承`/`484 单件证据不升级反例` | 通过 |
| 485 | G-CAND-506 / `:107` | 成立：卷 2:24 review.js other_note 非空校验、不隐式转动作 | `485 空白备注 400`/`485 备注不转屏蔽批准` | 通过 |
| 486 | G-CAND-507 / `:108` | 成立（判定面）：卷 2:25 ownership.js p_link_state 生效值；前台展示断言留 B05 | `486 争议关联不作可信来源判定面`/`486 原作品与证据保留` | 通过 |
| 487 | G-CAND-508 / `:109` | 成立：卷 2:26 review.js 单页结论扩展同 PID 全部页面 | `487 单页确认扩展全 PID`/`487 范围反例不涉他 PID` | 通过 |
| 488 | G-CAND-509 / `:110` | 成立：卷 2:27 review.js 解除与替换分离 | `488 无正确 PID 仅解除`/`488 不自动推断新 PID` | 通过 |
| 489 | G-CAND-510 / `:111` | 成立：卷 2:28 review.js → writeBinding（同一路径） | `489 确认即账号级绑定`/`489 对象反例不误绑` | 通过 |
| 490 | G-CAND-511 / `:112` | 成立：卷 2:29 review.js other_note→ai-proposals.js 任务 + #6 外部 AI 写入面（C11） | `490 备注转 AI 待处理任务`/`490 AI 不虚构反例` | 通过 |
| 491 | G-CAND-512 / `:113` | 成立：卷 2:30 ai-proposals.js 闸门 + #7；approve 经 §3.2 同一路径；S5 已登记 `:verdict` 取舍（§3.1） | `491 建议不自动写入`/`491 批准后才执行`/`491 任务建议证据结果审计链` | 通过 |
| 492 | G-CAND-513 / `:114` | 成立：卷 2:31 review.js 结论/撤销/审计 + #3—#5/#9；review_decision 只追加 + undo | `492 选择即存`/`492 撤销真实恢复`/`492 不可撤销真实反馈`/`492 审计字段与只追加`/`492 重复提交刷新导入不无声重复` | 通过 |
| 493 | G-CAND-514 / `:115` | 成立：卷 2:32 web/review/ 三文件复用 theme/tokens/通用交互 | e2e `493 复用主题与功能清单`/`493 反例不复用局部规则` | 通过 |
| 494 | G-CAND-515 / `:116` | 成立：卷 2:33 review.js verdict='pause'（§3.2 保持 open 并计数） | `494 暂不处理留待办并计数`/`494 无授权副作用反例` | 通过 |
| 495 | G-CAND-516 / `:117` | 成立：卷 2:34 source_conflict 入八类（卷 2:77）、#2 受理可建 open 事项（卷 1:115）、§3.2 闸门（卷 1:90）；与 G-CAND-516「暂停新归属、不静默覆盖、原始证据可回查、无冲突不受累」同向 | `495 冲突暂停新归属`（经 #2 建 open source_conflict→#4 得 409）/`495 原始证据可回查`/`495 无冲突不受累` | 通过 |
| 496 | G-CAND-517 / `:118` | 成立：卷 2:35 review.js 受理 `society_tag_conflict` + ownership.js 人工指定唯一归档社团；符合 G-CAND-517 | `496 指定唯一社团并解除争议`/`496 证据不足阻止归档`/`496 指定记录可审计` | 通过 |
| 497 | G-CAND-518 / `:119` | 成立（SR-B02 闭合）：卷 2:36 review.js 清单快照+digest 封印入 decision.payload + 注入 routes.js 按批准执行 + repair.js 补 expectedSize；符合 G-CAND-518「清单含预期数量/大小/摘要、批准前不执行、批准后 SHA256/回滚/回执」 | `497 清单字段（含预期大小）`/`497 批准前操作计数 0`/`497 批准后执行校验与回滚`/`497 执行闭合（按批准清单/撤销拒绝/重复拒绝/回执含 decisionId）`/`497 不真实文件操作` | **通过（SR-B02 整改）** |
| 498 | G-CAND-519 / `:120` | 成立：卷 2:37 review.js 受理 `source_link` + #9 导入语义；符合 G-CAND-519「新记录重新独立核实、旧作用域决定不反向撤销」 | `498 新记录重新核实`/`498 导入刷新不无声覆盖`/`498 旧作用域决定不反向撤销` | 通过 |
| 499 | G-CAND-520 / `:121` | 成立：卷 2:38 shell/routes.js（parseHash）+ ReviewWorkbench.vue 定位器；F13 深链注册归 B08 | e2e `499 深链定位`/`499 未找到退路`；unit `499 定位器不猜测匹配` | 通过 |

**汇总**：28 条点名齐全（63、472—479、481—499，无缺号、无重复、无未登记挪里程碑）；28/28 用例名均含 seq 数字且可执行；逐条判 **28 通过 / 0 不通过**。另：552（GM-131）两判定与两夹具在卷 2 §6.1「移交接收验收（非 28 条 seq）」单列取证（SR-B03），按 m1-deferred §1 主落点 ownership.js，不占 §6 28 行、不丢本批 seq 覆盖。

---

## 6. 五项最高要求逐条表态

1. **功能完整**：**成立**。28 条逐条落地且 28/28 用例可执行（§5 表、§1.4 原文 28/28 全等）；二审三阻断补齐原缺口——476/477 现可表达「已退出且日期未知」并有重启后复断言用例、497 批准与执行服务端闭合且清单含预期大小、552 两判定各有夹具；552 接收验收补入 §6.1 而不挤占 28 行，无丢 seq 覆盖。新增非阻断 N3-01/02 为汇总计数陈旧，§7.1/§10 权威枚举完整，不影响逐条落地。
2. **模块化**：**成立**。`web → /api → routes → 服务/纯函数 → repository → db` 单向；review.js（结论语义/KINDS 权威）、ownership.js（归属判定，含 552 两判定唯一定义点）、societies.js（社团语义）、repository.js（唯一读写口）职责分层；497 跨域经组合根注入（卷 1:106「library 不 import attribution」），无静态反向 import，依赖单向不破坏；SRV/DB/UI/负向四层用例可脱离 UI 跑。
3. **禁止补丁套补丁**：**成立**。三阻断整改均落回既有职责：status 列随 007 新增、CHECK 与列同生（非后置修缮基线）；497 清单只在 `review_decision.payload` 一处权威（append-only），执行只信批准记录、digest 封印，无 UI 顺序旁路、无第二清单存储、无覆写链；expectedSize 落在既有 `buildRepairPlan` 而非调用侧补齐；552 两判定收在 ownership.js 单一定义点；迁移只追加 007/008 不改旧迁移；卷 2:133 不变量声明 B24/r13/r13b/N02 零接触。
4. **禁止给不存在的东西加判定、校验**：**成立**。status 为 G-CAND-497/498 原件直接要求（退出事实保留、不判在任、两类顶层类别），非预留；planDigest/plan_changed/plan_not_approved/repair_already_executed 均为 497 已有的批准/撤销/重复/内容变化事实服务，有真实调用方（#4/#5/apply handler）；八类清单逐类标注 seq、无「为对齐而加」类；`POST /attribution/:pid/owner` 不建、不设 operator 列、不设冲突状态列；S5 取舍有理由与替代；552 两夹具对应 GM-131 原文两独立判定。r3 未新增无调用方公开面。
5. **必须留下良好的修改空间**：**成立**。关系状态与日期解耦后新增状态只需 status 一个取值点；批准/执行经单一 reader/回执接口，497 改动不扩散；552 两判定各自独立可改；八类清单与 KINDS 单一权威（r2 已通过项）零触碰；生效归属读时派生（S4）保持单一表示。新增非阻断 N3-01/02（汇总计数在 §0/§7.1/§10 多处重复表示且未同步）是计划文档自身的汇总口径陈旧，非产品数据/状态模型的多处表示，登记为 N3-01/02 由主控决定是否在后续轮回填，不构成本批设计层面的违反。

**结论**：五项同时成立，0 阻断 → **PASS**。候选字节已变、两卷 sha8 一致（`48251464`）、旧版两卷已删、卷 2 §11「本候选未宣布 PASS」——满足 AGENTS.md §5「一审 PASS 且候选一致」进入二审的前置条件（是否实际调用二审由主控按席位与流程决定，不属本审范围）。新增非阻断 N3-01—N3-03 如实登记；N 项内容层差异仍按 M6 回填时回一审收口，不因本报告 PASS 自动放行。

---

## 7. 未核项（如实标注）

1. **未跑任何测试/构建/校验器/Playwright**：硬约束「只读审核，不跑测试/构建/校验器」。作者报告 §6 自述 `npm test` 276 pass、三支校验器 PASS、`verify-readers` 未跑，本审未复跑，仅登记、不作判据、不代替 prove-it。施工产物（`src/`、`tests/`）本轮未产生，功能/性能/恢复结论留施工轮与两审后运行证据。
2. **方案层可执行性待施工轮实证**：`497 执行闭合`（decision.payload 快照、repairApproval.read(:id) 注入、三分支 409、回执含 decisionId）、`476 退出日期未知仍为历史成员`（重启后复断言）、552 两夹具、`status` 列迁移、`buildRepairPlan` 补 expectedSize 均为方案层设计，未在运行时实证；作者报告 §6 亦承认「repairApproval 注入对既有 M2 端点行为的兼容性未运行验证，留施工轮」。
3. **28 条 ev 行号锚点未逐条核**：仅以「按规则 ID 与 `G_CURRENT_EFFECTIVE_CLEAN.json` 全等（28/28）」覆盖（§1.4），`rule-table.md` 行号本身按 seq 列定位、未逐条复核原件文件内行号。
4. **SQLite 既有列补 CHECK 须整表重建**：属 r2 方案 B 的引擎事实，本轮三阻断不依赖该判断，未重做引擎级实证。
5. **预留接缝引文出处**：卷 2:110 引文实出自 `routes.js:63`（本审已核），作者将其标为 construction-plan §8 M2 行，本审按实际出处登记为 N3-03，未改写候选。
6. **禁读件未读**：tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`（按 AGENTS.md §3 与派单硬约束）。`06_后发工程决定与裁决/`、`09_需求补全与用户裁决/`、`03_按模块检索当前规则/` 全文未读（派单未列为本审对象；28 条原文已与 G_CURRENT_EFFECTIVE_CLEAN.json 全等，GM-131 已与 GM_F01.json 全等）。
7. **未核 construction-plan.md §7 全部 196 行 / rule-table 其余 168 行 / fill.json 其余行**：仅提取 M4 的 28 行与相关端点/章节；r1/r2 已审，本审聚焦二审三阻断 + 28 条全量复审 + B-01 不破坏。
8. **`artifacts/B04/`**：仅见 `git status --porcelain` 列为未跟踪目录，未读其内容、未改动（派单禁改）。

---
做了什么：只读一审 r3，实算两卷字节/各自 SHA256/1→2 拼接 SHA256（sha8=48251464）、HEAD/工作区，确认旧版两卷已删；28 条原文逐字回溯 `G_CURRENT_EFFECTIVE_CLEAN.json`（28/28 全等）+ GM-131 回 `GM_F01.json`；逐点核二审三阻断 SR-B01/SR-B02/SR-B03（对原件与 `001_identity.sql`/`002_attribution.sql`/`repair.js`/`routes.js` 实况），判 3/3 实质闭合、非「补一句说明」；核二审 3 项非阻断已改准、B-01 已通过部分未改坏；全量复审 28 条填结论表（28/28 通过）、核 §6 28 行/`[选择]` 5 项/三列接缝表 14 行/SUP-06·撤销·审计三件事；实算发现并如实登记 3 项新增非阻断（§0 与 §7.1/§10 计数不同步、修改既有产品计数陈旧、预留接缝引文出处误植）；按五项表态判 0 阻断 → PASS，报告落盘 `artifacts/B03/m04-first-review-r3.md`。
测试：无（只读审核，硬约束禁止跑测试/构建/校验器）
截图：无
没验证到的：见 §7 共 8 项（运行证据、方案层可执行性、ev 行号逐条、SQLite 引擎事实、引文出处、禁读件、construction-plan §7 全表、artifacts/B04/）。
