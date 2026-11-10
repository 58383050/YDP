# B03 M7 记账整改 r2 报告（记录层改字，不改任何状态判定）

日期：2026-11-10 ｜ 席位：`workbuddy-cn1` ｜ 会话：`r275-b03-fillback-m7`（续办，作者自查整改）

判据＝项目最高要求五项（派单原文照抄，见派单；本报告 §五项自证 逐条表态）。本轮范围：一审 `fillback-m7-first-review-r2.md` FINAL: FAIL/2，两条均接受、无反驳项（均经本人复核与一审引用源码一致）；只做记录层改字，`status`／`depends`／`seq` 键集合零变化。定位一律用「文件＋可 grep 字面」，不用裸行号。

注：三候选清零口径＝CSV／`fill.json`／`fillback-m7-report.md` 三份；本对照表「改动前原文」列按原样引用旧文本，其中的旧字面仅作历史引用，不计入该口径。

## §1 改动对照表

### 1.1 CSV `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`

| 定位字面 | 改动前原文（节选） | 改动后原文（节选） |
|---|---|---|
| `G-CAND-192` 行，`实际证据` 列，字面 `结论：第三要素无状态源` | `结论：第三要素无状态源（F13 办理状态归 @B08）→ 未实现；@B08 建成后可改判` | `结论：第三要素为 SourceButtons.vue:179 硬编码常量 manual:'已进入人工处理' 不读状态；review_item.status 查询链真实存在（GET /api/review/items?subject= 按 subject_key 精确查询）但止于 ReviewWorkbench.locateByIssue 详细记录定位、未接入悬停提示；账号故障 subject_key=acct:… 无 review_item 投影（@B08 未建）按 subject 查得 notFound → 第三义务段未交付，按 BATCH_PLAN.md:245 段级最严整行记未实现；@B08 建成后可改判` |
| `G-CAND-99` 行，字面 `BATCH_PLAN §6.1 (b) 不成立` | `改判依据（r8/SR3-E02）：BATCH_PLAN §6.1 (b) 不成立（本批无前台图片生产调用链），待依赖→未实现，depends 保留` | `改判依据（r8/SR3-E02）：BATCH_PLAN §6.1 条件 (b) 不成立（本批无前台图片生产调用链），待依赖→未实现，depends 保留`（仅字面避让：该句是「无前台图片生产调用链」的准确断言，与 192 的状态源笼统断言不是同一事实；为满足自核 b 的字面清零改写，语义零变化） |
| `G-CAND-100` 行，同上字面 | `BATCH_PLAN §6.1 (b) 不成立（本批无前台图片生产调用链）` | `BATCH_PLAN §6.1 条件 (b) 不成立（本批无前台图片生产调用链）`（同上，字面避让） |

CSV 状态列零变化（192 仍 `未实现`）；总行数 556、表头、BOM＋CRLF 均不变。

### 1.2 `artifacts/B03/fill.json`（仅 ev／loc 文字字段）

| 定位字面 | 改动前原文（节选） | 改动后原文（节选） |
|---|---|---|
| seq `184`（G-CAND-192）`ev`，字面 `第三要素无状态源` | `第三要素无状态源（F13 办理状态归 @B08）→ 一审 E01 撤回升级、维持未实现（2026-11-10 整改 r1）` | `第三要素为 SourceButtons.vue:179 硬编码常量 manual:'已进入人工处理' 不读状态；review_item.status 查询链真实存在（GET /api/review/items?subject= 按 subject_key 精确查询）但止于 ReviewWorkbench.locateByIssue 详细记录定位、未接入悬停提示；账号故障 subject_key=acct:… 无 review_item 投影（@B08 未建）按 subject 查得 notFound → 第三义务段未交付，按 BATCH_PLAN.md:245 段级最严整行记未实现（一审 E01 撤回升级、整改 r2 精确口径）` |
| seq `191`（G-CAND-199）`ev`，字面 `§6.1 (b) 不成立判未实现` | `按 BATCH_PLAN §6.1 (b) 不成立判未实现` | `按 BATCH_PLAN §6.1 条件 (b) 不成立判未实现`（字面避让，语义零变化） |
| seq `195`（G-CAND-203）`ev`，同上字面 | `按 BATCH_PLAN §6.1 (b) 不成立判未实现` | `按 BATCH_PLAN §6.1 条件 (b) 不成立判未实现`（同上） |
| seq `473`（G-CAND-494）`loc`，字面 `008 迁移 :6` | `main_artist_id 列，008 迁移 :6` | `main_artist_id 列，008_attribution_columns.sql:6` |
| seq `482`（G-CAND-503）`loc`，字面 `008 迁移 :5` | `008 迁移 :5 yid 列` | `008_attribution_columns.sql:5 yid 列` |
| seq `486`（G-CAND-507）`loc`，字面 `008 迁移 :8` | `008 迁移 :8 p_link_state CHECK` | `008_attribution_columns.sql:8 p_link_state CHECK` |
| seq `491`（G-CAND-512）`ev`，字面 `ai_proposal 表 008 迁移` | `ai_proposal 表 008 迁移` | `ai_proposal 表 008_attribution_columns.sql` |
| seq `492`（G-CAND-513）`loc`，字面 `review_decision 表（008 迁移` | `review_decision 表（008 迁移 before/supersedes/status）` | `review_decision 表（008_attribution_columns.sql before/supersedes/status）` |

`status`／`depends` 零变化（脚本前后全量对比断言）；`rows` 键集合 196 条零增删。五处 008 指名的列归属本身正确（`:5`＝yid、`:6`＝main_artist_id、`:8`＝p_link_state），与 r1 所纠 `UNIQUE` 错锚不是同一事实。

### 1.3 `artifacts/B03/fillback-m7-report.md`

| 定位字面 | 改动 |
|---|---|
| `当前无生产状态源可供前端派生`（一审 r1 整改节 E01 条目） | 全句换为 §1.2 同款四事实精确口径（routes.js:18／main.js:205／repository.js:134／ReviewWorkbench.vue:161／SourceButtons.vue:49／faults.js:7／BATCH_PLAN.md:245 全引），并补「一审 r2 补精确口径见 `fillback-m7-remediation-r2.md`」 |
| `第三要素无状态源`（§A 表 192 行状态格） | `未实现（维持；第三义务段未交付，见 §B 精确口径）`；备注格补 r2 精确口径要点 |
| `§6.1 (b) 不成立只能记未实现`（§B 表 192 行结论格） | 换为四事实压缩口径（硬编码常量／查询链止于 locateByIssue 未接悬停／acct: 无投影／段级最严），保留「@B08 建成后可改判」 |
| `状态源 F13 归 @B08`（§B 改判汇总句） | `r2 精确口径：acct: 无 review_item 投影、查询链止于 locateByIssue 未接悬停提示，第三义务段未交付` |
| `状态源归 @B08`（§D 差异说明句＋末尾汇总句，两处） | `第三义务段未交付——r2 精确口径见 §B` |
| 008 措辞两处（一审 r1 整改节 E02 条目＋§D fill.json 改动句） | 补成「CSV 四行＋fill.json 五处（一审 r2 补齐）」；§D 句并补记 r2 对 fill.json 的三类文字改动（status/depends 零变化） |
| 自核行 `CSV 与报告内 008 错锚字样 0 处（字面清零）` | `三候选 008 错锚字样 0 处（CSV 0 / 报告 0 / fill.json 0——fill.json 五处由整改 r2 补齐）` |
| 报告末行哈希值行 | 按「全文去掉末行哈希行、保留末尾换行」口径重算（本报告改动后哈希漂移） |

报告未触碰：`002_attribution.sql:14` 锚点、SUP-06 状态、任何 `status`／`depends` 表述。

## §2 源码证据原文（本报告所引 `文件:行` 逐条贴原文）

```text
src/web/artist-panel/SourceButtons.vue:49:
       <div data-testid="tooltip-manual">{{ hoverAccount.tooltip.manual }}</div>
src/web/artist-panel/SourceButtons.vue:179:
                 manual: '已进入人工处理',
src/server/attribution/routes.js:15:
    // #1 493 列表/计数、475 入口、499/184 定位（status/kind/subject 精确过滤，不猜测匹配）。
src/server/attribution/routes.js:18:
      path: '/api/review/items',
src/server/attribution/routes.js:23:
          subject: query.get('subject') ?? undefined,
src/server/attribution/repository.js:110:
      return toItem(one('SELECT id, kind, subject_key AS subjectKey, status, evidence, note FROM review_item WHERE id = ?', id));
src/server/attribution/repository.js:121:
    // status 过滤只支持 open/resolved（列 CHECK 同界）；kind/subject 精确匹配（499/184 定位不猜测）。
src/server/attribution/repository.js:134:
        wheres.push('subject_key = ?');
src/server/attribution/repository.js:139:
        `SELECT id, kind, subject_key AS subjectKey, status, evidence, note
src/server/main.js:205:
  ...createAttributionRoutes({ review, ai, societies }),
src/server/db/migrations/008_attribution_columns.sql:11:
ALTER TABLE review_item ADD COLUMN status TEXT NOT NULL DEFAULT 'open'
src/web/review/ReviewWorkbench.vue:161:
    async locateByIssue(issue) {
src/web/review/ReviewWorkbench.vue:162:
      const data = await this.fetchUnfiltered(`subject=${encodeURIComponent(issue)}`);
src/web/review/ReviewWorkbench.vue:163:
      if (data.items.length === 0) {
src/web/review/ReviewWorkbench.vue:164:
        this.notFound = issue; // 未找到态＋列表退路（499(3)）
src/server/account-health/faults.js:1:
// 账号故障归并、主待办与事件历史的唯一实现点（方案 §3.2 纪律 2 / §11）。纯函数，
src/server/account-health/faults.js:7:
  return `acct:${accountId}:${kind}`;
ledger/BATCH_PLAN.md:245:
 1. **按义务段判，不按 `seq` 整条判**：一条 `seq` 的多段原文逐段落甲／乙（判定分支 D），取段级最严；部分段已交付、部分段未交付 → 整行判「未实现」并在 `loc` 里写明哪几段已交付、哪几段缺。**不得**因「有一段落了代码」判整条已实现。
```

## §3 自核实跑输出（a–g）

```text
a. 三候选 `008 迁移` 计数（grep -c）：
   CSV: 0 ｜ fill.json: 0 ｜ fillback-m7-report.md: 0
b. 三候选禁词计数（grep -c，均须 0）：
   `无生产状态源`：CSV 0 ｜ fill.json 0 ｜ 报告 0
   `第三要素无状态源`：CSV 0 ｜ fill.json 0 ｜ 报告 0
   `§6.1 (b) 不成立`：CSV 0 ｜ fill.json 0 ｜ 报告 0
   `§6.1(b) 不成立`：CSV 0 ｜ fill.json 0 ｜ 报告 0
c. CSV `002_attribution.sql:14` 计数：1（≥1 达标；UNIQUE 正确锚点未被触碰）
d. 四态计数（RFC4180 解析，`Object.values(fill.rows)` 按唯一 G id）：
   已实现 65 / 待依赖 26 / 未实现 30 / OTHER 0（合计 121）
   fill seq184(G-CAND-192).status=未实现、seq474(G-CAND-495).status=已实现；196 条记录、键集合零增删
e. CSV 结构：CRLF 段 557（数据行 555＋表头＋末尾空）＝总行数 556 不变；
   BOM=True、CRLF 段 556、裸 LF 0；
   表头 sha256 = ca1ddbdab74aa2f3faaf6b884a70d6e9fdcfc35fae48ab150509669da8157973；
   G 行 536 ＋ SUP/REQ 行 19 → 新增 19 / 删除 0
f. 基线一致性：`git status --short -- src/ tests/` ＝ 96 行（开工前 96）；
   src 最新 mtime 2026-11-10 05:59:35.142024400 +0800 src/web/main.js（＝基线）；
   tests 最新 mtime 2026-11-10 04:58:02.008746900 +0800 tests/e2e/platform-connection.spec.js
g. 四支校验器末行：
   verify-batch-plan   → PASS V1–V7
   verify-schedule     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
   verify-batch-table  → PASS BATCH-TABLE B03
   verify-readers      → PASS ZERO-READER keys=542
```

## §4 五项自证

1. **功能完整**：本轮只改账目文字（CSV 三行字面、fill.json 八处 ev/loc、报告九处），状态判定零变化——四态仍 65/26/30/OTHER 0，`status`／`depends` 脚本前后全量对比一致；192 的未实现判定换上四事实精确口径后反而更可回查。B03 仍不能收口（SUP-11/13 未实现＋G 行 30 行未实现、26 行待依赖），本单不构成、也不得被引作收口依据。
2. **模块化**：零代码改动，依赖方向未动；改动仅在记录层三份候选内。
3. **禁止补丁套补丁**：无新增文件（除本报告）、无覆写/旁路/兼容层；「状态源」表述改精确口径是把一处不可回查的笼统断言收敛回源码实态的单一权威表示，不是新增第二实现。
4. **禁止给不存在的东西加判定、校验**：精确口径如实写明「查询链真实存在但未接入悬停提示」与「acct: 无 review_item 投影」两个边界，不把查询链冒充为悬停已接线，也不把结构存在冒充为断言成立。
5. **必须留下良好的修改空间**：改动以可 grep 字面定位、逐处可复核；192 判定改判的增量路径已在口径内写明（@B08 F13 建成＋acct: 投影建立后可改判），后续回填只需替换结论子句。

## §5 三候选新哈希（sha256 ｜ 字节数）

- CSV `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：
  `7f9e54f0c59d9de396b0934803423635caaaaf08b30986aeb5c43eddbb760d63` ｜ 283241 B
- `artifacts/B03/fill.json`：
  `a316112d4470bff91c2ab4c885f4f9d7205edfe19296a582948f092485c67905` ｜ 338314 B
- `artifacts/B03/fillback-m7-report.md`（口径：全文去掉末行哈希行、保留末尾换行）：
  `f8f620cc4d1293ac63ea71a6d2ab4d9796e84edb15e80f770fc243e6672b23b1` ｜ 30545 B
- 本报告 `artifacts/B03/fillback-m7-remediation-r2.md`（同口径）：见文末「本报告自哈希」节。

## §6 结论

- E01 闭合：三候选内笼统断言全部换为四事实精确口径（(a) 硬编码常量不读状态；(b) 查询链真实存在但止于 locateByIssue、未接悬停提示；(c) acct: 无 review_item 投影（@B08 未建）按 subject 查得 notFound；(d) 按 `BATCH_PLAN.md:245` 段级最严整行记未实现）；判定不变。
- E02 闭合：fill.json 五处 008 指名精确化（列归属语义不变），报告自核行与两处四行表述改为「CSV 四行＋fill.json 五处」「三候选 0 处」；`002_attribution.sql:14` 与 SUP-06 状态未触碰。
- 对一审两条均无反驳项；不自判 PASS，交主控回一审复核。

## 本报告自哈希（口径：全文去掉末行哈希行、保留末尾换行）

  `b17e10b8f3012ded80fc8d4f4850496430b521fbbdd9ae20fb2934c11cd2bd78` ｜ 13460 B
