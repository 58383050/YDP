SECOND_REVIEW_FULL: FAIL/7

# B10 M2 施工二审全量 r1

## 候选与门禁

独立运行 `node D:/tmp/b05-fp.cjs` 得 `FILE=1180 BYTES=83775 SHA=812909b5b6d08670f74d389d74c7a4139000779f96529e25b08ef7b4caebe9cc`，与派单候选一致。

## 阻断项

### F01 · 保存三套配置后，名称和标签仍按原规则产出（seq 514、515、516）

`src/server/platform/priority.js:91–106` 在同一事务中更新三维序表，图片消费方会读取新序列（`src/server/waterfall/order.js:21–33`）。画师标准名走 `src/server/identity/names.js:6–29`，来源键固定为 YWiki、Y、D、P，从读源到重算均未接入名称序；选择一个已验收的新源提交到名称序第一位也不会被选中。标签展示走 `src/server/waterfall/repository.js:87–88` → `src/server/platform/works/metadata.js:12–19`，只读当前单条 `work_meta`。同模块中读取 `priority.pick('tag', …)` 的 `applyTagsFromVisit` 没有生产调用方，已有卡片与黑名单会继续消费旧来源标签。

现有 515 用例在事务后只回读配置表，Chrome 用例同样以 `orderFor` 为结果断言，均未比较生产消费者。整改验收应在同一已验收来源夹具中对照保存前后的实际图片、画师名称和整套作品标签，确认放弃草稿和失败提交均不改变消费结果，并保留既有的有效来源与下游安全边界。

内存 SQLite 对照探针使用候选的 `reorderAll`、`resolveStandardName`、`tagsOf`。将有真实候选数据的已验收 X 从队尾移到三维首位后，`pick` 从 `["Y","Y","Y"]` 变为 `["X","X","X"]`，可见标准名仍是 `Y-name`，显示标签仍是 `["Y-only"]`。

### F02 · A02 已知登录失效时仍显示静态可信状态（seq 504）

`src/server/platform/accounts/login.js:268–273、302–306` 失效分支撤销可用会话、发布 `login_invalidated`，保留已登记的账号。通知域将失效投影为 A02（`src/server/notifications/cards.js:50–54`），点卡通过 `src/web/shell/notification-targets.js:5–7` 和 `src/web/App.vue:134–140` 进入账号标签。账号列表只按是否停用筛选（`src/server/platform/accounts/repository.js:9–18`），`src/web/platform/AccountPanel.vue:13–17` 对每一行都渲染同一个「可信登录状态」，提示文字描述历史身份核验。该路径已经知道登录失效，但目标页既不展示失效，也不表达当前状态未知，违反逐账号真实登录状态展示。现有 A02 浏览器用例将账号接口置为空列表（`tests/e2e/settings/504-notification-account-tab.spec.js:9–11`），覆盖不到这一矛盾。

整改验收应以有效、已知失效、暂无可信状态为输入，核对标签展示与 A02 状态一致，保持身份三字段和账号、会话的作用域。

Chrome 探针由真实通知投影 `buildCards` 生成 A02，账号接口返回内存 SQLite 账号仓储的真实三字段结果。实际点击 A02 后，账号行显示 `Pixiv / audit-1 / Audit Account / 可信登录状态`。

### F03 · 取消草稿后，旧的离开确认仍可执行旧导航（seq 515、533、534）

`src/web/shell/settings-extension/ExtensionOverlay.vue:61–83、100–107` 将导航回调存入 `pending`，下一次通过保护时直接执行新回调，旧确认仍留在界面上。来源页的「取消更改」在保护提示显示时依然可操作，并会清空真实脏状态（`src/web/shell/settings-extension/SourcePrioritySection.vue:26–27、144–147`）。

独立 Chrome 探针使用候选 `dist/web` 和内存 SQLite 的已验收 X 来源。打开来源优先级，按 ↑ 移动 X，点「平台账号管理」触发提醒，再点「取消更改」和「数据管理」。实跑输出 `AFTER_CANCEL_NEW_TAB true STALE_PROMPT true`。再按残留的「保留草稿并继续」，输出 `STALE_CONFIRM_NAVIGATED_TO_ACCOUNT true`。草稿已取消，提示仍称有未保存更改，并可覆盖用户随后选中的明确目标。整改验收应覆盖取消或保存后再切标签、关闭和导航，确认不会留存可执行的旧意图。

### F04 · 打开 A02 叠加重复历史，草稿拦截后退会覆盖既有记录（seq 504、515、533）

`src/web/shell/NotificationSidebar.vue:256` 先写 hash，生成一条新历史。`src/web/main.js:127–129` 接收 hashchange，`src/web/App.vue:134–149` 用 `replaceState` 把 A02 新条目替换为底层当前地址。浏览器后退触发草稿保护时，同一方法又将浏览器已到达的历史条目替换为当前地址。重复和丢失均发生在真实浏览器历史，独立于 F03 的旧回调。

Chrome 从 `#/misc-search` 导航到 `#/review`，点击 A02 并关闭后，第一次后退仍为 `#/review`，第二次才回到 `#/misc-search`。另一次从 `#/review` 保持未保存草稿并后退，点击「留在当前设置」，关闭扩展层后再前进、后退，两个地址都成了 `#/review`，原 `#/misc-search` 条目已丢失。整改验收应核对逐次前进/后退、草稿守卫确认和取消、重复点 A02，以及底层内容状态。

### F05 · 进入既有 B07 数据管理后，第一次 Esc 会把整个扩展层关掉（seq 530、533）

`src/web/shell/settings-extension/DataSection.vue:3–4` 打开 B07 对话框后焦点仍在外层的打开按钮。新增的 Esc 监听只处理 B07 根节点内冒泡的事件。`src/web/shell/settings-extension/ExtensionOverlay.vue:2–4、72–75` 截住该按键到窗口的传播，同时接到浏览器的原生 `cancel`，先关闭外层，销毁其中的 B07 对话框。B07 自己原有的 Esc 关闭路径见 `src/web/settings/DataManagementPage.vue:52–57、79–84`。

Chrome 在 390×480 窗口从数据标签点击「打开备份、恢复与图库管理」，焦点仍在入口。立即按一次 Esc，输出 `NESTED_IMMEDIATE_ESCAPE false OUTER_IMMEDIATE_ESCAPE false`。对照组先按 Tab 将焦点移到 B07 内的「关闭」，再按 Esc，输出 `DATA_OPEN_AFTER_ESCAPE false OUTER_OPEN true`。整改验收应使鼠标或键盘打开后均能先关闭最内层，并返回有意义的焦点。

### F06 · 验收通过的新来源可出现在可用清单，却无法加入三套排序（seq 514、515、516）

`src/server/platform/adapters/registry.js:130–137` 验收通过只将适配器置为 active。`src/server/settings/routes.js:7–12` 因此会将它列入 `available`，但排序仍只包含 `source_priority` 先前登记的成员。前端只为序列成员绘制行（`src/web/shell/settings-extension/SourcePrioritySection.vue:11–21`），PUT 也以原成员集合为准（`src/server/platform/priority.js:68–75、94–97`）。现有 `registerNewSource` 只有测试调用，且会对已存在的适配器记录再做 INSERT。

内存库 + 本地模拟站的验收探针实际运行 `runVerification('K', loopbackOrigin)`。返回 `passed: true`，GET 返回 `available:["D","K","P","Y"]`，三套顺序均无 K。提交含 K 的完整三序返回 `400 source_set_mismatch`。直接调用现有登记器又得到 `UNIQUE constraint failed: source_adapter.source`。这个探针只覆盖验收成功之后的接缝，实际 K403 未作站点验收。整改验收应从原始迁移的 pending 状态走既有验收成功路径，验证默认队尾、三组各自合法移动、未验收时不可调序。现有用例先手工调用登记器添加 X，再变更适配器状态，绕过了这个接缝。

### F07 · 可移动来源的判据由前后端分别写死（最高要求 3、5，seq 516）

`src/web/shell/settings-extension/source-priority-model.js:1–4` 独立维护 P/Y/D 固定集合，用来决定是否提供鼠标和键盘操作。`src/server/platform/priority.js:15–16、93–102` 另取基础序中的同一集合，再判断已验收状态，决定是否允许提交。设置 GET 目前只交付 `available`，其中含固定 P/Y/D（`src/server/settings/routes.js:7–12`、`tests/integration/settings/514-source-priorities.test.mjs:19–21`）。因此前端必须重新表达业务事实才能得出可移动集合。浏览器展示提示与后端拒绝非法请求都需保留，二者应消费同一来源资格定义。

## 十条义务复核

义务逐项对照需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 第 357、4589、4708、4720、4732、4897、4909、4944、4957、4969 行起的有效条目，以及 `artifacts/B10/m1/obligations-b10.md`。尾行 PASS 按通过的 seq 计，FAIL 按独立阻断项计。

| seq | 判定 | 本轮核对及证据 |
|---:|---|---|
| 52 | PASS | `AccountPanel.vue:11–29、87–118、124–134` 只陈列独立登录账号身份及现行的 P/D 登录、重新登录和账号级停用动作。无 Pixiv 首选设置、备注/改名、画师 UID 混入或凭据手填。S08 受控登录、二次确认和 A02 恢复保留，见 `52-account-fields.spec.js`、`platform-accounts.spec.js` 和定向运行的 `1054-login-restart.test.js`。状态展示问题归新增的 504 义务。 |
| 504 | FAIL | Pixiv 与 Danbooru 在同一标签分组，`routes.js:9–12、43–45` 移除独立页面并让 A02 直达。单测与 Chrome 证明路由、账号身份和既有动作。已知失效的状态错误，A02 还会重复写历史，见 F02、F04。 |
| 514 | FAIL | `SourcePrioritySection.vue:7–24` 同页纵排三个独立组，GET 读 SQLite 的真实三序。黑名单入口及其模块保持原链。名称和标签产出未接入，候选转为已验收后无法编辑，见 F01、F06。 |
| 515 | FAIL | `priority.js:91–106` 逐维先验后三维同事务，HTTP 非法 400、故障回滚、成功重试均有正反例。拖动只改草稿，取消可复位。生产名称/标签结果未随保存生效，保护提示和浏览历史有反例，见 F01、F03、F04、F06。 |
| 516 | FAIL | `SourcePrioritySection.vue:103–142` 鼠标、键盘及触摸使用同一移动处理，跨组拒绝，原 P/Y/D 次序保留。独立 Chrome 触摸模拟把图片组 `P,Y,D,X` 移到 `P,Y,X,D`。实际注册接缝和资格同源及保存后展示仍有缺口，见 F01、F06、F07。 |
| 529 | PASS | `TopBar.vue:29–31` 保持抽屉挂载，`SettingsDrawer.vue:10、315–329` 避免其自动关闭和键盘干预。Chrome 529/530 证明真实抽屉与瀑布流节点保留、关闭后抽屉滚动及未提交缓存字段草稿保留、焦点回到原入口。 |
| 530 | FAIL | `ExtensionOverlay.vue:2–4、50–58、114–148` 原生顶层和遮罩使瀑布流与抽屉不承接点击或 Tab，普通关闭、遮罩和窄屏滚动/焦点恢复有证据。进入 B07 后首个 Esc 却直接关闭整个扩展容器，见 F05。 |
| 533 | FAIL | `ExtensionOverlay.vue:11–28、88–99` 含三个顶部横向标签与键盘入口。正常切换零业务写入，B07 面板复用既有区块。草稿导航联动与数据管理键盘退层有反例，见 F03–F05。 |
| 534 | FAIL | `SettingsDrawer.vue:107–113` 发出明确 tab，`TopBar.vue:156–159` 首次选中本次目标。三入口桌面用例通过。取消草稿后滞留的旧确认仍可覆盖新选中的标签，见 F03。 |
| 535 | PASS | `SettingsDrawer.vue:104–115` 在原有合法设置后追加独立分组，三个按钮依次是平台账号管理、来源优先级、数据管理，标题区原数据入口已迁出。`535-drawer-entry-order.spec.js` 断言完整顺序和末分组，527/528/531 定向回归通过。 |

## 最高要求与跨层联动

1. **功能完整 — FAIL。** 十条义务各有现存 seq 用例或可复现的调用链。F01–F06 证明若干必要行为仍未交付。账目十行在 `fill.json` 和 `rule-table.md` 中的规则 ID、位置、计划、证据、状态逐字段一致，路径与行号均能定位。两表一致只能确认引用，七个受影响 seq 当前的「已实现」声明仍需按本轮反例复核。
2. **模块化 — 独立核查如下。**
   - **依赖接口。** `http/routes.js:81–84、152` 注入同一个无内存状态的解析器，`settings/routes.js:3–20` 消费 `orderFor`、`availableSources`、`reorderAll`。本轮新增消费方按函数和组件事件访问。UI 的抽屉入口用 `open-extension`，`App` 调 `TopBar` 的显式方法，覆盖层用 `SourcePrioritySection.pendingChange()`。跨层接口的业务缺口见 F01、F02、F06。
   - **单一职责。** 移去三序的存取和选择，`platform/priority.js` 的读序、保存、登记、选源一起失去用途。`settings/routes.js` 的 GET/PUT 随同一 HTTP 资源一起失去用途。`source-priority-model.js` 的可移动项、位移、变更检测只被排序草稿消费，移去草稿编辑后一起失去用途。`SourcePrioritySection` 的读取、输入、保存、取消及离开状态同属该编辑会话。`ExtensionOverlay` 的标签和退层保护随覆盖层交互一起失去用途。`AccountSection`、`AccountPanel` 的分组、账号操作随账号管理消失。`DataSection` 的打开、关闭和焦点恢复随 B07 接入消失。`App` 与 `TopBar` 的新增方法都由各自的路由接入或设置入口调用。此次没有发现新增模块将无关业务合在一个导出面。
   - **组合与状态。** 新增逻辑通过组件和工厂注入装配，未新增继承。快照与实际代码一致，未发现新增模块级状态写者。草稿、拖动、待确认导航和标签在组件实例内，B07 页面开关经已登记的 `store.js` 读写。代码体积 `CODE_COUNT=0`，`main.js=19430 B`，与 HEAD 一致。
3. **禁止补丁套补丁 — FAIL。** 路由和存盘仍有复用，且未新增独立账号页面或第二个 B07 页面。可移动资格的前后端双重定义构成 F07。F06 的验收和排序登记写入也需要从同一来源生命周期核对。
4. **禁止无调用公开面或重复校验 — FAIL。** 新的批量写入有 PUT 生产调用方。存量 `registerNewSource` 和单维 `reorder` 经本轮改动继续公开，仅测试读取。前者在合法来源落到设置表的唯一真实接缝上未被消费（F06）。另外，`priority.js:73–74` 新增的 `new Set(nextOrder).size` 可由同长度且包含全部当前成员推出，当前成员在 `009_platform.sql:54` 已由 `UNIQUE (dimension, source)` 保证唯一。此重复判断记入 F07 的资格与校验整改范围。
5. **修改空间 — FAIL。** F07 的固定来源资格必须同时修改 UI 和解析器。F04 中 hash 先被写成导航、再被覆盖层用 `replaceState` 重写，使已有历史记录变成守卫的暂存数据。两处均有明确的现行调用方。

正式图片与预览分别从 `waterfall/order.js:25–33`、`preview/hd.js:63` 消费排序选择结果。设置 PUT 只进入数据库事务，未调用抓取调度、下载队列或清理程序。原图、预览回退和黑名单入口沿用现行路径。B07 窄屏关闭见 F05。按冻结原件第 63、64、66 行核对扩展容器、按钮与间距，新增面沿用对应构件的颜色、圆角及 150ms 按钮过渡。触摸为 Chrome 模拟，实体触屏没有复验。

## 验证记录

- **独立复跑**。需求包输出 `PASS_PACKAGE_CHECKS_ONLY`。四校验器实跑末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1740`。
- **独立定向 Node**。两次运行合计 `35 pass / 0 fail / 0 skipped`。第一组是 504/516 模型、1103 通知深链、514/515 真实 HTTP 和事务。第二组含 1054、适配器、B02 负项、517 及 527/528/531 回归。复跑入口如下。

  ```powershell
  node --test --test-concurrency=1 tests/unit/web/504-platform-target.test.mjs tests/unit/web/516-source-priority-moves.test.mjs tests/unit/web/1103-review-deeplink.test.js tests/integration/settings/514-source-priorities.test.mjs tests/integration/settings/515-priority-transaction.test.mjs
  node --test --test-concurrency=1 tests/unit/platform/adapters-registry.test.js tests/integration/platform/adapters.test.js tests/unit/platform/m7-negatives.test.js tests/integration/notifications/1054-login-restart.test.js tests/unit/migration/517-data-management-section.test.js tests/unit/web/527-settings-drawer.test.mjs tests/unit/web/528-no-batch-download-settings.test.mjs tests/unit/web/531-no-legacy-compat-settings.test.mjs
  ```

- **独立跨层探针**。额外运行内存 SQLite 业务消费和来源验收探针，并用现有 `dist/web` 在系统 Chrome 上执行 A02、取消草稿后切标签、前进/后退、B07 Esc 和触摸拖动。浏览器探针使用本地拦截夹具、合成账号与验收数据。F02–F05 记录了实际交互和输出。
- **施工证据与全仓门禁**。`red-node.txt`、`red-chrome.txt` 记录红态。`regression-r4.txt` 为 528 通过、1 跳过，`chrome-r4.txt` 为 14 通过，`build-r4.txt` 为 738 模块构建成功。本轮按授权使用已有构建。全仓串行日志为 2137 通过、10 失败、1 跳过。同七文件记录 `full-failures-head.txt` 和 `full-failures-candidate-r3.txt` 均为 31 通过、10 失败，失败名称一致，未另列候选回归。该全仓门禁仍未取得 0 fail 证据。
- **账目与快照**。独立逐字段对照 `ROWS 10 FIELD_DIFF 0 PATH_OR_RANGE_BAD 0 SNAPSHOT_MISSING 0`。快照记录 428 模块、16 个状态持有者。剩余 84、86、502、1079、1105 归 B10 M3。批次工作副本按项目约定留待统一终局勾选。

B10_M2_BUILD_REVIEW_SECOND_R1: PASS 3 / FAIL 7
