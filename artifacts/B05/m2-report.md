# B05 施工 M2 交付报告（瀑布流本体，25 seq）

执行 Agent 会话 r275-b05-m2；判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。
本报告不重述规则；「规则是什么」一律回 `artifacts/B05/rule-table.md` 与 `02_现行规则原件_已修正/`。逐 seq 判定表见同目录 `m2-seq-table.md`。

## 1. 交付面（方案 §9 M2 行 25 seq ＋ 附加交付）

- 组件：`WaterfallPage.vue` / `WaterfallMasonry.vue` / `WaterfallCard.vue` / `CardActions.vue` / `CardContextMenu.vue` / `ViewFilterControl.vue` / `BlacklistModal.vue`（全部 `src/web/waterfall/`，未新增方案清单外组件文件）。
- 模型纯函数：`waterfall-model.js`（viewQuery/pageQuery/anchorWorkOf/sourceIdDisplay/statusBadge/cardInstanceKey/adaptiveForeground）、`layout-model.js`（columnCount/columnWidth/rowSpanOf/placeColumns/visibleFlags）、`external-links.js`（sourceWorkHref/openSourceWork）、`preview-model.js`（REQ-D019-1 旋转角度单一事实）。**（交付时列出的 `tagHref` 与整个 `tag-cn.js` 已在 r2 按第 4 项删除——零生产消费者；见 §10 M2S-08。`virtualWindow` 亦已被 `placeColumns/visibleFlags` 取代，见 M2S-03。）**
- 数据与接线：`App.vue` home 槽整行替换（`<WaterfallPage v-else />`，App.vue:14）；`shell/store.js` waterfallUi 会话态（getWaterfallUi/setWaterfallView/setWaterfallStrict）；`shell/tokens.json:91` `waterfall` 视觉常量组；`src/server/tag-cn.json` 数据文件（**端点与消费方随 M4，见 §10 M2S-08 及 M2S-01**）；`prefs.js:49` 黑名单导入原文字符串 PUT 接线；`view.js:25` displaySource 随卡片出料；`sources/SOURCE_RECORD.json:114` §tag_cn_dictionary 数据源登记。
- 附加交付（25 行外）：REQ-D019-1 断言 7 前半（卡片旋转按钮，`rotate-download.spec.js`）；seq 4 黑名单 UI 段（M1 欠账次落点，`blacklist.spec.js`）；seq 24 定位动作 e2e 实证（spawn 注入桩）。

## 2. 技术出口（全部原文落盘，见 `evidence/`）

**（本表为 M2 交付时点快照，已被 r1/r2 复跑取代；终态数字见 §9 末条与 §10。）**

| gate | 结果 |
|---|---|
| `npm test`（node --test 全量） | tests 844 / pass 843 / **fail 0** / skipped 1（既有），exit=0 → `evidence/m2-node.txt` |
| `npx playwright test tests/e2e/waterfall` | **28 passed / 0 failed**，exit=0 → `evidence/m2-e2e.txt` |
| 全仓 Playwright（回归含既有 spec） | 260 = 258 passed / 2 skipped（本报告 §3 登记 fixme） |
| 单文件 ≤20 KB | 钩子口径（代码扩展名）**count=0**；无扩展名过滤的命令原文 count=2，两件均为登记数据文件（`pinyin-table.json` 为 B04 P5 先例、`tag-cn.json` 为本批 seq 41 登记数据；方案 §8.9 明文 `.json` 不进 20 KB 钩子）→ `evidence/m2-gate.txt` §3 |
| 四条校验器 | PASS V1–V7 ／ PASS SCHEDULE（55 项/1120 条/后发 19）／ PASS BATCH-TABLE B05 ／ PASS ZERO-READER keys=867 |
| `node D:/tmp/b05-fp.cjs` | FILE=398 BYTES=26332 SHA=8c76a485…8f19（全部交付文件定稿后重算；主控比对候选字节用） |
| `npm run build` | 通过（dist/web 产出，7 组件可编译） |

## 3. 对 M1/既有文件的增量（逐处登记理由）

| 文件 | 增量 | 理由（接线义务） |
|---|---|---|
| `src/server/waterfall/routes.js` | **无端点增量**（交付时曾加 GET /api/waterfall/tag-cn，r3 已删；现文件只留本批其它路由） | seq 41 的端点随 M4（方案变更 r3，`plan-change-r3.md`） |
| `src/server/waterfall/prefs.js:49` | `WATERFALL_BLACKLIST` 校验增字符串分支（`importBlacklist(value)`） | seq 4 UI 段导入原文 PUT 的规范化唯一实现（M1 欠账次落点，开工单交付面） |
| `src/server/waterfall/view.js:25` | `card: { ...card, displaySource }` | seq 2 展示来源单一出料（前端只消费不复制 P>Y>D 判定，第 3/5 项） |
| `tests/integration/waterfall/prefs-restart.test.js` | seq 648 用例原「字符串 400 负例」改为导入规范化断言（`' foo\nbar\nfoo\n\n baz '`→`["foo","bar","baz"]`）＋非法类型 400 | 上行接线使字符串由非法值变为合法导入语义；负例改断言为内容层增量，登记回一审 |
| `src/web/App.vue` | home 槽 `<SourceButtons v-else>` → `<WaterfallPage v-else />`（:14）；import/components 替换；删除模板不再消费的 `accounts` computed | 方案 §2.4 注册的整行替换（「B05 接入瀑布流时替换本槽内容，不改本骨架」） |
| `src/web/shell/store.js` | +waterfallUi 会话态三函数 | §2.4 会话态归属（视图版本/页码/筛选快照单一事实源） |
| `src/web/shell/tokens.json` | +`waterfall` 视觉常量组（8px/4px/gainsboro/遮罩/按钮/模态面） | B05-R5 视觉基线常量唯一出处；组件零字面色值（unit single-representation 锁定） |
| `sources/SOURCE_RECORD.json` | +§tag_cn_dictionary（上游、MIT、bytes、sha256、键形、handling） | seq 41 义务：数据源登记（禁改清单外的允许登记文件） |
| `tests/unit/platform/m7-negatives.test.js` | ①820 出口清单 +`/api/waterfall`（refresh 触发豁免同 13(1)(2) 口径）＋路径判定剥离查询串；②599 词扫描豁免登记数据文件 tag-cn.json | B02 否定型守卫的登记表增量：前端出口面与词典数据文件为 M2 新事实；豁免均注明理由 |
| `tests/integration/identity/schema-negative.test.js` | ①56 'cover' 豁免 +WaterfallCard.vue（card-cover＝卡片封面占位构件）；②R2C-04 tests 枚举 +preview.spec.js（.v-overlay 缺席探针自带词面，自引用先例） | 词面撞名豁免登记，判定语义不变 |
| `tests/e2e/account-buttons-interaction.spec.js` / `account-buttons-visual.spec.js` | 见下条波及适配 | — |

**home 槽替换的既有 e2e 波及适配（开工单 §9 授权「最小适配」）**：账号按钮面随 §2.4 整行替换迁入画师侧栏行内（`SourceButtons mode='row'`），两支 spec 改经 `panel-toggle` 打开侧栏访问；断言本体（色值/边框/圆点/菜单/流程）逐字保留，仅四处承载位适配并逐处注释：①标签文字→悬停提示（row 模式按钮标签为 P/Y/D 字母，状态文案在 tooltip）；②标题提示 `toContain`（row 模式 title＝显示名并置）；③182 邻位几何横排→纵排（行容器纵排）；④深色态触发面 `theme-toggle` 随 list 模式退役且全 UI 无第二宿主——visual 180/183 改 `test.fixme`（原断言逐字保留于注释），**待裁定项：深色主题按钮验收面随 B05 M3（seq 128/521 theme-state）重建后在现存活面恢复，届时请主控/用户确认恢复方式**。另：停用成功路径＝整页 reload（S10），面板开合是会话态 reload 后复位，145/162-DB 按当前真实状态重开面板再断言；面板收起动画中的点击稳定性问题以 Esc 明确关闭（seq 127）后重开消除。两支 spec 连跑 3 次全绿（18 passed / 2 skipped ×3）。

## 4. 施工中自纠缺陷（非整改轮，事实登记）

1. `routes.js` tag-cn.json 读取路径差一级（`./`→`../`），e2e 实测 500 后修正；失败如实 500 的口径未变。
2. `preview-model.js` 旋转会话态首版为普通对象＋`Vue.set`——Vue 2 对「后新增键」的读取依赖不跟踪、通知不到渲染 watcher（e2e 实测 transform 不变）；改为 `Vue.observable({ angles })` 整体替换更新（既有键 setter 通知），`Vue.set/delete` 路径删除。
3. `BlacklistModal.vue` 根元素零尺寸导致 `toBeVisible` 判 hidden——根改全屏定位（构件同型：遮罩改 absolute，dialog 仍 fixed）。
4. `waterfall-env.js` seed.round 返回对象未取 `.id`、`societies` 传 null——修正为与 main.js 同型真装配。

## 5. [选择] 登记（原件没写、方案未载的实现选择）

1. **旋转按钮图形**（r2 更正）：**不成立的选择已作废**。REQ-D019-1 明文要求与「查看大图」菜单旋转按钮同一图形，不能以「未装 mdi 字体」为由用文字承载。现实现为冻结原件 `:2469` 的 `mdiRotateRight` SVG path 内联（`CardActions.vue:26-28`、`:42`，路径逐字照抄，零新增图标系统/依赖）；文字仅保留为 `aria-label`/`title`。真改证据见 §9 r2 节 M2S-12。
2. **旋转角度以 `angles` 整体替换更新**（preview-model.js）：Vue 2 响应式实现细节，对外语义（单一角度事实、只改显示）不变。
3. **黑名单模态根元素全屏定位**：遮罩/对话框/层级的构件归属安排，色值全经 tokens。

## 6. 判定汇总与账目口径

- 25 seq：**13 in ／ 12 partial ／ 0 不符 ／ 0 out**（partial＝2、5、6、36、41、43、47、48、51、57、75、1040；缺段实体与去向逐行见 `m2-seq-table.md`）。**（r2 更正**：二审 §2 原判 10/11/4——24/36/38/42 行存在已接线行为反例；本轮修好 24/38/42 的当前反例并按证据改判 `in`，36 行定位段修好后仍缺内置预览 → `partial`，故为 13/12/0。旧的「21 in／4 partial」不成立，不得再引。）
- **（r3 补正**：seq 41 的 M2 证据不再含端点 `GET /api/waterfall/tag-cn`——整改 r3 按第 4 项删除该零生产消费者端点（二审 M2S2-02），端点与 `tag-cn.js` 同批随 M4；数据文件、来源登记、旧行为复现与页面缺席反证保留；逐项见 §11。**）**
- 缺段归属：25 行均有交付证据；12 行 partial 的缺段逐行写明去向（详情标签展示/外链 → `@B05/M4`；内置预览/前后导航/滚动恢复 → `@B05/M4`；单图下载 → `@B06`；F5/页码 → `@B05/M3`；DPY → `@B05/M5`）。交叉批指针：REQ-D019-1 断言 7 后半/断言 8 → `@B06`（方案 §10.3 跨批三列）；`WW/PVTB:tagChips` 详情标签区 → `@B05/M4`；顶栏/页码/主题 → `@B05/M3`；相似簇/DPY → `@B05/M5`。
- 记账：本报告与 seq-table 不回填 `fill.json`（开工单禁改）；记账出口按方案 §9 分账——技术出口过一审、二审 PASS 后由主控组织回填（内容层回一审）。
- 终局勾选：随最高要求 1 第二段统一执行，本表不构成 G 行终态。

## 7. 五项自证（交付时点；r2 终态自证见 §10 末条）

1. **功能完整**：25/25 seq 三样齐（位置＋证据＋判定），gate 全绿（node --test 0 fail、waterfall e2e 28/28、四校验器 PASS、钩子口径 size count=0）；partial 均非本 M 已交付段的完整实体且去向明确（**判定数字以 §6 的 13/12/0 为准；本条为交付时点表述**）。**表意：成立。**
2. **模块化**：领域纯函数（layout/external-links/waterfall-model）无 DOM 依赖、`node --test` 独立可测；组件只经 props/事件与会话态函数消费；依赖单向（web → /api → routes → 服务/纯函数）。单文件钩子口径 count=0（实际最大值见 §10 的 size 机检）。**表意：成立。**
3. **禁止补丁套补丁**：展示来源单一出料（view.js）前端只消费；黑名单拆分/去重唯一实现＝服务端 importBlacklist，前端只 PUT 原文；旋转角度单一事实＝preview-model，卡片与（未来）详情两处按钮同源；无覆写/旁路/兼容层。**表意：成立。**
4. **禁止给不存在的东西加判定**：下载按钮不预置（@B06 执行链）；DPY/多页/轮播/历史项不预置（负向枚举守其缺席）；虚拟窗口按各卡实际偏移与视口求交（r2 起无「平均跨度」退化分支，见 M2S-03）；筛选模式值不做枚举映射（§18-1）。**表意：成立。**
5. **必须留下良好的修改空间**：视觉常量单点 tokens.waterfall（unit 锁零字面色值）；右键菜单单一 v-menu（r2 起为页面级单实例，项扩展只改 `CardContextMenu.vue` 模板）；M1 文件增量均在既有函数内加分支/加端点行，无重排。**表意：成立。**

## 8. 待主控/用户裁定的唯一事项

深色主题下账号按钮两验收用例（visual 180/183，G-CAND-188/191）的触发面随 list 模式退役而暂缺：`theme-toggle` 构件在 row 模式无宿主。建议随 B05 M3 主题体系（seq 128/521）落地时在现存活面恢复（fixme 已挂原断言）。若需更早恢复，请裁定触发面归属。

---

EXEC_M2: PASS

## 9. r1 整改后补正（一审 r1 FAIL/6，见 `m2-first-review-r1.md`；逐条改动与红绿证据见 `m2-fix-r1.md`）

- **判定修正（只改判定，不改实现）**：seq 2 → `partial`（`tagHref` 的生产消费＝详情标签区 `WW/PVTB` → `@B05/M4`）；seq 41 → `partial`（译文展示消费＝真实标签渲染位 → `@B05/M4`；四态现仅单测造态）。当时汇总为 **21 in ／ 4 partial**（2、36、41、75），非原记 23/2。**（该数字已被 r2 的 13/12/0 取代，见 §6 与 §10；本节保留为过程记录。）**
- **代码修正**：
  - `.posts-image-type` 按冻结原件 L66 分支取遮罩（light＝`maskBackgroundLight` 白 `.4`、dark＝`maskBackground` 黑 `.4`），文字色按原件「不设值」处理（原件该构件无 `color`，不新增文字色令牌）；视觉基线用例改为「light 白遮罩 / dark 黑遮罩」两支真实断言（真实切 `$vuetify.theme.dark`，非伪切换），状态角标两主题均暗遮罩（原件无 light 覆写）保留。
  - 刷新失败（G122）：不再把 `state` 切成全局 error 顶掉旧画面；旧已提交页面继续渲染可交互，失败原因以非阻塞提示条呈现（复用本页既有 `waterfall-page__state` 文本构件，零新增色值/间距）。新增失败态 e2e `'122 刷新失败保留旧已提交页面可用并给出错误提示'`。
  - 删除零消费者导出 `preview-model.js` `resetRotation`（M4 预览卸载点接线时随真实消费者加入）。
  - 「展示来源有效行」前端收敛为单一实现 `waterfall-model.displaySourceRow`（`sourceIdDisplay` 与 `external-links.sourceWorkHref` 同源消费；服务端 `sort-key.selectedRowOf` 跨进程边界不动）。
- **O-09（r1b 已删除，不阻断）**：整改单补正版裁定 O-09 复核不成立（`D:/tmp/b05-m2-fix-r1.md` §0），故 r1 轮未对 `--wf-gap` 做代码动作；但 r1 后实查两处死声明仍在（`WaterfallPage.vue` 的 `cssVars()` 与 `WaterfallMasonry.vue` 的 `gridStyle()` 各一处），已由整改 r1b 删除（见 `m2-fix-r1b.md` §1），当前全仓 `grep -- "--wf-gap" src tests` **0 命中**，间距权威仍为 `tokens.waterfall.cardGapPx`。本项为非阻断观察项，不改变 M2 判定。
- **红→绿证据**：四条真改代码项各留改前/改后输出（`evidence/m2-r1-M2F-03-before/-after.txt`、`m2-r1-M2F-04-*`、`m2-r1-M2F-05-*`、`m2-r1-M2F-06-*`）；M2F-03 红态＝light 实测 `rgba(0,0,0,0.4)` 对断言白 `.4` 失败，绿态＝实测白 `.4` 通过；M2F-05 红态＝注入 500 后旧卡片 `toHaveCount(12)` 实测 0（旧页被顶掉），绿态＝同断言通过＋提示含 `HTTP 500`。
- **gate（整改后复跑，原文 `evidence/m2-fix-r1-gate.txt`）**：`node --test` 935/934 pass/**0 fail**/1 skip；`npx playwright test tests/e2e/waterfall` **29 passed / 0 failed**（含新增失败态用例与两支遮罩断言）；四支校验器末行 PASS；钩子口径 `CODE_COUNT=0`；指纹 `FILE=398 BYTES=26332 SHA=7ef1c3bb…e951`。
- 记账不动：`fill.json` / `rule-table.md` 本轮未改（由主控在二审 PASS 后组织回填）。

## 10. r2 整改后补正（二审全量 r1 FAIL/12，见 `m2-second-review-r1.md`；逐条改动与证据见 `m2-fix-r2.md`）

**与二审报告冲突处**：无。本单摘要与 §6 十二条一致；仅有两点执行口径需说明：① M2S-01 指定「24/36/38/42 本轮修好后按实际证据改判」，本轮 24/38/42 修好证据齐 → `in`，36 行定位段修好但仍缺内置预览实体 → `partial`（不是「未修先改 in」）；② M2S-06 的 45 张 fixture 走 `seedWaterfall({count:45})`，不是改产品上限。

- **记录（M2S-01）**：`m2-seq-table.md` 25 行按二审 §2 全文重写（判定＋缺段＋去向逐行），结论 **13 in ／ 12 partial ／ 0 不符**；§6 与 §9 旧数字已标注取代。**分工差异已由方案变更 r2 裁定**（`artifacts/B05/plan-change-r2.md`，一审 PASS/0）：方案 §9 M2 出口与 §10.3 跨批三列已把 B05-R3 标签展示面与译文四态改记 M4，M2 保留词典数据、来源登记、旧行为复现与缺席反证。本轮施工期不动方案，裁定后在方案正文落地。
- **代码 10 条（M2S-02…07、09…12）**：
  - M2S-02 菜单真实开合：`theme.js:9/13` 显式注册 VMenu/VList/VListItem/VListItemTitle/VChip；`CardContextMenu.vue` 改为页面级单菜单（`v-model`＋`position-x/y` 真实消费），`WaterfallPage.vue:38` 单一宿主（`:67 ctx` 锚点），Esc 关闭。探针：右键前 `realMenus=0`、右键后 `=1` 且菜单框偏移 `dx=0,dy=0`、Esc 后 `=0`。
  - M2S-03 窗口按实际偏移：`layout-model.js:41 placeColumns`／`:59 visibleFlags`，`WaterfallMasonry.vue:72/75` 消费；1280×900 滚到 2500，`VIRTUAL_VISIBLE_UNRENDERED=[]`（长图容器覆盖视口即有卡）。
  - M2S-04 页级定位：`WaterfallPage.vue:220` 下发 `pageKey` → `routes.js:101` → `view.js:60` → `repository.js:103-110` 按「该作品该页」匹配（不做首个有文件回退）。探针：p1 点击 spawn 实参＝`100 p1 artistA.png`。
  - M2S-05 角度按卡片身份：`waterfall-model.js:42 cardInstanceKey`＋`preview-model.js:16/21`。探针：点 p0 后 `["matrix(0,1,-1,0,0,0)","none"]`（p1 仍 0°）。
  - M2S-06 `pageCount` 出料：`snapshot.js:19` 随 head 出料，`WaterfallPage.vue:134` 只消费。探针：45 张首屏 `items=40 / pageCount=2 / loadMore=1`，点击后 `items=45 / loadMore=0`。
  - M2S-07 跳页失败可见原因：`WaterfallPage.vue:165` catch 写同一 `refreshError`（与刷新失败同一提示条）。探针：注入 500 → `refreshError=1`、文案含 `HTTP 500`、旧页卡保留。
  - M2S-09 导出格式单一实现：删除 `prefs.js exportBlacklist`（及其测试用法），唯一实现＝`BlacklistModal.copy`（真实消费者）。`grep -rn exportBlacklist src`＝0。
  - M2S-10 已删除态单一实现：删除 `filter.js` 的 `DELETED_LABEL/isDeleted/deletedLabelOf`（无生产消费者），UI 侧 `waterfall-model.statusBadge` 为唯一判定/文案。`grep -rn "DELETED_LABEL\|isDeleted\|deletedLabelOf" src`＝0。
  - M2S-11 chip 回原件构件：`BlacklistModal.vue:16-27` 改 `v-chip label small outlined close`，样式仅 `margin-bottom:4px`（`:179`）；删除借用搜索框底色的 `chipBackground` token。探针：`background=rgba(0,0,0,0)`、`border=1px solid`、含 `.v-chip__close`。
  - M2S-12 旋转按钮图形：`CardActions.vue:26-28` 内联冻结原件 `:2469` 的 `mdiRotateRight` path（`:42`，416 字符逐字），前景 `:59-63` 经 `waterfall-model.adaptiveForeground` 随底色明暗自适应。探针：`tag=svg / pathLen=416 / text="" / color=rgb(0, 29, 53)`。
- **公开面（M2S-08）**：删除 `external-links.tagHref` 与整份 `tag-cn.js`（`loadTagCN/tagTextOf/tagTextsOf`）及其单测；词典数据与来源登记保留（数据文件在册、旧行为复现与页面缺席反证属数据可用性证据）。`grep -rn "tagHref\|loadTagCN\|tagTextOf\|tagTextsOf" src`＝0；seq 2/41/51 缺段写明「随详情标签区在 @B05/M4 重建，并按冻结原件 :9283/:9287 区分 Y `/post?tags=` 与 D `/posts?tags=`」。
- **新增/改写用例名**（全部实跑绿）：`waterfall.spec.js::'2 无新增搜索模块'`（改写：右键前 0 容器 → 右键后按坐标出现 → 项点击关闭 → Esc 关闭）、`::'118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）'`、`::'121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）'`、`::'664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0'`、`::'24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）'`；`rotate-download.spec.js::'REQ-D019-1 断言7：旋转按钮为原件同形图标＋亮底取深色前景（暗底分支见单测；M2 无真实图像明暗输入）'`、`::'REQ-D019-1 多页：p0 旋转后 p0 为 90°、p1 仍 0°（角度按卡片身份）'`；`layout-model.test.js::'664 可见窗口'`（改写为手写列内几何，不再用同一平均公式自证）；`waterfall-model.test.js::'646 卡片身份…'`、`::'REQ-D019-1 前景自适应…'`（新建）；`blacklist.spec.js::'4 黑名单UI段…'`（chip 计算样式断言）；`external-links.test.js::'2 来源作品页直达'`（去 tagHref）。
- **gate（r2 复跑，原文 `evidence/m2-fix-r2-gate.txt`）**：`node --test` **936 tests / 935 pass / 0 fail / 1 skip**；`npx playwright test tests/e2e/waterfall` **35 passed / 0 failed**；全量 e2e **265 passed / 2 skipped**；四校验器末行 PASS（`PASS ZERO-READER keys=866`）；钩子口径 `CODE_COUNT=0`（`ALL_COUNT=2` 均为登记数据文件）；指纹 `FILE=397 BYTES=26286 SHA=db42c13b…38d4`。行为探针原文 `evidence/m2-fix-r2-probe.txt`。
- **五项自证（r2 终态）**：
  1. **功能完整**：12 条阻断逐条有改后位置＋实跑输出（探针＋用例）；25 行判定与缺段按 §2 对齐（13/12/0）；未交付实体全部有 `@B05/M3｜M4｜M5`／`@B06` 归属。**成立。**
  2. **模块化**：改动均落既有职责文件（无新增源码文件，净删 1 个；只新增 1 个单测文件 `waterfall-model.test.js`；无新层）；`placeColumns/visibleFlags`、`cardInstanceKey/adaptiveForeground` 为无 DOM 纯函数并被单测独立覆盖；`PRE-COMMIT` 口径 `CODE_COUNT=0`。**成立。**
  3. **禁止补丁套补丁**：定位＝既有 reveal 链加页级身份；分页＝服务端权威快照出料；导出格式与已删除态各收敛为唯一实现；菜单＝既有单一 v-menu 注册后真实消费；无覆写/旁路/兼容层。**成立。**
  4. **禁止给不存在的东西加判定**：删除 5 个零生产消费者导出（`tagHref`、`loadTagCN/tagTextOf/tagTextsOf`、`exportBlacklist`）与 2 组无消费者声明（已删除态 3 个声明）；`pageCount` 条件消费真实出料字段（探针 `pageCount=2`，条件可成立）；未新增空按钮/回退分支。**成立。**
  5. **必须留下良好的修改空间**：角度/身份/页级键统一由 `cardInstanceKey` 构造；菜单项扩展只改一个模板；token 删除后 `verify-readers keys=866`（无新增零读者键）；每处改动为单点职责。**成立。**
- 记账不动：`fill.json` / `rule-table.md` / `sources/frozen/` / 既有审核报告本轮未改。

## 11. r3 整改后补正（二审增量 r2 FAIL/3，见 `m2-second-review-r2.md` §3；逐条改动与证据见 `m2-fix-r3.md`）

**与二审报告冲突处**：无。三处判定与 §3 一致；仅两点执行口径说明：① M2S2-01 采用在途不重复发起（「已完成」半经一审 r5 判为死分支，r4 已删——见 `m2-fix-r4.md` §1；该关系由模板末页入口保证），未用 Set 清洗、未另存分页状态；② M2S2-03 保留按亮度阈值计算，未降格为固定色二分，只去掉非法输入回退与 `relativeLuminance` 导出。

- **M2S2-01（重复追加）**：`WaterfallPage.vue:68` 增 `pendingPage`（在途目标页）；`:158` 在既有 `seekTo` 内判「在途 → 直接返回」，`:173` finally 清标记（r4 起无「已完成」判据：末页入口由模板 `:22` 的 `v-if` 收起）。红态（r3 时临时移除在途守卫与现已删除的「已完成」行并重建）`paging.spec.js:32` 处 `toHaveCount(45)` 实测 `Expected: 45 / Received: 50`；绿态同用例通过，探针 `DOUBLE_MORE={"items":45,"unique":45,"page":2,"pageCount":2,"pendingPage":null}`、`PAGE_REQUESTS=1`。
- **M2S2-02（零消费端点）**：删除 `GET /api/waterfall/tag-cn`（`routes.js` 头注释改为「随 M4」、删 `readFileSync` import、删 `tagCNMapping` 与路由项）；`main.js:310` 注释改「端点随 M4」；`m7-negatives.test.js:127` 读面清单删去 `/tag-cn`。探针 `TAG_ENDPOINT=404`；数据文件仍在（`DICT_FILE_KEYS=11790`，388749 B），`sources/SOURCE_RECORD.json:114` 登记未动，`evidence/old-translation-repro.md` 保留。`tag-display.spec.js:23` 的「41 保留原文」删去端点直取，只留页面缺席反证（无 `[ 译 ]` 形态、无 `.img_detail_tag`/`tag-*` 构件、卡内无标签文本）。**§1 交付面「数据与接线」行、§3 的 `routes.js` 行、§10 的 seq 41 记录（`:99`）与 M2S-08 记录（`:111`）中凡称「端点在 M2 已建／端点 200／有 e2e 直取」的描述，均以本节为准**（旧段保留 r2 时点记录，不再作为交付面依据）。
- **M2S2-03（非法输入回退）**：`waterfall-model.js:47-49` `relativeLuminance` 收回模块私有、只按 tokens 实际写法（`#rgb`／`#rrggbb`）解析，删 `rgb()/rgba()` 解析、通道长度/有限值检查与钳制；`:61` 只保留 `adaptiveForeground` 一个公开面，注释删去「无法解析按暗底处理」。单测只锁两支：`#dcdcdc → #001d35`、`#000 → #fff`（`assert.notEqual` 锁「随底变化」）。探针 `MODEL_EXPORTS` 无 `relativeLuminance`，`FOREGROUND={"light":"#001d35","dark":"#fff"}`；e2e 亮底实色断言仍绿。
- **体积拆分（规则 2 触发）**：r3 用例使 `waterfall.spec.js` 达 20753 B（钩子口径超限），按功能边界把「分页与页级定位」四例（118/119、121、664、24 多页）拆到 `tests/e2e/waterfall/paging.spec.js`（6790 B），`waterfall.spec.js` 回 14284 B；断言与用例名逐字未改。全量 `CODE_COUNT=0`。方案 §14.2 的 T/E 清单件数已由主控同步（变更 r4：T/E 12 行；变更 r4b：全表 34 件）。
- **记录**：`m2-seq-table.md` seq 41 行证据列改为「数据文件＋来源登记＋旧行为复现＋页面缺席反证」，缺段补「端点随 M4」；行 24/30 的用例文件指针改 `paging.spec.js`（改用例名不变，避免文档指向已移动文件）。`m2-fix-r2.md` 为 r2 时点记录，其 `waterfall.spec.js::…` 指针按当时属实保留。
- **gate（r3 复跑，原文 `evidence/m2-fix-r3-gate.txt`）**：`node --test` **936 tests / 935 pass / 0 fail / 1 skip**；`node node_modules/@playwright/test/cli.js test tests/e2e/waterfall` **35 passed**；全量 e2e **265 passed / 2 skipped**；四校验器末行 PASS（`PASS ZERO-READER keys=863`）；钩子口径 `ALL_COUNT=2 / CODE_COUNT=0`（两件 `.json` 登记数据）；指纹 `FILE=398 BYTES=26348 SHA=f0f71159…80ab`（+1 文件＝拆分出的 `paging.spec.js`）。行为探针原文 `evidence/m2-fix-r3-probe.txt`；红/绿对照原文 `evidence/m2-fix-r3-red.txt`、`m2-fix-r3-green.txt`。
- **五项自证（r3 终态）**：
  1. **功能完整**：三条阻断各有改后位置＋实跑输出；25 行判定仍 13/12/0，seq 41 缺段去向按 r3 修订；未交付实体仍全部有 `@B05/M4｜M5`／`@B06` 归属。**成立。**
  2. **模块化**：改动落既有文件（`WaterfallPage.vue`、`routes.js`、`waterfall-model.js`、`waterfall.spec.js`），无新层；唯一新增文件是按功能边界拆出的 `paging.spec.js`（规则 2 触发），拆分后两文件 14284／6790 B，`CODE_COUNT=0`。**成立。**
  3. **禁止补丁套补丁**：重复提交由既有 `seekTo` 的单一提交点收口，无追加后清洗、无第二份页状态；端点删除而非旁路；亮度保留单一实现、无固定色二分。**成立。**
  4. **禁止给不存在的东西加判定**：本轮为**减少**公开面——删 1 个零生产消费者端点（含其读取与错误分支）、删 1 个仅供单测的导出、删非法颜色回退合同与其单测断言；未新增任何公开面或兜底分支。**成立。**
  5. **必须留下良好的修改空间**：分页在途关系一处（`pendingPage`＋在途守卫；末页由模板 `v-if` 收起入口）即可扩展 M3 页码跳转；端点删除后 M4 建 `tag-cn.js` 与端点时按方案 §9:529 同批出现，不背历史包袱；`adaptiveForeground` 单点承接 B06 真实图像明暗。**成立。**
- 记账不动：`fill.json` / `rule-table.md` / `sources/frozen/` / 既有审核报告本轮未改；方案未改（端点归属与 §14.2 文件计数由主控改）。

## 12. r5 整改后补正（二审增量 r3 FAIL/1，见 `m2-second-review-r3.md` §3.1；逐条改动与证据见 `m2-fix-r5.md`）

**与二审报告冲突处**：无。M2S3-01 的事实、冲突项（G-CAND-122）与修法边界均按 §3.1 执行；M2S3-02 属方案表头措辞，与本节实现无关，方案由主控改。

- **M2S3-01（旧分页响应覆盖新筛选视图）**：`WaterfallPage.vue:162` 在发起前记请求归属 `{viewId, version}`（取自 `this.wf`；`setWaterfallView` 仍是唯一写入点，未新造「当前视图」状态）；`:171-175` 提交前判「响应 viewId/version ≠ 归属，或当前 `wf.version` 已不是归属」→ 整份丢弃（不写 items/pageCount/page、不 `writeAnchor`、不 `scrollTo`）；`:182` 失败分支同样按归属判，旧视图失败的提示不写进新视图。同视图双击仍由 `pendingPage` 拦、同视图失败仍按 G121/G122 提示，行为未变。
- **新用例（加入既有 `paging.spec.js`，未新建 spec）**：`::'121/122 旧视图在途页不得回滚新筛选（G-CAND-122）'`（`:137`）、`::'121/122 旧视图在途页失败不写入新视图提示（G-CAND-122）'`（`:178`）。两条都用真实 UI：45 张首屏 → 点「加载更多」（`page.route` 挂起该真实响应）→ 点 `filter-strict` → 等 `/refresh` 提交新版本 → 放行旧响应。断言：`wf.version` 仍为新版本、`items` 仍 40、`page` 仍 1（`items=45/page=2/version=1` 是红态实测值）；第二条断言旧视图 500 不产生 `waterfall-refresh-error`。
- **红→绿**：红态（未修代码、dist 为 r4 包）`paging.spec.js:171` `toEqual` 差异 `- items 40 / page 1 / version 2` ＋ `+ items 45 / page 2 / version 1`；第二条 `getByTestId('waterfall-refresh-error')` `Expected: 0 / Received: 1`。修后同两例 `2 passed (6.6s)`。原文 `evidence/m2-fix-r5-red.txt`、`m2-fix-r5-green.txt`。探针：`AFTER_STALE_SUCCESS={"version":2,"page":1,"items":40,...}`、`SAME_VIEW_FAILURE.refreshError="HTTP 500"`、`AFTER_STALE_FAILURE.refreshError=""`（`evidence/m2-fix-r5-probe.txt`）。**（r6 更正）** 上述三条件中的 `payload.viewId/version` 两条恒假，r6 已删，现行为单一 `ownerVersion` 判据（见 §13）。
- **既有用例零改动**：`paging.spec.js` 原 4 例行号仍为 `7/46/69/97`（`--list` 原文，与 r3/r4 记录逐字相同），新例只在 `137/178`；`waterfall.spec.js` 本轮未写（mtime 02:57）；waterfall 全量由 35 例增至 **37 passed**。
- **记录层**：`m2-seq-table.md` 本轮**未改**——25 行不含 121/122（其义务随 seq 114/115），行 42 的 `paging.spec.js` 指针 r3 已就位；25 行判定仍 13/12/0。`M2S3-02`：方案 §14.2 表头「34 件测试＋夹具」的计数名词不准确（34＝T/U 13＋T/I 9＋T/E 12 常规测试，另有 T/E 后发 1、fixture 3、既有增量 1，全表 39 行），属方案侧表述，与本轮代码改动无关，本单不动方案。
- **gate（r5 复跑，原文 `evidence/m2-fix-r5-gate.txt`）**：`node --test` **936 tests / 935 pass / 0 fail / 1 skip**；waterfall e2e **37 passed (18.6s)**；四校验器末行 PASS（`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=863`）；钩子口径 `ALL_COUNT=2 / CODE_COUNT=0`（`paging.spec.js` 6790 → **10408 B**，仍 <20000）；指纹 `FILE=398 BYTES=26348 SHA=1e5589cb…eabf`。
- **五项自证（r5 终态）**：
  1. **功能完整**：G-CAND-122 有落地位置＋红→绿＋探针三段证据；同视图既有义务（双击一次、失败提示）未回归。**成立。**
  2. **模块化**：改动只在既有 `seekTo` 一处归属判断，无新文件、无新层；`CODE_COUNT=0`。**成立。**
  3. **禁止补丁套补丁**：不是在 `applyView` 后清洗或被覆写，而是在唯一提交点用请求归属拒绝过期结果；无缓存、无旁路。**成立。**
  4. **禁止给不存在的东西加判定**：判据两侧都是 store 唯一写入的 `wf.version`（当前值 vs 请求发起时的值）；未加时间戳猜测、未新增公开面。**（r6 更正）** 原句把「服务端返回的 `viewId/version`」列为判据事实，与实物不符——服务端对版本不符一律 409、成功载荷必然回显请求值，那两条析取项恒假，已由 r6 删除（见 §13）。
  5. **必须留下良好的修改空间**：归属判据＝一个局部数值 `ownerVersion`＋成功/失败两条同形早退（r6 收窄后的现状），M3 页码面复用同一处；记录层只加对应小节，同一事实不在多处重复。**成立。**
- 记账不动：`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告本轮未改；方案未改（M2S3-02 由主控改）。

## 13. r6 整改后补正（一审增量 r7 FAIL/1，见 `m2-first-review-r7.md` §6.1；逐条改动与证据见 `m2-fix-r6.md`）

**与一审报告冲突处**：无。M2R7-01 的事实（前两条析取项恒假）、边界（只保留请求时版本这一事实）与最小修法均按 §6.1 执行；M2R7-02/03 按非阻断观察登记，不改代码。

- **M2R7-01（`stale` 判据前两条恒假）**：`WaterfallPage.vue:161` 只记一个局部数值 `const ownerVersion = this.wf.version;`（删去 `owner.viewId`）；`:170` 成功分支 `if (this.wf.version !== ownerVersion) return;`；`:176` 失败分支同一条判据。删去 `payload.viewId !== owner.viewId`、`payload.version !== owner.version` 两条与注释「响应不属于发起视图」半句。依据：请求由 `pageQuery(this.wf, page)` 与 `ownerVersion` 同 tick 读同一 `this.wf`；服务端 `snapshot.js:53-62` 对版本不符一律 `{ok:false,'stale_view'}`、`routes.js:64` 转 409，成功载荷的 `viewId/version` 必然等于请求值。未新增时间戳、请求序号、页缓存、第二份视图状态或 `items` 后置清洗。
- **M2R7-04a（行号）**：`m2-fix-r5.md` §1.1 表两处按 r5 时点实况改为 `:169-175`／`:179-183`，并在表后注明 r6 后同一块的现行为 `:161`／`:170`／`:176`。
- **M2R7-04b（方案字节）**：方案实测 **147006 B**（sha256 前缀 `78da6a8b…`，无 BOM）；派单记的 147098 为主控笔误，已按实测改记。
- **M2R7-02（一审记观察 → 二审 r4 升阻断，r7 已修）**：两次刷新响应乱序可使 `wf.version` 回退——`WaterfallPage.vue:186-199`（`onStrictChange` 每次点击都 `await refreshView()`，无在途互斥）、`:203-226`（`refreshView` 提交无归属判）。属**既有行为**（r4 起同形）；一审 r7 记为观察，**二审 r4 §5.1 已升为阻断 M2S4-01**（乱序回滚版本致随后正常「加载更多」被判 `stale_view`→409），**本轮已修复**——`refreshView` 提交按服务端快照版本单调性收口，见 §14。
- **M2R7-03（观察，不改代码）**：旧分页在途时新视图的「加载更多」点击被 `pendingPage` 吞掉（`:158`），需再点一次；不产生错数据，属单飞锁副作用，留待 M3 参考。
- **记录层**：`m2-seq-table.md` **本轮未改**——25 行不含 121/122（其义务随 seq 114/115），判定仍 13/12/0；`m2-fix-r5.md` 的 `:168-175`→`:169-175`、`:178-182`→`:179-183` 与两处自证已就地更正（不留追加式更正段）。
- **gate（r6 复跑，原文 `evidence/m2-fix-r6-gate.txt`）**：`node --test` **936 tests / 935 pass / 0 fail / 1 skip**；waterfall e2e **37 passed (18.2s)**（原 4 例仍 `7/46/69/97`，r5 两例仍 `137/178`）；四校验器末行 PASS（`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=863`）；钩子口径 `ALL_COUNT=2 / CODE_COUNT=0`；指纹 `FILE=398 BYTES=26348 SHA=4238a67d…0132`。探针原文 `evidence/m2-fix-r6-probe.txt`：`COND_HITS=1`（只 `this.wf.version !== ownerVersion` 命中）、`AFTER_OLD_PAGE_RESPONSE={"version":2,"viewId":"wf-1-1700000000000","page":1,"items":40}`。
- **五项自证（r6 终态）**：
  1. **功能完整**：G-CAND-122 的旧成功/旧失败两条仍被挡（探针 + r5 两例 e2e 全绿）；同视图双击一次、失败提示、末页入口收起均未回归。**成立。**
  2. **模块化**：只改既有 `seekTo` 内的判据形态，无新文件、无新层；`CODE_COUNT=0`。**成立。**
  3. **禁止补丁套补丁**：同一规则仍只有 `seekTo` 一个提交点，判据由三条收为一条，`applyView` 仍唯一写入 items/page。**成立。**
  4. **禁止给不存在的东西加判定**：本轮为**减少**判定——删去两条在本契约下不可能为真的析取项与误导性注释半句；未新增任何判据或回退。**成立。**
  5. **必须留下良好的修改空间**：归属事实只由一个 `ownerVersion` 表示（同一事实不再两处表示）；M3 页码面复用同一处。**成立。**
- 记账不动：`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告本轮未改；`tests/` 零写入；方案由主控改。

## 14. r7 整改后补正（二审增量 r4 FAIL/1：M2S4-01；见 `m2-second-review-r4.md` §5.1；逐条改动与证据见 `m2-fix-r7.md`）

**与二审报告冲突处**：无。M2S4-01 的事实（乱序刷新回滚版本 → 随后正常「加载更多」409）、原件依据（G-CAND-118/119/122、PF-080）与最小修法边界均按 §5.1 执行；M2R7-03 按 §5.2 维持观察，本轮不改。

- **M2S4-01（乱序刷新回滚版本）**：`WaterfallPage.vue:206` 发起前记归属 `const ownerVersion = this.wf.version;`；`:218` 成功分支按服务端快照版本单调性判——`if (payload.version < this.wf.version) return;`（小于已提交版本＝已被更新的刷新取代，整份丢弃：不 `applyView`、不清 `refreshError`、不改 `state`；相等＝同一版本重复提交，按幂等接收，写入的是同一份快照）；`:223` 失败分支 `if (this.wf.version !== ownerVersion) return;`（期间已有新刷新提交，旧错误不写进当前提示）。未改 `onStrictChange` 串行化、未加 `pendingRefresh` 之类 data 字段、未在 `applyView` 内做版本比较（提交职责仍在调用方，`applyView` 仍是唯一写入点）。
- **顺序性自证（两组到达序）**：探针（仓外脚本，真实服务＋Chrome，两场景各起独立环境）原文 `evidence/m2-fix-r7-probe.txt`——
  - (a) 先 R1(v2) 后 R2(v3)：`ORDER_A_AFTER_R1={"version":2,"strict":"strict",...}` → `ORDER_A_FINAL={"v2":2,"v3":3,"version":3,"strict":"lenient","page":1,"items":40}`，两者都提交、终态 v3。
  - (b) 先 R2(v3) 后 R1(v2)：`ORDER_B_OLD_ARRIVED={"v1":2,"version":3,"strict":"lenient",...}`（旧响应到达后版本仍 3，未回滚）；随后 `LOAD_AFTER_REFRESH_RACE={"status":200,"version":3,"strict":"lenient","page":2,"items":45}`（修前同场景 `status=409`、`version=2`）。
- **新用例（加入既有 `paging.spec.js`，未新建 spec）**：`::'118/119 乱序刷新不得回滚视图，加载更多仍可用'`（`:215`）。真实 45 张服务＋真实「严格」「宽松」按钮；`page.route` 只延迟第一个 `/refresh` 响应（`route.fetch()` 取服务端真实响应再挂起，不伪造 JSON）；断言旧响应到达后 `{version: 新版本, strict:'lenient', items:40}`，随后点「加载更多」断言响应 **200** 与 45 张、末页入口收起。红态（dist 为 r6 包）：`- "version": 3 / + "version": 2`（`paging.spec.js:254`）；修后 `1 passed (4.9s)`。原文 `evidence/m2-fix-r7-red.txt`、`m2-fix-r7-green.txt`。
- **既有 6 例零改动**：`paging.spec.js` 原 6 例行号仍为 `7/46/69/97/137/178`（与 r3—r6 记录逐字相同），新例只在 `215`；`waterfall.spec.js` 本轮未写；waterfall 全量由 37 例增至 **38 passed (20.4s)**。
- **记录层**：`m2-seq-table.md` **本轮未改**——25 行（`2/5/6/14/15/17/18/19/20/21/22/24/25/32/36/38/41/42/43/47/48/51/57/75/1040`）不含 118/119/121/122，无「分页/刷新交错」证据列可补，也不新增行；判定仍 13/12/0。§13 的 M2R7-02 条目已改判「升阻断并本轮修复」。
- **gate（r7 复跑，原文 `evidence/m2-fix-r7-gate.txt`）**：`node --test` **936 tests / 935 pass / 0 fail / 1 skip**；waterfall e2e **38 passed (20.4s)**；四校验器末行 PASS（`PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=863`）；钩子口径 `ALL_COUNT=2 / CODE_COUNT=0`（`paging.spec.js` 10408 → **13403 B**）；指纹 `FILE=398 BYTES=26348 SHA=0b91ceb5…6762`。
- **五项自证（r7 终态）**：
  1. **功能完整**：M2S4-01 有落点（`:206`／`:218`／`:223`）＋两组到达序探针＋红→绿 e2e（含 200 直证）；G-CAND-118/119 的「合法加载更多」在同一筛选会话内恢复。**成立。**
  2. **模块化**：只改既有 `refreshView` 与既有分页 spec 尾部，无新文件、无新层；`CODE_COUNT=0`。**成立。**
  3. **禁止补丁套补丁**：提交关系收在 `refreshView` 单一提交点，`applyView` 仍是唯一写入点；无后置覆写、无队列、无兼容层。**成立。**
  4. **禁止给不存在的东西加判定**：判据消费的是服务端真实 `payload.version`（`snapshot.js` 唯一分配、单调递增）与 store 唯一写入的 `this.wf.version`；两个分支各有真实重叠消费者（红→绿实测），不是恒假项，也未给 M3 预建队列。**成立。**
  5. **必须留下良好的修改空间**：归属事实仍是局部常量＋一次比较，M3 页码面复用同形写法；记录层就地改，无追加式更正段。**成立。**
- 记账不动：`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告本轮未改；`tests/e2e/waterfall/waterfall.spec.js` 未写；方案由主控改。
