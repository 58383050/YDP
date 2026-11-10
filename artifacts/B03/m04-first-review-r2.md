B03_M4_FIRST_REVIEW_R2_PASS
B03_M4_R2_REVIEW_DONE

# B03 / M4 施工方案 一审报告 r2（只读，核 B-01 整改 + 28 条全量复审）

判据＝项目最高要求五项原文（AGENTS.md 顶部，缺一不可）。结论口径：0 阻断＝PASS；≥1 阻断＝FAIL；非阻断不构成 FAIL。本报告复核 r1 唯一阻断项 B-01 之整改并对 28 条全量复审，**0 阻断**，故判 **PASS**。本报告为只读审核；作者自述报告（`m04-plan-report-r2.md`）只作登记、不作判据。

---

## 1. 审核范围与实算

### 1.1 审核对象实算（已核）

| 项 | 实算值 | 复现命令 |
|---|---|---|
| 卷 1 字节 | 17747 B | `wc -c artifacts/B03/candidates/m04-plan.c60e265e.1.md` |
| 卷 2 字节 | 15798 B | `wc -c artifacts/B03/candidates/m04-plan.c60e265e.2.md` |
| 卷 1 sha256 | `8ca0e22fc7cb31d1f443f303d4704a78224bc4137a3788d165132d27c5b1e908` | `sha256sum ...c60e265e.1.md` |
| 卷 2 sha256 | `27cd3cef051924d0be4928c19a10f5c9ed09a14070b037795ad8be45dc0efd69` | `sha256sum ...c60e265e.2.md` |
| 1→2 拼接字节 | 33545 B | `wc -c ...1.md ...2.md` |
| 1→2 拼接 sha256 | `c60e265e26a3a0d7fe7d994301b8d83ccc7e83a94d2f15db600a057352891e99` | `cat ...1.md ...2.md \| sha256sum` |
| 前 8 位 | `c60e265e` | 与派单给值、两卷文件名一致 |
| HEAD | `dacec4ecf09a6777cf4cf6e50b77fc986984ea5d`，分支 `main` | `git rev-parse HEAD` / `git rev-parse --abbrev-ref HEAD` |
| 工作区 | `git status --porcelain` 仅 6 项未跟踪：两候选卷、`m04-first-review-r1.md`、`m04-plan-report-r1.md`、`m04-plan-report-r2.md`、`artifacts/B04/`；审核期间未改候选/报告/`construction-plan.md`/`fill.json`/`ledger/`/`src/`/`tests/`/`artifacts/B04/`，本报告为唯一写入文件 | `git status --porcelain` |
| 旧候选删除 | `m04-plan.0b8bbceb.1.md`/`.2.md` 均 `ls` 失败（已删，与作者报告 §5 一致），候选层恒一份逻辑候选；卷 2 §11 仍为「本候选未宣布 PASS」 | `ls artifacts/B03/candidates/m04-plan.0b8bbceb.*` |

### 1.2 实际读取的文件清单（已读，均只读）

- 候选两卷全文：`artifacts/B03/candidates/m04-plan.c60e265e.1.md`（§0—§5，139 行）、`...c60e265e.2.md`（§6—§11，126 行）
- 上一轮与作者自述（登记，不作判据）：`artifacts/B03/m04-first-review-r1.md`、`artifacts/B03/m04-plan-report-r2.md`、`artifacts/B03/m04-plan-report-r1.md`
- 基线：`artifacts/B03/construction-plan.md`（§1.1—1.4、§3、§4、§5.1—5.5、§7 M4 的 28 行、§8、§9.1—9.5、§10/§10.1、§11—§15，重点 §10 十二项取舍、§13.2 内容层回一审、§12 负向清单）、`ledger/SCHEDULE.md`、`ledger/DECISION_LEDGER.md`（SUP-06）、`ledger/BATCH_PLAN.md` §6、`AGENTS.md`（§2—§5）
- 规则账：`artifacts/B03/rule-table.md`（196 行表，M4 的 28 行：`sed -n '20p;94,121p'`，seq 列＝第 2 列）、`artifacts/B03/fill.json`（28 行判定 + notes）
- 规则原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（按 28 个 G-CAND id 逐字比对）
- 现有 `src/` 落点抽样：`src/server/db/migrations/002_attribution.sql`（`review_item` 定义，第 10—15 行）、`001_identity.sql`、`library/repair.js`、`library/routes.js`、`library/naming.js`、`identity/binding.js`、`artist-panel/query.js`、`artist-panel/stream.js`、`server/main.js`、`web/main.js`、`web/App.vue`、`web/shell/store.js`、`web/artist-panel/SourceButtons.vue`、`server/library/removal.js`
- 对照：`artifacts/B03/candidates/m03-plan.8419ba14.md` §8（`[选择]` S1—S14，核 S1 取值改动不涉其它已定取舍）

### 1.3 已核 / 未核（如实标注）

**已核（均附复现命令或原件位置）**
- 28 条原文回溯原件：以 id 查 `G_CURRENT_EFFECTIVE_CLEAN.json`，与 `rule-table.md`「原文」列 normalize 空白后逐字比对，**28/28 MATCH，0 DIFF**（复现：`python -B -c "..."` 见下；单句 rule 按 `rule: 文本`、列表 rule 按 `rule:<br>  - 项` 重建，与导出器口径一致）。
- `002_attribution.sql:10-15`：`CREATE TABLE review_item` 含 `kind TEXT NOT NULL`（第 12 行）与 `UNIQUE (kind, subject_key)`（第 14 行），**全文无 CHECK 作用于 `kind`**（`grep -n -i "review_item\|CHECK\|kind\|UNIQUE" src/server/db/migrations/002_attribution.sql`）。
- 两卷全部 `kind='...'`／类名用法落入八类清单（去重计数命令见 §2）；`cross_source_suspect` 仅卷 2:11（seq 63 负向行）2 次。
- 旧对齐声明残留：0 命中（命令见 §2）。
- 495 前提三处接线、§9.1 三列接缝表、`[选择]` 四项、SUP-06/undo/audit：命令见 §2/§4/§5。
- N-01…N-10 共 10 条在新候选中的存在位置（命令见 §3）。

复现 28/28 比对（本轮实跑）：
```
python -B -c "import json,re;d=json.load(open('_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json',encoding='utf-8'));byid={e['id']:e for e in d};M4={63,472,473,474,475,476,477,478,479,481,482,483,484,485,486,487,488,489,490,491,492,493,494,495,496,497,498,499};norm=lambda s:re.sub(r'\s+',' ',s).strip();txt=lambda e:('choice: '+e.get('choice','')+'<br>topic: '+e.get('topic','')+'<br>rule:<br>'+'<br>'.join('  - '+x for x in e['rule'])) if isinstance(e.get('rule'),list) else ('choice: '+e.get('choice','')+'<br>topic: '+e.get('topic','')+'<br>rule: '+e.get('rule',''));rows={};[rows.__setitem__(int(c[1]),(c[2],c[5])) for ln in open('artifacts/B03/rule-table.md',encoding='utf-8') if ln.startswith('| ') for c in [[x.strip() for x in ln.strip().strip('|').split('|')]] if len(c)>=10 and c[1].isdigit() and int(c[1]) in M4];m=sum(norm(rows[s][1].replace('<br>',' '))==norm(txt(byid[rows[s][0]]).replace('<br>',' ')) for s in M4);print('MATCH',m,'DIFF',len(M4)-m,'/',len(M4))"
→ MATCH 28 DIFF 0 / 28
```

**未核（不虚构完成度，详见 §7）**：未跑 `npm test`/构建/三支校验器/Playwright（硬约束：只读审核，不跑测试/构建；不含运行证据，不代替 prove-it）；旧候选 `0b8bbceb` 已删，§6 其余 24 行无法逐字节比对；28 条 ev 行号锚点未逐条核；禁读件未读；施工产物未产生。

---

## 2. B-01 逐点闭合表（r1 四点 + 连带两点 → 新候选位置 → 闭合判定）

r1 阻断原文见 `m04-first-review-r1.md:55-72`。「连带」取作者报告 §1 两个连带点（society_tag_conflict／source_link 悬空）与派单「删对齐声明是否留悬空语句」合入核点。

| # | r1 四点 / 连带核点 | 新候选位置（复现命令 / 原件位置） | 结论 |
|---|---|---|---|
| 1 | **r1-1**：`[选择]` S1 七类不含 `source_conflict`，但 §2.1/§3.2/§6 495 三处都用它；须给出唯一一份清单覆盖全部正文用法 | 卷 2:69 S1＝八类 `work_owner_pending / work_coop / source_link / artist_label / account_ownership / source_conflict / society_tag_conflict / file_repair`，逐类标注 seq；`grep -noE "kind='[a-z_]+'\|work_owner_pending\|work_coop\|source_link\|artist_label\|account_ownership\|source_conflict\|society_tag_conflict\|file_repair\|cross_source_suspect" ...1.md ...2.md \| sed 's/:[0-9]*:/:/' \| sort \| uniq -c` 所得全部 `kind='...'`／类名均在此八类内，无清单外类型 | **闭合** |
| 2 | **r1-1 延伸（派单）**：八类每一类都须有正向 seq 需要，不得有「为对齐而加」的悬空类 | `awk 'NR>=11 && NR<=38' ...2.md \| grep -nE "<kind>"` 逐类命中：475(卷2:15)/481(卷2:20)/498(卷2:37)/483(卷2:22)/484(卷2:23)/495(卷2:34)/496(卷2:35)/497(卷2:36)；485/490/492/494 在卷 2:69 明列为结论级（不新增 kind）；63 为负向断言锚点无需正向 kind；八类之外无正文用法 | **闭合** |
| 3 | **r1-2**：#2 `400 invalid_kind` 下 open source_conflict 事项不可建，495 三用例前提不可经真实 API 构造（端点／入参／前提），尤其 `POST /api/review/items` 是否接受 `source_conflict` 及与 §3.2 闸门协同 | 卷 1:113（§4 #2 支撑列）明写「495 冲突闸门前提（open source_conflict 事项经真实 API 建立：kind='source_conflict'、subjectKey=pid、evidence 必填）」，#2 入参 `{kind,subjectKey,evidence?,...}`、`source_conflict` 在八类内故不触发 invalid_kind；卷 1:90（§3.2 闸门行）「open 事项经端点 #2 受理建立（kind='source_conflict'、subjectKey=作品 pid、evidence 承载冲突来源 ID/原始标签/作者 UID/历史人工结论及出处）」；卷 1:115（#4）`409 conflict_paused（495）`；卷 2:34（§6 495）三用例前提「经 #2 受理建 open source_conflict 事项→同 pid 结论应用 #4 得 409 conflict_paused／evidence 含原始 Y 与出处／无 open 时 #4 正常」；卷 1:66（§2.1）冲突状态不设列、由 open source_conflict 事项派生（单一表示）；`POST /api/review/items` 即 §4 表头「全部 `/api` 前缀」下的 #2 | **闭合**（方案层路径；实际可执行性待施工轮用例实证，见 §7） |
| 4 | **r1-3**：§2.2 声明「迁移 CHECK 唯一权威」，但 002 无 CHECK、008 未给，权威落点不存在；本轮选方案 B（KINDS 为唯一权威、无迁移 CHECK）须单一且自洽 | 卷 1:68 整段重写：「`review_item.kind` 的枚举唯一权威＝`review.js` 的 KINDS 常量…**不在迁移加 CHECK**…kind 的全部写入口（端点 #2 受理、#9 导入）都经 review.js 同一受理函数按 KINDS 判定，清单外即 400 invalid_kind / invalid_records，单一实现点覆盖全部写入…007/008 的 CHECK 只随各自迁移新增的列走…故 008 对 `kind` 无 CHECK 不是缺落点，而是权威本就在受理层唯一一处」；`002_attribution.sql:10-15` 佐证基线既有列无 CHECK | **闭合** |
| 5 | **派单**：方案 B 理由「002 既有列加 CHECK 需整表重建＝后置迁移修缮基线（违最高要求 3）」是否成立 | `002_attribution.sql:12` `kind TEXT NOT NULL` 属基线既有列；候选卷 1:68 与作者报告 §3 三条理由（①既有列补 CHECK 须整表重建＝后置修缮基线；②DB 层重复校验违反五项之 4；③007/008 的 CHECK 与新增列同生、不矛盾）。SQLite 对既有列追加 CHECK 只能整表重建属引擎事实，与 002 实况一致；整表重建正是 AGENTS.md 最高要求 3 明文禁止的「后置迁移修缮基线」 | **闭合**（引擎事实按 002 实况与候选陈述判定；本审不跑构建，未做引擎级实证，见 §7） |
| 6 | **r1-3 派单延伸**：删去「一致性由同型用例固定」对齐声明后是否留悬空语句 | `grep -nE "迁移 CHECK 唯一权威\|列枚举的唯一权威\|一致性由.*同型用例\|schema-negative\|VERDICTS 与迁移枚举" ...1.md ...2.md` → **0 命中**（无残留）；卷 1:95「枚举反例用例固定」为 §3.2 关系历史行备注列常态措辞（对应 476/477 两类枚举反例用例），非对齐声明；卷 1:68 自身逻辑闭合（受理函数唯一、无对齐常量、无对齐用例） | **闭合** |
| 7 | **r1-4**：§6 63「0 命中」锚点不自洽；须改为可执行子集断言（`cross_source_suspect` 缺席）且不与八类清单冲突 | 卷 2:11 改为「负向核验：KINDS 八类清单中不存在『跨来源已关联同作品但内容疑似不同』提醒类——即无 `cross_source_suspect` 类…unit `63 提醒类型枚举 0 命中`（对 KINDS 该子集双 0 命中：KINDS 不含 `cross_source_suspect`，且全仓无创建该类事项的代码路径）」；`grep -n "cross_source_suspect" ...2.md` → 仅第 11 行 2 次；与 `G_CURRENT_EFFECTIVE_CLEAN.json` idx 62（G-CAND-69「不新增跨来源已关联同一作品但内容疑似不同的独立只读风险提醒」）、`rule-table.md:20` 验收计划(1)「提醒类型枚举 0 命中」同向；八类各有正向 seq 需要（本表 #2），子集缺席断言与八类并存不冲突 | **闭合** |
| 8 | **连带-1（society_tag_conflict 悬空）**：r1 记「枚举里有、正文不用」；整改接线须符合 496 原件 | 卷 2:35（§6 496）「`review.js`（受理 kind='society_tag_conflict'，KINDS 八类之一）+ `ownership.js`（人工指定唯一归档社团）」；对照 `G_CURRENT_EFFECTIVE_CLEAN.json` idx 495（G-CAND-517）「人工在归档下载前凭足够真实来源证据核实唯一应归属的社团…明确指定该唯一社团」——语义一致 | **闭合**，且符合原件 |
| 9 | **连带-2（source_link 悬空）**：r1 记「枚举里有、正文未显式用」；整改接线须符合 498 原件 | 卷 2:37（§6 498）「`review.js` 受理 kind='source_link'（新来源记录独立核实，KINDS 八类之一）+ 端点 #9 导入语义」；对照 `G_CURRENT_EFFECTIVE_CLEAN.json` idx 497（G-CAND-519）「任何新发现/新接入的 YID、PID 或其他来源审核记录，都必须按该新记录的合法证据范围重新执行所需核实」——语义一致 | **闭合**，且符合原件 |

**逐点小结**：r1 四点 + 方案 B 理由／删声明悬空／495 真实 API 前提／63 锚点 + 两个连带点，共 9 个核点全部**闭合**；未闭合 0、部分 0（「部分」项均归入 §7 未核的方案层可执行性，不属 B-01 整改本身）。方案 B 属内容层改动，按 `AGENTS.md:64` 与 `construction-plan.md:728`(§13.2) 回一审，候选字节已变化、sha8 已重算为 `c60e265e`，本报告即该回一审结论。

---

## 3. 整改是否引入新问题（派单 §2 第二组）

| 核点 | 已核证据 | 结论 |
|---|---|---|
| 新增 `society_tag_conflict`／`source_link` 接线是否符合 496/498 原件 | 本表 #8/#9 已对 `G_CURRENT_EFFECTIVE_CLEAN.json` idx 495/497 逐字核；卷 2:35/37 语义一致 | **无新问题** |
| §6 的 28 行改写是否丢了细节 | `awk 'NR>=11 && NR<=38 && /^\| [0-9]/' ...2.md \| wc -l` → **28 行**，与 §1.1 点名、fill.json rows 键序一致；改写仅涉 63/495/496/498 四行（作者报告 §1），四行原验收用例全部保留并补入前提/接线：`63 提醒类型枚举 0 命中`、`495 冲突暂停新归属`／`495 原始证据可回查`／`495 无冲突不受累`、`496 指定唯一社团并解除争议`／`496 证据不足阻止归档`／`496 指定记录可审计`、`498 新记录重新核实`／`498 导入刷新不无声覆盖`／`498 旧作用域决定不反向撤销`（对照 `m04-first-review-r1.md:93-120` 逐条）；其余 24 行逐条回 `rule-table.md` 验收计划仍有可执行用例 | **无丢细节**（其余 24 行无逐字节基线，见 §7，判「部分核」） |
| `[选择]` S1 改动是否单列合规（只改取值、无其它 choice 改动） | 卷 1:14「`[选择]` 4 项（卷 2 §8）；construction-plan §10 已定 12 项与 M3 候选在册 8 项取舍零改选」；`grep -nE '^\| S[0-9]+ \|' ...2.md` → S1/S2/S3/S4 共 **4 项**，S2/S3/S4 取值与 r1:129 记述一致（未改）；`m04-plan-report-r2.md:60-66` §7 单列 S1 改动（七类→八类、新增 `source_conflict`，`society_tag_conflict`／`source_link` 取值不变仅补接线），附理由与 3 条替代方案；未新增第 5 个 `[选择]` | **合规**：仅 S1 取值变化，无其它取舍改选 |
| N 项是否被顺手改掉（派单抽 5 条） | 见 §3.1 | 10 条全部未改 |

### 3.1 N-01…N-10 抽核 5 条 + 其余 5 条（已核，均维持 r1 登记口径）

| N | 抽核/复核命令（命中位置） | 是否未改 |
|---|---|---|
| **N-02**（抽核） | `grep -n "POST /attribution/:pid/owner\|无 HTTP 调用方" ...1.md ...2.md` → 卷1:13、卷1:124、卷2:98「不建」段与 §9.2-2 均在 | 未改 |
| **N-04**（抽核） | `grep -n "属于社团自身的作品记录\|属于社团本身" ...1.md ...2.md` → **0 命中**（仍无独立落点，卷 2:12 仅 society/society_account/007） | 未改 |
| **N-05**（抽核） | `grep -n "approve\|reject\|原件未写枚举" ...2.md` → 仅卷2:100（§9.2-4）在差异登记散文里，`[选择]` S1—S4 无此项 | 未改 |
| **N-08**（抽核） | `grep -n "其调用方＝审核工作台 UI" ...1.md` → 卷1:124 散文；§5 前端三文件职责表（卷1:130-132）与 §3.3 跨域登记（卷1:100-105）均无该 HTTP 调用落点 | 未改 |
| **N-10**（抽核） | `grep -n "B03/M5（批内）" ...2.md` → 卷2:82 §9.1「474｜1092；474 行内标识渲染｜B04；B03/M5（批内）」仍在；卷2:63 §7.3 同向 | 未改 |
| N-01 | `grep -n "提前至 M4\|M5 建面.*按 184" ...1.md ...2.md` → 卷1:134、卷2:97 | 未改 |
| N-03 | `grep -n "结论语义唯一定义点\|归属判定唯一定义点\|唯一读写口" ...1.md` → 卷1:76-78 | 未改 |
| N-06 | `grep -n "S3 |\|§4 #2/#3/#8/#9/#10/#11" ...2.md` → 卷2:71 S3 仍缺 #3、卷2:99 §9.2-3 仍列 #3 | 未改 |
| N-07 | `grep -n "新增 11" ...1.md` → 卷1:13 | 未改 |
| N-09 | `grep -n "operator\|常量 'local'" ...1.md` → 卷1:56 不设 operator 列、常量 `'local'` | 未改 |

**抽核关键词口径说明（如实标注）**：派单括注「N-02 306/320、N-04 缺 token、N-05 散文」与 r1 本报告的 N 项标题不完全逐字对应（N-08「调用方」、N-10「474 移交」吻合）。本审按 N 序号对应 `m04-first-review-r1.md:76-85` 同名项核对，并额外核了全部 10 条，结论一致：10 条均未改。若「306/320」「缺 token」等指向另一份审核（如 B04 规则表一审中 G-CAND-320 / ledger seq 306 一类登记），该对象不在本候选与本报告范围，未核（§7）。

---

## 4. 阻断项与新增非阻断项

- **阻断项：0 个**。r1 唯一阻断 B-01 的四个点及连带点全部闭合（§2），28 条全量复审 28/28 通过（§5）。按派单口径「0 阻断＝PASS」→ 本报告判 **PASS**。
- **新增非阻断项：0 个**。整改引入的三类新问题（496/498 接线、§6 丢细节、S1 单列合规）经核均无问题（§3）。
- **结转 r1 非阻断项 N-01…N-10：10 条全部维持原登记口径、未被改动，均不构成 FAIL**（§3.1）。其中 N-01/N-02/N-05/N-10 属 `construction-plan.md`／`SCHEDULE.md` 内容层差异登记，仍应在 M6 回填时按 `AGENTS.md` §5 回一审收口，不因本报告 PASS 自动生效。
- **复核观察 2 条（非阻断、非候选缺陷，仅登记）**：
  - O-01：§9.1 三列接缝表实算 **14 个数据行**（`awk 'NR>=80 && NR<=93 && /^\| [^-]/ && !/最终验收批/' ...2.md \| wc -l` → 14；行 80—93），r1:130 记「13 行」。三列表头「源 seq｜目标 seq｜最终验收批」（卷2:78）与全部移交登记（472/473/474/475/477/478/479/486/493/499/63/SUP-06/552·542/184）齐全，474→B03/M5（批内）行（N-10 对象）仍在且未改；差 1 行判为 r1 计数口径差，非候选新增未登记行。
  - O-02：r2 报告 §9 自述 `npm test` 276 pass 与三支校验器末行，本审未复跑（硬约束），仅登记，不作判据、不代替 prove-it。

---

## 5. 28 条逐条结论表（同 r1 格式，全量复审）

「原文可核位置」＝`rule-table.md` 行号 → `G_CURRENT_EFFECTIVE_CLEAN.json` 按 id 检索（28/28 全等已核，见 §1.3）。seq 480/500—501 属 M5，不在本里程碑，故 472—479 后接 481—499 无缺号。

| seq | 原文可核位置 | 落点是否成立 | 验收是否可执行 | 通过/不通过 |
|---:|---|---|---|---|
| 63 | `rule-table.md:20` → G-CAND-69（`G_CURRENT_EFFECTIVE_CLEAN.json:423`） | 成立：卷 2:11 负向核验 KINDS 八类中无 `cross_source_suspect` 类、全仓无创建该类事项代码路径；相似簇/源记录承载归 B05/B06（卷 2:90 §9.1 登记） | 可执行：unit `63 提醒类型枚举 0 命中`（对 KINDS 该子集双 0 命中） | **通过（B-01 闭合，r1 为不通过）** |
| 472 | `rule-table.md:94` → G-CAND-493 | 成立：`identity/societies.js` 建档 + 007 society/society_account（plan(1) 数据模型断言）；「属于社团自身的作品记录」仍无独立落点（N-04 未改） | 可执行：`472 社团独立建档`/`472 五类单项线索反例`/`472 证据门与未确认保留` | 通过（附 N-04） |
| 473 | `rule-table.md:95` → G-CAND-494 | 成立：`ownership.js#applyOwnerDecision`（confirm 主作者），§3.2 唯一定义点 | 可执行：`473 主作者归入与参与关联`/`473 四类反例不指定主作者`/`473 待核确认后归入` | 通过 |
| 474 | `rule-table.md:96` → G-CAND-495 | 成立（SRV 面）：`societies.js#listForPanel` + `artist-panel/query.js` 混排读面；行内标识渲染留 M5（N-10 未改） | 可执行（读面）：`474 混排与类型标识读面`/`474 不合并成员账号` | 通过（附 N-10） |
| 475 | `rule-table.md:97` → G-CAND-496 | 成立：`review.js` 受理 `kind='work_owner_pending'` + #1 查询；集合边界按 478 收窄 | 可执行：`475 待核入口与主作者待核实呈现`/`475 反例不猜测归属` | 通过 |
| 476 | `rule-table.md:98` → G-CAND-497 | 成立：`societies.js` 关系生命周期 + 007 society_relation（不可变行、ended_at 派生） | 可执行：`476 多对多与历史留存`/`476 无可信时间不补造`/`476 退出重加入历史` | 通过 |
| 477 | `rule-table.md:99` → G-CAND-498 | 成立：007 kind CHECK 两类 + `societies.js`；无第三类 | 可执行：`477 两类枚举与历史状态`/`477 无第三四类反例`/`477 单作品不扩正式成员` | 通过 |
| 478 | `rule-table.md:100` → G-CAND-499 | 成立：`review.js` 受理集合边界；右侧重要区挂载点归 B08（§9.1） | 可执行（读面）：`478 可信社团作品不入待核集合`/`478 不虚构确认状态` | 通过 |
| 479 | `rule-table.md:101` → G-CAND-500 | 成立：`ownership.js#resolveArchiveTarget`（经 `library/naming.js`）；落盘执行归 B06 已登记 | 可执行：`479 社团唯一归档目标`/`479 反例不猜测归档`/`479 视图引用同一身份落盘一次` | 通过 |
| 481 | `rule-table.md:103` → G-CAND-502 | 成立：`review.js` work_coop 结论应用（同 PID 范围、按页依据留痕） | 可执行：`481 整 PID 范围与一页依据留痕` | 通过 |
| 482 | `rule-table.md:104` → G-CAND-503 | 成立：`review.js` 纠错分支 + `ownership.js` 链路生效 | 可执行：`482 纠错建新链解除旧链`/`482 原 Y 与审计保留`/`482 缺证据不猜 PID` | 通过 |
| 483 | `rule-table.md:105` → G-CAND-504 | 成立：`review.js`（artist_label）+ `ownership.js` | 可执行：`483 正确关联并取消错属`/`483 证据不足仅屏蔽留待核` | 通过 |
| 484 | `rule-table.md:106` → G-CAND-505 | 成立：`review.js` → `binding.js#writeBinding`（§3.3 登记，绑定唯一写路径不变） | 可执行：`484 确认即绑定与账号级继承`/`484 单件证据不升级反例` | 通过 |
| 485 | `rule-table.md:107` → G-CAND-506 | 成立：`review.js` other_note 非空校验、不隐式转动作、不标完成 | 可执行：`485 空白备注 400`/`485 备注不转屏蔽批准` | 通过 |
| 486 | `rule-table.md:108` → G-CAND-507 | 成立：`ownership.js` p_link_state 生效值 + 查询函数；前台展示断言留 B05（§9.1） | 可执行（判定面）：`486 争议关联不作可信来源判定面`/`486 原作品与证据保留` | 通过 |
| 487 | `rule-table.md:109` → G-CAND-508 | 成立：`review.js` 单页结论扩展同 PID 全部页面 | 可执行：`487 单页确认扩展全 PID`/`487 范围反例不涉他 PID` | 通过 |
| 488 | `rule-table.md:110` → G-CAND-509 | 成立：`review.js` 解除与替换分离 | 可执行：`488 无正确 PID 仅解除`/`488 不自动推断新 PID` | 通过 |
| 489 | `rule-table.md:111` → G-CAND-510 | 成立：`review.js` → `binding.js#writeBinding`（同一路径） | 可执行：`489 确认即账号级绑定`/`489 对象反例不误绑` | 通过 |
| 490 | `rule-table.md:112` → G-CAND-511 | 成立：`review.js` other_note→`ai-proposals.js` 任务 + #6 外部 AI 写入面（C11） | 可执行：`490 备注转 AI 待处理任务`/`490 AI 不虚构反例` | 通过 |
| 491 | `rule-table.md:113` → G-CAND-512 | 成立：`ai-proposals.js` 闸门 + #7；approve 经 §3.2 同一路径（N-05 未改） | 可执行：`491 建议不自动写入（写入路径 0 命中）`/`491 批准后才执行`/`491 任务建议证据结果审计链` | 通过（附 N-05） |
| 492 | `rule-table.md:114` → G-CAND-513 | 成立：`review.js` 结论/撤销/审计 + #3—#5/#9；`review_decision` 只追加 + undo；操作者常量（N-09 未改） | 可执行：`492 选择即存`/`492 撤销真实恢复`/`492 不可撤销真实反馈`/`492 审计字段与只追加`/`492 重复提交刷新导入不无声重复` | 通过（附 N-09） |
| 493 | `rule-table.md:115` → G-CAND-514 | 成立：`web/review/` 三文件复用 theme/tokens/通用交互 | 可执行（UI）：e2e `493 复用主题与功能清单`/`493 反例不复用局部规则` | 通过 |
| 494 | `rule-table.md:116` → G-CAND-515 | 成立：`review.js` verdict='pause'（§3.2 保持 open 并计数） | 可执行：`494 暂不处理留待办并计数`/`494 无授权副作用反例` | 通过 |
| 495 | `rule-table.md:117` → G-CAND-516 | 成立：`source_conflict` 入 KINDS 八类（卷 2:69）；#2 受理可建 open 事项（卷 1:113）；§3.2 闸门 `ownership.js`（卷 1:90）；冲突状态不设列、由 open 事项派生（卷 1:66）；与 `G_CURRENT_EFFECTIVE_CLEAN.json` idx 494（暂停据此作出新归属决定并转入人工冲突核查、不静默覆盖旧结论、原始证据可回查、无冲突不受累）同向 | 可执行：`495 冲突暂停新归属`（前提：经 #2 受理建 open source_conflict 事项→同 pid 结论应用 #4 得 409 conflict_paused）、`495 原始证据可回查`、`495 无冲突不受累` | **通过（B-01 闭合，r1 为不通过）** |
| 496 | `rule-table.md:118` → G-CAND-517 | 成立：`review.js` 受理 `kind='society_tag_conflict'` + `ownership.js` 人工指定唯一归档社团（卷 2:35）；符合 G-CAND-517 原件（idx 495） | 可执行：`496 指定唯一社团并解除争议`/`496 证据不足阻止归档`/`496 指定记录可审计` | 通过（连带接线闭合） |
| 497 | `rule-table.md:119` → G-CAND-518 | 成立：`review.js` file_repair 清单/批准 + 既有 `library/repair.js` 执行器；plan(5) 不执行真实文件操作、仅测试临时图库目录 | 可执行：`497 清单字段`/`497 批准前操作计数 0`/`497 批准后执行校验与回滚`/`497 不真实文件操作` | 通过（附 N-08） |
| 498 | `rule-table.md:120` → G-CAND-519 | 成立：`review.js` 受理 `kind='source_link'` + #9 导入语义（卷 2:37）；符合 G-CAND-519 原件（idx 497「新来源记录重新人工审核」） | 可执行：`498 新记录重新核实`/`498 导入刷新不无声覆盖`/`498 旧作用域决定不反向撤销` | 通过（连带接线闭合） |
| 499 | `rule-table.md:121` → G-CAND-520 | 成立：`shell/routes.js`（parseHash）+ `ReviewWorkbench.vue` 定位器；F13 深链注册归 B08 已登记 | 可执行：e2e `499 深链定位`/`499 未找到退路`；unit `499 定位器不猜测匹配` | 通过 |

**汇总**：28 条点名齐全（63、472—479、481—499，无缺号、无重复、无未登记挪里程碑）；28/28 用例名均含 seq 数字且可执行；逐条判 **28 通过 / 0 不通过**（r1 为 26 通过 / 2 不通过，B-01 闭合后 63、495 转通过）。

### 派单 §2 第三组（全量复审其余项）

1. **`[选择]` 总数与内容**：共 **4 项**（卷 1:14、卷 2:65 标题「4 项」、`grep -nE '^\| S[0-9]+ \|' ...2.md` → S1—S4）：S1 kind 八类统一枚举（本轮取值七→八，唯一改动）、S2 导入一律 open 待核／旧结论仅作证据、S3 新增 #2/#8/#9/#10/#11 受理与社团公开面、S4 542/484 归属读时派生。S2/S3/S4 取值、理由、替代方案与 r1:129 一致、零改选；`construction-plan.md` §10 已定 12 项与 M3 候选 §8 在册 8 项未改选。N-05（`approve|reject` 未标 `[选择]`）、N-06（S3 清单缺 #3）维持 r1 登记、未改。
2. **三列接缝表**：卷 2:76-93，表头「源 seq｜目标 seq｜最终验收批」（卷 2:78），14 个数据行（O-01），含 474→B03/M5（批内）（N-10 对象）、63→B05/B06、SUP-06→B08、184→B03/M4 与 B08、552/542→B03/M4；474/486/478/499/479/63 的外批断言在 §7.3（卷 2:61-63）写明「夹具驱动 + 接缝未实现」，不写成端到端已通。三列格式与全部移交登记齐全。
3. **SUP-06 / 撤销 / 审计三件事**：
   - SUP-06：卷 1:39（出口三件事②，`tests/integration/attribution/sup-06-coop-review-unique.test.js` → `evidence/m4-sup06.txt`）、卷 2:55-59 §7.2 正向（`UNIQUE(kind,subject_key)` + 受理并入分支、参与者增减不建第二条、不依赖通知）+ 反向注入（改坏受理函数→`sup-06` 必 FAIL→还原 PASS，落 `evidence/m4-reverse-sup06.txt`）、卷 2:121 不变量「`UNIQUE(kind,subject_key)` 是 SUP-06 的结构防线，任何整改不得绕过它用查询去重替代」。
   - 撤销：卷 1:94 §3.2 撤销链（`review_decision` 只追加；undo＝新行按 before 恢复；已撤销/被后继覆盖→`409 not_undoable` 真实反馈）、卷 1:116 #5 `POST /review/decisions/:id/undo`、卷 1:40 出口三件事③。
   - 审计：卷 1:40（`review_decision` 只追加不更新）、卷 1:53（before/supersedes/at 等字段）、卷 2:31 §6 492 `492 审计字段与只追加` 用例、卷 2:69 S1 把 492 明列为结论级（作用于任意已列 kind）。三件事各有落点与可执行验收，`construction-plan.md` §1.4 三条出口可达。

---

## 6. 五项判据逐条表态

1. **功能完整**：**成立**。28 条 point-to-point 齐全、无丢 seq 覆盖；B-01 闭合后 seq 495 的冲突闸门前提可经真实 API 构造（#2 受理 `source_conflict` → #4 得 409），seq 63 的「0 命中」锚点改为 KINDS 子集（`cross_source_suspect` 缺席）可执行断言；28/28 用例可执行（§5）。
2. **模块化**：**成立**。`web → /api → routes → 服务/纯函数 → repository → db` 单向；`review.js`（结论语义，KINDS 权威）/ `ownership.js`（归属判定）/ `repository.js`（唯一读写口）/ `societies.js`（社团语义）职责分层；§3.3 新增跨域调用点 3 行均为「调用对方导出函数」型；SRV/DB/UI/负向四层用例可脱离 UI 跑。kind 权威留在受理语义层，未下沉 DB 或上浮 HTTP。
3. **禁止补丁套补丁**：**成立**。整改是「收敛为唯一清单 + 删去不成立的迁移 CHECK 权威声明」，不是加旁路或对齐常量；方案 B 明确排除给 002 基线旧列整表重建补 CHECK（正是最高要求 3 禁止的后置迁移修缮基线）；`review_decision` 只追加不更新、undo 为新行；迁移只追加 007/008 不改旧迁移；不得回退项（B24/r13/r13b/N02）在卷 2:121 声明零接触。
4. **禁止给不存在的东西加判定、校验**：**成立**。八类清单恰为受理面实际需要全集、逐类标注 seq，多一类即违 63 负向断言、少一类则 495 前提不可构造；`cross_source_suspect` 只作缺席断言不进清单；不在 DB 层对受理层已保证的 kind 不变量重复加 CHECK（五项之 4）；`POST /attribution/:pid/owner` 不建、不设 `operator` 列、不设冲突状态列；`society_account` 有 472 plan(1) 支撑。N-04/N-08 为登记不精确，非「无调用方的公开面」。
5. **必须留下良好的修改空间**：**成立**。B-01 根因「kind 枚举多处重复表示且不一致」已收敛：清单只在卷 2:69 S1 一份，§3.2（卷 1:90/91）、§4 #2（卷 1:113）、§6 495（卷 2:34）与 §6 63（卷 2:11）均回指 S1；新增一类＝S1 一行 + 受理函数一值；单一表示，无三处漂移。

**结论**：五项同时成立，0 阻断 → **PASS**。按 `AGENTS.md:61`「二审：仅在一审 PASS 且候选一致时调用」，本报告为回一审 r2 结论；候选字节已变、sha8=`c60e265e` 且两卷一致，满足进入二审的前置条件（是否实际调用二审由主控按席位与流程决定，不属本审范围）。N-01…N-10 仍按登记口径在 M6 回填时回一审收口，不因本报告自动放行。

---

## 7. 未核项（如实标注）

1. **未跑任何测试/构建/校验器/Playwright**：硬约束「只读审核，不跑测试/构建」。本报告不含运行证据、不代替 prove-it。作者报告 §9 自述的 `npm test` 276 pass、三支校验器 PASS、`verify-readers` 未在本审复跑（O-02）。施工产物（`src/`、`tests/`）未产生，功能/性能/恢复结论留施工轮与两审后运行证据。
2. **§6 其余 24 行无逐字节基线**：旧候选 `m04-plan.0b8bbceb.1.md`/`.2.md` 已删除（作者报告 §5，本审 `ls` 确认），无法与本候选逐字节 diff。已按 r1:93-120 的逐 seq 验收结论与 `rule-table.md` 验收计划交叉核，判「无丢细节」为**部分核**（§3）。
3. **495 前提与 496/498 接线的可执行性属方案层路径**：`#2` 接受 `source_conflict` 并返回 open 事项、`#4` 在同 pid 下得 409 conflict_paused、#9 导入经同一受理函数校验、`invalid_kind`/`invalid_records` 行为均未在运行时实证，待施工轮 `495 冲突暂停新归属` 等用例与 `node --test` 实证。
4. **SQLite 既有列补 CHECK 须整表重建**：属引擎事实，本审仅按 `002_attribution.sql:10-15` 实况与候选/作者报告陈述判定方案 B 理由成立，未做引擎级实证（未跑构建）。
5. **28 条 ev 行号锚点未逐条核**：仅 r1 抽样 6 条；本轮 28 条以「按 id 与 `G_CURRENT_EFFECTIVE_CLEAN.json` 全等」覆盖（§1.3），行号本身未逐条核。
6. **派单抽核关键词口径**：「N-02 306/320、N-04 缺 token、N-05 散文」与 r1 本报告的 N 项标题不完全逐字对应；已按 N 序号对应同名项核对并加核全部 10 条（§3.1）。若这些关键词指向另一份审核（如 B04 规则表一审 G-CAND-320／ledger seq 306 一类登记），该对象不在本候选与本报告范围，未核。
7. **禁读件未读**：tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`05_规则效力证据_非工程施工指令`（按 AGENTS.md §3 与派单硬约束）。`06_后发工程决定与裁决/`、`09_需求补全与用户裁决/`、`03_按模块检索当前规则/` 全文未读（派单未列为本审对象；28 条原文已与 `G_CURRENT_EFFECTIVE_CLEAN.json` 全等）。
8. **未核 `construction-plan.md` §7 全部 196 行**：仅提取 M4 的 28 行；`rule-table.md` 其余 168 行、`fill.json` 其余行未在本审逐条重核（r1 已审，本审聚焦 B-01 整改 + 28 条全量复审）。
9. **`artifacts/B04/`**：仅见 `git status --porcelain` 列为未跟踪目录，未读其内容、未改动（派单禁改）。

---
做了什么：只读一审 r2，实算两卷字节/sha256/HEAD/工作区，28 条原文逐字回溯 `G_CURRENT_EFFECTIVE_CLEAN.json`（28/28 全等），逐点核 B-01 四点 + 方案 B 理由 + 删声明悬空 + 495 真实 API 前提 + 63 锚点 + 两个连带点（9/9 闭合），核整改新问题（496/498 接线符合原件、§6 28 行无丢细节、S1 单列合规）、抽核 5 条并加核全部 10 条 N 项（均未改），全量复审 28 条填结论表（28/28 通过）、核 `[选择]` 4 项/三列接缝表/SUP-06·撤销·审计三件事，按五项表态判 0 阻断 → PASS，报告落盘 `artifacts/B03/m04-first-review-r2.md`。
测试：无（只读审核，硬约束禁止跑测试/构建）
截图：无
没验证到的：见 §7 共 9 项（运行证据、§6 其余 24 行逐字节基线、495/496/498 运行时实证、SQLite 引擎事实、ev 行号逐条、抽核关键词口径、禁读件、construction-plan §7 全表、artifacts/B04/）。
