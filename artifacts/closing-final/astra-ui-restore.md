# UI 视觉与交互还原 · 2026-12-16

基线 `3a94054`。本轮仅交付工作树、测试和证据。Node 全仓零失败，Chrome 专项通过。扩大 Chrome 回归有两项在基线和候选上均失败，不能宣称全部 UI 通过。未做独立审核、提交、推送或生产重启，未改终局矩阵。

## 实现与可运行证据

| seq / 裁决 | 实现与边界 | 证据 |
| --- | --- | --- |
| 646、656、664、697、1065 | `src/web/waterfall/WaterfallCard.vue:10`、`:202`、`:266` 使用 Vuetify elevation-3、4 px 圆角、灰底和角标。`layout-model.js:13`、`:23`、`:33`、`:46` 沿用实测列宽、原图比例、8 px 间距及等高行。 | `tests/unit/waterfall/layout-model.test.js` 的 656、664、697，`tests/e2e/settings/85-ui-restore.spec.js:35`，`tests/e2e/waterfall/697-column-preference.spec.js:6`。 |
| 527、532、697 | `src/web/shell/SettingsDrawer.vue:25`、`:36`、`:70` 与 `settings-drawer.css:27`。400 px 右抽屉、吸顶标题、分组设置。纵排自动或固定列数，横排显示基准宽度和像素值，沿用 100–1200 滑条与现有保存接口。 | `527-settings-drawer.spec.js:4` 检查自动选项单行可读，`532-display-prefs.spec.js:4` 覆盖双向切换、部分保存失败和重开，`532-layout-remediation.spec.js:4`、`:44` 验证锚点和末行实测尺寸，`r13-visual-alignment.spec.js:11` 实测等高、整行宽和间距。 |
| 85、84 | `SettingsDrawer.vue:108`、`:385` 聚焦后捕获按键，复用 `hotkeys.js:14` 与 `src/shared/hotkey-bindings.js`。Tab 保留焦点导航，Escape 可录入，忽略纯修饰键、IME 组合输入和自动重复。保存时沿用同作用域冲突检查。 | `85-ui-restore.spec.js:4`，`artist-panel/selection.spec.js:180`、`:221`、`:266`，`84-preference-overlap.spec.js:130`，`84-preference-refresh.spec.js`。真实按键覆盖保存、重新打开、重启、导入竞态和冲突拒绝。 |
| 106、108、110、456–460、462、991、993、995 / G479 | `src/web/shell/topbar-model.js:8` 右侧依次为画师、下载、仪表盘、主题、全屏、设置、退出。`TopBar.vue:186` 调用既有画师侧栏入口，移除左侧重复位置。 | `tests/e2e/shell/topbar.spec.js:20`、`:45`、`:125` 及该文件 106/991 滚动用例，`654-r13-topbar.spec.js:4`，`tests/unit/b05/456-topbar-adjacent.test.mjs:11`。 |
| 699、708、738 / REQ-D019-1 本轮四档指令 | `src/shared/download-tiers.js:2` 统一 2、3、4、5。`DownloadTierMenu.vue:57`、`:62` 处理顺序、悬停、右键和视口空间。`src/server/download/service.js:38`、`:173` 及 `src/server/restore/service.js:13` 已消费同一表。 | `r13-visual-alignment.spec.js:11` 验证封面上展开及 3 分旋转载荷，`85-ui-restore.spec.js:35` 验证紧凑首行 5 分可点，`preview.spec.js:188` 验证详情四档及 5 分回执，`tests/integration/download/738-redownload-tier-angle-rot.test.js:13` 实读 `画师甲/5/8001_p0.jpg`。 |

视觉依据为冻结脚本 L64、L66，旧工程 `vendor/waterfall/yande_spa.py:2930`、`:2984` 仅用于菜单视觉和方向。`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:4112` 和 `06_后发工程决定与裁决/G557_规则效力裁决.md:22` 明确右侧七入口。本轮明确要求按 Grill 排列，取代此前 R-13 左侧画师位置。四档由本轮用户明确追加，原三档记录保持原样。

[选择] `DO_NOT_REASK.json:75` 禁止瀑布流多选，使用键盘焦点框标识当前卡片，未增加复选框或批量操作。菜单优先封面向上、详情向下，空间不够时换边，仍不足则菜单内部滚动，避免固定朝上时首行无法点击。快捷键采用只读录键框，免去逐字输入组合键，保留 Tab 导航。

## 红态与复验

- 改产品前执行 `node --test tests/unit/web/topbar-model.test.js tests/unit/download/r1-r7-fixes.test.js tests/integration/download/738-redownload-tier-angle-rot.test.js`，实得 `fail 3`。右侧缺画师，数组只有 `[2,3,4]`，5 分实际路径为 `画师甲/8001_p0.jpg`。
- Chrome 红态见 `ui-restore-red/`，Escape 导致抽屉消失，卡片背景透明。`ui-restore-red-key/` 记录键位仍可直接编辑，`ui-restore-width-red/` 记录自动选项占两行。全仓首轮另检出旧六项断言和菜单字面色值，已修正用例口径并收回 `tokens.json`，原单一表示守卫保留。
- `node --test --test-concurrency=5 --test-reporter=spec --test-force-exit --test-timeout=240000` 最终 `3758 tests / 3756 pass / 0 fail / 0 cancelled / 2 skipped`，见 `ui-restore-all.log`。跳过真实 X Cookie 及全部候选口被占用时不可构造的监听失败场景。先前一次身份夹具未退出，另一次 90 秒上限取消 Windows 启动用例，最终两项均通过。Windows npm 恢复测试的子服务按本轮临时目录、监听 PID 和 `db_corrupt` 核对后清理，未操作生产服务。
- `node --test --test-concurrency=3 "tests/unit/waterfall/*.test.js" "tests/unit/web/*.test.js" "tests/unit/download/*.test.js" "tests/integration/download/*.test.js" tests/unit/b05/456-topbar-adjacent.test.mjs tests/unit/web/502-single-data-entry.test.mjs tests/unit/b11/1106-no-manual-restart.test.mjs tests/unit/b11/8-no-popular-pool.test.mjs` 为 634/634，见 `ui-restore-focused.log`。
- `node node_modules/vite/bin/vite.js build` 成功，见 `ui-restore-build-pass.log`。存在 Sass 弃用及大块体积提示。Chrome 使用 `ui-restore-chrome.mjs` 继承项目配置，测试夹具自启临时服务。以下两条分别 82/82 和 7/7，见 `ui-restore-browser-pass.log`、`ui-restore-keys.log`。截图在 `ui-restore-pass-shots/`，包含设置、双模式、悬停菜单、顶栏和快捷键。

```powershell
$env:R275_E2E_SCREENSHOTS='artifacts/closing-final/ui-restore-pass-shots'
node node_modules/@playwright/test/cli.js test -c artifacts/closing-final/ui-restore-chrome.mjs '85-ui-restore|shell/topbar.spec|654-r13-topbar|r13-visual-alignment|waterfall/preview.spec|697-column-preference|532-layout-remediation|532-display-prefs|527-settings-drawer|84-preference-|535-drawer-entry-order|platform-accounts.spec|530-nested-escape|529-extension-overlay|shell/theme.spec|shell/38-page-input' --workers=2 --reporter=list --output=artifacts/closing-final/ui-restore-pass
node node_modules/@playwright/test/cli.js test -c artifacts/closing-final/ui-restore-chrome.mjs artist-panel/selection.spec -g '85 ' --workers=1 --reporter=list --output=artifacts/closing-final/ui-restore-keys
```

## 扩大 UI 回归未通过项

`ui-restore-browser-final.log` 记录 92 项中 90 通过、2 失败。以 Vite 从本轮改动前 HEAD 读取变更模块并另建临时包，设置 `R275_E2E_WEB_ROOT` 后用同一夹具运行 `artist-panel/selection.spec -g '654 solo|1046 target'`，两项同样失败，见 `ui-restore-before-build.log`、`ui-restore-before.log`。两项断言原样保留，未改侧栏持久化和通知路由。

- `tests/e2e/artist-panel/selection.spec.js:137` 单独查看额外请求 `/api/artist-panel` 与 `/api/waterfall/refresh`。`ArtistPanel.vue:395`、`:411` 保存成功后刷新，与查看范围变化触发的加载同时发生。
- `tests/e2e/artist-panel/selection.spec.js:155` 直接访问 `#/artist/1` 首次请求缺少 `artistId`，实得 `null`。`shell/routes.js:9` 未识别该路径。两项分别归属既有 654、1046 路径，不计入本轮通过数。

## 门禁与第 2–5 项自证

需求包前后 `PASS_PACKAGE_CHECKS_ONLY`。`verify-batch-plan.mjs` 返回 `PASS V1–V7`，`verify-schedule.mjs` 返回 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`verify-batch-table.mjs` 对 B03、B05、B06、B10、B11 均 `PASS BATCH-TABLE`，`verify-readers.mjs` 为 `PASS ZERO-READER keys=2349`。按钩子代码后缀扫描 `src,tests`，`CODE_COUNT=0`，设置抽屉 19121 B。超限非代码为 2 个 JSON、101 个 PNG。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 通过。

2. 模块化。菜单只管选档与位置，卡片和预览消费 `select`，下载服务继承共享档位表。顶栏从 `ACTIONS` 渲染和分发，设置抽屉只写局部草稿。无新增继承、模块可变状态或跨模块内部字段访问。`tools/export-contract.mjs` 输出 `astra-ui-restore-verified-contract.json`，565 模块、36 状态登记。按文件名前缀检索缺 106、108、110、457–460、462、664、699，实际证据由上表既有多 seq 用例提供，不伪造前缀或重判终局。
3. 单一实现。沿用两种布局模型、偏好 API、下载服务及恢复链，无新补丁、迁移或备用入口。
4. 有效调用。按键用既有 `tokenOf` 和 `normalizeToken`，移除自由文本编辑入口及失去消费者的菜单变量。菜单尺寸依真实触发按钮和渲染高度测量。
5. 修改空间。档位、顶栏顺序、菜单配色分别由共享档位表、动作表和主题配置维护。封面与详情共享同一个菜单，既有布局直接消费偏好值。
