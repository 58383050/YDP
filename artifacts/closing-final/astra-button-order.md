# 画师列表站点按钮顺序修复

2026-12-14。按 Y、P、D 建档时，画师行现显示 P、Y、D。按 Y、P、D、P 建档时，Chrome 实测显示 P1、P2、Y、D，四个按钮分别指向建档序列中的第 2、4、1、3 个账号。未修改生产数据库，也未部署。

## 原件与成因

原件目录为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。

| 规则 | 原件与核对结果 | 运行证据 |
|---|---|---|
| seq 119 / G-CAND-126，seq 1004 同一决策 | `G_CURRENT_EFFECTIVE_CLEAN.json:770–773`、`UI_CHOICES_EFFECTIVE.json:83–86` 保留 P/Y/D 字母快捷入口，同平台稳定编号，身份与链接独立 | `tests/unit/b03/119-source-button-order.test.mjs:16,25`、`tests/e2e/artist-panel/panel-shell.spec.js:37,61–64` |
| seq 508 / G-CAND-529 | `G_CURRENT_EFFECTIVE_CLEAN.json:4641–4642` 明确换行时“P/Y/D真实链接与原有顺序均不改变” | `tests/e2e/artist-panel/row-state.spec.js:219` 验证两档布局，按钮顺序由上行 DOM 断言覆盖 |

`src/server/identity/repository.js:201` 按账号 id 读取。`src/server/artist-panel/query.js:71–81` 依次映射账号，健康信息也按原序并入。`src/web/artist-panel/ArtistRow.vue:84` 直接传入 entry.accounts。原 SourceButtons 只编号、映射和隐藏停用账号，跨平台顺序因此跟随建档先后。

[选择] 在 `src/web/artist-panel/SourceButtons.vue:86–92,154–165` 只对 row 模式的数组副本作稳定排序。相比改动服务端通用读取顺序，这样不会改变其他消费者、独立列表或原始数组。同平台保留读取次序，编号仍由 sourceLabels 依全部账号生成，停用隐藏不使后续账号改号。其他来源保持相对顺序。图片、名称、标签及抓取优先级均未改动。

## 红态与绿态

1. 修改产品前执行 `node --test tests/unit/b03/119-source-button-order.test.mjs`，结果 `tests 2 / pass 0 / fail 2`。首例期望 P/Y/D，实得 Y/P/D。第二例交错平台、隐藏停用账号及主页对应关系也失败。
2. 修复后执行 `node --test --test-concurrency=1 "tests/unit/b03/*.test.mjs" "tests/unit/b05/*-source-button-*.test.mjs" "tests/integration/artist-panel/*.test.*"`，结果 `tests 157 / pass 157 / fail 0 / skipped 0`。
3. Vite 重新构建至临时目录，使用 `tests/closing-10.playwright.config.mjs`，由 `tests/e2e/fixtures/m3-env.js:35–41` 建临时 SQLite 库。实际命令如下，结果 `11 passed (13.4s)`。

```powershell
$base = Join-Path $env:TEMP 'r275-astra-button-order-1214'
$env:R275_E2E_WEB_ROOT = Join-Path $base 'web'
$env:R275_E2E_SCREENSHOTS = Join-Path $base 'screens'
node node_modules/vite/bin/vite.js build --outDir "$env:R275_E2E_WEB_ROOT"
node node_modules/@playwright/test/cli.js test -c tests/closing-10.playwright.config.mjs --output "$base/results" --workers=1 tests/e2e/artist-panel/panel-shell.spec.js tests/e2e/artist-panel/row-state.spec.js -g 'panel-shell|508'
```

## 门禁与归属

改动前后需求包均为 `PASS_PACKAGE_CHECKS_ONLY`，四校验器及体积检查均通过。

| 命令或范围 | 实际输出 |
|---|---|
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B03` | PASS BATCH-TABLE B03 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2210 |
| src、tests 下钩子所列代码扩展名，长度 > 20000 B | CODE_COUNT=0 |

`node tools/export-contract.mjs --seqs 119,508,1004 --out "$base/contract.json"` 命中新增 119 用例。工具按文件名前缀检索，报告 missing 508、1004，两者由上述既有非数字前缀 E2E 实跑覆盖。仅查本次新增用例归属 `--seqs 119` 得到 `missing=0`。保留原 spec 的 CRLF，`git -c core.whitespace=cr-at-eol diff --check -- src tests` 退出 0。本次为相关测试回归，未跑全仓测试或作终局勾选。

## 第 2–5 项自证

2. **模块化**。排序与编号同属账号按钮展示，移除展示即无需这两项计算。未新增跨模块依赖、继承或可变状态持有者。组件 13747 B，单测 1592 B，浏览器用例文件 15670 B。
3. **禁止补丁套补丁**。只在既有组件生成视图模型时排序，服务端、数据库和 CSS 均无补排逻辑。
4. **禁止无调用判定**。rowRank 由行内比较器调用，letterOf 同时供排序和编号使用。其他来源浮层也使用 row 模式，同源账号始终保持原序。未新增公开接口或数据校验。
5. **修改空间**。按钮次序只由 ROW_ORDER 表示。修改次序无需调整账号查询、编号、链接、健康状态或来源优先级。
