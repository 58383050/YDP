# CLOSING-6 · R-18 至 R-21 独立审核

审核范围为 B05 seq 653、669 及四项后发裁决。候选以 `03ecaf72920dc11ea51ae2cf3323bf82cafd4e7d` 为基准，包含本轮工作树中的源码、用例和裁决变更。执行报告用于定位，结论以当前候选的独立验证为准。

候选指纹由 `node D:/tmp/b05-fp.cjs` 复跑得到，`FILE=1519 BYTES=117848 SHA=8c0deef1199b76b65e065e1673ba22a97cce538ec434954c53963be9bfc4d95d`。

## 阻断 F-01 · R-20 的目录时间未进入应用入口

类别为 `REVIEW.md` §1.1、§1.2。`src/server/main.js:390` 调用 `createRoutes`，`src/server/http/routes.js:154` 装配画师路由时未提供 `folderPathOf`。`src/server/artist-panel/routes.js:20` 转交这个依赖，`src/server/artist-panel/query.js:74` 因此省略 `folderModifiedAt`。用户切换日期时，`src/web/artist-panel/panel-model.js:72` 将两个缺失值视为同组，继续按姓名排列。现有绿态用例走 `tests/e2e/fixtures/waterfall-env.js` 自行注入的路径解析。

独立探针 `node D:/tmp/r275-closing6-review-kR9Obb/production-sort.mjs` 从仓库根启动实际 `src/server/main.js`，使用临时 SQLite、登记的真实目录、回环端口和新构建的静态资源。系统 Chrome 158.0.8127.89 的实测结果如下。`null` 是探针为缺失字段写入的显示值。

```text
FOLDER Artist 2 f0 1793577600000
FOLDER Artist 10 f1 1794268800000
PANEL_HTTP 200 [{"name":"Artist 2","folderModifiedAt":null},{"name":"Artist 10","folderModifiedAt":null}]
DATE_SELECTED ["Artist 2","Artist 10"]
AssertionError: date mode should put the newer directory first
```

同类检查范围包括所有 `createPanelRoutes` 装配点及日期字段消费方。调整后应用入口应以图库登记目录的真实修改时间排序，再用同样的姓名与日期逆序样本走主程序复验。

## 阻断 F-02 · R-18 独立浏览漏用未勾选画师的 DPY 边界

类别为 `REVIEW.md` §1.1、§1.2。点击 `src/web/artist-panel/ArtistRow.vue:37` 的画师名后，`src/web/artist-panel/ArtistPanel.vue:367` 进入独立浏览，瀑布流请求携带该画师的 `artistId`。`src/server/waterfall/view.js:19` 也用这个 ID 作为实际作品范围。`src/server/main.js:251` 的 DPY 查询仍受全局勾选名单限制，`src/server/waterfall/order.js:30` 得到的标记缺少独立浏览中的未勾选画师。存在至少一位其他已勾选画师时可复现。

`node D:/tmp/r275-closing6-review-kR9Obb/production-filter.mjs` 使用主程序和系统 Chrome。已勾选画师有 Y/P/D 三对边界前作品及边界作品，另有一张在盘原图和一张已下载后删除的原图。未勾选画师含边界前作品 7 和边界作品 8。

```text
HOME_LENIENT [1,2,3,4,5,6]
HOME_STRICT [2,4,6,10]
SOLO_REQUEST ?strict=strict&artistId=2 HTTP 200
SOLO_STRICT [7,8]
```

主页两种模式符合这组样本的断言。严格模式下点击未勾选画师后应只返回 `[8]`。同类检查范围包括首屏、刷新和相似度排序所共用的 `orderKeys` 及标记读取。标记查询的范围应跟随本次实际排序的画师集合。

## 阻断 F-03 · R-20 改动后保留仅测试导入的排序公开面

类别为 `REVIEW.md` §1.4，对应最高要求第 4 项。`src/web/artist-panel/panel-model.js:68` 仍导出 `sortRows`。本轮移除了 `ArtistPanel.vue` 对它的导入，真实界面改用 `buildEntries`（`ArtistPanel.vue:167`），该入口在同一模块内调用 `sortRows`（`panel-model.js:87`）。`rg -n '\bsortRows\b' src tests` 在产品树仅命中该定义和模块内调用，在测试树只命中 `tests/unit/web/artist-panel-model.test.js` 的导入及断言。排序实现由 `buildEntries` 消费，独立导出已失去产品调用方。该用例可经 `buildEntries` 保留名称序、目录时间序及并列时按名称的断言。

## 阻断 F-04 · R-18 严格模式放行了已有有效原图的补回作品

类别为 `REVIEW.md` §1.1。执行报告照用旧 GM-093 的合格补回例外。`src/server/waterfall/filter.js:51` 在下载谓词失败后仍可凭 `recoveryOf` 放行，`:64` 又允许同一事实越过历史边界。R-18 的本轮验收口径明确要求排除本地存在有效原图的作品，因此至少在该情形下旧例外与本轮裁决直接冲突。

`node D:/tmp/r275-closing6-review-kR9Obb/production-recovery.mjs` 在临时库登记一次未成功的抓取、一次已发布的全量补扫及该版本的在盘原图。Chrome 点击红色严格模式后，实际 `/api/waterfall/refresh` 回包含 `{"workId":9,"owned":1,"present":1,"downloadState":"downloaded","relPath":"f0/yande.re 800 audit.png"}`，该作品也早于 Y 站边界。盘上的 PNG 以 Sharp 完整解码为 2×2 RGB。宽松模式已排除该作品。相同例外的两处入口在同一筛选模块内，整改核验应覆盖命中一条和同时命中两条排除条件的情形。

## 裁决覆盖

| 裁决 | 审核结果 | 证据 |
| --- | --- | --- |
| R-18 / seq 653 | 筛选逻辑有阻断，胶囊与回顶通过 | 主程序探针复核主页 Y/P/D 边界、在盘和已删除状态。Chrome 验证红灰文案、计算颜色、圆角、双向点击各一次无锚重建并回顶。反例见 F-02、F-04。 |
| R-19 | 通过 | Chrome 检查右下角只含一个筛选按钮。`src/web/waterfall/ViewFilterControl.vue:3` 与 `src/web/waterfall/WaterfallPage.vue:44` 的出面已移除右下角「补回」。 |
| R-20 / seq 669 | 日期排序和公开面有阻断，合并搜索框通过 | `669-search-sort.spec.js` 验证单输入、右侧两项下拉及输入即过滤。`654-selection-rebuild-top.spec.js:15` 验证名称搜索保留勾选且不刷新瀑布流。`835-identify-search.spec.js:29` 起验证输入只查本地，以点击或回车发起平台识别并完成收录。主程序日期反例和公开面见 F-01、F-03。 |
| R-21 | 通过 | `654-selection-rebuild-top.spec.js:49` 验证单胶囊且设置关闭时无黑名单按钮。`blacklist.spec.js:20` 经设置抽屉打开编辑器，验证增删、剪贴板和保存后的刷新。产品树的开窗调用在 `src/web/shell/SettingsDrawer.vue:304`。 |

其余结构检查以候选差异和直接调用方为范围。筛选规则由服务端投影承载，胶囊负责展现和发出模式事件。搜索会话负责本地与平台请求的结果归属，面板模型负责列表排序，目录信息经路由注入。所核改动无新增继承和未登记模块级可变状态。R-18 首次使用宽松模式属于执行报告记录的选择，本轮覆盖了空偏好首屏与主动切换。

## 已复跑门禁

- `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing6-review-kR9Obb/web` 退出 0，749 个模块，耗时 36.80 秒。构建输出含 Sass 弃用和包体积提示。
- 系统 Chrome 串行复跑 `654-selection-rebuild-top.spec.js`、`blacklist.spec.js`、`669-search-sort.spec.js`、`835-identify-search.spec.js`，`26 passed (53.9s)`。入口为 `node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing6-review-kR9Obb/playwright.config.mjs --workers 1`，追加以上四个 spec。临时配置沿用系统 Chrome 项目，由各用例自行启动回环服务并使用临时库。静态根和截图路径分别通过 `R275_E2E_WEB_ROOT` 与 `R275_E2E_SCREENSHOTS` 指向临时目录。
- 定向 Node 复跑 `653-r18-filter-modes.test.mjs`、`756-recovery-filter.test.js`、`525-search-session.test.js`、`artist-panel-model.test.js`，共 12 项通过、0 失败。756 仍按旧 GM-093 断言补回越过边界，对应 F-04 的规则冲突。
- 四条校验器均退出 0。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`。`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`。`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1871`。
- `src/`、`tests/` 按钩子代码扩展名扫描 `> 20000` 字节 → `CODE_COUNT=0`。需求包离线核查 → `PASS_PACKAGE_CHECKS_ONLY`。
- `node tools/export-contract.mjs --seqs 653,669 --out D:/tmp/r275-closing6-review-kR9Obb/contract.json` → `SNAPSHOT modules=458 seq=271/2 missing=0 state=21`。
- 全仓 `node --test --test-concurrency=1` 退出 0，2647 项，2646 通过、0 失败、1 跳过，耗时 619.839 秒。跳过项为 `r5 B1 监听不过` 的环境限定分支。完整输出在 `D:/tmp/r275-closing6-review-kR9Obb/node.log`。

CLOSING6_AUDIT: FAIL
