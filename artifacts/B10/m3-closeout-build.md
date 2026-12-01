B10_M3_CLOSEOUT_BUILD: PASS

# B10 M3 收口证据与全量门禁（施工席）

- 批次／里程碑：B10 / M3 收口
- 席位：codeg「编码+审核组」执行席（`model=group/group`）
- 开工候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`
- 收工候选指纹：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`（与开工一致；本单只新增本报告，未改产品代码与用例）
- 工作区：`D:\program files\tools\codeg-YDP`，候选为当前工作树（`git status` 含 B10 M1—M3 未提交改动），未提交、未接生产
- 本单只取证与跑门禁：不改产品代码、不动用例、不写 `fill.json`／`rule-table.md`／`ledger/`

## A 逐 seq 证据表

义务原文取自 `ledger/BATCH_PLAN.csv` 指向的 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 条目，逐字摘录。

| seq | G-CAND id | 义务段要点（原文逐字摘录） | 实现位置（`文件:行`） | 用例名 | 本次实测输出（命令＋末行计数） | 建议状态 |
|---|---|---|---|---|---|---|
| 84 | G-CAND-90 | 「支持用户主动独立导出/导入可迁移的非敏感应用偏好设置，例如高清临时缓存容量上限、未来正式新增图源的启用开关与可配置来源优先级、快捷键自定义设置。导入前验证支持项目和兼容性，未知或冲突设置不静默覆盖；不包含作品/画师/DPY历史、真实原图、管理数据库、登录授权凭据、密钥或令牌，也不取消整库管理数据备份恢复和安全保护。该设置包可包含供配置兼容判断的格式识别信息，但不能因此开启应用版本检查、更新提醒或发布升级功能。」 | `src/server/settings/preference-package.js:44`（`createPreferencePackage`）、`:90`（`exportPreferences`）、`:99`（`previewImport`）、`:104`（`applyImport`）；`src/server/settings/routes.js:35`（GET 导出）、`:41`（POST preview）、`:46`（POST apply）；`src/web/shell/PreferencePackagePanel.vue:7`（导出）、`:27`（应用所选）、`:128`（预览请求）；`src/web/shell/SettingsDrawer.vue:107`（挂载） | `tests/integration/settings/84-preference-package.test.mjs`（含「导出排除作品／画师历史、本地原图、图库路径与登录凭据」）、`84-preference-package-http.test.mjs`、`84-preference-preview-readonly.test.mjs`、`84-preference-apply-validates-once.test.mjs`、`84-commit-boundary.test.mjs`、`84-preference-consumer-contract.test.mjs`、`tests/unit/web/84-hotkeys-latest-read.test.mjs`、`84-hotkeys-server-authority.test.mjs`、`84-preference-refresh.test.mjs`、`tests/e2e/settings/84-preference-package.spec.js`、`84-preference-overlap.spec.js`、`84-preference-refresh.spec.js` | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/84-*.test.mjs tests/unit/web/84-*.test.mjs` → `# tests 31 / # pass 31 / # fail 0` | 已实现 |
| 86 | G-CAND-92 | 「不新增独立的一键恢复全部用户偏好默认值功能；保留已有设置逐项更改以及G-CAND-90=A独立导入/导出非敏感用户偏好设置。不可借B删去旧设置管理或G90。」 | 逐项更改保留：`src/server/crawl/task-routes.js:52`（GET `/api/ui-prefs/:key`）、`:60`（PUT `/api/ui-prefs/:key`）；端点表无重置动作：`src/server/settings/routes.js:7`（`createSettingsRoutes` 返回的全部路由，仅来源优先级＋偏好包）；G90 保留：`src/web/shell/SettingsDrawer.vue:107` 挂载 `PreferencePackagePanel` | `tests/integration/settings/86-no-reset-all.test.mjs`（三条：「既有设置逐项更改保留」「偏好与设置端点没有整体重置或恢复默认动作」「设置抽屉与扩展设置界面没有一键恢复全部默认入口」） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/86-no-reset-all.test.mjs` → `# tests 3 / # pass 3 / # fail 0` | 已实现 |
| 502 | G-CAND-523 | 「【用户选择A / OLD-UI-01第1题】新版管理数据备份、导入与恢复、主动单份备份只读检查及双份差异比较统一通过全局“设置”内的单一“数据管理”入口进入，在该管理页面内按实际操作清晰分区呈现：备份管理、导入与恢复、备份检查、备份比较。不是在全局顶栏额外增加第八个快捷入口，不恢复已取消的左主导航。用户本题未选择B“在设置中分三个以上相互独立的功能页面入口”。」 | 单一入口：`src/web/shell/settings-extension/DataSection.vue:3`（按钮）与 `:4`（唯一挂载 `DataManagementPage`）；四分区：`src/web/settings/DataManagementPage.vue:10`（备份管理）、`:11`–`:15`（导入与恢复）、`:16`（备份检查）、`:17`（备份比较）；顶栏仍七项：`src/web/shell/topbar-model.js:4`（`ACTIONS`，含 `exit` 共七项） | `tests/unit/web/502-single-data-entry.test.mjs`（顶栏七项／唯一挂载点）、`tests/unit/web/502-restore-separation.test.mjs`（导入与恢复同分区、组件职责分离）、`tests/e2e/settings/502-data-management-entry.spec.js`、`502-data-management-sections.spec.js` | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/502-*.test.mjs` → `# tests 4 / # pass 4 / # fail 0` | 已实现 |
| 1079 | RUN-13（`DOMAIN_LOCKED.json`；refs G-CAND-90/91/92/93） | 「G90=A独立非敏感设置导入导出；G91=A左右侧栏Windows多选习惯且瀑布流不多选；G92=B不做偏好一键默认重置；G93=B不做壁纸文件夹复制；不扩展图片导入/同步/版本检查。」 | G91：`src/web/artist-panel/panel-selection.js:6`（`selectableIds`）、`:11`（`rangeIds`）、`src/web/shell/hotkeys.js:11`（`FIXED_MOUSE_BINDINGS`＝Shift+Click 连选／Ctrl+Click 切换）、`:87`（`resolveKey`，`waterfall` 作用域不受理多选）；G90 落点同 84 行、G92 落点同 86 行；G93 与禁扩项由无对应端点／界面文案承载（`tests/integration/settings/1079-keep-and-forbidden.test.mjs` 全仓扫描断言） | `tests/integration/settings/1079-keep-and-forbidden.test.mjs`（四条：Windows 多选保留／瀑布流不多选／界面无壁纸复制、图片导入同步、版本检查入口／后端无同类端点） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/settings/1079-keep-and-forbidden.test.mjs` → `# tests 4 / # pass 4 / # fail 0` | 已实现 |
| 1105 | S12（`S_CURRENT.json`） | 「新版须提供明确的「退出 Grill-me」操作。用户确认主动退出后，安全停止属于该应用的前端会话、后端服务及其自建附属进程，而非仅关闭网页、刷新页面或重启后端。退出完成后不得由应用自己的后台恢复守护机制立即重新拉起。」 | 后端端点：`src/server/lifecycle/routes.js:31`（`POST /api/exit`）、`:40`（关 SSE）、`:44`–`:52`（在途排空）、`:55`（`onExit`：停受控浏览器／日备／导入域）、`:61`（`server.close()`）、`:64`（`finish` 后 `process.exit(0)`）；组合根：`src/server/http/routes.js:176`（装配 lifecycle 路由）、`:179`（`onExit`）；前端：`src/web/shell/exit-flow.js:34`（`confirmExit` 先退订 SSE 再 POST）、`src/web/shell/ExitConfirmDialog.vue:9`（确认按钮）、`src/web/shell/TopBar.vue:183`（顶栏 exit 动作）、`:217`（确认接线） | `tests/integration/lifecycle/1105-exit.test.mjs`（16 条，含「确认退出后真实后端进程结束、前端推送流断开，且不被自动拉起」「退出时登录域关闭自建受控浏览器并结束在途登录」）、`1105-exit-recovery.test.mjs`（4 条）、`tests/unit/web/1105-exit-confirm.test.mjs`（1 条） | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/lifecycle/1105-exit.test.mjs tests/integration/lifecycle/1105-exit-recovery.test.mjs tests/unit/web/1105-exit-confirm.test.mjs` → `# tests 19 / # pass 19 / # fail 0` | 已实现 |

判定依据（逐行一句）：

- 84：导出／预览／明确应用三端点与界面齐备，包只含可迁移偏好，作品／画师历史、原图、图库路径与登录凭据被排除，冲突逐项显式覆盖；义务段无未交付部分。
- 86：逐项 PUT 保留且无任何 reset／restore-default 路由或界面入口，G90 的偏好包仍在设置抽屉内，义务段全部为「保留／不新增」，无可待依赖部分。
- 502：入口唯一（顶栏七项、唯一挂载点），页面内四分区齐备，未新增第八入口、未恢复左主导航。
- 1079：G91 多选与 G93 及禁扩项均由实测断言覆盖，G90／G92 落点同 84／86 行且同轮实测通过，五行义务全部有证据。
- 1105：确认后真实退出进程、先关前端推送流、关闭自建受控浏览器与在途登录／导入，失败不假报成功，退出后无自动拉起（recovery 用例覆盖）。

## B 全量门禁（串行）

工作区：同一候选工作树；全部命令串行执行，前一条结束后再起下一条。

### B1 `node --test`

```
node --test --test-concurrency=1 --test-reporter=tap
```

末行：

```
1..2226
# tests 2226
# suites 0
# pass 2225
# fail 0
# cancelled 0
# skipped 1
# todo 0
```

结论：`# fail 0`。1 条 skip 为既有环境条件跳过（非本批新增），无失败可归因，故无「产品缺陷／用例等待／隔离缺件」项需登记。

### B2 构建

```
node node_modules/vite/bin/vite.js build
```

末行（`EXIT=0`）：

```
✓ built in 19.05s
```

（Vite 报 chunk >500 kB 警告，属既有打包提示，不阻断构建。）

### B3 单文件体积机检

原始命令：

```
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```

命中 2 件，均为非 hook 后缀的数据表：`src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B）。

按 hook 后缀（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`，与 `.git/hooks/pre-commit` 的 `LIMIT=20000` 一致）计数：

```
$ext = @('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html'); $over = Get-ChildItem src,tests -Recurse -File | Where-Object { $ext -contains $_.Extension.ToLower() -and $_.Length -gt 20000 }; "CODE_COUNT=$($over.Count)"
CODE_COUNT=0
```

结论：hook 口径 `CODE_COUNT=0`（两份 JSON 数据表不在 20 KB 规则的适用后缀内，不构成超限代码文件）。

### B4 需求包完整性

```
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
```

末行：

```
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}
```

### B5 四支校验器

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B10` | `PASS BATCH-TABLE B10` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1743` |

`verify-batch-table.mjs B10` 前一行统计（2026-11-29 00:27:23 +08:00 主控回填规则表后复跑）：`统计：已实现 15 / 待依赖 4`。

### B6 归属快照

```
node tools/export-contract.mjs --seqs 52,84,86,502,504,514,515,516,527,528,529,530,531,532,533,534,535,1079,1105
```

末行：

```
SNAPSHOT modules=434 seq=211/19 missing=0 state=19 out=artifacts/B05/m5/build/contract-snapshot.json
```

结论：19 条 seq 全部命中，`missing=0`。该命令按工具默认路径写快照（`artifacts/B05/m5/build/contract-snapshot.json`，生成物，非手写交付），本单未另行写入其他仓库文件。

### B 小结

六项全绿：`# fail 0`、构建 `EXIT=0`、`CODE_COUNT=0`、需求包 `PASS_PACKAGE_CHECKS_ONLY`、四校验器末行均 `PASS`、`missing=0`。

## C 19 行分布核对

当前 `artifacts/B10/fill.json`（19 键）状态分布：

| 状态 | 数量 | seq |
|---|---|---|
| 已实现 | 15 | 52、84、86、502、504、527、528、529、530、531、533、534、535、1079、1105 |
| 待依赖 | 4 | 514、515、516、532 |
| 待填（fill 无此键） | 0 | — |
| 合计 | 19 | — |

与 `node tools/verify-batch-table.mjs B10` 末行对照：`统计：已实现 15 / 待依赖 4` ＋ `PASS BATCH-TABLE B10`，两侧一致（`PASS T6 fill 键集合 — 19 键全部命中`）。

原待填五条的落点即 A 节结论：`84`／`86`／`502`／`1079`／`1105` 均已由主控按 A 节回填为 `已实现`；当前分布为 **已实现 15 / 待依赖 4 / 待填 0**（本单不写 `fill.json`）。

4 条待依赖的 `depends` 指针（取自当前 `fill.json`）：

| seq | depends | 依赖点 |
|---|---|---|
| 514 | `@B04`、`@B12` | 标签访问写入链（正常抓取访问调用 `applyTagsFromVisit`） |
| 515 | `@B04`、`@B12` | 标签访问写入链：保存不改已存标签，下一次访问按新序取舍 |
| 516 | `@B04`、`@B12` | 标签访问写入链 |
| 532 | `B06`、`B12` | 样本图实际取图（封面样本变体供货） |

## D 最高要求 2—5 自证（原施工轮）

- **2 模块化**：本单未新增依赖、未新增 `extends`、未新增模块级可变状态，未触碰任何 `src/`／`tests/` 文件（`git status` 中 `src/`、`tests/` 的改动均早于本单开工，指纹收工与开工一致）。取证只读代码与运行既有用例；`export-contract` 快照显示 `missing=0`，未因本单产生新的模块或边。
- **3 禁补丁套补丁**：未新建补丁文件、未加旁路或兼容层；A 节实现位置全部指向现行唯一实现（偏好包 `src/server/settings/preference-package.js`、退出端点 `src/server/lifecycle/routes.js`、数据管理页 `src/web/settings/DataManagementPage.vue`），无第二实现。
- **4 不给不存在的东西加判定**：未新增任何公开面、路由、校验或不可达分支；A 节引用的每一处 `文件:行` 均有真实调用方（端点经组合根装配、界面经 `SettingsDrawer`／`DataSection` 挂载）。G93 与禁扩项按原件是「不做」，证据取全仓扫描断言的既有用例，未为凑证据补建入口。
- **5 修改空间**：本单唯一交付物是本报告，同一事实只在此处表示一次——A 节给 seq 级证据与状态建议，C 节只做分布与指针核对，不重复抄写义务原文或实现位置；`fill.json`、`rule-table.md`、`ledger/` 保持原样，由主控按 A 节结论回填。

## F 锚点复核

复核范围：五行 A 节所列全部 `文件:行` 逐项打开实读；行号为复核时工作树版本，摘录为对应行的连续原文片段（20—60 字，原行不足 20 字则取整行）。复核命令示例：`Get-Content -LiteralPath <文件> -Encoding utf8`，按行号取值。

| seq | 原锚点 | 现锚点 | 该行原文片段 | 判定 |
|---|---|---|---|---|
| 84 | `src/server/settings/preference-package.js:44`、`:90`、`:99`、`:104`；`src/server/settings/routes.js:35`、`:41`、`:46`；`src/web/shell/PreferencePackagePanel.vue:7`、`:27`、`:128`；`src/web/shell/SettingsDrawer.vue:107` | 原锚点正确，未改 | `function createPreferencePackage({ db, prefs, priority })`；`function exportPreferences() {`；`function previewImport(pack) {`；`function applyImport(pack, { overwrite = [] } = {}) {`；`method: 'GET',`；``path: `${PREFERENCE_PACKAGE}/preview`,``；``path: `${PREFERENCE_PACKAGE}/apply`,``；`:disabled="busy" @click="exportPackage">导出偏好设置`；`:disabled="busy" @click="apply">应用所选`；`settings/preference-package/preview', jsonPost(pack))`；`<PreferencePackagePanel :reread="{` | 正确（11 处均指向所述构件） |
| 86 | `src/server/crawl/task-routes.js:52`、`:60`；`src/server/settings/routes.js:7`；`src/web/shell/SettingsDrawer.vue:107` | 原锚点正确，未改 | `path: '/api/ui-prefs/:key',`；`method: 'PUT',`；`createSettingsRoutes({ priority, db, prefs }) {`；`<PreferencePackagePanel :reread="{` | 正确（GET/PUT 逐项读写、路由表、G90 挂载均可实读） |
| 502 | `src/web/shell/settings-extension/DataSection.vue:4`（按钮）、`:5`（唯一挂载 `DataManagementPage`）；`src/web/settings/DataManagementPage.vue:10`、`:11`–`:15`、`:16`、`:17`；`src/web/shell/topbar-model.js:4` | `src/web/shell/settings-extension/DataSection.vue:3`（按钮）、`:4`（唯一挂载 `DataManagementPage`）；其余未改 | `@click="setDataManagementOpen(true)">打开备份、恢复与图库管理`；`@close="close" @keydown.native.esc.stop.prevent="close"`；`:key="rootRevision" :items="items" @updated="loadList"`；`class="dm__section" aria-labelledby="import-title"`（`:11`–`:12` 同段含「导入与恢复」标题）；`<CheckPanel :items="items" />`；`<DiffPanel :items="items" />`；`export const ACTIONS = Object.freeze(` | 已纠正 F-01（原 `:4`/`:5` 互换，现 `:3`/`:4`；四分区与七项表正确） |
| 1079 | `src/web/artist-panel/panel-selection.js:6`、`:11`；`src/web/shell/hotkeys.js:11`、`:87` | 原锚点正确，未改 | `export function selectableIds(entries) {`；`export function rangeIds(ids, anchorId, targetId) {`；`range: 'Shift+Click', toggle: 'Ctrl+Click' });`；`export function resolveKey(scope, event) {` | 正确（多选纯函数、固定鼠标语义、作用域解析均可实读） |
| 1105 | `src/server/lifecycle/routes.js:31`、`:40`、`:44`–`:52`、`:55`、`:61`、`:64`；`src/server/http/routes.js:176`、`:179`；`src/web/shell/exit-flow.js:34`；`src/web/shell/ExitConfirmDialog.vue:9`；`src/web/shell/TopBar.vue:183`、`:217` | 原锚点正确，未改 | `path: '/api/exit',`；`services.stream.close();`；`while (pending > 1 && Date.now() < deadline) {`；`await services.onExit?.();`；`hooks.getServer().close();`；`res.on('finish', () => process.exit(0));`；`...createLifecycleRoutes({`；`onExit: async () => {`；`export async function confirmExit() {`；`@click="$emit('confirm')">确认退出</button>`；`else if (action === 'exit') requestExit();`；`return confirmExit();` | 正确（后端退出链、组合根、前端确认链均可实读） |

## F1 本轮整改自证（2—5）

- **2 模块化**：本轮不新增依赖、不新增 `extends`、不新增模块级可变状态、不产生新的导出面；只修改施工报告文字，未触碰 `src/`、`tests/`。
- **3 禁补丁套补丁**：只纠正既有报告内的错误锚点，不新建第二份报告、不叠加勘误文件；同一业务规则仍只有一个权威实现。
- **4 不给不存在的东西加判定**：F 节每个新锚点均已在候选源码中打开并读到所引片段（502 的 `:3`、`:4` 原文已逐字摘录），没有推测位置。
- **5 修改空间**：同一事实（锚点）只在 A 节与 F 节各表一次，D 节保留原施工轮自证、G 节只记本轮整改，不重复表述判据。

## E 遗留与移交

- 五条原待填 seq 已由主控按 A 节结论回填 `artifacts/B10/fill.json`（现 15／4／0）。
- F-01 已按本节现锚点纠正；本轮未发现其他锚点错误或门禁红。
- 2026-11-29 00:27:23 +08:00 复跑 `node tools/verify-batch-table.mjs B10`：统计已实现 15／待依赖 4，末行 `PASS BATCH-TABLE B10`。
- 未提交、未接生产、未使用真实凭据。

B10_M3_BUILD_REPORT: seqs=5 gate=PASS
