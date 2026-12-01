# B10 M3 设置剩余阻断与新增门禁红整改报告（r2）

执行席：Sonnet 5.5。日期：2026-11-28。授权：`settings-remediation-declaration.md`、`ui-change-declaration.md` 与本单 MUTATE。未提交，未接生产，未用真实凭据，未改历史基线缺陷。

**状态：代码与用例已写盘，一条都没运行。** Node、Chrome、构建、搜索、体积与校验器全部 `uv_spawn`（§7）。F01／F04／F06 与四条门禁红**均未验证闭合**。

## 1. 范围与锁定问题池
问题池 F01–F06（`review/B10-m3-settings-r1.md`）。本单处理 F01、F04、F06 和四条候选新增门禁红；F02／F03／F05 只做联动核对。

## 2. F01 偏好包验证与消费契约
| 项 | 原写入端接受 | 现接受 | 依据（真实消费端） |
|---|---|---|---|
| 键位 | 任意动作子集、任意字母数字记号 | 默认动作全集、无多余动作、记号合法、同作用域不重键 | `hotkeys.js` 缺项即整表回默认 |
| 主题 | 任意非空串 | `light`／`dark` | `theme-state.js` |
| 严格值 | 任意非空串 | `strict`／`lenient` | `ViewFilterControl.vue` 只发这两个 |
| 列数 | 任意非负整数 | 抽屉档位表 | 抽屉列数下拉 |

实现：
- 新增 `src/shared/hotkey-bindings.js`：默认表、记号规范化、整表判定。界面与服务端共用。
- `src/shared/display-prefs.js`：加 `THEME_VALUES`、`STRICT_MODE`、`COLUMN_VALUES`。
- `ui-pref-catalog.js`、`hotkeys.js`、`theme-state.js`、`ViewFilterControl.vue`、`SettingsDrawer.vue` 改用上述定义。
- 键位按规范记号落库，动作次序保持原样，所以落库值等于界面生效值。

`[选择]` 严格值锁定为 `strict`／`lenient`。键表原注释称枚举待证（§18-1）；本次只锁“可写的值”，到过滤谓词的映射仍未预置。替代：维持任意非空串，但偏好包会写入界面认不出的模式。请主控确认。

已有兼容行为：
- 读出不改写已存值，没有迁移。`GET /api/ui-prefs` 行为不变。
- 旧库若存有不合新规则的值（只可能来自直接调接口）：界面照旧处理（键位回默认、主题回亮色）；导出会带上它，目标端会**整包拒绝**。

核对过但未改：黑名单数组仍原样接受（不去重去空）；缓存上限仍接受任意正整数；显示偏好原本就按取值域校验。

删除的公开面：`validateBinding` 不再导出（抽走后模块内无使用者，读过的消费方与用例都不导入）。**无法全仓检索，须以构建与全量测试确认。**

反例：
- `tests/integration/settings/84-preference-consumer-contract.test.mjs`（2 条）
- `84-preference-package.spec.js`：`84 不完整键位表不可应用，已生效的自定义键位与库值不动`

## 3. F04 预览只读
- `priority.js`：校验抽成只读 `checkAll`，`reorderAll` 调用它。
- `preference-package.js`：预览改调 `checkAll`，删除第二个解析器与试写回滚。
- 应用时 `checkAll` 会执行两次：生成写入计划一次，`reorderAll` 写入前自守一次。判定实现只有一处。若审核认为仍属重复校验，请给口径；去掉后者需要暴露不校验的写方法，我不建议。
- 反例：`tests/integration/settings/84-preference-preview-readonly.test.mjs`（`PRAGMA query_only` 下预览，并核 `total_changes`）。

## 4. F06 职责分离
- 新增 `src/web/settings/BackupRestoreList.vue`：恢复列表、`/api/backup/restore`、反馈。
- `ImportPanel.vue`：只剩合并导入。
- `DataManagementPage.vue`：用一个 `section`（标题“导入与恢复”）组合两者，新增 `.dm__group` 保持原间距。
- test id、接口、反馈文案不变。
- 反例：`tests/unit/web/502-restore-separation.test.mjs`（2 条，源码结构断言）；行为沿用两份 502 e2e。

## 5. 四条新增门禁红
| 红 | 处理 | 业务目的是否保留 |
|---|---|---|
| `31-diagnostic-package` | 偏好包方法改名 `exportPreferences`（含 `routes.js` 与域用例两处调用） | 用例未改 |
| `37-no-portable-autostart` | `PORTABLE_KEYS` → `TRANSFERABLE_KEYS` | 用例未改 |
| `m7-negatives` 820(1) | 出口清单登记 `/api/settings/preference-package`，注明触发方式 | 清单仍封闭 |
| `688-refresh-body` | 拥有者改为 `rebuildFromTop`，并新增两条断言：手动切换与导入信号都经它 | 仍断言两个回顶入口、一个保位入口 |

## 6. 同类消费方与 F02／F03／F05 联动
读代码核对（非实测）：
- `main.js` 的 `loadTheme`／`initBindings` 接口不变。
- `WaterfallPage` 写锚点与严格值、`TopBar` 写主题、抽屉写列数与键位，发出的值都在新取值域内。
- 抽屉读到旧的档位外列数时下拉显示为空，原样点保存会报“列数保存失败”。
- F03：`reloadHotkeys` 比较的两侧都是规范记号，草稿保留逻辑不变。
- e2e 夹具与既有 84 用例写入的值均在新取值域内。已读 `prefs-restart`（648／697）、`hotkeys`、`theme-state` 用例，按读代码相容。
- **未能全仓检索**其他写这四类偏好的用例；收紧后可能有红，须全量跑。
- 残留（上单已报，未改）：键位应用后若重读失败，再保存键位会盖回导入值。建议 `WARNING`。

账目行号漂移（`fill.json` 不在本单）：`ImportPanel.vue:16` 一类指针上移约 1 行；指向 `hotkeys.js`、`ui-pref-catalog.js`、`priority.js`、`prefs` 旧位置的行号需复核。

## 7. 命令、实测／uv_spawn
| 调用 | 实际输出 |
|---|---|
| `node --version; git status --short` | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test tests/integration/settings …502… 688 m7` | 同上 |
| Glob `tests/**/*.test.{js,mjs}`、Grep `src`／`tests` | 同上 |

**没有 Chrome、Node、构建或门禁实测。** 新反例的“改前红”是读代码推断，r1 审核的探针是唯一实测复现。

待执行（按序）：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
npm.cmd run build
node --test tests/integration/settings tests/unit/web tests/unit/platform/m7-negatives.test.js tests/integration/waterfall
npx playwright test
node --test --test-concurrency=2
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
node tools/export-contract.mjs
```

## 8. 最高要求 2–5
- **1 功能完整（附记）**：未成立，无可运行证据。
- **2 模块化：待验证。**
  - 依赖接口：`shared` 两个纯模块只被上层导入，不反向依赖；预览经 `priority.checkAll` 公开方法。
  - 单一职责：键位规则、取值域、恢复、合并导入各自一处。
  - 组合优于继承：无 `extends`。
  - 状态纪律：无新增模块级可变状态；`hotkeys.js` 的 `current` 为存量。
  - 20 KB：**未量**。本单 `SettingsDrawer.vue`、`hotkeys.js`、`ImportPanel.vue` 变小；`WaterfallPage.vue` 本单未动。
- **3 禁止补丁套补丁：按读代码成立。** 旧键位正则与旧校验直接删除；试写回滚删除；恢复实现整体搬移，旧处不留。
- **4 不给不存在的东西加判定：按读代码成立，两点请核。** `checkAll` 两次执行（§3）；`validateBinding` 删除导出未经全仓检索。
- **5 修改空间：基本成立。** 取值域与键位规则各改一处即两端生效。新增可迁移偏好仍须在服务端键表和 `preference-refresh.js` 各登记一次。

## 9. 欠账与交接
1. 按 §7 执行并回填实测；跑通前不应复审判闭合，也不应改 `fill.json`。
2. 主控确认 §2 的 `[选择]`。
3. `84-preference-package.spec.js` 早先被覆盖的原稿仍无可比版本。
