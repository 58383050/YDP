# B04 M5 施工一审 r7（r6 FAIL/1 整改 r6 后全文重审）

> 判据 = 项目最高要求（五项原文照抄，缺一不可）：
> 1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
> 2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
> 3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
> 4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
> 5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
>
> 功能完整与第 2—5 项并列。审核 PASS 需五项同时成立。

本轮性质：接 r6（FAIL/1：`sourceRank` 零消费者 `export`），作者整改 r6（`artifacts/B04/m5-srfix-r6.md`，1 文件 1 行 7 字节）。整改产新字节，r6 判定作废，范围全文。

---

## 候选核对

审核开始、结束各独立复算一次（`node D:/tmp/hashtree.cjs`，范围 `src`+`tests`）：

```text
开始：FILES=349 TOTAL_BYTES=2522218 MANIFEST_SHA256=1ae8b33e23d9fbcf30127159f49074a5c4918d9de568c2f17241ed6cf21ec5d0
结束：FILES=349 TOTAL_BYTES=2522218 MANIFEST_SHA256=1ae8b33e23d9fbcf30127159f49074a5c4918d9de568c2f17241ed6cf21ec5d0
```

与任务书新基线一致，也与 `m5-srfix-r6.md:6` 自述一致。本轮只读；临时脚本只写 `D:/tmp/`（`r7-reconstruct.cjs`、`r7-exports.mjs`、`r6-repro.mjs`、`r6-b03.mjs`、`r6-scan.mjs`、`r6-assertscan.mjs`）。

---

## A. 单点是否真关闭 → **关闭**

**代码现状**（`src/server/crawl/source-order.js`，1535 B / 26 行）

```js
 8: function sourceRank(key) {            ← 无 export
 9:   const index = MAIN_SOURCE_KEYS.indexOf(key);
10:   return index < 0 ? MAIN_SOURCE_KEYS.length : index;
11: }
...
22: export function orderSourceKeys(keys) {
24:     (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),
```

**全仓引用**（本人实跑）

```text
$ grep -rn "sourceRank" src tests
src/server/crawl/source-order.js:8:function sourceRank(key) {
src/server/crawl/source-order.js:24:    (a, b) => sourceRank(a) - sourceRank(b) || String(a).localeCompare(String(b)),

$ grep -rn "from './source-order.js'" src
src/server/crawl/results.js:7:import { orderSourceKeys, isMainSource } from './source-order.js';
src/server/crawl/task-view.js:5:import { MAIN_SOURCE_KEYS, isMainSource, orderSourceKeys } from './source-order.js';
```

| 核验项 | 结果 |
|---|---|
| `:8` 无 `export` | 成立（`function sourceRank(key) {`） |
| `:24` 内部调用仍在 | 成立（`orderSourceKeys` 的比较器仍用它） |
| 两处 import 均不含 `sourceRank` | 成立 |
| `orderSourceKeys` 仍是唯一对外排序入口 | 成立（`results.js:31/51/68`、`task-view.js:101/196` 全走它） |
| 是否转出别名 / 加兼容层 | 无；未新增 `export {}`、未加 `// eslint-disable`、未改注释 |
| 证据 | `artifacts/B04/evidence/m5-r6-b01-before.txt`（`export function`）与 `-after.txt`（`function`），与本人 grep 一致 |

判定：**关闭**。这正是 r6 给出的唯一修法，且未用旁路替代。

---

## B. 是否夹带其他改动 → **无夹带**

不靠「字节差 7」自证，改用**清单重建反证**（`node D:/tmp/r7-reconstruct.cjs`）：在当前树上把 `source-order.js:8` 还原为 `export function sourceRank(key) {`（+7 字节），其余文件一字不动，按 `hashtree.cjs` 同一算法重算全量清单：

```text
reconstructed FILES=349 TOTAL_BYTES=2522225
reconstructed MANIFEST=64f848a3d6ae799153a942cf9649d0b20a7da9ad74440c69b509d59b929cfb10
equals r6 = true
```

重建结果与 r6 基线哈希**逐字节相等**，因此：

- 当前树与 r6 的差异**只**在 `src/server/crawl/source-order.js`；
- 差异**只**是第 8 行去掉 `export ` 七个字符（文件 1542 B → 1535 B，全量 2522225 → 2522218）；
- 其他 348 个文件（含 `results.js`、`task-view.js`、全部测试、全部 `src/web`）与 r6 完全一致，未夹带。

判定：**无夹带**。

---

## C. 全文复判

### C-1 对照表

```text
rows=121  unique_seq=121  duplicate=[]  status={in:121, partial:0, out:0}
anchors=338  out_of_range=1
```

唯一越界仍是 seq 361 的 `src/server/search-match.js:90-93`（文件 92 行，`matchesTerms` 实际 `:90-92`），与 r6 O-01 同址，未因本轮改动变化 → 观察项。

### C-2 抽验 26 组 / 29 条 seq（含 331—340 全 10 条）

本轮候选与 r6 逐字节等价（B 已证），下列落点与 r6 复判相同，并已按当前磁盘行号复核：

| seq | 义务项 | 当前落点 | 判定 |
|---|---|---|---|
| 331 | 不硬编码仅 Y/P/D，低频单列 | `results.js:29-31`、`task-view.js:101-112`、`TaskSourceProgress.vue:42-48` | 成立 |
| 332 | 低频统一进「其他来源」父组 | `ResultsArtistGroups.vue:46-52`、`task-view.js:134-144`、`TaskLastRound.vue:32-38` | 成立 |
| 333 | 默认收起 | `OtherSourcesGroup.vue:12-22`；e2e `:42` | 成立 |
| 334 | 无低频整组不渲染 | `OtherSourcesGroup.vue:9`；e2e `:22/26/31` | 成立 |
| 335 | 一源一行纵排 | `OtherSourcesGroup.vue:24-40、85-88` | 成立 |
| 336 | 多开（无局部 Locked 面） | `other-sources-state.js:45-58`；e2e `:118-134` | 成立 |
| 337 | 再点只收自身 | `other-sources-state.js:54-58`、`TaskSourceProgress.vue:150-152` | 成立 |
| 338 | 切对象清子详情 | `TaskSourceProgress.vue:129-131`、`TaskHistory.vue:112-116`、`other-sources-state.js:60-62` | 成立 |
| 339 | 父组跨对象继承 | `store.js:40/43/208-210/213-215`、`other-sources-state.js:22-41`、`TaskHistory.vue:99-102` | 成立 |
| 340 | 登记稳定序、单一权威 | `source-order.js:22-26`、`results.js:31/51/68` | 成立 |
| 341 | 总览先于分组 | `ResultsPage.vue:18`、`results.js:112-126` | 成立 |
| 343 | 默认只显摘要 | `ResultsArtistGroups.vue:28、101` | 成立 |
| 346 | 画师稳定序 | `results.js:89`、`results-routes.js:38` | 成立 |
| 347 | 只列真实参与、0 也保留 | `results.js:83、109`；集成 `:36` | 成立 |
| 350 | 显示名/账号/别名可搜 | `results.js:16-24`、`results-routes.js:40-51`；集成 `:55-76` | 成立 |
| 351 | 连续包含 | `search-match.js:75-85`；集成 `:72` | 成立 |
| 354 | 拼音只从显示名派生 | `results.js:16-24`、`search-match.js:75-85`、`query.js:74-77` | 成立 |
| 355 | 全拼 + 逐字首字母 | `search-match.js:22-60`；单测 `:50/56` | 成立 |
| 361 | 多词 AND 可跨字段 | `results.js:100-101`；集成 `:94` | 成立 |
| 362 | 候选只取已验收来源 | `results-routes.js:54-59`、`results.js:67-69` | 成立 |
| 365 | 来源 OR × 文本 AND | `results.js:94-98、100-101`；集成 `:119-125` | 成立 |
| 378 | 切内页保留来源选择 | `store.js:48-55`、`ResultsPage.vue:306` | 成立 |
| 383 | 后台新增不打断阅读 | `ResultsPage.vue:202-209`；集成 `:185` | 成立 |
| 417/418/419 | 滑块 5/8px、命中 14px、最短 32px | `NewArtistToasts.vue:230-253`、`tokens.json:68-71`；e2e `results-toast-region.spec.js:36` | 成立 |
| 436/438 | 窄屏三行、宽屏 1:1:1 | `BatchKpiCards.vue:125-140` | 成立 |
| 450 | 窗口内只换值不重启高亮 | `BatchKpiCards.vue:74-80`；e2e `:96` | 成立 |

### C-3 三条行为复跑（本轮重跑，不复用 r6 结论）

`node D:/tmp/r6-repro.mjs`（真服务 + 真 Chrome）：

```text
B01 open-count (step, total, own, prev)= [["entry(anomalyY)",1,1],["clickK",1,1,0],["clickP",1,1,0],["clickQ",1,1,0]]
B01 lowfreq detail has UID label = true
B01 lowfreq detail text = "…核对时间 当前未知 逐 UID 访问状态 当前未知"
B02 A: open= 1 detail= "实际检查 11"
B02 B: open= 1 childDetailCount= 0
B02 B after re-click: detail= "实际检查 22"
```

`node D:/tmp/r6-b03.mjs`（内存真库 + 真仓储 + 真路由）：

```text
storedParticipation : ["K1","K_1"]
orderSourceKeys     : ["K_1","K1"]
sourceOptions       : ["Y","P","D","K_1","K1"]
groupSources        : ["K_1","K1"]
groupParticipated   : ["K_1","K1"]
summary==detail: true
```

单开恒为 1、低频 UID 字段在场、父组继承 + 子详情清空 + 数据隔离（11→22）、来源四序一致——三条行为与 r6 相同，未因去 `export` 改变。

### C-4 空转断言扫描

```text
files=180  parseErrors=0  expect=1373  assert=3544  skip=1
conditional expect=1  （task-scroll.spec.js:236，固定三次循环）
conditional assert=10 （与 r2 同址：page-facts-pending:29、page-facts-recovery:79、port-pool:229、
                       port-qualification:145、refresh:96、dependency-direction:88、
                       port-pool-switch:20/21/25/26；M5 改动文件内 0 处）
toBeTruthy=1          （results-kpi.spec.js:129，其后仍有具体值与时间断言）
```

与 r6 完全一致，未新增 skip、未新增条件断言、未减少断言。

### C-5 未知不写 0

`TaskSourceProgress.fieldText/uidText` → 「当前未知」；`TaskHistory.valText` → `TASK_UNKNOWN`；`kpiDisplay` → 「未知/待核实」；`results.js` 一律 `?? null`。实测 K 详情 11 个未知字段全为「当前未知」，无 0 代值。

### C-6 无消费者公开面（本轮按任务书扩到**模块级 export**）

扫描口径：`src` 全部 `.js`+`.vue`（`.vue` 只取 `<script>`）的 `export function/const/let/var/class` 与 `export { … }`，按标识符在**其他 src 文件**与**tests**中的引用计数（`D:/tmp/r7-exports.mjs`）：

```text
exports=423   ZERO(any)=3   TEST_ONLY=57
```

| 类别 | 条目 | 归属 | 本轮判定 |
|---|---|---|---|
| ZERO | `src/server/platform/adapters/danbooru.js:8 DANBOORU_ORIGIN`（仅 `:10` 同文件默认参数使用） | B02 来源适配 | 范围外既有项 → O-01 |
| ZERO | `src/server/platform/adapters/pixiv.js:14 PIXIV_ORIGIN`（仅 `:16` 同文件默认参数使用） | B02 来源适配 | 范围外既有项 → O-01 |
| ZERO | `src/server/platform/adapters/yandere.js:11 YANDE_ORIGIN`（全仓无任何使用，含同文件） | B02 来源适配 | 范围外既有项 → O-01 |
| TEST_ONLY | 57 项（如 `task-state.js` 的 `SOURCE_PRIORITY/firstAnomalySource/sourceAfterTaskSwitch`） | 多为 M1—M4 | `verify-readers` 口径「不阻断，登记」；均有测试 import |

M5 本轮新增/保留的公开面（`createOtherGroupOpen`、`setTaskHistoryOtherOpen`、`progressSourceAfterTaskSwitch`、`orderSourceKeys`、`isMainSource`、`MAIN_SOURCE_KEYS`）**均有 src 生产读者**；`sourceRank` 已降为文件内函数，M5 范围内 ZERO＝0。

三处 ZERO 全在 B02 适配器文件，**不在本轮改动范围**（B 已逐字节证明其与 r6 一致，r6 整改单只列 `source-order.js` 一处），故不构成本轮 M5 的阻断；已登记 O-01，建议由 B02 或终局审计按同一判例（`m5-fix-review-r3.md:39-84`）清理。

### C-7 三项唯一落点复核

| 事实 | 判断 |
|---|---|
| 来源分类（main/其他） | `isMainSource` 唯一；成果与任务三面共用 |
| 来源完整排序 | `orderSourceKeys` 唯一对外入口；比较器 `sourceRank` 已不外泄；`results.js` 无本地比较器；真库四序一致 |
| 单开 vs 多开 | progress 面单键（G306 局部 Locked）；无局部 Locked 面用 `createOtherSourcesState` 多开（G350/G351）；分叉有原件依据 |
| 父组开合 | progress/lastRound 按面、历史按轮次；粒度不同，非同一事实两份表示 |

---

## D. 五项逐条表态 + gate 实跑

```text
$ node --test
ℹ tests 871  ℹ pass 870  ℹ fail 0  ℹ skipped 1  ℹ todo 0          （exit 0）

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

$ node tools/verify-batch-table.mjs B04
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=827

$ Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and $_.Extension -in '.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html' }
count=0      （最大 src/server/main.js 19946 B、src/server/crawl/repository.js 19510 B）

$ npm.cmd run build
✓ 580 modules transformed.  ✓ built in 13.87s                      （exit 0）

$ npx.cmd playwright test
217 passed (1.1m)                                                  （exit 0）
```

环境注记（不构成代码问题）：本会话在 Git Bash 下调用 `npm.cmd`/`npx.cmd` 时，cmd 子进程收到 POSIX 形式 PATH，报 `'"node"' 不是内部或外部命令`；同一命令在 PowerShell 下 exit 0。为排除「命令本身失效」，我另以 `node node_modules/vite/bin/vite.js build` 直跑同一 `vite build`（`package.json:11`），同样 `✓ built in 14.59s`。上表 build / playwright 结果取自 PowerShell 实跑。

| 最高要求 | 判断 | 依据 |
|---|---|---|
| 1 功能完整 | **成立** | 本轮不新增/不改变业务义务；三条行为复跑结果与 r6 相同；121 行 `in=121`；抽验 29 条 seq 无缺 |
| 2 模块化 | **成立** | 改动只删一个导出前缀，无新文件/新层；领域单测直跑 871 例；代码扩展名 `count=0` |
| 3 禁止补丁套补丁 | **成立** | 未转出别名、未加旁路；来源序唯一对外入口仍是 `orderSourceKeys`，比较器只在本模块 |
| 4 不给不存在的东西加判定 | **成立（M5 范围）** | `sourceRank` 已无公开面；M5 新增公开面均有 src 生产读者；模块级 ZERO 仅剩 3 处 B02 既有项，已登记 O-01 |
| 5 修改空间、同事实单一表示 | **成立** | 1 文件 1 行 7 字节，清单重建证明无夹带；`sourceRank` 只在本模块表示登记序 |

---

## 阻断清单

无。

---

## 观察项（不阻断）

1. **O-01（承 r7 任务书「连模块级 export 一起扫」）** 全仓仍有 3 个零消费者模块级导出，全在 B02 来源适配器，非本轮改动：
   - `src/server/platform/adapters/danbooru.js:8 DANBOORU_ORIGIN`：仅 `:10` 同文件默认参数使用，外部 import 0；
   - `src/server/platform/adapters/pixiv.js:14 PIXIV_ORIGIN`：仅 `:16` 同文件默认参数使用，外部 import 0；
   - `src/server/platform/adapters/yandere.js:11 YANDE_ORIGIN`：全仓无任何使用（同文件也没有），属死常量。
   与本轮 `sourceRank` 同类（`m5-fix-review-r3.md:39-84` 判例）。B 已逐字节证明这三个文件与 r6 完全一致，r6 整改单亦只列 `source-order.js` 一处（`m5-srfix-r6.md:8`），故判为**范围外既有项**，不阻断 M5；建议由 B02 负责批次或终局勾选阶段按同一判例清理（前两者去 `export`，`YANDE_ORIGIN` 直接删除）。
2. **O-02** seq 361 代码锚点越界：`src/server/search-match.js:90-93`，文件 92 行，`matchesTerms` 实际 `:90-92`（承 r6 O-01）。
3. **O-03** seq 430 锚点标签与行号不符：写 `ResultsPage.vue:17-18（rp__scroll）`，`rp__scroll` 在 `:16`（承 r6 O-02）。
4. **O-04** e2e 339 历史的载荷两侧 K 同为 `checked: 6`（`_task-payload.js:126`），用例本身无法区分新旧画师数值；数据隔离我已用 11/22 独立复现（C-3），实现层也无旧快照缓存（承 r6 O-03）。
5. **O-05** progress 面单键残留态：已展开低频来源若从 `sources` 消失（同任务内数据变化），`expandedKey` 仍保留该键；若来源稍后重现会未经点击自动展开。现有 seq 未规定该场景（承 r6 O-04）。
6. **O-06** 历史面父态按 `roundId` 持有，跨画师只在「同一 roundId 再次出现」时可观测继承（二审 B02 的反例形态）；不同轮次之间不继承。二审以同一旧轮次为判据，故关闭；若后续要求扩大到新画师自己的轮次，需另行裁定（承 r6 O-05）。
7. **O-07** `verify-readers` 报 `TEST_ONLY createOtherSourcesState.methods.toggleOtherItem (src=0 tests=3)`：模板 `@toggle-item` 不在工具扫描范围（只读 `<script>`），属工具口径（承 r6 O-06）。
8. **O-08** 按任务书实跑 `npx playwright test` 会重写 `artifacts/B03/screenshots/**`（proof 夹具落图）；候选范围 `src`+`tests` 前后哈希一致，未受影响（承 r6 O-07）。
9. **O-09** 用例名「334 只有主来源的任务」在夹具改动后不再严格成立（任务 1 的 round 8 现含真实 K），但用例只验当前面与 round 9（均无低频），断言仍有效（承 r6 O-08）。
10. **O-10** 本会话 Git Bash 下 `npm.cmd`/`npx.cmd` 因 PATH 形式报 `'"node"' 不是内部或外部命令`；PowerShell 下同一命令 exit 0，`vite build` 直跑亦成功。属会话环境，不计入工程缺陷；后续若持续出现，可检查 PATH 中 `/c/nvm4w/nvm/nodejs`（该目录不存在）与 MSYS 路径转换。

---

## 结论

- 候选前后一致（`FILES=349 / TOTAL_BYTES=2522218 / 1ae8b33e…c5d0`），与整改报告自述一致。
- r6 唯一阻断 **真关闭**：`sourceRank` 已无 `export`、内部调用保留、两处 import 不含它、`orderSourceKeys` 仍是唯一对外排序入口。
- **无夹带**：以「当前树 + 还原 7 字节」重建的清单与 r6 哈希逐字节相等，差异只在该文件该行。
- 全文复判未见功能回退：三条行为复跑与 r6 相同，121 行 `in=121`，断言未减少、未新增 skip/条件断言，gate 全绿。
- M5 范围内已无零消费者公开面；仅剩 3 处 B02 既有同类项，已登记 O-01 并给出归属建议。
- 五项最高要求在本批范围内同时成立。

FINAL: PASS/0
