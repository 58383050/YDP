# CLOSING-2 独立审核 r2

比较基线 `f09de675b15ed21cc0c5d74d4f8e1fd40f9a4b59`。本轮按 `artifacts/closing-2/review-r1.md` 与 `artifacts/closing-2/rem-r1.md` 复核 F-01～F-04、整改差异和直接消费方。派单主范围为 B05 seq 653、654、669、672。候选指纹涵盖 `src/`、`tests/` 相对比较基线的 38 个文件，含未跟踪文件。按路径排序，每行使用路径、一个空格及小写文件 SHA-256，以 LF 拼接（末尾无 LF）再计算 SHA-256，得到 `928868017a824bb5c70a7b8bd9ac5e36f8eb066c12aed778c50ccfe4d23ee265`。

## r1 阻断复核

### F-01 · 已闭合 · 622 / 749 封面占位与详情入口

`WaterfallCard.vue:21-24` 的占位容器保留 `open`，经 `WaterfallMasonry.vue:26` 到页面预览。重试按钮单独停止冒泡，与 `cover-ready` 共用 `loadCover`。独立 Chrome `622-cover-failure-placeholder.spec.js` 3/3 通过，覆盖占位打开详情、手动重试和事件原位补图。两条补图路径均检查单次读取、实际解码、卡片矩形相等及无详情弹窗。关联的 740、748、750 定向 Node 通过。

### F-02 · 未闭合 · 654 / 672 旧视口的保位刷新可覆盖手动回顶

类别为 §1.2、§1.5。原件 `02_现行规则原件_已修正/GM_F05.json` 中 GM-081 与 GM-250 要求手动改变画师勾选范围后回顶部，普通更新以当前作品为锚。提交的 Chrome 用例 `654-selection-rebuild-top.spec.js:60` 独立通过，覆盖保位先提交、无锚响应后到的次序。

相反次序仍可复现。用户在第 2 页勾选画师，随后在无锚响应返回前保存黑名单。两次请求均经真实路由。无锚响应为 `{page:1, version:2}`，旧视口的保位响应为 `{anchor:41, page:2, version:3}`。先放行无锚响应，页面提交第 1 页、新勾选作品可见且 `scrollY=0`。再放行保位响应，实际变为 `{page:2, version:3, scrollY:0, newlySelectedWorkVisible:false}`。探针退出 1。

`src/web/waterfall/WaterfallPage.vue:139,201,333` 分别接收勾选、名单和无锚重建。无锚请求成功后，`completion-refresh.js:6` 结束重建。`refresh-channel.js:40-44` 仍接受同一文档和代次内版本更高的保位响应，即使它的锚点是在手动回顶之前取得的。复核需覆盖这两个响应次序及单独发生的普通保位。

### F-03 · 部分闭合 · 835 / R-11 无已有目标时仍不能从搜索框收录画师

类别为 §1.1。`835-identify-search.spec.js:5` 独立 Chrome 通过。同一个真实搜索框和识别端点在已有画师可选时，唯一候选自动绑定 UID `9001`，多候选取得两个待确认编号，点击其中一项后 UID `501` 以人工来源入库。定向 Node 同时通过链接、裸数字、四种紧凑前缀和未知的解析验证。

`artifacts/B12/rulings.md:24-43,281-295` 的 R-02/R-11 要求从添加画师入口识别后接续唯一关联或多候选人工确认。`G-CAND-14` 保留单次输入、识别和入库，`G-CAND-526` 明确既有画师与新画师分辨。新入口只向已有画师提供目标列表。`ArtistPanel.vue:40,147-149` 传 `panel.artists`，`SearchCandidates.vue:12-24,83-86` 要求该列表非空才能操作。`artist-search.js:154,166-167` 首次发送只含输入，目标选择是唯一追加 `artistId` 的 UI 路径。`src/server/identity/identify.js:18-24` 在无目标时只返回候选，给定目标时要求它已经存在。

独立 Chrome 从真实空库点击 `EmptyState.vue:21-26` 的「用搜索框添加」，进入搜索框并提交 `pid555`。真实识别返回唯一 UID `9001`，输出 `{"calls":[{"text":"pid555"}],"artists":0,"accounts":0,"buttons":["关闭"," 查看依据 "],"hints":["未产生待确认候选（无目标画师）"]}`，探针退出 1。现有目标选择修复了已有画师场景，首次及新画师收录仍缺接续动作。

### F-04 · 已闭合 · SUP-11 / SUP-13 五类持久数据

`_persistent-snapshot.js:38-41` 同时播种 `task_split_ratio=0.8` 和 `waterfall_theme=dark`，快照读真实表行和下载文件字节。SUP-11 在真实主动结项后、放行自动退出读取前取基准，核对退出后草稿恢复、提示显示与消失及五类数据相等。对应 Chrome `exception-filter.spec.js` 通过。SUP-13 用同源、同数据库及图库两次启动真实 `src/server/main.js`，观察已存非空的五类数据和上述两项偏好。重启后搜索为空，正常画师清单可见，无带 `q` 的面板请求，五类快照完全相等。对应 Chrome `sup-13-restart-search-empty.spec.js` 与两份 Node 快照用例通过。

两个阻断探针的复跑命令。请求由本地测试服务处理，源码和既有用例保持原样。

```powershell
$env:R275_E2E_WEB_ROOT='D:/tmp/r275-closing2-r2-verify-build'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-r2-verify-probes.cjs --workers 1 --output D:/tmp/r275-closing2-r2-verify-probe-results selection-anchor-last identify-empty-library
```

## 本轮差异及直接消费方

| seq | 本轮证据与直接消费方 |
| --- | --- |
| 653 / GM-071 | `WaterfallPage.vue:318-330` 的严格与宽松切换都进入无锚重建。Chrome `654-selection-rebuild-top.spec.js:48` 两个方向各一次请求并回顶。 |
| 654 / GM-081 | `ArtistPanel.vue:355-361` 在持久写入成功后发出版本信号，由 `WaterfallPage.vue:139` 消费。Chrome `654-selection-rebuild-top.spec.js:14,60` 通过普通勾选和保位抢先提交两场景。保位回执晚到一支见 F-02。 |
| 669 / GM-224 | `669-name-filter.js` 由同一 Chrome spec 实际调用。名称搜索改变侧栏可见行，持久勾选集合相等，瀑布流刷新请求计数为零。 |
| 672 / GM-250 | Chrome `1068-keep-position.spec.js:25` 通过独立普通保位，跨页后当前作品仍在视口。整轮完成两例通过。手动重建与旧视口保位并发见 F-02。 |

- **依赖与职责。** 核对 17 个变动生产文件的 import 边及反向可达性，候选中的回边为零。共享紧凑 ID 模块的导出仅表示输入语法及其字段定义，由后端输入解析、前端检索会话与侧栏匹配消费。结果组件发出目标选择与确认，识别请求归搜索会话，落库归现有身份域。封面卡片保有展示和加载，详情由瀑布流页面接收。无新深引用到私有实现和新增继承。
- **状态与写入。** 勾选信号由已有豁免持有者 `store.js:80` 管理，`bumpSelectionRevision` 为唯一写点，瀑布流通过已有接口读取。勾选集合仍由原写端点持久化。新增结果选择、封面失败状态均属实例，紧凑 ID 表及成员均冻结。无新增未登记的模块级可变状态。
- **单一权威及消费。** 封面重试和通知共用加载入口。回顶入口复用一个请求体及版本提交面。强证据写入与人工确认复用既有身份服务。`associate`、新增组件事件及版本信号均有生产调用方。SUP-11 与 SUP-13 共用一个快照夹具，各有自己的触发用例。
- **联动结果。** 既有 Chrome 画师勾选、侧栏搜索及来源管理、卡片 DPY、S04 最近一轮均通过。相对于 r1 已知范围，本轮其余已验证行为无额外阻断。历史 CRLF 文件按现存换行约定执行 `git -c core.whitespace=cr-at-eol diff --check f09de67 -- src tests`，退出 0。

## 独立验证

| 门禁 | 独立命令与实测 |
| --- | --- |
| 构建 | `npm.cmd run build -- --outDir D:/tmp/r275-closing2-r2-verify-build`，退出 0，749 模块，20.42 秒。输出有 Sass 弃用和 Vite 分块提示。 |
| Chrome | 系统 Chrome、同一独立构建、1 worker。下方指定用例及直接消费方共 50 通过，0 失败，52.4 秒。额外两个复现探针均按预期验出缺口，2 失败，退出 1，详见 F-02 / F-03。 |
| 定向 Node | 下方命令实际 141 通过，0 失败，0 跳过。 |
| 独立全仓 Node | `node --test --test-concurrency=1`，退出 0，2622 项、2621 通过、0 失败、1 跳过、0 取消，443.43 秒。跳过项与执行席日志相同。日志 `D:/tmp/r275-closing2-r2-verify-full.log`。 |
| 执行席全仓日志 | 核查 `D:/tmp/r275-closing2-rem-node.log` 尾部，2622 项、2621 通过、0 失败、1 跳过、0 取消，用时 470.77 秒。跳过项为候选监听口被占用时无法构造的既有测试。 |
| 四校验器 | `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1861`。四项退出 0。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G。 |
| 体积 | 按钩子扩展名检验 `src/`、`tests/`、`tools/` 的 1381 个代码文件，`CODE_COUNT=0`。候选变更超限数 0。`main.js` 19,869 B，`WaterfallPage.vue` 18,629 B，`ArtistPanel.vue` 16,697 B。 |
| 归属快照 | `node tools/export-contract.mjs --seqs 622,653,654,669,672,749,835 --out D:/tmp/r275-closing2-r2-verify-contract.json` → `modules=456 seq=268/7 missing=0 state=21`。 |

```powershell
$env:R275_E2E_WEB_ROOT='D:/tmp/r275-closing2-r2-verify-build'
$env:R275_E2E_SCREENSHOTS='D:/tmp/r275-closing2-r2-verify-shots'
node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing2-audit-playwright.cjs --workers 1 --output D:/tmp/r275-closing2-r2-verify-e2e 622-cover-failure-placeholder 654-selection-rebuild-top 835-identify-search sup-13-restart-search-empty exception-filter.spec.js 1068-keep-position source-manager.spec.js artist-panel/selection.spec.js 688-completion-rescroll 314-last-round-responsive 625-rescan-context-menu waterfall/dpy.spec.js panel-shell.spec.js task-last-round.spec.js artist-panel/row-state.spec.js
$files = @(rg --files tests | Where-Object { $_ -match '[\\/](835-|525-|688-|740-|748-|750-reopen|sup-1[13]-|m7-negatives|629-panel-crawl-facts).*(\.test\.mjs|\.test\.js)$' })
$files += 'tests/integration/waterfall/view.test.js'
node --test --test-concurrency=1 @files
```

50 项 Chrome 的日志与截图见 `D:/tmp/r275-closing2-r2-verify-e2e.log`、`D:/tmp/r275-closing2-r2-verify-shots/`。复现的日志与截图见 `D:/tmp/r275-closing2-r2-verify-probes.log`、`D:/tmp/r275-closing2-r2-verify-probe-results/`。

r1 四项闭合两项。F-02 与 F-03 仍为阻断。

CLOSING2_AUDIT_R2: FAIL
