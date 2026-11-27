# B04 M5「S04 抓取成果内页」施工报告（121 seq）

> 范围：seq 331—340（10）、341—377（37）、378—431（54）、436—455（20），合计 121；随本批交付 SUP-04 / SUP-08 / SUP-09 / SUP-10。
> 不含 M6，不重做 M1—M4。`artifacts/B04/fill.json`、`artifacts/acceptance/*.csv`、`ledger/` 均未改动（主控回填）。

## 1. 交付物与位置

| 交付物 | 位置 | 状态 |
|---|---|---|
| 逐 seq 表（121 行） | `artifacts/B04/m5-seq-table.md` | 121 行；`in` 121 / `partial` 0 / `out` 0 |
| seq 表生成器（可复跑） | `artifacts/B04/gen-m5-seq-table.py` | 断言 seq 集合＝331—431＋436—455，行数＝121 |
| node 测试证据 | `artifacts/B04/evidence/m5-node.txt` | 859 tests / 858 pass / 1 skip / 0 fail |
| e2e 证据 | `artifacts/B04/evidence/m5-e2e.txt` | 208 passed（M5 新增 54 例） |
| gate 证据 | `artifacts/B04/evidence/m5-gate.txt` | 四条校验器 PASS ＋ 体积 `code_count=0` |
| SUP 证据 | `artifacts/B04/evidence/m5-sup.txt` | SUP-04/08/09/10 用例名与结果 |
| 施工进度 | `artifacts/B04/m5-progress.md` | 七段全「已完成」 |

seq 表自检（可复跑）：每行代码列至少一个 `文件:行`，共 121 行、0 行缺 `文件:行`；71 个唯一 `测试文件:行` 全部落在真实 `test(` 声明行上；文件存在性与行号范围 0 越界。

## 2. 新增/修改文件（字节数）

### 2.1 服务端

| 文件 | 字节 | 性质 |
|---|---|---|
| `src/server/db/migrations/015_crawl_participation.sql` | 942 | 新增（M5 预留号 015） |
| `src/server/pinyin-table.json` | 266981 | 新增（数据文件，json 不受 20 KB 代码钩子约束） |
| `src/server/search-match.js` | 3863 | 新增（折叠/分词/读音集合/拼音匹配） |
| `src/server/crawl/results.js` | 6312 | 新增（先筛后分页、分组、总览） |
| `src/server/crawl/results-routes.js` | 2893 | 新增（`/api/crawl/results` 与来源候选） |
| `src/server/crawl/participation.js` | 1165 | 新增（参与记录唯一写入口，自 `repository.js` 拆出） |
| `src/server/crawl/dashboard-services.js` | 951 | 新增（M4+M5 服务装配，压 `main.js` 体积） |
| `src/server/crawl/repository.js` | 19510 | 改（移出 participation，改 `...createParticipation(db)`） |
| `src/server/crawl/engine.js` | 10095 | 改（抓取前记参与，:99） |
| `src/server/crawl/counters.js` | 14191 | 改（`batchMetrics` 支持 artistId） |
| `src/server/artist-panel/query.js` | 4478 | 改（画师列表搜索并入拼音命中） |
| `src/server/main.js` | 19946 | 改（装配改走 `createDashboardServices`） |

### 2.2 前端

| 文件 | 字节 | 性质 |
|---|---|---|
| `src/web/dashboard/ResultsPage.vue` | 15950 | 新增（成果页壳、分页、锚点、会话态） |
| `src/web/dashboard/ResultsArtistGroups.vue` | 6045 | 新增 |
| `src/web/dashboard/OtherSourcesGroup.vue` | 3443 | 新增 |
| `src/web/dashboard/ResultsSearchBar.vue` | 1657 | 新增 |
| `src/web/dashboard/ResultsSourceFilter.vue` | 2965 | 新增 |
| `src/web/dashboard/BatchKpiCards.vue` | 4992 | 新增 |
| `src/web/dashboard/KpiCard.vue` | 2013 | 新增 |
| `src/web/dashboard/format.js` | 1373 | 新增（千分位/单位/绝对时间） |
| `src/web/dashboard/NewArtistToasts.vue` | 9633 | 新增（限高、自定义细滑块、锚点、拖动） |
| `src/web/dashboard/toast/useToastTimers.js` | 3810 | 新增（5s 生命期、暂停原因集合） |
| `src/web/dashboard/toast/ToastItem.vue` | 1821 | 新增 |
| `src/web/shell/store.js` | 9343 | 改（`resultsUi` 会话态） |
| `src/web/shell/tokens.json` | 1985 | 改（`results` 令牌组） |
| `src/web/dashboard/DashboardPage.vue` | 9459 | 改（挂载成果页、`innerPage` 指向） |
| `src/web/dashboard/labels.js` | 16950 | 改（`RESULTS_*`、`NEW_ARTIST_TOAST`） |
| `sources/SOURCE_RECORD.json` | — | 改（登记 `pinyin_dictionary` 来源） |

### 2.3 测试

| 文件 | 字节 | 例数 |
|---|---|---|
| `tests/integration/crawl/_results-fixture.js` | 2767 | 夹具 |
| `tests/integration/crawl/results-routes.test.js` | 9519 | 6 |
| `tests/unit/server/search-match.test.js` | 3084 | 7 |
| `tests/unit/web/results-format.test.js` | 1304 | 3 |
| `tests/unit/web/toast-timers.test.js` | 5165 | 7 |
| `tests/e2e/dashboard/_results-payload.js` | 4063 | 夹具（确定性载荷/请求记录） |
| `tests/e2e/dashboard/results-paging.spec.js` | 3895 | 3 |
| `tests/e2e/dashboard/results-source-filter.spec.js` | 7275 | 6 |
| `tests/e2e/dashboard/results-search.spec.js` | 4991 | 5 |
| `tests/e2e/dashboard/results-artist-groups.spec.js` | 9044 | 10 |
| `tests/e2e/dashboard/results-session.spec.js` | 5700 | 4 |
| `tests/e2e/dashboard/results-restart.spec.js` | 1710 | 1 |
| `tests/e2e/dashboard/results-toasts.spec.js` | 10452 | 9 |
| `tests/e2e/dashboard/results-toast-region.spec.js` | 11188 | 8 |
| `tests/e2e/dashboard/results-kpi.spec.js` | 9564 | 8 |
| `tests/integration/server/db.test.js` | 3599 | 改（表清单加 `crawl_participation`） |
| `tests/integration/crawl/_task-fixture.js` | 4258 | 改（快照表加 `crawl_participation`） |

单文件全部 ≤ 20000 B；`src,tests` 内唯一超限件为 `pinyin-table.json`（266981 B，数据字典，非代码）。

## 3. gate 实际输出（`artifacts/B04/evidence/m5-gate.txt` 原样）

```
PASS V1–V7
EXIT=0

PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
EXIT=0

PASS T6 fill 键集合 — 315 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 106 / 未实现 205 / 待依赖 4
PASS BATCH-TABLE B04
EXIT=0

PASS ZERO-READER keys=819
EXIT=0

=== size scan: Get-ChildItem src,tests -Recurse -File | Where-Object { Length -gt 20000 } ===
total=344 over20000=1
266981  D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
code_count=0
```

`node --test` 末段（`m5-node.txt`）：

```
ℹ tests 859
ℹ suites 0
ℹ pass 858
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
```

`npx playwright test` 末行（`m5-e2e.txt`）：`208 passed (1.1m)`。

SUP（`m5-sup.txt`）：

```
✔ SUP-04/SUP-10 先筛后分页：20/页、末页真实剩余、任一页直达、越界钳到末页且无空白页
✔ 282 GET/PUT /api/ui-prefs/task_split_ratio：跨 reader 持久化；页码不入 ui_pref（SUP-09/10）
ok SUP-04 45 位画师分 3 页：点第 3 页一次直达，只发一次 page=3，渲染末页 5 位
ok SUP-08 翻页后返回原页，该页此前展开的画师组全部收起
ok SUP-09 翻到第 3 页后重启回第 1 页，页码不落 ui_pref
ok SUP-10 批次缩小后原第 3 页被钳到末页：显示第 1 页、只 1 个页号、无空白页与假画师
ok SUP-04/SUP-10 回到第 1 页：重新请求 page=1 并恢复 20 位，页号集合始终与载荷一致
```

## 4. 每条新增 e2e 断言的具体数字/位置

| spec | 断言对象（数字或位置，非「存在性」） |
|---|---|
| results-paging | 45 位分 3 页；点第 3 页只发 1 次 `page=3`；末页 5 位；缩小后 `data-page-count=1`、页号 0 个多余按钮；回第 1 页恢复 20 位 |
| results-source-filter | 默认「全部来源」请求不带 `sources`；选 2 个计数「已选 2 个」；取消最后一个自动回全部；8 个来源在 430px 下 `flex-wrap: wrap`、`white-space≠nowrap`、无截断、无内部滚动；标题右侧 x 坐标大于标题右缘 |
| results-search | 输入「画师 003」后分组 3 个；清空回 20 个且 `q=''`；无提交按钮 0 个；多词原样发 `'画师 001'`；KPI 仍 3 卡；搜索栏 y ≥ KPI 底、分组 y ≥ 搜索栏底、宽度差 < 2px |
| results-artist-groups | 20 组默认只显摘要；多开 2 组；低频组仅 1 个低频来源时出现且计数「1」、默认 `data-open=0`、无低频时节点数 0；组内 2 行 K 先于 S 且同列纵排；子详情 2 个同开、再点只收自身；翻页回来展开数 0；后台刷新后同组 `top` 位移 < 2px |
| results-session | 切走再回：`sources='Y'`、`topArtist` 同一画师、`scrollTop < 220`；列表删行后仍按身份定位、`box.y - scroll.y < 40`；原画师不在结果时 `top ≤ 260`（不跳顶）；返回先见 `results-loading` 再恢复 |
| results-restart | 第 3 页后 `page.reload()`：`page=1`、`GET /api/ui-prefs/results-page` 返回 404 `{error:'pref_not_found'}` |
| results-toasts | 新增 2 位出 2 条、旧上新下；点击定位后该条数 1→0 且 `sources` 不变；5s 消失（3s 时仍在、最迟 6.5s 归零）；悬停暂停后剩余 2s→再 2s；离页清除、返回不补发；失败文案原位替换且剩余生命期不变；超长名单行省略 + `title` 全文、关闭按钮 0 个 |
| results-toast-region | 6 条时列表高 128（3×40+2×4）、滚动高 260；轨道 14px 常显；滑块可视 5px→悬停 8px；在可视外 6px 处按下可拖动且 `scrollTop>0`（14px 命中）；滑块高 ≥32；追加不改变内部 `scrollTop`；移除上方条目后当前条 `top` 不变、下一条顶上原位；`--dash-motion=150ms`、`0.15s`/`ease-out` |
| results-kpi | 三卡顺序固定、宽屏等宽零间距（间隙 < 1.5px）；620px 下纵排 3 行、超长整数完整显示；千分位 `12,345` / `678` / `90`；值变化仅该卡高亮 150ms 且连续更新不重启；有核实时间才显示 `YYYY-MM-DD HH:mm` 右对齐行、与三卡间无 `border-top`；无时间时该行高 0；卡内可点击元素 0 个；外框 1 圈、内线 1px、外角圆角等于卡片圆角、外框色比内线深 |

## 5. 五项判据逐条表态

1. **功能完整**：121 seq 全有可运行证据，逐行见 `m5-seq-table.md`（代码 `文件:行` ＋ `测试文件:行 + 用例名`），无 `partial`/`out`。SUP-04/08/09/10 的用例名带 SUP 号，断言落在 `results-paging`、`results-artist-groups`、`results-restart`、`results-routes.test.js`、`task-routes.test.js`。未改勾选表与 `fill.json`（终态判定按第二段统一执行）。
2. **模块化**：服务端领域（`crawl/results.js`、`search-match.js`、`participation.js`）不依赖 UI，由集成/单测直接调用；前端按职责拆 10 个组件/模块；依赖单向（web → 路由 → 领域 → repository）。单文件 ≤20000 B，`code_count=0`。为守住 20 KB，`main.js` 装配下沉到 `dashboard-services.js`、participation 从 `repository.js` 拆出——均按既有职责切分，未造新层。
3. **禁止补丁套补丁**：每条业务规则单一权威实现——每页 20 条只在 `results.js:9`；KPI 顺序/标题只在 `labels.js` 与 `BatchKpiCards.vue:29`；提示计时只在 `useToastTimers.js`；参与写入只在 `participation.js`；统计数只来自 `counters.js`。无覆写链、无兼容层、无后置迁移修基线。
4. **禁止给不存在的东西加判定**：`verify-readers` PASS（`keys=819`，零读者 0）；`useToastTimers` 的 `endScroll` 因无外部读者已收回私有；`createResultsServices` 改为自建来源候选，去掉了夹具传入的重复参数；未加不可达分支与「以后可能」回退。
5. **必须留下良好的修改空间**：同一事实单点表示（令牌集中在 `tokens.json.results`、文案集中在 `labels.js`、格式化集中在 `format.js`）；改一处样式只需改令牌；新增来源只改 `REGISTERED_SOURCE_ORDER` 与 `source_adapter` 数据，不改分组组件。

## 6. 本轮修正记录（施工内自检）

- **418 命中区原为错位断言**：旧实现只有 5px 可视滑块，测试断言的是「滑块父轨道 14px」——那是 429 的轨道宽，不是滑块命中宽。已改为滑块 `::before` 透明扩展 14px（`NewArtistToasts.vue:243-253`），测试改为在可视 5px 外 6px 处真实按下并拖动，断言列表 `scrollTop > 0`。
- 该修正暴露 e2e 依赖 `dist/web`：改 `.vue` 后未 `npm run build` 会跑在旧包上。此后所有 e2e 均在 `npm run build` 之后执行，最终 208 passed 即新包结果。
- seq 表首版有 3 处行号漂移（`results-routes.js` 越界、`NewArtistToasts.vue` 滑块 CSS 指到 JS、`tokens.json` 缺行号）与 7 处 `test(` 行号因新增断言后移；已按实际文件重算并复验（0 越界、71/71 落在 `test(`）。

## 7. 未完成项与去向

- 本批 121 seq 无未交付项，无 `partial`/`out`。
- M6（收口 5 seq）不在本批范围，按 §9 由 M6 承接。
- 主控待办（非施工方）：把本批 121 行按证据回填 `fill.json` / 勾选表；G 行终态按第二段统一执行。

M5 DONE seq=121 in=121 partial=0 out=0 tests=859/858/0 size=count0
