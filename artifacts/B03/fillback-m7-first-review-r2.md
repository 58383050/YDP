# B03 M7 一审报告（只读）— r2：复核 E01/E02 闭合 + 全量回归

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

审核对象：**账目是否准确**（不是「功能是否已实现」）。本轮＝上一轮 `fillback-m7-first-review-r1.md`（FINAL: FAIL/2）同一任务会话续办；按派单要求复核闭合 + 全量回归（清单 1–17），**不因已审过降低核验强度**。本单只读：未改 `src/`、`tests/`、`ledger/`、勾选表 CSV、`fill.json`、`fillback-m7-report.md`。本轮全部结论均以实读源码／实跑脚本为据，不采信作者自述。

---

## §0 候选自核（不一致即 FAIL/1）

| 候选 | 派单字节 | 实测字节 | 派单 SHA-256 | 实测 SHA-256 | 自核 |
|---|---:|---:|---|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 282820 | 282820 | `8eee890ab18e…29b8987` | `8eee890ab18e…29b8987` | 一致 |
| `artifacts/B03/fill.json` | 337806 | 337806 | `c402b8423107…b9c9` | `c402b8423107…b9c9` | 一致 |
| `artifacts/B03/fillback-m7-report.md` | 29286 | 29286 | `8283fb33aa9a…6833b` | `8283fb33aa9a…6833b` | 一致 |

三件全等派单值 → **PASS**。上一轮候选（作废，仅对比）：CSV `8ad7319f…` / fill.json `05f7314d…` / 报告 `96cd7e6d…`。

## §1 必审清单 1–17 逐项结论

| 项 | 结论 | 实测证据摘要 |
|---|---|---|
| 1 | PASS | CSV `G-CAND-192` 状态列取值恰为 `未实现`（三值合法形态之一，非变体） |
| 2 | PASS | 该行 `新工程实现位置` 同时含 `:46-49`／`:177-178`（前两要素数据派生）、`:179`（manual 常量缺陷）、`:61-66`／`:209-211` → `shell/routes.js:4` → `ReviewWorkbench.vue`（右键链）；自核 `SourceButtons.vue:157-184` `toViewModel` 三行真实（`manual: '已进入人工处理'` 在 `:179`） |
| 3 | PASS | `实际证据` 含「`account-buttons-visual.spec.js:222-236` 只断言子串「人工处理」、不断言状态依赖、抓不住常量缺陷」；`account-buttons-interaction.spec.js:171-185/:201-221` 的「真实导航断言（hash 形态＋review-workbench 可见）」与 spec 一致 |
| 4 | PASS | `fill.json` seq 184 `status=未实现`；全文 `m7`=1（在 seq 474/495 合法改判备注）、`改判已实现`=1（在 seq 63 的 r8「同类筛查改判已实现」旧注），**seq 184 附近无矛盾表述**；`已实现/已验收`=0（fill 用裸 `已实现`） |
| 5 | PASS | 逐处核报告：§A L52 未实现／§B L75「24 行维持」／§B L104、L117「改判汇总：1 条（495）」／§C L125 `002_attribution.sql:14`／§D L139-142 65/26/30／§D L144「改判 1 条」／§D L146「36 行」／§E L150／末尾汇总 L169-170 65/26/30、1 条。**全文无「192 已实现／改判 2 条／66 已实现／29 未实现／37 行」残留** |
| 6 | **FAIL → B03M7R2-E01** | 撤回理由「当前无生产状态源／§6.1(b) 不成立（无生产调用链）」与生产代码实态不符；详见 §2 |
| 7 | PASS | CSV `SUP-06` `新工程实现位置` 含 `UNIQUE (kind, subject_key)＝002_attribution.sql:14`；报告 §C L125 同；实读 `002_attribution.sql:14` 确为 `UNIQUE (kind, subject_key)`，`008_attribution_columns.sql` 全文 `UNIQUE`=0 |
| 8 | **FAIL → B03M7R2-E02** | 三候选 `008 迁移` 命中数＝**5**（全在 fill.json）≠ 0；`002_attribution.sql:14`=6 ≥1（半项通过）；详见 §2 |
| 9 | PASS | `SUP-06` 状态仍 `已实现/已验收`；合并链、`participant_update`、`listItems` 计 1、RAISE 零半条、非通知合并等判定理由未删 |
| 10 | PASS | 以 `fill['rows'].values()` 取 196 记录／121 唯一 G id，四态＝**已实现 65 / 待依赖 26 / 未实现 30 / OTHER 0**，合计 121（脚本：`list(fill['rows'].values())`，非遍历 dict 键） |
| 11 | PASS | §A 32 行状态全部合法、`新工程实现位置`／`验收计划`／`实际证据` 三列全非空；7 行待依赖 `@Bxx` 与 `fill.json depends` 逐行精确一致（151 B02/B12、152 B04、174 B04/B08、180/181/499/520 B08 → 7/7 OK） |
| 12 | PASS | `SUP-11`、`SUP-13` 仍 `未实现`；§C L131「B03 因此不能收口」声明基于 SUP-11/13 未勾满，与 CSV 实态一致；`29→30` 已反映于 §D L139-142、L144、末尾汇总 L169；全文无「29 未实现」残留（3 处 `29` 分别为 `ownership.js:129`、哈希串、`29205 B`） |
| 13 | PASS | 556 行＝1 表头 + 555 数据行（原件 536 G + 19 后发），表头与 `_intake` 原件逐字一致，新增 id=19／删除 id=0，BOM `efbbbf`=真、CRLF=556=LF（口径说明见 N-R2-02） |
| 14 | PASS | `git status --short -- src/ tests/` = 96 行；`src/`／`tests/` 最新 mtime = 2026-11-10 05:59:35（`src/web/main.js`），早于 10:56 |
| 15 | PASS | 四支校验器末行实跑：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B03`／`PASS ZERO-READER keys=542` |
| 16 | PASS | 裸 `node --test` = `tests 641 / pass 640 / fail 0 / skipped 1`，`not ok` 0 行，全绿 |
| 17 | PASS | 报告 L176 `## 观察项（m7 挂账，不阻断）` 已写入，N01/N02/N03/N04/N06 五条与 r1 §4 表述一致，未被篡改成 PASS 理由（其中 N01 已过时，见 N-R2-01） |

---

## §2 FAIL 清单

### B03M7R2-E01（清单 6 ／ 最高要求第 1 项、第 5 项）

- **位置**（可 grep 唯一字面）：
  - `artifacts/B03/fillback-m7-report.md:9` 「当前无生产状态源可供前端派生」；同文件 `:104` 「当前无生产状态源可供前端派生；§6.1 (b) 不成立只能记未实现」；`:52`「第三要素无状态源」、`:117`、`:144`、`:150`、`:170`、`:171` 同口径。
  - `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` `G-CAND-192` 行 `实际证据`：「结论：第三要素无状态源（F13 办理状态归 @B08）→ 未实现；@B08 建成后可改判」。
  - `artifacts/B03/fill.json` seq 184 `ev`：「第三要素无状态源（F13 办理状态归 @B08）→ 一审 E01 撤回升级、维持未实现」。
  - **反证（生产实态，回查即断）**：`src/server/attribution/routes.js:15` `// #1 493 列表/计数、475 入口、499/184 定位（status/kind/subject 精确过滤，不猜测匹配）。`、`:18` `path: '/api/review/items'`；`src/server/attribution/repository.js:121` `// status 过滤只支持 open/resolved（列 CHECK 同界）；kind/subject 精确匹配（499/184 定位不猜测）。`、`:134` `wheres.push('subject_key = ?')`、`:139` `FROM review_item ${where} ORDER BY id`；`src/server/db/migrations/008_attribution_columns.sql:11` `ALTER TABLE review_item ADD COLUMN status TEXT NOT NULL DEFAULT 'open'`；`src/server/main.js:205` `...createAttributionRoutes({ review, ai, societies }),`（生产装配）；`src/web/review/ReviewWorkbench.vue:162` `const data = await this.fetchUnfiltered(\`subject=${encodeURIComponent(issue)}\`);`。

- **事实**：派单清单 6 明定「若你判断存在别的可用状态源（例如 `review_item` 已可按 subject_key 查得办理状态），**必须指出**——这会让「无生产调用链」的结论不成立」。本轮独立实读源码：`review_item.status`（open/resolved 办理状态，列由 `008_attribution_columns.sql:11` 建）**今天即可在生产按 subject_key 查得**，链路闭合且生产可达：`SourceButtons.vue:209-211`（右键「详细记录」写 `#/review/?issue=…`）→ `shell/routes.js:4` `parseHash` → `ReviewWorkbench.vue:160-169` `locateByIssue` → `fetchUnfiltered('subject=…')` → `GET /api/review/items?subject=`（`attribution/routes.js:17-25`，经 `main.js:205` 生产装配）→ `review.listView` → `repository.listItems({subject})`（`:122-143`）→ `SELECT … status … FROM review_item WHERE subject_key = ?`。**`routes.js:15` 与 `repository.js:121` 的注释都把 seq 184（＝G-CAND-192）明确写为该 subject_key 定位链的服务对象**；报告 L9 自己也把「`review_item` 办理状态」命名为该要素权威状态源。故「当前无生产状态源」「§6.1(b) 不成立（无生产调用链）」作为对生产代码实态的 blanket 断言回查即断，按派单清单 6 必须指出，且「无生产调用链」的结论不成立。此与 r1 E02「008 迁移」错锚同属「证据／理由断言与实态不符、回查即断」的账目准确性缺陷。

- **边界（本 FAIL 不推翻状态判定）**：该链终止于 ReviewWorkbench「详细记录」定位，**不进入** `SourceButtons.vue` 悬停提示；`:179` `manual: '已进入人工处理'` 仍为硬编码常量、不读任何状态；且 `src/server/attribution/` 全域无 `acct:`／`homepage_404` 建 `review_item` 行的代码（`KINDS` 为八类归属 kind，SUP-06 测试仅建 `work_owner_pending` 数字 subject），账号故障 `subject_key=acct:…` 查询恒 `notFound`（`ReviewWorkbench.vue:163-166`）。因此第三义务段确未交付 → 按 `ledger/BATCH_PLAN.md:245`「按义务段判，部分段已交付、部分段未交付 → 整行判未实现」及 r1 C12，**CSV／fill.json 的 `未实现` 状态仍正确，本 FAIL 不要求改判、不推翻 E01 撤回升级的决定**，只针对账目中的理由表述。

- **违反**：最高要求第 1 项（功能完整：实际证据／判定理由须可回查且准确，现含对生产代码实态的错误断言）；第 5 项（同一事实不得在多处重复表示——该断言在 CSV EV、fill.json seq 184 ev、报告 8 处出现且需同步，派单「尤其报告全文多处结论需同步」即指此类）；派单 §2 清单 6。

- **修法**（记录层改字，不改状态、不改产品代码）：把三候选及报告各处的「当前无生产状态源／第三要素无状态源／§6.1(b) 不成立（无生产调用链）」替换为准确口径，例如：「第三要素为 `SourceButtons.vue:179` 硬编码常量、不读任何状态；`review_item.status` 虽可经 `GET /api/review/items?subject=`（`attribution/routes.js:18`）按 subject_key 生产查询、但该链终止于 ReviewWorkbench 详细记录定位、未接入悬停提示，且故障→review_item 投影属 @B08 未建（`subject_key=acct:…` 恒 notFound）→ 第三义务段未交付，按 `BATCH_PLAN.md:245` 段级最严整行记未实现」。同步清单：CSV `G-CAND-192` `实际证据`、`fill.json` seq 184 `ev`、报告 L9／L52／L104／L117／L144／L150／L170／L171。重算三候选字节/哈希，按 §5 重审触发线回一审复核。

### B03M7R2-E02（清单 8 ／ 最高要求第 1 项、第 5 项）

- **位置**（可 grep 唯一字面）：
  - `artifacts/B03/fill.json` 五处 `008 迁移`：seq 473／G-CAND-494「`main_artist_id 列，008 迁移 :6`」、seq 482／G-CAND-503「`008 迁移 :5 yid 列`」、seq 486／G-CAND-507「`008 迁移 :8 p_link_state CHECK`」、seq 491／G-CAND-512「`ai_proposal 表 008 迁移`」、seq 492／G-CAND-513「`review_decision 表（008 迁移 before/supersedes/status）`」。
  - `artifacts/B03/fillback-m7-report.md:186`：「自核：…**CSV 与报告内 008 错锚字样 0 处（字面清零）**…」。

- **事实**：派单清单 8 明定「`grep` 三候选：`008 迁移` 命中数 = 0；`002_attribution.sql:14` ≥ 1」。本轮实跑逐文件计数：

  | 候选 | `008 迁移` | `002_attribution.sql:14` | `008_attribution_columns.sql` |
  |---|---:|---:|---:|
  | CSV | 0 | 1 | 4 |
  | 报告 | 0 | 5 | 7 |
  | **fill.json** | **5** | 0 | 0 |
  | **三候选合计** | **5（≠0）** | 6（≥1，半项通过） | 11 |

  报告 L10 自述「顺带把 CSV 中 G-CAND-494/503/507/513 四行的 008 列归属引用措辞精确化为 `008_attribution_columns.sql`（…满足整改单自核第 2 项对该字样的清零）」、L146 复述同一动作——作者明知「该字样须字面清零」，却只落 CSV（4 行）与报告（7 处），**第三候选 fill.json 的 5 处未同步**；L186 自核再把范围写成「**CSV 与报告内** 008 **错锚字样** 0 处（**字面清零**）」，既排除第三候选、又把字面从「008 迁移」换成「008 错锚字样」，其「字面清零」结论对三候选不成立。已独立核：`002_attribution.sql:14` 才是 `UNIQUE (kind, subject_key)`（`008_attribution_columns.sql` 全文 `UNIQUE`=0）；fill.json 这 5 处均为列／表归属引用（前三处 `main_artist_id`／`yid`／`p_link_state` 与 `008_attribution_columns.sql:6/:5/:8` 相符），与 r1 E02 所纠的 UNIQUE 错锚不是同一事实，**判定正确性不受影响**；派单清单 8 是字面清零判据，作者自述的「整改单自核第 2 项」也是对该字样的清零，故本项按字面判据不成立。

- **违反**：最高要求第 1 项（功能完整：整改闭合判据须逐条落地且可机械复核，清单 8 字面判据未满足）；第 5 项（同一事实不得在多处重复表示——同一 008 列归属在 CSV 写 `008_attribution_columns.sql`、在 fill.json 仍写 `008 迁移`）；派单 §2 清单 8、报告 L10 自述的「整改单自核第 2 项」。

- **修法**（记录层改字，非判定字段）：把 fill.json 5 处 `008 迁移` 精确化为 `008_attribution_columns.sql`（与 CSV 四行同口径），使三候选 `008 迁移` 命中数＝0；报告 L186 自核改为「三候选 `008 迁移` 0 处」，L10／L146 的「CSV 中…四行」补为「CSV 四行 + fill.json 五处」。重算 fill.json 与报告字节/哈希（fill.json 改动属记录层文字、不动 `status`／`depends` 判定字段），按 §5 重审触发线回一审复核。**不得改动 `002_attribution.sql:14` 的正确锚点，不得改 SUP-06 状态。**

---

## §3 观察项（N 系列，不影响 FINAL）

- **N-R2-01（整改引入的观察项过时）**：报告 L178 N01 仍写「三账不同步（G-CAND-192/495/196）」。E01 撤回后 CSV／fill.json 的 G-CAND-192 已回 `未实现`，与 `artifacts/B03/rule-table.md:74` 一致 → 192 不再属「不同步」；495/196 仍成立。收口案另修 `rule-table.md` 时一并核对，本单不据此判 FAIL（观察项，不阻断）。
- **N-R2-02（清单 13「556 数据行」口径）**：实测 556 行＝1 表头 + 555 数据行（原件 536 G + 19 后发 SUP/REQ），与 r1 A5「556 行（表头+555 数据）」同义；派单「556 数据行」为总行数简写。表头逐字一致、新增 19／删除 0、BOM+CRLF 保留，结构未变 → 清单 13 判 PASS。
- **N-R2-03（报告自哈希与派单哈希为不同字节范围）**：报告 L194-195 自哈希 `a5d662b447398c3bb96469235481aba7bc478cc1fe5eb1547f59b55f108426db`／29205 B，本轮复算＝「全文去掉哈希值行（L195）、保留末尾换行」的 sha256，一致；派单 §0 的 `8283fb33…`／29286 B 为全文哈希。两者各自成立，非矛盾，记账时勿混用。
- **N-R2-04（E01 的两种读法，供二审／主控裁定）**：`GET /api/review/items?subject=` 生产链虽成立，但其前端消费方是 ReviewWorkbench「详细记录」定位，且 `src/server/attribution/` 无 `acct:` 建行代码、账号故障 subject_key 查询恒 `notFound`。此即「未实现状态仍正确、但『无生产状态源』blanket 断言不成立」的边界。若主控把派单清单 6 的「可用状态源」限定为「已投影到账号故障且被悬停提示消费」，则 E01 可降为观察项；本单一律按清单 6 字面（「`review_item` 已可按 subject_key 查得办理状态」即须指出、且「无生产调用链」结论不成立）判 FAIL，并已把两种读法的证据全部列出，供直接裁定，无需重查。

## §4 全量回归实测值（清单 10–17）

- 四态：以 `list(fill['rows'].values())` 计 121 唯一 G id → 65 / 26 / 30 / OTHER 0。
- 32 行：全部合法、三列非空；7 行待依赖 `@Bxx` ↔ `fill.json depends` 7/7 全等。
- SUP-06 `已实现/已验收`、SUP-11/SUP-13 `未实现`；§C「不能收口」声明与 CSV 实态一致。
- CSV：556 行、表头逐字一致、新增 19／删除 0、BOM+CRLF。
- 守恒：`git status --short -- src/ tests/` 96 行；`src/`／`tests/` 最新 mtime 2026-11-10 05:59:35 < 10:56。
- 校验器：`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B03`／`PASS ZERO-READER keys=542`。
- `node --test`：tests 641 / pass 640 / fail 0 / skipped 1 / `not ok` 0。

## §5 结论

r1 两条 FAIL 的**动作层面**已闭合：E01 撤回升级（CSV 状态回 `未实现`、fill.json seq 184 回 `未实现`、报告全文 65/26/30 口径同步、无旧结论残留）落实到位；E02 的 UNIQUE 出处已改为 `002_attribution.sql:14`、SUP-06 状态与理由未动。全量回归 15 项（1–5、7、9–17）PASS。但未闭合两处：清单 6 的撤回理由含与生产实态不符的断言（E01）、清单 8 的字面清零判据在第三候选未落净且报告自核收窄范围（E02）。二者均为账目／证据准确性缺陷，各带可落字修法，均不改任何状态判定、不推翻 121 行四态与「B03 不能收口」结论。

FINAL: FAIL/2
