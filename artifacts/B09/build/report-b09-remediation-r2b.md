# B09 施工 · 整改 r2b（F01／F02／F03 ＋ r2a 移交死分支）

## 结论
B09_REMEDIATION_R2B: DONE 4 / PARTIAL 0

判据原文：`artifacts/B09/rules-522-526.txt`（G545 第 3 段、G546 第 4 段）；二审 `artifacts/B09/review/B09-build-second-r1.md` §9 F01／F02／F03。

## F01 逐图缩略图

原文依据：G545 第 3 段「本地路径/文件标识、缩略图、逐来源…状态、可信链接、候选及冲突证据」。

改法：服务端加只读字节面 `GET /api/misc-search/batches/:id/images/:imageId/thumb`，`thumb` 先按 batchId 取批次、再按 batchId+imageId 双限定取图行，`createImageReader` 从批次 `rootPath` 读该图原字节并按扩展名给 `Content-Type`；不写盘、不缓存、不列目录。缺文件 404 `image_file_missing`，非图像 415 `image_not_supported`，不落 500。前端 `MiscThumb` 地址只由 `thumbUrlOf` 构造，`@error` 切换「缩略图不可用」；图行（分组展开与未核实区共用）和详情都渲染它。

文件:行：`src/server/misc-search/image-bytes.js:14`（路径唯一构造）、`:31–40`（读面／415／404）；`src/server/misc-search/repository.js:74`（双限定查行）；`src/server/wiring/misc-search.js:71–77`（读面装配）；`src/server/misc-search/routes.js:25–41`（raw 路由，`Content-Type`/`Content-Length`/`no-store`）；`src/web/misc-search/misc-search-api.js:36`；`MiscThumb.vue:4/11/13/31`；`MiscImageRow.vue:10`；`MiscImageDetail.vue:6`。

用例名：`524 集成 HTTP：缩略图读面返回原始文件字节与真实类型，只按 batch+image 定位`（`tests/integration/misc-search/526-batch-persist.test.js:198`，断言 200／`image/png`／字节 equals 原文件／长度 5／跨批次 404 `batch_not_found`）；`524 集成 HTTP：文件缺失返回 404 且该行仍在读面可见；非图像返回 415，不落 500`（`:232`）；`524 缩略图地址只由 batch+image 定位：同源相对路径，无外链`（`tests/unit/web/524-misc-search-result-model.test.js:219`）；`524 图行与详情都渲染逐图缩略图，失败态可区分且地址只来自 thumbUrlOf`（`tests/unit/web/524-misc-search-page-wiring.test.js:100`）。

红→绿：红（删 thumb 路由）`actual: 404 / expected: 200`，`actual: 'not_found' / expected: 'image_file_missing'`；红（删图行 `MiscThumb`）`AssertionError: 分组展开/未核实区的图行带缩略图`。日志 `D:\tmp\b09-r2b-redlogs\red-01*.log`。绿：定向套件 `tests 79 / pass 79 / fail 0`。

## F02 候选与冲突证据

原文依据：G545 第 3 段、G546 第 4 段。

改法：`candidatesOf` 逐条摊平来源站、候选链接（`workUrl`）、作者候选名/ID、候选类型、冲突标记；冲突只按「同一来源出现多个不同作者」判，跨来源不合并。`imageRowOf` 输出 `candidates` 与 `hasConflict`。`undecidedRowOf` 给 unknown／conflict／failed 每行 `verifyAction`（文案「进入既有核实」，落点 `artist-search`，检索词取首个真实候选作者名，取不到为空串）。`MiscCandidateList` 真正 `v-for` 逐条渲染（不是只读 `length`）；详情把每站 `source.candidates` 交给它并显示冲突提示；未核实区每行按钮经页面 `onVerify` 调既有 `openArtistTarget`（写既有 shell 会话态，不新建流程）。

文件:行：`src/web/misc-search/result-model.js:20–43`（候选摊平）、`:48–52`（核实入口）、`:87–105`（行输出与 verifyAction）；`misc-search-labels.js:40`（候选类型词表）；`MiscCandidateList.vue:6–29`；`MiscImageDetail.vue:30/33/37–43`；`MiscUndecidedZone.vue:17–23`；`MiscSearchPage.vue:209–210`。

用例名：`524 候选数组逐条可读：来源站、候选链接、作者候选与冲突标记都来自真实载荷`（`524-misc-search-result-model.test.js:147`）；`524 未核实区都有进入既有核实的入口；没有候选作者时只开空检索，不预设身份`（`:183`）；`524 详情模板真正读候选数组：逐条渲染来源/链接/作者，不是只读长度`（`:225`）。

红→绿：红（模型只留数量）`AssertionError: 同一来源出现两个作者即冲突`；红（模板只显示长度）`AssertionError: 详情把每站候选数组交给候选列表`；红（去掉 verifyAction）`TypeError: Cannot read properties of undefined (reading 'target')`。日志 `D:\tmp\b09-r2b-redlogs\red-02*.log`。绿：定向套件 `79/79/0`。

## F03 同 ID 不同来源不塌缩

原文依据：G545 第 1 段「按已核实的真实画师身份为分组单位」，来源限定稳定身份。

改法：服务端 `groupKeyOf` 组键＝`verifiedSourceId|verifiedArtist.id`，组对象随组交出 `key`，`view.js` 原样透出；前端 `resultZones` 输出 `rowKey: group.key`（删掉旧的裸 ID 降级路径 `group.stableId`）；分组面板的 `:key`、`data-group-key`、展开判定、toggle 全部用 `rowKey`；页面 `openKeys` 按 `rowKey` 记录，`onViewArtist` 也按 `rowKey` 展开。

文件:行：`src/server/misc-search/group-results.js:7–19`；`src/server/misc-search/view.js:42`；`src/web/misc-search/result-model.js:111–112`；`MiscGroupPanel.vue:10/13/21–22/39`；`MiscSearchPage.vue:95/138–141/204`。

用例名：`524 同 ID 不同来源各自成组：组键带来源限定，不因裸 ID 相同而合并`（`tests/unit/misc-search/524-group-by-artist.test.js:89`，断言 serverGroups=2 且 key＝`yande|dup`／`saucenao|dup`）；`524 分组键带来源限定：同 ID 两来源在页面 key 互异`（`524-misc-search-result-model.test.js:198`）；`524 页面分组 key 与展开状态都用来源限定 rowKey：同 ID 两来源互不影响`（`524-misc-search-page-wiring.test.js:34`）。

红→绿：红（服务端不交 key）`actual: [undefined, undefined] / expected: ['yande|dup','saucenao|dup']`；红（面板 `:key` 回退裸 ID）`AssertionError: 渲染 key 用来源限定标识`。日志 `D:\tmp\b09-r2b-redlogs\red-03-*.log`。绿：定向套件 `79/79/0`。

## 死分支（r2a 移交 F08②）

原文依据：派单「承接 r2a 移交」段；三态语义唯一权威为 `view-artist.js` 的 `ACTIONS`。

改法：删掉分组动作按钮上的 `:disabled="!group.action.enabled"` 与 `onViewArtist` 里的 `if (!group.action.enabled) return;`；`view-artist.js` 不再输出 `enabled` 字段。三态各自保留唯一落点：registered→`artist-panel`，unregistered→`artist-search`，disputed→`evidence`。

文件:行：`MiscGroupPanel.vue:27–36`（按钮无 disabled）；`MiscSearchPage.vue:201–208`（无 enabled 早退）；`view-artist.js:30–36`（action 只有 state/label/target/hint）。

用例名：`525 三态语义唯一权威：三态都存在且落点正确，不存在第四态、也不输出禁用字段`（`tests/unit/web/525-misc-search-view-artist.test.js:37/:50`）；`524 页面不再含 !action.enabled 死分支（r2a 移交项）`（`524-misc-search-page-wiring.test.js:94`）。

红→绿：红（回填 disabled＋早退）`AssertionError: Expected values to be strictly deep-equal`（offenders 非空）；红（回填 `enabled:true`）`AssertionError: registered 不得输出禁用字段`。日志 `D:\tmp\b09-r2b-redlogs\red-04*.log`。绿：`rg -n 'enabled' src/web/misc-search` → `ZERO_MATCH`；525 用例全绿。

## UI 继承自证（新元素取值与原件出处）

- `gap:8px` ← 原件 L66 `.justified-container{gap:8px}`。
- `border-radius:4px` ← 原件 L66 `.justified-container .post-image{border-radius:4px}`。
- 底色 `#dcdcdc` ← 原件 L66 `.justified-container .posts-image-card{…background-color:#dcdcdc…}`。
- 文字 `#000000de` ← 原件 L66 `.theme--light .nav_drawer .v-icon,…{color:#000000de!important}`。
- 弱化 `opacity:.8` ← 原件 L63 `#enter-masonry:hover{opacity:.8}`。
- `padding:0 8px` ← 原件 L66 `.posts-image-wh{padding:0 8px}`；`padding:2px 4px` ← `.posts-image-type{padding:2px 4px}`。
- 缩略框 `28px` ← 原件 L66 `.posts-image-checkbox{width:28px;…height:28px}`。
- 禁值扫描：`rg 'opacity:0.45|0.75|0.7|gap:2px 12px' src/web/misc-search` → `NO_BANNED_UI_VALUES`；样式外链扫描由 `524 新元素样式只取原件同类值` 用例覆盖。

## 拆分说明

按功能预拆，均在 20 KB 内：`MiscThumb.vue` 1,826 B（缩略图＋失败态）、`MiscImageRow.vue` 1,338 B（单图行）、`MiscCandidateList.vue` 2,248 B（候选列表）、`MiscImageDetail.vue` 4,625 B（详情）、`MiscGroupPanel.vue` 3,700 B（分组面板）、`MiscUndecidedZone.vue` 2,355 B（未核实区）、`MiscSearchPage.vue` 8,756 B（页面装配／页面状态）、`src/server/misc-search/image-bytes.js` 1,660 B（单文件读面）。B09 域最大文件为 `tests/integration/misc-search/526-batch-persist.test.js` 16,850 B。

## gate

- 定向 B09 域（7 unit／3 integration／4 unit-web）＋新增用例：`tests 79 / pass 79 / fail 0`（exit 0），日志 `D:\tmp\b09-r2b-gate-targeted.log`。
- 全量：`tests 1272 / suites 0 / pass 1271 / fail 0 / cancelled 0 / skipped 1 / todo 0`，EXIT=0，日志 `D:\tmp\b09-r2b-gate-full.log`。
- `npm.cmd run build`：EXIT=0，末行 `✓ built in 55.93s`，日志 `D:\tmp\b09-r2b-gate-build.log`。
- 单文件体积（11 类后缀 >20000 B）：`COUNT=0`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。
- `node tools/verify-batch-table.mjs B09` → `PASS BATCH-TABLE B09`。
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1207`。
- 外链：`rg 'https?://' src/web/misc-search/MiscThumb.vue src/web/misc-search/misc-search-api.js` → `THUMB_NO_EXTERNAL_URL`。

## 未闭合项

无。`src/server/similarity/**`、`src/web/waterfall/**`、`tests/**/waterfall/**` 未触碰；全量末行无归属失败。
