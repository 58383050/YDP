# CLOSING-2 整改 r2

执行范围为审核 r2 的 F-02、F-03。以下记录使用本机 Chrome、隔离的本地服务和测试数据库。

## 逐条证据

| 范围 | 实现位置与可运行证据 |
| --- | --- |
| F-02 · 654 / GM-081、672 / GM-250 | `src/web/waterfall/refresh-channel.js:27` 以文档、代次和回顶请求识别旧视口。旧锚响应若携带更高的服务端快照版本，等回顶完成后按当前视口重取。同一通道负责版本与提交，`WaterfallPage.vue:333` 在回顶提交后滚动。Chrome `654-selection-rebuild-top.spec.js:60` 控制真实响应的两种到达次序，核对第 2 页旧锚响应版本更高、第 1 页的新勾选作品、滚动归零和后续翻页。Node `688-completion-refresh-race.test.js` 验证旧响应从未提交，覆盖请求早于回顶、组件销毁和视图切换。独立保位用 Chrome `1068-keep-position.spec.js:27` 验证跨页保留当前作品。 |
| 653 / GM-071、669 / GM-224 | Chrome `654-selection-rebuild-top.spec.js:14,48` 验证名称筛选只作用于侧栏、持久勾选集合独立，以及严格／宽松切换各触发一次回顶。 |
| F-03 · 835 / R-02、R-11 | `src/web/misc-search/artist-search.js:158` 将空库提交接到新建目标，`SearchCandidates.vue:17` 提供显式新建入口。`src/server/identity/identify.js:14` 把核验成功的候选交给 `binding.js:168` 原子建档和关联。唯一强证据直接绑定并进入抓取集合。多候选建为待识别画师，返回候选编号，点击确认经原端点写入人工绑定。Chrome `835-identify-search.spec.js:7,61` 验证空库、显式新建和已有目标，各覆盖实际关联或候选确认。Node `835-compact-prefix-inputs.test.mjs:21,44` 经真实识别端点覆盖主页链接、裸数字、四种前缀、未知结果、自动绑定及待确认重试。 |

## 红态

- 原候选 Chrome 两个响应次序均失败。其中无锚先到时，旧响应提交后 DOM 实际为 `data-wf-page="2" data-wf-version="3"`。日志 `D:/tmp/r275-closing2-rem-r2-red-654.log`。
- 原候选 Chrome 空库和显式新建共四例失败。空库唯一结果无关联回执，多候选无确认按钮，已有库的选择框缺少新建项目。日志 `D:/tmp/r275-closing2-rem-r2-red.log`。
- 原候选 Node 新增两例失败，既有两例通过。空库 `uid12345` 结果缺绑定账号，多候选缺待识别目标。

## 绿态

| 门禁 | 实测 |
| --- | --- |
| Chrome | 55 通过，0 失败，约 1 分钟。日志 `D:/tmp/r275-closing2-rem-r2-e2e.log`，截图 `D:/tmp/r275-closing2-rem-r2-shots/`。 |
| 定向 Node | 143 通过，0 失败，0 跳过。日志 `D:/tmp/r275-closing2-rem-r2-node-target.log`。 |
| 全仓串行 Node | `node --test --test-concurrency=1` 共 2624 项，2623 通过，0 失败，0 取消，1 跳过，用时 492.88 秒。跳过的是既有的监听口占用构造用例。`D:/tmp/r275-closing2-rem-r2-full.log`。 |
| 四校验器 | `verify-batch-plan` → `PASS V1–V7`。`verify-schedule` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`verify-batch-table B05` → `PASS BATCH-TABLE B05`。`verify-readers` → `PASS ZERO-READER keys=1864`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |
| 体积 | 按钩子后缀扫描 `src/`、`tests/`、`tools/` 共 1380 个代码文件，`CODE_COUNT=0`。`repository.js` 19,247 B，`WaterfallPage.vue` 18,288 B。 |
| 构建及快照 | Vite 748 模块，20.28 秒，退出 0，输出有既有 Sass 弃用和分块大小警告。`node tools/export-contract.mjs --seqs 653,654,669,672,835 --out D:/tmp/r275-closing2-rem-r2-contract.json` → `modules=455 seq=268/5 missing=0 state=21`。 |

```powershell
$env:R275_E2E_WEB_ROOT = 'D:/tmp/r275-closing2-rem-r2-build'
$env:R275_E2E_SCREENSHOTS = 'D:/tmp/r275-closing2-rem-r2-shots'
node node_modules/vite/bin/vite.js build --outDir $env:R275_E2E_WEB_ROOT
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-rem-r2-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js'
node --test --test-concurrency=1 @files
node --test --test-concurrency=1
```

## 最高要求第 2–5 项逐项自证

2. **模块化。** 瀑布流页面注入视图读取、提交、锚点和回顶滚动，通道处理刷新归属。识别动作由搜索会话发起，候选组件发出目标和确认事件，服务端识别入口消费绑定公开函数，持久读写走身份仓储。Node 直接调用刷新通道和真实识别端点。新增可变状态归通道闭包和组件实例，代码未新增继承。
3. **禁止补丁套补丁。** 回顶和保位共用原刷新通道的请求体、版本判断和提交。新画师复用 `autoAssociate`、`writeBinding`、`confirmCandidate`。新建及绑定或排入候选同属一个数据库事务。
4. **禁止给不存在的东西加判定、校验。** 新建关联函数由识别端点调用，待识别批次查询由建档过程调用。目标互斥检查在 HTTP 入口处理冲突输入。快照重取以服务端快照版本领先为条件，有两种响应次序和后续翻页的实跑证据。
5. **必须留下良好的修改空间。** 新建和已有目标共用输入解析及候选呈现。连续提交命中已绑定账号时沿原路径跳过。多候选重试复用同一来源且候选集合完全相同的待识别目标。候选集合由既有候选行给出，建档来源由身份事件记录。

## [选择]

- 服务端快照版本领先时，按当前视口重取。只丢弃旧响应会留下与服务端不同步的快照版本，此时翻页会因版本不符而失败。
- 多候选以待识别画师承载，使用既有确认路径。候选表要求有目标画师。提前建立已确认画师会提前加入抓取集合，待识别状态将这一变化留给人工确认。

本轮要求的本地验证已完成。候选留在工作区，待独立复核。
