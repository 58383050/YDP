# B10 M3 设置草稿与生命周期整改报告 r1（F02／F03／F05）

执行席：Sonnet 5.5。日期：2026-11-28。依据：`artifacts/B10/review/B10-m3-settings-r1.md`、`REVIEW.md` §4。未提交，未接生产，未用真实凭据。

**状态：代码与用例已写盘，一条都没运行（`uv_spawn`）。F02／F03／F05 未验证闭合。** F01、F04、F06 与四条门禁红未改，只在 §6 列范围。

## 1. 范围与锁定问题池
问题池 F01–F06。本次改 F02（来源排序草稿覆盖）、F03（键位草稿丢弃）、F05（读框架私有字段）。
改动文件：
- `src/web/shell/PreferencePackagePanel.vue`
- `src/web/shell/SettingsDrawer.vue`
- `src/web/shell/settings-extension/SourcePrioritySection.vue`
- `tests/e2e/settings/84-preference-refresh.spec.js`

## 2. F02
根因：重读时只要任一组有草稿，就保留整套旧 `draft`、替换整套 `saved`，保存又提交整套。

改法（`SourcePrioritySection.vue` 的 `load`／`save`）：
- 按组判断是否改过（复用 `hasPriorityChanges`）。改过的组留草稿，其余组跟随新的已保存值。
- 同类：导入后重读**失败**时，`saved` 仍是旧值，保存会用旧值覆盖导入组。新增组件局部状态 `behind`：保存前先重读，读不到就不提交。

用例：
- `84 导入后保存单组草稿，未编辑组保持导入值`（对应审核探针）
- `84 导入后重读来源排序失败时，保存先重读，不用旧值覆盖导入组`

## 3. F03
根因：键位应用后 `this.draft = getBindings()` 整表覆盖。

改法（`SettingsDrawer.vue`）：抽屉内一条取舍规则 `keepEdit`，改过且未保存的值保留，其余换成新的已保存值。同类控件一并套用：

| 控件 | 原行为 |
|---|---|
| 键位（逐动作） | 整表覆盖 |
| 显示偏好（逐字段） | 已保存值变了就丢草稿 |
| 瀑布流列数 | 重读即覆盖；读取失败还会清成“自动” |
| 高清缓存上限 | 重读即覆盖 |

用例：
- `84 导入一条键位变化保留另一条未保存草稿，保存后两者都在`
- `84 导入项正好有未保存草稿时保留草稿，同批无草稿项照常刷新`（缓存上限、预加载张数）

取舍口径（请审核确认）：**导入覆盖的正是用户编辑中的那一项时，也保留草稿**，已保存值是导入值，用户再点保存才覆盖它。与 G536 对来源草稿的处理一致。

未覆盖：列数草稿没有专门用例。

## 4. F05
`PreferencePackagePanel.vue` 的 `apply` 不再读 `this._isDestroyed`，改用组件自有的 `generation`（公开钩子 `beforeDestroy` 递增）。应用在途时换文件与取消都禁用，所以它只会因销毁而变化。
用例：`84 应用在途关闭抽屉，已写入项仍然生效`。这是行为守卫，改前改后预期都过；私有字段依赖本身靠读代码核对。

## 5. 同类排查
- 私有框架字段：本批改动文件内已无。`WaterfallPage.vue` 的存量读法按审核口径不动。
- 整块覆盖草稿或整块旧值回写：见 §2、§3。显示偏好保存只写与已保存值不同的字段，重读失败也不会回写旧值。
- **残留（未改，建议记 WARNING）**：键位应用后若重读失败，`hotkeys.js` 内的生效表仍旧，而保存键位是整表写入，会盖回导入值。修法在 `hotkeys.js`，不在授权内。需要“应用成功后紧接着本地读取失败”才触发。
- 全仓检索未能执行（Grep 同样 `uv_spawn`），同类排查只覆盖读过的直接消费方。

### 顺带的结构调整（预防超 20 KB）
本轮改动使 `SettingsDrawer.vue` 增长，我按约 470 行估算为 19–20 KB 附近（**估计，未量**）。因此按功能边界预拆：应用后各消费面的刷新编排移入 `PreferencePackagePanel.vue`（`refresh`）；抽屉只经 prop `reread` 提供自有四类字段的重读函数。prop `onApplied` 随之取消。r2 复审请把这一处计入 diff。

## 6. F01／F04／F06 与四条门禁红所需最小范围
以下均**未改**。行号取自审核记录与本次读到的源码。

### F01 偏好包兼容判断与消费契约分叉
| 路径 | 归属／职责 | 真实调用方 |
|---|---|---|
| `src/shared/hotkey-bindings.js`（新） | 键位合法性唯一实现：默认表、记号规范化、整表完整性与同作用域冲突 | `web/shell/hotkeys.js`、`server/platform/ui-pref-catalog.js` |
| `src/web/shell/hotkeys.js` | 键位生效值持有；改为调用上者 | `main.js`、`SettingsDrawer.vue`、列表与预览按键面 |
| `src/server/platform/ui-pref-catalog.js` | 偏好键值校验：键位整表、主题、严格值、列数档位 | `/api/ui-prefs` PUT、偏好包 |
| `src/shared/display-prefs.js` | 取值域唯一表示（加主题、严格值、列数档位） | 键表与下列三个界面 |
| `src/web/shell/theme-state.js`、`src/web/waterfall/ViewFilterControl.vue`、`SettingsDrawer.vue` | 改用上述取值域 | `main.js`／`TopBar`、`WaterfallPage`、`TopBar` |
| `tests/integration/settings/84-preference-consumer-contract.test.mjs`（新） | 非法包不破坏已有效偏好；刷新值等于落库值 | — |

派单前须先定两点：
- 严格值是否就锁定 `strict`／`lenient`。键表注释写明枚举待来源证据（§18-1）。
- 收紧 PUT 校验会影响用其他值写偏好的既有用例，须先全仓检索。`DEFAULT_BINDINGS` 若迁移，`1079`、`84` 等用例的 import 路径也要列入范围（不建议留转出口兼容层）。

### F04 预览走试写回滚
| 路径 | 归属／职责 | 真实调用方 |
|---|---|---|
| `src/server/platform/priority.js` | 把 `reorderAll` 内的校验抽成只读方法（约 :98-111） | `reorderAll`、偏好包 |
| `src/server/settings/preference-package.js` | `acceptableOrders` 改调只读方法，删第二个解析器与回滚 | `settings/routes.js` |
| `tests/integration/settings/84-preference-preview-readonly.test.mjs`（新） | `PRAGMA query_only` 下预览成功 | — |

### F06 `ImportPanel` 承载两套业务
| 路径 | 归属／职责 | 真实调用方 |
|---|---|---|
| `src/web/settings/BackupRestoreList.vue`（新） | 整库恢复：候选列表、请求、反馈 | `DataManagementPage.vue` |
| `src/web/settings/ImportPanel.vue` | 只留合并导入，去掉恢复与分区标题 | 同上 |
| `src/web/settings/DataManagementPage.vue` | 组合出唯一的“导入与恢复”分区 | `DataSection.vue` |

502 两份用例的断言应可原样保留。`fill.json` 指向 `ImportPanel.vue` 的行号会漂移。

### 四条门禁红
| 红 | 最小路径 | 做法 |
|---|---|---|
| `31-diagnostic-package` | `server/settings/preference-package.js`、`server/settings/routes.js`、`tests/integration/settings/84-preference-package.test.mjs`（:47、:73） | 方法 `exportPackage` 改名 `exportPreferences`。不建议放宽扫描正则 |
| `37-no-portable-autostart` | `server/settings/preference-package.js` | `PORTABLE_KEYS` 改名 `TRANSFERABLE_KEYS` |
| `m7-negatives` 820(1) | `tests/unit/platform/m7-negatives.test.js` | 出口清单登记 `/api/settings/preference-package`，注明仅用户点击或选文件触发 |
| `688-refresh-body` | `tests/unit/web/688-refresh-body.test.js`（:49-58） | 拥有者改为 `applySimilarityCompletion`／`rebuildFromTop`，并断言手动与导入两个入口都经后者 |

`688` 虽在本单 `tests/unit/web/**` 内，派单要求门禁红只列范围，故未改。

## 7. 命令与实测／uv_spawn
| 调用 | 实际输出 |
|---|---|
| `node --version; git status --short` | `EUNKNOWN: unknown error, uv_spawn` |
| `npm.cmd run build` | 同上 |
| Grep `src`、`tests` | 同上 |

没有任何红态或绿态实测。新用例的“改前红”是读代码推断；审核记录里的探针是 F02、F03 唯一的实测复现。

待执行：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
npm.cmd run build
npx playwright test tests/e2e/settings
node --test --test-concurrency=2
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
```
预期全量 Node 仍有审核记录的四条候选红与基线红。

## 8. 最高要求 2–5 自证
- **1 功能完整（附记）**：未成立。无运行证据，F01、F04、F06 未改。
- **2 模块化：待验证。**
  - 依赖接口：面板只经 `store.js`、`theme-state.js`、`preference-refresh.js` 的导出和 prop `reread` 交互，不读他人内部字段，已去掉框架私有字段。
  - 单一职责：全局消费面刷新随偏好包移走即一起失效；抽屉只管自有字段。`ImportPanel` 问题仍在（F06）。
  - 组合优于继承：无 `extends`。
  - 状态纪律：新增 `behind`、`columnsSaved`、`hdCacheSaved` 都是组件实例状态；`keepEdit` 是纯函数。
  - 20 KB：**未量**。`SettingsDrawer.vue` 须最先量。
- **3 禁止补丁套补丁：按读代码成立，有一处说明。** 旧的整块覆盖与整块保留直接替换，未叠加兼容层。“保留改过的值”在抽屉（`keepEdit`）与来源排序（按组比较数组）各有一处，数据形状不同；合并需要新的共享文件路径。
- **4 不给不存在的东西加判定：按读代码成立。** `behind` 守卫对应可达的重读失败，并有用例。未新增导出。
- **5 修改空间：基本成立。** 抽屉新增可导入字段时用 `keepEdit` 即可；代价是需要同时记录该字段的已保存值。
