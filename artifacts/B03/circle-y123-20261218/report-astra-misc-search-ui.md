# 杂图反查顶栏图标整改

2026-12-21 · Astra · 基线 `7cf0198`。依据 [Group 调研](report-group-misc-search-ui-survey.md) 与 [维护台账第 179 行](pending-user-requirements-20261219.md#L179)。

## 改动前的影响范围

- B03 跟踪，B05 顶栏与第四阶段杂图入口联动。原始规则和 2,313 条有效矩阵中，seq 128、456–460、462 涉及主题、顺序、单行、滚动和复位。seq 522–526（G-CAND-543–547）对应反查业务。最左新增入口来自后发裁决，原七项相对顺序不变。
- `topbar-model.js` 的 ACTIONS 已提供首项、名称、标识。`TopBarActions.vue` 的 icons 缺少对应键，SVG path 取不到 d。只改此组件的图标映射，沿用按钮模板和 `TopBar.vue` 注入的主题变量。点击仍由父组件导航，App 按精确路由挂载页面。
- 在 `tests/e2e/shell/topbar.spec.js` 防止只有名称却无图形、主题切换后图形不可见及按压反馈失效。复测顺序、窄屏、可访问名称和跳转。排除页面业务、网络反查、持久化、共享色板与其他入口变更。
- 证据写入本目录 `astra-misc-search-ui/`。使用仓库验证器的临时副本、空闲端口、独立 dist/web 与各轮 data 或 node-data，运行定向 E2E、L1 和全量 L0。保留共享工作树中原有并行修改。

## 实现与观察

`TopBarActions.vue:53–57` 在现有 icons 映射中直接绘制相框、双峰和右上角的放大镜，区别于左侧搜索框的单独放大镜。只有这一处使用该图形，未增加公共导出。24×24 SVG 沿用 `fill: currentColor` 与 40×40 按钮的圆形反馈区域。保留 title、aria-label 和普通导航按钮语义。未套用带文字内边距的 `.yd-action`，未增加常驻选中态或第二套颜色。

| Chrome 实测 | 图标 | 悬停背景 | 按下背景 |
| --- | --- | --- | --- |
| [浅色截图](astra-misc-search-ui/e2e/screenshots/topbar/02-128-457-杂图反查图标随主题切换，按下后直达反查页-light.png) | #5F6368 | #F0F3F8 | #E2E8F2 |
| [暗色截图](astra-misc-search-ui/e2e/screenshots/topbar/03-128-457-杂图反查图标随主题切换，按下后直达反查页-dark.png) | #FFFFFF | #2E2E2E | #3A3A3A |

## 隔离验证

- **回归负例成立**。修复前 Chrome 能定位按钮并读出名称，但 `svg path` 被判为 hidden。[修复前日志](astra-misc-search-ui/red/logs/playwright.log) 记录 1 项预期失败。修复后将可见性断言放进两种主题循环，分别验证填色、悬停、按下、松开跳转至 `#/misc-search` 及返回瀑布流。
- **[L1 通过](astra-misc-search-ui/l1/validation.json)**。24 个文件，121 通过，0 失败或跳过。含首项、精确路由、无效路径、主题状态、下载与仪表盘相邻及反查相关单测。隔离端口 15430。
- **[前端构建与 E2E 通过](astra-misc-search-ui/e2e/validation.json)**。Node v24.21.0，验证器在临时副本执行 `npm run build`，Vite 转换 792 个模块，19.61 秒完成。端口 15479，三个 spec 共 14 项全过，0 跳过、0 重试后通过。包含 380px 窄屏单行、渐隐、滚动复位及其他快捷操作。已目视复核两张截图。[构建日志](astra-misc-search-ui/e2e/logs/build.log) 有既有 Sass 弃用和超过 500 kB 的分块警告。
- **[全量代码 L0 通过](astra-misc-search-ui/l0-full/validation.json)**。按验证器 `scanCodeSizes(ROOT)` 默认的五个代码入口复核 2,055 个文件，0 超过 20,000 B。组件 6,585 B，测试 13,478 B。工作区和暂存区空白检查、批次计划、排期和有效矩阵结构、B03 规则表、导出读者及 platform 禁止项扫描均通过。[原件记录](astra-misc-search-ui/originals.json) 中需求包、冻结脚本及 0.39.2 的字节数和 SHA-256 全部吻合。
- **扫描范围说明**。首次额外使用 [仓库根目录扫描](astra-misc-search-ui/l0/validation.json)，2,063 项中仅 `_intake/` 下原始脚本及三份 HTML 参考、`sources/` 下两份用户脚本超限。根目录扫描仍为 FAIL。核对差集后按验证器完整代码范围重跑，另两份范围外文件是根目录未跟踪的 advance.js 和 page-restore.js，均未超限。未改原件、门禁或阈值。

## 命令记录

以下为本轮 PowerShell 命令。证据目录已使用，复跑时另选新目录。首次负例在产品修改前执行。原件核对调用 `tools/lib/validation-runner.mjs` 的 `verifyOriginalRecord(ROOT)`。

```powershell
$b='artifacts/B03/circle-y123-20261218'
$e=Join-Path $b 'astra-misc-search-ui'
$l=Join-Path $b 'pending-user-requirements-20261219.md'
node tools/validate.mjs e2e tests/e2e/shell/topbar.spec.js --evidence "$e/red" -- --grep '128/457'
node tools/validate.mjs e2e tests/e2e/shell/topbar.spec.js tests/e2e/shell/654-r13-topbar.spec.js tests/e2e/shell/theme.spec.js --evidence "$e/e2e"
$cases=@('tests/unit/web/topbar-model.test.js','tests/unit/web/theme-state.test.js','tests/unit/b05/456-topbar-adjacent.test.mjs') + @(git ls-files 'tests/unit/web/*misc-search*.test.js' 'tests/unit/phase4/*misc-search*.test.mjs' 'tests/unit/misc-search/*.test.js'); $cliArgs=foreach($case in $cases){'--test';$case}; node tools/validate.mjs l1 --path src/web/shell/TopBarActions.vue --path tests/e2e/shell/topbar.spec.js @cliArgs --evidence "$e/l1"
node tools/validate.mjs l0 --path . --path src/web/shell/TopBarActions.vue --path tests/e2e/shell/topbar.spec.js --path "$b/report-astra-misc-search-ui.md" --path $l --path $e --path ledger/rules.jsonl --path src/server/platform/gallery-worker.py --evidence "$e/l0"
node tools/validate.mjs l0 --path src --path tests --path tools --path playwright.config.js --path vite.config.js --path src/web/shell/TopBarActions.vue --path tests/e2e/shell/topbar.spec.js --path "$b/report-astra-misc-search-ui.md" --path $l --path $e --path ledger/rules.jsonl --path src/server/platform/gallery-worker.py --evidence "$e/l0-full"
```

**状态**　入口图标修复完成，未发布。未运行 L2/L3，未对三站外网、文件移动、检索结果或导入流程作整体验收。未启动或重启生产服务，未修改生产库。证据目录的局部 Git 忽略规则排除本轮临时数据库和随机密钥。未暂存或提交。
