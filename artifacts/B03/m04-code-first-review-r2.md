> 本文件为一审只读会话输出正文，由主控原样落盘（审核会话不写项目文件），未修改任何判定内容。

PASS / 0 阻断

我复算的关键文件 SHA256 前 12 位（本轮实算，与整改报告 §候选 SHA 逐一相符）：
`m04-fix-report-r2.md 5aeb6486a487`｜`ReviewWorkbench.vue 73dff97119ce`｜`ReviewItem.vue 387868b4b9d3`｜`EvidencePanel.vue 7a9e3304076a`｜`_listen.js c15fe6125c6a`｜`source-links.js de3873818b6e`｜`review.js 05c24d21f872`｜`source-links.test.js 7f4e8ede6a3d`｜`review-workbench.spec.js 1ed73f52688e`

---

## 一、结论

**PASS，0 阻断。** r1 的 2 项阻断 + 主控追加 seq 493，共 3 项，本轮按新字节重判**全部闭合**；上轮成立项零回退。PASS 的五项判据同时成立（文末逐条表态）。以下数字全部为本轮复跑/实读所得，不采信整改报告自述。

范围说明：本轮是「M4 施工代码一审」，判据为三项阻断是否闭合 + 零回退。勾选表逐行勾满属主控收口动作（整改报告 §(一)1 已声明未触碰账目文件），不在本轮代码一审判据内。

---

## 二、三项阻断逐条闭合判定

### 阻断 1（UI 继承出处）— 闭合

- **4 处引错行改准**：`ReviewWorkbench.vue:236/243`、`ReviewItem.vue:230`、`EvidencePanel.vue:99/102` 的 `13px`、`.8`、`6px 10px` 注释现全部读「原件 63 行 prepareStyle」。全目录 grep 只剩 1 处 `64 行` 引用 = `ReviewItem.vue:200 outline:2px solid #232322` 引 `a.thumb{…border-color:#232322}`，该引用正确且在 63/64/66 基线内。基线口径已由主控改 `AGENTS.md §0` 为 63/64/66，与派单一致。
- **8 处裸 opacity**：6 处改为 `#5f6368`（66 行 `.v-app-bar .v-icon{color:#5f6368!important}` 逐字命中），2 处删除（`EvidencePanel.vue` 继承、以及 `ReviewItem.vue` `button:disabled{opacity:0.5}` 不可达分支整条删除）。grep `0.5/0.6/0.7/0.85/:disabled` 三文件全 0 命中。
- **全量字面量扫描**：三份 Vue `<style scoped>` 抽出 36 个 distinct 值 → 31 个在 L63/64/66/tokens.json 逐字命中；5 个为同一 CSS 值的写法等价（`#ffffff`=#FFFFFF、`#a54438`=#A54438、`opacity: 0.8`=`opacity:.8`、`transition: 0.4s`=`transition:.4s`、`rgba(0, 0, 0, 0.4)`=`rgba(0,0,0,.4)`），可回查；**真正无出处值 0 个**。`tokens.json`（`e0ec7276`）与 `theme.js` 未改，`min-width:200px`（冻结全文 0 命中）及 `filter--text` 类已删。
- **§(c) 15 行**（含 2 处删除）：13 处改值中 12 处逐字命中（6px 10px / 0 16px / 0 8px / 32px / 8px / #5f6368 …），1 处 `padding: 5px 10px` 为拼接值（见非阻断观察 1）。**新刻度 0、新配色 0**。

### 阻断 2（`_listen.js` bad-port 守卫）— 闭合

- **权威口径**：`_listen.js:13–19` BAD_PORTS 实测 `declared=80 / unique=80`，与 WHATWG Fetch bad-port 清单（80 项）一致；本机动态段 1024–15000 内命中 17 个，r1 点名的 9 个遗漏端口（1719/1720/1723/2049/3659/4045/5060/5061/10080）全部在册。注释已弃用错误的「49152–65535」，改述 netsh 实测与命中即重听，与实现 `listenFree`（单一判定点）一致。
- **数字出入**：报告 `:112` 称「共 83 项」，实为 80（见非阻断观察 2）——实现正确，报告计数笔误，不影响守卫。
- **间歇失败消除（我自己复跑 3 次全量）**：3 次均 `tests 354 / pass 354 / fail 0 / skipped 0 / todo 0`，`Exit Code 0` 自然退出，duration 5141.9202 / 5074.9807 / 5025.7893 ms，零 flake。r1 首跑 `349/350` 的 `bad port` 已不再复现。
- **无放宽/删除断言**：`tests/` 全目录 grep `.skip/.only/test.todo/FIXME/TODO` = 0 命中；本轮改动只重写守卫逻辑、新增 4 单测 + 1 e2e，未动任何既有测试断言；删的 `button:disabled` 是 CSS 规则（不可达分支），非测试断言。

### 阻断 3（seq 493 / G-CAND-514 §3）— 闭合

- **原件 §3 逐字**（`G_CURRENT_EFFECTIVE_CLEAN.json:4474`，rule[2]）：「【不等于完成UI开发或取消关键功能】保持旧审核工作流已存在的筛选、逐条卡片、Y/P来源链接、作者UID、结论下拉、备注、刷新及JSON导入/导出；结合G512的AI建议人工确认、G513的选择即存及可靠撤销，未来实施时应明确展示证据/范围/结果与失败反馈，不能以"低频"隐藏必要风险信息。其他源代码和G499右侧重要区到审核页的联动仍按SRC-13待定，不擅自Locked新导航形式。」——报告 `:132` 所引为首个子句的节录（见非阻断观察 3），但核对目标「Y/P来源链接」「作者UID」两词逐字命中。
- **真可点击/可见**：`EvidencePanel.vue:16–24` source 条目渲染 `<a :href="e.href" target="_blank" rel="noopener" data-testid="evidence-source-link">`；`EvidencePanel.vue:9–11` 独立字段位 `作者 UID：{{authorUid.value ?? '不可用'}}`（`data-testid="evidence-author-uid"`）。无 href → 纯文本「来源（不可用）」。
- **「href 服务端域层派生、前端只消费字段」不违反「同一事实不得两处表示」，恰相反**：全仓 grep `yande.re/post|pixiv.net/artworks|danbooru…/posts` —— 产品代码 `src/` 中 URL 模板**只**在 `source-links.js:10–14`（WORK_URL 封闭三键表）一处；`src/web` 中 `https?://` = **0 命中**；`review.js:369–371` `listView` 读时派生，前端零 URL 拼装、仅 `:href` 绑定。单一权威实现，非两处表示。
- **egress 守卫零字节改动**：`git diff -- tests/unit/platform/egress-whitelist.test.js` 为空，sha8 `33b60b8b` 与 r1 同值。
- **e2e 断言可失败（非恒真）**：`review-workbench.spec.js:184–191` 用 `toHaveCount(1)`、`toHaveAttribute('href','https://yande.re/post/show/70001')`（精确值）、`toContainText('作者 UID：u-1')`、反例卡 `toHaveCount(0)` + `「来源（不可用）」`+`「作者 UID：不可用」`；任一派生/渲染失效即红。
- **种子为真实字段**：`:21` 经真实 `POST /api/review/items` 写入 `{type:'source',platform:'y',sourceWorkId:'70001'}`、`{type:'coop',authorUid:'u-1'}`，href 由 `sourceHref` 从这些字段拼出（非硬编码展示串）；反例种子 C（`:170–177` 平台 `q` 不在册 + coop 缺 UID）验证不可用态。新增 4 例单测（`source-links.test.js`）+ 1 例 e2e，解释 350→354、16→17。
- **作者 UID 两处呈现**：`EvidencePanel.vue:9–11` 字段位与 `:68` `合作线索 authorUid=${e.authorUid}` 同值两渲染（见非阻断观察 4）；数据源单一，判为边界情形、非阻断。

---

## 三、零回退（必核 4）

- **模块化**：`source-links.js` 落 attribution 域（同目录、无新跨域 import 边），仅 `review.js:10` import；web 层只消费 HTTP/字段，0 处 UI import 域、0 处绝对 URL；`sourceHref/authorUidField` 可脱离 UI 用 `node --test` 覆盖（4 例）。依赖仍单向。
- **迁移**：`git status --short` 中仅 `007_society_columns.sql` / `008_attribution_columns.sql` 为 `??` 新增；001–006、`sources/frozen/`、`_intake/` 均不在 `M` 列表，未动。
- **无新 skip/only/todo**：全 `tests/` 0 命中；4 支校验全 PASS。
- **28 seq 实现位置**：未在 r2 改动中移走（改动集中三份 UI 样式块 + EvidencePanel 模板/props + `_listen.js` + 新增 `source-links.js`/4 单测/1 e2e）；`verify-schedule.mjs` 仍 `PASS …1120 条 / 后发 19`，覆盖性未丢。
- **四支结构校验**：全 PASS，`verify-readers keys=443`（r1 为 439，新增 4 个读面派生键，0 零读者键）。

---

## 四、阻断清单（若有）

**无。0 阻断。** 下列 4 项均经实读/复跑核过、判为非阻断（不构成任一判据「不成立」），列于第五节。

---

## 五、非阻断观察

1. **`ReviewItem.vue:245` `padding: 5px 10px` 的「取分量」出处不逐字。** 我 grep 实测：`padding:5px 10px` 在 L63/64/66/tokens.json 逐字命中 **false**；`5px 10px` 命中 **true**，但只是 `padding:5px 44px 5px 10px`（66 行 tag input）中第 3、4 分量（bottom=5px、left=10px）的巧合邻接——原式 right=44px、left=10px 横向不对称，改写成二值简写后语义变为「纵向 5px／横向左右各 10px」，与原件不符，属拼接值而非取分量。改值本身只用了原件既有分量（5px/10px），不引入新刻度；且同批 `__btn`/`__feedback`/`EvidencePanel.__btn` 已用逐字值 `padding:6px 10px`（63 行）三处。**建议**：改为 `padding: 6px 10px`（逐字、与同批按钮构件一致）或删该声明。**为何非阻断**：UI 继承阻断的本义是「无出处自造值/新设计语言」；整改后真正无出处值 0、新刻度 0、新配色 0、4 处引错行已改准，此一处为单条输入控件的弱出处，非系统性缺口。

2. **`m04-fix-report-r2.md:112` 「共 83 项」与实际 80 项不符。** `BAD_PORTS` 实测 80/唯一 80，即 WHATWG 清单本身项数；17 个落在 1024–15000、9 个 r1 遗漏端口全在册。**实现正确（权威口径、覆盖真实动态段），报告计数笔误**。建议把报告/相关措辞的 83 改 80。3× 复跑零 flake，数字笔误不影响任何判据。

3. **`m04-fix-report-r2.md:132` 「G-CAND-514 §3 逐字」实为节录。** 原件 §3（`:4474`）还含小标题「【不等于完成UI开发或取消关键功能】」与后半段（G512 AI 人工确认、G513 选择即存/可靠撤销、明确展示证据/范围/结果/失败反馈、不以"低频"隐藏风险、SRC-13 待定）。本次核对目标「Y/P来源链接」「作者UID」逐字命中且已落地；省略的附加义务由 491 AI 闸门、492 结论即存、撤销、EvidencePanel 反馈覆盖。建议改标「节录」并补全以自证覆盖。

4. **作者 UID 两处呈现（判据 5 边界）。** `EvidencePanel.vue:9–11` 字段位与 `:68` `合作线索 authorUid=${e.authorUid}` 在种子 A 下同显 `u-1` 两次；整改报告 `:152` 亦自认「纯文本提示语保留（同一事实两处均为直陈展示）」。判为**同一数据源 `item.evidence[coop].authorUid` 的两处只读渲染**，非事实的第二份持久/派生表示：数据单一出处、两处不可能分歧、集中在单一组件内，符合「一个小改动不牵涉太多更改」；严格按字面可视为边界情形，但不构成判据 5 实质违反。可选清理：把 coop 的 `entryLine` 改为仅 `合作线索`（不重复打印 UID），或明确标注「证据直陈 + 摘要字段」为两种呈现职责。

---

## 六、UI 继承抽核表（我实测「值 → 原件行号+选择器」）

抽核 22 条，覆盖三份 Vue `<style scoped>` 全部 36 个 distinct 字面量的类别。全量结果：36 抽出 / 31 逐字命中 / 5 写法等价命中 / **真正无出处 0** / 1 拼接值非逐字。

| 值 | 使用位置 | 原件行号+选择器（实读） | 逐字 |
|---|---|---|---|
| `13px` | Workbench:243；Item:230/235/285；EvidencePanel:102 | 63 行 `#enter-masonry{font-size:13px}` | ✓ |
| `0.8`（=`.8`） | Workbench:236 `__btn:hover` | 63 行 `#enter-masonry:hover{opacity:.8}` | 等价 ✓ |
| `6px 10px` | Workbench:225/248；Item:265；EvidencePanel:152 | 63 行 `#enter-masonry{padding:6px 10px}` | ✓ |
| `#e9eef6` | Workbench:202 根背景 | 66 行 `.theme--light.v-list{background:#e9eef6!important}` | ✓ |
| `gap:8px` | Workbench:209；Item/EvidencePanel 多处 | 66 行 `.justified-container{gap:8px}` | ✓ |
| `0 16px` | Workbench:260 `__notfound-badge` | 66 行 `.sel_menu_btn{padding:0 16px}` | ✓ |
| `0 8px` | Workbench:214；Item:209/276；EvidencePanel:123 | 66 行 `.posts-image-wh{padding:0 8px}` | ✓ |
| `32px`(min-height) | Workbench:213/224；Item:274 | 66 行 `.sel_menu_btn{min-height:32px}` | ✓ |
| `10px`(radius) | 三文件 `__btn` | 66 行 `.theme--light .v-btn{border-radius:10px}` | ✓ |
| `4px`(radius) | 多处 | 66 行 `.virtual-waterfall .posts-image-card{border-radius:4px!important}`、`.sel_menu_btn{border-radius:4px}` | ✓ |
| `#5f6368` | 次级灰多处 | 66 行 `.theme--light .v-app-bar .v-icon{color:#5f6368!important}` | ✓ |
| `#1a73e8` | EvidencePanel:131 `__link` | 66 行 `.img_detail_btn_color …{color:#1a73e8!important}` | ✓ |
| `#c2e7ff` / `#001d35` | 各按钮 | 66 行 `.v-btn{background-color:#c2e7ff;color:#001d35}` | ✓ |
| `#ba68c833` / `#8e24aa` / `600` | Workbench:262–264 | 66 行 `.sel_menu_btn{background-color:#ba68c833;color:#8e24aa;font-weight:600}` | ✓ |
| `rgba(0, 0, 0, 0.4)` / `blur(10px)` / `0.4s` | Item:259/260；Workbench:233 | 66 行 `.posts-image-actions{background:rgba(0,0,0,.4);backdrop-filter:blur(10px);transition:.4s}` | 等价 ✓ |
| `#232322` / `2px` | Item:200 `--selected` | 64 行 `a.thumb{border-bottom:2px solid;border-color:#232322}` | ✓ |
| `14px` / `24px` / `#eaf1fb` | Workbench:201/217/218 | 66 行 `.posts-image-wh{font-size:14px}`、`.app-bar-tag-input input{background-color:#eaf1fb;border-radius:24px}` | ✓ |
| `#a54438` / `#ffffff` | Item 错误反馈 / 根背景 | `tokens.json` `accountButtons.fault.main` / `colors.light.surface`（= #A54438 / #FFFFFF） | 大小写等价 ✓ |
| **`padding: 5px 10px`** | **Item:245 `__note-input`** | 66 行 `padding:5px 44px 5px 10px`（仅 `5px 10px` 子串，拼接值；`padding:5px 10px` 逐字 false） | **✗ 非逐字** |
| `min-width:200px` | 已删 | 冻结全文 0 命中 | 已删 ✓ |

**对不上口径**：严格「逐字」对不上 6 条 = 5 条同一 CSS 值合法写法差异（等价，可回查）+ 1 条拼接值（观察 1）；**真正无出处 0 条**。新刻度 0、新配色体系 0。

---

## 七、复跑记录（本轮实跑，末行原文）

**全量 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` ×3**（均 `Exit Code 0` 自然退出）：
```
RUN 1: ℹ tests 354 / ℹ suites 0 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 5141.9202
RUN 2: ℹ tests 354 / ℹ suites 0 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 5074.9807
RUN 3: ℹ tests 354 / ℹ suites 0 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0 / ℹ todo 0 / ℹ duration_ms 5025.7893
```

**e2e** `npx playwright test tests/e2e/review-workbench.spec.js tests/e2e/account-buttons-interaction.spec.js`：
```
17 passed (7.8s)   # Exit Code 0；第 8 例 review-workbench.spec.js:167「493 Y/P 来源链接与作者 UID」ok 15
```

**四支结构校验**：
```
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
node tools/verify-readers.mjs      → PASS ZERO-READER keys=443
```

---

## 八、哈希核对（sha8，我实算 = 报告声明 / r1 基线）

| 文件 | sha8 | 核对 |
|---|---|---|
| `m04-fix-report-r2.md` | `5aeb6486` | = 报告自述 |
| `ReviewWorkbench.vue` | `73dff971` | = 报告 |
| `ReviewItem.vue` | `387868b4` | = 报告 |
| `EvidencePanel.vue` | `7a9e3304` | = 报告 |
| `tests/integration/_listen.js` | `c15fe612` | = 报告（r1 为 `42eb41f7`，本轮已变） |
| `attribution/source-links.js` | `de387381` | = 报告（新增） |
| `attribution/review.js` | `05c24d21` | = 报告（r1 为 `f26e36df`，本轮已变） |
| `tests/unit/attribution/source-links.test.js` | `7f4e8ede` | = 报告（新增） |
| `tests/e2e/review-workbench.spec.js` | `1ed73f52` | = 报告（r1 为 `6390ac03`，本轮已变） |
| `src/web/shell/tokens.json` | `e0ec7276` | = r1，**未改** |
| `tests/unit/platform/egress-whitelist.test.js` | `33b60b8b` | = r1，**diff 空、零字节改动** |
| `attribution/ownership.js` | `e50decf1` | = r1，未改 |
| `identity/societies.js` | `bf0a8a38` | = r1，未改 |

---

## 九、第 2—5 项逐条表态

2. **模块化：成立。** 依赖单向未破：`source-links.js` 归 attribution 域、仅 `review.js` import、无新跨域边；web 只消费 HTTP 端点与读面派生字段，0 处 UI import 域、0 处 URL 拼装、0 处绝对 URL；派生逻辑脱离 UI 由 4 例 `node --test` 覆盖；`listView` 是唯一读面派生点。

3. **禁止补丁套补丁：成立。** href/UID 派生只有一个权威实现（`source-links.js`），无第二处拼装；未用覆写/旁路/兼容层；对既有 egress 守卫一个字节未改（`diff` 空）；迁移 001–006 未动、仅追加 007/008；无后置迁移修缮基线。

4. **禁止给不存在的东西加判定、校验：成立。** 删除不可达的 `button:disabled{opacity:0.5}` 与 `min-width:200px`；新增 `sourceHref/authorUidField` 均有真实调用方（`listView`→`EvidencePanel`、4 单测 + 1 e2e + 4 支校验 keys=443，零读者键 0）；`WORK_URL` 为 y/p/d 封闭三键表，不为「以后可能的多平台」建通用映射；不可用态如实呈「不可用」而非造默认值。

5. **必须留下良好的修改空间：成立（含 1 处边界观察，非实质违反）。** 改动集中三份既有 UI 样式块 + `EvidencePanel` 模板/props + `_listen.js` 单文件 + 1 域模块 + 1 单测 + 1 e2e；审查只需重走「值→出处」「字段→派生」两条单链；`tokens.json`/`theme.js` 零改动、未引入新刻度/新配色。观察 1（拼接 padding）与观察 4（UID 两处渲染）均为边界情形，数据单一出处、改动限于单文件，不构成「同一事实多处重复表示」或「小改动牵涉太多更改」的实质违反。

**综上：三项阻断闭合、零回退、四支校验全绿、5 项判据同时成立 → 一审 r2 判 PASS / 0 阻断。**