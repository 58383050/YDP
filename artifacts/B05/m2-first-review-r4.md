FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审 增量（判整改 r2 对二审 12 条的闭合）

判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。本轮只判二审 `m2-second-review-r1.md` 的 `M2S-01…12` 在整改 r2／r2b 后的闭合、I1 改动完备性、I2 红→绿、I3 消费端反证、本轮引入的新问题；上轮观察项（O-01…O-19、M2R2-01…03）不因未改而重复阻断。

## §0 落点说明（文件名冲突，先声明再落盘）

派单要求落 `artifacts/B05/m2-first-review-r3.md`。该路径**已被另一轮占用**：

```
-rw-r--r--  39429  2026-11-16 01:40:50  artifacts/B05/m2-first-review-r3.md
首行：# B05 施工 M2 · 一审 r3（全量——增量 PASS 后的补全量轮）
末行：FIRST_REVIEW: FAIL/11        判定对象：d4cbf3af…021b（整改 r2 之前的树）
```

按 `AGENTS.md` §4.6「证据只增不改」与派单「不改审核报告」，本席**不覆盖**该文件；本轮落 `m2-first-review-r4.md`（按时间序为本批第 4 份一审）。若主控确需本轮落在 r3 路径，请自行改名或裁定，本席不做破坏性写入。

---

## §1 增量资格、候选指纹与改动面

**增量资格（I4）成立**：上一轮增量 r2（`m2-first-review-r2.md`，PASS/0）有基线在盘；本轮改动层＝内容层（18 个产品文件＋11 个测试文件＋2 个删除＋记录层），改动可枚举、可逐文件核；上一轮已判的 7 条（M2F-01…06＋O-09）不重开，只核本轮是否把它们改坏。

**候选指纹（实跑，非引用）**

```
$ node D:/tmp/b05-fp.cjs
FILE=397 BYTES=26286
SHA=6016dd1ff3a16b2d56beca143ba641362ec591c03ef0fcb55d5421cb19c55de8
```

与派单基线 `6016dd1f…5de8` 逐字一致。与 r2 收工 `db42c13b…38d4` 的差异**只来自 r2b**：`tests/e2e/waterfall/tag-display.spec.js` 前 7 行注释改写（`m2-fix-r2b.md` §1；文件数 397、清单字节 26286 均不变，`m2-fix-r2b-check.txt` §3 已记录）。

**改动面枚举（`git diff` 对 B05 不可用，用今日 mtime＋逐文件内容核）**

`src/web/waterfall/` 与 `tests/e2e/waterfall/` 相对 HEAD 是未跟踪新增目录，`git diff --stat` 对它们不产生行数；故本轮 delta 以「`2026-11-16 00:00` 后 mtime」枚举，结果恰好 29 个在册文件＋2 个删除，与 `m2-fix-r2.md` §变更文件清单、`m2-fix-r2b.md` §1 一一对上：

| 组 | 文件 | 对应整改项 |
|---|---|---|
| 源码 18 | `shell/theme.js`、`shell/tokens.json`、`CardActions.vue`、`CardContextMenu.vue`、`WaterfallCard.vue`、`WaterfallMasonry.vue`、`WaterfallPage.vue`、`BlacklistModal.vue`、`layout-model.js`、`waterfall-model.js`、`preview-model.js`、`external-links.js`、`server/waterfall/snapshot.js`、`routes.js`、`view.js`、`repository.js`、`prefs.js`、`filter.js` | M2S-02/03/04/05/06/07/09/10/11/12 |
| 测试 11 | `unit/waterfall/layout-model.test.js`、`waterfall-model.test.js`（新建）、`external-links.test.js`、`filter.test.js`、`integration/waterfall/routes.test.js`、`prefs-restart.test.js`、`e2e/fixtures/waterfall-env.js`、`e2e/waterfall/waterfall.spec.js`、`rotate-download.spec.js`、`blacklist.spec.js`、`tag-display.spec.js`（仅注释，r2b） | 同上 |
| 删除 2 | `src/web/waterfall/tag-cn.js`、`tests/unit/waterfall/tag-cn.test.js` | M2S-08 |
| 记录层 | `m2-seq-table.md`、`m2-report.md`、`m2-fix-r2.md`、`m2-fix-r2b.md`、`construction-plan.md`（plan-change-r2＋r2b 标注）、`evidence/m2-fix-r2-*.txt` | M2S-01/08 |

**清单外 0 个**代码/测试文件改动；`artifacts/B05/fill.json`、`artifacts/B05/rule-table.md`、`ledger/**`、`sources/frozen/**` 今日 mtime 未变（fill.json 停在 2026-11-15 22:06，rule-table.md 同）。

---

## §2 十二条逐条闭合

| 项 | 结论 | 我核到的位置（自己打开看到的） | 我的实测（命令＋输出） | 说明 |
|---|---|---|---|---|
| **M2S-01** 判定面 21/4→13/12/0 | **已闭合** | `m2-seq-table.md:13-37` 25 行、`:39` 合计；`m2-report.md:58-60` §6 | `awk` 统计：**25 行＝13 in／12 partial**；seq 集合 `2 5 6 14 15 17 18 19 20 21 22 24 25 32 36 38 41 42 43 47 48 51 57 75 1040` 与义务表 `EXPECTED=25` 逐项相同；报告 §6 同为 13/12/0 | 24/38/42 由 `不符`→`in` 是**本轮真修好**（下行各自实测）；36 修好定位段后仍缺内置预览→`partial`；`plan-change-r2` 是**收紧**（M4 出口新增四态 e2e），不是放宽。陈旧引用见 M2R3-01/02 |
| **M2S-02** 菜单真实开合 | **已闭合** | `shell/theme.js:9` 显式 import、`:13` 注册；`CardContextMenu.vue:6` `v-model`、`:7-8` `position-x/y`、`:66` `reopen`、`:54` Esc、`:77` `onToggle`；`WaterfallPage.vue:38` 单一宿主、`:67` `ctx` | 模板使用集与注册集**完全相等**（`grep -h "<v-"` → 9 种：v-app/v-app-bar/v-main/v-btn/v-menu/v-list/v-list-item/v-list-item-title/v-chip）；`grep v-menu src/web` → 仅 `CardContextMenu.vue:5` 一处。仓外探针（`D:/tmp/r3-menu-probe.mjs`，真 Chrome＋真夹具）：`beforeCount=0` → 右键 A `{count:1,visible:true,box:{108,136}}` → **菜单未关时右键 B** `{count:1,box:{492,116}}`（跟随新坐标、未消失）→ Esc `0` → 同卡两次不同位置 `{48,96}→{228,316}` | e2e `waterfall.spec.js:69-92` 先断言**右键前 `.v-menu__content` count=0**（不是只断言之后可见），再断言坐标阈值、项文案、选中关闭、Esc 关闭；无第二条菜单实例、无 CSS display 假装开合 |
| **M2S-03** 窗口按列内实际偏移 | **已闭合** | `layout-model.js:41` `placeColumns`（返回 `{column,top,bottom}`）、`:59` `visibleFlags`（`bottom>min && top<max`）；`WaterfallMasonry.vue:72` `spaces()`、`:75` `layout()`、`:99` `itemStyle` 显式 `gridColumn/gridRowStart/span` | `grep virtualWindow src tests` → **0 命中**；单测 `layout-model.test.js:23-45` 期望值手写 `[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]]`，不再用平均公式自证。仓外探针：45 张、首张 `800x16000`、1280×900 滚 2500 → holder `height=8419 / y=-2444`、`cardCount=1`、cover `416x8419` | 红＝二审 P1 `VIRTUAL_VISIBLE_UNRENDERED=[{"index":0,"top":-2444,"bottom":5975}]`；绿＝上述 + e2e `:326-352`。未新增低资源开关、未做全量渲染旁路 |
| **M2S-04** 页级身份定位 | **已闭合** | `WaterfallPage.vue:220` 下发 `{workId, pageKey: card.pageKey ?? null}`；`routes.js:101` 解析 → `view.js:60` → `repository.js:103-110` `.find(c => c.pageKey === pageKey && c.relPath != null)`，`return card ? … : null` | 仓外探针（两页各一文件）：点 p1 → spawn 实参 `…\100 p1 artistA.png`；点 p0 → `…\100 p0 artistA.png`。**无回退反证**：只登记 p0 时点 p1 → `404 {"error":"local_file_not_found"}`、`spawnAfterP1=[]`；再点 p0 → 正常 spawn p0 | 红＝二审 P2 `REVEAL_P1_ACTUAL` 为 p0 文件；绿＝e2e `:354-390`（双页 fixture、两文件）＋上述 404 反证。未新建定位实现 |
| **M2S-05** 角度按卡片身份 | **已闭合** | `waterfall-model.js:42` `cardInstanceKey`＝`workId#pageKey`；`preview-model.js:17` `rotationOf`／`:22` `rotate90`；`WaterfallMasonry.vue:9` 渲染 key、`:19` 模板绑定、`:116` `angleOf`；`CardActions.vue:70` | `grep angles src/web` → 只有 `preview-model.js:14` 一处 `Vue.observable({ angles })`（无第二套状态）。探针：点 p0 → `transformP0=matrix(0, 1, -1, 0, 0, 0)`、`transformP1=none`；e2e 再核 p1 单独转、p0 二次转 180° 互不影响 | 红＝二审 P2 `MULTIPAGE_ROTATION=[90°,90°]`；绿＝e2e `rotate-download.spec.js:63-102` |
| **M2S-06** `pageCount` 由快照出料 | **已闭合** | `snapshot.js:19` `pageCount: snapshot.pageCount`、`:40` `pageCountOf(sortedCards.length)`；`WaterfallPage.vue:134-135` 只消费 `payload.pageCount/pageCountKnown`、`:22-24` 入口、`:168` `loadMore()`、`:128-133` `append` | `grep pageCount src` → 生产者仅 `snapshot.js:40`（`paging.pageCountOf`），消费者仅 `WaterfallPage.vue:134`。探针：45 张首屏 `pageCount=2 / items=40 / loadMore 可见`；点击后 `items=45 / loadMore 0`；路由集成测试断言载荷键集含 `pageCount` 且 `=2` | 红＝二审 P1 `LOAD_MORE_COUNT=0`、`VIEW_STATE={page:1,pageCount:0}`；绿＝e2e `:279-301`。前端未按页长猜末页、未新增分页状态 |
| **M2S-07** 跳页失败可见原因 | **已闭合** | `WaterfallPage.vue:165` catch 写 `refreshError`；模板 `:13-15` 同一提示条；`state='error'` 仅 `:116`（`init()` 首屏） | 探针（先到第 1 页 40 张，注入 `page` 500 后点「加载更多」）：`noticeCount=1`、文案 `刷新失败：HTTP 500（继续显示上次的页面）`、`itemsAfterFail=40`、`errorBlock=0`；撤注入后重试 → `items=45 / notice=0`（可重试） | 红＝二审 P1 `SEEK_ERROR_UI={global:0,refresh:0,reasonVisible:false}`；绿＝e2e `:303-324`。同一提示位、无第二套错误状态机；旧画面可交互见 §6 第 3 条 |
| **M2S-08** 零生产消费者公开面 | **已闭合** | `external-links.js` 现只有 `sourceWorkHref:13`／`openSourceWork:19`；`src/web/waterfall/tag-cn.js` 与 `tests/unit/waterfall/tag-cn.test.js` **不存在**；端点 `routes.js:91` 与数据 `src/server/tag-cn.json` 保留 | `grep -rn "tagHref\|loadTagCN\|tagTextOf\|tagTextsOf" src` → **0 命中（exit=1）**；`ls` 两文件 → `No such file`；端点实取：`tag-display.spec.js:23-33` `status=200`、`mapping['hakurei_reimu']` 为真 | 端点与词典仍可用（e2e 实取，非源码存在即验收）；`tag-display.spec.js` 头注释已由 r2b 改为「M2 不建」的负向声明。**悬空方案指针仍有一条**，见 M2R3-01 |
| **M2S-09** 导出格式单一实现 | **已闭合** | `prefs.js` 现只有 `isWaterfallPref:23`／`validatePrefValue:34`／`importBlacklist:82`／`parseBlacklistPref:95`；`BlacklistModal.vue:117-119` `copy()` | `grep -rn exportBlacklist src` → **0 命中**；`prefs-restart.test.js:11` 已去掉该 import。e2e `blacklist.spec.js:69-75` 断言剪贴板内容 `foo\nbar\nbaz`（CRLF 归一后） | 删的是**无生产消费者**那份（服务端函数只被测试用）；保留的是真实消费者（模态复制按钮）。未新增导出端点制造消费者 |
| **M2S-10** 已删除态单一表示 | **已闭合** | `filter.js` 已无 `DELETED_LABEL/isDeleted/deletedLabelOf`；唯一判定/文案＝`waterfall-model.js:91-92` `statusBadge`，由 `WaterfallCard.vue:38` 消费 | `grep -rn "DELETED_LABEL\|isDeleted\|deletedLabelOf" src` → **0 命中**；`grep -rn "图片已删除" src` → 只有 `waterfall-model.js:91` 一处实现（其余为注释）。e2e `B05-R5:227-231` 断言两态文案与角标背景 | 未让 web import server、未新建公共层；删的同样是无生产消费者那份 |
| **M2S-11** chip 回原件构件 | **已闭合** | `BlacklistModal.vue:16-27` `<v-chip label small outlined close close-icon="×" @click:close>`；样式只剩 `:179` `margin-bottom:4px`；`tokens.json` `waterfall` 组已无 `chipBackground` | `grep -rn chipBackground src` → **0 命中**；探针 `BLACKLIST_CHIP={background:"rgba(0, 0, 0, 0)",borderWidth:"1px",borderStyle:"solid",marginBottom:"4px",classes:"…v-chip--label…v-chip--outlined…v-chip--removable…",closeIcon:true}` | e2e `blacklist.spec.js:34-40` 断言的是**实值**（`border-width>0`、背景精确 `rgba(0,0,0,0)` 且非 `rgb(234,241,251)`），不是「存在」。未给错误映射再套覆写 |
| **M2S-12** 旋转按钮图形与前景 | **已闭合** | `CardActions.vue:26-28` 内联 `<svg viewBox="0 0 24 24" width="18" height="18">`、`:42` `ROTATE_PATH`、`:59-63` `rotateColor`；`waterfall-model.js:48` `relativeLuminance`／`:74` `adaptiveForeground` | 逐字比对：`node` 取冻结 `:2469` `mdiRotateRight` 与 `ROTATE_PATH` → `ORIG_LEN=416 SRC_LEN=416 EQUAL=true`；探针 `ROTATE_BUTTON={tag:"svg",text:"",aria:"旋转",pathLen:416,color:"rgb(0, 29, 53)"}`；`grep "material-design-icons\|mdi-\|iconfont" src/web` → 0；`<svg>` 全仓仅 `CardActions.vue:26` 一处 | 红＝交付时按钮文本「旋转」无图形（二审 §6 M2S-12 位置 `CardActions.vue:6/16/65`）；绿＝上述＋e2e `rotate-download.spec.js:46-61`。暗底分支由单测给实值（`#fff`），真实图像明度输入随 `@B06`，未记成已验收 |
---

## §3 I1／I2／I3

### I1 改动完备性 —— **通过**

逐条把「整改报告声称」与「文件实际」对上，无「报告写了文件没改」，也无「文件改了报告没写」：

| 声称（`m2-fix-r2.md`／`m2-fix-r2b.md`） | 文件实际（我打开看到的行号） |
|---|---|
| M2S-02：`theme.js:9/13` 注册 5 个新构件 | `:9` import 九项、`:13` `components` 九项，与模板使用集相等 |
| M2S-02：`CardContextMenu.vue:6/7-8/54/66/77` | `:6` `v-model="open"`、`:7-8` `position-x/y`、`:54` Esc、`:66` `reopen()`、`:77` `onToggle` |
| M2S-02：`WaterfallPage.vue:38` 单宿主、`:67` 锚点、`:210 openCtx` | `:38` `<CardContextMenu v-if="ctx" … @close="ctx = null" />`、`:67` `ctx: null`、`:210` `openCtx(ev, card)` |
| M2S-03：`layout-model.js:41/59`；`Masonry:72/75` | `:41` `placeColumns`、`:59` `visibleFlags`；Masonry `:72 spaces()`、`:75 layout()`、`:99 itemStyle` |
| M2S-04：`WaterfallPage.vue:220`、`routes.js:101`、`view.js:60`、`repository.js:103-110` | 四处逐一在位（`repository.js:108` 谓词、`:110` `card ? … : null`） |
| M2S-05：`waterfall-model.js:42`、`preview-model.js:16/21`（现 `:17/:22`） | `cardInstanceKey` 在 `:42-44`；`rotationOf` `:16-18`、`rotate90` `:21-25`（报告行号差 1，符号与语义一致） |
| M2S-06：`snapshot.js:19`、`WaterfallPage.vue:134-135/22-24/168` | 全部在位（`snapshot.js:19` 出料、`:40` 计算） |
| M2S-07：`WaterfallPage.vue:165` | `:165` catch 写 `refreshError`；`:203` 为 refreshView 同字段 |
| M2S-08：删 `tagHref`、整份 `tag-cn.js` 与其单测 | `ls` 两文件不存在；`external-links.js` 只剩两函数 |
| M2S-09：删 `prefs.js exportBlacklist` | 函数不存在，`:80` 起直接是导入规范化注释段 |
| M2S-10：删 `filter.js` 三声明 | 文件只剩 `applyBlacklist/excludeDownloaded/onlyUndownloaded` |
| M2S-11：`BlacklistModal.vue:16-27`、样式 `:178-180`（现 `:179`）、删 token | 在位；`tokens.json` `waterfall` 组 11 键，无 `chipBackground` |
| M2S-12：`CardActions.vue:26-28/42/59-63` | 在位（`:26-28` svg、`:42` path、`:59-63` 颜色） |
| r2b：`tag-display.spec.js:1-7` 注释、`construction-plan.md` 四处标注 | 头注释已写「缺席反证」与「M4 交付（plan-change-r2）」；方案 `:157/:285/:550/:695` 含「M4 建，变更 r2」 |

**清单外无代码/测试改动**：今日 `src,tests` mtime 集合＝§1 表的 29 项，无第 30 项；`dist/web` 属构建产物、不在指纹。文档层另有 `m2-report.md`、`m2-seq-table.md`、`m2-fix-r2.md`、`m2-fix-r2b.md`、`construction-plan.md`、`evidence/m2-fix-r2-*.txt`，均属记录层。

### I2 红→绿复现 —— **通过（12/12；前 6 条有行为级红绿，后 6 条有 grep／断言级红绿）**

红态取自**二审 §5.2 的独立探针原文**（`m2-second-review-r1.md:157-270`，脚本内嵌可重建；本轮未再改产品代码造红）；绿态取自**本席本轮亲跑**（`D:/tmp/r3-menu-probe.mjs`、`D:/tmp/r3-behavior-probe.mjs`、`D:/tmp/r3-nofallback-probe.mjs`，均在仓库外）与 e2e 35 passed。

| 项 | 改前（红，二审探针原文） | 改后（绿，本席实跑） |
|---|---|---|
| **M2S-02** | `CONTEXT_BEFORE_RIGHT_CLICK={"rawMenus":13,"realMenus":0,"itemVisible":true}`；右键前后 `CONTEXT_MENU_GEOMETRY` 完全相同 `{x:8,y:365,w:96,h:21}` | `beforeCount=0` → 右键后 `count=1, visible=true, box={108,136}`；换卡再右键 `box={492,116}`；Esc `0`；同卡移锚 `{48,96}→{228,316}` |
| **M2S-03** | `VIRTUAL_VISIBLE_UNRENDERED=[{"index":0,"id":"1","top":-2444,"bottom":5975}]`（覆盖视口却无卡） | `height=8419, y=-2444, cardCount=1, cover=416x8419`；`grep virtualWindow`=0 |
| **M2S-04** | `REVEAL_P1_ACTUAL=[["explorer",["/select,","…\100 p0 artistA.png"],…]]` | p1→`…\100 p1 artistA.png`；p0→`…\100 p0 artistA.png`；仅 p0 有文件时点 p1 → `404`、`spawn=[]` |
| **M2S-05** | `MULTIPAGE_ROTATION=["matrix(0, 1, -1, 0, 0, 0)","matrix(0, 1, -1, 0, 0, 0)"]` | `transformP0=matrix(0, 1, -1, 0, 0, 0)`、`transformP1=none` |
| **M2S-06** | `LOAD_MORE_COUNT=0`、`VIEW_STATE={"page":1,"pageCount":0,"pageCountKnown":true}` | `pageCount=2, itemsBefore=40, moreVisible=true` → 点击后 `items=45, more=0` |
| **M2S-07** | `SEEK_FAILED_STATUS=500`、`SEEK_ERROR_UI={"global":0,"refresh":0,"reasonVisible":false}` | `noticeCount=1`、文案含 `HTTP 500`、`itemsAfterFail=40`、`errorBlock=0`；重试后 `45 / notice=0` |
| **M2S-01** | 旧表 21 in／4 partial（r1）；二审 10/11/0/4 | 25 行＝13 in／12 partial／0 不符；24/38/42 的 `in` 各有行为级绿证（上六行） |
| **M2S-08** | 四函数在 `src` 有定义、外部消费者只有单测／死子图（二审 §6 M2S-08 位置） | `grep` 0 命中、两文件不存在；端点 `200`＋`hakurei_reimu` 有译文 |
| **M2S-09** | 两份实现：`prefs.js:80 exportBlacklist`＋`BlacklistModal.vue:117 copy`（前者只被测试用） | `grep exportBlacklist src`=0；复制实值 `foo\nbar\nbaz`（e2e） |
| **M2S-10** | 两份表示：`filter.js:8/19-24`＋`waterfall-model.js:53` | `grep` 三符号=0；`图片已删除` 仅 `waterfall-model.js:91` |
| **M2S-11** | `BLACKLIST_CHIP_COMPUTED={"background":"rgb(234, 241, 251)","border":"0px none …","classes":"blacklist-modal__chip"}` | `background=rgba(0,0,0,0)`、`borderWidth=1px solid`、classes 含 `v-chip--outlined` |
| **M2S-12** | 按钮文本「旋转」、无 svg（二审 §6 位置 `CardActions.vue:6/16/65`） | `tag=svg, text="", pathLen=416, color=rgb(0, 29, 53)`；路径与冻结 `:2469` `EQUAL=true` |

### I3 消费端反证 —— **通过**

1. **`pageCount` 唯一生产者／消费者**：`grep pageCount src` → 生产在 `snapshot.js:40`（`paging.pageCountOf(sortedCards.length)`，唯一算末页处），出料在 `:19`；消费在 `WaterfallPage.vue:134`（`payload.pageCount ?? 0`）。前端无第二处按页长计算；`view.js:64-74` 的 `currentHead` 不含 `pageCount`（该函数仍为 TEST_ONLY，非新面）。
2. **`pageKey` 无第三条路径**：`grep -rn pageKey src/web` → 构造 `waterfall-model.js:43`、渲染 key/属性 `Masonry:9/13`、角度读写 `preview-model:17/22`、请求载荷 `WaterfallPage.vue:220`。`/api/waterfall/reveal` 的唯一发送方是 `WaterfallPage.vue:217`；服务端 `routes.js:101` 是唯一解析点。
3. **`refreshError` 仍是唯一错误呈现**：`grep refreshError src/web` → 模板 `:13-15`（一个 `role="alert"` 位）、字段 `:61`、写入 `:165`（seekTo）与 `:203`（refreshView）、清除 `:161`／`:201`。`grep "state = 'error'"` → 仅 `:116`（首屏 `init()`），无第二条把整页切成错误态的路径。
4. **`v-menu` 唯一**：`grep "<v-menu\|<v-dialog\|<v-overlay" src/web` → 仅 `CardContextMenu.vue:5`；`WaterfallPage.vue:38` 是唯一宿主。
5. **SVG 唯一、无图标系统**：`grep "<svg" src/web` → 仅 `CardActions.vue:26`；`grep "mdi-\|material-design-icons\|iconfont"` → 0；`<path :d="ROTATE_PATH">` 只此一处，无第二份文字版按钮（按钮 `innerText` 实测为空）。
6. **`displaySourceRow` 唯一谓词（上轮 M2F-06 未被改坏）**：`grep "status !== 'unavailable_confirmed'" src/web` → 仍 **1 命中**（`waterfall-model.js:36`），消费 2 处（`sourceIdDisplay:42`、`external-links.js:14`）。

---

## §4 新发现（本轮引入或因此显形；均不阻断）

**M2R3-01（不阻断·陈旧方案指针）** `construction-plan.md` §7 两条 M2 行的证据用例名已不存在
- 位置：`construction-plan.md:319`（seq 2）引 `T/U/external-links.test.js::'2 来源ID与标签原站直达'`；`:320`（seq 4）引 `T/E/blacklist.spec.js::'4 复制导入导出'`。
- 事实：现名为 `'2 来源作品页直达'`（`external-links.test.js:7`）与 `'4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动'`（`blacklist.spec.js:19`）。机检义务表 `D:/tmp/b05-m2-obligations.md` 的 seq 2 块也沿用了旧名。
- 为何不阻断：证据本体存在且实跑绿；本 M 的账目载体 `m2-seq-table.md` 引用的是**新名**，40 个用例引用中只有 2 个是带省略号的缩写，其余全部可解析（逐条 grep 验证）。且派单明确「不动方案」，整改方按令未改；r2b 只补了 tag-cn 类指针。若二审以「义务表所引用例名必须可解析」为判据，本条会被升为阻断——本席按「证据存在且可运行、仅名称漂移」判不阻断，建议下一轮方案修订一并改正。

**M2R3-02（不阻断·记录自相矛盾）** seq 表与报告仍写「待方案变更 r2 裁定」，而该裁定已落盘并 PASS
- 位置：`m2-seq-table.md:29`（seq 41 行「分工差异…待方案变更 r2 裁定，本表不自称方案已延期」）、`m2-report.md:98`（同句）。
- 事实：`plan-change-r2.md` 落盘 01:14、`plan-change-r2-review-r1.md` PASS/0 于 01:23、`construction-plan.md` §10.3 已写「M4」；seq 表 01:54 重写时未回填。
- 为何不阻断：该表述比事实**更保守**（声明未裁定，不宣称已延期），不产生「把未完成记成完成」的风险；义务去向已写 `@B05/M4`，与方案一致。属同一事实两处不一致，须在 M2 收口登记前改为引用 `plan-change-r2.md`。

**M2R3-03（不阻断·体积余量）** `tests/e2e/waterfall/waterfall.spec.js` 19941 B，距 20000 B 钩子仅 59 B
- 位置：`tests/e2e/waterfall/waterfall.spec.js`（19941 B）。
- 事实：`CODE_COUNT=0` 当前成立，但 M3 若在该文件增删任一断言即触发 `pre-commit` 拒绝；这不是本轮引入（r2 新增 4 个用例后逼近），但已成为下一 M 的施工障碍。
- 建议：按用例族拆（负向枚举族／视觉基线／分页／定位），属功能边界拆分，不属为拆而拆。不阻断：当前未超限。

**M2R3-04（不阻断·重复声明）** `--wf-radius` 与 `--wf-card-bg` 在父子两处各定义一次
- 位置：`WaterfallPage.vue:74-81`（`cssVars`）与 `WaterfallMasonry.vue:60-61`（`gridStyle`）都写了这两个变量，值同取自 `tokens.waterfall`。
- 事实：内层覆盖外层，当前无视觉差异；但未来只改一处会静默失效另一处。与 r1 O-09（`--wf-gap` 两处死声明）同型，非本轮引入、本轮也未消除。
- 不阻断：两处均有真实消费者，不属「零读者公开面」。

**M2R3-05（不阻断·选择器歧义）** `data-testid="waterfall-item-<workId>"` 对同作品多页重复
- 位置：`WaterfallMasonry.vue:14`。
- 事实：seq 646 一页一卡后，同作品 p0/p1 生成两个同名 testid；多页用例改用 `data-page-key` 规避（`waterfall.spec.js:371-374`）。单页 fixture 下唯一，故现有断言不受影响。
- 不阻断：功能正确；但「testid 唯一」的隐含约定被打破，后续按 testid 取单元素会踩到。建议并入 `cardInstanceKey` 同源命名。

**M2R3-06（不阻断·空菜单）** 无 `origin_url` 的卡片右键会打开空菜单
- 位置：`WaterfallPage.vue:210-212`（任何右键都置 `ctx`）＋`CardContextMenu.vue:14-18`（`v-if="href"` 只作用于菜单项）。
- 事实：`href` 为 null 时 `v-list` 无项，仍会弹出一个空容器；原件菜单恒有项。M2 只交付外链项，DPY/下载随 M5/B06 加入同一菜单。
- 不阻断：现有 fixture 全部带 `originUrl`，未被任何用例覆盖；不违反已交付 seq 的明文义务，但属可感知的交互缺口，建议「无任何可渲染项时不开菜单」。

**M2R3-07（不阻断·计划后审改动）** r2b 在 `plan-change-r2` 一审 PASS 之后又改了方案四处
- 位置：`construction-plan.md:157/285/550/695`，+152 B，均为「M4 建，变更 r2」标注（`m2-fix-r2b.md` §2）。
- 事实：`plan-change-r2-review-r1.md` 时点 01:23，r2b 方案改动 01:58，未纳入该次方案审核。
- 不阻断：内容与已审变更同向（把同一归属补到四处前瞻清单），不新增/删除义务，四校验器复跑 PASS；建议下一轮方案审核一并覆盖该 152 B。
---

## §5 gate 实跑原文（当前树 `6016dd1f`，本席亲跑）

```
$ npm run build
../../dist/web/assets/index-BPqTe2RZ.js  354.25 kB │ gzip: 105.79 kB
✓ built in 22.69s

$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 24713.05

$ npx playwright test tests/e2e/waterfall
  ok 34 … › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (1.9s)
  ok 35 … › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (550ms)
  35 passed (22.1s)

$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05   → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=866
$ node D:/tmp/b05-fp.cjs                  → FILE=397 BYTES=26286 SHA=6016dd1ff3a16b2d56beca143ba641362ec591c03ef0fcb55d5421cb19c55de8

$ Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000
ALL_COUNT=2
  266981  src\server\pinyin-table.json
  388749  src\server\tag-cn.json
CODE_COUNT=0
（裸命令 2 件均为登记数据 `.json`，不在钩子 12 种扩展名内；代码扩展名口径 0 件超限）
代码文件体积前 5：19941 waterfall.spec.js / 19906 main.js / 19819 repository.js / 19525 view.test.js / 19506 counters-settlement.test.js
```

**环境事实（如实记录，不构成放行理由）**：`npx playwright test tests/e2e/waterfall` 第一次执行被 `Error: http://127.0.0.1:15199/api/health is already used` 阻断（派单已预告该端口占用），**未产生任何用例结果**；随即原样重试一次，35 passed。`node --test` 本轮一次跑完即 0 fail，未出现 `sessions.test.js waitFor timeout`。**若复现到 fail 本席按 FAIL 判**，本轮无。

---

## §6 本轮新增/修改测试的断言质量（逐条）

**e2e（7 条）**

1. **`waterfall.spec.js::'2 无新增搜索模块'`（改写）——能捕捉回归。**
   能捕捉：菜单组件未注册（右键前 `.v-menu__content` 会是 0 但右键后仍 0 → 红）、菜单未按坐标定位（`x` 差 >24px 或 `y` 差超出 [-8,32]）、右键前就渲染（前置 `count=0` 红）、项文案/关闭/Esc 失效、`window.open` 参数错（URL 或 `_blank/noopener`）。
   盲区：① 菜单未关时右键另一张卡（本席探针已验可正常移锚，但无用例锁）；② 空菜单（M2R3-06）；③ 24px 的坐标容差偏松，菜单错位 20px 仍会绿。
2. **`::'118/119 首屏 40 张＋加载更多取回 45 张'`——能捕捉回归。**
   能捕捉：`pageCount` 不再出料（入口永不出现→红）、追加失败（计数≠45）、末页入口不消失、首屏页容量漂移（≠40）。
   盲区：只核**数量**，不核第 41—45 张确实是第 2 页内容（若服务端误发第 1 页 40 张，计数会 80→红；但若误发任意 5 张，计数 45→绿）。建议补一条「第 2 页首张 workId」断言。
3. **`::'121 跳页失败保留旧页并给出原因'`——能捕捉主要回归，交互性未直接断言。**
   能捕捉：`seekTo` 失败重新置 `state='error'`（整页错误块出现/旧卡消失→红）、提示缺失、文案不含原因、恢复后提示不清除、恢复后不追加。
   盲区：**未 hover**，故「旧画面可交互」在 121 里只由「未进错误态」间接推出；同分支的交互性由 122 的 hover 断言覆盖（`visibility: visible`）。建议 121 补一次 hover，使两条失败链各自自证。
4. **`::'664 长图跨屏仍渲染'`——能捕捉原缺陷，但不能捕捉「退化为全量渲染」。**
   能捕捉：平均跨度窗口删掉可见长图（holder 内 `waterfall-card` count=0 → 红）。
   盲区：不渲染任何卡也能过一半断言、**全量渲染**同样能过——「只渲染可见附近」这半边只由单测 `visibleFlags` 的 `false` 期望锁住，e2e 未反证「屏外卡应被移除」。
5. **`::'24 多页卡片定位：p1 → p1 文件'`——能捕捉回归，是 12 条里最强的一条。**
   能捕捉：回退到「首个有文件」（spawn 实参变 p0 → 红）、pageKey 未下发（同样红）、两页共用文件匹配。
   盲区：不覆盖「该页无文件 → 404 且不回退」（本席用仓外探针补证：`404 local_file_not_found`、`spawn=[]`），仓内无用例。
6. **`rotate-download.spec.js::'…旋转按钮为原件同形图标＋亮底取深色前景'`——能捕捉回归。**
   能捕捉：改回文字按钮（`innerText` 非空→红）、path 抄错（与测试侧独立转录的 416 字符常量不等→红）、前景改回固定白（`color` 断言红）、aria-label 丢失。
   盲区：暗底分支只有单测（M2 无真实图像明暗输入，已在报告与 seq 表登记），e2e 只验亮底一个真实取值。
7. **`rotate-download.spec.js::'…多页：p0 转、p1 不转'`——能捕捉回归。**
   能捕捉：角度键退回 workId（两页同转→红）、只存一份状态、180° 累计错误、p1 被连带旋转。三条断言（90/0 → 90/90 → 180/90）足以区分「按卡」与「按作品」。

**单测（3 条）**

8. **`layout-model.test.js::'664 可见窗口'`（改写）**——期望值全部手写（`[[0,0,16000],…]`），**不再用被测公式自证**；覆盖「长图内只渲长图」「跨后三张全渲」「外扩一屏仍只长图」「最短列优先」。这是本轮断言质量提升最大的一处。
9. **`waterfall-model.test.js::'646 卡片身份'`**——锁 `workId#pageKey` 的三个等价/不等价组合，能捕捉键退回 `workId`。
10. **`waterfall-model.test.js::'REQ-D019-1 前景自适应'`**——两分支实值（`#001d35` / `#fff`）＋亮度序＋不可解析输入，能捕捉「固定单色」。局限：产品当前只有 gainsboro 一个真实底色，暗分支在生产路径不可达（输入随 `@B06`），本用例是**机制级**而非产品级证据，报告未把它记成「按图像明暗已验收」，口径正确。

**断言删改核查**：删除的三处断言（`tag-cn.test.js` 整体、`filter.test.js` 对三个已删声明的断言、`prefs-restart.test.js` 对 `exportBlacklist` 的断言）均针对**已删除的被测对象**，保留即「给不存在的东西加判定」；其余断言全部保留或收紧（`'2'` 由「之后可见」收紧为「之前 0 容器」；`blacklist` chip 由文字改为计算样式）。未新增 `test.fixme`。

---

## §7 自检

- **12 条全覆盖**：§2 表 12 行，`M2S-01…12` 一条不漏，每条给「结论／我核到的位置／我的实测／说明」，未引用整改报告结论代替实测。
- **gate 亲跑**：`node --test`（936/935/0/1）、`npx playwright test tests/e2e/waterfall`（35 passed，首次端口占用已如实记录并重试）、四支校验器末行 PASS、`b05-fp.cjs` 指纹与派单基线逐字一致、体积 `ALL_COUNT=2`／`CODE_COUNT=0`、`npm run build` 通过。数字全部为本轮实跑，无一处引自报告。
- **I1/I2/I3 齐**：改动面 29 文件＋2 删除逐一对应声称；12 条红绿对应（前 6 条行为级、后 6 条 grep／断言级）；消费端六项反证（pageCount／pageKey／refreshError／v-menu／svg／displaySourceRow）。
- **只读**：除本报告外**未写任何仓库文件**；造红态一律引用二审已落原文，未改产品代码；本席行为探针三个脚本均置于仓库外（`D:/tmp/r3-menu-probe.mjs`、`r3-behavior-probe.mjs`、`r3-nofallback-probe.mjs`），只读夹具与临时库，spawn 为夹具注入桩，不打开资源管理器。
- **副作用声明**：① `npm run build` 重写 `dist/web`（构建产物，不在指纹；已在其后跑完 e2e，未再还原）；② Playwright `proof.js` auto fixture 向 `artifacts/B03/screenshots/` 落图 35 张（命令自带，非人工写入）。除此与本报告外无写入。
- **未误改账目**：`artifacts/B05/fill.json`、`artifacts/B05/rule-table.md`、`ledger/**`、`sources/frozen/**`、既有审核报告零写入；今日 `src,tests` mtime 集合与整改声称完全对齐，无暗改。
- **落点**：因 r3 路径已被全量轮占用（§0），本轮落 `m2-first-review-r4.md`；未覆盖任何既有报告。
- **结论**：12 条全部闭合，未发现本轮引入的阻断项；7 条新发现均为记录层／余量／边缘交互，不构成功能缺漏、证据不可运行、与原件不符或第 2—5 项违反 → 本轮判定 **PASS/0**。