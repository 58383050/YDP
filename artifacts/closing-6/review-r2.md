# CLOSING-6 独立审核 r2

基线为 `artifacts/closing-6/review.md`。复核 F-01 至 F-04、本轮改动及直接消费方，覆盖 R-18 至 R-22 和 seq 653、654、669。
裁决依据为 `artifacts/B12/rulings.md:325–350`，seq 653、654、669 分别对应需求原件 `GM_F05.json` 的 GM-071、GM-081、GM-224。

## 候选与取证

基准 HEAD 为 `03ecaf72920dc11ea51ae2cf3323bf82cafd4e7d`。从当前工作树复制 `src/`、`tests/` 及验证所需的配置和数据到 `D:/tmp/r275-closing6-audit-r2-35e56747/`。仓库与临时副本分别运行 `node D:/tmp/b05-fp.cjs`，均得到 `FILE=1524 BYTES=118209 SHA=e5efe20fdb7d746fc7a00c2eef7a3cd0fea502785ba4891cfacbb8933541c196`。构建、数据库、日志和截图写入临时目录。Chrome 由安装在系统内的 158.0.8127.89 提供。

## 问题复核

真实入口探针 `node production-r2.mjs` 在上述临时副本执行，退出 0。它以 `src/server/main.js` 启动服务，使用临时 SQLite、真实图库目录和回环端口。Chrome 访问独立构建产物 `web-r2-verified`，断言 HTTP 响应、界面及勾选持久状态。以下为实测输出。

```text
RECOVERY_FACTS [[9,true],[10,true]]
CHROME 158.0.8127.89
HOME_STRICT [2,4,6,11] RECOVERY_PNGS_EXCLUDED [9,10] DELETED_RETAINED 11
PANEL_DATES {"Artist 2":1793577600000,"Artist 10":1794268800000,"Local 1":null}
DATE_ORDER ["Artist 10","Artist 2","Local 1"]
SOLO_GET_BEFORE_SAVE [8] PERSISTED [1]
SOLO_REFRESH_AFTER_SAVE [8] PERSISTED [1,2]
ADDITIONAL_SELECTION [1,2,3]
```

| 上轮问题 | r2 结果 | 实现与证据 |
| --- | --- | --- |
| F-01 / R-20 / seq 669 | 闭合 | `src/server/main.js:390` 经 `src/server/http/routes.js:154–160` 注入 `folderPathOf`，复用图库路径解析。`src/server/artist-panel/query.js:13,74` 实读目录时间，`src/web/artist-panel/panel-model.js:68–87` 排序。真实 API 返回两个预设 mtime 和无目录的 `null`，Chrome 显示较新的 Artist 10 先于 Artist 2。`669-search-sort.spec.js:40` 同时核用户名自然序、单搜索框以及输入即过滤。 |
| F-02 / R-18、R-22 / seq 653、654 | 闭合 | `src/server/main.js:251` 注入 DPY 查询，`src/server/waterfall/view.js:19,41` 经 `order.js:30` 传实际画师范围。Chrome 暂缓真实勾选 POST，目标仍未入勾选集合时，单画师严格 GET 已只返回边界作品 8。放行 POST 后，无锚刷新仍只返回 8，持久集合由 `[1]` 变为 `[1,2]`，再追加一位得到 `[1,2,3]`。`654-selection-rebuild-top.spec.js:15` 另验勾选、回顶与追加，`selection.spec.js:133` 验证保存失败的提示和真实勾选状态。 |
| F-03 / R-20 / seq 669 | 闭合 | `rg -n '\bsortRows\b' src tests` 只命中 `src/web/artist-panel/panel-model.js:68,87` 的模块内定义与调用。`ArtistPanel.vue:167`、`tests/unit/web/artist-panel-model.test.js:17` 同走 `buildEntries`。定向运行验证日期倒序、自然名称序和日期并列时的名称顺序。 |
| F-04 / R-18 / seq 653 | 闭合 | `src/server/waterfall/order.js:27–33` 先应用下载筛选。`filter.js:39–40,55` 的合格补回例外作用于历史边界。真实入口实测两张可解码的在盘补回原图分别位于边界前后，严格刷新均排除，边界后的已删除作品 11 仍展示。`756-recovery-filter.test.js:28` 另验无在盘原图的合格补回保留。 |

## 裁决与直接消费方

- R-18 与 seq 653。真实入口验证 Y/P/D 三组历史边界、宽松模式隐藏已下载和严格模式隐藏在盘原图。`653-r18-filter-modes.test.mjs` 补核多来源作品与两种模式，`654-selection-rebuild-top.spec.js:98` 验证红灰单胶囊双向切换、各一次无锚重建并回顶，`restart-strict.spec.js:12` 验证重启恢复。首次使用宽松模式沿用执行报告记录的选择。
- R-19、R-21。`src/web/waterfall/ViewFilterControl.vue:3` 出面为单个切换胶囊，系统 Chrome 验证右下角按钮总数为 1。`blacklist.spec.js:20` 从 `src/web/shell/SettingsDrawer.vue:23` 的入口打开黑名单，验证编辑及保存刷新。
- R-20 与 seq 669。`669-search-sort.spec.js:40` 验证单搜索框、右侧两项排序及本地即时过滤。`835-identify-search.spec.js` 验证显式点击与回车的识别、关联及收录。`654-selection-rebuild-top.spec.js:64` 验证名称过滤保留原勾选与瀑布流范围。异常列表排序和定位也经同一 `entries`，`exception-filter.spec.js` 验证直接消费方。
- R-22 与 seq 654。`ArtistRow.vue:37` 发出画师 ID 与当前选中状态，`PanelList.vue:38` 转发，`ArtistPanel.vue:351,367` 共用勾选持久化与视图重建流程。查看可先于写入确认，系统 Chrome 覆盖写入成功、失败反馈和连续追加。

## 五项判据

1. 功能完整。上述真实入口及定向用例覆盖三个 seq 和五项裁决。
2. 模块化。路由装配目录路径，侧栏查询只投影列表所需信息，面板模型只派生并排列可显示条目。瀑布流筛选只产生匹配卡片，边界查询经函数注入。界面经事件和服务接口联动，领域断言可脱离 UI。增量中无新增 `extends`、未登记模块级可变状态或内部实现深引用。
3. 禁止补丁套补丁。路径解析、DPY 查询、下载谓词和选择保存均复用既有入口。首屏和刷新共用同一排序投影。
4. 禁止给不存在的东西加判定、校验。`sortRows` 收入模块内部，回填的 `folderModifiedAt` 由排序实际消费。补回的在盘排除由下载谓词统一求值。
5. 必须留下良好的修改空间。目录时间来自实际文件系统，DPY 范围来自本次投影，勾选事实来自已持久化的选择，列表排序由 `buildEntries` 统一承载。

## 门禁

- 在临时副本内运行 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing6-audit-r2-35e56747/web-r2-verified`，退出 0，转换 749 个模块，耗时 25.41 秒。构建伴有 Sass 弃用提示和包体积提示。日志 `build-r2-verified.log`、`build-r2-verified.err`。
- 系统 Chrome 158.0.8127.89 串行复跑 8 份 spec，`51 passed (1.6m)`，退出 0。临时配置继承仓库的 Chrome 项目，由测试自行启动隔离服务。`R275_E2E_WEB_ROOT` 指向 `web-r2-verified`，`R275_E2E_SCREENSHOTS` 指向 `screenshots-r2-verified`，均为取证目录内的绝对路径。日志 `chrome-r2-verified.log`，真实入口实拍 `production-date.png`、`production-solo-selected.png`、`production-strict.png`。
- 相同 Chrome 配置与构建补跑 `fast-scroll.spec.js`、`other-sources.spec.js`、`waterfall.spec.js`、`1068-keep-position.spec.js`，`34 passed (40.6s)`，退出 0。切换排序时的浮层定位、刷新失败后的现有画面及普通更新保位通过。日志 `chrome-r2-consumers.log`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。四条均退出 0。
- 按钩子的代码扩展名扫描 `src/` 和 `tests/`，`CODE_COUNT=0`，`src/server/main.js` 为 19,841 B。
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，退出 0。
- `node tools/export-contract.mjs --seqs 653,654,669 --out D:/tmp/r275-closing6-audit-r2-35e56747/contract-r2-verified.json` → `SNAPSHOT modules=458 seq=271/3 missing=0 state=21`。
- 瀑布流筛选、搜索会话、画师列表模型定向 Node 验证 18 通过、0 失败。相似度排序投影的 `688-order-projection.test.js`、`689-reorder-scope.test.js` 和 `1068-domain-scope-projection.test.js` 共 6 通过、0 失败。
- 串行首轮复跑在 `tests/tools/scope-gate.test.mjs:8` 遇到隔离副本缺少 `ledger/BATCH_PLAN.csv` 的 `ENOENT`。该用例在工作树定向执行为 24 通过、0 失败。随后将原 CSV 按 SHA-256 核对复制到隔离副本，重新执行完整门禁。
- 补齐账目数据后，候选当前测试目录的串行运行得到 2554 项、2553 通过、0 失败、1 跳过，对应 `serial-r2-complete.log`。与前轮全仓输出按用例名及出现次数对比，差额全部来自 Node 默认发现的 `artifacts/B03/snapshots/m01-closed` 和 `artifacts/B06/m1/occupancy-zero-reader.test.mjs`。已将它们随同当前候选纳入全仓串行复跑。
- 最终全仓 `node --test --test-concurrency=1` 共 2646 项，2645 通过、0 失败、1 跳过，退出 0，耗时 602.105 秒。唯一跳过项为 r5 B1「监听不过」，该环境无法构造全部候选端口被外部占用的场景。日志 `serial-r2-full-discovery.log`。结束后工作树 `src/`、`tests/` 指纹仍为本报告所列候选。

51 项 Chrome 复跑命令，在临时副本根目录执行。

```text
node node_modules/@playwright/test/cli.js test --config playwright.audit.config.mjs --output D:/tmp/r275-closing6-audit-r2-35e56747/pw-r2-verified --workers 1 --reporter list 669-search-sort.spec.js 835-identify-search.spec.js exception-filter.spec.js panel-shell.spec.js selection.spec.js 654-selection-rebuild-top.spec.js blacklist.spec.js restart-strict.spec.js
```

## 结论

F-01 至 F-04 全部闭合。R-18 至 R-22 在本轮范围内通过，新增阻断 0。前端构建、系统 Chrome、全仓串行门禁、体积检查和四条校验器均通过。

CLOSING6_AUDIT_R2: PASS
