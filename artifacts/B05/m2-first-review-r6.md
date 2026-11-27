FIRST_REVIEW_INCREMENTAL: PASS/0

# B05 施工 M2 · 一审 增量 r6（判整改 r4：M2R5-01 闭合＋六条落点）

判据＝项目最高要求五项（原文见派单）。本轮只判：① 上一轮唯一阻断 M2R5-01 是否闭合；② 六条非阻断项的落点；③ 本轮整改是否新引入问题。不重判 25 条全量、不填 G 行终态、不审方案语义。

**结论**：M2R5-01 已闭合——死分支整行删除，注释只留真实事实（在途＝`pendingPage`；已完成＝模板 `:22` 的 `v-if` 使入口消失），未以 `page > pageCount` 之类替换；删后无真实空白（`seekTo` 调用方仍唯一、模板 `:22/:23` 仍是末页入口唯一来源、`applyView` 仍按 `append` 原子替换/追加）；未为不可达窗口新增测试。六条非阻断项全部落地。另发现两条记录层残留（§6，非阻断、非本轮引入）。故判 **PASS/0**。

## §1 增量资格、指纹与改动面

### 1.1 增量资格

- 基线＝同一审核会话的上一轮 `m2-first-review-r5.md`（FAIL/1），不是整改自述。
- 亲读：`m2-fix-r4.md`、`evidence/m2-fix-r4-{gate,probe,fp}.txt`、`WaterfallPage.vue` 全文、`paging.spec.js`、`m2-seq-table.md`、`m2-report.md`（§1/§3/§10/§11）、`m2-fix-r3.md`、`evidence/m2-fix-r3-gate.txt`、`sources/SOURCE_RECORD.json`、`plan-change-r4b.md`。
- 方案 `construction-plan.md` 03:17 的 +473 B 来自 `plan-change-r4b.md`（§14.2 补登 `waterfall-model.test.js` 与表头件数 33→34）。实核：该单测本就存在（2518 B，r2 新建）且已被 M2 审核引用；r4b 只补预算表登记，不改 seq 归属、不改 §7 证据行。**不影响 M2 交付义务与证据引用，按派单不计入本轮射程。**

### 1.2 指纹

开审与收尾各跑一次，两次相同，且与派单 §0 一致：

~~~text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615
~~~

### 1.3 改动面

`find src tests -newermt "2026-11-16 03:05"` → **仅 1 件**：

| 文件 | B | mtime |
|---|---:|---|
| src/web/waterfall/WaterfallPage.vue | 11160 | 03:13（11247→11160，−87 B） |

`tests/` 本轮**零写入**（`paging.spec.js`、`waterfall.spec.js` mtime 仍 02:57＝r3）；`src/server/main.js` 零字符改动（19923 B、mtime 仍 02:50）。

记录层（03:14—03:16）：`sources/SOURCE_RECORD.json`（10805）、`m2-seq-table.md`（13224）、`evidence/m2-fix-r3-gate.txt`（3301）、`m2-fix-r3.md`（8252）、`evidence/m2-fix-r4-{probe,gate,fp}.txt`、`m2-fix-r4.md`（10785）、`m2-report.md`（28361）。主控侧：`construction-plan.md` 03:17、`plan-change-r4b.md` 03:18、`plan-change-r4-review-r1.md` 03:17。`fill.json`／`rule-table.md` 仍停 11-15 22:06，既有审核报告零写入。

`dist/web` 03:14 重建（晚于 03:13 的 Vue 改动），本轮 e2e 跑的是含删除行的新包（`index-Cxqi0_Ii.js`，359349 B）。

## §2 M2R5-01 闭合（逐条对派单 §1.1—1.3）

### 2.1 死分支已删、注释只述真实事实、未换新校验

`WaterfallPage.vue:154-158` 现文：

```js
    async seekTo(page, { append = false } = {}) {
      // G121 原子提交：在途期由 pendingPage 拦下重复发起（不另存分页状态、不在追加后
      // 清洗 items）；「已完成不重复追加」由模板末页入口保证——提交后 page 追上
      // pageCount，按钮随 v-if="pageCountKnown && page < pageCount" 消失。
      if (this.pendingPage !== null) return;
      this.pendingPage = page;
```

- `if (append && page <= this.page) return;` 已整行删除；`grep -rn "page <= this.page" src tests` → **0 命中**（仅历史审核/整改文档里留有原文引用）。
- 未替换成 `page > pageCount` 类校验：`grep -n "pageCount" WaterfallPage.vue` → 仅模板 `:22`、data `:63/:64`、`applyView` `:135/:136`、注释 `:157`，`seekTo` 体内无任何 `pageCount` 判定。
- 注释三句均与实物对应：在途由 `pendingPage`（`:158` 读、`:159` 记账、`:173` finally 清）保证至多一次发起；「已完成」由模板 `:22` 的 `v-if` 收起入口保证；「不另存分页状态、不在追加后清洗 items」与 `applyView`（`:129-138`，`append ? [...items, ...pageItems] : pageItems`）一致。

### 2.2 删后无真实空白

| 检查 | 实测 |
|---|---|
| `seekTo` 调用方仍唯一 | `grep -rn "seekTo" src tests` → `:154`（定义）、`:177`（`loadMore` 内唯一调用，传 `this.page + 1`） |
| 模板 `:22/:23` 仍是末页入口唯一来源 | `grep -n "waterfall-load-more\|@click=\"loadMore\""` → 仅 `:23` 一处按钮、一处 `@click`；`:22` 是唯一 `v-if="pageCountKnown && page < pageCount"` |
| `applyView` 仍按 `append` 原子替换/追加 | `:129-138` 未改；无 Set 清洗、无第二次赋值、无第二份 items |
| 提交完成后入口真的不存在（真实点击） | 探针：`POST_COMPLETION_CLICK=not_found PAGE_REQUESTS_AFTER=1` |

### 2.3 本轮行为探针（仓外 stdin，不落仓；真实服务＋Chrome `channel:'chrome'`）

~~~text
DOUBLE_MORE={"items":45,"unique":45,"page":2,"pageCount":2,"pending":null,"moreBtn":0} PAGE_REQUESTS=1
POST_COMPLETION_CLICK=not_found PAGE_REQUESTS_AFTER=1
~~~

探针步骤：`seedWaterfall(env,{count:45})` → 首屏 40 → `page.route('**/api/waterfall/page?*')` 延迟 400ms 并计数 → `dblclick` 末页入口 → 读 `items/unique/page/pageCount/pendingPage/moreBtn` → 再对 `waterfall-load-more` 发一次**真实 click**（1200ms 超时）。结果：双击只 1 次请求、45 张、45 个唯一键、`pendingPage=null`、按钮 `count=0`；完成后的真实点击找不到元素，请求数仍为 1。**「已完成不重复追加」由入口消失保证，不是由 seekTo 内判定保证——与注释一致。**

### 2.4 未为不可达窗口新增测试

`tests/` 本轮零写入（§1.3）；`paging.spec.js` 仍 4 例、6790 B、mtime 02:57；`waterfall.spec.js` 20 例、14284 B、02:57。没有「提交完成后再次调用 `loadMore`」之类新用例。

## §3 六条非阻断项逐条

| 编号 | 要求 | 实核 | 判 |
|---|---|---|---|
| M2R5-02 | `m2-seq-table.md:29` seq 41 格不再自相矛盾 | 格尾现为「M2 交数据文件＋来源登记＋旧行为复现＋缺席反证」，同格后段「端点亦于整改 r3 删除……随 M4 重建」保留；一格内无相反表示 | 闭合 |
| M2R5-03 | `m2-report.md:99/:111` 端点陈述已清或已被 §11 覆盖 | `:99`＝「M2 保留词典数据、来源登记、旧行为复现与缺席反证」；`:111`＝「词典数据与来源登记保留（数据文件在册、旧行为复现与页面缺席反证属数据可用性证据）」；`grep "端点有 e2e 直取"` → 0 | 闭合 |
| M2R5-04 | `SOURCE_RECORD.json:116` purpose 加「随 M4 建」，`bytes/sha256/keys` 未变 | purpose 尾追加「（该端点与 `src/web/waterfall/tag-cn.js` 随 M4 建）」；`JSON.parse` 通过；`bytes=388749`、`sha256=d67f7126…a4c7`、`coverage.keys=11790`、`stored_as` 未变；磁盘文件实算 `388749 / d67f7126… / 11790` 一致 | 闭合 |
| M2R5-05① | `m2-fix-r3.md:12` 不实声明已改 | 现文：「`main.js:310` 注释改『标签中文映射端点随 M4』；`m7-negatives.test.js:127` 读面清单删去 `/tag-cn`（现只列 `/api/waterfall`、`/page`）」。独立佐证：`D:/tmp/b05m2.out` 中 M2 期同一处编辑的 `old_string` 原文为「GET /api/waterfall、/page、/tag-cn 均只读」——r3 确实删了 `/tag-cn`，改述属实 | 闭合 |
| M2R5-05② | 「改动面」表补 `waterfall.spec.js` | `evidence/m2-fix-r3-gate.txt:4-7`（新增行在 `:7`）现列 9 件，含「`tests/e2e/waterfall/waterfall.spec.js`（拆分源 20753 → 14284 B，用例迁 `paging.spec.js`）」；与 §1.3 的 9 件一致 | 闭合 |
| M2R5-06 | `main.js` 本轮零字符新增 | 19923 B、mtime 02:50（与 r5 时点相同）；本轮无任何改动 | 闭合（按派单只登记不修） |
| M2R5-07 | 「两条守卫」表述按实际改写 | `m2-fix-r3.md:51`＝「`pendingPage`＋在途守卫（末页入口由模板 `v-if` 收起）」；`m2-report.md:137`＝「`pendingPage`＋在途守卫；末页由模板 `v-if` 收起入口」；`grep "两条守卫" src tests` → 0 | 闭合 |

整改单另行声明的三处同事实修正也已实核：`m2-report.md:124`（注明「已完成」半为死分支、r4 已删）、`:126`（`:154-159`／「两行守卫」→ `:158`＋`:173`，红态注明移的是「在途守卫与现已删除的『已完成』行」）、`:127`（`m7-negatives.test.js:127` 改述与 M2R5-05 同口径）。三处均与代码一致，未新增更正段。

## §4 I1／I2／I3

### I1 改动完备性（有无暗改）

整改单声明的每一处都在，且未越界：

| 声明 | 实物 | 判 |
|---|---|---|
| `WaterfallPage.vue` 删 `:159` 整行、注释 3 行重写 | `:154-158` 现文一致；文件 11160 B（−87） | 在 |
| `m2-seq-table.md:29` 改「M2 交数据文件＋来源登记＋旧行为复现＋缺席反证」 | 一致 | 在 |
| `m2-report.md:99/:111` 去端点字样 | 一致；`grep "端点有 e2e 直取"` → 0 | 在 |
| `m2-report.md:124/:126/:127` 三处同事实改写 | 一致（§3 末段已列原文） | 在 |
| `m2-fix-r3.md:12` 改述、`:51` 改「在途守卫」 | 一致 | 在 |
| `evidence/m2-fix-r3-gate.txt` 改动面补一行 | `:4-7` 块新增行 `:7`（拆分源一行），其余原文未动 | 在 |
| `sources/SOURCE_RECORD.json` purpose 追加一句 | 一致；JSON 合法；其余字段未变 | 在 |

改动面实核：`src,tests` 仅 `WaterfallPage.vue` 一件；`tests/` 零写入；`src/server/main.js` 零字符；`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告 mtime 未变。**无第 10 件、无范围外改动、无暗改。**

### I2 红→绿

- **绿（本轮亲跑）**：`paging.spec.js:7` 的四个断言全绿——`pageRequests===1`（`:33`）、`items` 45（`:32`）、`unique` 45（`:35-39`）、末页入口 0（`:40`）；探针独立复现 `DOUBLE_MORE={"items":45,"unique":45,…} PAGE_REQUESTS=1` 与 `POST_COMPLETION_CLICK=not_found`。
- **红（引既有证据）**：`evidence/m2-fix-r3-red.txt` 的 `Expected: 45 / Received: 50` 仍是该用例可红的证据；该红态是 r3 时「移除在途守卫与现已删除的『已完成』行」产生的。本轮删掉的是一条**从未触发**的分支，故删除不改变红/绿关系；当前代码要复现红必须再动在途守卫，本轮按只读纪律不做。
- 端点与亮度两条本轮未改，其 r2→r3 的红绿对照仍见 `m2-second-review-r2.md` §5.2 与 `m2-fix-r3-probe.txt`（`TAG_ENDPOINT=404`、`MODEL_EXPORTS` 无 `relativeLuminance`）；本轮复跑 `TAG_ENDPOINT=404` 与导出清单，结果不变。

### I3 消费端反证

- `pendingPage`：`WaterfallPage.vue` 内 4 处——`:68` 声明、`:158` 读、`:159` 记账、`:173` finally 清（`:155` 为注释提及）。无第二个分页状态、无 `Set` 清洗（`grep "new Set" WaterfallPage.vue` → 0；`this.items =` 仅 `:134` 一处原子赋值）。
- 末页入口：`waterfall-load-more` 与 `@click="loadMore"` 各仅 `:23` 一处；`loadMore` 仅 `:176-178` 一处定义。
- 上一轮阻断所依据的「死分支」：`page <= this.page` 在 `src tests` 0 命中，无残留判定。

## §5 gate 亲跑原文

全部本轮亲跑；E2E 一律 `--output=D:/tmp/…`，未改 `playwright.config.js`、未用 `test-results/`。

### 5.1 `node --test`

~~~text
$ node --test
ℹ tests 936
ℹ suites 0
ℹ pass 935
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 17002.8216
PIPESTATUS=0
~~~

### 5.2 waterfall E2E

~~~text
$ export PATH="/c/Program Files/nodejs:$PATH"
$ node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r6-pw2
  ok  4 [chromium] › tests\e2e\waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料） (5.6s)
  ok 16 [chromium] › tests\e2e\waterfall\paging.spec.js:46:1 › 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位） (2.3s)
  ok 23 [chromium] › tests\e2e\waterfall\paging.spec.js:69:1 › 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0 (2.2s)
  ok 28 [chromium] › tests\e2e\waterfall\paging.spec.js:97:1 › 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0） (704ms)
  35 passed (17.4s)
PIPESTATUS=0
~~~

同一命令本轮跑两次（先取尾部、再取分页四例原文），两次均 35 passed。

### 5.3 四支校验器

~~~text
$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B05
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05

$ node tools/verify-readers.mjs
  TEST_ONLY  createErrorReport.capture  (src/web/shell/error-report.js:48)  src=0 tests=4
  TEST_ONLY  createErrorReport.flush  (src/web/shell/error-report.js:48)  src=0 tests=5
PASS ZERO-READER keys=863
~~~

两行 `TEST_ONLY` 是既有观察（`error-report.js`，非 B05、非本轮；r5 报告因 `tail -2` 只显示后一行，两轮之间无变化）。四支末行均 PASS。

### 5.4 指纹与体积

~~~text
$ node D:/tmp/b05-fp.cjs
FILE=398 BYTES=26348
SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615

$ Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
266981 src\server\pinyin-table.json
388749 src\server\tag-cn.json
ALL_COUNT=2  CODE_COUNT=0
MAX_CODE=19923 main.js | 19819 repository.js | 19525 view.test.js
~~~

### 5.5 仓外探针

~~~text
DOUBLE_MORE={"items":45,"unique":45,"page":2,"pageCount":2,"pending":null,"moreBtn":0} PAGE_REQUESTS=1
POST_COMPLETION_CLICK=not_found PAGE_REQUESTS_AFTER=1
~~~

## §6 新引入问题

本轮整改本身未引入新的功能、结构或记录问题。以下两条为**本轮新暴露、但先于 r4 存在**的记录层残留，均不阻断，供下一轮顺手清理；不构成本轮 FAIL 依据。

### R6-01（非阻断，先于 r4）· 交付报告仍有两处把端点写成 M2 交付面，且 §11 的章节指针错位

- `m2-report.md:10`（§1 交付面）仍列「`src/server/tag-cn.json`＋`routes.js` GET /api/waterfall/tag-cn」；`:31`（§3 对 M1/既有文件的增量）仍写「+GET /api/waterfall/tag-cn（readFileSync tag-cn.json，失败如实 500）｜seq 41 端点是 M2 交付面」。
- `§11:127` 的取代声明写「§2 的 routes.js 行与 §3 seq 41 行」，实物位置是 §3:31（routes.js 行）与 §10:99（seq 41 记录），章节号两处都对不上；因此 `:10` 也不在任何被点名覆盖的范围内。
- 说明：派单 §1.4 只要求 `:99/:111`，两处已清（§3 已判闭合）；本条是同一事实的余留，不是本轮整改漏做。建议下一轮把 `:10`／`:31` 与 §11 的指针一并对齐，避免同一事实第三、第四种表述。

### R6-02（非阻断，本轮整改记录的自述偏差）· `m2-fix-r4.md:42` 的 grep 结论与实测不符

- 该行写「`grep -rn "两条守卫\|page <= this.page" src tests` → 仅剩本轮注释里的说明句」；实测 `src tests` **0 命中**，且新注释里既无「两条守卫」也无 `page <= this.page` 字面。
- 实质结论（无残留判定）成立，仅自述措辞与命令输出不一致；不影响代码与证据，建议改写为「0 命中」。

## §7 自检

- **判定范围**：只判 M2R5-01＋六条落点＋本轮新问题；未重判 25 行全量、未填 G 行终态、未审方案语义（r4b 只作范围说明，见 §1.1）。
- **只读**：除本报告外零写入。`find src tests -newermt "2026-11-16 03:19"` = 0；`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告未动；未执行 `git commit`／`checkout`／`stash`；未改 20 KB 阈值。
- **红态**：引既有 `evidence/m2-fix-r3-red.txt`；本轮未改产品代码造红。探针经 stdin 执行，临时文件只落 `D:/tmp/`。
- **gate**：`node --test`、waterfall e2e（两次）、四校验器、体积、指纹（开审/收尾）均亲跑；`webServer` 取不到 `node` 时按派单补 `PATH`，未改配置。
- **副作用**：e2e 的 `fixtures/proof.js` 固有写出 35 张截图到 `artifacts/B03/screenshots/`（03:22，覆盖同一路径，无新增目录）；该 35 张全部落在 HEAD 未跟踪路径（`git ls-files` 命中 0/35），故不产生任何已跟踪文件的字节变更——`git status` 的 112 项 `M` 与本轮零交集（开审前既有），181 项 `??` 为目录折叠项；`--output` 指向 `D:/tmp/b05-r6-pw`／`b05-r6-pw2`；`dist/web` 未由本席重建（03:14 为整改方构建，晚于 03:13 的 Vue 改动）。
- **落点**：`artifacts/B05/m2-first-review-r6.md`（新文件；r1—r5 未覆盖）。
