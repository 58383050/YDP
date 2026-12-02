# CLOSING-2 整改 r1

## F-01 · 622 / 749

`src/web/waterfall/WaterfallCard.vue:21` 的无图区域保留既有 `open` 事件。失败时区内显示重试按钮，按钮停止点击冒泡并调用同一个 `loadCover`。匹配的 `cover-ready` 仍走该读取入口。

Chrome `622-cover-failure-placeholder.spec.js` 覆盖点击占位打开详情、按钮重试和事件补图。两条补图路径均单次补取，解码出 2 px 封面，保持卡片矩形且不打开详情。

## F-02 · 654 / 672

`src/web/waterfall/WaterfallPage.vue:333` 的 `rebuildFromTop` 供勾选、严格切换和相似整轮完成共用。收到 `superseded` 时由既有重取策略在同一文档和浏览代次内再发无锚请求，提交成功才回顶。普通刷新独立求取视口锚。

Chrome `654-selection-rebuild-top.spec.js` 从第 2 页延迟真实第 1 页响应，先放行经黑名单保存触发的真实保位请求并观察第 2 页新版本，再放行旧响应。断言第 1 页确实提交、新勾选作品可见、`scrollY=0`。同文件覆盖 653、669，`1068-keep-position.spec.js` 核验普通刷新独立保位。

## F-03 · 835 / R-11

[选择] 在识别结果区由用户明确指定已有画师。备选是依据当前瀑布流或勾选状态推断目标，两者表达浏览范围，不能作为绑定授权。选定目标后，`artist-search.js` 将原搜索输入和 `artistId` 一起提交给现有 `/api/identify`。强证据走原自动关联并更新侧栏，弱候选显示服务端返回的 `candidateId` 所对应的确认按钮，确认走已有写端点。

`835-compact-prefix-inputs.test.mjs` 用生产搜索会话提交并检查链接、裸数字、`uid`、`pid`、`did` 的绑定事实及 `yid` 多候选编号。Chrome `835-identify-search.spec.js` 从真实搜索框走同源识别路由，确认结果落库并验证唯一账号为自动绑定、选中的候选为人工绑定。

## F-04 · SUP-11 / SUP-13

`_persistent-snapshot.js` 播种分栏 `0.8` 和深色主题，SUP-11 在主动结项后取基准并检查自动退出前后五类快照及下载字节一致。

`sup-13-restart-search-empty.spec.js` 用同一地址、数据库与图库两次运行真实 `src/server/main.js`。首次启动等待空增量轮登记，异常账号退出抓取范围，历史抓取和下载均已完成，使重启复用空轮。基准断言五类数据非空且包含两项偏好，重启后逐行及逐文件字节比较。Chrome 同时验证搜索为空、普通列表完整、异常筛选退出后仍无草稿、全程无带 `q` 的面板读请求。

## 运行证据

- 红态用既有候选构建跑新增 Chrome 详情与保位竞争用例，`2 failed`，分别没有详情弹窗和停在第 2 页。F-03 新增生产会话调用在实现前报 `session.associate is not a function`，定向 Node `1 pass / 1 fail`。
- 最终构建 `npm.cmd run build -- --outDir D:/tmp/r275-closing2-rem-build`，749 模块，`built in 17.25s`，退出 0。输出含 Sass 弃用和 Vite 分块提示。
- Chrome 使用本机系统 Chrome 和上面的构建。设置 `R275_E2E_WEB_ROOT=D:/tmp/r275-closing2-rem-build` 及 `R275_E2E_SCREENSHOTS=D:/tmp/r275-closing2-rem-shots`，运行下方命令，`28 passed (36.9s)`，退出 0。截图按 spec 存在 `D:/tmp/r275-closing2-rem-shots/`。

```powershell
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-rem-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|688-|740-|748-|750-reopen|sup-1[13]-).*(\.test\.mjs|\.test\.js)$' })
node --test --test-concurrency=1 @files
```

- 定向 Node 上述用例共 `115 pass / 0 fail / 0 skipped`。
- 全仓 `node --test --test-concurrency=1` → `2622 tests / 2621 pass / 0 fail / 0 cancelled / 1 skipped`，用时 470.77 秒。跳过项为全部候选口被占用、无法构造监听失败场景的既有用例。日志 `D:/tmp/r275-closing2-rem-node.log`。
- 同一 Chrome 配置补跑 `314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js`，`3 passed (6.0s)`，退出 0。
- 校验器各退出 0。`verify-batch-plan.mjs` → `PASS V1–V7`，`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`verify-readers.mjs` → `PASS ZERO-READER keys=1861`。需求包离线核验 `PASS_PACKAGE_CHECKS_ONLY`（102 文件、536 G）。
- `src/`、`tests/`、`tools/` 按钩子后缀检查，`CODE_COUNT=0`。`WaterfallPage.vue` 18,629 B，`main.js` 19,869 B。归属快照 `node tools/export-contract.mjs --seqs 622,653,654,669,672,749,835 --out D:/tmp/r275-closing2-rem-contract.json` → `modules=456 seq=268/7 missing=0 state=21`。

## 最高要求第 2–5 项自证

| 项 | F-01 | F-02 | F-03 | F-04 |
| --- | --- | --- | --- | --- |
| 2 模块化 | 卡片负责点击与封面展示，组件实例持有加载状态。 | 页面装配视图与滚动，通道判提交，既有策略判重取。 | 结果区发事件，搜索会话持有输入并发请求，服务端身份域负责绑定与候选。 | 测试夹具播种和读取，Chrome 用例负责启停和比较。 |
| 3 单一权威 | 重试与事件补图均调用 `loadCover`。 | 三个回顶入口共用一个无锚重建方法，一个请求体写处。 | 复用现有识别仲裁和同一候选确认端点。 | SUP-11 与 SUP-13 共用五类快照和偏好播种。 |
| 4 按实际消费建面 | 占位点击由既有详情消费者接收。 | 只依据通道实际返回的状态和视图归属。 | 目标事件有页面消费，确认依赖真实候选编号。 | 快照只查裁决指定的持久事实，两项偏好均有真实存值。 |
| 5 修改空间 | 封面点击和重试的分界在同一模板。 | 回顶条件在统一方法，保位请求兼容现有调用方。 | 原输入由搜索会话持有，选目标时附加一项，UI 不复制前缀与证据规则。 | 完整表行与文件字节由共享夹具读取，偏好种子只写一处。 |

该轮生产改动通过组件事件、现有函数接口接线，无新增继承或模块级可变状态。
