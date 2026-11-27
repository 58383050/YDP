# B05 施工 M2 · 整改 r1 记录（一审 r1 FAIL/6，补正版执行）

判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。
审核输入：`artifacts/B05/m2-first-review-r1.md`（FAIL/6，M2F-01…06）。本轮只做 §1 六条；观察项 O-01…O-19 一律未改。
改前候选指纹 `FILE=398 BYTES=26332 SHA=8c76a485…f19` → 改后 `FILE=398 BYTES=26332 SHA=7ef1c3bb1c03edda20e6c8b780d118f0734556c1e2aa0361e845fe624361e951`。
前次作废运行已按主控补正单完成自回退（file-history @v1 快照逐文件恢复，回退后指纹逐字节复现 `8c76a485…f19`；`m2-report.md` 恢复 10878 B／`511718AB9A15BF5C`），本轮全部产出在回退后的基线上重做。

## 0. O-09 复核登记（按补正版 §0「不得动作」执行）

- 本轮对 `--wf-gap` **未做任何代码动作**，并已在执行中自查纠偏一次（M2F-03 编辑 `WaterfallMasonry.vue` 时误带入 `--wf-gap` 行删除，当场发现并恢复原行，最终 `WaterfallPage.vue:64`／`WaterfallMasonry.vue:56` 两行与基线逐字一致）。
- **须提请主控注意的事实出入**：补正版 §0 称「全仓（src＋tests）`wf-gap` 零命中、`WaterfallPage.vue:64`／`WaterfallMasonry.vue:56` 实际内容与 `--wf-gap` 无关（一审幻觉）」；但本席在**回退后、指纹已逐字节复现基线**的树上实查：两行确实各有一处 `'--wf-gap': …` 声明（`WaterfallPage.vue:64`＝`'--wf-gap': `${WF.cardGapPx}px``；`WaterfallMasonry.vue:56`＝`'--wf-gap': `${this.gapPx}px``），全仓 `var(--wf-gap)` 消费为 0。推断主控「零命中」的核查时点落在本席前次（作废）运行已删除该两行之后的树上。故 O-09 作为一审观察项**事实成立与否，请主控按回退后基线重裁定**；在裁定前本席不动它（本轮确实未动），本登记不构成任何清理声明。

## 1. 阻断项逐条（M2F-01/02 为判定修正；M2F-03/04/05/06 均有改前红态＋改后绿态输出）

### M2F-01　seq 2 判定 `in` → `partial`（只改判定）

- 改前：`artifacts/B05/m2-seq-table.md:9`（seq 2 行末 `| in | — |`）；`artifacts/B05/m2-report.md` §6「23 in ／ 2 partial」。
- 改后：`m2-seq-table.md:9` 判 `partial`，缺段＝「`tagHref` 的生产消费＝详情标签区（`WW/PVTB`）外链，M2 只有单测构造、无 UI 消费者 → `@B05/M4`」；`m2-report.md` §6 →「21 in ／ 4 partial（2、36、41、75）」。
- 支撑证据：一审 r1 §2 seq 2 行结论（`external-links.js` `tagHref` 消费仅 `tests/unit/waterfall/external-links.test.js`）＋现有 e2e `waterfall.spec.js::'2 无新增搜索模块'`（只证 origin_url→href 半段生产链）。**未在 M2 加详情标签展示位**：与 seq 1040 缺席断言（`tag-display.spec.js::'1040 标签展示位'`）冲突，属 M4 分工。

### M2F-02　seq 41 判定 `in` → `partial`（只改判定）

- 改前：`m2-seq-table.md:25`（seq 41 行末 `| in | — |`）。
- 改后：`m2-seq-table.md:25` 判 `partial`，缺段＝「译文展示消费（真实标签渲染位 `WW/PVTB:tagChips`）→ `@B05/M4`；四态现仅单测造态（`?case=fail/ok`＋fetch stub，O-02），缺 E2E 级四态证据，随同一消费端补」；报告 §6 同步 21/4。
- 支撑证据：一审 r1 §2 seq 41 行结论＋一审 §5 O-02；`tag-cn.js:14/28/35` 无组件消费者未变。**未改 `tag-display.spec.js` 的「无译文」断言**：该断言是 M2 的缺席反证，改它即伪造展示能力。

### M2F-03　light 主题 `.posts-image-type` 回冻结原件取值（真改代码）

- 改前：`src/web/waterfall/WaterfallCard.vue:86-87`（`color: var(--wf-mask-text)`＋light 也用 `--wf-mask` 暗底）；`tokens.json:96` `maskBackgroundLight` 零消费；`tests/e2e/waterfall/waterfall.spec.js:203` 把 `rgba(0,0,0,0.4)` 固化为 light 基线。
  - **红态**：`evidence/m2-r1-M2F-03-before.txt`——临时探针（原件 L66 白 `.4` 断言）实测 `ACTUAL_LIGHT_BG=rgba(0, 0, 0, 0.4)`，`expect(bg).toBe('rgba(255, 255, 255, 0.4)')` 失败（1 failed）。
- 改后：
  - `WaterfallCard.vue:80-94`：基态 `background: var(--wf-mask)`（L66 暗分支）；新增 `.theme--light .posts-image-type{background: var(--wf-mask-light)}`（`:90-94`，即 L66 `.theme--light` 白 `.4`）；**删除该构件 `color`**（原件该构件不设字色、只继承主题文本色，按第 4 项不新增文字色令牌，理由已入 CSS 注释）。
  - `WaterfallMasonry.vue:60`：`'--wf-mask-light': WF.maskBackgroundLight`（令牌唯一消费点，值取自原件 L66）。
  - `waterfall.spec.js:186-229`：断言改两支——light＝`rgba(255,255,255,0.4)`、真实切 `$vuetify.theme.dark`（既有机制，`review-workbench-failure.spec.js:69` 同法）后 dark＝`rgba(0,0,0,0.4)`，再切回；`.posts-image-wh` 两主题均暗遮罩（原件无 light 覆写）一并锁定。
  - **绿态**：`evidence/m2-r1-M2F-03-after.txt`——同一探针实测 `ACTUAL_LIGHT_BG=rgba(255, 255, 255, 0.4)`，1 passed。探针文件红绿采集后已删除，不进交付面。
- 未做的理由：无。

### M2F-04　删除零消费者 `resetRotation`（真改代码）

- 改前：`src/web/waterfall/preview-model.js:25` 定义，src/tests 零调用。
  - **红态**：`evidence/m2-r1-M2F-04-before.txt`——`grep -rn "resetRotation" src tests`＝1 命中（恰定义行本身）；对照组显示真实消费者只有 `rotationOf`/`rotate90`（CardActions/WaterfallMasonry）。
- 改后：`preview-model.js` 删除该导出与注释，文件止于 `rotate90`（`:18-21`）。
  - **绿态**：`evidence/m2-r1-M2F-04-after.txt`——`grep -rn "resetRotation" src tests` 无命中（exit=1）；`node --test tests/unit/waterfall/*.test.js` 20/20 pass。
- 未做的理由：未给 `angles` 找清理挂载点——真实卸载点在 M4 预览本体，预置即违反第 4 项（派单明示可接受）。

### M2F-05　刷新失败保留旧页面可用（G122，真改代码＋失败态 e2e）

- 改前：`src/web/waterfall/WaterfallPage.vue:171-189` `refreshView()` 失败置 `state='error'`；模板 `:6-10` 全局 `v-if` 顶掉旧 `WaterfallMasonry`；注释「回到旧画面」与实现相反。
  - **红态**：`evidence/m2-r1-M2F-05-before.txt`——新增用例 `waterfall.spec.js:218` `'122 刷新失败保留旧已提交页面可用并给出错误提示'`（注入 `POST /api/waterfall/refresh` 500，经真实刷新路径 filter-strict 触发）对基线代码实跑：`expect(items).toHaveCount(12)` 实测 `locator resolved to 0 elements`（旧卡片整体消失），1 failed。
- 改后：
  - `WaterfallPage.vue:179-195` `refreshView()`：不再置 `loading/error`，成功 `applyView＋refreshError=''`，失败只写 `refreshError`（旧 `items` 原样保留渲染）；`:56` 新增 `refreshError` 字段；注释与实现一致（G122 语义逐字）。
  - 模板 `:11-15`：ready 分支内、masonry 之前加非阻塞提示条 `data-testid="waterfall-refresh-error"`（复用本页既有 `.waterfall-page__state` 文本构件，零新增色值/间距）；首屏失败仍走 `:6-8` 错误块（无已提交数据可保留）。显示哪块由「有无已提交画面」＝`state` 单事实决定，未引入两套渲染分支。
  - **绿态**：`evidence/m2-r1-M2F-05-after.txt`——同一用例 1 passed（旧 12 卡仍在、hover 动作条可见、`waterfall-error` 计数 0、提示可见含 `HTTP 500`、撤注入后真实刷新成功提示消失）。用例名已在本报告与 seq 交付面登记。
- 未做的理由：无。

### M2F-06　展示来源有效行前端收敛单一实现（真改代码）

- 改前：`src/web/waterfall/external-links.js:12-14` 与 `src/web/waterfall/waterfall-model.js:33-35` 各写同一谓词。
  - **红态**：`evidence/m2-r1-M2F-06-before.txt`——`grep -rn "status !== 'unavailable_confirmed'" src/web`＝2 命中（两文件各一处）；`src/server` 侧 `selectedRowOf` 对照（跨进程边界，本单不动）。
- 改后：`waterfall-model.js:33-40` 新增权威导出 `displaySourceRow(card)`；`sourceIdDisplay`（`:42-46`）消费它；`external-links.js:8` import、`:14` `return displaySourceRow(card)?.originUrl ?? null`（对外签名 `sourceWorkHref(card)` 不变）。
  - **绿态**：`evidence/m2-r1-M2F-06-after.txt`——`grep` 谓词 src/web＝1 命中（`waterfall-model.js:36`）；`displaySourceRow` 消费面＝2 处（`sourceIdDisplay`、`sourceWorkHref`）＋定义，无旁路重写。
- 依赖方向说明：`external-links.js → waterfall-model.js` 同层单向（后者不 import 前者，无环）；服务端 `sort-key.js:18` `selectedRowOf` 未动——web 模块不被服务端 import，跨进程复用会破坏 web→server 单向依赖，故不动。
- 未做的理由：无。

## 2. 交付物与 gate

1. 代码/测试改动：上表 6 处，全部落回既有职责文件，无新增补丁文件；`sources/frozen/` 零字节改动。
2. 本文件（新建；旧报告正文未改，仅追加 §9）。
3. `m2-seq-table.md` seq 2、41 判定修正。
4. `m2-report.md` §6 数字同步＋追加 §9「r1 整改后补正」。
5. gate 原文：`evidence/m2-fix-r1-gate.txt`——`node --test` 935/934 pass/**fail 0**/1 skip；`npx playwright test tests/e2e/waterfall` **29 passed / 0 failed**（含新增 `122` 失败态用例与两支遮罩断言）；`verify-batch-plan`＝PASS V1–V7、`verify-schedule`＝PASS SCHEDULE（55 项/1120 条/后发 19）、`verify-batch-table B05`＝PASS BATCH-TABLE B05、`verify-readers`＝PASS ZERO-READER keys=867；体积裸命令 ALL_COUNT=2（两件登记数据 `.json`）、钩子口径 CODE_COUNT=0；指纹 `FILE=398 BYTES=26332 SHA=7ef1c3bb…e951`。

**FIX: 6/6**（六条阻断项全部落地，未做的理由栏无未做项；O-09 按补正版裁定不动作并登记事实出入待主控重裁定）

## 3. §五项自证

1. **功能完整**：六条逐条落地——M2F-01/02 判定行号＋一审结论与现有 e2e 引证；M2F-03 组件 `:80-94`＋断言 `waterfall.spec.js:186-229` 两处、红（实测黑遮罩）/绿（实测白遮罩）输出在案；M2F-04 删除后 grep 零引用＋模型层单测绿；M2F-05 失败态 e2e `'122 …'` 红态（旧卡片实测消失）→ 绿态（旧卡可交互＋提示在＋恢复后提示消失）；M2F-06 唯一谓词 `grep`=1＋既有 seq 2 e2e 绿。gate 全绿（fail 0、29 passed、四校验器 PASS、CODE_COUNT=0）。**成立。**
2. **模块化**：新增 `displaySourceRow` 落既有纯函数模块（无 DOM/框架依赖），`external-links.js` 同层单向 import 无环；主题取值走 `tokens.json` 既有令牌，组件零字面色值（`single-representation` 两条仍绿，在 29 e2e 之外的 `node --test` 全量里）。单文件 ≤20 KB：改动文件最大 `WaterfallPage.vue` 9248 B，钩子口径 `CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：本轮净减一处重复实现（有效行谓词 2→1），无新增覆写/旁路/兼容层；主题分支直接修正既有样式规则（沿用 Vuetify theme 层，未造第二套主题系统）；失败分支直接改 `refreshView`，未在模板外加第二份渲染逻辑；六处改动零新增文件。**成立。**
4. **禁止给不存在的东西加判定**：删除 `resetRotation`（唯一零消费者导出）后全仓零引用；新增面均有真实消费者——`displaySourceRow` 2 个消费点、`--wf-mask-light` 1 个消费点（`WaterfallCard` light 分支）、`refreshError` 模板/分支成对使用；不预置 M4 卸载复位、不预置第二主题宿主、不新增原件没有的文字色令牌。**成立。**
5. **必须留下良好的修改空间**：「同一事实一处表示」本轮减少一处重复（谓词 2→1）；`refreshError` 与 `state` 分工单一（刷新失败 vs 首屏失败），M4/M5 接 SSE 重取复用同一失败分支无需改模板结构；遮罩分支与原件 L66 结构同构（基态＋`.theme--light` 覆写），后续 M3 主题体系落地时该构件无需重写。**成立。**
