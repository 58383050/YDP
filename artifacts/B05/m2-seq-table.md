# B05 M2 seq 判定表（25 行，逐行终态随第二段统一执行；本表只登记本 M 交付证据与覆盖判定）

判据＝项目最高要求五项；义务原文＝`D:/tmp/b05-m2-obligations.md`（机检生成，25/25 对齐）。
**本表按二审 `m2-second-review-r1.md` §2 重写**（r2 整改 M2S-01）：判定只回答「本行义务段现在是否有生产调用链＋可运行证据」，
二审列出的正向保留段（标签展示/标签外链/预览导航/DPY/定位）逐条写入缺段与去向，不再用负向枚举冒充整行完成。
本轮修好 24/36/38/42 的当前行为反例（M2S-04 定位页级身份、M2S-03 窗口按实际偏移），判定随证据改写。

判定口径：`in`＝本行义务段有生产调用链＋可运行证据；`partial`＝有明确义务段缺实体（写缺哪段＋去向）；
`不符`＝当前已接线行为存在反例（本轮为 0）。去向按方案 §9 里程碑分工：`@B05/M3｜M4｜M5`、`@B06`。

| seq | 实现位置（文件:行＋符号） | 可运行证据 | 判定 | 缺段与去向 |
|---|---|---|---|---|
| 2 | `src/web/waterfall/external-links.js:13` `sourceWorkHref`、`:19` `openSourceWork`（打开动作唯一本体）；`WaterfallCard.vue:50` `openExternal`；`CardActions.vue:8-13`（hover 打开）；`CardContextMenu.vue:15`（页面级单菜单 `data-testid="ctx-open-external"`，坐标开合）；`src/server/waterfall/view.js:25`（displaySource 随卡片出料） | `T/U/external-links.test.js::'2 来源作品页直达'`；`T/E/waterfall/waterfall.spec.js::'2 无新增搜索模块'`（window.open 实录＝`['https://yande.re/post/show/100','_blank','noopener']`；右键前菜单容器 0、右键后出现在点击坐标（阈值 24px）、项点击后关闭、Esc 关闭） | partial | 缺段：详情标签区（`WW/PVTB`）的作品 ID 点击与标签点击外链实体；`tagHref` 已在 r2 按第 4 项删除（零生产消费者），随该区在 `@B05/M4` 重建，**并按冻结原件 `:9283`/`:9287` 区分 Y `/post?tags=` 与 D `/posts?tags=`**。 |
| 5 | 负向枚举（`waterfall.spec.js` 三面扫描 `scanPage`/`countMatches`） | `T/E/waterfall/waterfall.spec.js::'5 无多图URL导出'`（0 命中） | partial | 缺段：G-CAND-05 明示保留的**单图下载**执行链 → `@B06`（§10.4）；义务表「外链保留随 seq 2」的标签外链 → `@B05/M4`。负向枚举只证「无多图 URL 导出」，不等于整行完成。 |
| 6 | 负向枚举 ＋ 黑名单复制入口 `BlacklistModal.vue:34`（复制名单） | `T/E/waterfall/waterfall.spec.js::'6 无标签文本导出'`（0 命中＋模态内「复制名单」在位）；`T/E/waterfall/blacklist.spec.js::'4 黑名单UI段…'` | partial | 缺段：G-CAND-06 明示保留的**标签展示**与**详情标签外链**在本 M 无实体（`tag-display.spec.js::'41 保留原文'` 为缺席反证）→ `@B05/M4` PreviewToolbar。 |
| 14 | 负向枚举 | `T/E/waterfall/waterfall.spec.js::'14 无收藏星标'`（页面/`data-testid`/可交互构件三面 0 命中） | in | — |
| 15 | 负向枚举 | `T/E/waterfall/waterfall.spec.js::'15 无随机入口'`（0 命中；未把禁止范围扩到内部算法） | in | — |
| 17 | 负向枚举；跨度按实际分辨率 `layout-model.js:29` `rowSpanOf` | `T/E/waterfall/waterfall.spec.js::'17 无构图筛选'`（0 命中）；`T/U/layout-model.test.js::'656 固有比例跨度'`；`T/E/waterfall/waterfall.spec.js::'B05-R5 …'`（竖图跨度 > 横图跨度实测） | in | — |
| 18 | 负向枚举；发布时间排序生产链 `src/server/waterfall/sort-key.js` `compareWorks`（M1，`view.js:7` 消费） | `T/E/waterfall/waterfall.spec.js::'18 无时间区间筛选'`（0 命中＋页首＝最早 postedAt 序）；`T/U/sort-key.test.js::'667 全局旧到新PYD稳定ID'`（同 seq 667 断言，用例名为 M1 落名） | in | — |
| 19 | 负向枚举 | `T/E/waterfall/waterfall.spec.js::'19 无格式筛选'`（0 命中） | in | — |
| 20 | 负向枚举 | `T/E/waterfall/waterfall.spec.js::'20 无大小筛选'`（0 命中） | in | — |
| 21 | 负向枚举；比例跨度链同上 | `T/E/waterfall/waterfall.spec.js::'21 无分辨率筛选'`（0 命中） | in | — |
| 22 | 负向枚举；排序未被替换 | `T/E/waterfall/waterfall.spec.js::'22 无评分筛选'`（0 命中） | in | — |
| 24 | 卡片动作位 `CardActions.vue:14`（card-reveal）→ `WaterfallPage.vue:215` `reveal(card)`（带 `pageKey`）→ `routes.js:97-104`（POST /api/waterfall/reveal）→ `view.js:60` `locateRevealTarget(workId, pageKey)` → `repository.js:103` `revealTarget`（按页匹配该页自己的文件，不回退首个有文件者）→ `reveal.js:12` `revealByRelPath`（M1 本体） | `T/E/waterfall/paging.spec.js::'24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）'`（两页各有独立文件的 fixture；p1→`100 p1 artistA.png`、p0→`100 p0 artistA.png`，spawn 实参原文）；`T/E/waterfall/waterfall.spec.js::'24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）'`；`T/I/routes.test.js::'696 资源管理器定位'` | in | —（二审「p1 定位到 p0」反例已修：页级身份随请求下发、仓库按该页匹配，不以「首个有文件」回退） |
| 25 | 负向枚举 | `T/E/waterfall/waterfall.spec.js::'25 无EXIF模块'`（0 命中） | in | —（本行不被当作预览本体已验收） |
| 32 | 负向枚举 ＋ hover 外链保留 | `T/E/waterfall/waterfall.spec.js::'32 无来源URL复制'`（0 命中＋hover「打开」在位） | in | — |
| 36 | 负向枚举 ＋ 定位保留（同 24 接线，页级正确） | `T/E/waterfall/waterfall.spec.js::'36 无外部程序打开'`（0 命中＋card-reveal 在位）；定位页级证据同上行 | partial | 缺段：G-CAND-36 明示保留的**内置预览**实体（预览本体 690—707）→ `@B05/M4`，届时由 preview spec 覆盖。定位段已修好，故不再计 `不符`。 |
| 38 | 路径复制入口缺席；GM-114 定位保留（同 24 接线） | `T/E/waterfall/waterfall.spec.js::'38 无路径复制'`（0 命中）；定位页级证据同 24 行 | in | —（二审「GM-114 定位有页级反例」已修，见 M2S-04） |
| 41 | 数据 `src/server/tag-cn.json`（388749 B，登记 `sources/SOURCE_RECORD.json:114` §tag_cn_dictionary）＋旧行为复现 `artifacts/B05/evidence/old-translation-repro.md` | `T/E/waterfall/tag-display.spec.js::'41 保留原文'`（页面无 `[ 译 ]` 形态／无标签展示位／卡内无标签文本）；数据文件与来源登记为落盘证据 | partial | 缺段：① 译文**展示消费**（详情标签区真实渲染位 `WW/PVTB:tagChips`）→ `@B05/M4`；② 四态（真实标签/成功/失败/选文不跳变）的**浏览器级**验收随同一消费端；`loadTagCN`/`tagTextOf`/`tagTextsOf` 已按第 4 项删除（M2S-08），随该区重建；**端点 `GET /api/waterfall/tag-cn` 亦于整改 r3 删除（零生产消费者，M2S2-02），与 `tag-cn.js` 同批随 M4 重建**。**分工差异已由方案变更 r2 裁定（`artifacts/B05/plan-change-r2.md`，一审 PASS/0：B05-R3 展示面与译文四态归 M4；M2 交数据文件＋来源登记＋旧行为复现＋缺席反证），非本表自称延期。** |
| 42 | 负向枚举；虚拟瀑布流 `WaterfallMasonry.vue:72` `spaces()`/`:75` `layout()` → `layout-model.js:41` `placeColumns`、`:59` `visibleFlags`（按列内实际累计偏移与视口求交，占位元素保持滚动高度） | `T/E/waterfall/waterfall.spec.js::'42 无低资源模式'`（0 命中）；`T/U/layout-model.test.js::'664 可见窗口'`（手写列内几何：跨屏长图在视口内必渲染、与视口无交集的卡不渲染、最短列放置）；`T/E/waterfall/paging.spec.js::'664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0'`（800x16000 长图，滚到 2500，容器跨越视口且卡内元素存在、尺寸>0） | in | —（二审「平均跨度窗口删掉可见卡」已修：改为各卡实际 top/bottom 与滚动窗口求交，不新增低资源开关、不做全量退化旁路） |
| 43 | 负向枚举（预览缺席族） | `T/E/waterfall/preview.spec.js::'43 无独立多页模式'`（0 命中＋封面点击无浏览面） | partial | 缺段：G-CAND-48 明示保留的**按当前瀑布流顺序的预览导航**（seq 692）→ `@B05/M4`。 |
| 47 | 负向枚举；锚点写入 `WaterfallPage.vue:138` `writeAnchor` | `T/E/waterfall/waterfall.spec.js::'47 无最近浏览历史'`（0 命中）；`T/I/prefs-restart.test.js::'651 位置锚点'`（M1） | partial | 缺段：关闭预览后的**滚动恢复**（seq 700）→ `@B05/M4`；F5 段（seq 663）→ `@B05/M3`；DPY 保留（751—761）→ `@B05/M5`。 |
| 48 | 负向枚举（预览缺席族） | `T/E/waterfall/preview.spec.js::'48 无自动轮播'`（静置 1.2s 无轮播/翻页面＋词面 0 命中） | partial | 缺段：G-CAND-53 明示保留的**手动前后导航**（seq 692）→ `@B05/M4`。 |
| 51 | 负向枚举 ＋ ui-prefs 白名单外键拒绝（`task-routes.js:23` checkKey） | `T/E/waterfall/tag-display.spec.js::'51 无纠错词典'`（词面 0 命中＋PUT 未知键 404 `pref_not_found`） | partial | 缺段：本行要求「中文辅助翻译仍必须实际可用」＝标签翻译的 UI 消费 → 随 41 行 `@B05/M4`。仅源码/词典存在在原件中已明确不得充作验收。 |
| 57 | 负向枚举（预览缺席族） | `T/E/waterfall/preview.spec.js::'57 无图像复制'`（0 命中） | partial | 缺段：G-CAND-62 明示保留的 GM-035/036 **预览/高清替换** → `@B05/M4`；定位段随 24 行已修。 |
| 75 | 甲：负向枚举（重启不恢复预览）；乙：锚点生产链 `WaterfallPage.vue:138` → PUT /api/ui-prefs/waterfall_anchor（M1 端点）＋服务端按锚点归属页出画面（M1 view） | `T/E/waterfall/preview.spec.js::'75 重启不恢复未关闭预览'`（重载无预览面＋anchor 实值＝页首作品）；`T/I/prefs-restart.test.js::'651 位置锚点'`（M1） | partial | 缺段：「重启不恢复未关闭预览」的本体（关闭回写链 `WW/PVM:restoreOnStartup`）→ `@B05/M4` seq 700；F5/相关位置段 → `@B05/M3` seq 663。未打开过预览的重载只能证负向。 |
| 1040 | 跟随 2/6 行 ＋ B05-R3 展示面：M2 不新增卡片标签区 | `T/E/waterfall/tag-display.spec.js::'1040 标签展示位'`（标签数据在 `items[].tags`；`.img_detail_tag`/`tag_type_*`/`card-tag*` 0 命中；卡内 HTML 无标签内容） | partial | 缺段：旧版**已有的详情标签区**尚未还原（GENERAL G13；冻结原件 `:8809`、`:9282`）→ `@B05/M4` PreviewToolbar。「全页面标签构件=0」只证「不在卡片新增标签区」，不等于「旧版哪里显示就继续哪里显示」。 |

**合计：in=13 / partial=12 / 不符=0 / out=0；共 25 行、25 个唯一 seq。**
（二审 §2 原判为 10/11/0/4；本轮修好 24、38、42 三行当前反例 → `in`，36 行定位段修好后仍缺内置预览 → `partial`。判据不是「partial 清零」，而是「判定与缺段与原件义务一致」。）

## 非 25 行内、本 M 交付面

**REQ-D019-1（断言 7 前半，方案 §10.3 归 M2）**：`preview-model.js:16` `rotationOf(card)` / `:21` `rotate90(card)`（键＝`waterfall-model.js:42` `cardInstanceKey`＝workId＋pageKey，单一 angles 状态）＋ `CardActions.vue:59-63`（`rotateColor` 自适应前景）、`:26-28`（冻结原件 `:2469` mdiRotateRight 内联 svg）＋ `WaterfallCard.vue:40-43` coverStyle transform。
证据：`T/E/waterfall/rotate-download.spec.js::'REQ-D019-1 断言7：卡片旋转按钮实时 +90°，只改显示不写盘'`、`::'REQ-D019-1 断言7：旋转按钮为原件同形图标＋亮底取深色前景（暗底分支见单测；M2 无真实图像明暗输入）'`、`::'REQ-D019-1 多页：p0 旋转后 p0 为 90°、p1 仍 0°（角度按卡片身份）'`；`T/U/waterfall-model.test.js::'REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）'`（两分支实值）。
断言 7 后半（角度持久）/断言 8（下载时角度附着）随 `@B06`。**自适应取值说明**：M2 封面是占位色块（无真实图像明暗事实），机制按封面底色亮度分支（亮底 `actionButtonText`／暗底 `maskTextColor`，均为既有原件取值）；真实图像明度输入随封面本体 `@B06` 接入，本表不把它记成已验收的「按图像明暗」。

**M1 欠账次落点（seq 4 黑名单 UI 段）**：`BlacklistModal.vue`（reload/put/persist/add/remove/copy/importClipboard；条目＝冻结原件 `:8810` 同类构件 `v-chip label small outlined close`）＋ `ViewFilterControl.vue` 入口 ＋ `prefs.js:49`（导入原文字符串 PUT → `importBlacklist` 唯一规范化）。导出格式唯一实现＝模态复制按钮（服务端同名实现已按第 3/5 项删除）。
证据：`T/E/waterfall/blacklist.spec.js::'4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动'`（含 chip 计算样式：`border-width 1px solid`、背景 `rgba(0,0,0,0)` 非 `#eaf1fb`、close 可点）。
