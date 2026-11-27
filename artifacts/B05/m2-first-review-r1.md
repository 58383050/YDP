FIRST_REVIEW: FAIL/6

# B05 施工 M2 · 一审（第 1 轮，全量）

判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。本轮为 M2 首次一审，无审核基线，故全量：25 条义务逐条判、全部交付面逐文件核，不抽样。只读审核；除本报告外未改任何产品代码、测试、方案、账目。

## §1 复核范围与候选指纹

- 方案：`artifacts/B05/construction-plan.md`（§5.1、§6.1、§6.3、§7 M2 行、§8.1—§8.9、§9 M2、§10.3、§11、§12）。
- 交付报告：`artifacts/B05/m2-report.md`；seq 判定表：`artifacts/B05/m2-seq-table.md`；义务表：`D:\tmp\b05-m2-obligations.md`（EXPECTED=25 EXTRACTED=25）；规则账：`artifacts/B05/rule-table.md`。
- 交付面逐文件打开：`src/web/waterfall/` 12 文件、`src/web/App.vue`、`src/web/shell/store.js`、`src/web/shell/tokens.json`、`src/server/waterfall/{routes,view,prefs,repository,sort-key}.js`、`tests/unit/waterfall/`、`tests/integration/waterfall/`、`tests/e2e/waterfall/`、`tests/e2e/fixtures/waterfall-env.js`。
- 候选指纹实跑：
  ```
  FILE=398 BYTES=26332
  SHA=8c76a485d90175d5f13b90cf692570ee47dc7cf0ca514bde2c61263857368f19
  ```
  与 `m2-report.md` §2 一致；`src/server/tag-cn.json` sha256=`d67f7126…a4c7`，与 `sources/SOURCE_RECORD.json` §tag_cn_dictionary 一致。

### gate 实跑（本轮亲跑，不引用报告数字）

```
$ node --test
ℹ tests 935
ℹ pass 934
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```
（报告使用的是 `npm test`＝`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`，实跑 844 / pass 843 / fail 0 / skipped 1；与 `m2-node.txt` 一致。裸 `node --test` 为 935 / 934 / 0，多出的 91 个为发现范围差异，非失败；见观察 O-06。）

```
$ node tools/verify-batch-plan.mjs      → PASS V1–V7
$ node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
$ node tools/verify-readers.mjs         → PASS ZERO-READER keys=867
```

```
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26332
SHA=8c76a485d90175d5f13b90cf692570ee47dc7cf0ca514bde2c61263857368f19
```

```
$ npx playwright test tests/e2e/waterfall
  28 passed (15.6s)
```

体积（`src,tests` 全文件）：
```
ALL_COUNT=2
266981 D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
388749 D:\program files\tools\codeg-YDP\src\server\tag-cn.json
CODE_COUNT=0
```
`npm run build` 实跑通过（`✓ built in 15.01s`）；但 `artifacts/B05/evidence/m2-build.txt` **不存在**（见 O-07）。

## §2 义务表逐行判定（25 行）

判定取值：`in`／`partial`／`out`／`不符`。`partial` 必须写缺段与去向。

| seq | 判定 | 证据（文件:行 或 用例名） | 说明 |
|---:|---|---|---|
| 2 | **partial** | `src/web/waterfall/external-links.js:10` `sourceWorkHref`（`CardActions.vue:32`、`CardContextMenu.vue:33`、`WaterfallCard.vue:52` 消费）；`external-links.js:22` `tagHref`（仅 `tests/unit/waterfall/external-links.test.js:5` 消费）；`tests/e2e/waterfall/waterfall.spec.js:45 '2 无新增搜索模块'` | 乙段 `origin_url → href` 有生产链；「有效标签 → href」只有单测，无 UI 消费者（代码注释自述消费端随 M4）。缺段＝详情标签区外链消费，去向 `@B05/M4`。**M2F-01** |
| 5 | in | `waterfall.spec.js:79 '5 无多图URL导出'`（`scanPage` 三面枚举；`openHome` 先断言列表可见） | 0 命中来自真实 DOM 扫描，非写死空结果；单图外链保留由 seq 2 覆盖 |
| 6 | in | `waterfall.spec.js:84 '6 无标签文本导出'`＋`blacklist.spec.js`「复制名单」在位 | 负向命中真实；「既有标签展示不受影响」在 M2 无标签展示可核，正体随 M4（见 O-03） |
| 14 | in | `waterfall.spec.js:93 '14 无收藏星标'` | 0 命中 |
| 15 | in | `waterfall.spec.js:98 '15 无随机入口'` | 0 命中 |
| 17 | in | `waterfall.spec.js:103 '17 无构图筛选'`；`tests/unit/waterfall/layout-model.test.js:9 '656 固有比例跨度'`；`WaterfallMasonry.vue:65` `rowSpanOf` | 封面比例随 `WW/LAYOUT` 生产链 |
| 18 | in | `waterfall.spec.js:108 '18 无时间区间筛选'`＋页首最早 `postedAt`；`tests/unit/waterfall/sort-key.test.js` 实际用例 `'667 全局旧到新PYD稳定ID'` | 义务表写 `'667 发布时间排序'`，实际名不同但 seq 667 断言存在且绿（O-05） |
| 19 | in | `waterfall.spec.js:116 '19 无格式筛选'` | 0 命中 |
| 20 | in | `waterfall.spec.js:121 '20 无大小筛选'` | 0 命中 |
| 21 | in | `waterfall.spec.js:126 '21 无分辨率筛选'` | 0 命中 |
| 22 | in | `waterfall.spec.js:131 '22 无评分筛选'` | 0 命中 |
| 24 | in | `waterfall.spec.js:174 '24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）'`（spawn 数组实录）；`tests/integration/waterfall/routes.test.js` `'696 资源管理器定位'` | 跟随 696；未新增 FS、未重写实现 |
| 25 | in | `waterfall.spec.js:136 '25 无EXIF模块'` | 0 命中 |
| 32 | in | `waterfall.spec.js:141 '32 无来源URL复制'`＋hover「打开」外链在位 | 0 命中＋seq 2 外链保留 |
| 36 | **partial** | `waterfall.spec.js:150 '36 无外部程序打开'`＋`card-reveal` 在位 | 缺「内置预览保留」实体段；预览本体随 M4 seq 690—707。去向 `@B05/M4`（报告已登记） |
| 38 | in | `waterfall.spec.js:159 '38 无路径复制'` | 0 命中 |
| 41 | **partial** | `src/web/waterfall/tag-cn.js:14/28/35`（仅 `tests/unit/waterfall/tag-cn.test.js:5` 消费）；端点 `routes.js:91`；`tests/e2e/waterfall/tag-display.spec.js:22 '41 保留原文'` 断言页面无 `[ 译文 ]`、无 `.img_detail_tag`；`artifacts/B05/evidence/old-translation-repro.md` 有旧行为复现 | 数据链/四态单测/端点有；**无 UI 生产消费者**，e2e 反证译文未渲染。缺段＝译文展示消费，去向 `@B05/M4`。**M2F-02** |
| 42 | in | `waterfall.spec.js:164 '42 无低资源模式'`；`layout-model.test.js:23 '664 可见窗口'`；`WaterfallMasonry.vue:67` `windowRange` | 负向＋虚拟窗口生产链 |
| 43 | in | `preview.spec.js:33 '43 无独立多页模式'` | 0 命中＋封面点击无任何浏览面 |
| 47 | in | `waterfall.spec.js:169 '47 无最近浏览历史'` | 0 命中 |
| 48 | in | `preview.spec.js:45 '48 无自动轮播'` | 静置 1.2s＋词面 0 命中 |
| 51 | in | `tag-display.spec.js:53 '51 无纠错词典'`＋PUT 未知键 404 | 负向＋白名单外键拒绝 |
| 57 | in | `preview.spec.js:56 '57 无图像复制'` | 0 命中 |
| 75 | **partial** | `preview.spec.js:64 '75 重启不恢复未关闭预览'`＋anchor 实值；`tests/integration/waterfall/prefs-restart.test.js:51 '651 位置锚点'` | 缺 `WW/PVM:restoreOnStartup` 本体（预览启动恢复/关闭回写链随 M4）。去向 `@B05/M4`（报告已登记） |
| 1040 | in | `tag-display.spec.js:74 '1040 标签展示位'`（`items[].tags` 含 `touhou`；卡片/页面无标签构件） | B05-R3 缺席可证；标签展示正体随 M4（O-04） |

**合计：in=21 partial=4 out=0 不符=0**（报告 §6 称 23/2，差异即 seq 2、41 两条；见 M2F-01/02）。
## §3 五项逐条结论

### 第 1 项 功能完整：**不成立**

- seq 2、41 的 `in` 判定不成立：两条义务的「生产链」段只有单测/端点，无 UI 消费者，且 e2e 反证译文/标签外链未渲染（M2F-01、M2F-02）。25 条中实际 4 条 partial，不是 2 条。
- G122「刷新失败保持旧已提交页面可用并给出错误」在 M2 消费端未落地：`WaterfallPage.vue:171-189` 失败时置 `state='error'`，模板 `:6-10` 用 `v-if` 顶掉旧 masonry，旧页不可用（M2F-05）。
- 视觉基线一处与原件不符：light 主题 `.posts-image-type` 用了暗色遮罩（M2F-03）。
- gate 本身全绿（`node --test` 0 fail、waterfall e2e 28/28、四校验器 PASS、代码文件 size count=0），但 gate 绿不等于义务段完整；上述缺口不因 gate 绿而消失。

### 第 2 项 模块化：**成立（保留项见 §5）**

- 单文件钩子口径 `CODE_COUNT=0`；全部 M2 组件 <20 KB（最大 `WaterfallPage.vue` 8548 B，报告称 BlacklistModal 8.5 KB 有误，O-08）。
- 依赖方向成立：`web` 组件只 import `shell/store.js`、`tokens.json`、`waterfall/*.js` 与 `/api` 字面量；`routes → view → 纯函数/repository`；无 web 反向 import 服务端。
- 四个领域模块零 DOM 依赖、`node --test` 独立可测：`waterfall-model.js`、`layout-model.js`、`external-links.js`、`tag-cn.js`。
- 保留项：`preview-model.js` 不是纯函数（`import Vue` + `Vue.observable`），且无 node 单测，仅 e2e 覆盖；报告 §1 把它列入「模型纯函数」不准确（O-01）。这不构成单文件/依赖方向的阻断。

### 第 3 项 禁止补丁套补丁：**成立**

- 展示来源 P>Y>D 判定唯一权威在服务端 `view.js`（`displaySourceOf`），前端只消费 `displaySource`；未发现覆写、旁路、兼容层。
- 黑名单导入拆分/去重唯一权威＝`prefs.js:85 importBlacklist`；前端只 PUT 原文（`BlacklistModal.vue:123-126`）。
- 旋转角度唯一事实＝`preview-model.js` 的 `rotationState`；卡片与未来详情同源。
- 视觉常量唯一载体＝`tokens.json` 的 `waterfall.*`；组件无十六进制/rgb 字面量（`single-representation.test.js` 锁定）。
- 未发现「后置迁移修缮基线」；`prefs-restart.test.js` 的 seq 648 断言调整属内容层接线（字符串导入合法化），报告已登记。

### 第 4 项 禁止给不存在的东西加判定：**不成立**

- `src/web/waterfall/preview-model.js:25` `resetRotation` 为新增导出，`src` 1 处（定义）、`tests` 0 处消费者；注释称「组件卸载时调用」，实际无调用点（M2F-04）。
- `external-links.js:22 tagHref`、`tag-cn.js:14/28/35` 均为 src 零消费者（仅单测），属预置未来消费面；与 seq 2/41 的 partial 同源（M2F-01/02）。
- `WaterfallPage.vue:64` 与 `WaterfallMasonry.vue:56` 定义 `--wf-gap`，全仓无 `var(--wf-gap)` 消费（O-09）；`tokens.json:96 maskBackgroundLight` 定义后无消费者（并入 M2F-03）。
- `currentHead` 为 M1 既有 TEST_ONLY（`view.js:63/75`，src=0 tests=2），不在本 M 新增，登记为观察（O-10）。

### 第 5 项 必须留下良好的修改空间：**不成立**

- 同一事实「展示来源那条有效 work_source 行」在前端两处重复实现：`external-links.js:12-14` 与 `waterfall-model.js:33-35` 使用同一谓词（`source === displaySource && status !== 'unavailable_confirmed'`）；服务端 `sort-key.js:11/19` 已有同类 `selectedRowOf`。改「有效行」规则需改两处前端（M2F-06）。
- `--wf-gap` 两处定义、零消费；`maskBackgroundLight` 定义未用；属同一事实的第二表示（O-09/M2F-03）。
- 黑名单导出存在两份语义：服务端 `prefs.js:80 exportBlacklist` 仅测试消费，生产实现是 `BlacklistModal.vue:117-119` 的 `map/join`（O-02）。
- 旋转状态键为 `workId`，未含 `pageKey`；多页作品的多张卡会共享同一角度（O-12，本 M 种子无多页，未阻断）。

## §4 发现清单

### M2F-01（阻断）seq 2 应为 partial：`tagHref` 无生产消费者

- 位置：`src/web/waterfall/external-links.js:22`；消费仅 `tests/unit/waterfall/external-links.test.js:5`；`m2-seq-table.md` seq 2 判 `in`。
- 原件依据：`artifacts/B05/rule-table.md:12`（G-CAND-02 第 2 条）原文「保留图片详情中点击作品标签后直接打开该标签在相应来源站点的标签作品列表页面。」；义务表 seq 2「乙+甲：外链构造有生产链（origin_url／有效标签 → href）」。
- 问题：`sourceWorkHref` 有生产链（卡片 hover/右键），但 `tagHref` 只有单测；代码注释自述「消费端＝详情标签区 WW/PVTB，M4 接线」。义务的「有效标签 → href」半段在本 M 无可运行生产链。
- 为何阻断：违反最高要求 1（义务段未全部落地却记 `in`），且「端点/纯函数存在但无消费方验证」正是本轮明令不得记 `in` 的情形。整改：把 seq 2 改 `partial`，缺段写「详情标签区外链消费」→ `@B05/M4`；或在 M2 内提供该消费面（与 B05-R3 的 M4 分工冲突，故应改判定）。

### M2F-02（阻断）seq 41 应为 partial：译文无 UI 生产消费者

- 位置：`src/web/waterfall/tag-cn.js:14/28/35`；消费仅 `tests/unit/waterfall/tag-cn.test.js:5`；`tests/e2e/waterfall/tag-display.spec.js:33-38` 明确断言页面无 `[ 译文 ]`、无 `.img_detail_tag`；`m2-seq-table.md` seq 41 判 `in`。
- 原件依据：`artifacts/B05/rule-table.md:29`（G-CAND-46）原文「优先恢复与验证旧版已经存在的作品标签中文异步翻译」「修复后以有真实标签、翻译成功、翻译失败、选择文本时不跳变的测试证据验收」；义务表 seq 41「标签中文异步翻译有生产链（真实标签/成功/失败/选文不跳变四态）」。
- 问题：四态只在纯函数层单测；端点只被 e2e `fetch` 取一次；没有任何组件调用 `loadTagCN/tagTextOf/tagTextsOf` 渲染译文。e2e 的「保留原文」实际证明的是「译文未显示」，不是「译文可用」。
- 为何阻断：同上，`in` 不成立；「有数据无展示/无消费方验证」应判 `partial`。整改：改判 `partial`，缺段＝译文展示消费（详情标签区）→ `@B05/M4`；或在 M2 提供真实标签展示位（与 1040 的「不新增展示位」缺席断言冲突，故应改判定）。

### M2F-03（阻断）light 主题 `.posts-image-type` 与冻结原件不符

- 位置：`src/web/waterfall/WaterfallCard.vue:80-90`（`.posts-image-type` 的 `background: var(--wf-mask)`、`color: var(--wf-mask-text)`）；`src/web/shell/tokens.json:96` `maskBackgroundLight` 定义未用；`tests/e2e/waterfall/waterfall.spec.js:203` 断言 `card-source` 为 `rgba(0,0,0,0.4)`。
- 原件依据：`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:66` 原文 `.posts-image-type{...background:rgba(0,0,0,.4)...}.theme--light .posts-image-type{background:rgba(255,255,255,.4)}`。
- 问题：M2 在 light 主题（默认主题）仍用暗色遮罩；原件明确 light 主题该构件为白色 `.4`。`maskBackgroundLight` 已按原件建令牌却无消费者，e2e 还把错误的暗色值固化为断言。文字色 `#fff` 也是暗色分支值，light 主题下原件该构件不设白字。
- 为何阻断：与冻结原件第 66 行视觉基线不符（AGENTS.md §0/§6.3：界面必须从原件取值，不得自造）。整改：`.posts-image-type` 按主题取 `maskBackground`／`maskBackgroundLight`，文字色按原件 light 分支取值（不得沿用暗色 `#fff`）；同步修正 `waterfall.spec.js:203` 的断言（light 下白遮罩）。

### M2F-04（阻断）`resetRotation` 是零消费者公开面

- 位置：`src/web/waterfall/preview-model.js:25`。
- 原件依据：`AGENTS.md:8` 最高要求 4 原文「不放无调用方的公开面……不为『以后可能』写回退」。
- 问题：`resetRotation` 在 `src` 仅定义处 1 次、`tests` 0 次；注释称「组件卸载时调用」，但 `WaterfallCard/WaterfallMasonry/WaterfallPage` 均未调用；`verify-readers.mjs` 只查返回值对象键，不查函数导出，故 `PASS keys=867` 未覆盖此键。
- 为何阻断：直接违反最高要求 4；且报告 §7.4「不预置无执行链的死按钮」与事实不符。整改：删除 `resetRotation`（M4 预览卸载点接线时再随消费者加入），或在本 M 接到真实卸载点；不得保留零读者导出。

### M2F-05（阻断）刷新失败顶掉旧画面，违反 G122

- 位置：`src/web/waterfall/WaterfallPage.vue:171-189` `refreshView()`（失败 `this.state = 'error'`）＋模板 `:6-10`（`v-if state==='error'` 只渲染错误块，`v-else` 的 `WaterfallMasonry` 不再渲染）。
- 原件依据：`artifacts/B05/rule-table.md:47`（G-CAND-122）原文「若刷新失败、取消或仅获得不完整投影，不用局部结果覆盖完整旧快照，保持旧已提交页面可用并给出错误。」
- 问题：`refreshView` 失败时 `items` 未清空但被 `v-if` 隐藏，旧页不可用；代码注释却写「失败保留旧快照（G122）：回到旧画面并如实报错」，与实现相反。`onStrictChange`、`onBlacklistChanged` 都走此路径，均受影响；e2e 只测成功路径。
- 为何阻断：功能缺漏＋与原件不符（G122 明文「保持旧已提交页面可用」）。整改：失败时保留旧 `items` 的 masonry 渲染，另以非阻塞错误条显示原因（或在原画面内提示），不要把 `state` 切成只显示错误的全局态；补一条失败路径 e2e（例如 refresh 返回 500 时旧卡仍在）。

### M2F-06（阻断）展示来源行选择在前端两处重复

- 位置：`src/web/waterfall/external-links.js:12-14` 与 `src/web/waterfall/waterfall-model.js:33-35`（同一谓词 `s.source === card.displaySource && s.status !== 'unavailable_confirmed'`）；服务端同类谓词 `src/server/waterfall/sort-key.js:11/19` `selectedRowOf`。
- 原件依据：`AGENTS.md:9` 最高要求 5 原文「同一事实不得在多处重复表示」；方案 §3.2-2「同一业务规则只有一个权威实现」。
- 问题：「哪一条 work_source 是展示来源有效行」这一事实在前端有两个独立实现；改「有效行」规则（如失效状态集合变化）需同步改两处，漏一处会造成来源/ID 与外链指向不同行。
- 为何阻断：违反最高要求 5。整改：在 `waterfall-model.js` 抽单一 `displaySourceRow(card)`（或等价导出），`sourceIdDisplay` 与 `external-links.sourceWorkHref` 共同消费；前端只保留这一处谓词。
---

## §5 观察项（不阻断，但须登记）

**O-01** `src/web/waterfall/preview-model.js` 顶层 `import Vue from 'vue'` 并用 `Vue.observable({ angles })` 持有状态，属 Vue 运行时依赖；方案 §3.2「领域可脱 UI 测试」在此文件上只做到「可脱组件」，未做到「可脱框架」。`tests/unit/waterfall/preview-model.test.js` 实际加载 Vue。登记为模块化口径缺口，M2 不阻断（该文件只做角度计算，纯函数部分 `rotationOf`/`rotate90` 可单测）。

**O-02** seq 41 四态（真实标签／成功／失败／选文不跳变）目前只在 `tests/unit/waterfall/tag-cn.test.js` 内用模块实例隔离（`?case=fail`／`?case=ok`）＋ stub `globalThis.fetch` 构造，属「测试内造态」，不是生产链四态。即使将来接上消费方，四态仍需 E2E 级证据（页面文字在四态下的实际表现），单元级不能替代。与 M2F-02 同源，单列以记录证据等级。

**O-03** `tests/e2e/waterfall/tag-display.spec.js:36` `expect(bodyText).not.toMatch(/\[/)` 断言过宽：正文任何位置出现 `[`（标签名自带方括号、页脚文案、错误提示）都会误判。建议改为断言具体译文形态（如 `[ 译文 ]` 整串、`.img_detail_tag` 选择器），保留「原文不被替换」的本意。

**O-04** `tests/e2e/waterfall/blacklist.spec.js` 剪贴板导入/复制走注入 stub，非真实 Clipboard API。E2E 环境限制下可接受，登记以免被误读为「真实剪贴板已验」。

**O-05** seq 75 anchor 断言为 `anchor.value === String(ids.workIds[0])`，即「页首卡片 id」；「最后浏览卡片」语义未被定义也未断言。方案未给 anchor 语义，故 M2 只核「不跳变」成立；语义缺口登记，待后续批次明确。

**O-06** 测试计数存在两个口径：裸 `node --test` 得 935 tests / 934 pass / 0 fail / 1 skip；`npm test`（`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`）得 844 / 843 / 0 / 1。两者 fail 均为 0，结论不变。报告只写后者，建议 gate 文本写明完整命令，避免下一轮无法对齐。

**O-07** 审核对象表列出的 `artifacts/B05/evidence/m2-build.txt` 不存在。本人自跑 `npm run build` 通过（`✓ built in 15.01s`），结论可复现；但证据缺件属实，登记。构建不属 M2 交付义务，不阻断。

**O-08** 报告 §7.2 称最大组件为 `BlacklistModal.vue`（~8.5 KB）；实测最大为 `WaterfallPage.vue` 8548 B，`BlacklistModal.vue` 6924 B。数字错，不影响 20 KB 结论，登记。

**O-09** `--wf-gap` 在 `src/web/waterfall/WaterfallPage.vue:64` 与 `src/web/waterfall/WaterfallMasonry.vue:56` 两处定义，全仓无 `var(--wf-gap)` 消费。属死声明；未导出公开面、未加判定，故不按最高要求 4 阻断，登记并建议删除或接上消费（间距权威仍是 `tokens.json` `cardGapPx`）。

**O-10** `src/server/waterfall/prefs.js:80` `exportBlacklist` 仅被测试消费；生产导出在 `src/web/waterfall/BlacklistModal.vue:117-119` 内联实现。同一「导出格式」事实两处表示（弱形态的重复表示）。M2 未交付导出链，登记；建议后续批次让前端消费 `exportBlacklist` 或删除该导出。

**O-11** `src/web/waterfall/WaterfallPage.vue` `seekTo` 的 `catch` 为空块，失败时不展示原因。G121 要求「如实报错」，M2 的 25 条 seq 未覆盖 seek 失败态，登记待归属。

**O-12** `columnCount` 的阈值边界（300／1050／1500）在 `waterfall-masonry` 与 `tokens.json` 之间的开闭区间语义未锁死，单测只覆盖了部分采样点。登记，M2 不阻断。

**O-13** `tests/unit/waterfall/single-representation.test.js` 只做「hex/rgb 字面量归零」＋「`cardGapPx === 8`」静态锁；它能防硬编码，不能发现「token 语义错配」（如浅色主题用了深色 token 名）。M2F-03 正落在此盲区。登记为机检盲区。

**O-14** `tokens.json` `waterfall` 组消费核对：`cardGapPx`、`cardRadiusPx`、`cardBackground`、`maskBackground`、`maskTextColor`、`placeholderSpanPx`、`actionButtonBackground`、`actionButtonText`、`modalSurface`、`chipBackground`、`inputBorder` 均有消费；唯 `maskBackgroundLight` 零消费（已并入 M2F-03）。

**O-15** `preview-model.js` 用整对象替换（`state = { angles }`）来触发 Vue 2 响应；当前实现正确，但若后续改为按键赋值会静默失效（Vue 2 不追踪新增键）。登记为维护风险，建议在文件内保留一句成因注释。

**O-16** `tests/e2e/waterfall/waterfall.spec.js:203` 把 `rgba(0, 0, 0, 0.4)` 断言为 `card-source` 背景，等于把浅色主题下的错误值固化为基线。M2F-03 整改时必须同步改此断言，否则改对实现会红。单列以防整改遗漏。

**O-17** 旧行为复现脚本 `D:/tmp/b05-tagrepro.mjs` 位于仓库外，其结论（冻结原件 L288-302 `translateTags`、L303-321 `translateDanbooruTags` 的实际行为）无法在仓内重建复跑。报告引用该结论，证据链不完整。因 seq 41 已判 partial，不另计阻断，登记。

**O-18** `src/server/tag-cn.json` 实测 388749 B、11790 个顶层键，sha256 `d67f7126…a4c7` 与 `sources/SOURCE_RECORD.json` 登记一致；但登记项 `keys: 11790` 未写明口径（顶层键数 vs 词条总数）。登记，建议在 `SOURCE_RECORD.json` 补口径字段。

**O-19** `tools/verify-readers.mjs` 只核「返回对象键」的读者，不核「函数导出」的读者，故 `tagHref`、`loadTagCN`、`resetRotation` 这类零消费函数导出无法被机检拦住（M2F-02／M2F-04 均属此类）。登记为机检盲区；建议后续扩展导出级零读者扫描，但该扩展不属 M2 范围。

---

## §6 对报告 §8 待决项（深色主题两条 `fixme`）的表态

**接受（有条件）。**

- 归属核实：`tests/e2e/account-buttons-visual.spec.js:165`、`:223` 两条 `test.fixme` 分别对应 B03 的 G-CAND-188／191（账号按钮视觉），不在 M2 的 25 条 seq 内；其点击目标 `theme-toggle` 只存在于 `src/web/artist-panel/SourceButtons.vue:40`（列表态），而首页槽位替换后该态已退役，`fixme` 是真实缺口而非掩盖。故不因这两条对 M2 判 FAIL。
- 条件一：两条 `fixme` 的断言内容不得删除或改写，恢复时必须原样生效（防止以「反正 skip」为名降低断言）。
- 条件二：M2 收口清单必须把这两条计为「未闭合」，证据里保留 2 个 skip 的原始输出，不得在收口文本中表述为「全绿」。
- 条件三：若 M3 之后仍无 `theme-toggle` 宿主，须重新裁定（是补宿主，还是把该断言移出视觉套件），不得无限期挂账。

---

## §7 自检

- 25 条义务逐条出现在 §2 表内，行数＝`EXPECTED=25`；每条均给 `seq ｜ 判定 ｜ 证据 ｜ 说明`，未抽样、未合并、未写「其余同上」。
- 合计 `in=21 partial=4 out=0 不符=0`，与报告 §6 的 23/2 差异已在 §2 末尾点名（seq 2、41），并落到 M2F-01／M2F-02。
- gate 全部亲跑，命令原文与末行已写入 §1：`node --test`（fail=0）、`npm test`（fail=0）、`verify-batch-plan`／`verify-schedule`／`verify-batch-table B05`／`verify-readers` 四支末行 PASS、`b05-fp.cjs` 指纹与报告一致、`npx playwright test tests/e2e/waterfall` 28 passed、体积裸命令 `count=2`／钩子口径 `count=0`、`npm run build` 通过。
- 6 条阻断项每条都有 `文件:行`：M2F-01 `external-links.js:22-25`、M2F-02 `tag-cn.js:14/28/35`、M2F-03 `WaterfallCard.vue:80-90` 与 `tokens.json:97`、M2F-04 `preview-model.js:25`、M2F-05 `WaterfallPage.vue:171-189` 与 `:6-10`、M2F-06 `external-links.js:12-14` 与 `waterfall-model.js:33-35`。
- 未修改任何产品／测试／方案／账目文件；本轮唯一写入为本文件。副作用仅两处且均为命令自带：Playwright auto fixture 向 `artifacts/B03/screenshots/` 落图、`npm run build` 重写 `dist/web`。
- 20 KB 结论：豁免**成立**（两文件均为登记数据、`.json` 不在钩子扩展名内、§8.9 有 B04 §11 P5 先例、`SOURCE_RECORD.json` 登记 upstream/license/bytes/sha256/键形/处理方式、只经一个端点只读加载且未新增过滤或翻译特性，故不构成「绕过体积限制的代码生成」）；不成立项为零。