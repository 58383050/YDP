# CLOSING-6 · R-18 · seq 653

## 实现与可运行证据

| seq | 义务 | 实现位置 | 可运行证据 |
| --- | --- | --- | --- |
| 653 | 严格模式按画师和作品关联的 Y/P/D 标记过滤已看，同时排除在盘原图 | `src/server/waterfall/filter.js` 的 `applyBoundary`、`applyDownloadFilter` | `tests/integration/waterfall/653-r18-filter-modes.test.mjs` 的 SQLite 视图用例，含 Y 展示、D 日期命中边界的跨站作品 |
| 653 | 宽松模式放开 DPY 历史边界，仅按已取得过滤，含已删除原图 | `src/server/waterfall/order.js` 的 `orderKeys` 与 `src/server/waterfall/filter.js` 的 `applyDownloadFilter` | 同一集成用例的宽松分支。 `tests/unit/waterfall/filter.test.js` 另验证合格补回的已删除原图在宽松模式仍隐藏 |
| 653 | 右下角单个胶囊切换红色「仅看未下载」和灰色「仅排除已下载」，每次切换无锚重建并回顶 | `src/web/waterfall/ViewFilterControl.vue`、`src/web/waterfall/WaterfallPage.vue` 的 `onStrictChange` | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js` 的「653 切换严格和宽松各重建一次并回顶」 |

- [选择] 未保存过筛选偏好时用宽松模式展示，首次点击切到严格。这样首屏胶囊与实际筛选一致，保留较大的可见范围。另一可行选择是默认严格。已保存的模式按原偏好恢复，直接调用未指定 mode 的视图接口仍保留原入口。
- 严格模式沿用 GM-093 对合格补回的突破规则与 DPY 边界作品本身的例外口径。宽松按 R-18 的 `owned !== 1` 判定。黑名单和发布准入沿用原有入口。
- [选择] 色值取现有 Vuetify 2 的红色 `darken-3`、灰色 `darken-2`，圆角取冻结原件第 66 行已有的 20 px。另一可行选择是使用截图精确取色，本次可读取材料中没有找到 R-18 参考截图，视觉取证使用 Chrome 的文案、色值、圆角和实拍。

## 红态与门禁

- 红态 Node 定向验证 9 项，6 通过、3 失败。原严格模式漏掉跨站已看作品，边界纯函数只查展示来源，原宽松模式放行合格补回中的已下载作品。
- 红态 Chrome 检出原界面缺少新文案。再次验证时，已渲染双胶囊的中间构建仍把在盘原图带入无偏好首屏。
- 绿态定向 Node 12 项通过，0 失败。需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。
- 最终全仓 `node --test --test-concurrency=1` 出口 0，共 2645 项，2644 通过、0 失败、1 跳过。完整日志在 `D:/tmp/r275-r18-serial-46104.log`。此前归属快照曾被测试目录的负向扫描计入，已移至临时目录。针对手工装配 Vue 脚本的 750 夹具补齐模式枚举注入，750 和 1105 退出用例均在最终全仓运行中通过。
- 规模核查 `CODE_COUNT=0`。四校验器末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1871`。
- `node tools/export-contract.mjs --seqs 653 --out tests/.r18-run/contract-snapshot.json` 实测 `SNAPSHOT modules=458 seq=271/1 missing=0 state=21`，快照随后移至 `D:/tmp/r275-r18-contract-41756.json`。
- `vite build` 出口 0，构建写入临时目录。Chrome 使用该构建、隔离的测试库和回环地址。临时 Playwright 配置沿用仓库 Chrome 项目，仅取消多余的共享 webServer，各用例以自己的服务为准。
- `node node_modules/@playwright/test/cli.js test` 相关 10 个 spec 共 89 项通过、0 失败，包含筛选切换、筛选失败恢复、勾选回顶、分页竞态、真实重启、设置导入、封面与预览回归。完整日志在 `D:/tmp/r275-r18-evidence-42368/chrome-complete.log`。实拍 [严格模式](../../tests/e2e/evidence/r18/strict.png) 与 [宽松模式](../../tests/e2e/evidence/r18/lenient.png)。

## 项目最高要求自证

1. 功能完整。上表逐项登记 seq 653 的实现位置、实库视图断言和 Chrome 控件验证。
2. 模块化。筛选规则留在瀑布流服务端，顺序投影消费筛选和既有日期接口，组件只处理模式展现与点击。集成用例脱离浏览器运行。新增逻辑使用纯函数和局部变量，组合装配继续使用原有注入面。
3. 禁止补丁套补丁。首屏、刷新、分页与相似排序共用既有瀑布流投影，本次改动落在原筛选链与原按钮组件。
4. 禁止无对象的校验。分支消费实际模式、来源与标记。此次新增的可见 UI 属性用于实际点击与回归取证。
5. 修改空间。下载判定复用原有两个谓词，浏览历史复用 `seenStateOf`，胶囊用当前模式决定文案、颜色和切换目标。
