R10_CLOSURE_CHECK: DONE 7/8

# B05 M5 R10 整改闭合事实核对

依据二审：`artifacts/B05/review-m5/B05M5-build-second-r3.md` §5。本表只核对旧写法是否仍在、新写法行号与是否多处，不做审核结论。

| 阻断 | 旧写法 | 现在位置（file:line） | 判定 | 依据（命令或片段） |
|---|---|---|---|---|
| B01 | 完成刷新与主动切换复用带观看锚点的 `refreshView()` | `src/web/waterfall/WaterfallPage.vue:278,288,318` | 已改 | `rg -n "refreshView\\(\\{ keepPosition: false \\}\\)|anchorWorkId: this\\.visibleAnchorWorkId\\(\\)" src/web/waterfall/WaterfallPage.vue` → `278`、`288` 为无锚请求；`318` 为 `...(keepPosition ? { anchorWorkId: this.visibleAnchorWorkId() } : {})` |
| B02 | 核证失败降级为 `view`；补跑成功路径绕过已消费集合 | `src/web/waterfall/similarity-session.js:60-80,128-151` | 已改 | `:68-70` 非 completed 走 `requeueForVerify`；`:73-80` 统一进 `consumeCompletion`；`:132-134` 先查 `consumedRounds`，`:150` 唯一提交 |
| B03 | 仓库直查 `crawl_task/crawl_work` 并把候选页身份一律写 `pageKey:null` | `src/server/waterfall/repository.js:213-231` | 已改 | `:214-217` 用 `crawlRepo.latestTaskRoundForArtist` 与 `gates.pendingSet`；`:227-231` 从 `pageKeysOf(versionRowsOf(...))` 逐页产出 `pageKey` |
| B04 | runner 两次 `orderOf` 均未带真实 `strict`，默认无筛选 | `src/server/waterfall/order.js:17-20`（调用点 `src/server/similarity/runner.js:73-80`） | 已改 | `order.js:20` 为 `strict = prefs.get(WATERFALL_STRICT)`；runner `:73-80` 仍不传 `strict`，缺省统一由排序入口取浏览偏好 |
| B05 | `similarityDrive` 模块级可变变量多处回填/读取 | `src/server/main.js:239,322,358` | 已改 | `rg -n "let similarityDrive|similarityDrive =|similarityDomain\\.drive" src/server/main.js` → 仅 `:239` 关轮、`:322` HTTP 装配、`:358` 恢复，均读 `similarityDomain.drive`；无 `let similarityDrive` |
| B06 | 测试专用 `foundation.js` 与相似域外露 repository/runner/executor/admission | `src/server/wiring/similarity.js:29,62` | 多处 | `:29` 与 `:62` 两条返回路径均只交 `{ read, drive }`；同一公开契约在两个分支重复出现 |
| B07 | running 范围、勾选回调、展示来源三处相邻层重复表示 | `src/server/similarity/runner.js:84-87`、`src/web/main.js:54-61,70,102`、`src/server/waterfall/view.js:39-43` | 已改 | runner `:86` 只调 `repository.listRunningRounds`；main 只持 `selectionSubscribers` 并在 `:70` 分发；view `:39` 直接消费 `orderProjection.orderKeys(...).map(entry=>entry.card)`，不再复算 `displaySource` |
| B08 | gate 以等待前日志计数输出 `ok=1 not ok=0` 且退出 1 | `artifacts/B05/m5/build/run-e2e-1068.ps1:90-105,113-120,123-139` | 已改 | `:90-105` 等待 JSON 报告落齐或 runner 退出；`:123-138` 按 stats 与两个 spec 是否齐全判定；`:138 exit 1` / `:139 exit 0` |

## 旧写法反查

| 阻断 | 反查命令 | 结果 |
|---|---|---|
| B01 | `rg -n "refreshView\\(\\{ keepPosition: false \\}\\)|keepPosition \\? \\{ anchorWorkId" src/web/waterfall/WaterfallPage.vue` | 无锚入口 2 处；条件锚点仅 `:318` 1 处 |
| B02 | `rg -n "applyToViewers\\(\\)|commitConsumption\\(|consumedRounds|phase = 'view'" src/web/waterfall/similarity-session.js` | 无 `phase = 'view'` 赋值旧形态；`applyToViewers`/`commitConsumption` 仅在 `consumeCompletion` 内提交 |
| B03 | `rg -n "crawl_task|crawl_work|ORDER BY t\\.id DESC LIMIT 1|pageKey: null" src/server/waterfall/repository.js` | 仅注释含表名；无直查 SQL、无候选恒 null |
| B04 | `rg -n "strict = null|WATERFALL_STRICT|orderOf\\(\\{" src/server/waterfall/order.js src/server/similarity/runner.js` | 无 `strict = null`；偏好缺省仅 `order.js:20` |
| B05 | `rg -n "let similarityDrive|similarityDrive =|similarityDomain\\.drive" src/server/main.js` | 无模块级变量；`:322` 是 services 协议键 |
| B06 | `Test-Path src/server/waterfall/foundation.js`；`rg -n "return \\{ read, drive \\}" src/server/wiring/similarity.js` | False；公开契约在 `:29`、`:62` 两条返回路径各一处 |
| B07 | `rg -n "listRoundsByArtist|selectionListeners|displaySourceOf\\(card\\.sources" src/server/similarity/runner.js src/server/similarity/repository.js src/web/main.js src/server/waterfall/view.js` | 三旧符号均无命中；唯一展示源计算在 `order.js:24` |
| B08 | `rg -n "ok=\\||not ok=\\||exit 0|exit 1|stats-complete|runner-exited" artifacts/B05/m5/build/run-e2e-1068.ps1` | 无旧 `ok/not ok` 文本计数；退出码在 `:138-139` |
