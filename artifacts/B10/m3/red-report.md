B10_M3_RED: BLOCKED

# B10 M3 测试先行报告（seq 84、86、502、1079、1105）

## 0. 阻塞与基线

**阻塞：本会话无法启动任何进程，所有用例一次都没有运行。** 红态、绿态均无实测；下文「预期」只是读源码的推断，不能当证据。

| 尝试 | 实际输出 |
|---|---|
| PowerShell `Get-Location`、Bash `pwd`、`node --version` | `EUNKNOWN: unknown error, uv_spawn` |
| Glob、Grep、Monitor `node --version` | 同上 |
| 收尾前 `node --test tests/unit/web/502-single-data-entry.test.mjs` | 同上 |

只有文件读写可用。因此还未做：用例运行、`node --test` 全量、单文件体积检查、四条校验器、`tools/export-contract.mjs` 快照、`git status`。

基线：`.git/refs/heads/main`＝`797ed3bc…bd04`，与派单 797ed3b 一致。`FILE=1192 BYTES=84724 SHA=7865fc04…fed7` **未核验**（算不了哈希）。

解除阻塞后依次执行：

```
node --test tests/integration/settings/84-preference-package.test.mjs tests/integration/settings/86-no-reset-all.test.mjs tests/unit/web/502-single-data-entry.test.mjs tests/integration/settings/1079-keep-and-forbidden.test.mjs tests/unit/web/1105-exit-confirm.test.mjs tests/integration/lifecycle/1105-exit.test.mjs
npm run build
npx playwright test tests/e2e/settings/84-preference-package.spec.js tests/e2e/settings/502-data-management-sections.spec.js
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```

（`npm run build` 写 `dist/`，超出本单 MUTATE 范围，本单未执行。）

原文依据：`artifacts/B10/rule-table.md:13,14,15,29,30`（逐字原文列）。未另行打开 02 原件复核。

## seq 84

用例：
- `tests/integration/settings/84-preference-package.test.mjs`（6 条：往返、敏感排除、版本不兼容、整包拒绝、冲突与明确应用、未知项）
- `tests/e2e/settings/84-preference-package.spec.js`（抽屉入口）

实测：未运行。
预期：红。`src/server/settings/preference-package.js` 不存在（读取返回 File does not exist），集成文件会整体以 `ERR_MODULE_NOT_FOUND` 失败，6 条断言体在模块建成前从未执行过；e2e 红，`SettingsDrawer.vue` 无这两个按钮。

[选择]（待主控裁定）：

| 选择 | 理由 | 替代 |
|---|---|---|
| 模块 `settings/preference-package.js`，`createPreferencePackage({db,prefs,priority})` 暴露 `exportPackage/previewImport/applyImport(pkg,{overwrite})` | 归 settings 域；`db` 供跨两表原子写 | 并入 `platform/` |
| 包形状 `format`、`formatVersion`、`preferences`、`sourcePriorities`；预览返回 `conflicts`、`unsupported` 两组键名 | 原文要求格式识别、冲突不静默覆盖 | 分项对象带原因 |
| 冲突＝目标端已有且不同的值；来源排序整体记作 `sourcePriorities` | 未设置过的项没有可覆盖的用户值 | 与默认值不同即冲突 |
| 未知项跳过并列出；非法值或非法排序整包拒绝 | 不静默写、不留半套 | 逐项跳过非法值 |
| 可迁移项含缓存上限、快捷键、来源排序、六项显示偏好 | 前三项为原文举例；六项依 `ui-pref-catalog.js:162` 既有注释 | 另含主题、列数 |
| 入口在设置抽屉，按钮「导出偏好设置」「导入偏好设置」 | 原文要求独立导出导入 | 放扩展设置页 |

后续最小路径与归属（B10，settings 域）：
1. 可迁移键清单由 `platform/ui-pref-catalog.js` 导出，不另列第二份。
2. 新建 `settings/preference-package.js`；值校验用 `validatePrefValue`，排序用 `priority.reorderAll`（`withTransaction` 支持嵌套）。
3. 端点接 `settings/routes.js`，在 `http/routes.js` 装配时传入**同一个** `priority` 实例，否则名称序重算（515）丢失。
4. 前端另建分区组件挂进 `SettingsDrawer.vue`，位置须在「扩展设置」组之前（535）；导入后重读快捷键与显示偏好。

**本单未覆盖**：偏好包 HTTP 端点、导出下载、选文件后「预览→明确应用」的界面链路没有红态用例（端点名未定，且 `tests/e2e/fixtures/waterfall-env.js` 未装配 settings 路由）。实现前须补。两端来源集合不同时的处理也未定、未测。「新增图源启用开关」现无该设置，未写用例。

## seq 86

用例：`tests/integration/settings/86-no-reset-all.test.mjs`（逐项更改保留；无重置端点；界面源码无一键恢复默认文案）。
实测：未运行。预期：3 条绿（既有行为与禁项）。「恢复默认目录」是单项备份目录操作，不属禁项。
后续：无需实现。归属 B10；G90 保留部分由 seq 84 用例承担。

## seq 502

用例：
- `tests/unit/web/502-single-data-entry.test.mjs`（顶栏仍七项；`DataManagementPage` 唯一挂载方）
- `tests/e2e/settings/502-data-management-sections.spec.js`（打开零写请求；四分区命名与恢复动作归属）

实测：未运行。
预期：unit 2 条绿，e2e 第 1 条绿，第 2 条红——`ImportPanel.vue:3` 标题为「导入」，「恢复此备份」位于 `BackupPanel.vue:61`。

[选择]：只硬性要求「导入与恢复」这一名称并要求恢复动作在该区内；其余三区接受现有同义标题。理由：现状缺的是恢复归区。替代：四区标题逐字改为原文名称；或认定现布局已满足并删此条。

后续最小路径（B10，web/settings）：`ImportPanel.vue` 改标题，把恢复动作从 `BackupPanel.vue` 移入（`items` 已传入；保留 `backup-restore-btn`）。移动前须检索 B07 既有 e2e 对该按钮所在分区的依赖（本会话无法检索）。

## seq 1079

用例：`tests/integration/settings/1079-keep-and-forbidden.test.mjs`（侧栏多选；瀑布流无多选；界面与后端无壁纸复制、图片导入同步、版本检查入口）。
实测：未运行。预期：4 条绿。后两条是全目录文本扫描，未跑过，可能有误命中。
归属 B10 汇总行：G90→84 用例，G92→86 用例，G91、G93、禁扩项→本文件。「左右侧栏」中仅验了左侧画师栏；右侧栏是否应有多选未核实。

## seq 1105

用例：
- `tests/unit/web/1105-exit-confirm.test.mjs`（确认前零请求；成功后推送会话关闭且不重连）
- `tests/integration/lifecycle/1105-exit.test.mjs`（4 条：真实子进程退出且不复活；关闭受控浏览器；启动中退出；组合根接线）

实测：未运行。
预期：unit 绿；子进程用例绿；后 3 条红——`platform/accounts/login.js:328` 导出面无 `shutdown`，`http/routes.js:178-181` 的 `onExit` 只停每日备份与导入。

现状说明：`process.exit(0)` 时 puppeteer 自带的进程钩子（`node_modules/@puppeteer/browsers/lib/launch.js:186`）会处理浏览器子进程。所以缺口是「报告退出完成前由本应用安全关闭」，不能据此断言会遗留孤儿浏览器。

[选择]：登录域增 `shutdown()`。替代：复用 `cancelFlow` 逐平台调用（不等待关闭完成，也管不到启动中的浏览器）。接线用例是源码断言，弱于行为用例。

后续最小路径（B10；端点沿用 B05 seq 109）：`login.js` 增 `shutdown()`（清轮询、等待启动中的浏览器、关闭并置流程 failed）；`http/routes.js` 的 `onExit` 等待它。

**本单未覆盖**：无法全仓检索 `spawn`／`Worker`，**受管进程清单未盘点**，可能还有其他自建附属进程；真实 Chrome 未验；开发脚本 `npm run dev` 的 `--watch` 进程不在用例范围。

## 最高要求 2—5 自证

（均为人工自查，未经机检或运行。）

- **2 模块化**：只新增测试与本报告，用例经导出面 import，无 `extends`、无新增状态持有者；例外是若干源码文本扫描和 1105 接线断言。20 KB：新文件按 seq 拆分，目测远小于上限，**未机检**。
- **3 无补丁套补丁**：未改源码、夹具、既有用例，无覆写或兼容层；复用 `createWaterfallEnv`、`_extension-fixture`、`listenFree`。
- **4 不给不存在的东西加判定**：86、1079、502 的缺席断言对应原文明列禁项。待建接口（偏好包、`shutdown`）是本批规则的调用面，已标 [选择]；未为「启用开关」造用例。
- **5 修改空间**：G90／G92 不在 1079 重复断言；84 往返比较存储值而非钉死表示。代价：包形状与按钮名被用例钉住，裁定改动时须同步改用例。

功能完整：**不成立**——无运行证据，且 84、1105 有上列未覆盖项。未改源码、台账、冻结原件、需求原件；未提交；未扩到 B11；B02 refresh 遗留未处理。
