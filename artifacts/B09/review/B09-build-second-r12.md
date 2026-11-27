# B09 施工二审增量 r12

## §0 对象与指纹

- 本轮只判 N22 和产品副作用，N01—N21、N23、N24 沿用 r11。复核对象是 `artifacts/B09/build/entry-table-r19.mjs`、其输出及 r21 整改报告。
- 脚本 11786 B，SHA-256 `acbe2909b4be2537c34f13cb337dd94859ddb26ab3c2485efdf2084eb022757e`；现存表 SHA-256 `8e88c659222dd5aea3e40cbae7a9464946d889662bddda0cc3661abe9a0b060a`。用 `node artifacts/B09/build/entry-table-r19.mjs` 重生成，`ROWS=99 MATCH=True`（逐行含表头对比）。
- `python -B D:/tmp/b09-second-r12/audit.py` 对 r11 物理副本取 SHA，`B09_CANDIDATE 88 DRIFT []`；无 Web 或 B09 产品、用例变更。`package.json` 同字节。全树 `src/tests` 从 765 到 769 文件，31 个差异路径为并行下载及其共享接线／预览、抓取、图库、瀑布流消费面，完整表在 `audit.txt`。`shared-delta.txt` 证明 `src/server/main.js` 只改下载装配；B09 组合边仍在 :44、:252、:343，HTTP 路由不变。记录层可增量复核，本次不触发 B09 内容层重审。
## §1 N22 入口枚举与逐行核对

### 枚举实现

`rg -n 'ENTRIES|onSubmit|onSelect|onScrolled|focusNextException|sessionHit' artifacts/B09/build/entry-table-r19.mjs` 零命中，exit 1。脚本 :4–19 枚举扫描目录，:37–57 扫函数，:193–215 读取模板事件、生命周期和 watcher。:111–116 实读 fetch 参数，已清除上轮写死的请求地址。只在本轮仓外副本将真实检索 GET 路径改为 `/api/review-marker?q=…` 后重跑，`URL_EXIT=0`，表中提交、恢复等消费行随之更新。

实际请求判断仍有三处缺口：

1. **显式 HTTP 方法被改写。** `entry-table-r19.mjs:111–116` 把所有非 POST 一律判为 GET，当前源码的两处 PATCH 和一处 DELETE 已遭误报（逐行见下表）。这是实际表码差异。
2. **有请求的入口被判「否」。** :219–235 的调用图未接上 `MiscSearchPage.close` 传给 `closeAndReload` 的两个函数参数。当前表的 close 行给「否」，未解析调用列还为空。实际 POST 关闭、批次保留时 GET 回读，可用本轮通过的 `526-close-reload.test.js:7,35` 复核。点击发布到侧栏订阅的跨文件边同样未接。
3. **注入边按同名猜测。** :261–265 以 prop 名与任意同名含 fetch 的函数配对，没有遍历 `src/web/App.vue:28,43` 的实际绑定，App 也不在 :4–5 指定的扫描范围。只在 `D:/tmp/b09-second-r12/control/` 将两处 `:refresh="refresh"` 换成不发请求的函数，原 main 保持原样，重跑同脚本 `BINDING_EXIT=0 BINDING_ROWS_SAME=True`。三条副作用行继续宣称 GET。当前真实绑定恰好匹配，但脚本并非从绑定推出这些边。对照仅运行静态脚本。

### 当前表逐行核对

以下路径相对仓根。表源码锚点及请求类型均用当前代码核验。

| 表行 | 当前代码与实际对照 | 判定 |
|---|---|---|
| `messageText` | `src/web/artist-panel/ArtistPanel.vue:178–180` 组装三类提示，没有请求。 | 命中 |
| `onSubmit` | 同文件 :275–278 → `src/web/misc-search/artist-search.js:151–155,87,117`，GET 或 POST 随形态。 | 命中 |
| `onConfirmed` | 侧栏 :300–302 关闭候选再刷新。实际 `src/web/App.vue:28` 注入 `src/web/main.js:106–107` 的 GET。 | 路径命中，注入推导未验证 |
| `fetchOpenItems` | 侧栏 :248–251 挂载／订阅，:309–315 发 `GET /api/review/items?status=open`。 | 命中 |
| `selectionFeedback` | 侧栏 :337–339 只写独立选择反馈，无请求。 | 请求命中 |
| `onSelect` | 侧栏 :341–344 → `src/web/artist-panel/panel-selection.js:21–29` 的 POST，成功时经上游注入 GET 刷新。 | 命中当前路径 |
| `onSelectBatch` | 侧栏 :351–354 → 同一个 POST，成功才 GET 刷新。 | 命中当前路径 |
| `toggleOther` | 侧栏 :362–369 更新锚点／浮层键，无请求，现已列。 | 命中 |
| `closePopover` | 侧栏 :371–374 清浮层，无请求。 | 命中 |
| `onScrolled` | 侧栏 :406–410 改头部及浮层锚点，无分页或拉取邻居请求。 | 命中 |
| `focusNextException` | 侧栏 :420–424 → `src/web/artist-panel/panel-model.js:91–98`，再滚到目标，无请求。 | 命中 |
| `confirm` | `src/web/artist-panel/SearchCandidates.vue:82–85` 候选确认 POST。 | 命中直接请求 |
| `refresh` | `src/web/main.js:106–107` 直接 GET。 | 命中 |
| `close` | `src/web/misc-search/MiscSearchPage.vue:231–243` → `batch-close.js:4–12` → `misc-search-api.js:53–56,37–44`。实际 POST、保留时 GET，表判否。 | 错报 |
| `openArtistTarget` | `src/web/misc-search/open-artist.js:6–16` → `artist-focus.js:14–17` → 侧栏 :246,280–281 → `artist-search.js:158–160,87`。手动查看画师可以经订阅触发本地 GET，表判否。 | 错报 |
| `rename` | `src/web/artist-panel/SourceManagerModal.vue:172–175` 为 PATCH，表给 GET。 | 错报 |
| `changeStatus` | 同文件 :184–187 为 PATCH，表给 GET。 | 错报 |
| `remove` | 同文件 :193–194 为 DELETE，表给 GET。 | 错报 |

**N22 未闭合。** 七类点名入口已被列出，r11 的浮层漏列及主要 POST 源定位有实质改善。当前表仍在真实调用上误判有无请求和显式方法，父级注入也不是从实际绑定枚举。
## §2 回归与收口判定

- `rg --files tests/unit/web -g '525-*'` 展开 10 个文件执行 `node --test @a`，43 通过、0 失败、0 跳过，exit 0。包含辅助文件的加载项，区别于仅测试文件的口径。
- B09 定向用 `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'` 展开 39 文件，`node --test --test-timeout=60000 @b`，168 通过、0 失败、0 跳过，exit 0。关闭后复读两种条件的用例均通过。
- `node tools/verify-batch-table.mjs B09` 实报 `SKIP T6 无 fill.json`、5 行待填，末行 `PASS BATCH-TABLE B09`。fill.json 回填仍待处理。
- **不具备 B09 批次第一段收口条件。** 本轮唯一计票项 N22 失败，B09 产品与用例无内容层差异，定向回归通过。逐行证据与两项仓外静态对照均在本报告及 `D:/tmp/b09-second-r12/`。

B09_BUILD_REVIEW_SECOND: PASS 0 / FAIL 1
