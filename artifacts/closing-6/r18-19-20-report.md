# CLOSING-6 · R-18 / R-19 / R-20

## 交付与可运行证据

| seq / 裁决 | 义务 | 实现位置 | 可运行证据 |
| --- | --- | --- | --- |
| 653 / R-18 | 单胶囊切换两种筛选模式 | `src/web/waterfall/ViewFilterControl.vue:4` | `654-selection-rebuild-top.spec.js`，`653-r18-filter-modes.test.mjs` |
| R-19 | 删除瀑布流「补回」入口并保留「黑名单」 | `src/web/waterfall/ViewFilterControl.vue:11` | `654-selection-rebuild-top.spec.js`，`804-restore-panel-display.test.js` |
| 669 / R-20 | 同一输入框实时筛选及显式提交识别 | `src/web/artist-panel/ArtistPanel.vue:282`，`src/web/misc-search/artist-search.js:168` | `669-name-filter.js`，`835-identify-search.spec.js`，`525-search-session.test.js` |
| 669 / R-20 | 用户名与文件夹修改日期排序 | `src/web/artist-panel/PanelHeader.vue:59`，`src/web/artist-panel/panel-model.js:68`，`src/server/artist-panel/query.js:13` | `artist-panel-model.test.js`，`669-search-sort.spec.js` |

## 红态

定向 Node 11 项，8 通过、3 失败。失败分别定位到旧「补回」入口、缺少输入触发的本地筛选，以及日期排序仍按名字排列。R-18 单胶囊与对应筛选链在本轮开始时已在工作区。

Chrome 日期排序用例在接入测试图库前也复现红态。真实目录中 `Artist 10` 修改日期较新，切换日期后旧读取链仍把 `Artist 2` 排在首位。

## 绿态与门禁

- 定向 Node 12 通过、0 失败。包含 R-18 的真库边界验证，以及 R-20 在途本地查询晚到时不能盖过新输入或显式识别。
- `node --test --test-concurrency=1` 最终实测 2647 项，2646 通过、0 失败、1 跳过，日志 `D:/tmp/r275-closing-6-r1820/node-final.log`。
- Vite 构建出口 0，临时静态根 `D:/tmp/r275-closing-6-r1820/web`。
- 最终系统 Chrome 串行 66 通过、0 失败，覆盖 `artist-panel/` 和 `654-selection-rebuild-top.spec.js`，日志 `D:/tmp/r275-closing-6-r1820/chrome-complete.log`。此前 4 worker 运行有一例异常筛选收尾超时。输入法用例已改为显式发出组合中的键盘事件及上屏事件，分别验证回车事件未被阻止和上屏后触发筛选。
- Chrome 实拍 [严格](../../tests/e2e/evidence/r18-19-20/strict.png) · [宽松](../../tests/e2e/evidence/r18-19-20/lenient.png) · [用户名](../../tests/e2e/evidence/r18-19-20/username.png) · [文件夹修改日期](../../tests/e2e/evidence/r18-19-20/folder-date.png) · [实时筛选](../../tests/e2e/evidence/r18-19-20/live-filter.png)。
- `CODE_COUNT=0`。需求包 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1871`。
- 归属快照 `SNAPSHOT modules=458 seq=271/2 missing=0 state=21`。文件 `D:/tmp/r275-closing-6-r1820/contract.json`。

## 参照与实现选择

- 只读核对参照仓的 `web/artist-list.js`。名称以子串匹配当前名及有效旧名，按名称时使用 `zh-CN` 数字自然序和忽略大小写的比较，按日期时最新在前，同日期按名称。R275 输入继续使用既有本地名称检索，也保留拼音与稳定 UID 的既有匹配。
- [选择] 目录日期读取真实目录 `mtimeMs`，以图库登记路径定位。没有目录时间的画师和社团排在有时间的记录之后，并按用户名排列。可选方案是另加无目录分组标题，当前列表结构可直接表达该排序。

## 项目最高要求自证

1. 功能完整。上表覆盖 653、669 与 R-19 瀑布流入口，日期数据的主程序接线状态见下节。
2. 模块化。会话统一处理请求新旧归属，侧栏通过会话方法传入输入。排序可脱离 Vue 执行，目录路径通过函数注入侧栏读面，无继承或新增模块级可变状态。
3. 禁止补丁套补丁。输入和提交沿用同一本地查询及原平台识别链，画师和社团共用同一排序函数。
4. 禁止给不存在的东西加判定、校验。删除了瀑布流补回按钮及其方法和导入，排序只消费两个可选值，目录时间来自登记目录的实际文件系统状态。
5. 必须留下良好的修改空间。名称匹配由原本地读取端点负责，名称比较器和排序投影各有一个落点，组件共用现有输入与下拉样式。

## 主程序接线

隔离测试服务已通过图库登记路径获取实际目录修改时间。主程序的 `src/server/http/routes.js` 需要把图库目录解析函数注入画师侧栏路由。该文件在本轮写入范围外，已请求追加授权。
