# B10 M3 设置界面红态报告（seq 84、502）

执行席：Sonnet 5.5。日期：2026-11-28。写入范围：`tests/e2e/settings/**`、`tests/unit/web/**`、本报告。未改 `src/`，未提交。

状态：**用例已写盘，一条都没有运行**（`uv_spawn`，见 §4）。下文的红／绿均为读代码得出的预期，不是实测，不能当红态证据。

## 0. 事故：覆盖了一个未读过的已有文件
- 文件：`tests/e2e/settings/84-preference-package.spec.js`。
- 事实：本次对它整份写入，工具回执是“已更新”（同批其余四个文件是“已创建”），即该路径原先有内容。写入前我没有读它。
- 影响：原内容已被新内容替换；原有用例是否比现稿多覆盖了什么，**未知**。
- 本次无法找回：`git log/status` 与 Glob、Grep 均 `uv_spawn`。
- 找回办法（须由有进程能力的一方做，先把现稿另存）：
  1. `git status --short tests/e2e/settings`。若显示 `M`，用 `git show HEAD:tests/e2e/settings/84-preference-package.spec.js` 取已提交版。
  2. 若显示 `??`（从未入库），看写原稿那次会话的记录，或本会话的文件检查点（`/rewind`；它也会一并回退本次其他写入）。
- 取回后应逐条对照，把现稿没覆盖的断言并回去。

## 1. 需求与现状核对
| seq | 规则 | 后端 | 界面现状（读代码） |
|---|---|---|---|
| 84 | G-CAND-90：独立导出／导入非敏感偏好；导入前验证；未知或冲突不静默覆盖 | 已有：`src/server/settings/preference-package.js`、`settings/routes.js:25-40`（GET 导出、POST preview、POST apply）；`http/routes.js:167` 已装配；`tests/integration/settings/84-preference-package.test.mjs`（本次未运行） | 读过的设置面（抽屉、扩展层、数据管理页）没有偏好包入口。全仓检索未能执行 |
| 502 | G-CAND-523：设置→数据管理单一入口，页内按备份管理、导入与恢复、备份检查、备份比较分区；进入只打开页面 | B07 既有 | 已有：抽屉 `data-management-toggle` → 数据标签 → `DataSection.vue` → `DataManagementPage.vue`（Backup／Import／Check／Diff／Migration） |

`[选择]` 偏好包放在设置抽屉内独立分组，位于“扩展设置”组之前（seq 535 要求该组最后）。理由：偏好包与管理数据备份是两回事，不混进 502 的四分区。替代：数据管理页内加第五个分区。

待审核席或主控判：
- 502：现有标题是“管理数据备份”“导入”，恢复按钮在备份列表内，没有名为“导入与恢复”的分区。任务要求“保留”，本次只守现状，未把它写成红态。
- 84：`previewImport` 只返回 `conflicts` 与 `unsupported`。本机未设置过的项会在应用时直接写入，但预览无法逐项列出。要列出须改后端，超出本次范围，未写断言。

## 2. 用例清单（seq → 用例名）
`tests/e2e/settings/84-preference-package.spec.js`（预期红：没有 `preference-package` 分组）
1. 84 唯一偏好包分组在扩展设置组之前，打开零写入
2. 84 导出下载只含可迁移偏好与来源排序
3. 84 选文件只做预览：列出冲突与不支持项，冲突默认不选，库不变
4. 84 取消与关闭抽屉都丢弃预览，不写入
5. 84 应用只覆盖明确勾选的冲突，如实报告保留项
6. 84 不可识别、版本不兼容、非 JSON 与非法值都不能应用，新选文件替换旧预览
7. 84 应用失败保留预览与勾选，不报成功

`tests/e2e/settings/84-preference-refresh.spec.js`（预期红：同上）
1. 84 应用后主题、抽屉字段、键位、图库与已打开过的来源优先级就地刷新
2. 84 刷新只触及已应用项：未保存的抽屉字段与来源优先级草稿保留（含 G536 草稿保护）

`tests/unit/web/84-preference-refresh.test.mjs`（预期红：`ERR_MODULE_NOT_FOUND`）
1. 84 每个已应用项只刷新它自己的消费面
2. 84 同一消费面合并刷新一次，无应用项不刷新

`tests/e2e/settings/502-data-management-entry.spec.js`
1. 502 设置内单一数据管理入口、四业务分区、打开零写入：**预期绿**，是保留性守卫，不是红态。

夹具 `tests/e2e/settings/_preference-fixture.js`：临时真库＋真实 `createSettingsRoutes`，页面 `/api/settings/**` 转发过去；账号读面桩为空。502 用 `page.route` 桩备份列表、库状态、导入状态。无凭据、无外网。

用例固定的界面契约：
- 分组 `data-testid="preference-package"`，与“扩展设置”组同父级；按钮“导出偏好设置”；文件框标签“偏好设置包文件”，选中即预览。
- 预览区 `data-testid="preference-preview"`；冲突项为默认不选的复选框；按钮“应用所选”“取消”；取消后清空文件框。
- 复选框名（用例用到的）：“主题”“瀑布流列数”；其余项名称由实现给出，须为中文可读名。
- 不支持项显示其键名；结果 `role=status` 含“已应用 N 项”，有保留时含“保留本机 M 项”；错误 `role=alert`。

未覆盖：同一显示偏好组内“只应用一项时，其他显示字段的未保存草稿”是否保留；键位草稿保留。

## 3. 必要组件、调用方、路径与范围
| 路径 | 动作 | 调用方 | 内容 |
|---|---|---|---|
| `src/web/shell/PreferencePackagePanel.vue` | 新建 | `SettingsDrawer.vue` | 导出下载、选文件、预览、勾选、应用、取消；应用后上抛 `applied` 项 |
| `src/web/shell/preference-refresh.js` | 新建 | `SettingsDrawer.vue`；单元用例直接 import | `refreshAppliedPreferences(applied, effects)`：项→消费面的唯一映射，无状态 |
| `src/web/shell/SettingsDrawer.vue` | 改 | `TopBar.vue` | 挂载面板；注入 effects；只重读已应用项的本地字段 |
| `src/web/shell/store.js` | 改 | 上下两个消费方 | strict、sourcePriorities 两个无值重读信号（现无通道） |
| `src/web/waterfall/WaterfallPage.vue` | 改 | `App.vue` | 收到信号重读 `waterfall_strict`（现只在 `init` 读）并刷新视图 |
| `src/web/shell/settings-extension/SourcePrioritySection.vue` | 改 | `ExtensionOverlay.vue` | 收到信号重读 `saved`；有未保存草稿时不替换 `draft` |

effects 键：`theme`（`applyTheme(await loadTheme())`）、`hotkeys`（`loadBindings`）、`columns`（`bumpColumnsRevision`）、`displayPrefs`（`bumpDisplayPrefsRevision`）、`hdCache`（抽屉重读）、`blacklist`（`bumpBlacklistRevision`）、`strict`、`sourcePriorities`。

直接引用：只有纯模块 `preference-refresh.js` 能被 Node 用例直接 import；`.vue` 组件经构建产物由 e2e 行为覆盖。

范围提醒：
- `store.js`、`WaterfallPage.vue` 行数多（约 444／397 行），字节数本次没量到。改前先量 20000 B 上限，超限按功能边界拆分。
- 后端无需改动。
- seq 86、1079、1105 与挂账的 `platform/refresh.js:101` 不在本次 SEQ 内。

## 4. 红态命令与实测／uv_spawn
实测：

| 调用 | 输出 |
|---|---|
| PowerShell `node --test tests/unit/web/84-preference-refresh.test.mjs` | `EUNKNOWN: unknown error, uv_spawn` |
| Git Bash 同一命令 | `EUNKNOWN: unknown error, uv_spawn` |
| PowerShell `node --version`、`git log/status`；Glob；Grep | 同样 `uv_spawn`（本会话只有文件读写可用） |

待执行（仓库根目录）：
```powershell
node --test tests/unit/web/84-preference-refresh.test.mjs
npm.cmd run build
npx playwright test tests/e2e/settings/84-preference-package.spec.js tests/e2e/settings/84-preference-refresh.spec.js tests/e2e/settings/502-data-management-entry.spec.js
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```
预期：单元文件整体加载失败（2 条都跑不起来）；e2e 的 84 共 9 红、502 的 1 条绿。红因应为缺分组／缺模块；若因夹具报错而红，须先修夹具。
`npm test` 脚本的单元通配只含 `*.test.js`，本单元用例是 `.mjs`，用上面的直接命令或裸 `node --test`。

## 5. 最高要求 2–5 逐条表态
- **功能完整（1）**：**未成立**。没有可运行证据，实现未做，原 84 e2e 稿的覆盖情况未知。
- **2 模块化**：用例只经页面行为、公开路由工厂和一个导出函数验证，不读写组件内部字段。建议的刷新映射是无状态纯函数，不新增 `extends` 和状态持有者。新测试文件按行数估计远小于 20000 B，未实测。
- **3 禁止补丁套补丁**：偏好包规则仍只在后端一处；夹具复用真实路由与 `validatePrefValue`，不另写判法。覆盖旧用例文件的问题见 §0。
- **4 不给不存在的东西加判定**：失败用例只覆盖后端实有的拒绝（格式、版本、非法值）、非 JSON 文件和请求失败。建议组件都有明确调用方。
- **5 修改空间**：项到消费面的映射收在一处。代价是用例固定了 §2 的界面文案与 test id，改文案要同步改用例。

## 6. 交接
1. 先按 §0 取回并合并原 84 e2e 稿。
2. 跑 §4 命令，补实测红态；跑通前本报告不能作为红态证据。
3. 主控确认 §1 的 `[选择]` 与两个待判点，再按 §3 路径派实现单。
