# B10 M3 F02／F03 熔断后提交边界核对

执行席：Sonnet 5.5。日期：2026-11-28。依据：`REVIEW.md` §4.1、`review/B10-m3-settings-r3.md`。本单只写本报告，未改源码与用例，未提交。

**结论**：根因在写入契约。客户端提交的内容里带着用户没改过的项，服务端无条件整份落库。推荐改为**只提交改过的单元，由服务端并入当前值**。须经主控批准并另开派单后施工。

## 1. 熔断依据与实测
F02、F03 连续三轮未闭合，按 §4.1 熔断。F04 已闭合，不动。

r3 审核实测（本席未复现），脚本 `review-r3-overlap.spec.js`，两条均复现：
- F02：保存前 GET 成功；PUT 带三组整份；导入先落库，PUT 后到，名称组退回旧值。
- F03：保存前读取成功；PUT 带整张键位表；导入先落库，PUT 后到，下一张退回 `ArrowRight`。

两例中没有读失败，没有迟到响应。我在 r3 报告里把“应用在途时保存”列为残留，它实际就是未闭合的根。r3 的“先读后写”在读与写之间仍有空档，任何客户端读取方案都有同样的空档。

## 2. 现状数据流
进程模型：单个 Node 进程，SQLite 同步访问。一个请求处理函数里没有 `await` 的读改写，不会被另一个请求插入。

### 2.1 写入口
| 数据 | 客户端 → 端点 | 服务端落点 | 写入单位 | 用户编辑单位 |
|---|---|---|---|---|
| 键位 | 抽屉 → `hotkeys.js` → `PUT /api/ui-prefs/waterfall_hotkeys` | `task-routes.js` → `prefs.set` | 整表 | 单个动作 |
| 来源排序 | `SourcePrioritySection` → `PUT /api/settings/source-priorities` | `priority.reorderAll` | 三组 | 单组 |
| 黑名单 | `BlacklistModal` → `PUT …/waterfall_blacklist` | 同上 `prefs.set` | 整份名单 | 单个词 |
| 列数、缓存上限 | 抽屉 → `PUT /api/ui-prefs/:key` | 同上 | 单值 | 单值（但未改也会发） |
| 显示偏好 | `display-prefs-api.js` | 同上 | 单值 | 单值（只发改过的） |
| 主题、严格值 | `TopBar`、`WaterfallPage` | 同上 | 单值 | 单值（点击即写） |
| 偏好包应用 | `POST …/preference-package/apply` | `applyImport`，一个事务 | 用户选中的整项 | — |

端点位置：`crawl/task-routes.js:52-69`、`settings/routes.js:20-24,36-40`。
事务：`preference-package.js:104-120`；`priority.js:116-126`；单值偏好是单条 upsert（`ui-prefs.js:10-16`）。

### 2.2 其他写者
备份导入只合并 `MANAGED_TABLES`（`backup/format.js:15-53`），不含 `ui_pref` 与 `source_priority`。整库恢复在重启时替换，不与运行中请求交错。`priority.registerNewSource` 会向三序队尾追加新来源。

## 3. 根因
- **写入单位大于编辑单位**（键位、来源排序、黑名单）：没改的部分跟着旧基线一起提交。
- **没改也发**（列数、缓存上限的“保存”按钮）：用户没动，旧值照样写。
- 服务端不知道哪些部分是用户真正改的。

导入端没有这个问题：`applyImport` 在事务内读当前值、算冲突、只写选中项。

## 4. 推荐边界：增量提交，服务端合并
**规则**：客户端只提交“草稿 ≠ 草稿基线”的单元。服务端在一个同步处理过程内读当前值、并入这些单元、整体校验、落库，返回合并后的全值。客户端以返回值为新基线。

| 数据 | 请求 | 服务端 |
|---|---|---|
| 键位 | `PATCH /api/ui-prefs/waterfall_hotkeys`，`{ changes: { 动作: 键位 } }` | 当前表（无记录或不可用＝默认表）＋改动 → 既有整表校验 |
| 黑名单增删 | `PATCH …/waterfall_blacklist`，`{ changes: { add: [], remove: [] } }` | 当前名单增删 → 既有校验 |
| 黑名单剪贴板导入 | 仍用 `PUT`（用户明确整份替换） | 不变 |
| 来源排序 | 仍用 `PUT`，请求体只含改过的组 | 路由把缺的组补成当前值 → `reorderAll` |
| 列数、缓存上限 | 值未改就不发请求 | 不变 |
| 显示偏好、主题、严格值、偏好包应用 | 不变 | 不变 |

实现约束：
- 来源排序的补缺放在 `settings/routes.js`，且只在请求体是普通对象时补。`null` 等仍原样交给 `reorderAll` 返回 400。`515-priority-transaction` 的两条用例因此无须改。`priority.js` 不动，F04 成果保持。
- 合并规则放 `ui-pref-catalog.js`（键值规则的既有权威），`task-routes.js` 只接线。
- 正确性不再依赖“读得新”。因此**删除** r3 加的：来源排序保存前 `load`、抽屉保存前 `reloadHotkeys`、`stale` 标志与保存前重读。不删就是两套保证叠在一起。
- **保留**“只认最新读取”，它管显示正确。保存成功后须作废更早发出的读取（来源排序目前缺这一步）。
- 保存返回后写草稿时，保存在途期间又改过的单元要保留。键位现在的 `this.draft = getBindings()` 会冲掉它。
- 黑名单：写入队列里还有后续编辑时，不用中间响应覆盖界面名单。

冲突语义：
- 双方改**不同**单元：两边都保住。
- 双方改**同一**单元：后提交者胜，不提示。两次都是用户的明确动作。
- 导入仍按“项”覆盖：选中“快捷键”就换整张表。先保存后应用时，只有被选中的项会被覆盖；预览后才出现的差异按冲突处理，未选中则保留本机。

## 5. 替代方案
| 方案 | 做法 | 代价 | 判断 |
|---|---|---|---|
| B 带基线的比较写入 | `PUT` 同时带旧值，服务端不符则 409 | 整项粒度会误报冲突；客户端要做换基线与重试界面 | 仅当要求同一单元冲突必须提示时用，且应细到单元 |
| B′ 版本号 | 表加版本列 | 需迁移，改动面更大 | 不建议 |
| C 应用在途锁住保存 | 全局忙标志禁用按钮 | 要覆盖抽屉、扩展层、黑名单、已销毁组件；对旧基线无效 | 是补丁，不建议 |
| D 客户端写入排队 | 所有写入串成一条链 | 跨组件耦合；排队中的请求仍带旧基线 | 单独使用不解决问题 |

## 6. 最小路径全集与归属
### 6.1 生产代码（7 个）
| 路径 | 改什么 | 归属的问题 | 调用方 |
|---|---|---|---|
| `src/server/platform/ui-pref-catalog.js` | 加合并规则（键位按动作、黑名单增删） | 偏好键值规则 | `task-routes.js`、偏好包 |
| `src/server/crawl/task-routes.js` | 加 `PATCH /api/ui-prefs/:key`，只接受有合并规则的键 | 偏好 HTTP 面 | 组合根、测试夹具 |
| `src/server/settings/routes.js` | 来源排序缺组补当前值 | 设置 HTTP 面 | 组合根、`_priority-server` |
| `src/web/shell/hotkeys.js` | `saveBindings` 只提交改动，以返回值更新生效表 | 键位生效值 | 抽屉 |
| `src/web/shell/SettingsDrawer.vue` | 算改动；删保存前重读与 `stale`；未改不发；在途编辑保留 | 抽屉草稿 | `TopBar` |
| `src/web/shell/settings-extension/SourcePrioritySection.vue` | 只发改过的组；删保存前读取；保存后作废旧读取 | 来源排序草稿 | `ExtensionOverlay` |
| `src/web/waterfall/BlacklistModal.vue` | 增删改发增量 | 黑名单编辑 | `TopBar` |

不改：`priority.js`、`preference-package.js`、`display-prefs-api.js`、`BackupPanel.vue`、数据库结构。

体积：`SettingsDrawer.vue` r3 审核实测 18,768 B。本方案删多于加，仍须施工后实测。

### 6.2 用例
| 路径 | 动作 |
|---|---|
| `tests/integration/settings/84-commit-boundary.test.mjs`（新） | 双向交错，经真实路由 |
| `tests/e2e/settings/84-preference-overlap.spec.js`（新） | 扣住请求的真实界面交错。另开文件是因为 `84-preference-refresh.spec.js` 已 15,882 B |
| `tests/e2e/settings/84-preference-refresh.spec.js` | 改三条按“读不到就不写”写的断言（键位、缓存上限、来源排序重读失败）；迟到读取两条保留 |
| `tests/unit/web/hotkeys.test.js` | `85 保存成功…`、冲突用例按新请求体与返回值调整 |
| `tests/unit/web/84-hotkeys-latest-read.test.mjs` | 保存桩改为返回合并值 |
| `tests/e2e/waterfall/blacklist.spec.js` | 三条用例只拦 `PUT`，须同时认 `PATCH`；拿 `PUT` 做初始播种的不变 |

读过且预期无须改：`515-priority-transaction.test.mjs`、`515-priority-save.spec.js`（三组都编辑过，请求体不变）。

**派单前须做一次全仓检索**（本席无法执行）：`waterfall_hotkeys`、`waterfall_blacklist`、`source-priorities`、`saveBindings`、对 `createTaskRoutes` 路由清单的断言。命中的文件并入范围。

### 6.3 建议 MUTATE
```text
src/server/platform/ui-pref-catalog.js,src/server/crawl/task-routes.js,src/server/settings/routes.js,src/web/shell/hotkeys.js,src/web/shell/SettingsDrawer.vue,src/web/shell/settings-extension/SourcePrioritySection.vue,src/web/waterfall/BlacklistModal.vue,tests/integration/settings/**,tests/e2e/settings/**,tests/e2e/waterfall/blacklist.spec.js,tests/unit/web/**
```

## 7. 验收断言
记：S＝普通保存，I＝偏好包应用并选中该项。“落库”以服务端为准。

### 7.1 双向交错
| 编号 | 数据 | 次序 | 断言 |
|---|---|---|---|
| H1 | 键位 | S（改关闭＝Q）发出被扣住 → I（下一张＝N）→ 放行 S | 下一张＝N 且关闭＝Q |
| H2 | 键位 | I 被扣住 → S → 放行 I | 整表＝包内值（明确覆盖） |
| H3 | 键位 | 同 H2，但不勾选覆盖 | 关闭＝Q 保留，结果报“保留本机” |
| P1 | 来源排序 | S（改图片组）扣住 → I（改名称组）→ 放行 S | 名称组＝导入值，图片组＝草稿 |
| P2 | 来源排序 | I 扣住 → S → 放行 I | 三组＝包内值 |
| P3 | 来源排序 | 同 P2，不勾选 | 图片组＝用户保存值 |
| B1 | 黑名单 | 加词请求扣住 → I（名单换新）→ 放行 | 导入的词都在，且含新加的词 |
| B2 | 黑名单 | 删词请求扣住 → I → 放行 | 只少被删的词 |
| V1 | 列数、缓存上限 | I 在途或其后刷新失败时点保存，且未改过 | 不发请求，落库＝导入值 |

H1、P1 须用真实界面复刻 r3 的两个探针。每条还须在界面放行后核对：显示值＝落库值（未保存草稿除外）。

### 7.2 不覆盖未编辑项
- 请求体断言：键位只含改过的动作；来源排序只含改过的组；未改的单值控件零请求。
- 改了又改回原值：不提交。
- 刷新读取失败时保存另一项：保存成功，导入项不变，不要求先读成功。
- 保存在途继续编辑另一项：返回后该编辑仍在。
- 迟到的旧读取（r2 的两个探针）：界面不回退。
- 合并后同作用域重键：400，库不变，草稿保留。
- 来源排序合并后非法或来源集合不符：400，三组均不变。

### 7.3 保持项
偏好包预览零写；应用一次校验且整批回滚（`84-preference-preview-readonly`、`apply-validates-once`）；G536 草稿守卫与取消；86、1079 禁项；黑名单单次网络失败后可继续保存，在途关闭仍重建视图。

## 8. 待裁定事项
1. 是否采用 §4。推荐采用。
2. 同一单元双方都改时“后提交者胜、不提示”是否可接受。若须提示，改走单元级的方案 B。
3. 导入仍按整项覆盖（选“快捷键”即换整表）。推荐维持，与现行预览勾选粒度一致。
4. 黑名单是否并入。推荐并入：同一根因，`REVIEW.md` §4.3 要求同类一次扫清。它的触发窗口较窄（须在应用在途时打开弹窗），且审核未实测。
5. 未改动时点“保存”的提示。推荐显示“没有需要保存的改动”。
6. `saveBindings` 现在先在本地校验再发请求。推荐保留（既有用例要求冲突时零请求）；代价是刷新失败后本地基线偏旧，可能误报一次重键。

已知边界，本方案不解决：来源排序草稿缺少新验收来源时保存会报集合不符，须取消后重编（现状如此）；主题与严格值的重读没有“只认最新”，只影响显示。

## 9. 最高要求 2–5 与本单实测
对**推荐方案**的预判，非实现结论：
- **2 模块化**：合并规则归键值权威，路由只接线，客户端只算自己草稿的差异；依赖方向不变；不新增状态持有者与 `extends`。
- **3 禁止补丁套补丁**：同时删除 r3 的保存前重读与 `stale`，保证只来自一处。若只加不删则不成立。
- **4 不给不存在的东西加判定**：`PATCH` 只对键位与黑名单两个有调用方的键开放。
- **5 修改空间**：新增集合型偏好只需在键值权威加一条合并规则。代价是 `PUT`（整份替换）与 `PATCH`（增量）两种语义并存，各有明确调用方。

本单实测：`node --version; git status --short` 返回 `EUNKNOWN: unknown error, uv_spawn`。没有任何测试、构建或检索。§2、§6 来自读源码；§1 与体积数字引自 r3 审核。
