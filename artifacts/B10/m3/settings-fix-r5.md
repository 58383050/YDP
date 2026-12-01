# B10 M3 R4-01／R4-02 整改报告

执行席：Sonnet 5.5。日期：2026-11-28。依据：`review/B10-m3-settings-r4.md`、`REVIEW.md`。未提交，未接生产，未用真实凭据。

**状态：代码与用例已写盘，一条都没运行（`uv_spawn`）。R4-01、R4-02 未验证闭合。R4-03 不在授权内，未改，且本单使其期望清单再多一行（§6）。**

## 1. 范围与 r4 实证
实证均为审核席实跑（本席未复现）：
- R4-01：导入后一次键位 GET 回 503；之后把关闭键改成已释放的 `ArrowRight`，界面报重键、零请求，同一增量直接发 `PATCH` 返回 200。
- R4-02：应用在途时打开黑名单弹窗载入 `['old']`；导入落库 `['imported']` 后添加 `mine`，`PUT ['old','mine']` 盖掉导入词。

## 2. R4-01
根因：`saveBindings` 先用本地生效表判重，偏旧时在到达权威判定前就拒绝。

- `hotkeys.js`：删除本地预检（连同到不了的 `invalid_bindings` 守卫）。能否保存只由服务端按当前已存表判定。
- `ui-pref-catalog.js`：键位整表校验失败时随响应带 `conflict`；错误码仍是 `invalid_pref_value`，偏好包面板的提示不变。
- 抽屉未改：拒绝时按 `conflict` 显示原有文案，草稿保留。

用例：
- `tests/unit/web/84-hotkeys-server-authority.test.mjs`
- `84 键位冲突只按服务端当前值判定，并回报原因`（真实路由）
- `84 键位重读失败一次后，服务端当前值允许的改动可以保存`（Chrome）
- `84 真实重键仍被拒绝，草稿保留、库不变`（Chrome）
- `hotkeys.test.js` 的 `85 冲突/失败…` 原要求“冲突时零请求”，与 R4-01 相反，改为断言服务端原因原样回报、生效表不变

行为变化：真实重键现在也要往返一次才提示。

## 3. R4-02
- `ui-pref-catalog.js`：`mergeBlacklist`（去掉 `remove`，追加名单里没有的 `add`）。
- `task-routes.js`：键位与黑名单共用一个 `PATCH` 处理（读、并、写在同一事务）。
- `BlacklistModal.vue`：
  - 添加与删除只提交改过的词。
  - 未落库的意图记在组件内；失败的随下一次编辑重发（沿用原“单次网络失败后仍可继续保存”的行为）。
  - 界面名单＝服务端返回值叠上未落库意图。
  - 剪贴板导入仍用 `PUT` 整份替换；成功后，点击导入之前的未落库增删作废。

用例：
- `84 黑名单增删并入当前已存名单，整份替换仍是整份`（真实路由）
- `84 黑名单弹窗载入旧名单后导入落库，添加／删除只作用于该词`（Chrome 两条）
- `blacklist.spec.js` 三处拦截由 `PUT` 改认 `PATCH`，断言未改

## 4. 同类消费方与已通过路径
同类一“按偏旧的客户端状态提前下结论”：

| 位置 | 处理 |
|---|---|
| 键位本地预检 | 已删除 |
| 黑名单添加已在旧列表里的词 | 照常提交，由服务端去重 |
| 列数、缓存上限的“没有需要保存的改动” | **仍按本地基线判断**。仅当控件未被改动时不发请求；刷新失败后若用户重选出与旧基线相同的值，也会判为未改动 |
| 来源排序、显示偏好的“是否改过” | 同上，按本地基线 |

后两行是“只提交编辑过的单元”本身的定义：界面上没有变化就没有编辑。我没有改，请审核定级。

同类二“写入单位大于编辑单位”：键位、来源组、黑名单现均为增量；单值项未改不发；剪贴板导入与偏好包应用是明确整项覆盖。

已通过路径：`SettingsDrawer.vue`、`SourcePrioritySection.vue`、`settings/routes.js`、`priority.js`、`preference-package.js` 本单未改。键位的交错路径经过本单改过的 `hotkeys.js` 与 `task-routes.js`，须复跑。

调用方检索：本单未能执行。r4 审核记载 `saveBindings` 唯一生产调用方是 `SettingsDrawer`。黑名单写入方我只读到 `BlacklistModal`。

## 5. 实际运行输出／uv_spawn
| 调用 | 实际输出 |
|---|---|
| `node --version; git status --short` | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test …84-hotkeys-server-authority… …84-commit-boundary…` | 同上 |
| Grep `src`、`tests`；Glob 审核目录 | 同上 |

没有任何 Node、Chrome、构建、校验器或体积实测。新反例未见过红，也未见过绿。

待执行：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
npm.cmd run build
node --test tests/integration/settings tests/unit/web tests/integration/waterfall tests/integration/crawl/task-routes.test.js
npx playwright test tests/e2e/settings tests/e2e/waterfall tests/e2e/artist-panel
node --test --test-concurrency=2
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
node tools/export-contract.mjs
```

## 6. 边界与交接
- **R4-03 仍红。** `tests/integration/crawl/task-routes.test.js:270-275` 不在 MUTATE。需要的改动是在清单末尾按序追加两项，保留原四项，并把用例名里的“四端点”改成六端点：
  ```js
  'PATCH /api/ui-prefs/waterfall_hotkeys',
  'PATCH /api/ui-prefs/waterfall_blacklist',
  ```
  本单新增黑名单端点，所以是两行，不是审核记录里的一行。
- 若另有用例按源码文本检查 `BlacklistModal` 的旧方法名（`persist`、`put`），会红；未能检索。
- 黑名单弹窗在导入后仍显示打开时的名单，直到下一次编辑返回才刷新；只影响显示。
- `SettingsDrawer.vue` 本单未改（r4 实测 18,653 B）。`BlacklistModal.vue` 本单增大，未量。

## 7. 最高要求 2–5
- **1 功能完整（附记）**：未成立，无运行证据；R4-03 未改。
- **2 模块化：待验证。**
  - 依赖接口：两条合并规则在键值权威内，路由只接线；弹窗只经端点交互。
  - 单一职责：弹窗仍只负责名单编辑。
  - 组合优于继承：无 `extends`。
  - 状态纪律：新增状态都是弹窗组件实例的。
  - 20 KB：未量。
- **3 禁止补丁套补丁：按读代码成立。** 本地预检和整份 `PUT` 增删路径直接删除，没有并存的旧路径。
- **4 不给不存在的东西加判定：按读代码成立。** 删去客户端提前判定与到不了的守卫。`mergeBlacklist` 的类型检查是 HTTP 边界输入。
- **5 修改空间：基本成立。** 新增集合型偏好只需在 `MERGES` 加一条规则；代价是这两个键同时有整份与增量两种写法。
