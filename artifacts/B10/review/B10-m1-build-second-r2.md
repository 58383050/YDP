SECOND_REVIEW_FULL: PASS/0

## 候选与范围

`node D:/tmp/b05-fp.cjs` 输出 `FILE=1158 BYTES=82111 SHA=20c520199c706b102e8364df3eeebe8748971c5f4443743a5c01b6fe9618f019`，与派单一致。按 `REVIEW.md` §4.2 复核锁定问题池 F01–F06 及本次改动的直接消费端。seq 528、531 沿用 r1 的通过结论，同时核对抽屉改动后的相关负向回归。尾行按六个复审项计数。

## F01–F06 复核

| 项 | 判定 | 核查结果 |
| --- | --- | --- |
| F01 · 样本图待供货 | PASS | `artifacts/B10/fill.json:25–32` 的 532 为「待依赖」，`depends` 为 `["B06","B12"]`。`artifacts/B10/rule-table.md:25` 同状态，并列出两个去向。`src/web/shell/SettingsDrawer.vue:37` 只渲染「样本图：待封面样本变体供货接入」。Chrome 实测此行无交互元素，保存现役配置时样本键 PUT 次数为 0。六键 SQLite 读写用例通过，样本图实际取图仍按 532 的待依赖登记。 |
| F02 · 原抽屉控件 | PASS | `SettingsDrawer.vue:4–15,27–62` 保留原件 L8789 的 400px 右侧临时抽屉，内层使用 Vuetify 布局和列数下拉、inset 开关和基准宽滑杆，预加载张数随开关挂载和卸载。Chrome 经弹出菜单选横向排版，滑杆范围 100–1200，键盘从 340 调到 341。启用预加载后张数输入范围 0–5，禁用后移除。 |
| F03 · 滚动锚点 | PASS | `src/web/waterfall/WaterfallMasonry.vue:115–117,135–154` 在同一 DOM 卡片上按旧卡片内相对位置恢复，缩短时把目标位置保持在与当前视口相交的范围。复跑 r1 的 1280×720、40 卡、中部开设置切 6 列反例。作品 11 从 `scrollY=1560, top=-312, bottom=312` 变为 `scrollY=492, top=-153, bottom=153`，卡片内容仍实际渲染。证据入口为 `tests/e2e/settings/532-layout-remediation.spec.js:4`。 |
| F04 · 横向排版变量 | PASS | `WaterfallMasonry.vue:68–70,169–175,208–211` 将行规划的尺寸比例交给生产 CSS，由 `var(--jstf-w)` 乘比例计算实际宽高。Chrome 中 800×600 的末行卡，基准宽设为 300 时实测 400×300。仅在页面内把 CSS 变量改为 450，立即得到 600×450。证据入口为 `tests/e2e/settings/532-layout-remediation.spec.js:44`。 |
| F05 · 类型还原公开面 | PASS | `src/server/platform/ui-pref-catalog.js:151–165` 中 `parseDisplayPrefValue` 仅内部可见。原 GET 与 PUT 仍通过 `src/server/crawl/task-routes.js:49,68` 的 `readPrefValue` 回读。`532-display-pref-contract.test.mjs` 实跑确认不存在该导出，现役读面将落库串 `'2'` 还原数值 `2`。 |
| F06 · 值域及前端传输 | PASS | `src/shared/display-prefs.js:1–2` 为两组边界的唯一定义，服务端 `ui-pref-catalog.js:8,42,46` 和抽屉 `SettingsDrawer.vue:33,46,116,167–168` 消费同一冻结值。`src/web/waterfall/display-prefs-api.js:1–26` 统一五个现役键的请求映射和解包。抽屉 :203、:213 读写，图库 `WaterfallPage.vue:215–223` 在修订号通知后同口读取。真实 SQLite 集成覆盖 5 写入、6 拒绝及回读 5，Chrome 证实保存后即时更新并能刷新恢复。 |

## 直接联动与五项判据

- **功能完整**。r1 六个阻断均闭合。另在 80 张作品的图库进入第 2 页，在中部切换横向排版并保存基准宽 100。作品 50 留在视口，`top=169.25`，页码和视图 ID 原样保持。Chrome 混合 Y/D 视图中两源尺寸徽标分别为 800×600 和 950×800，DOM 作品顺序和视图 ID 保持，预取开启并设 2 时发出作品 2、3 的请求。刷新后相同偏好回填。Esc 在下拉菜单打开时只关闭菜单。黑名单经抽屉保存后，该混合视图剩余 1 张，日志入口可用。`fill.json` 与生成后的规则表四行相符。527 的抽屉义务本次通过，532 继续保留样本供货依赖。
- **模块化**。共享模块只定义显示偏好输入边界，移走输入域问题后两个导出一同失效。前端 API 两个导出统一应对现役显示偏好的 HTTP 读写，消费者为抽屉和图库。服务端目录继续单独承担白名单和按键转换。网格继续承担卡片放置、视口相关产出和布局变化后的滚动恢复，尺寸与预取经既有组件 props 消费。核对 `contract-snapshot.json` 的导入和状态索引及实际调用，未发现新增内部字段依赖、继承或未登记的模块级可变状态。跨组件修订号由原 `store.js` 的公开操作持有，新增共享范围及请求表为只读值。
- **唯一实现**。既有 SQLite 写入、偏好路由、图库视图与预览端点继续承载相应规则。锚点修正落在原恢复方法，横向布局使用同一行模型及 CSS 变量。黑名单与日志的原生产调用链仍可用。
- **有效公开面**。两组共享值、前端读写函数及服务端 `readPrefValue` 都有现役生产调用方。F05 冗余导出已收回。样本依赖以只读状态呈现，抽屉与图库均不发送该键的请求。
- **修改空间**。两个数字值域各有一个定义，前端读写映射有一个入口。浏览器探针注入一次宽度 PUT 400，同时让另一项按真实接口保存，实测回报「已保存 1 项，其余保存失败」，有效宽仍为 100，启用预加载成功读回 `true`。

## 实跑验证

- 下列定向 Node 命令为 **25 pass / 0 fail**。包括四个 seq 的前缀证据、六键 SQLite 集成、F06 前端读写、列数等旧偏好及受影响的下载和设置负向用例。

  ```powershell
  node --test --test-concurrency=1 tests/unit/web/527-settings-drawer.test.mjs tests/unit/web/528-no-batch-download-settings.test.mjs tests/unit/web/531-no-legacy-compat-settings.test.mjs tests/unit/web/532-display-pref-contract.test.mjs tests/unit/web/532-justified-layout.test.mjs tests/integration/settings/532-display-prefs.test.mjs tests/integration/waterfall/prefs-restart.test.js tests/integration/preview/69-hd-cache-max-bytes.test.js tests/unit/download/30-no-bandwidth-limit.test.js tests/unit/migration/517-data-management-section.test.js tests/unit/preview/79-no-custom-cache-dir.test.js tests/unit/download/708-frontend-download-wiring.test.js tests/unit/download/717-task-status-authority.test.js
  ```

- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B10` → `PASS BATCH-TABLE B10`（3 已实现、1 待依赖、15 待填），`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1733`。按受检代码后缀遍历 src/tests，`CODE_COUNT=0`。
- Chrome 使用 Node 内联探针、现存 `dist/web` 和 `tests/e2e/fixtures/waterfall-env.js` 的临时库。现存 CSS 制品含本次的宽度比例规则。新增布局反例的原始红态记录在 `m1/red-remediation-r1-chrome.txt`，独立探针对应实测见 F03、F04。施工方的 556/0 定向用例记录在 `m1/green-remediation-r1-node.txt`，截图在 `artifacts/B10/m1/532-r1-*.png`。本轮未生成截图、未构建、未运行全量套件或提交。r1 下载尺寸用例 W01 超出锁定问题池，本轮沿用其观察记录。

B10_M1_BUILD_REVIEW_SECOND_R2: PASS 6 / FAIL 0
