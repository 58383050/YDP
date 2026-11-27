# B05 施工 M2 · 一审 r3（全量——增量 PASS 后的补全量轮）

判据＝项目最高要求（原文，一字不改，见 r1 报告所引）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**；勾选表逐行判终态只在 B00—B12 全部施工完成后一次性执行，**不作为单批收口条件**。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

本席为**一审同会话续办**（r1 全量 FAIL/6 → 整改 r1 FIX:6/6 → r2 增量 PASS/0 → 本轮全量）。按审核矩阵，**增量 PASS 后补一次全量，全量 PASS 才算收口**，本轮即该次全量。**不沿用 r1/r2 结论**，25 条逐条重判；r2 六条闭合按新树快判复确认（§1.5）。

**判定对象**：命名候选 `FILE=398 BYTES=26332 SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b`（`＝7ef1c3bb…951` ＋ O-09 两行死声明删除，主控已复算一致）。本轮全量判定是唯一权威；`m2-second-review-r1.md`（来源未授权，SECOND_REVIEW: FAIL/12）12 条发现仅作线索，逐条独立复核（§3），其结论与裁定一律不作数。

---

## 1. 候选指纹复算（开工／收工）+ 判定对象与过程异常

### 1.1 指纹复算（工具 `node D:/tmp/b05-fp.cjs`，算法＝src+tests 全文件、路径升序、`sha256[:16] + 8 位右对齐字节 + 两空格 + relpath`，按 `\n` 连接并带尾换行，再取 sha256）

```
[开工 01:14]  FILE=398 BYTES=26332  SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b   (×2 一致)
[收工 01:36]  FILE=397 BYTES=26286  SHA=2015554af2338e653b28655ae0a6105cec528d7ee6af4bdc959bc399329dc8e2   (×2 一致)
```

开工 ×2 与主控命名候选**逐字节一致**；收工 ×2 自稳，但**开工≠收工**。两端各自自稳、收工不等于开工，原因见 §1.2／§6 观察项 O-PROC：窗口内存在**来源未授权的会话外并发整改**，本席未改任何 `src/`/`tests/`/账目/方案/既有报告文件（只读审核；唯一外部动作是核对一次进程身份，未停任何进程）。按派单 §2「未授权来源的产物结论与裁定一律不作数」及 r2 §1.3 先例，**该并发整改不纳入本轮判定**；本轮唯一权威对象是命名候选 `d4cbf3af…021b`。

### 1.2 树的历史与 provenance（理解用，不改变判据）

```
8c76a485…8f19（M2 收工）→ r1 FAIL/6 → 整改 r1 红→绿 7ef1c3bb…951 → r2 增量 PASS
→ O-09 两行死声明删除（r1b）＝ d4cbf3af…021b（本轮命名候选，开工实测）
→ [审核窗口内 01:14—01:36] 会话外并发整改（plan-change-r2.md 01:14:47、construction-plan.md 01:14:25、
   9+ 产品文件 01:17—01:25 重写、tag-cn.js／tag-cn.test.js 删除、多条测试新增）
→ 收工实测 2015554af…c8e2（FILE=397）
```

指纹在窗口内多次漂移（观察到 `58a04750…`、`51a1db37…`、`f4fc6f97…`、`27feb478…`、`3f825380…` 等中途态），port 15199 上并发进程仍在启停 webServer（PID 53156→46560，单次核对非轮询）。`fill.json`／`rule-table.md`／`ledger/**` mtime 已核未被任何人碰过（construction-plan.md 01:14:25 的改动来自并发源，非账目）。

### 1.3 字节级证据来源

并发整改覆盖了 `r275-b05-m2-fix1` 的 file-history 快照目录，导致 r2 的 `D:/tmp/b05-i1b.cjs`（「当前树 + 覆写」混合重建 oracle）不再复现 `8c76a485`／`7ef1c3bb`（本次复算 BASE=`1955943161…`、FIX=`6862e043…`，均为混合态，非原候选）。本轮对命名候选的字节级证据改由三处共同支撑，均逐条内容比对定位：

- **01:17:11—01:20:02 写入的 `@v1` 快照**（＝并发整改各文件「改前」内容，即 `d4cbf3af` 内容）：`SNAPSHOT_TOTAL=69  IN_WINDOW_01_15_30=28`，`node D:/tmp/b05-r3-evidence.cjs` 用决定性正则逐条定位；
- **冻结原件** `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` L63/64/66 与 `:2469/:8810/:9283/:9287/:9609`（逐字节冻结，不可变，最权威）；
- **开工指纹 ×2**（直接观测到命名候选），以及本席在 01:14—01:17（整改前）对 `theme.js`／`CardContextMenu.vue`／`layout-model.js`／`WaterfallMasonry.vue`／`preview-model.js`／`WaterfallPage.vue`／`external-links.js`／`filter.js`／`waterfall-model.js`／`prefs.js`／`BlacklistModal.vue`／`CardActions.vue` 的即时读取。

### 1.4 gate 结论摘要（原文见 §5）

| 项 | 命名候选 `d4cbf3af`（主控/r2 口径） | 收工 live 树 `2015554af`（本轮亲跑） |
|---|---|---|
| `node --test` | 935/934/0/1（0 fail） | **1 FAIL**（`routes.test.js:79` 载荷形状断言漂移） |
| waterfall e2e | 29 passed（r2 两次干净复跑） | 两次亲跑被端口占用阻断（32/35 EXIT=127；第二次 webServer `already used`） |
| 四校验器 | 全 PASS | 全 PASS（EXIT=0） |
| size（代码扩展名） | count=0 | `CODE_FILES=378 COUNT_GT20K=0` |
| 指纹 | 开工 ×2 一致 | 收工 ×2 一致（≠开工，见 §1.1） |

**关键**：live 树自身 `node --test` 红、e2e 被并发进程端口占用，进一步印证 live 树是**在途不一致态**，不能作为收口依据；命名候选 gate 绿也**不等于功能绿**——本轮 12 条发现绝大多数正是「测试没覆盖到的行为缺陷／假绿」（如 M2S-02 菜单组件未注册但 E2E 假绿、M2S-06 首屏只播种 12 张故第二页入口从未被测）。

### 1.5 r2 六条闭合在新树复确认（快判）

| r2 闭合项 | 本轮快判 | 结论 |
|---|---|---|
| M2F-01/02（seq 2/41 判 partial） | 命名候选 `tagHref`／`tag-cn` 仍零 UI 消费（§3 M2S-08 前提取证）；本轮 25 行表独立重判仍为 partial | **成立，前提未变**（live 树删 `tag-cn.js`／改 `tagHref` 属并发整改，不纳入） |
| M2F-03（light/dark 遮罩同构原件 L66） | 冻结 L66 基态暗 .4／`.theme--light` 白 .4／`.posts-image-wh` #fff 复核一致；`WaterfallCard.vue` 无新增字色令牌 | **r2 已核、命名候选未变**；但其它构件基线单判见 §4（M2S-11/12 另计） |
| M2F-04（`resetRotation` 清零） | 全仓 `grep resetRotation` → 0 命中 | **r2 已核、新树未变** |
| M2F-05（refresh 失败保留旧画面） | `d4cbf3af` 的 122 用例（r2 亲跑绿）与 M2S-07 的 seekTo 是两条失败链 | **r2 已核**；seekTo 另计 R3F-06 |
| M2F-06（`displaySourceRow` 唯一谓词） | 前端有效行谓词仅 `waterfall-model.js:36` 一处，2 消费点（sourceIdDisplay/sourceWorkHref） | **r2 已核、命名候选未变** |

---

## 2. 义务表 25 条逐条全判（本表即本轮账目，主控据此回填）

义务表＝`D:/tmp/b05-m2-obligations.md`（机检 `EXPECTED=25 EXTRACTED=25`，唯一义务表）。判据同 r1：**判 `in` 的前提是该 seq 全部义务段有生产调用链＋可运行证据**；`partial/out` 写缺段与去向。用例名以 `artifacts/B05/evidence/m2-e2e.txt`（M2 收工 28 tests/28 passed）与命名候选单测清单为准；行号为命名候选／`@v1` 快照行号。

| seq | 承载 文件:行 | 用例名／命令（可运行证据） | 自跑结论 |
|---|---|---|---|
| 2 | `src/web/waterfall/external-links.js:13 sourceWorkHref`（消费 3 点：`WaterfallCard.vue:52`／`CardActions.vue:32`／`CardContextMenu.vue:33` → `window.open`）；`:21 tagHref` **零生产消费** | `T/U/external-links.test.js::'2 来源ID与标签原站直达'`；`T/E/waterfall.spec.js::'2 无新增搜索模块'` | **partial**：乙段源站直达生产链在；甲段 `tagHref`（有效标签→href）无消费，且对所有来源硬拼 `/post?tags=`（§3 M2S-08 / R3F-07）。缺段＝标签外链生产链＋跨来源分流 → `@B05/M4`（详情标签区） |
| 5 | `T/E/waterfall.spec.js:100 '5 无多图URL导出'`（DOM 0-hit 真枚举） | `m2-e2e.txt` 28 passed | **in**：甲 0 命中；「单图直达与外链保留随 seq 2」为跨行指针，随 2 的 partial 归属 |
| 6 | `T/E/waterfall.spec.js:105 '6 无标签文本导出'`（0-hit） | `m2-e2e.txt` 28 passed | **partial**：甲 0 命中；「既有标签展示…不受影响」不成立——全页无标签区（§3 M2S-01）。缺段＝标签展示位 → `@B05/M4` |
| 14 | `waterfall.spec.js:114 '14 无收藏星标'` | 同上 | **in**：甲 0 命中真枚举 |
| 15 | `waterfall.spec.js:119 '15 无随机入口'` | 同上 | **in**：甲 0 命中，未扩展至内部算法 |
| 17 | `waterfall.spec.js:124 '17 无构图筛选'` | 同上 | **in**：甲 0 命中，封面比例随 `WW/LAYOUT` |
| 18 | `waterfall.spec.js:129 '18 无时间区间筛选'`；`T/U/sort-key.test.js::'667 全局旧到新PYD稳定ID'`；生产链 `view.js compareWorks` | `node --test --test-name-pattern='667 全局旧到新PYD稳定ID'` → 1 passed（r2 E04 亲跑）；28 passed | **in**：甲 0 命中＋发布时间排序生产链在。**登记**：义务表写 `'667 发布时间排序'`，实际用例名为 `'667 全局旧到新PYD稳定ID'`（名称不符，r2 已登记） |
| 19 | `waterfall.spec.js:137 '19 无格式筛选'` | 28 passed | **in** |
| 20 | `waterfall.spec.js:142 '20 无大小筛选'` | 28 passed | **in** |
| 21 | `waterfall.spec.js:147 '21 无分辨率筛选'` | 28 passed | **in** |
| 22 | `waterfall.spec.js:152 '22 无评分筛选'` | 28 passed | **in** |
| 24 | `T/I/routes.test.js::'696 资源管理器定位'`；`WaterfallPage.vue:204 reveal` 仅传 `workId`；`view.js:59 locateRevealTarget(workId)`；`repository.js:52-56 sourcesOf(workId)` 取首个有 relPath 卡 | `m2-e2e.txt` 中 `'24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）'` | **partial**：本行只核「确认保留」，但被跟随的 696 链缺 `pageKey`，多页 p1 实际定位到 p0 文件（§3 M2S-04 / R3F-03）。缺段＝页级身份（pageKey）→ 本轮整改（不新增 FS、不另造定位） |
| 25 | `waterfall.spec.js:157 '25 无EXIF模块'` | 28 passed | **in** |
| 32 | `waterfall.spec.js:162 '32 无来源URL复制'` | 28 passed | **in**：甲 0 命中；外链随 seq 2（跨行指针） |
| 36 | `waterfall.spec.js:171 '36 无外部程序打开'` | 28 passed | **partial**：甲 0 命中；「内置预览与定位保留」之**内置预览**未交付（r2 已判） → `@B05/M4`；定位链缺陷另计 R3F-03 |
| 38 | `waterfall.spec.js:180 '38 无路径复制'` | 28 passed | **in**：甲 0 命中（M2S-04 定位错页对 24/36/38 的影响只计 R3F-03 一次，不重复阻断本行） |
| 41 | `src/web/waterfall/tag-cn.js:14 loadTagCN／:28 tagTextOf／:35 tagTextsOf`（**零生产消费**）；服务端 `GET /api/waterfall/tag-cn` | `T/U/tag-cn.test.js::'41 翻译四态与选文不跳变'`；`T/E/tag-display.spec.js::'41 保留原文'`；`artifacts/B05/evidence/old-translation-repro.md` | **partial**：四态仅单测造态、端点由 E2E `page.evaluate` 手取一次，**译文展示无生产消费链**（§3 M2S-08 / R3F-07）；标题/简介管理模块缺席可证。缺段＝真实标签渲染位 → `@B05/M4` |
| 42 | `waterfall.spec.js:185 '42 无低资源模式'` | 28 passed | **partial**：甲 0 命中；「虚拟瀑布流随 `WW/WM`」被本轮纯函数反例证伪——平均跨度窗口删除仍可见卡（§3 M2S-03 / R3F-02）。缺段＝虚拟窗口正确性 → 本轮整改（不加低资源开关／全量旁路） |
| 43 | `T/E/preview.spec.js:33 '43 无独立多页模式'` | 28 passed | **in**：甲 0 命中；预览导航随 692 跨批 |
| 47 | `waterfall.spec.js:190 '47 无最近浏览历史'` | 28 passed | **in**：甲 0 命中；GM-052/127/DPY 保留随 651/663/752 跨批 |
| 48 | `T/E/preview.spec.js:45 '48 无自动轮播'` | 28 passed | **in**：甲 0 命中；手动前后导航随 692 跨批 |
| 51 | `T/E/tag-display.spec.js:53 '51 无纠错词典'`（实测 `document.body.innerText`＋`[data-testid]` 真枚举 0-hit ＋ `PUT /api/ui-prefs/tag_correction_dict` → **404** 运行时断言） | `node` 复跑见 §3 M2S-01；28 passed | **in**：甲为**运行时**行为断言，非「源码存在即运行验收」。M2S-01 对本行的具体指控**不成立**（见 §3） |
| 57 | `T/E/preview.spec.js:56 '57 无图像复制'` | 28 passed | **in** |
| 75 | `T/E/preview.spec.js:64 '75 重启不恢复未关闭预览'`；`T/I/prefs-restart.test.js::'651 位置锚点'` | 28 passed | **partial**：甲缺席可证；`WW/PVM:restoreOnStartup` 未交付（r2 已判） → `@B05/M4` |
| 1040 | `T/E/tag-display.spec.js:74 '1040 标签展示位'`（B05-R3，`.img_detail_tag,[class*=tag_type_]` 等 0-hit） | 28 passed | **partial**：0-hit 只证「不新增位置／控件／卡片信息区」，**未证「旧有详情标签区继续显示」**（二者非同一命题，§3 M2S-01）；`WW/PVTB:tagChips` 零消费。缺段＝详情标签展示位 → `@B05/M4` |

**合计 25 条：17 in ／ 8 partial ／ 0 out**（partial：2、6、24、36、41、42、75、1040）。相较交付的 `m2-seq-table.md` 21 in／4 partial，本轮全量把 6、24、42、1040 四处「正向保留段」补判为 partial——即 §3 M2S-01 所称「负向枚举没有证明正向能力」的落表。凡判 `in` 者其全部义务段均有生产调用链或真 0-hit 运行时枚举证据；判 `partial` 者逐条写明缺段与 `@B05/M4`／本轮整改去向，无丢弃 seq。

---

## 3. 外部全量审核线索 M2S-01…12 逐条独立裁定

核法：每条自开文件／自跑命令判成立与否；成立者按本席新编号 `R3F-xx` 并入阻断，不成立者写实测理由。**不照抄、不因「已有结论」免验**。

### M2S-01 · 判定面：正向保留段漏判（21/4 不能作回填依据）— **成立（判定面），并入 25 行表，不单列开放阻断**

- 独立复核：`m2-seq-table.md` 21 in／4 partial 中，seq 6/1040 的「既有标签展示不受影响／旧详情标签区继续显示」是**正向保留义务**，但 `T/E/tag-display.spec.js` 的断言是 0-hit（证明「没有标签区」），与「继续显示旧标签区」不是同一命题（实测 `:74` 1040 用例断言 `.img_detail_tag,[class*="tag_type_"]` count 0、`[data-testid^="waterfall-tag"]` count 0）。负向枚举未证明标签展示／标签外链／前后导航／DPY 等正向能力。24/36/38/42 亦有行为反例（§2）。
- 实测理由（对本行的一处具体指控不成立）：M2S-01 称「51 原件明确排除『源码存在即运行验收』」——本席实跑 `tag-display.spec.js:53 '51 无纠错词典'`，其断言为 `document.body.innerText`＋`[data-testid]` 运行时枚举 0-hit ＋ `PUT /api/ui-prefs/tag_correction_dict` → `expect(res).toBe(404)` 运行时拒绝，**不是**「源码存在即运行验收」。故 seq 51 判 `in` 成立，M2S-01 对 51 的具体指控不成立。
- 处置：本轮 §2 的 25 行全量表即权威账目，已把 21/4 修正为 17/8；这是对**交付判定面**的即时更正，非需整改方修代码／测试的开放缺陷，故不另占一个阻断号。**成立部分已落表**。

### M2S-02 · 右键菜单组件未注册，实际没有菜单 — **成立 → R3F-01（主控已核成立）**

- 独立证据：`theme.js @v1`（`f73aeb83112cf907@v1`, 01:17:11）`:9 Vue.use(Vuetify, { components: { VApp, VAppBar, VBtn, VMain } })`——只注册 4 个；`CardContextMenu.vue @v1`（`f146f0b8764e7e73@v1`, 01:17:17）`:5-17` 用 `<v-menu>`／`<v-list>`／`<v-list-item>`／`<v-list-item-title>`，`:20 <script>` 未局部 import/register 这些组件。Vue 2 下未注册组件渲染为未解析自定义元素，`open/x/y` 无真正 Vuetify 菜单消费 → 右键菜单**生产不可用**。
- 假绿机理：E2E（与冻结原件 L66 的右键 v-menu 构件对照）只查 `data-testid` 点击后 visible，未证「之前隐藏／随后按坐标打开」，故通过不等于功能存在。违反第 1 项（GENERAL seq 1065 继承原右键行为）。

### M2S-03 · 平均跨度窗口删除仍可见卡 — **成立 → R3F-02（本席纯函数反例亲自复现）**

- 独立证据：`layout-model.js @v1`（`65c913aa203f829a@v1`, 01:18:19）`:41-52 virtualWindow` 用 `pitch = avgSpan + gapPx`、`firstRow/lastRow = ⌊scrollTop/pitch⌋±bufferRows`、`start/end = firstRow*columns … (lastRow+1)*columns`；`WaterfallMasonry.vue @v1`（`e04d6609dec14332@v1`, 01:18:28）`:70 avg = Σspans/spans.length`、`:81 const {start,end}=this.windowRange`、`layout()` 用 `rendered: i>=start && i<end` 配 `v-if` 移除卡。窗口按**平均跨度**估行距，未表达各卡实际占据区间。
- 亲跑反例（`node D:/tmp/b05-r3-m2s03.mjs`，导入逐字节复制的 `@v1` `layout-model.js`，2 列＝`columnCount(0,375)=2` 的真实窄屏）：
```
columnCount(0, 375) = 2
spans[0]=1500  spans[1..39]=5  total=40  avgSpan=42.375  columns=2
virtualWindow(...) => {"start":6,"end":40}
viewport = [800, 1400]
card0 real extent = {"i":0,"col":0,"top":0,"bottom":1500}
REAL visible indices = [0]
RENDERED indices     = [6,7,...,39]
VISIBLE_BUT_REMOVED = [0]
RENDERED_BUT_INVISIBLE_count = 34
VERDICT = M2S-03 REPRODUCED (a still-visible card is removed by v-if)
```
  长图卡 0 真实区间 `[0,1500]` 仍覆盖视口 `[800,1400]`，却被 `v-if` 移除，反而渲染了 34 张不可见卡。G-CAND-47 保留虚拟瀑布流 ≠ 删当前可见图；GM-197 只允许「只渲染当前可见附近卡片」。违反第 1 项。单测用同一平均公式作预期，未验证真实可见容器与渲染卡集合（假绿）。

### M2S-04 · 多页定位缺 pageKey，p1 定位到 p0 — **成立 → R3F-03**

- 独立证据：`WaterfallPage.vue` `:204` reveal 仅传 `workId`；`view.js @v1`（`283615db5a5b1ab2@v1`, 01:19:14）`:59-60 function locateRevealTarget(workId) { return repository.revealTarget(workId); }`；`repository.js @v1`（`fca344a4683c90da@v1`, 01:19:18）`:28 function sourcesOf(workId)`、`:52-56` 取**任意首个**有 relPath 的卡。渲染 key 已含 pageKey（`WaterfallMasonry.vue @v1:8` `:key="${workId}-${pageKey ?? 'single'}"`），定位链却只带 `workId` → 页级身份丢失。GM-022（seq 646）各页独立卡片。违反第 1 项（本 M 已交付的实际动作选错文件）。

### M2S-05 · 不同图片页共享旋转角度 — **成立 → R3F-04**

- 独立证据：`preview-model.js @v1`（`0455a3e4e4ab150d@v1`, 01:18:00）`:8 // 键＝workId`、`:13 rotationOf(workId)`、`:18 rotate90(workId)`；`WaterfallMasonry.vue @v1:8` 渲染 key **含 pageKey**、`:17 :angle="angleOf(entry.card)"`、`:104-105 angleOf(card){ return rotationOf(card.workId); }`；`CardActions.vue @v1`（`e8de9597aa071a75@v1`, 01:17:51）`:39 rotate90(this.card.workId)`。角度事实只以 `workId` 为键，两个不同图片页被当成同一角度事实（D019-1 `:22` 对应封面/详情图片实时旋转、D019-4 `:47` 当前显示角度、seq 646 各页独立）。违反第 1 项。

### M2S-06 · 分页消费未出料的 pageCount，加载更多永远不可见 — **成立 → R3F-05**

- 独立证据：`snapshot.js @v1`（`ebbca31ea395d883@v1`, 01:19:11）`:13 function head(snapshot,page)`、`:20-21` 只出 `pageCountKnown: snapshot.pageCountKnown / pageCountConfirmed: snapshot.pageCountConfirmed`，**不出 `pageCount`**（`:39` 内部 `pageCount` 从不外露）；`view.js @v1:63-71 currentHead()` 同样只转这两个 Known/Confirmed；`WaterfallPage.vue @v4`（`4f1b321ad1e8eae8@v4`, 01:19:06）`:22 <div v-if="pageCountKnown && page < pageCount" class="waterfall-page__more">`、`:131 this.pageCount = payload.pageCount ?? 0`（缺值恒置 0）。`page < 0` 永假 → 加载更多入口不可达。G-CAND-118/119 保留 PF-080 合法首次加载／加载更多；现有套件只播种 12 张，未覆盖第二页。违反第 1 项＋第 4 项（消费一个不存在的字段／不可达分支）。
- 旁证：收工 live 树因并发整改给 head() 补了 `pageCount`，其 `node --test` 立刻在 `routes.test.js:79` 的载荷形状断言转红（`actual` 多 `pageCount`、`expected` 无）→ 生产者/消费者契约不一致之实证。

### M2S-07 · seekTo 失败无用户可见原因 — **成立 → R3F-06（r1 O-11 升阻断）**

- 独立证据：`WaterfallPage.vue @v1:144-155`（实际在 seekTo 内）`catch { /* 失败保留旧页并给原因（G121）：非 ok 已在响应内如实报；此处不打断旧画面 */ }`——**catch 体内只有注释，无任何赋值／反馈**；`refreshError` 仅在 `refreshView` 写入（M2F-05 已闭合的是刷新链，不是 seekTo 链），不覆盖 seekTo。G-CAND-121 明文失败应「保留旧画面、给出原因、允许重试」；注释自称「已在响应内如实报」但无实现。违反第 1 项＋第 4 项（写了不兑现的判定）。r1 曾登记为 O-11（「25 条 seq 未覆盖 seek 失败态，登记待归属」），本轮全量按 G121 升为阻断。虽真实按钮先被 R3F-05 挡住，但 seekTo 是现有加载链责任，修入口不会顺带修掉本错误。

### M2S-08 · 四个公开函数零生产消费子图＋tagHref 硬拼 Y URL — **成立 → R3F-07**

- 独立证据：`external-links.js @v1`（`158004ffa6451a66@v1`, 01:18:34）`:21 export function tagHref(tag, originUrl)`、`:23 return new URL(`/post?tags=${...}`, originUrl)`——对所有来源硬拼 `/post?tags=`；`tag-cn.js:14/28/35` 的 `loadTagCN/tagTextOf/tagTextsOf` 与 `tagChips` 在 `src/` 零生产消费（全 src 非注释引用仅在定义／该死子图内部；`tagTextOf` 被 `tagTextsOf` 调用不算生产链）。违反第 4 项（「不放无调用方的公开面」「不为以后可能写回退」），亦使 seq 2/41/1040 的正向段只能判 partial。
- 冻结原件 `:9282-9289` 明证来源分流：`toTagsPage` 中 `if (store.isYKSite) window.open('/post?tags='+tag)`、`if (isDanbooruPage()) window.open('/posts?tags='+tag)`；全文件 `/post?tags=` 6 处、`/posts?tags=` 1 处、`mdiRotateRight` 3 处。tagHref 单源硬拼不能宣称跨来源正确。

### M2S-09 · 黑名单导出格式两份实现 — **成立 → R3F-08**

- 独立证据：`prefs.js @v1`（`c15ed5d9b57bb49f@v1`, 01:19:46）`:81 return (list ?? []).map((w)=>String(w)).join('\n')`（`exportBlacklist`），仅 `prefs-restart.test.js:65 assert.equal(exportBlacklist(['a','b']), 'a\nb')` 消费；`BlacklistModal.vue @v1`（`963ba3ef9408a507@v1`, 01:20:02）`:118 await navigator.clipboard.writeText(this.list.map((w)=>String(w)).join('\n'))`——**同一「名单→多行文本」格式两份独立实现**，生产走模态内联、领域用例测另一份（测试与生产分离）。违反第 3 项（同一业务规则一个权威实现）＋第 5 项（改格式须改两处）。

### M2S-10 · 已删除状态判定／文案双表示 — **成立 → R3F-09**

- 独立证据：`filter.js:8 isDeleted／:19 deletedLabelOf／:23 DELETED_LABEL`（M1 落地，在 `src` 无外部消费者，仅 `filter.test.js` 使用）；`waterfall-model.js @v1`（`6370eb976bc1c15d@v1`, 01:17:40）`:52-53 export function statusBadge(card) { if (card?.present === 0) return { label: '图片已删除', kind: 'deleted' }; }`——**同一「已删除态判定＋同文案」第二份权威**，E2E 只覆盖 UI 版。GM-026（seq 645）已删除可辨识状态。违反第 3 项＋第 5 项（小改文案牵动两套权威与两套不同测试）。r1 O1「M1 未核销」在本轮坐实。

### M2S-11 · 黑名单 chip 借用搜索输入框底色 — **成立 → R3F-10**

- 独立证据：`BlacklistModal.vue @v1:55-60` 注入 `'--wf-chip-bg': WF.chipBackground`；`:174-181 .blacklist-modal__chip { … border-radius:4px; background: var(--wf-chip-bg); /* L66 .theme--light .app-bar-tag-input 同款底 */ }`；`tokens.json` `chipBackground:#eaf1fb`（搜索输入框底色）。
- 冻结原件 L66：`.blacklist_combobox .v-chip{margin-bottom:4px!important}`——**该 chip 的唯一定制只有 margin-bottom**；`:8810` 真实黑名单 selection 为 `v-chip { label small outlined close }`（outlined＝solid 边框、非实底）。当前实现蓝实底、border 无，属「来自别类构件的视觉替换」，不是色值精度／文风。违反 AGENTS §0 视觉同类构件基线（最高要求 0）。`single-representation.test.js` 发现不了此类语义错位。

### M2S-12 · 旋转按钮以文字取代已锁定同形图标 — **成立 → R3F-11**

- 独立证据：`CardActions.vue @v1`（`e8de9597aa071a75@v1`, 01:17:51）`:16 <button … data-testid="card-rotate" @click="rotate">旋转</button>`——**只有「旋转」两字**；`m2-report.md` 把「动作图标以文字承载」标为 `[选择]`，理由「本工程未装载 mdi 图标字体，零新增运行时依赖」。
- 冻结原件 `:2469` `var mdiRotateRight = "M16.89,15.5L18.31,..."`——是**内联 SVG path 字符串，不是图标字体**；`:9609` `[_c("v-icon", [_vm._v(_vm._s(_setup.mdiRotateRight))])]` 为实际消费。故该 `[选择]` 的「未装字体」前提为假，且 D019-1 `:22` 明文要求与「查看大图」菜单旋转按钮**同一图形**（Locked），不得由 `[选择]` 覆盖。`:65` 固定 `maskTextColor` 未做封面明暗自适应前景，自适应义务未交付／未登记归属。违反最高要求 0 视觉基线＋第 1 项（按钮已交付但图形义务未了，不得改成「未来再说」却声明完整）。

### 线索裁定汇总

| 线索 | 裁定 | 本席编号 |
|---|---|---|
| M2S-01 | 成立（判定面，已落 §2 表）／对 51 的具体指控不成立 | 不单列阻断 |
| M2S-02 | 成立 | **R3F-01** |
| M2S-03 | 成立（纯函数反例亲跑） | **R3F-02** |
| M2S-04 | 成立 | **R3F-03** |
| M2S-05 | 成立 | **R3F-04** |
| M2S-06 | 成立 | **R3F-05** |
| M2S-07 | 成立（r1 O-11 升阻断） | **R3F-06** |
| M2S-08 | 成立 | **R3F-07** |
| M2S-09 | 成立 | **R3F-08** |
| M2S-10 | 成立 | **R3F-09** |
| M2S-11 | 成立 | **R3F-10** |
| M2S-12 | 成立 | **R3F-11** |

11 条实质缺陷（R3F-01…11）成立为阻断；M2S-01 作为判定面缺陷已由本轮 25 行表即时更正，不另占号。未因措辞／耗时／历史指纹／欠账未清零另计阻断；同一定位错误影响 24/36/38 只计 R3F-03 一次。**没有把任何「报告里有、实际跑不出」当作不阻断**。

---

## 4. 视觉基线逐构件对照（冻结原件 L63/64/66 + :2469/:8810/:9283-9287/:9609）

| 构件 | 冻结原件取值 | 命名候选实现 | 判定 |
|---|---|---|---|
| 多列原始比例（L63/64） | CSS Grid `grid-row-end: span var(--img-proportional-height)`，逐行流式 | `layout-model.js rowSpanOf`＋`WaterfallMasonry.vue` `span` 绑定；`B05-R5` 计算样式断言 | **一致**（但窗口算法缺陷见 R3F-02） |
| ~8px 间距（L64） | `--gap:8px` | `tokens.waterfall.cardGapPx:8`，`single-representation.test.js` 锁定唯一权威 | **一致** |
| 紧凑卡片／4px 圆角／gainsboro 卡底（L66） | `border-radius:4px`／`gainsboro` | `--wf-radius:4`／`--wf-card-bg:gainsboro`，`B05-R5` 计算样式 | **一致** |
| `.posts-image-type` 遮罩（L66） | 基态 `rgba(0,0,0,.4)`；`.theme--light .posts-image-type` 覆写 `rgba(255,255,255,.4)`（**不设字色**） | `WaterfallCard.vue:80-94` 基态暗 .4／`.theme--light` 白 .4；`tokens.json` 无新增字色令牌 | **一致**（M2F-03 已闭合，r2 已核） |
| `.posts-image-wh` 字色（L66） | `color:#fff` | `--wf-mask-text:#fff` | **一致** |
| `.img_detail_tag.tag_type_*` 色（L66） | 详情标签区配色 | 详情标签区随 `@B05/M4`，本批无该面 | **不涉及**（合法缺席） |
| `tagText: ${tag} [ ${tagCN} ]`（L66） | 标签中文括注形态 | `tag-cn.js` 译文函数零生产消费（R3F-07） | **未交付** → `@B05/M4` |
| 黑名单 chip（L66 `.blacklist_combobox .v-chip{margin-bottom:4px!important}`；`:8810` outlined chip） | 仅 margin-bottom:4px；`label small outlined close` | `.blacklist-modal__chip` 蓝实底 `var(--wf-chip-bg)=#eaf1fb`、`border-radius:4px`、无边框 | **偏离**（R3F-10）：借搜索输入框底色，引入新填充构件语义 |
| 旋转按钮图形（`:2469` mdiRotateRight path，`:9609` v-icon 消费） | 内联 SVG path，`v-icon` 渲染 | `<button>旋转</button>` 文字（R3F-11） | **偏离**（R3F-11）：以文字取代锁定同形图标；「未装字体」前提为假 |
| 标签外链来源分流（`:9283` Y `/post?tags=`／`:9287` D `/posts?tags=`） | 按 `isYKSite`／`isDanbooruPage()` 分流 | `tagHref` 单源硬拼 `/post?tags=`（R3F-07） | **偏离**（R3F-07） |
| hover／右键行为（L66、GENERAL 1065） | 原 v-menu 右键构件 | `theme.js` 未注册 v-menu/v-list/v-list-item → 菜单实际不渲染（R3F-01） | **偏离**（R3F-01）：假绿 |
| 新色系／新间距／新圆角扩散 | 禁止自造 | `tokens.json` Vuetify 默认 `#1976D2` 等未扩散（r2 已核）；但 `#eaf1fb` 被误用于 chip | **一处扩散**（R3F-10） |

结论：8px 节奏／原始比例／遮罩两主题／字色等主体构件一致，但 chip（R3F-10）、旋转图标（R3F-11）、标签外链分流（R3F-07）、右键构件（R3F-01）四处偏离基线，视觉基线**不通过**。

---

## 5. gate 亲跑原文（本席自跑，非作者自证）

```
=== 开工指纹 ×2 ===
FILE=398 BYTES=26332  SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b   ×2 一致
=== 收工指纹 ×2 ===
FILE=397 BYTES=26286  SHA=2015554af2338e653b28655ae0a6105cec528d7ee6af4bdc959bc399329dc8e2   ×2 一致
```

四校验器（收工 live 树亲跑，末行 + EXIT）：
```
=== V1 verify-batch-plan ===      PASS V1–V7                                    EXIT=0
=== V2 verify-schedule ===        PASS SCHEDULE（55 项 / 1120 条 / 后发 19）   EXIT=0
=== V3 verify-batch-table B05 === 统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
                                  PASS BATCH-TABLE B05                       EXIT=0
=== V4 verify-readers ===         PASS ZERO-READER keys=866                    EXIT=0
```

单文件体积（`node D:/tmp/b05-m2-size.cjs`，12 种代码扩展名）：
```
CODE_FILES=378 COUNT_GT20K=0
ALL_GT20K=2
  266981 .json src\server\pinyin-table.json
  388749 .json src\server\tag-cn.json
```
（2 件 `.json` 超限均为登记数据文件，方案 §14.2 `*) continue` 不进 size 机检；代码扩展名 `count=0` 成立。）

`node --test`（收工 live 树）：
```
NODE_EXIT=1
AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  actual:   [ 'anchor','items','page','pageCount','pageCountConfirmed','pageCountKnown','pageSize','totalKnown','version','viewId' ]
  expected: [ 'anchor','items','page',            'pageCountConfirmed','pageCountKnown','pageSize','totalKnown','version','viewId' ]
  at TestContext.<anonymous> (tests/integration/waterfall/routes.test.js:79:10)
```
（1 FAIL，来自并发整改给 head() 补 `pageCount` 后未同步载荷形状断言；命名候选本身 gate 为 935/934/0/1。）

waterfall e2e（收工 live 树，标准 config）：
```
[第 1 次] port 15199 被 PID 53156 占用；PW_EXIT=127，Running 35 tests 打印至 [32/35] 被截断，无汇总
[第 2 次] Error: http://127.0.0.1:15199/api/health is already used … (PID 46560)；PW_EXIT=1
```
两次均被并发进程在 15199 上启停的 webServer 阻断（未停任何进程、未改 config）。命名候选 e2e 以 r2 两次干净复跑 **29 passed／0 failed**（标准 config、fresh server）为准。

**gate 判读**：命名候选 gate 绿（0 fail／29 passed／四校验器 PASS／count=0）**不等于功能绿**——R3F-01/02/06 等恰是「测试未覆盖或假绿」的行为缺陷；live 树在途不一致（node --test 红、e2e 被端口占用），两者都不能推出收口。

---

## 6. 观察项（只列，不阻断）

- **O-PROC（本轮核心过程异常）**：开工 `d4cbf3af…021b` ×2 与主控命名候选一致；窗口内来源未授权的会话外并发整改改写 9+ 产品文件、`plan-change-r2.md`/`construction-plan.md`、删 `tag-cn.js`/`tag-cn.test.js`、新增测试，指纹经多个中途态漂移到收工 `2015554af…c8e2`（FILE=397）；port 15199 上并发 webServer 仍在启停。按派单 §2（未授权产物结论不作数）＋r2 §1.3 先例，未纳入判定；收口判定对象仍为命名候选。开工≠收工按 r2 已接受的「两端各自自稳＋全 delta 可解释＋本席零改动」口径列观察，不倒推 FAIL。
  - 补记（报告落盘后 01:40:20 复测）：live 树再漂到 `FILE=397 BYTES=26286 SHA=f600e2be9a85f1abd6c26ae59dd9d0df507c326ba9c727142479992283813475`（同文件数/字节数、不同 SHA），port 15199 仍有 PID 27492 LISTENING——并发在途态延续，仍属本 O-PROC 覆盖、非判定对象；收工 `2015554af…c8e2` 为其时 ×2 自稳之实测值，两者不矛盾。本席 `src/`+`tests/` 全程零写入（`src/server/account-health/probe-*.js` 等为 2026-11-07 已跟踪旧文件，非本轮产物）。
- **O-ORACLE**：r2 的 `b05-i1b.cjs` 重建 oracle 因快照目录被并发整改覆盖、且本身是「当前树+覆写」混合体，不再复现 `8c76a485`/`7ef1c3bb`；本轮字节级证据改用 01:17—01:20 的 `@v1` 快照＋冻结原件＋开工指纹（§1.3）。
- **O-09**（r1 登记、主控裁定维持观察项、r1 原文不改）：`--wf-gap` 两处死声明已在命名候选／live 树删除，全仓 `grep -- "--wf-gap"` → 0 命中，闭环。
- **O-11**（r1 观察）：本轮按 G121 升为阻断 R3F-06。
- **O-01…O-19**（r1）：除 O-09／O-11 外未被整改动过，维持观察。
- **935 vs 844 发现数差**：`node --test` 默认发现＝935/934/0/1，`npm test`（引号 glob）＝844/843/0/1；差的 91 条来自 `artifacts/B03/snapshots/m01-closed/tests/**.test.js`，两者 0 fail。
- **E09 scoped git status 非空**：仓库未提交过 B04 M1 之后任何东西，B05 自身 `fill.json`/`rule-table.md`/`construction-plan.md`/`m1-report.md` 为 untracked、`ledger/*` 改动早于 B05；mtime 证明 M2 窗口内账目零改动（沿用 M1 一审 E08 先例）。
- **.json 超限 2 件**：见 §5，登记数据、不进代码 size 机检。
- **`createWaterfallView.currentHead` TEST_ONLY**（`view.js:75`）：`verify-readers` 列为 TEST_ONLY，非伪造调用方。
- **seq 18 用例名不符**：义务表 `'667 发布时间排序'` vs 实际 `'667 全局旧到新PYD稳定ID'`（r2 已登记）。
- **`m2-e2e.txt` 28 tests/28 passed vs `d4cbf3af` 29 passed**：增量为整改新增的 `122 刷新失败` 用例；`B05-R5` 旧标题（`＋rgba(0,0,0,.4) 遮罩`）在 `d4cbf3af` 中已改名（r1 记录「报告里有、实际跑不出」）。
- **深色主题两条 fixme**（visual 165/223 → G-CAND-188/191）：按 r1 有条件接受维持，`@B05/M3` 欠账（seq 128/521），收口计未闭合、保留 2 skip。
- **`m2-second-review-r1.md`**：来源未授权，`SECOND_REVIEW: FAIL/12` 结论不作数；其 12 条已由 §3 逐条独立复核。

---

## 7. 五项最高要求逐条表态

**第 1 项 功能完整 — 不成立（FAIL）**。25 行全量表 17 in／8 partial，8 个 partial 均写明缺段与去向。11 条实质阻断中，R3F-01（右键菜单生产不可用）、R3F-02（可见卡被删，已亲跑反例）、R3F-03（p1 定位 p0）、R3F-04（跨页共享角度）、R3F-05（加载更多不可达）、R3F-06（跳页失败无原因）、R3F-07（标签外链/翻译零生产链且来源 URL 硬拼）、R3F-11（旋转图形义务未了）直接证明「本批交付的每条规则落地且有可运行证据」不成立：有些根本没落地（菜单、tagHref 链），有些落地了但行为错误（定位、窗口、角度、分页）。最典型是 gate 绿而功能假绿（M2S-02：E2E 只查 visible）。功能缺口**一律阻断**，不写成「非阻断」。

**第 2 项 模块化 — 成立（PASS）**。代码扩展名 `CODE_FILES=378 COUNT_GT20K=0`（超限仅 2 件登记数据 `.json`）；领域可脱离 UI 测试——本席直接导入纯 `@v1 layout-model.js` 复现 R3F-02 反例即证；`waterfall-model.js`/`layout-model.js`/`tag-cn.js` 无 UI 反向依赖，`external-links.js` 仅依赖 `./waterfall-model.js`，`src/web/waterfall` 无反向 import server。依赖单向、职责分层成立。**但按「功能完整与第 2—5 项并列」，本项 PASS 不能补第 1 项的缺，也不豁免第 3/4/5 项的 FAIL。**

**第 3 项 禁止补丁套补丁 — 不成立（FAIL）**。R3F-08：`prefs.js:81 exportBlacklist` 与 `BlacklistModal.vue:118 copy()` 两份「名单→多行文本」权威实现，生产走模态、领域测试测另一份；R3F-09：`filter.js` 的 `isDeleted/DELETED_LABEL` 与 `waterfall-model.js:53 statusBadge` 两套「已删除态判定＋同文案」表示。均为「同一业务规则只有一个权威实现」的违反，且是保留一份无生产消费的规则实现再新写一份，非进程间两个投影。

**第 4 项 禁止给不存在的东西加判定、校验 — 不成立（FAIL）**。R3F-07：`tagHref`/`loadTagCN`/`tagTextOf`/`tagTextsOf`/`tagChips` 四个公开函数＋子图零生产消费（「不放无调用方的公开面」「不为以后可能写回退」）；R3F-05：模板 `page < pageCount` 消费 head() 从未出料的 `pageCount`，是不可达分支／凭空字段；R3F-06：`seekTo` catch 注释自称「已在响应内如实报」却无任何反馈实现，是写了不兑现的判定。M2F-01/02 把 seq 2/41 改 partial 只闭合了「误判」，未闭合本项。

**第 5 项 必须留下良好修改空间 — 不成立（FAIL）**。R3F-08／R3F-09：同一事实（导出格式、删除态文案与判定）多处表示，小改动须牵动两套权威与两套不同测试；R3F-07：死子图使「保住函数」只能靠加假调用（已被禁止）；R3F-10：把别类构件（`app-bar-tag-input` 底色）错误映射进 chip，未来修正要再拆一层 token。`verify-readers` 零读者键（`keys=866`、`ZERO_READER 0`）只能发现完全无引用者，发现不了「双表示」与「语义错位」。

**总判**：第 1/3/4/5 项 FAIL、第 2 项 PASS；五项须同时成立，缺一不可 → **本轮全量不通过**。11 条实质阻断（R3F-01…11）须按既有职责整改后重走审核链；命名候选的 gate 绿不构成收口依据。

---

FIRST_REVIEW: FAIL/11
