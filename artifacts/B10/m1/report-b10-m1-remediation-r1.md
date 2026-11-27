# B10 M1 二审 r1 整改记录

施工范围为 seq 527、528、531、532，整改对象为二审 r1 的 F01–F06。

## F01–F06 对照

| 项 | 落点 | 实跑证据 |
| --- | --- | --- |
| F01 | `fill.json` 将 532 登记为待依赖，结构化去向为 B06、B12。抽屉样本图行仅显示待封面样本变体供货接入。服务端样本设置键和值校验保留。 | `532-display-pref-contract.test.mjs` 核对账目，`532-display-prefs.test.mjs` 验证样本键存储、非法拒绝及重开读回，`532-display-prefs.spec.js` 实测样本图状态无可操作的开关。 |
| F02 | `SettingsDrawer.vue:28` 起使用 Vuetify 布局与列数下拉、基准宽度滑杆及 inset 开关。详情页预加载打开时才挂载张数输入。 | `532-display-prefs.spec.js` 核对控件构件、滑杆上下界和键盘操作，验证预加载张数随开关出现与卸载。独立 `697-column-preference.spec.js` 继续覆盖完整列数档位、固定 12 列刷新回填及自动列数恢复。 |
| F03 | `WaterfallMasonry.vue:135` 以原锚点卡片内的相对位置恢复滚动，目标位置夹紧至与视口相交。 | `532-layout-remediation.spec.js` 在 Chrome 1280×720 播种 40 卡，滚动至中部，经真实设置抽屉保存 6 列，原卡满足 `bottom > 0 && top < innerHeight`，并保留卡片渲染。截图 `532-r1-six-columns.png`。 |
| F04 | `WaterfallMasonry.vue:210` 由 CSS 读取 `--jstf-w`，计算横向卡片实际宽高。 | `532-layout-remediation.spec.js` 确认基准 300 时末行卡片为 400×300。单独将 CSS 基准改为 450，实测卡片变为 600×450。 |
| F05 | `ui-pref-catalog.js:163` 类型还原函数仅由现役 `readPrefValue` 在模块内调用。 | `532-display-pref-contract.test.mjs` 验证导出面收回且读回仍得到数值，六键集成用例验证 GET/PUT 和 SQLite 之间的类型。 |
| F06 | `src/shared/display-prefs.js:1` 同时供服务端校验与抽屉绑定。抽屉与瀑布流共用 `src/web/waterfall/display-prefs-api.js:14`。 | `532-display-prefs.test.mjs` 经过共享读写面和实际 SQLite 处理器核对 5 个现役键、合法保存及非法拒绝。Chrome 验证混合图库运行期回读、刷新恢复、部分保存失败后的真实回显。 |

整改前 F01、F05 的两条 Node 断言均失败，见 `red-remediation-r1-node.txt`。F03、F04 的 Chrome 旧版探针分别失败于原锚点离开视口和样式变量改值后卡宽停在 400px，见 `red-remediation-r1-chrome.txt`。

[选择] 横向排版保留既有行规划与视口排程，由行模型提供比例、CSS 应用基准宽。另一种做法是完全交给浏览器 flex 排行，再测量每张卡。保留行模型让虚拟窗口中未渲染的作品也能计算位置。

扩大浏览器验证时，B05-R5 旧夹具缺少本地文件的当前版本身份，且事件快照未包含后来已接入的下载和视口排程。已在测试夹具补齐真实版本身份、更新精确事件集合，原视觉断言保留。原瀑布流规格按 697 列数偏好职责拆出独立文件，以满足单文件上限。

## 门禁

- `npm.cmd run build` exit 0，`731 modules transformed`。
- `node --test --test-concurrency=1` 定向回归 556 通过、0 失败。覆盖 web、waterfall、settings、preview、cover 与相关偏好、下载、来源适配和负向用例，原始输出 `green-remediation-r1-node.txt`。
- Chrome 设置与布局用例、697 列数全档用例、694 预取及 B05-R5 视觉基线共 7 通过、0 失败。截图 `527-r1-drawer.png`、`532-r1-preferences.png`、`532-r1-six-columns.png`、`532-r1-justified.png`、`532-r1-preview.png`。
- 按代码后缀检查 src/tests，`CODE_COUNT=0`。
- 四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1733`。
- `node tools/export-batch-table.mjs B10` 生成 19 行规则表，4 行已登记，其中 3 已实现、1 待依赖。
- `node tools/export-contract.mjs --seqs "527,528,531,532" --out artifacts/B10/m1/contract-snapshot.json` 输出 `modules=422 seq=195/4 missing=0 state=16`。

## 最高要求第 2—5 项

2. 模块化。共享常量只定义边界，前端模块只负责偏好传输，设置组件与瀑布流分别消费同一接口。布局和滚动锚点封装在网格组件，未新增继承或模块级可变状态。代码体积门禁已通过。
3. 禁止补丁套补丁。偏好仍走现有 HTTP 接口与 SQLite，锚点修正在原恢复点落地，横向卡片继续共用现有排版与渲染链。
4. 禁止给不存在的东西加判定。包值还原收回多余导出，样本图只有待接入状态，前端读面只加载实际使用的五项。
5. 留下修改空间。数值边界和五项请求映射均有单一出处，列数设置回归独立成文件，保留原档位和持久化断言。
