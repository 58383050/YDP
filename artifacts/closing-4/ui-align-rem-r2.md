# CLOSING-4 · UI 对齐整改 r2

范围为 F-01、F-05、F-06、F-07，保留 seq 24、38、653、654、669、672 的回归覆盖。

## 改前复现

- F-01。系统 Chrome 详情用例中，`circle_tag` 的类为 `tag_type_circle`，实际底色为 `rgb(194, 231, 255)`，预期为 `rgb(38, 198, 218)`。
- F-05。系统 Chrome 对真实 `main.js` 发出卡片状态请求，HTTP 200，但失败任务对应的 `workId=3` 投影为 `taskState: null`，预期为 `failed`。
- F-06。 `node --test tests/unit/waterfall/r16-status-badge.test.js` 得到 1 pass、1 fail，实际文案「已下载」，预期「已保存」。
- F-07。调用方检索显示 `tagTypesOf` 和十六进制输入仅由测试消费。

## 整改与证据

| 阻断 | 根因整改 | 可运行证据 |
| --- | --- | --- |
| F-01 | 详情标签已有分类事实，缺圆社和瑕疵类的样式。由 `tokens.json:122–123` 提供 `#26C6DA`、`#AB3B3Ada`，经 `PreviewDialog.vue:107–108` 到 `PreviewToolbar.vue:263–272`。 | `tests/e2e/waterfall/r13-visual-alignment.spec.js:80` 用本地 Y 响应经抓取适配器、入库及详情弹窗检查六类标签的分类与计算底色。 |
| F-05 | 下载域已能投影卡片任务态。将 `cardStatesOf(items)` 从 `src/server/wiring/download-domain.js:132` 传到 `src/server/http/routes.js:199`，瀑布流路由在 `src/server/waterfall/routes.js:92` 按同一函数签名调用。 | `tests/e2e/waterfall/r16-status-colors.spec.js:76` 经下载仓库写入临时库的失败事实，用真实 `main.js` 启动，再检查 Chrome 收到的 HTTP 数据及该卡片的红色「失败」角标。`tests/integration/download/1066-pixiv-unknown-size.test.js:113–117` 核对装配公开面。 |
| F-06 | `src/web/waterfall/download-badge.js:18` 统一输出「已保存」。 | `tests/e2e/waterfall/waterfall.spec.js:255–256` 断言绿色和「已保存」。`tests/unit/waterfall/r16-status-badge.test.js:6` 与下载集成用例同步断言文案。 |
| F-07 | 分类与标签共用 `src/server/platform/works/metadata.js:55` 的 `tagFactsOf`。旋转前景计算在 `src/web/waterfall/foreground-color.js:5` 直接读取画布调用方提供的 RGB，并保留既有亮度分界。 | `tests/unit/platform/works-metadata.test.js:122` 检查合并投影与空集，`tests/unit/waterfall/req-d019-1-foreground.test.js:11` 检查三组像素输入，`tests/e2e/waterfall/rotate-download.spec.js:47` 检查黑白封面的计算样式。 |

## B05 seq 回归对照

| seq | 实际行为与用例 |
| --- | --- |
| 24 | 卡片右键定位及多页对应本页文件。`tests/e2e/waterfall/waterfall.spec.js:202`、`tests/e2e/waterfall/24-paging.spec.js:129`。 |
| 38 | 来源 URL 与本地路径复制入口缺席，保留定位。`tests/e2e/waterfall/waterfall.spec.js:169,187,202`。 |
| 653 | 严格、宽松各重建一次并回顶。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:48`。 |
| 654 | 手动勾选回顶，逆序响应与排队分页仍能收尾。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14,136,140`。 |
| 669 | 搜索只筛侧栏，顶栏仍显示勾选画师。`tests/e2e/waterfall/654-selection-rebuild-top.spec.js:14`、`tests/e2e/shell/654-r13-topbar.spec.js:4`。 |
| 672 | 普通后台更新保位，整轮相似度完成和手动勾选回顶。`tests/e2e/waterfall/1068-keep-position.spec.js:27`、`688-completion-rescroll.spec.js:34,92`、`654-selection-rebuild-top.spec.js:14,48`。 |

## 项目最高要求自核

1. **功能完整**。四项整改及六条 seq 的可运行证据见上表，终局勾选按项目收口判据执行。
2. **模块化**。标签着色归于详情样式，去掉该职责只影响详情配色。下载状态经组合根传递单一函数，去掉该读面只影响任务态投影。RGB 计算和角标文字都能独立单测。本轮新增 `extends` 和模块级可变状态均为 0，`CODE_COUNT=0`。
3. **禁止补丁套补丁**。详情继续使用既有标签事实，任务态继续从下载域读出，成功文案沿用唯一角标函数。
4. **禁止给不存在的东西加判定、校验**。删除测试专用的标签分类入口和十六进制分支。前景函数以实际生产输入 RGB 和候选色为契约。真实服务用例只播种已有仓库事实。
5. **修改空间**。两类新增底色集中在视觉 token，下载任务事实仍由下载域读取，详情标签列表与分类继续共用同一个数据库投影。

## 验收记录

- 最终前端独立构建 `node node_modules/vite/bin/vite.js build --outDir D:/tmp/r275-closing4-rem-r2/web-final` 完成，749 modules，27.41 秒。构建日志记录 Sass 弃用和 Vite 分块体积告警。
- 系统 Chrome 158.0.8127.89 使用隔离候选。隔离候选的 `dist/web` 指向最终构建，测试夹具使用各自本地服务，配置沿用仓库 Chromium 项目并采用 3 个 worker。`node node_modules/@playwright/test/cli.js test --config D:/tmp/r275-closing4-rem-r2/playwright.mjs --project chromium --output D:/tmp/r275-closing4-rem-r2/results-final --reporter line shell/ waterfall/ settings/` → `178 passed (2.6m)`、退出 0。
- 定向 Node 回归 31 pass、0 fail，覆盖元数据、RGB、卡片任务态及所有受「已保存」文案影响的单元和集成测试。
- 四校验器均退出 0。`verify-batch-plan.mjs` → `PASS V1–V7`，`verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`，`verify-readers.mjs` → `PASS ZERO-READER keys=1872`。
- `src、tests、tools` 按提交钩子代码后缀检查，`CODE_COUNT=0`，`src/server/main.js` 为 19,869 B。归属快照输出 `modules=458 seq=270/6 missing=0 state=21`。需求包完整性 `PASS_PACKAGE_CHECKS_ONLY`，102 个文件与 ZIP 对照通过。
- 日志与截图目录 `D:/tmp/r275-closing4-rem-r2/`。最终 `src/` 与 `tests/` 清单 1,405 文件、6,925,436 B，SHA-256 `9301ff26e9051e12b444e5833ae8ab0e06c7822fc88881b3d769c078470358c3`。清单排除生成的截图，与最终 Chrome 隔离候选逐文件比对差异为 0。
- Chrome 套件生成 158 张夹具截图和 13 张设置用例截图。另用系统 Chrome 直接采集成功角标截图，探针退出 0，输出 `SAVED_BADGE 已保存 rgb(76, 175, 80)`。 [详情六类标签](<D:/tmp/r275-closing4-rem-r2/shots-final/r13-visual-alignment/05-24-R-13-detail-shows-source,-time,-artist-and-vertical-tags-around-the-image-preview.png>)、[真实服务失败角标](<D:/tmp/r275-closing4-rem-r2/shots-final/r16-status-colors/02-R-16-真实-main.js-将库内失败任务投影为红色角标.png>)、[绿色「已保存」](<D:/tmp/r275-closing4-rem-r2/saved-badge.png>)。
- 首轮 Node 全仓串行发现 Pixiv 集成用例的公开面断言漏列 `cardStatesOf`，工具条也有一处白色字面值触发视觉常量检查。同步接口断言并改用白色 token 后，两份相关测试 4 pass、0 fail。
- 最终 `node --test --test-concurrency=1` → `2641 tests / 2640 pass / 0 fail / 1 skipped`，556.52 秒，退出 0。跳过项为 `tests/unit/platform/port-qualification.test.js:204` 的 r5 B1 监听负向场景，当前端口占用条件下无法构造。原始输出见 `node-final.log`。

CLOSING4_REM_R2: PASS（执行席自测）
