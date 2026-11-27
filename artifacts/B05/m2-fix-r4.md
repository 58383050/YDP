# B05 M2 · 整改 r4（闭合一审增量 r5 `FAIL/1` ＋ 六条观察）

判据 = 项目最高要求（五项，原文见派单）——逐条自证见 §5。
一审依据：`artifacts/B05/m2-first-review-r5.md` §3（M2R5-01…07）、§4（I1/I2/I3）。
上一轮整改：`artifacts/B05/m2-fix-r3.md`；本轮基线指纹 `FILE=398 BYTES=26348 SHA=f0f71159…fd80ab`。
证据原文：`evidence/m2-fix-r4-gate.txt`、`evidence/m2-fix-r4-probe.txt`、`evidence/m2-fix-r4-fp.txt`。

## §1 M2R5-01（阻断）· 删除「已完成」死分支

### 1.1 被删行与旧注释原文（逐字）

`src/web/waterfall/WaterfallPage.vue` 改前 `:155-159`：

```js
      // G121 原子提交：同一目标页只提交一次。在途期间重复点击不重复发起；已完成
      // （追加目标不大于当前页）不重复追加——末页入口会在提交后消失，但点击可能早于
      // 重渲染到达，故在提交职责内判，不在追加后清洗 items，也不另存分页状态。
      if (this.pendingPage !== null) return;
      if (append && page <= this.page) return;
```

删除的是第 159 行整行 `if (append && page <= this.page) return;`（含其上三行注释整体重写）。

### 1.2 改后（`WaterfallPage.vue:155-158`）

```js
      // G121 原子提交：在途期由 pendingPage 拦下重复发起（不另存分页状态、不在追加后
      // 清洗 items）；「已完成不重复追加」由模板末页入口保证——提交后 page 追上
      // pageCount，按钮随 v-if="pageCountKnown && page < pageCount" 消失。
      if (this.pendingPage !== null) return;
```

- 注释只陈述真实事实：在途由 `pendingPage` 保证至多一次发起；「已完成」关系由模板 `:22` 的 `v-if="pageCountKnown && page < pageCount"` 保证（提交后 `page` 追上 `pageCount`，入口从 DOM 消失）。
- 删去「故在提交职责内判」「点击可能早于重渲染到达」两句——该断言与实物不符（一审事实二：该窗口目标页是 `pageCount + 1`，`<= this.page` 仍假）。
- 未采「改成 `page > this.pageCount`」方案：末页入口不出现已由模板保证，再加一条即第 4 项「对上层已保证的不变量重复校验」。

### 1.3 删除是否破坏既有义务（反证）

| 检查 | 结论 | 原文 |
|---|---|---|
| 调用方是否仍唯一 | 是，仅 `loadMore()` 传 `this.page + 1` | `grep -rn "seekTo" src tests` → `WaterfallPage.vue:154`（定义）、`:177`（唯一调用） |
| 是否有第二处依赖「已完成」判据 | 无 | `grep -rn "两条守卫\|page <= this.page" src tests` → **0 命中**（新注释里也无这两处字面） |
| 末页入口是否真的不出现 | 是（探针 `moreBtn=0`，`page=2=pageCount`），且按钮唯一绑定 `@click="loadMore"`（`:23`） | `evidence/m2-fix-r4-probe.txt` |
| 既有断言/用例名是否被改 | 未改 | 本轮 `tests/` 零写入（`paging.spec.js` mtime 仍 02:57＝r3，见 §3.6） |

### 1.4 在途守卫仍覆盖「双击同一按钮」（既有断言实跑，未新增用例）

`tests/e2e/waterfall/paging.spec.js:7`「118/119 首屏 40 张＋加载更多取回 45 张」原样通过：

```text
[1/35] [chromium] › tests\e2e\waterfall\paging.spec.js:7:1 › 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）
```

其断言逐条落在本轮改动上：`pageRequests === 1`（`:26-30` 延迟 400ms 路由、`:31` `dblclick`、`:33` 断言）、`items` `toHaveCount(45)`（`:32`）、`unique === 45`（`:35-39`）、末页入口 `toHaveCount(0)`（`:40`）。行为探针同结论：

```text
BEFORE_BTN=1
DOUBLE_MORE={"items":45,"unique":45,"page":2,"pageCount":2,"pendingPage":null,"moreBtn":0}
PAGE_REQUESTS=1
```

未新增用例去覆盖「提交完成后再次调用 `loadMore`」这一真实点击不可达的窗口（一审 §3 明示该窗口对真实点击不可达，其保证来自模板）。

## §2 六条观察逐条落点

| 编号 | 位置 | 改前 | 改后 | 核对 |
|---|---|---|---|---|
| **M2R5-02** | `artifacts/B05/m2-seq-table.md:29`（seq 41 格） | 前半句「M2 交词典数据、**端点**、旧行为复现与缺席反证」，与同格后半句「端点已随 M4」互斥 | 「M2 交数据文件＋来源登记＋旧行为复现＋缺席反证」 | 同格「端点 `GET /api/waterfall/tag-cn` 亦于整改 r3 删除……随 M4 重建」保留；一格内不再有两个相反表示 |
| **M2R5-03** | `artifacts/B05/m2-report.md:99`、`:111` | `:99`「M2 保留词典数据、**端点**、旧行为复现与缺席反证」；`:111`「词典数据与 `GET /api/waterfall/tag-cn` 端点保留（端点有 e2e 直取，属数据可用性证据）」 | `:99`「M2 保留词典数据、来源登记、旧行为复现与缺席反证」；`:111`「词典数据与来源登记保留（数据文件在册、旧行为复现与页面缺席反证属数据可用性证据）」，整句「端点有 e2e 直取」删除 | 选「就地去掉端点字样」，未另加取代声明（两者不并存）；`grep -n "端点有 e2e 直取" artifacts/B05/m2-report.md` 为 0 |
| **M2R5-04** | `sources/SOURCE_RECORD.json:116` `purpose` 尾 | 「……（[选择] P5，沿 B04 §11 pinyin_dictionary 先例）。」 | 末尾追加「（该端点与 `src/web/waterfall/tag-cn.js` 随 M4 建）」 | `bytes=388749`／`sha256=d67f7126…`／`keys=11790`／`stored_as` 一字未动；`json.loads` 通过 |
| **M2R5-05** | `artifacts/B05/m2-fix-r3.md:12` | 「`src/server/main.js:310`、`tests/unit/platform/m7-negatives.test.js:127` 注释同步为「端点随 M4」」 | 「`src/server/main.js:310` 注释改「标签中文映射端点随 M4」；`tests/unit/platform/m7-negatives.test.js:127` 读面清单删去 `/tag-cn`（现只列 `/api/waterfall`、`/page`）」 | 实核 `m7-negatives.test.js:127` 原文即「瀑布流读面——GET /api/waterfall、/page 均只读」，全文件无「端点随 M4」字样——原声明撤回，改述为实际改动 |
| **M2R5-05**（其二） | `artifacts/B05/evidence/m2-fix-r3-gate.txt:6` | 「改动面」列 8 件，漏拆分源 | 补一行「`tests/e2e/waterfall/waterfall.spec.js`（拆分源 20753 → 14284 B，用例迁 `paging.spec.js`）」 | 该清单与一审 §1.3 的 9 件一致（`paging.spec.js` 新＋`waterfall.spec.js` 拆） |
| **M2R5-06** | `src/server/main.js` | 19923 B（距 20000 B 剩 77 B） | **不修**，只登记 | 本轮该文件零字符改动（mtime 仍 02:50、`wc -c` 仍 19923）；下一轮触及它时按职责边界评估拆分 |
| **M2R5-07** | `artifacts/B05/m2-fix-r3.md:51`、`artifacts/B05/m2-report.md:137` | 「在途关系只有 `pendingPage`＋**两条守卫**」 | 「`pendingPage`＋在途守卫（末页入口由模板 `v-if` 收起）」 | 与 §1 实物一致；`grep -rn "两条守卫" src tests` 0 命中 |

**同事实的其他两处过期表述（随 M2R5-01 一并就地改，未新增更正段）**：`m2-report.md:124`（§11 摘要「① M2S2-01 采用「在途不重复发起＋已完成不重复追加」」→ 注明「已完成」半为死分支、r4 已删，该关系由模板末页入口保证）、`:126`（§11 M2S2-01 行的 `:154-159`／「两行守卫」描述 → 实况 `:158`＋`:173`，且「红态」注明移的是「在途守卫与现已删除的『已完成』行」；同段 §11 M2S2-02 的 `m7-negatives.test.js:127` 同步改述，与 M2R5-05 同口径）。理由：这三处与 M2R5-01/05/07 是同一事实，留着即第 5 项所指的重复且相反表示。

## §3 gate（全部本轮亲跑，原文见 `evidence/m2-fix-r4-gate.txt`）

1. `node --test`（EXIT=0）：`tests 936 / pass 935 / fail 0 / skipped 1`。
2. `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall --output=D:/tmp/b05-r4-pw`：**35 passed (17.4s)**，四例分页用例在列（`paging.spec.js:7/:46/:69/:97`）。先 `export PATH="/c/Program Files/nodejs:$PATH"`，未改 `playwright.config.js`，未用 `test-results/`。
3. 四校验器末行：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=863`。
4. 体积：`ALL_COUNT=2 / CODE_COUNT=0`（两件均为登记数据文件：`tag-cn.json` 388749、`pinyin-table.json` 266981）。
5. 指纹：见 §4。
6. 构建：`npm.cmd run build` 成功（`index-Cxqi0_Ii.js` 354.02 kB），`dist/web` 已按本轮 Vue 重建——e2e 跑的是含删除行的新包。

## §4 新指纹

```text
FILE=398 BYTES=26348
SHA=53d0105a98e6e9e47b98984539a4958995fe0db6b417036154112312d01e9615
```

- 改前：`SHA=f0f711597520e616ec40dca1f5cd277f862b1a55b28b874c53f805cbccfd80ab`。
- 变化仅来自 `src/web/waterfall/WaterfallPage.vue`（11247 → **11160 B**，−87 B：删 1 行、注释 3 行→3 行）。`FILE`／`BYTES` 不变（清单无增删文件）。

## §5 五项自证

1. **功能完整**：M2R5-01 有删改位置（`:155-158`）＋既有断言实跑（`paging.spec.js:7` 通过，`pageRequests=1 / items=45 / unique=45 / moreBtn=0`）；六条观察逐条给落点与核对；25 行判定与缺段不变（13/12/0）。**成立。**
2. **模块化**：只改既有文件内的一行与三行注释，无新文件、无新层；领域与 UI 分层未动；`CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：不是在死分支外再包一层，而是删除它并让注释回到真实事实；分页「同一目标页只提交一次」仍只有 `pendingPage` 一个权威实现＋模板一处入口条件。**成立。**
4. **禁止给不存在的东西加判定**：本轮同样是**减少**——删 1 条不可达分支、删注释里与实物不符的两句；未新增公开面、未新增兜底分支、未对模板已保证的末页条件重复校验。**成立。**
5. **必须留下良好的修改空间**：分页在途关系仍是一处（`pendingPage`＋一条守卫），M3 页码跳转直接复用；记录层四处就地改写，同一事实只有一种表述，无追加式更正段。**成立。**

## §6 与最高要求的冲突

无。本轮不需要在任何位置变通执行；M2R5-06 属余量观察，按派单「只登记不修」处理。

---

**范围声明**：本轮只动 `src/web/waterfall/WaterfallPage.vue`（`:155-159`）、`artifacts/B05/{m2-seq-table.md,m2-report.md,m2-fix-r3.md}`、`artifacts/B05/evidence/m2-fix-r3-gate.txt`（改动面清单一行）、`sources/SOURCE_RECORD.json`（`purpose` 一字段）、并新建 `m2-fix-r4.md`。`artifacts/B05/fill.json`、`rule-table.md`、`sources/frozen/`、既有审核报告未动；`tests/` 本轮零写入；`dist/web` 因 `WaterfallPage.vue` 改动**已重建**（供 e2e 实跑新包）；`src/server/main.js` 零字符改动。
