# B10 M3 偏好界面及数据管理分区施工报告（seq 84、502）

执行席：Sonnet 5.5。日期：2026-11-28。授权：`artifacts/B10/m3/ui-change-declaration.md`。未提交，未接生产，未用真实凭据。

**状态：代码已写盘，未运行、未验证。** 构建、Node 用例、Chrome、体积检查、校验器全部起不来（`uv_spawn`，§4）。本报告不能作为功能完整或转绿证据。

## 1. 范围与现状
- 后端偏好包（导出／预览／应用）与恢复接口 `POST /api/backup/restore` 沿用，未改。
- 施工前：界面无偏好包入口；数据管理页没有“导入与恢复”分区，恢复按钮在备份列表里。
- `DataManagementPage.vue` 在授权内，但无需改动。
- `preference-refresh.js` 在本单 MUTATE 内，**不在** `ui-change-declaration.md` 的 MUTATE 行里，请主控核对授权登记。

## 2. 逐文件改动
| 文件 | 改动 |
|---|---|
| `src/web/shell/preference-refresh.js`（新） | 偏好项 → 界面名称与消费面，单一登记表；`preferenceLabel`、`refreshAppliedPreferences`，无可变状态 |
| `src/web/shell/PreferencePackagePanel.vue`（新） | 导出下载；选文件即预览；冲突默认不选；列出其余支持项与不支持项；应用／取消；失败保留预览；只认最后一次选择 |
| `src/web/shell/SettingsDrawer.vue` | 在“扩展设置”组前挂载面板；`onPreferencesApplied` 只重读已写入项；显示偏好重读只替换持久值变了的字段；抽屉构件样式用 `>>>` 供子组件复用，无新配色与间距 |
| `src/web/shell/store.js` | 两个无值信号：`strictRevision`、`sourcePriorityRevision` |
| `src/web/waterfall/WaterfallPage.vue` | 监听 `wf.strictRevision`；手动切换与导入共用 `rebuildFromTop` |
| `.../settings-extension/SourcePrioritySection.vue` | 导入后重读已保存排序；有草稿则保留草稿并提示 |
| `src/web/settings/ImportPanel.vue` | 标题改“导入与恢复”；新增恢复列表，接口、请求体、反馈文案照原 `BackupPanel` 搬来 |
| `src/web/settings/BackupPanel.vue` | 删除恢复按钮与 `restoreBackup`；备份、导出下载、目录、保留份数不变 |

**确认步骤**：原有恢复没有确认弹窗，是点击即登记、反馈“请重启后端”、重启时替换。本次原样保留，没有新增弹窗。派单中的“确认”若指另有弹窗，请指明依据。

**预览范围**：后端只回 `conflicts`、`unsupported`。界面用包内其余键列出“其余支持项”，并写明本机未设置的会直接写入、相同的保持不变；这两类不再细分。

## 3. seq → 实现位置与用例
| seq | 实现位置 | 用例（均未运行） |
|---|---|---|
| 84 | `PreferencePackagePanel.vue`、`preference-refresh.js`、`SettingsDrawer.vue` 的 `onPreferencesApplied`、`SourcePrioritySection.vue` 的 `load`、`WaterfallPage.vue` 的 `rebuildFromTop` | `tests/e2e/settings/84-preference-package.spec.js`（7）、`84-preference-refresh.spec.js`（2）、`tests/unit/web/84-preference-refresh.test.mjs`（3） |
| 502 | `ImportPanel.vue` 恢复列表与 `restoreBackup`；`BackupPanel.vue` | `tests/e2e/settings/502-data-management-sections.spec.js`（2，既有分区用例）、`502-data-management-entry.spec.js`（2） |

本次用例改动：
- `502-data-management-entry`：原断言“恢复按钮在备份面板”与分区规则矛盾，已改为在“导入与恢复”分区；新增恢复成功／失败反馈用例。上一版 `ui-red.md` 称 502 只需保留、预期绿，**该判断错误**，以分区用例为准。
- 单元用例新增：服务端可迁移的每一项都有名称与消费面。
- `502-data-management-sections.spec.js` 未改。

## 4. 红绿、Chrome 与实际输出
| 调用 | 实际输出 |
|---|---|
| `node --test tests/unit/web/84-preference-refresh.test.mjs` | `EUNKNOWN: unknown error, uv_spawn` |
| `npm run build` | 同上 |
| `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 同上 |
| `node --version`、Glob、Grep | 同上 |

- **红态**：本席没有任何实跑红态。分区用例的红态以派单所述“已有 Chrome 红态”为准，本席未复现；按读代码，改前没有含“导入与恢复”的分区。
- **绿态**：无。**502 分区红态是否转绿未验证。** Chrome 未启动，没有截图。

待执行（仓库根目录，按序）：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node --test tests/unit/web/84-preference-refresh.test.mjs
npm.cmd run build
npx playwright test tests/e2e/settings tests/e2e/platform-accounts.spec.js
node --test
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
node tools/export-contract.mjs
```
（`export-contract.mjs` 的参数按项目既有用法补。）另须跑全量 Playwright：见 §5 的 B07 风险。

## 5. 影响面
- **瀑布流**：`rebuildFromTop` 是手动严格／宽松切换的现有两行抽出，行为应不变。导入同时改黑名单与严格值时会触发两次重建，依赖现有刷新通道“后者胜出”。
- **抽屉**：`loadDisplayPrefs` 改为合并重读，首次读取行为应不变。`.settings__*` 选择器优先级提高。
- **来源优先级**：`load` 在成功后会清空旧状态文字。
- **B07**：恢复按钮换了分区，反馈的 test id 由 `backup-message` 变为 `restore-message`；`backup-restore-btn` 保留。数据管理页现在同一备份名会在两个列表各出现一次。`tests/` 全仓无法检索，**可能有 B07 用例按旧位置定位，须全量跑**。已读过的 `517`、`29`、`70`、`770`、`789` 用例按读代码不受影响。
- **账目行号漂移**（`fill.json` 不在本单范围）：
  - B07 seq 53 的 `BackupPanel.vue:172` 上移 1 行；`:41`、`:53`、`ImportPanel.vue:16` 不变。
  - B10 中指向 `SettingsDrawer.vue:107`（534、535）、`SourcePrioritySection.vue:108/154`（515、516）、`WaterfallPage.vue:219`（532）的行号后移，须刷新。

## 6. 20 KB 与文件职责自测
**20 KB 未量到，门禁未过。**
- `WaterfallPage.vue`：**风险最高**。原约 397 行、中文注释多，本次净增约 150 字节（估计）；原大小未知，不能排除超限。
- `store.js`：B08 记录 17,275 B，之后 B10 有增量，本次约再增 450 B（估计）。
- `SettingsDrawer.vue`：本次增约 2 KB（估计）。
- 其余文件按行数远低于上限。
若超限，须按功能边界拆分；拆分需新路径授权。

职责（读代码自查，非审核结论）：
- `preference-refresh.js`：移走偏好包界面，名称与消费面两个输出一起失效。
- `PreferencePackagePanel.vue`：只做偏好包交互。
- `ImportPanel.vue`：**请审核席重点看**。它现在承载合并导入与整库恢复两个动作，理由是规则把二者定为一个分区，且授权没有新组件路径。若判定应拆，需新增 `RestoreList.vue` 一类路径。

## 7. 最高要求 2–5 逐项自证
**1 功能完整（附记）**：未成立，无可运行证据。

**2 模块化：待验证。**
- 依赖接口：新增依赖只经导出函数（`store.js`、`theme-state.js`、`hotkeys.js`、`preference-refresh.js`）和 prop `onApplied`，未读写别的组件内部字段。
- 单一职责：见 §6，`ImportPanel.vue` 存疑。
- 组合优于继承：无新增 `extends`。
- 状态纪律：全局信号只加在既有持有者 `store.js`；面板状态为组件局部；`preference-refresh.js` 只有冻结常量。归属快照未生成。
- 20 KB：**未验证**。

**3 禁止补丁套补丁：按读代码成立。** 恢复实现从 `BackupPanel` 移到 `ImportPanel`，旧处删除，没有两份；冲突与兼容判定只在服务端；严格值重建与手动切换共用一个方法。

**4 不给不存在的东西加判定：按读代码成立。** 新增导出均有调用方。守卫对应可达情形：清空文件选择、非 JSON、后到的旧预览、应用在途关闭抽屉、读取请求失败。

**5 修改空间：基本成立，有一处代价。** 新增可迁移偏好须在服务端键表之外，再在 `preference-refresh.js` 登记名称与消费面；单元用例会拦漏登。严格值现在由 `WaterfallPage.init` 与抽屉重读各读一次（列数偏好是同样的既有做法）。

## 8. 欠账与交接
1. 由有进程能力的一方按 §4 执行；先量体积。
2. 上一轮遗留未解：`84-preference-package.spec.js` 曾被我未读覆盖（见 `ui-red.md` §0），原内容仍未找回。
3. 未覆盖：键位草稿保留、同组显示偏好草稿保留的专门用例。
4. seq 86、1079、1105 与 `refresh.js:101` 不在本单。
5. 跑绿并审核后再回填 `fill.json`；现在不应记“已实现”。
