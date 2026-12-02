# CLOSING-2 整改 r3

复核基线 `artifacts/closing-2/review-r3.md`，Git 比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。按审核报告相同算法计算的 `src/`、`tests/` 候选指纹覆盖 45 路径，SHA-256 为 `3d59a4f522068dc0129fb6a1b1d567d11ab987c59af1d6fd2a672b674b8dd808`。

## F-02 · 654 / 672

`src/web/waterfall/refresh-channel.js:31` 将刷新请求按浏览文档及视图代次归属到同一通道状态。回顶意图决定哪些响应可以提交，每个同视图成功响应都参与服务端版本对账。被取代的回顶或旧锚响应若领先，等待最新回顶完成后按当前筛选和视口重取。`src/web/waterfall/page-navigation.js:25` 的跳页和加载更多共用分页门禁，在途刷新完成且版本对齐后恢复正常执行。

Node 红态用真实快照仓储将两次回顶按 2→1 顺序建成版本 2→3，旧客户端对第 2 页的请求得到 `stale_view`。系统 Chrome 红态同样控制真实 HTTP 转发顺序，服务端版本达到 3，页面停在版本 2。

[选择] 保留并发刷新，按可提交性与服务端版本分别处理响应。串行发请求会让早发请求的网络延迟阻塞后发回顶。全仓检索确认网页只有一个 `/api/waterfall/refresh` 调用链，`/api/waterfall/page` 的跳页和加载更多共用同一请求执行器。

## F-05 · 640 / 835

`src/server/identity/binding.js:168` 的唯一强证据分支在首次建档时通过身份仓储写入默认勾选，已绑定账号的重复识别保留用户选择。`src/server/identity/binding.js:184` 的多候选确认使用 `src/server/identity/repository.js:296` 判定首次确认，在绑定事务内写入勾选，后续候选确认保留用户选择。文件夹建档和否认后独立建档沿用同一仓储建档与勾选写入路径。

Node 红态的自动收录与人工确认两条路径分别得到空勾选集。Chrome 红态覆盖空库与已有库入口的四种组合，均缺少新画师勾选记录。

[选择] 用已有识别来源记录识别搜索建档，沿用原表结构。移除画师时清理该来源记录，避免 SQLite 复用的是旧编号却赋予新画师旧收录来源。专项测试先复现文件夹画师确认时被重新勾选，再验证其显式取消勾选被保留。通用 `registerArtist` 保留调用方既有勾选语义，由搜索收录入口指定建档时同时勾选，抓取集合与勾选集合各自维护。

## 验证

| seq | 可运行证据 |
| --- | --- |
| 653 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`。切换严格和宽松各一次无锚重建并回顶。 |
| 654 / 672 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:135`。两次真实刷新按 2→1 抵达，响应分别是版本 2 和 3。在途页码提交没有发出分页请求，同步后请求第 2 页得到 HTTP 200。`tests/unit/web/688-completion-refresh-race.test.js:32` 用真实快照仓储核对版本一致性以及第 2 页首作品。旧锚响应的两种交付顺序和 Chrome `1068-keep-position.spec.js` 的普通后台保位均通过。 |
| 669 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14`。名称检索只筛侧栏，持久勾选集不变，刷新请求数为零。 |
| 640 / 835 | `tests/e2e/artist-panel/835-identify-search.spec.js:7`。空库与已有库分别覆盖自动绑定和人工确认，实际持久集合与侧栏复选框一致。`tests/unit/b12/835-compact-prefix-inputs.test.mjs:21`、`:48`、`:105` 经真实识别和候选确认端点检查默认勾选、重复操作及编号复用后保留取消勾选。`tests/integration/waterfall/view.test.js:13`、`tests/integration/waterfall/binding.test.js:12` 验证文件夹和否认后独立建档。 |

| 门禁 | 实测 |
| --- | --- |
| 红态 | Node 11 项，8 通过、3 失败。Chrome 10 项，5 通过、5 失败。编号复用专项 1 失败，实收勾选集 `[1]`、预期 `[]`。日志 `D:/tmp/r275-rem-r3-red-node.log`、`D:/tmp/r275-rem-r3-red-chrome.log`、`D:/tmp/r275-rem-r3-red-reused-id.log`。 |
| 构建 | Vite 构建退出 0，20.44 秒，输出有 Sass 弃用和分块体积提示。日志 `D:/tmp/r275-rem-r3-build.log`。 |
| Chrome | 最终候选用系统 Chrome、1 worker，74 通过、0 失败，耗时 1.4 分钟，退出 0。日志 `D:/tmp/r275-rem-r3-final-chrome.log`，截图 `D:/tmp/r275-rem-r3-final-shots/`。r3 审核已对照定位的 seq 24 本地文件夹具失败及旧重启 spec 的 WAL 复制问题沿用该审核的记录。 |
| 定向 Node | 39 文件，165 通过、0 失败、0 跳过，退出 0。含勾选与抓取集合独立、文件夹建档、编号复用及两种刷新意图。日志 `D:/tmp/r275-rem-r3-final-target.log`。 |
| 全仓串行 Node | `node --test --test-concurrency=1`，2626 项、2625 通过、0 失败、0 取消、1 跳过，436.69 秒，退出 0。跳过项为既有 r5 B1 监听占用构造用例。日志 `D:/tmp/r275-rem-r3-final-full.log`。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1867`。 |
| 体积及差异 | 按 pre-commit 后缀扫描 `src/`、`tests/`、`tools/` 共 1380 文件，`CODE_COUNT=0`，最大文件 `repository.js` 为 19,963 B。`git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests` 退出 0。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-rem-r3-contract.json` → `modules=455 seq=268/5 missing=0 state=21`。640 的运行证据在上表中以用例名和行号直接登记。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-rem-r3-web'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-rem-r3-final-shots'
node node_modules/vite/bin/vite.js build --outDir $env:R275_E2E_WEB_ROOT
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-rem-r3-final-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js waterfall/paging.spec.js waterfall/blacklist.spec.js waterfall/similarity-subscription.spec.js --grep-invert '24 多页卡片定位'
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|640-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js','tests/integration/waterfall/binding.test.js','tests/integration/library/routes.test.js','tests/integration/identity/binding.test.js'
node --test --test-concurrency=1 @files
node --test --test-concurrency=1
```

## 最高要求 2–5 自证

| 要求 | F-02 | F-05 |
| --- | --- | --- |
| 2 模块化 | 刷新通道负责请求归属、快照同步与分页就绪信号，导航只消费注入的就绪查询，页面负责组装。刷新状态限于通道实例闭包，Node 可独立执行。 | 绑定负责事务与收录时点，身份仓储负责持久来源与勾选写入，侧栏经原读取面消费。依赖使用现有仓储接口，未增继承或全局可变状态。 |
| 3 单一实现 | 回顶与保位共用请求、版本对账和提交，所有被取代响应走一处恢复分支。两类分页调用共用一个门禁。 | 所有收录路径共用 `repository.setSelection`，人工确认沿用 `writeBinding` 与原有确认事务。 |
| 4 真实消费 | `WaterfallPage.vue` 消费 `isPageBlocked` 和 `onSynchronized`。版本门禁由公开页码和在途快照触发。 | `createArtist` 的勾选参数由三处建档调用；识别建档和候选确认分别消费新增仓储方法。识别来源与候选终态来自已存事实。 |
| 5 修改空间 | 文档代次、版本与回顶归属由刷新通道统一管理。版本领先时使用同一请求构造与视口锚来源。 | 搜索识别来源事件及其 SQL 谓词各定义一处。勾选持久事实与侧栏读取共用 `artist_selection`。 |

执行席两项整改完成，证据已落盘，待独立审核。Git HEAD 保持派单基线。
