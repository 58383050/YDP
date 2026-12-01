# B10 M3 设置剩余 F02／F03／F04 整改报告（r3）

执行席：Sonnet 5.5。日期：2026-11-28。依据：`review/B10-m3-settings-r2.md`、`REVIEW.md` §4。未提交，未接生产，未用真实凭据，未处理历史基线红。

**状态：代码与用例已写盘，一条都没运行（`uv_spawn`）。F02／F03／F04 均未验证闭合。** 本席连续多单没有任何实跑，前两轮的缺陷都是审核席实测才发现的。

## 1. 范围、问题类别与实证
实证采用 r2 审核的 Chrome 与 SQLite 探针（本席未复现）。

| 项 | 类别 | r2 实证 |
|---|---|---|
| F02 | 迟到的旧读取回写 | 第一次 GET 晚到，草稿回旧值，保存回退名称组 |
| F03 | 过期基线整份写回 | 重读 503 后保存另一动作，导入键位被盖回 |
| F04 | 同一事务重复判定 | 一次应用读两次活动来源 |

F02、F03 同根：**拿过期或迟到的读取结果当基线**。前两轮是在个别路径上加守卫；本轮改成两条统一规则：
1. 每个读面只采用最后一次发起的读取。
2. 整份写回前先以当前已存值换基线，读不到就不写，草稿保留。

## 2. F02
`SourcePrioritySection.vue`：
- `load` 带读取序号；过期结果丢弃并返回 `false`。
- `save` **每次**先 `load`，只有最新读取成功采用才提交。上一轮的 `behind` 状态删除。

反例（`84-preference-refresh.spec.js`）：`84 连续两次导入时迟到的旧读取不回写，保存后保持最新导入值`。

## 3. F03
- `hotkeys.js`：读取带序号；保存成功使在途读取失效。新增模块状态 `reads`，与 `current` 一起加 `@state-holder` 登记。
- `SettingsDrawer.vue`：草稿的基线改由抽屉自己记（`hotkeysSaved`），不再从模块生效值倒推。保存前先换基线，读不到显示“保存失败”且不发 PUT。关掉重开抽屉后同样成立。

反例：
- `84 键位重读失败后保存另一动作：读不到不写，恢复后草稿与导入值都在`
- `tests/unit/web/84-hotkeys-latest-read.test.mjs`（2 条）

同类一并处理：
| 读面 | 处理 |
|---|---|
| 列数、高清缓存上限 | 只采用最新读取；重读在途或失败时记 `stale`，保存前先重读，读不到不写 |
| 显示偏好 | 只采用最新读取；保存本来只写改过的字段 |

反例：`84 缓存上限：迟到旧读取不回写，重读失败时保存不把旧值写回`。列数没有单独用例，与缓存上限共用 `readSaved`。

行为变化：键位、来源排序每次保存多一次 GET。

## 4. F04
- `priority.js`：`checkAll` 改为 `prepareReorder`，返回 `{ orders, commit }`。写入只能经由通过判定后拿到的 `commit`，没有公开的不校验写方法。`reorderAll`＝在事务内 `prepareReorder(...).commit()`。
- `preference-package.js`：计划阶段调用一次，应用时直接执行 `commit`。预览不执行 `commit`，仍零写。
- 约束：`commit` 须在取得它的同一同步事务内调用。两个调用点都满足，此约束靠注释表达。

反例：`tests/integration/settings/84-preference-apply-validates-once.test.mjs`（应用与直接保存各判定一次；写入失败时同批偏好回滚）。只读预览沿用 `84-preference-preview-readonly`。

## 5. 同类排查与已通过项
只覆盖读过的当前变更与直接消费方；全仓检索未能执行。

**仍存在、未改（超出授权或极窄时序，请审核定级）：**
- 应用**尚在途中**（响应未回）时点抽屉里的列数／缓存／键位保存，或打开来源排序保存：写入次序取决于服务端到达顺序。
- 偏好包面板里的主题、严格值重读没有“只认最新”（`PreferencePackagePanel.vue`、`theme-state.js` 不在授权内）。只影响显示，不回写。
- 黑名单弹窗整份写回其打开时读到的名单（`BlacklistModal.vue` 不在授权内）；只有应用在途时打开才会读到旧值。

已通过项（F01、F05、F06、四条门禁红）涉及的文件：本单改了 `priority.js`、`preference-package.js`、`hotkeys.js`、`SettingsDrawer.vue`，须随全量一起复跑。

## 6. 命令、实测／uv_spawn
| 调用 | 实际输出 |
|---|---|
| `node --version; git status --short` | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test …84-hotkeys-latest-read… …apply-validates-once…` | 同上 |

没有 Node、Chrome、构建、校验器或体积实测。新反例未见过红，也未见过绿。

待执行：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
npm.cmd run build
node --test tests/integration/settings tests/unit/web
npx playwright test tests/e2e/settings tests/e2e/artist-panel tests/e2e/waterfall
node --test --test-concurrency=2
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
node tools/export-contract.mjs
```
需留意：保存键位现在先发 GET，若有既有 e2e 拦截该地址并按旧时序断言，会红。归属快照的状态持有者数预计加 1（`hotkeys.js`）。

## 7. 最高要求 2–5
- **1 功能完整（附记）**：未成立，无可运行证据。
- **2 模块化：待验证。**
  - 依赖接口：只经 `loadBindings`／`getBindings`／`saveBindings`、`prepareReorder` 的公开返回值交互。
  - 单一职责：读取序号留在各自读面所有者内。
  - 组合优于继承：无 `extends`。
  - 状态纪律：`hotkeys.js` 新增的 `reads` 已登记；组件内 `reads`、`stale` 为实例状态。
  - 20 KB：**未量**。`SettingsDrawer.vue` 本单净增约 1.6 KB，按行手算约 18–19 KB，余量不大，须先量。
- **3 禁止补丁套补丁：按读代码成立。** `behind` 与重复校验路径直接删除。“只认最新读取”在三个文件各写一次（模块、两个组件），载体不同；若审核认为应合并，需要新的共享文件路径。
- **4 不给不存在的东西加判定：按读代码成立。** 每个序号判断与 `stale` 对应审核实证的可达时序；`commit` 去掉了重复判定。
- **5 修改空间：基本成立。** 抽屉新增读面走 `readSaved` 即得两条规则；代价同上，规则不止一处实现。

## 8. 熔断提示与交接
- F02、F03、F04 已两轮未闭合。按 `REVIEW.md` §4.1，**下一轮同一根因仍失败即熔断**：不再打补丁，须重设计或由主控上提用户。
- 若熔断，建议考虑的方向：偏好应用在途时统一锁住设置面的保存；或各保存接口带版本号由服务端拒绝过期写入。两者都超出本单。
- 建议**先让有进程能力的一方跑过 §6，再送复审**，以免第三轮耗在可自测发现的问题上。
