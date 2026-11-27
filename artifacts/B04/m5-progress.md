# B04 M5 施工进度（增量落盘，供中断恢复）

> 范围：seq 331—340、341—377、378—431、436—455（121）。
> 格式：`<seq 区间> | 文件 | 已完成/进行中 | 未覆盖义务项`

| seq 区间 | 文件 | 状态 | 未覆盖义务项 |
|---|---|---|---|
| 331—340 | src/server/crawl/results.js（参与/来源分组）、src/web/dashboard/OtherSourcesGroup.vue | 已完成 | 无（results-artist-groups 覆盖 331—340） |
| 341—347 | results.js、migrations/015_crawl_participation.sql、ResultsPage.vue、ResultsArtistGroups.vue | 已完成 | 无（results-artist-groups/SUP-08） |
| 348—361 | src/server/search-match.js、pinyin-table.json、artist-panel/query.js、ResultsSearchBar.vue | 已完成 | 无（search-match unit + results-search e2e） |
| 362—377 | ResultsSourceFilter.vue、results-routes.js、results.js | 已完成 | 无（results-source-filter 6 例全绿） |
| 378—384 | ResultsPage.vue（会话态/定位/锚点）、shell/store.js | 已完成 | 无（results-session / results-restart） |
| 385—429 | NewArtistToasts.vue、toast/useToastTimers.js、toast/ToastItem.vue | 已完成（418 命中区改透明扩展并实测拖动） | 无（results-toasts / results-toast-region） |
| 430—455 | BatchKpiCards.vue、KpiCard.vue、format.js | 已完成 | 无（results-kpi） |

## 交付件状态

- 逐 seq 表：`artifacts/B04/m5-seq-table.md`（121 行，`in` 121 / `partial` 0 / `out` 0；生成器 `artifacts/B04/gen-m5-seq-table.py`）。
- 证据：`artifacts/B04/evidence/m5-node.txt`、`m5-e2e.txt`、`m5-gate.txt`、`m5-sup.txt`。
- 报告：`artifacts/B04/m5-build.md`。

## 已完成测试面

- 单测：`tests/unit/web/toast-timers.test.js` 7、`tests/unit/server/search-match.test.js` 7、`tests/unit/web/results-format.test.js` 3。
- 集成：`tests/integration/crawl/results-routes.test.js` 6（含 SUP-04/SUP-10）。
- e2e：paging 3、source-filter 6、search 5、artist-groups 10、session 4、restart 1、toasts 9、toast-region 8、kpi 8（M5 合计 54 例）。

## 收尾注意

- e2e 依赖 `dist/web`：改 `.vue/.js` 后必须先 `npm run build` 再跑 `npx playwright test`，否则断言打在旧包上（418 曾因此假通过，已改为真实拖动断言）。
- 418 的命中区在 `NewArtistToasts.vue:243-253`（滑块 `::before` 透明扩展 14px），测试在可视 5px 外 6px 处按下并断言列表 `scrollTop > 0`。
