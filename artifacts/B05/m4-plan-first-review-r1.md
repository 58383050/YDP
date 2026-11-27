M4_PLAN_FIRST_REVIEW: FAIL/3

# B05 M4 方案一审 r1（全量，只读）

审核对象：`artifacts/B05/m4-plan.md`（v1，37866 B，SHA-256 `8688af3aac0c58165f772942429a16f7207c073aef8b74343dbf277281cb11ac`）
义务判据：`D:/tmp/b05-m4-obligations.md`（19 seq＝690—707＋663，2921 B，SHA-256 `acf6ddf499fa2fa435888aaa952bed359c57a3dca1b0ad88035b43dba1d73653`）
判据＝项目最高要求五项（AGENTS.md 顶部原文）；审核方式＝逐条回义务原文与既有导出面核对，不以方案自洽为判据。
辅助核对：`artifacts/B05/m2-seq-table.md`（M2 25 行）、`artifacts/B05/fill.json`（105 键）、`artifacts/B05/plan-change-r2.md`／`plan-change-r3.md`、`artifacts/B05/fill-backfill-first-review-r1.md` §6.1/§6.2、`artifacts/B05/construction-plan.md` §9/§14.1、`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`、`src/server/platform/*`、`src/server/waterfall/*`、`src/web/waterfall/*`、`src/web/shell/*`。

结论：**FAIL／3 个阻断**（F-1 既有导出面契约不符；F-2 M2 交接的标签外链段无落点；F-3 `previewNotice` 无写入事件）。19 seq 均有落点，薄规格纪律、两行承接、状态登记表主体、新文件职责/零 extends 均成立；阻断集中在「与既有实现的接口契约」「M2 已明确移交 M4 的功能段」「状态持有者的写路径」三处。

---

## 1. 19 seq 落点核对（全量，逐条）

| seq | 义务主题（回 `b05-m4-obligations.md`） | 方案落点 | 判定 |
|---|---|---|---|
| 663 | F5 后滚动位置用旧版真实行为 | §1 G1；§5.4 关闭回位/F5 不变量；§6 行 663；§7.1 承接行 | 有落点（见 O-1 表述冲突） |
| 690 | 点击瀑布流图片在软件内打开大图预览 | §1 G1；§4.2 `WaterfallCard @click`；§5.4 `emits open`；§6 行 690 | 有落点 |
| 691 | 打开预览后后台取高清并在成功时替换 | §1 G2；§4.1 `hd.js`／`PreviewImage.vue`；§5.2；§6 行 691 | 有落点（远端能力见 O-12） |
| 692 | 上一张/下一张按当前排序筛选后的卡片顺序 | §1 G1；§3 行 6（`WF/VIEW items`）；§5.3 `buildSequence`；§6 行 692 | 有落点 |
| 693 | 有限容量自动淘汰，区别于长期封面缓存 | §1 G2；§2 缓存持有者；§5.2 `createPreviewCache`；§6 行 693 | 有落点 |
| 694 | 预览时允许预取下一张 | §1 G2；§5.2 `prefetch`；§6 行 694 | 有落点（预取入口见 O-2） |
| 695 | 排除 ugoira/动态 GIF/动态 WebP，静态 WebP 普通 | §1 G2；§5.2 `isAnimatable`；§6 行 695 | 有落点 |
| 696 | 卡片在资源管理器定位本地原文件 | §1 G3；§6 行 696（M2 已交付，本 M 回归） | 有落点 |
| 697 | 保留现有列数/布局控制方式，不新增第二套 | §1 G3；§3 行 8；§4.2 `prefs.js`/`SettingsDialog.vue`；§6 行 697 | 有落点（范围见 O-10） |
| 698 | 保留现有预览键鼠快捷操作，不新增按键 | §1 G1；§3 行 7；§5.3 `keyIntent`；§5.4 键鼠；§6 行 698 | 有落点（防抖/守卫见 O-9） |
| 699 | 预览页下载只下当前张，不自动跳下一张 | §1 G3；§5.3 `downloadRequest`；§5.4 下载；§6 行 699 | 有落点（执行段 @B06 已登记） |
| 700 | 关闭预览后保持现有返回位置/滚动恢复行为 | §1 G1；§5.4 关闭回位；§6 行 700 | 有落点（见 O-1） |
| 701 | 保持现有放大缩小交互 | §1 G1；§5.3 `scaleStyleOf`；§5.4 缩放；§6 行 701 | 有落点 |
| 702 | 高清优先使用本地已有完整原图 | §1 G2；§3 行 5；§5.2 候选顺序①；§6 行 702 | 有落点（单页 pageKey 见 O-15） |
| 703 | 缓存按既有容量/淘汰，不提供手动清理 | §1 G2；§5.1 无 clear/purge；§6 行 703 | 有落点 |
| 704 | 已完整取得的内容点击下载可复用 | §1 G2；§5.2 同一 `get`；§6 行 704；§7.1 执行段 @B06 | 有落点（共享接缝见 O-6） |
| 705 | 在途原图请求与正式下载复用同一请求 | §1 G2；§5.2 `inflight`；§6 行 705；§7.1 @B06 | 有落点（共享接缝见 O-6） |
| 706 | 关闭预览不终止已启动获取；下载共享并保存 | §1 G2；§5.2 无取消路径；§6 行 706；§7.1 @B06 | 有落点 |
| 707 | 预览打开时冻结上下张序列，下次用最新顺序 | §1 G1；§2 序列持有者；§5.4 序列冻结；§6 行 707 | 有落点 |

**结论：19/19 有落点，无漏 seq。** 阻断不在「缺 seq」，而在下节三处契约/移交段。

---

## 2. 阻断项（3）

### F-1｜§5.2 对既有导出面的调用契约与实现不符（3 处），B05-R2 与展示来源判定按字面施工不可成立

**位置**：`m4-plan.md` §5.2 L155、L160、L165—L167。

**事实（逐条对既有代码）**：

1. **`priority.pick('image')` 缺 `isValid` 实参。** `src/server/platform/priority.js:85` 的签名是 `function pick(dimension, isValid)`，循环内 `if (isValid(source)) return source`；方案 L165 写「展示来源行（`priority.pick('image')`）」，只传一参。按字面施工会在第一次 `pick` 时 `isValid is not a function`。同时，展示来源的「当前有效」谓词唯一权威是 `src/server/waterfall/sort-key.js:9 displaySourceOf(sources, pick)`（`status !== 'unavailable_confirmed'`）；若在 `hd.js` 自写谓词，就是第二套展示来源判定（违反最高要求 2/3/5）。
2. **`previewFacts.versions` 字段名与 `failure.js` 的入参契约不符。** 方案 L155 返回 `{ source, sourcePid, contentKey, pageKey, status }`（camelCase）；`src/server/platform/failure.js:12 samePage(a,b)` 读 `a.page_key` / `a.content_key`，`:58 previewFallbackPermitted(failedRow,candidateRow)` 直接调用 `samePage`。把 `versions` 行直接传入，`page_key`/`content_key` 恒 `undefined`，`samePage` 恒 false → 跨源回退永不许可，B05-R2（seq 598）的「主源临时失败＋同页他源 → 许可并改用他源」断言无法成立。
3. **`classifyOutcome` 对未知 outcome 抛错，不是「视为非临时」。** `src/server/platform/failure.js:19—33`：`if (outcome === 'source_confirmed_deleted') return 'permanent'; if (TEMPORARY.has(outcome) || /^http_5\d\d$/.test(outcome)) return 'temporary'; throw new Error('unknown_outcome:'+outcome)`。方案 L166 写「`classifyOutcome(outcome)==='temporary'`（未知 outcome 视为非临时）」——既有函数没有「返回非临时」分支，未知值会 500，不是「不回退」。

**违反**：最高要求 1（B05-R2 断言不可运行）、2（依赖接口不依赖实现；同一展示来源/故障分类不得复制）、3（同一规则不得出现第二套判定）。

**修法（三选一或组合，须在 §5.2 写死）**：
- 展示来源行：改为 `displaySourceOf(facts.sources, priority.pick)`（既有唯一实现），或 `priority.pick('image', (s) => sources.some(r => r.source===s && r.status!=='unavailable_confirmed'))`，并把该谓词回指 `sort-key.js:9`；不得在 `hd.js` 另写。
- `versions` 行：直接采用 `samePage` 所需形状（`page_key` / `content_key`，可同时保留 camelCase 供前端），或在 `hd.js` 调用点显式映射 `{ page_key: v.pageKey, content_key: v.contentKey, source: v.source }`；映射只许一处。
- 未知 outcome：`classifyOutcome` 调用包 `try/catch`，或先按 `TEMPORARY` 白名单判定，明确「`unknown_outcome` → 非临时、不回退、不 500」；不得改 `failure.js` 的既有语义（B02 已交付，只消费）。

### F-2｜M2 已明确移交 M4 的「详情标签外链／作品 ID 点击」无落点，且方案把标签定为「只读渲染」

**位置**：`m4-plan.md` §4.1 L89（`PreviewToolbar` 职责）、§4.2（无 `external-links.js` 增量）、§5.4 L224（标签不变量）、§6 L260（B05-R3 断言）。

**事实（回移交账，不靠方案自洽）**：

- `artifacts/B05/m2-seq-table.md` 行 2 缺段原文：「详情标签区的作品 ID 点击与标签点击外链实体；`tagHref` 已在 r2 按第 4 项删除（零生产消费者），随该区在 `@B05/M4` 重建，**并按冻结原件 `:9283`/`:9287` 区分 Y `/post?tags=` 与 D `/posts?tags=`**。」
- 同行 5：「文本标签跳转 → `@B05/M4`」；行 6：「详情标签外链 → `@B05/M4`」。
- `artifacts/B05/fill.json` 行 2/5/6 的 `status` 均为 `未实现`，`ev` 明写去向 `@B05/M4`。
- 义务原文 `G-CAND-02`（seq 2）：「保留图片详情中点击来源作品ID后直接打开该ID对应来源平台上的原作品详情页。」「保留图片详情中点击作品标签后直接打开该标签在相应来源站点的标签作品列表页面。」`G-CAND-06` 第 3 条再次保留该外链。冻结原件 `:9273—9290` 有 `toTagsPage`（Y `/post?tags=`、D `/posts?tags=`）、`toPidPage`、`toDetailPage`。

**方案缺口**：
- §4.1 `PreviewToolbar` 只写「原站链接」（单数），未写作品 ID 点击与标签点击；
- §5.4 L224 明写「标签（B05-R3）：`原文 [ 译文 ]` **只读渲染**」，与「点击标签打开原站标签列表」直接冲突；
- §6 L260 的 B05-R3 断言只有「详情标签区可见、`原文 [ 译文 ]`、原站链接可点」，没有「标签点击 → 对应站标签列表」「作品 ID 点击 → 原作品页」；
- §4.2 增量表没有 `src/web/waterfall/external-links.js`，而 `tagHref` 的唯一实现应落在该文件（与 `sourceWorkHref` 同处，`src/web/waterfall/external-links.js:13` 现只有 `sourceWorkHref`）。

**违反**：最高要求 1（M2 已判 `partial` 并明确指向 M4 的义务段无人承接）、3（同一外链规则不得出现第二处或空缺）、5（同一事实一处表示）。

**修法**：
- §4.2 增 `external-links.js` 一行：`tagHref(card, tag)`（Y `/post?tags=`、D `/posts?tags=`；P 按原件 `toTagsPage` 无分支则如实不渲染）＋作品 ID 链接复用 `sourceWorkHref`/`toPidPage` 语义；不得在 `PreviewToolbar` 内拼 URL。
- §4.1 `PreviewToolbar` 职责改为「标签区（原文＋译文＋标签外链）、作品 ID 链接、原站链接…」；§5.4 把「只读渲染」限定为「标签文本只读、点击外链不改筛选/不新增搜索」。
- §6 B05-R3 增两条断言：① 点击标签 → `window.open` 实参为对应站 `/post?tags=` 或 `/posts?tags=`；② 点击作品 ID → 原作品详情页；并注明「P 无标签列表页则如实不渲染，不猜 URL」。
- 若认为该段不属 M4，须在 §7.1 给出与 M2 表/`fill.json` 不同的裁定并说明由哪一批承接；不得留空。

### F-3｜`previewNotice` 登记为 `WaterfallPage` 持有，但事件契约没有写入路径，691/695「如实原因」断言不可达

**位置**：`m4-plan.md` §2 L50（`previewNotice` 持有者）、§5.4 L212—L215（事件契约）、§6 L234/L238（691/695 断言）。

**事实**：
- §2 L50：「预览提示文案（未接入 @B06 / 动画类排除 / 取图失败）｜`WaterfallPage.vue` 的 `previewNotice`（只由预览下载转调与取图失败回执写）」——持有者是 page，写者是「取图失败回执」。
- §5.4 L214—L215：`PreviewImage` 只有 `emits error(reason)`；`PreviewDialog` 只有 `emits close ; download(req)`；`PreviewDialog` 的 props 是 `cards/start/notice`（只读下传）。没有任何事件把 `PreviewImage` 的 `error` 或 `PreviewDialog` 的提示上抛到 `WaterfallPage`。
- 因此 `WaterfallPage.previewNotice` 没有可执行的写点；§6 行 691「无本地且上游失败：保持占位并给出如实原因」与行 695「动画类排除」的提示段不可达。

**违反**：最高要求 1（断言不可运行）、2（状态持有者必须有唯一写路径；不得留无写点的状态）、4（不得为不存在的写路径造判定）。

**修法（二选一）**：
- A：`PreviewDialog` 增 `emits notice(text|null)`，`PreviewImage error` → `PreviewDialog` 映射为「动画类排除／取图失败／未接入 @B06」→ page 写 `previewNotice`；§5.4 事件契约同步，§6 断言补「提示文本出现且关闭清空」。
- B：把提示持有者改为 `PreviewDialog` 内局部态，从 §2 删除 `WaterfallPage.previewNotice` 行；§5.4 删 page 的 `notice` prop；§6 断言改为 dialog 内文本。二选一，不得两处各持一份。

---

## 3. 观察项（不阻断；建议 r2 一并处理）

**O-1｜§5.4 滚动不变量自相矛盾（建议 r2 必改，否则按字面施工会破坏 651 或使 663 断言不可达）**
L220 写「关闭预览与页面重载都**不调用** `scrollTo`／`scrollIntoView`」，同句又写「F5 的位置恢复与 651 共用既有锚点路径」。既有 651 路径 `src/web/waterfall/WaterfallPage.vue:150` 实际调用 `el.scrollIntoView({block:'center'})`；§6 行 663 的「重载后位置与 651 锚点一致」也依赖它。建议改为：「关闭预览不新增任何滚动调用；F5 沿用 651 既有 `scrollIntoView`，仅禁止新增 `history.scrollRestoration`/`beforeunload` 写入」。

**O-2｜`POST /api/preview/prefetch` 是新增公开面，属原件未写的取舍，未入 §9 `[选择]`**
694 只说「允许预取下一张」，未规定「服务端 POST 预取」还是「客户端 GET 预热/`<link rel=prefetch>`」。建议补标：取舍＝服务端登记同一 `get`（不等结果、不改变当前预览）；替代＝客户端直接 GET HD（会多传字节）／`<link rel=prefetch>`（浏览器缓存不可控）；理由＝复用同一 `inflight`/`entries`，不建第二队列。

**O-3｜§9 `[选择]` 表缺「替代方案」列**
现表列为「#／事项／取舍／理由／不违反 2—5 的自证」，P1—P12 多数只在理由里隐含被否方案。按标注制「理由＋替代方案」建议逐项补一列（如 P3 落表/落盘、P4 写 `store.js`、P8 瀑布流右下角控件、P10 直接接执行链）。

**O-4｜§4.2 标题「增量（14 个）」与实际 16 行不符，`domain.js` 重复列**
`domain.js` 已在 §4.1「新建（8 个）」列出，§4.2 又列一行「见 §4.1（新建，此处仅列装配下沉对 routes.js 的影响）」。建议 §4.2 改为 15 个增量并删重复行，或把该行改为「§4.1 新建项的装配影响」注记。

**O-5｜`readBytes` 的提供方未登记**
§5.2 L160 `createHdFetcher({ …, readBytes, … })`；§3 行 5 只列 `listFiles`／`libraryRoot()`，没有本地文件字节读取的提供方与构造点。建议在 §3/§4.2 补一行：组合根注入 `fs.promises.readFile`（或 `library` 域新增只读读面），`hd.js` 不另起第二处文件读取。

**O-6｜`createHdFetcher`／`createPreviewCache` 的构造点未登记**
§4.1 把 `preview/routes.js` 限定为「只做参数校验与响应写」，§4.2 `http/routes.js` 只写构造 `domain`/`reveal`；缓存与 hd 由谁构造、是否单实例未写。若在 `createPreviewRoutes` 内按请求新建，693/704/705/706 全部失效。建议明确「`http/routes.js` 构造一次，实例交给 `createPreviewRoutes`；B06 经同一组合根取该实例（§14.1 已登记）」——同时闭合 704/705 的 B06 共享读面。

**O-7｜`WaterfallPage.vue` 当前 17265 B，本 M 增量后距 20 KB 仅约 2.7 KB**
§8 L312 风险表只列 `main.js`/`http/routes.js`，未列 `WaterfallPage.vue`。薄规格不写字节预算，但建议给按功能拆的边界（如 `previewNotice`/下载回执移入 `PreviewDialog` 或 `preview-host.js`），避免施工期超限再事后拆（违反「方案阶段预拆」）。

**O-8｜与 M2/M3 既有实现的「只认导出面」未逐项声明**
方案提到 `preview-model`（保留 `rotationOf/rotate90`）、`artist-panel/stream`（不新增事件，§4.3）、`store.js`（零改动），但未逐项写「只认导出面」；`CardActions` 完全未点名。建议 §4.3 补一行：`preview-model` 只经 `rotationOf/rotate90`（`state.angles` 不导出、不得深引用）；`CardActions` 只经既有事件/导出；`panel-stream` 不新增 EventSource/事件；`store.js` 零改动。

**O-9｜698 的原件键盘防抖与 `isTriggerEvent` 守卫未写**
原件 `:9535—9555`：`onWheel` 与 `onKeyup` 均为 `debounce(...,500,true)`；`isTriggerEvent`（`:9526—9533`）在「放大态且 `imgScaleState !== 'FitToPage'`」「导出标签弹窗打开」时禁止翻页。方案只写滚轮 500 ms 防抖，未写键盘防抖与放大态守卫。建议在 `keyIntent`/滚轮分派契约中补，避免长按或放大态翻页与原件不一致。

**O-10｜697 的「布局控制方式」范围未表态**
原件设置面还含 `masonryLayout`、`isFitScreen`（默认 true，自动档用 fit 表）、`autoWaterfall`；方案只落「列数」单选（P8）。M2 `layout-model.js:10—12` 已登记「两表取非 fit 表为默认」的 `[选择]`，但 M4 方案未引用该裁定。建议 P8 明确「本 M 只落列数控件；布局模式沿用 M2 单布局/非 fit 表裁定」，避免 697 的「保留现有控制方式」被读成缺段。

**O-11｜1040 的「移动端浮动标签条」未点名**
`fill.json` 行 1040 的 `ev` 明写缺「移动端浮动标签条（原件 GENERAL G13 `:8809`/`:9282`）→ `@B05/M4 PreviewToolbar`」（`m2-seq-table.md` 行 1040 同指详情标签区）；方案 §4.1 只写「标签区」，§4.3 类名清单缺 `.img-detail-tags`/`detailButtonsBottom`。建议补一行落点与断言（或登记不做依据）。

**O-12｜691 远端高清取图依赖「适配器单作品重查」能力**
§8 已登记 `evidence/hd-url-probe.md` 与「不支持则如实降级」；但 691 的远端义务不能以「降级」代替。建议 M4 出口前给出 Y/D/P 实测结论（URL 可取/不可取、403 处理），并把「远端 HD 成功替换」与「本地原图替换」分成两条断言，避免本地优先通过就宣称 691 完成。

**O-13｜`SettingsDialog` 列数控件的保存路径未写**
现有 `SettingsDialog.vue:93—102` 只有「保存键位」调用 `saveBindings`；新增列数控件是复用同一按钮还是即时 PUT 既有 `/api/ui-prefs/waterfall_columns`，方案未写。建议 §4.2 明确「列数即时 PUT（或独立保存按钮），不与键位保存耦合」。

**O-14｜`GET /api/preview/hd` 未声明 `raw: true`**
`src/server/http.js:118—120` 只有 `route.raw` 为真时由 handler 自写响应，否则 `sendJson` 会把 `Uint8Array` 当 JSON 序列化。§5.1 写了「200 原始字节」但未写 `raw: true`/`writeHead`/`end`；建议在契约中补，避免施工时误走 JSON。

**O-15｜单页卡的 `pageKey` 归一未写**
§5.1 写 `pageKey=p0|…|single-缺省`，§5.3 `hdUrlOf` 写 `?pageKey=<pageKey|空>`；`previewFacts(workId, pageKey=null)` 若收到空串 `''`，`matchLocalFile` 的 `pageIndex=Number(undefined)=NaN`，`parsed.page !== NaN` 恒真 → 单页卡匹配不到本地文件，702 单页卡断言会红。建议统一「单页卡省略 `pageKey` 查询；服务端 `pageKey===''` 归一为 `null`」。

**O-16｜`linkHref` 单值 prop 无法承载「作品 ID＋多个标签」链接**
§5.4 `PreviewToolbar props card, translated, linkHref, …` 只有一个 href；F-2 修法需改为 `links` 或 `emit tag-click(tag)` / `emit work-id-click`，避免把多个外链塞进一个 prop（同一事实多处表示）。

**O-17｜`isAnimatable` 对本地文件无 `contentType` 时的判定未写**
本地文件经 `readBytes` 只有字节；方案签名 `{url, contentType, bytes}`，但未写「本地文件按字节嗅探，contentType 仅用于远端响应头」。建议补一句，避免施工时对本地文件返回 `false` 或依赖扩展名（695 明确静态 WebP 与动态 WebP 必须区分）。

**O-18｜700 与 Vuetify `VDialog` 的滚动锁未声明**
§5.4 要求关闭后 `scrollY` 前后相等，但未写 `VDialog` 的 `scrollable`/`persistent`/`hide-overlay` 与 body overflow 恢复策略。e2e 断言已能兜底；建议施工时以断言为准，不在方案层预置结论。

**O-19｜663 的采样点未写**
§6 行 663 断言「重载后位置与 651 锚点一致」，但未写「重载前记录 `scrollY`/锚点卡位置、重载后比较」的采样点与容差；建议施工时补，避免 e2e 只断言 `scrollRestoration==='auto'` 而不验证位置。

**O-20｜`tag-cn.js` 的「纯查表」措辞**
`translate(tag)` 读模块内 `Vue.observable` 状态，不是严格纯函数；方案写「纯查表」可接受，建议改为「无副作用查表（读模块内只读映射）」，避免与「纯函数」定义混淆。

**O-21｜证据锚路径用缩写**
§6 多处写 `T/E/waterfall.spec.js`，实际文件是 `tests/e2e/waterfall/waterfall.spec.js`；建议施工时落全路径，避免新建同名文件或把 663 断言放到错误目录。

---

## 4. 九项核对清单逐项

| # | 核对项 | 结果 | 依据 |
|---:|---|---|---|
| 1 | 19 条 seq 逐条有落点，无漏 seq | **通过** | §1 表 19/19；无漏 seq。阻断 F-2 是 M2 移交段，不在 19 seq 内，但属本 M 已声明的交接范围 |
| 2 | 薄规格纪律：无逐文件字节预算、无逐测试文件清单 | **通过** | 方案无逐文件字节预算表；§6 为逐 seq 证据锚（与 M3 薄规格同式），不是逐测试文件清单；§8 的 17579 B 是现状风险注记，非预算表 |
| 3 | 依赖顺序表：本 M 消费的数据/服务逐项有提供方与所在 M | **部分** | F-1（`pick`/`failure` 契约）；O-5（`readBytes` 无提供方）；O-6（cache/hd 构造点未登记）。0a/0b 排在最前、1—5 已交付、6—9 输入、10 @B06，顺序本身无倒置 |
| 4 | 状态持有者登记表：HD 缓存、预取队列等逐项登记（持有者＋失效路径） | **部分** | 缓存/inflight/预取/序列/索引/缩放/角度/标签映射/列数/提示均已登记；但 F-3 的 `previewNotice` 无写入事件，登记不闭合；O-6 缓存实例的构造/单例未登记 |
| 5 | §7.1 承接两行：seq 128→@B08、seq 663→本 M | **通过** | L280—L281 两行均在；663 主落点仍计 M1、不重复计入 18 条，与回填一审 r1 §6.1 一致 |
| 6 | 变更单移入项：`tag-cn.js`＋端点、B05-R3 标签展示面、REQ-D019-4 角度附着逐项有落点；122-b 不复活 | **部分** | `tag-cn.js`＋端点（§4.1/§4.2/§5.1）、D019-4（§2/§5.3/§6）有落点；B05-R3 展示面有落点但 **F-2** 缺标签外链/作品 ID 点击；122-b 全文 0 命中，未复活 |
| 7 | `[选择]` 标注制：原件未写的决定须标 `[选择]`＋理由＋替代方案 | **部分** | P1—P12 已标且有理据；O-2 预取入口未标；O-3 表缺「替代方案」列。无「未标且改变业务规则」的越权项 |
| 8 | 新文件零 `extends`、≤20000 B 预拆（每文件一句话职责） | **通过（新文件）** | §4.1 8 个新文件均有一句话职责；无 `extends`；§10 声明「零 extends」。O-7 是既有 `WaterfallPage.vue` 的余量风险，不属新文件 |
| 9 | 不重述规则原文；与 M2/M3 既有实现（preview-model、CardActions、panel-stream、store.js）声明「只认导出面」 | **部分** | 方案以 seq 编号回指义务表，未大段重述；但 O-8 未逐项声明「只认导出面」，`CardActions` 未点名 |

---

## 5. 五项表态（对方案 v1）

| 项 | 表态 | 依据 |
|---|---|---|
| 1. 功能完整 | **不成立（F-2、F-3）** | 19 seq 有落点，但 M2 明确移交 M4 的标签外链/作品 ID 点击无落点（F-2）；691/695 的失败/排除提示无写入路径（F-3）；B05-R2 因 F-1 不可运行 |
| 2. 模块化 | **部分成立** | 新域单向链、零 extends、状态表主体、单文件职责均成立；但 F-1 的既有导出面契约不符、O-6 缓存单例/构造点未登记、F-3 状态无写路径，尚不满足「依赖接口不依赖实现」与「状态纪律」 |
| 3. 禁止补丁套补丁 | **部分成立** | 单一实现点列得清楚（HD/CACHE/PVM/TAGCN/REPO/reveal/downloadRequest）；但 F-1 会在 `hd.js` 造第二套展示来源/故障判定，F-2 的标签外链若在 `PreviewToolbar` 内拼 URL 会造第二套 URL 构造 |
| 4. 禁止给不存在的东西加判定 | **部分成立** | 不建 hd-cache/缓存表/清理入口、预取复用同一 `get`、URL 解析为空即失败，方向正确；但 F-3 的 `previewNotice` 是无写点的状态，F-1(c) 对 `classifyOutcome` 的「未知视为非临时」是给不存在的分支写判定 |
| 5. 必须留下良好的修改空间 | **部分成立** | 容量/TTL 单点、缩放单点、键位单点、store 零改动，方向正确；O-7 的 `WaterfallPage` 余量、O-8 的导出面声明、O-6 的缓存构造点会在施工期牵动多处 |

---

## 6. 结论与重审范围

**M4_PLAN_FIRST_REVIEW: FAIL/3。**

- 阻断：F-1（§5.2 三处既有导出面契约不符，B05-R2/展示来源按字面不可成立）、F-2（M2 表行 2/5/6 与 `fill.json` 明确移交 M4 的标签外链/作品 ID 点击无落点，且 §5.4 写「只读渲染」）、F-3（`previewNotice` 无写入事件，691/695 提示断言不可达）。
- 观察：O-1—O-21（其中 O-1 的滚动不变量冲突、O-6 的缓存单例、O-7 的 `WaterfallPage` 余量建议 r2 一并处理；其余可按施工期核）。
- 已成立：19/19 seq 有落点；薄规格无字节预算/无逐测试文件清单；§7.1 两行承接齐全；122-b 未复活；新文件一句话职责/零 extends；状态表主体与依赖顺序无倒置。
- 本报告只读审核，未修改 `m4-plan.md` 与任何代码。r2 修订后按 §5 链型进入一审增量；F-1/F-2/F-3 的修法须逐条自证不违反第 2—5 项，并在 §11 修订史登记。
