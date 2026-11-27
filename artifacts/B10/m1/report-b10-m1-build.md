# B10 M1 施工报告

施工范围为 seq 527、528、531、532。按补充派单，四行 M1 交付已登记至 `artifacts/B10/fill.json`。

## 红态

新增的抽屉和偏好测试在施工前执行。原始输出见 `red-node.txt`，包括缺少抽屉组件和新偏好 GET 404。
横向布局用例的施工前失败记录见 `red-layout.txt`。

## 逐 seq 交付

- 527：Chrome 已验证第六入口打开右侧 400px 临时抽屉、Esc 关闭、进入黑名单后保存并刷新瀑布流，以及进入日志。六项显示偏好通过抽屉回填并提交。截图 `527-drawer.png`、`527-blacklist.png`、`527-logs.png`。扩展入口组归 B10 M2。
- 528：抽屉缺席旧下载方式、子目录、批量打包和限速项。正式单图请求及任务状态由 B06 的既有用例复核。
- 531：抽屉缺席旧脚本注入、站点兼容开关和旧界面语言选择，既有适配器测试通过。
- 532：由 `ui-pref-catalog.js` 统一定义六键的缺省值、值域及回读类型。现有 GET/PUT 端点对六个新键返回原生 JSON 类型，数据库继续保存规范化字符串。M3 可复用 `parseDisplayPrefValue`。保存只提交草稿中变化的项。存在单项拒绝时，抽屉报告实际写入项数，浏览页重读已提交值。Chrome 以 Yande.re 和 Danbooru 混合视图验证顺序和视图标识保持、横向布局基准宽度生效、尺寸徽标显隐及刷新恢复。预览验证两张、零张和关闭预取，既有 694 用例验证末张不发送预取。截图 `532-preferences.png`、`532-justified.png`、`532-preview.png`。样本图开关已保存并通过重开抽屉验证。实际样本图取图变体沿用方案中的 B06 封面供货依赖，当前封面 API 只提供一种变体。

[选择] 六个新键在 HTTP 响应中使用原生 JSON 类型，由服务端解码一次。另一种做法是传递数据库字符串，由抽屉和瀑布流各自转换。原生类型使两个消费方与 M3 可以共用同一套类型语义。

## 门禁

- `npm.cmd run build` 退出 0，729 modules transformed。
- `node --test --test-concurrency=1` 定向集成与单元测试 552 通过、0 失败。完整输出见 `green-node.txt`。初轮扩大回归为 654 通过、3 失败，三项来自 `720-obtained-size-admission.test.js`，下载任务状态仍为 `running`。当轮单独复跑同为 3 失败。
- `node node_modules/@playwright/test/cli.js test --config artifacts/B10/m1/e2e-fixtures.config.mjs '/settings/'` 为 2 通过、0 失败。另实跑既有 `waterfall/preview.spec.js --grep 694`，1 通过、0 失败。
- `CODE_COUNT=0`。重点文件体积为 store.js 17,905 B、TopBar.vue 8,034 B、WaterfallPage.vue 19,581 B、PreviewDialog.vue 10,522 B、SettingsDrawer.vue 15,906 B。
- 四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1733`。
- 归属快照 `contract-snapshot.json`，`missing=0 state=16`。
## 最高要求第 2—5 项

2. 模块化。抽屉负责设置交互，服务端目录负责值域和编解码，布局几何可独立运行 Node 测试。两入口共用一个黑名单模态，由 store 的命名函数提供开关和保存通知。显示偏好修订号归现有 store，只发出重读信号。没有新增继承。
3. 禁止补丁套补丁。旧设置对话框已移除。偏好读写走既有端点和表，快捷键、黑名单及正式下载沿用既有调用链。
4. 禁止为不存在的东西加判定。保存只提交变化项，值域由服务端判断。类型还原已有 GET 与 PUT 消费。预取只遍历当前预览序列中实际存在的后续页。
5. 留下修改空间。六键缺省值、值域和解码函数在服务端同一处定义。两种布局共享作品顺序、封面调度与卡片事件。规则对照表由工具生成。
