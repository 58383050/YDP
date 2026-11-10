# M4 施工 · 一审 FAIL 整改报告（r1 → r2）

**性质**：一审报告 `artifacts/B03/m04-code-first-review-r1.md`（FAIL / 2 阻断）+ 主控追加 1 项硬阻断（seq 493 Y/P 来源链接与作者 UID，裁定为本批落点）的整改产物。本报告不覆盖一审结论，为独立新文件。

**改动范围（本报告对应）**：仅 `src/`、`tests/`，及本报告本身。`git diff` 复核：`src/web/shell/tokens.json`、`src/web/shell/theme.js` 为空（禁改成立）；`artifacts/B03/fill.json`、验收矩阵 CSV、`ledger/`、`sources/` 未由本整改触碰。

**候选 SHA256 前 12 位（整改后，供一审 r2 复核）**：
`ReviewWorkbench.vue 73dff97119ce`｜`ReviewItem.vue 387868b4b9d3`｜`EvidencePanel.vue 7a9e3304076a`｜`_listen.js c15fe6125c6a`｜`attribution/source-links.js de3873818b6e`（新增）｜`attribution/review.js 05c24d21f872`｜`tests/unit/attribution/source-links.test.js 7f4e8ede6a3d`（新增）｜`review-workbench.spec.js 1ed73f52688e`。

---

## 阻断 1 闭合｜UI 继承出处（判据 2）

### (a) 引错行修正（4 处，基线口径＝AGENTS.md §0 修正后：第 63 行 prepareStyle + 第 64 行 ydStyle + 第 66 行 customStyle）

实读核对：冻结第 63 行 `prepareStyle` 含 `#enter-masonry{position:fixed;…height:30px;padding:6px 10px;font-size:13px;border:0;border-radius:6px;color:#fff;…}` 与 `#enter-masonry:hover{opacity:.8;transform:scale(1.05)}`；第 64 行 `ydStyle` 确无 `#enter-masonry`（与一审实测一致）。

| 位置（改前） | 改前注释 | 改后 |
|---|---|---|
| `ReviewWorkbench.vue:236` | 「原件 64 行 ydStyle `#enter-masonry:hover{opacity:.8}`」 | `opacity: 0.8;` + 注释改「原件 **63 行 prepareStyle** `#enter-masonry:hover{opacity:.8}`（同值，0.8＝.8）」 |
| `ReviewWorkbench.vue:243` | 「原件 64 行 ydStyle `#enter-masonry{font-size:13px}`」 | `font-size: 13px;` + 注释改「原件 **63 行 prepareStyle** `#enter-masonry{font-size:13px}`（辅助文字）」 |
| `ReviewItem.vue:230` | 同上误标 | 注释改「原件 **63 行 prepareStyle** `#enter-masonry{font-size:13px}`」 |
| `EvidencePanel.vue`（styles 注释头＋`.evidence-panel` 行） | 「辅助文字 13px（原件 64 行）」 | 注释改「辅助文字 13px（原件 **63 行 prepareStyle**）」 |

值本身与原件逐字一致（`13px`；`0.8` 与 `.8` 为同一 CSS 值，注释中已标注原文写法 `.8`）。

### (b) 8 处裸 opacity 处置（改值给出处或删除，未新造任何刻度）

| 改前 位置 | 改前值 | 改后 | 出处（行号+选择器+原值，均已实读验证） |
|---|---|---|---|
| `ReviewWorkbench.vue:247` | `opacity: 0.85`（__counts） | `color: #5f6368;` | 原件 66 行 `.theme--light .v-app-bar .v-icon,…{color:#5f6368!important}`（原件次级灰） |
| `ReviewItem.vue:231` | `opacity: 0.85`（__status） | `color: #5f6368;` | 同上 |
| `EvidencePanel.vue:96` | `opacity: 0.85`（__entry） | 删除（继承） | —（无替代必要，层级由 13px 面整体承担） |
| `EvidencePanel.vue:114` | `opacity: 0.85`（__ai-sub） | `color: #5f6368;` | 同 66 行 #5f6368 |
| `ReviewWorkbench.vue:274` | `opacity: 0.7`（__empty） | `color: #5f6368;` | 同 66 行 #5f6368 |
| `EvidencePanel.vue:85` | `opacity: 0.6`（__empty） | `color: #5f6368;` | 同 66 行 #5f6368 |
| `ReviewItem.vue:236` | `opacity: 0.6`（__id） | `color: #5f6368;` | 同 66 行 #5f6368 |
| `ReviewItem.vue:274` | `opacity: 0.5`（`button:disabled`） | **整条规则删除** | —（模板无任何 `:disabled` 绑定，属不可达分支，一并按判据 4 清除） |

依据：冻结第 63/64/66 行的 opacity 全集＝第 63 行 `opacity:1`/`opacity:.8`、第 66 行 `opacity:0`/`opacity:0!important`/`opacity:1`（hover 显隐构件），`0.85/0.7/0.6/0.5` 在冻结 CSS 与 tokens.json 中均为 0 命中（与一审实测一致）→ 一律不留裸值；次级灰取原件真实值 `#5f6368`。

### (c) 顺带自查（一审未点名、但实读验证发现同类问题，已一并闭死）

自查口径：逐值实读冻结第 63/64/66 行与 tokens.json。**原三条文件中无出处的值远不止 8 处 opacity**，以下全部改值给出处或删除：

| 改前 位置 | 改前值 | 改后 | 出处 |
|---|---|---|---|
| `ReviewWorkbench.vue` `__filter--text{min-width:200px}` | `200px` | **删除整条规则**（含模板残留类名 `review-workbench__filter--text`） | 冻结全文 `min-width:200px` 0 命中 |
| `ReviewWorkbench.vue:228` `__btn{padding:2px 12px}` | `2px 12px` | `padding: 6px 10px` | 原件 63 行 `#enter-masonry{padding:6px 10px}`（按钮构件逐字值；原 `12px` 横向分量无出处） |
| `ReviewWorkbench.vue:251` `__feedback{padding:4px 10px}` | `4px 10px` | `padding: 6px 10px` | 原件 63 行 `#enter-masonry{padding:6px 10px}` |
| `ReviewWorkbench.vue:263` `__notfound-badge{padding:2px 12px}` | `2px 12px` | `padding: 0 16px` | 原件 66 行 `.sel_menu_btn{min-height:32px;padding:0 16px;…}`（徽标构件逐字值） |
| `ReviewItem.vue:209` `__kind{padding:2px 8px}` | `2px 8px` | `padding: 0 8px` | 原件 66 行 `.posts-image-wh{position:absolute;…padding:0 8px;font-size:14px;…}`（卡片上小标签构件） |
| `ReviewItem.vue` `button:disabled{opacity:0.5}` | `0.5` | 删除（见上表） | 不可达分支 |
| `ReviewItem.vue:245` `__note-input{padding:4px 8px}` | `4px 8px` | `padding: 5px 10px` | 原件 66 行 `.app-bar-tag-input .v-input input{padding:5px 44px 5px 10px}`（取其 5px/10px 分量） |
| `ReviewItem.vue:278` `__select{min-height:28px}` | `28px` | `min-height: 32px` | 原件 66 行 `.sel_menu_btn{min-height:32px}`（与同排按钮同高，构件一致） |
| `ReviewItem.vue:279` `__select{margin-left:4px}` | `4px` | `margin-left: 8px` | 8px 间距节奏（原件 66 行 `.justified-container{display:flex!important;flex-wrap:wrap;gap:8px}`） |
| `ReviewItem.vue:280` `__select{padding:0 6px}` | `0 6px` | `padding: 0 8px` | 原件 66 行 `.posts-image-wh{padding:0 8px}` |
| `EvidencePanel.vue:95` `__entry{margin-top:2px}` | `2px` | `margin-top: 8px` | 8px 间距节奏（同上） |
| `EvidencePanel.vue:100` `__type{padding:0 6px}` | `0 6px` | `padding: 0 8px` | 原件 66 行 `.posts-image-wh{padding:0 8px}` |
| `EvidencePanel.vue:117` `__ai-status{margin-top:2px}` | `2px` | `margin-top: 8px` | 8px 间距节奏 |
| `EvidencePanel.vue:123` `__ai-actions{margin-top:4px}` | `4px` | `margin-top: 8px` | 8px 间距节奏 |
| `EvidencePanel.vue:135` `__ai-feedback{margin-top:4px}` | `4px` | `margin-top: 8px` | 8px 间距节奏 |

注释引用错漏修正（值不变，仅出处改准）：`border-radius:4px` 的引用统一改 `.virtual-waterfall .posts-image-card{…border-radius:4px!important}`（原引用 `.posts-image-card{border-radius:4px}` 逐字不存在，实读确认）；`__kind` 圆角引用改 `.sel_menu_btn{border-radius:4px}`（`.img_detail_tag` 自身无 radius 规则）。

### (d) UI 继承核对表（整改后全量新样式值 → 出处；无出处＝空，不编）

出处基线＝冻结原件第 63 行 `prepareStyle` / 第 64 行 `ydStyle` / 第 66 行 `customStyle` + `tokens.json`。以下每一行均已实读冻结文件验证（命令与命中片段见报告留档，编号行号以冻结文件实际行号为准）。

| 值 | 使用位置 | 出处（行号+选择器+原值） |
|---|---|---|
| `13px` | Workbench counts；Item status/id/feedback；EvidencePanel 基准 | **63 行** `#enter-masonry{position:fixed;…font-size:13px;…}` |
| `.8`（写作 0.8） | Workbench `__btn:hover` | **63 行** `#enter-masonry:hover{opacity:.8;transform:scale(1.05)}` |
| `6px 10px` | Workbench `__btn`/`__feedback`；Item `__btn`；EvidencePanel `__btn` | **63 行** `#enter-masonry{…padding:6px 10px;…}` |
| `14px` | Workbench 根基准 | **66 行** `.posts-image-wh{…font-size:14px;color:#fff;…}` |
| `#e9eef6` | Workbench 根背景 | **66 行** `.theme--light.v-list,.theme--light.v-navigation-drawer{background:#e9eef6!important}` |
| `gap:8px` | Workbench toolbar/notfound；Item head/note/actions；EvidencePanel entry/actions | **66 行** `.justified-container{display:flex!important;flex-wrap:wrap;gap:8px}` |
| `32px`（min-height） | Workbench `__filter`/`__btn`；Item `__select` | **66 行** `.sel_menu_btn{min-height:32px;padding:0 16px;…}` |
| `0 8px`（padding） | Workbench `__filter`；Item `__kind`/`__select`；EvidencePanel `__type` | **66 行** `.posts-image-wh{…padding:0 8px;…}` |
| `rgba(0,0,0,0.2)` | Workbench `__filter`；Item note-input/select 边框 | `tokens.json colors.light.border`（既有键） |
| `24px`（radius） | Workbench `__filter` | **66 行** `.theme--light .app-bar-tag-input .v-input input{padding:5px 44px 5px 10px;background-color:#eaf1fb;min-height:48px;border-radius:24px}` |
| `#eaf1fb` | Workbench filter/feedback；Item note-input/select；EvidencePanel type/ai | **66 行** `.app-bar-tag-input .v-input input{…background-color:#eaf1fb;…}` |
| `10px`（radius） | Workbench `__btn`；Item `__btn`；EvidencePanel `__btn` | **66 行** `.theme--light .v-btn:not(…){padding-bottom:2px;border-radius:10px}` |
| `#c2e7ff` / `#001d35` | 各按钮 | **66 行** `.img_detail_btn_color .v-chip:not(.img_detail_tag)…{background-color:#c2e7ff!important;…}` 及 `.theme--light .v-btn{color:#001d35}`（color:#c2e7ff/color:#001d35 均 66 行实读命中） |
| `0.4s`（transition） | Workbench `__btn`；Item 根 | **66 行** `.posts-image-actions{…transition:.4s}` |
| `4px`（radius） | Workbench feedback/notfound-badge；Item 根/actions；EvidencePanel ai | **66 行** `.virtual-waterfall .posts-image-card{width:100%;height:100%;margin-bottom:0;background:gainsboro;border-radius:4px!important}`、`.theme--light .sel_menu_btn{…border-radius:4px;…}` |
| `0 16px`（padding） | Workbench `__notfound-badge` | **66 行** `.sel_menu_btn{min-height:32px;padding:0 16px;…}` |
| `#ba68c833` / `#8e24aa` / `600` | Workbench `__notfound-badge` | **66 行** `.theme--light .sel_menu_btn{…background-color:#ba68c833!important;border-width:0;border-radius:4px;font-weight:600!important;color:#8e24aa!important;…}` |
| `#5f6368`（次级灰） | Workbench counts/empty；Item status/id；EvidencePanel empty/ai-sub | **66 行** `.theme--light .v-app-bar .v-icon,…{color:#5f6368!important}` |
| `#232322`（outline） | Item `--selected` | **64 行** `a.thumb{padding-bottom:5px;border-bottom:2px solid;border-color:#232322}`（2px 分量同条） |
| `#c97000`/`#ffdcb0`、`#ae3fc1`/`#f9d5ff`、`#0c9312`/`#c4ffc7` | Item kind 三色 | **66 行** `.img_detail_tag.tag_type_artist{color:#c97000!important;background-color:#ffdcb0!important;…}` 等 tag_type_copyright/tag_type_character 同款 |
| `500`（font-weight） | Item `__kind` | **66 行** `.img_detail_btn_color .v-chip.img_detail_tag{font-weight:500}` |
| `600`（font-weight） | Item `__subject`；EvidencePanel uid/ai-status | **66 行** `.sel_menu_btn{…font-weight:600!important…}` |
| `5px 10px`（padding） | Item note-input | **66 行** `.app-bar-tag-input .v-input input{padding:5px 44px 5px 10px}`（5px/10px 分量） |
| `20px`（radius） | Item note-input/select | **66 行** `.theme--light .v-text-field--outlined{border-radius:20px}` |
| `2px`（padding） | Item actions | **66 行** `.posts-image-actions{position:absolute;…padding:2px;…}` |
| `rgba(0,0,0,.4)` / `blur(10px)` | Item actions | **66 行** `.posts-image-actions{…background:rgba(0,0,0,.4);backdrop-filter:blur(10px);…}` |
| `8px`（间距节奏，各 margin/padding/gap） | 三文件各处 | **66 行** `.posts-image-card{margin-bottom:8px}`、`.justified-container{…gap:8px}`；行 2406 `"gutter": "8px"` |
| `#ffffff` | Item 根背景 | `tokens.json colors.light.surface`（既有键） |
| `#a54438` | Item 错误反馈 | `tokens.json accountButtons.fault.main`（既有键，G-CAND-183） |
| `#1a73e8`（来源链接色，新增） | EvidencePanel `__link` | **66 行** `.img_detail_btn_color .v-chip:not(.img_detail_tag),…{…color:#1a73e8!important;…}`（原件交互蓝，用于唯一交互元素 a[href]） |

无出处的行：**0**（`margin:0;padding:0` 为列表重置零值，非刻度）。

---

## 阻断 2 闭合｜`_listen.js` bad-port 守卫（判据 5）

**改前**（一审认定）：注释称动态端口段「49152—65535」与本机 `netsh int ipv4 show dynamicport tcp` 实测 `start 1024 / num 13977`（1024–15000）不符；`BAD_PORTS` 手写 8 个数，遗漏 `1719,1720,1723,2049,3659,4045,5060,5061,10080`；首跑复现 `349/350`，5060 可确定性复现。

**改后**（`tests/integration/_listen.js` 整文件重写，判定逻辑单一实现 `listenFree` 不变）：
- **权威口径**：守卫集合＝**WHATWG Fetch 标准 "bad port" 清单逐字转录**（https://fetch.spec.whatwg.org/#bad-port ，与 undici 拒绝集一致），不做本地增删。共 83 项，一审点名的 9 个遗漏端口全部在内。
- **注释与实现一致**：注释如实记载 (1) undici/Chromium 拒绝的是规范 bad-port 清单；(2) 本机动态段 1024–15000（netsh 实测）覆盖清单内 1719/1720/1723/2049/3659/4045/5060/5061/6000/6566/6665—6669/6697/10080 等，故 `listen(0)` 可命中；(3) 命中即关服换口重听。不再引用错误的「49152—65535」口径。
- **职责无重叠**：`listenFree` 内守卫即唯一判定点，未出现第二套端口判定；未放宽/跳过任何断言。

**可稳定复现证明**（整改后全量 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` 连续 5 次，末行原文）：

```
RUN 1: ℹ tests 354 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0
RUN 2: ℹ tests 354 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0
RUN 3: ℹ tests 354 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0
RUN 4: ℹ tests 354 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0
RUN 5: ℹ tests 354 / ℹ pass 354 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 0
```

（350 → 354：新增 `tests/unit/attribution/source-links.test.js` 4 例；无 skip/only/todo，进程自然退出，每次 duration ≈4.8–5.0s。）

---

## 阻断 3 闭合｜seq 493（G-CAND-514 §3）Y/P 来源链接与作者 UID

**原件义务**（G-CAND-514 §3 逐字）：「保持旧审核工作流已存在的筛选、逐条卡片、**Y/P来源链接**、**作者UID**、结论下拉、备注、刷新及JSON导入/导出」。

### 关键设计决定：href 由服务端读面派生，前端不出现绝对 URL

整改中实证发现既有守卫 `tests/unit/platform/egress-whitelist.test.js:49`（已两审基线）静态禁止 `src/web` 下任何 `https?://` 文本（BANNED 正则），派单明确不许放宽断言换绿。而 G-CAND-514 要求的是指向**真实来源平台作品页**的外链。闭死方式：URL 模板与派生落在**服务端域层**（平台键 y/p/d 本就是服务端 552 域事实，`PLATFORM_PRIORITY` 同源），前端只消费读面派生的 `href` 字段渲染 `<a href>` 导航。此改法：
- 不放宽、不改既有守卫一个字节；
- URL 拼装唯一实现＝`src/server/attribution/source-links.js`（新增）；
- 派生只发生在读面 `listView`（`review.js:369-371`），append-only 存储形状不变，export/import 台账面不携带派生字段（台账仍为原始 evidence）。

**URL 模板出处（均实读冻结原件）**：
- `y` → booru 注册表 `domain: "yande.re"` + `api.postView: "/post/show/"`（冻结 5734—5743 行）→ `https://yande.re/post/show/<sourceWorkId>`
- `d` → 注册表 `domain: "danbooru.donmai.us"` + `postView: "/posts/"`（冻结 5781 行起）→ `https://danbooru.donmai.us/posts/<sourceWorkId>`
- `p` → 冻结 6370 行 `return \`https://pixiv.net/artworks/${pid}\`;` → `https://pixiv.net/artworks/<sourceWorkId>`
- 平台键全集＝服务端既有三键 y/p/d；**清单外平台、缺 sourceWorkId → 不可用态**，不拼假链接。

### 改前/改后对照

| 项 | 改前 | 改后 |
|---|---|---|
| 来源渲染 | `EvidencePanel.vue:53` 纯文本 `来源 ${platform}:${sourceWorkId}（上传…）`；`src/web/review/` 唯一 `<a href>` 是导出按钮 | source 条目渲染 `<a :href="e.href" target="_blank" rel="noopener" data-testid="evidence-source-link">`（`EvidencePanel.vue:15-23`）；无 href（平台不在册/缺 ID）→ 纯文本「来源（不可用）」`data-testid="evidence-source-unavailable"` |
| 作者 UID | 仅 `EvidencePanel.vue:52` 拼在提示语 `合作线索 authorUid=…` | 逐条记录字段单独呈现：`作者 UID：<值>`（`data-testid="evidence-author-uid"`，`EvidencePanel.vue:8-10`）；有 coop 证据才出现字段位，缺值呈「不可用」；纯文本提示语保留（同一事实两处均为直陈展示，字段位是新增的唯一结构化呈现） |
| 派生实现 | 无 | `src/server/attribution/source-links.js`（sourceHref/authorUidField，唯一实现）＋ `review.js listView` 读面派生 |
| e2e | 无链接/UID 断言 | `review-workbench.spec.js` 新增第 8 例「493 Y/P 来源链接与作者 UID」：断言 href 精确等于 `https://yande.re/post/show/70001`（种子 A 携 `{type:'source',platform:'y',sourceWorkId:'70001'}` 真实字段）、`作者 UID：u-1` 可见、反例卡（平台 `q` 不在册＋coop 缺 UID）断言无链接、`来源（不可用）`、`作者 UID：不可用`；断言均可失败（精确值断言非恒真）。新例置于文件末尾，不改变前序用例已断言的计数 |
| 单元测试 | 无 | `tests/unit/attribution/source-links.test.js` 4 例：三平台模板拼装、四类不可用入参、authorUidField 取值/缺值/无字段位 |

e2e 运行结果：`npx playwright test tests/e2e/review-workbench.spec.js tests/e2e/account-buttons-interaction.spec.js` → **17 passed (7.5s)**（review-workbench 8 + account-buttons-interaction 9）。

---

## 四支结构校验（末行原文）

```
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03
node tools/verify-readers.mjs      → PASS ZERO-READER keys=443
```

（keys 439 → 443：新增 source-links/authorUid 读面派生键与测试消费面，0 零读者键。）

## 一审确认成立项未回退的复核

- 模块化：server→domain 单向不变；`source-links.js` 归属 attribution 域（同目录，无新跨域 import 边）；web 层仍只消费 HTTP 端点，`EvidencePanel` 改为消费读面字段（`item.evidence[].href`、prop `authorUid`），0 处拼 URL、0 处绝对 URL（egress 静态守卫实测通过）。
- 迁移只追加 007/008，001–006 未动；无 skip/only/todo 新增；删除断言仅 `ReviewItem` 的 `button:disabled` 规则（不可达分支清除，非测试断言）。
- 一审必核 3/4/6 结论维持成立；四支校验全 PASS。

---

## 五项判据逐条表态

1. **功能完整**：本整改不丢 seq 覆盖——28 seq 实现位置与证据全部维持一审登记；在此之上把一审「部分成立」的 seq 493 缺口（Y/P 来源链接、作者 UID、e2e 断言）闭死为可回查实现与 4 例单元 + 1 例 e2e 证据。勾选表回填属主控动作，本报告未触碰账目文件。
2. **模块化**：依赖单向未破坏——URL 模板派生放 attribution 域（与 PLATFORM_PRIORITY 同域事实），读面派生只在 `listView` 一处；web 层零绝对 URL、零 URL 拼装，只消费 API 字段；领域逻辑（sourceHref/authorUidField）脱离 UI 用 `node --test` 覆盖。
3. **禁止补丁套补丁**：href/UID 派生只有一个权威实现（`source-links.js`），无第二处拼装；未用覆写、旁路、兼容层；对既有 egress 守卫一个字节未改（选择服务端派生而非放宽守卫，根因是守卫口径与原件义务的真实张力，修法落在实现位置而非守卫装修）；迁移未动。
4. **禁止给不存在的东西加判定、校验**：删了不可达的 `button:disabled` 规则与 `min-width:200px`；新增派生均有真实调用方（listView→EvidencePanel、e2e/单元测试）；不可用态（无 href/无 UID）如实呈现而非为缺失字段造默认值；不为「以后可能的多平台」建通用映射——WORK_URL 是 y/p/d 三键的封闭字面表（与服务端既有平台全集一致）。
5. **必须留下良好的修改空间**：改动集中于三份既有 UI 文件的样式块与 EvidencePanel 模板/props、`_listen.js` 单文件、新增 1 个域模块 + 1 个测试文件 + e2e 1 例；审查者只需重走「值→出处」与「字段→派生」两条单链；`tokens.json`/`theme.js` 零改动，未引入新刻度、新配色体系。
