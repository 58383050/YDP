# B05 施工 M2 · 整改 r2 记录（二审全量 r1 FAIL/12）

判据 ＝ 项目最高要求（原文照抄）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**……（逐行判终态只在 B00—B12 全部施工完成后一次性执行，不作为单批收口条件）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**……超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

与二审报告 `m2-second-review-r1.md` 的冲突：**无**。执行口径差异两处已在 `m2-report.md` §10 开头说明（24/36/38/42 按「修好后按实际证据改判」；45 张 fixture 是播种参数不是产品上限）。

本记录逐条给 `改前 ｜ 改后（文件:行）｜ 实跑证据 ｜ 未做理由`。行为探针原文：`evidence/m2-fix-r2-probe.txt`；gate 原文：`evidence/m2-fix-r2-gate.txt`。

---

## M2S-01 ｜ seq 判定表与报告汇总

- **改前**：`m2-seq-table.md` 记 `21 in / 4 partial`；24/36/38/42 四行存在已接线行为反例仍记 `in`；2/5/6/41/43/47/48/51/57/75/1040 的缺段未写全（标签展示、标签外链、预览导航、DPY、内置预览等正向保留段被负向枚举掩盖）。`m2-report.md:58` 同步为此数字。
- **改后**：`m2-seq-table.md` 25 行按二审 §2 全文重写——`in`＝14、15、17、18、19、20、21、22、24、25、32、38、42（13 行）；`partial`＝2、5、6、36、41、43、47、48、51、57、75、1040（12 行）；`不符`＝0。合计行 `in=13 / partial=12 / 不符=0 / out=0`。`m2-report.md` §6 同步为 13/12/0 并标注旧数字作废；§1 模型清单与 §5 第 1 条按 r2 现状更正；§9 旧数字加「已被取代」注记。
- **实跑证据**：`m2-seq-table.md` L11—L40（25 行＋合计）与 `m2-report.md` §6/§10。
- **未做理由**：方案 §9:527（翻译四态列为 M2 出口）与 §10.3:577（B05-R3 标签展示列为 M2）同 M4 接收归属冲突，按派单**不动方案**，seq 表 41 行与报告 §10 均写「**分工差异待方案变更 r2 裁定**」，未自称「方案已延期」。

## M2S-02 ｜ 右键菜单真实开合

- **改前**：`theme.js:7-10` 只注册 VApp/VAppBar/VBtn/VMain；`CardContextMenu.vue` 的 `v-menu/v-list/v-list-item` 全部渲染成裸自定义元素。二审 P2：`rawMenus=13, realMenus=0`，右键前菜单项已可见，右键前后 bounding box 完全一致（`{x:8,y:365,w:96,h:21}`）。
- **改后**：
  - `src/web/shell/theme.js:9` 从 `vuetify/lib/components` 显式导入、`:13` 注册 `VMenu/VList/VListItem/VListItemTitle/VChip`（只登记当前模板实际使用的构件，未整包注册）。
  - `src/web/waterfall/CardContextMenu.vue` 改为**页面级单菜单**：`:7-8` `position-x/y` 由真实 VMenu 消费，`:6` `v-model="open"`，`:66 reopen()` 先关后下一 tick 开（同锚点复开），`:54` Esc → `close()` 并 `$emit('close')`，`:77 onToggle` 菜单被 Vuetify 关闭时上报清锚点。
  - `WaterfallPage.vue:38` 单一宿主（`:67 ctx` 锚点） `v-if="ctx"`（页面只存一个锚点 `:210 openCtx`）；`WaterfallCard.vue:6` 只 `@contextmenu.prevent="$emit('ctx', $event)"`，卡内不再挂菜单实例。
- **实跑证据**（探针原文）：
  ```text
  CONTEXT_BEFORE={"rawMenuTags":0,"realMenus":0,"ctxItems":0}
  CONTEXT_AFTER={"realMenus":1,"itemVisible":true,"menuBox":{"x":38,"y":96,"width":128,"height":64},"clickXY":{"x":38,"y":96},"delta":{"dx":0,"dy":0}}
  CONTEXT_AFTER_ESC={"realMenus":0,"ctxItems":0}
  ```
  E2E：`waterfall.spec.js::'2 无新增搜索模块'`（改写）——右键前菜单容器 0 → 右键后出现在点击坐标（阈值内）→ 项点击关闭 → Esc 关闭。
- **未做理由**：无。未建第二菜单、未用 CSS `display` 假装开合。

## M2S-03 ｜ 虚拟窗口按列内实际偏移

- **改前**：`layout-model.js:41-52 virtualWindow` 以「平均跨度×下标区间」算窗口；`WaterfallMasonry.vue:67-85` 据此 `v-if`。二审 P1 长图容器 `top=-2444,bottom=5975` 覆盖视口，内部卡被移除（`VIRTUAL_VISIBLE_UNRENDERED=[{"index":0,...}]`）。
- **改后**：
  - `src/web/waterfall/layout-model.js:41 placeColumns(spans, columns)` 返回每卡 `{column, top, bottom}`（列内实际累计偏移，最短列优先）；`:59 visibleFlags(spaces, {viewTop, viewHeight, bufferScreens})` 以 `bottom > min && top < max` 与滚动窗口求交。`virtualWindow` 删除。
  - `WaterfallMasonry.vue:72 spaces()` / `:75 layout()` 消费两函数；`:105` 量 `gridTop`；`:108 itemStyle` 用 `gridColumn/gridRowStart/span` 显式放置。
- **实跑证据**：探针 1280×900、45 张、首张 800×16000，滚到 2500：
  ```text
  VIRTUAL_VISIBLE_UNRENDERED=[]
  ```
  （空集合＝与视口相交的占位容器内全部有卡）。单测 `layout-model.test.js::'664 可见窗口'` 重写为**手写列内几何**：`[[0,0,16000],[0,16000,16300],[0,16300,16600],[0,16600,16900]]`，分别断言「视口在长图内只渲染长图」「视口跨后三张全渲染」「默认外扩一屏仍只有长图」「最短列优先」——不再用同一平均公式自证。E2E `waterfall.spec.js::'664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0'`。
- **未做理由**：无。未新增低资源开关、未做全量渲染旁路。

## M2S-04 ｜ 页级身份定位

- **改前**：`WaterfallPage.vue:204` 只下发 `workId`；`routes.js:98-102` → `view.js:59` → `repository.js:101-106` 取「首个有 relPath 的卡」。二审 P2：点 p1，spawn 实录 `100 p0 artistA.png`。
- **改后**：
  - `src/web/waterfall/WaterfallPage.vue:220` 载荷 `{workId, pageKey: card.pageKey ?? null}`。
  - `src/server/waterfall/routes.js:101` 解析 `pageKey` → `:102 view.locateRevealTarget(workId, pageKey)`。
  - `src/server/waterfall/view.js:60 locateRevealTarget(workId, pageKey)` 透传。
  - `src/server/waterfall/repository.js:103-110 revealTarget(workId, pageKey = null)` 对序列内该作品卡片按 `c.pageKey === pageKey && c.relPath != null` 匹配；无匹配返回 null（**不以「首个有文件」回退**）。
- **实跑证据**：两页各有独立文件（p0/p1），点 p1：
  ```text
  REVEAL_P1={"expected":"D:\\tmp\\r275-wf-e2e-1hPmul\\lib-root\\artistA\\100 p1 artistA.png","calls":[["explorer",["/select,","D:\\tmp\\r275-wf-e2e-1hPmul\\lib-root\\artistA\\100 p1 artistA.png"],{"detached":true,"stdio":"ignore"}]]}
  ```
  E2E `waterfall.spec.js::'24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）'`（新建，双页 fixture）；单页链用例 `::'24 卡片定位动作直达既有 reveal 端点…'` 保留。
- **未做理由**：无。未新建定位实现。

## M2S-05 ｜ 角度按卡片身份

- **改前**：`preview-model.js:8-20`、`CardActions.vue:39`、`WaterfallMasonry.vue:105` 只以 `workId` 读写。二审 P2：点 p0 后 p0/p1 同为 `matrix(0,1,-1,0,0,0)`。
- **改后**：
  - `src/web/waterfall/waterfall-model.js:42 cardInstanceKey(card)`＝`workId#pageKey`（唯一构造）。
  - `src/web/waterfall/preview-model.js:16 rotationOf(card)` / `:21 rotate90(card)` 以该键读写，仍只有一份 `angles` 状态（整体替换以触发 Vue 2 重渲）。
  - `WaterfallMasonry.vue:16` `:angle="angleOf(...)"`、`:87 angleOf(card) → rotationOf(card)`（`WaterfallCard.vue:42` 渲染 transform）；`CardActions.vue:70 rotate()` → `rotate90(this.card)`。
- **实跑证据**：点 p0 后：
  ```text
  ROTATION_AFTER_P0=["matrix(0, 1, -1, 0, 0, 0)","none"]
  ```
  E2E `rotate-download.spec.js::'REQ-D019-1 多页：p0 旋转后 p0 为 90°、p1 仍 0°（角度按卡片身份）'`（新建，含 p0 二次旋转 180°、p1 不受影响）。单测 `waterfall-model.test.js::'646 卡片身份：同作品不同图片页是两张卡'`。
- **未做理由**：无。未建第二套角度状态。

## M2S-06 ｜ `pageCount` 由快照出料

- **改前**：`snapshot.js:13-23 head()` 不含 `pageCount`；`WaterfallPage.vue:124-126` 缺值置 0；模板 `page < pageCount` 永假。二审 P1：45 张时 `page=1,pageCount=0,pageCountKnown=true`、`LOAD_MORE_COUNT=0`。
- **改后**：
  - `src/server/waterfall/snapshot.js:19` `head()` 出料 `pageCount: snapshot.pageCount`（`:36` 由 `pageCountOf(total)` 得出，最终页数仍由权威快照计算，前端不按当前页长度猜）。
  - `src/web/waterfall/WaterfallPage.vue:134-135` 只消费 `payload.pageCount`/`pageCountKnown`；`:22-24` 加载更多入口；`:168 loadMore()` → `:153 seekTo(page+1,{append:true})`；`:128 applyView(payload,{append})` 追加而非替换（首屏/跳页/刷新仍整页替换，不存第二份分页状态）。
- **实跑证据**（探针原文）：
  ```text
  PAGING_FIRST={"page":1,"pageCount":2,"pageCountKnown":true,"items":40,"loadMore":1}
  PAGING_AFTER_MORE={"page":2,"pageCount":2,"pageCountKnown":true,"items":45,"loadMore":0,"cards":12}
  ```
  E2E `waterfall.spec.js::'118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）'`（新建，用首屏响应抓取，不再二次 fetch 使 version 失效）。
- **未做理由**：无。客户端未新增分页状态。

## M2S-07 ｜ 跳页失败可见原因

- **改前**：`WaterfallPage.vue:144-155 catch` 空块；`refreshError` 只由 `refreshView` 写。二审 P1：注入 page 500，`refresh=0,reasonVisible=false`。
- **改后**：`src/web/waterfall/WaterfallPage.vue:165` `catch` 写同一个 `refreshError`（与 `refreshView` `:203` 同一字段、同一提示条 `:13-14`，不建第二套错误状态机）；旧 `items`/`page` 不动。
- **实跑证据**（探针原文，先加载到第 2 页后注入 500 再跳页）：
  ```text
  SEEK_FAILED_STATUS=500
  SEEK_ERROR_UI={"refreshError":1,"refreshErrorText":"刷新失败：HTTP 500（继续显示上次的页面）","oldCardsKept":17,"state":2}
  ```
  E2E `waterfall.spec.js::'121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）'`（新建，含恢复后提示消失）。
- **未做理由**：无。未新增页面状态机。

## M2S-08 ｜ 零生产消费者公开面

- **改前**：`external-links.js:21 tagHref`、`tag-cn.js:14 loadTagCN/:28 tagTextOf/:35 tagTextsOf` 仅被单测/死子图/探针消费。
- **改后**：删除 `tagHref`（`src/web/waterfall/external-links.js` 现只有 `sourceWorkHref:13` 与 `openSourceWork:19`）；整份删除 `src/web/waterfall/tag-cn.js` 与其单测 `tests/unit/waterfall/tag-cn.test.js`。词典数据 `src/server/tag-cn.json` 与端点 `GET /api/waterfall/tag-cn`（`routes.js:91`）保留（端点有 e2e 直取，属数据可用性证据）。seq 表 2/41/51 写明「函数随详情标签区在 `@B05/M4` 重建，并按冻结原件 `:9283/:9287` 区分 Y `/post?tags=` 与 D `/posts?tags=`」。
- **实跑证据**：
  ```text
  $ grep -rn "tagHref\|loadTagCN\|tagTextOf\|tagTextsOf" src
  (0 命中，EXIT=1)
  ```
  端点 E2E `tag-display.spec.js::'41 保留原文'` 仍绿（全量 e2e 265 passed）。
- **未做理由**：无。未加假调用、未建公共层。

## M2S-09 ｜ 黑名单导出格式单一实现

- **改前**：`prefs.js:80-81 exportBlacklist` 与 `BlacklistModal.vue:117-118` 各实现一份 String/map/join 换行；前者只被 `prefs-restart.test.js:65` 使用。
- **改后**：删除服务端 `exportBlacklist`（选择「生产在 UI」分支：模态复制按钮是真实消费者，导出格式跟随界面复制结果）；`src/server/waterfall/prefs.js` 仅剩 `isWaterfallPref:23`、`validatePrefValue:34`、`importBlacklist:82`、`parseBlacklistPref:95`。测试侧删除对该函数的断言与 import（`prefs-restart.test.js` 现只引 `validatePrefValue/WATERFALL_PREF_KEYS/importBlacklist`）。
- **实跑证据**：
  ```text
  $ grep -rn "exportBlacklist" src
  (0 命中)
  ```
  `blacklist.spec.js::'4 黑名单UI段：名单读取/添加/删除/复制/剪贴板导入规范化与视图重建联动'` 仍绿（复制结果按行序断言未改）。
- **未做理由**：未新增导出端点制造消费者。

## M2S-10 ｜ 已删除状态单一表示

- **改前**：`filter.js:8/19-24` 的 `DELETED_LABEL/isDeleted/deletedLabelOf` 在 `src` 无外部消费者（仅 `filter.test.js`）；`waterfall-model.js:53` 另写 `present===0` 与同文案。
- **改后**：删除 `src/server/waterfall/filter.js` 的 `DELETED_LABEL`/`isDeleted`/`deletedLabelOf`（先确认过滤逻辑不依赖：`applyBlacklist` 只按标签过滤，未调用这三者）；`tests/unit/waterfall/filter.test.js` 删除对应 import 与断言。唯一判定/文案＝`src/web/waterfall/waterfall-model.js:91 statusBadge`（`present===0 → {label:'图片已删除', kind:'deleted'}`），由卡角标真实消费。
- **实跑证据**：
  ```text
  $ grep -rn "DELETED_LABEL\|isDeleted\|deletedLabelOf" src
  (0 命中)
  ```
  E2E 全量 265 passed（含 `waterfall.spec.js` 状态角标与 `B05-R5` 计算样式）。
- **未做理由**：未让 web import server，未新建公共层。

## M2S-11 ｜ 黑名单 chip 回原件构件

- **改前**：`BlacklistModal.vue:174-181` 实底 `span`，底色取搜索输入框的 `#eaf1fb`（`tokens.json:102 chipBackground`）。二审 P2：`background rgb(234,241,251)`、`border 0px none`。
- **改后**：
  - `src/web/waterfall/BlacklistModal.vue:16-27` 改 `<v-chip label small outlined close close-icon="×" @click:close="remove(word)">`（冻结原件 `:8810` 同构件）；样式只剩 `:178-180` `margin-bottom:4px`（L66 对 blacklist chip 的唯一覆写）。
  - `src/web/shell/tokens.json` 删除零消费 `chipBackground`（该 token 唯一消费者随本次改造消失）。
  - 测试：`blacklist.spec.js` 改为 chip 计算样式断言（`border-width>0`、背景透明且非 `#eaf1fb`）＋经 `.v-chip__close` 删除。
- **实跑证据**（探针原文）：
  ```text
  BLACKLIST_CHIP={"background":"rgba(0, 0, 0, 0)","borderWidth":"1px","borderStyle":"solid","marginBottom":"4px","classes":"blacklist-modal__chip v-chip v-chip--label v-chip--no-color v-chip--outlined v-chip--removable theme--light v-size--small","closeIcon":true}
  ```
- **未做理由**：无。未给错误映射套覆写。

## M2S-12 ｜ 旋转按钮图形与前景

- **改前**：`CardActions.vue:6/16` 按钮文本「旋转」，`:65` 固定 `maskTextColor`（白）；`m2-report.md:51` 还把它登记为 [选择]。
- **改后**：
  - `src/web/waterfall/CardActions.vue:26-28` 内联 `<svg viewBox="0 0 24 24" width="18" height="18"><path :d="ROTATE_PATH" fill="currentColor"/></svg>`；`:42` `ROTATE_PATH` 为冻结原件 `:2469` `mdiRotateRight` path 逐字（416 字符）；文字只留 `aria-label="旋转"`/`title`。零图标字体/图标系统。
  - 前景：`:59-63 rotateColor` = `adaptiveForeground(WF.cardBackground, {onLightBackground: WF.actionButtonText, onDarkBackground: WF.maskTextColor})`；`waterfall-model.js:48 relativeLuminance`（WCAG 0.2126/0.7152/0.0722）、`:74 adaptiveForeground`。
- **实跑证据**（探针原文）：
  ```text
  ROTATE_BUTTON={"tag":"svg","text":"","aria":"旋转","pathLen":416,"pathHead":"M16.89,15.5L18.31,16.89C","color":"rgb(0, 29, 53)"}
  ```
  E2E `rotate-download.spec.js::'REQ-D019-1 断言7：旋转按钮为原件同形图标＋亮底取深色前景（暗底分支见单测；M2 无真实图像明暗输入）'`（path 与测试侧独立转录的 `MDI_ROTATE_RIGHT` 全等、按钮文本为空、`color: rgb(0, 29, 53)`）。两分支实值由单测 `waterfall-model.test.js::'REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）'` 给出。
- **未做理由（只此一条，须主控知悉）**：派单要求 e2e 在「深/浅两种情境」断言前景不同。M2 的封面是占位色块，背景事实只有 `tokens.waterfall.cardBackground` 一个值（原件 gainsboro），没有第二个真实背景可构造；用测试注入改背景等于伪造产品不存在的事实，故 e2e 只断言该真实背景下的取值，两分支行为由单测以实值覆盖（亮底 `#001d35`／暗底 `#fff`）。**未把「按图像明暗自适应」记成已验收**：真实图像明度输入随封面本体 `@B06` 接入（seq 表 REQ-D019-1 段已同口径登记）。

---

## 变更文件清单（仅列本轮动过的文件）

源码：`src/web/shell/theme.js`、`src/web/shell/tokens.json`、`src/web/waterfall/CardContextMenu.vue`、`WaterfallPage.vue`、`WaterfallMasonry.vue`、`WaterfallCard.vue`、`CardActions.vue`、`layout-model.js`、`waterfall-model.js`、`preview-model.js`、`external-links.js`、`BlacklistModal.vue`、`src/server/waterfall/snapshot.js`、`routes.js`、`view.js`、`repository.js`、`prefs.js`、`filter.js`；删除 `src/web/waterfall/tag-cn.js`。

测试：`tests/unit/waterfall/layout-model.test.js`、`tests/unit/waterfall/waterfall-model.test.js`（新建）、`external-links.test.js`、`filter.test.js`；`tests/integration/waterfall/routes.test.js`、`prefs-restart.test.js`；`tests/e2e/fixtures/waterfall-env.js`、`tests/e2e/waterfall/waterfall.spec.js`、`rotate-download.spec.js`、`blacklist.spec.js`；删除 `tests/unit/waterfall/tag-cn.test.js`。

记录：`artifacts/B05/m2-seq-table.md`、`artifacts/B05/m2-report.md`（§6/§9 注记＋§10）、本文件、`artifacts/B05/evidence/m2-fix-r2-*.txt`。

范围外未动：`sources/frozen/`、`fill.json`、`rule-table.md`、既有审核报告、方案文档均未改。

## 断言变更说明（无放宽）

- 删除的断言只针对被删除的代码：`tag-cn.test.js` 整体（函数已按第 4 项删除）、`filter.test.js` 对三个已删声明的 import/断言、`prefs-restart.test.js` 对 `exportBlacklist` 的断言。删除理由＝被测对象不存在，保留即「给不存在的东西加判定」。
- 仍存在的断言全部保留或收紧：`waterfall.spec.js::'B05-R5…'`、`'122 刷新失败…'`、`'2 无新增搜索模块'`（由「点击后可见」收紧为「右键前 0 容器→按坐标出现→关闭」）、`blacklist.spec.js::'4 …'`（chip 断言由文字改为计算样式并保留删除交互）。未用 `test.fixme` 挂新缺口。

## 新增/改写用例名（全部实跑绿）

1. `waterfall.spec.js::'2 无新增搜索模块'`（改写：真实菜单开合/坐标/Esc）
2. `waterfall.spec.js::'118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）'`
3. `waterfall.spec.js::'121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）'`
4. `waterfall.spec.js::'664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0'`
5. `waterfall.spec.js::'24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）'`
6. `rotate-download.spec.js::'REQ-D019-1 断言7：旋转按钮为原件同形图标＋亮底取深色前景（暗底分支见单测；M2 无真实图像明暗输入）'`
7. `rotate-download.spec.js::'REQ-D019-1 多页：p0 旋转后 p0 为 90°、p1 仍 0°（角度按卡片身份）'`
8. `layout-model.test.js::'664 可见窗口'`（改写：手写列内几何）
9. `waterfall-model.test.js::'646 卡片身份：同作品不同图片页是两张卡'`（新建）
10. `waterfall-model.test.js::'REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）'`（新建）
11. `waterfall-model.test.js::'645/668 状态角标与来源展示位（前端只读投影，不二次判定）'`（新建）
12. `blacklist.spec.js::'4 黑名单UI段…'`（chip 计算样式断言）
13. `external-links.test.js::'2 来源作品页直达'`（去 `tagHref`）

## 五项自证（逐条表态）

1. **功能完整**：12 条逐条有改后位置与实跑原文（探针 11 项＋grep 3 项）；25 行判定/缺段按二审 §2 对齐（13/12/0）；未交付实体均有 `@B05/M3｜M4｜M5`／`@B06` 归属；gate 全绿（936/935/0/1、waterfall e2e 35、全量 e2e 265/2、四校验器 PASS、CODE_COUNT=0）。**不违反。**
2. **模块化**：无新增源码文件（净删 1 个）；改动均落既有组件/函数；`placeColumns/visibleFlags/cardInstanceKey/relativeLuminance/adaptiveForeground` 为无 DOM 纯函数并由 `node --test` 独立覆盖；`CODE_COUNT=0`。**不违反。**
3. **禁止补丁套补丁**：定位＝既有链加页级身份；分页＝权威快照出料＋单入口；导出格式、已删除态各收敛为一份；菜单＝单一 v-menu 注册后真实消费；无覆写/旁路/兼容层/迁移修补。**不违反。**
4. **禁止给不存在的东西加判定**：删 4 个零消费者导出、2 组无消费者声明、1 个死 token；`pageCount` 条件有真实出料（探针 `pageCount=2`）故可达；未新增空按钮、未为「以后」写回退。**不违反。**
5. **必须留下良好的修改空间**：同类事实单点——卡片身份＝`cardInstanceKey`、窗口＝`visibleFlags`、错误呈现＝`refreshError` 一处、菜单＝一个模板；每处改动局限在既有职责内，后续项扩展无需改动多处。**不违反。**

## gate（原文 `evidence/m2-fix-r2-gate.txt`）

```text
node --test                  tests 936 / pass 935 / fail 0 / skipped 1
npx playwright test tests/e2e/waterfall   35 passed
npx playwright test（全量）               265 passed / 2 skipped
verify-batch-plan            PASS V1–V7
verify-schedule              PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table B05       PASS BATCH-TABLE B05
verify-readers               PASS ZERO-READER keys=866
size                         ALL_COUNT=2 / CODE_COUNT=0
fingerprint                  FILE=397 BYTES=26286 SHA=db42c13b83dbbf3fed5eec696e76dbcdfe4431d9cb66950f018a3d55070238d4
FIX_M2_R2: PASS
```
