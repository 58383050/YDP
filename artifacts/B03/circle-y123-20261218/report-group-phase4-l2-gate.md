# R275 第四阶段 L2 独立门禁（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`report-astra-phase4-remediation.md`、当前维护台账、`docs/validation.md`
- 结论：**FAIL（本轮指定 L2 范围未通过）**
- 汇总：全量 Node `4190` 项中 `4161` 通过、`27` 失败、`2` 跳过；隔离构建退出 `0`；`tests/e2e/waterfall` 共 `116` 项中 `106` 通过、`10` 失败、`0` 跳过；原件、结构、20KB 和 `git diff --check` 均退出 `0`。

## 1. 范围与隔离

本轮只读产品与测试，未修改产品或测试代码，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。仅新增本报告、本轮证据目录，并同步当前维护台账状态。

- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 结束工作树状态条目：`658`（含本报告）；暂存 diff：`0`；报告路径运行前不存在。
- 构建/E2E 主快照：`D:\tmp\r275-phase4-l2-gate-20261220-173129\repo`
- 正式全量 Node 快照：`D:\tmp\r275-phase4-l2-node-clean-20261220-181230\repo`
- Node 数据目录：`D:\tmp\r275-phase4-l2-node-clean-20261220-181230\data\node-full`
- Node 临时目录：`D:\tmp\r275-phase4-l2-node-clean-20261220-181230\data\tmp-node-full`
- Node 图库根：`D:\tmp\r275-phase4-l2-node-clean-20261220-181230\data\library`
- E2E 数据目录：`D:\tmp\r275-phase4-l2-gate-20261220-173129\e2e\data`
- E2E 截图目录：`D:\tmp\r275-phase4-l2-gate-20261220-173129\e2e\screenshots`
- 隔离构建物：`D:\tmp\r275-phase4-l2-gate-20261220-173129\repo\dist\web`
- E2E 端口：`15199`；运行前监听数 `0`；浏览器通道：系统 Chrome `channel=chrome`
- 运行环境：Node `v24.21.0`；Python `3.10.3`；系统 Chrome `C:\Program Files\Google\Chrome\Application\chrome.exe`
- 环境隔离：清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY` 及大小写变体；设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_PORT`、`TMP`、`TEMP`、`R275_E2E_WEB_ROOT`；快照不含 `.git` 和 `.data`。
- 快照完整性：正式 Node 快照与基线哈希比较，`snapshotChanged=0`、`sharedChanged=0`、非截图新增文件 `0`；并行活动在共享树新增的 `100` 个文件均位于 `tests/e2e/artifacts/` 截图目录，不属于产品/测试源码。

口径说明：

- 正式 Node 快照复制时排除了 `artifacts` 下的历史 `*.test.js` / `*.test.mjs` / `*.test.cjs` 副本（`artifactTestCopies=0`），与上一轮 L2 隔离口径一致。
- 首次快照误带历史 artifacts 测试副本，`node --test` 额外发现 3 项（2 通过、1 项因环境缺少 `rg` 报 `spawnSync rg ENOENT`）；该过程日志保留为 `node-full-with-artifact-tests.log`，不计入正式现行测试库统计。
- `tests/e2e/phase4/phase4-card-badge-geometry.spec.js` 存在，但不在本次指定的 `tests/e2e/waterfall` 目录中，因此本轮指定目录 E2E 未重复执行该规格；Astra 报告中的历史 PASS 不作为本轮结果。
- `tests/e2e/phase4/phase4-tag-badge-layer.spec.js` 当前工作树不存在；未将缺失规格记为通过。

## 2. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node（正式现行测试库，隔离快照） | `node --test --test-concurrency=1 --test-timeout=120000` | **1** | tests `4190` / pass `4161` / fail `27` / skipped `2` / cancelled `0` / todo `0`；runner 耗时 `1,536,745.57 ms`，进程耗时 `1,536,911 ms` |
| 隔离生产构建 | `npm.cmd run build` | **0** | Vite `792 modules transformed`；耗时 `18,571 ms`；存在 Vuetify Sass 弃用告警和 chunk 超过 500 kB 告警 |
| 瀑布流 E2E（隔离快照、端口 15199、系统 Chrome） | `node_modules\.bin\playwright.cmd test tests/e2e/waterfall --workers=1 --reporter=line,json` | **1** | `116` 项：`106` passed / `10` failed / `0` skipped / `0` flaky；耗时 `258,815 ms`（JSON duration `257,981.403 ms`） |
| 原件与结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、functional_tests_executed=`false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | **0** | 记录 `1120`、批次 `13`、判断性归属 `64`；`PASS V1–V7` |
| 有效排期 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | **0** | `14 PASS + 1 预期 SKIP（S6 历史过渡）`，fail `0`；有效条款 `2313` / 来源覆盖 `1187` 行 / 原始 `1120/1120` / 历史后发 `19/19` / 最新裁决 `48` 行 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | **0** | T1–T7 PASS；表/计划 `153/153`；已实现 `118` / 不涉及 `2` / 待依赖 `25` / 未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | **0** | `ZERO_READER 0` / `TEST_ONLY 75` / 通过 `2420`；`PASS ZERO-READER keys=2495` |
| 20KB 体积扫描（快照与共享树） | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | **0** | 无输出；超限 `0` |
| 空白检查 | `git diff --check` | **0** | 无输出；无尾随空白或冲突标记 |
| 暂存空白检查（补充） | `git diff --cached --check` | **0** | 无输出；暂存 diff 为空 |

口径边界：

- 原件检查是包结构检查（`functional_tests_executed=false`），不是业务功能测试。
- 有效排期、批计划、批表和读者索引是结构与覆盖检查，不是第四阶段业务语义验收。
- 构建成功不代表全量 Node 或 E2E 通过；本报告不将局部构建、结构门禁或历史定向 PASS 扩大为第四阶段 L2 通过。

## 3. 剩余失败项

### 3.1 全量 Node：27 项失败

原始日志：`phase4-l2-gate/node-full.log`；结构化失败清单：`phase4-l2-gate/node-full-failures.json`。

| # | 测试 | 位置 | 客观错误 |
|---:|---|---|---|
| 1 | 888 详情页旋转按钮令可见图像顺时针 +90°（两次累计到 180°） | `tests/integration/b12/888-preview-detail-rotates.test.mjs:8` | `locator.waitFor: Timeout 30000ms exceeded` |
| 2 | 913 预览跨图切换后关闭，仍回到瀑布流原滚动位置 | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8` | `locator.waitFor: Timeout 30000ms exceeded` |
| 3 | 945-archive-confirmed real Chrome review preserves user-confirmed archive | `tests/integration/b12/945-archive-confirmed-chrome.test.mjs:27` | `locator.click: Timeout 10000ms exceeded` |
| 4 | 781 受限堆跨日启动在备份发布前可访问，日备完整 | `tests/integration/backup/781-cross-day-startup.test.mjs:47` | `AssertionError` / `strictEqual` |
| 5 | R2C-04 src/web 公开面与死字段收窄 | `tests/integration/identity/schema-negative.test.js:211` | `AssertionError` / `deepStrictEqual` |
| 6 | 80 桌面入口在解码器可用时进入正常运行态并返回可访问地址 | `tests/integration/image/80-desktop-entry-jxl.test.mjs:71` | `AssertionError` / `strictEqual` |
| 7 | 526 继续：真实 SQLite 重开后，从被恢复的 closed 批次推进未决项，旧 no_match／failed 证据与检查点不丢 | `tests/integration/misc-search/526-batch-continue.test.js:82` | `AssertionError` / `deepStrictEqual` |
| 8 | 526 继续 HTTP：重开后按批次发现 → 推进 closed 批次，走真实路由不返回 400 | `tests/integration/misc-search/526-batch-continue.test.js:145` | `AssertionError` / `deepStrictEqual` |
| 9 | 526 集成：关闭不删原图、不删图库表、不碰旧状态文件 | `tests/integration/misc-search/526-batch-persist.test.js:114` | `AssertionError`: 用户目录内容不被改动 |
| 10 | 526 集成：内容变了不复用旧结论，重跑后按新内容重新判定 | `tests/integration/misc-search/526-batch-persist.test.js:296` | `AssertionError`: 旧结论作废，按新内容重判 |
| 11 | 526 集成：文件在批次存续期间消失 → 如实落 failed(file_missing)，不复用旧结论 | `tests/integration/misc-search/526-batch-persist.test.js:327` | `AssertionError` / `strictEqual` |
| 12 | 526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实 | `tests/integration/misc-search/526-batch-persist.test.js:345` | `AssertionError` / `deepStrictEqual` |
| 13 | 526 收尾：重开后仍有待办时可继续，并推进到只剩 no_match 后转为不可继续 | `tests/integration/misc-search/526-can-continue-closeout.test.js:76` | `AssertionError` / `deepStrictEqual` |
| 14 | 526 装配：杂图搜图端点经既有 createRoutes 暴露，不另开监听 | `tests/integration/misc-search/526-create-routes-wiring.test.js:13` | `createRoutes` 装配文本正则不匹配 |
| 15 | 526 恢复：只剩 no_match／conflict 的批次重开后进入可恢复列表，推进不再发查询 | `tests/integration/misc-search/526-restore-undecided.test.js:64` | `AssertionError` / `deepStrictEqual` |
| 16 | 526 恢复：恢复后的批次能继续推进 pending，且不重查既有的 no_match／conflict | `tests/integration/misc-search/526-restore-undecided.test.js:94` | `AssertionError` / `deepStrictEqual` |
| 17 | 84 HTTP 导出覆盖全部可迁移偏好键，值经预览与应用后逐字到达新环境 | `tests/integration/settings/84-preference-package-http.test.mjs:77` | `AssertionError` / `deepStrictEqual` |
| 18 | 648 重启恢复筛选模式与白名单按键值校验 | `tests/integration/waterfall/prefs-restart.test.js:13` | `AssertionError` / `deepStrictEqual` |
| 19 | M1 端点：GET /api/waterfall、GET /page、POST /refresh | `tests/integration/waterfall/routes.test.js:61` | `AssertionError` / `deepStrictEqual` |
| 20 | 456 下载与 S04 相邻（中间无其他项），七项入口全序唯一且运行时不可变 | `tests/unit/b05/456-topbar-adjacent.test.mjs:11` | `AssertionError` / `strictEqual` |
| 21 | B11-seq1106 无手动重启瀑布流入口，保留安全退出与受控自愈 | `tests/unit/b11/1106-no-manual-restart.test.mjs:9` | `AssertionError`: 右侧快捷区不得加入重启入口 |
| 22 | B11-seq8 无热门榜/作品池浏览入口且保留瀑布流外链 | `tests/unit/b11/8-no-popular-pool.test.mjs:9` | `AssertionError`: 右侧快捷区无热门或作品池入口 |
| 23 | 522 默认来源按配置顺序，三站都是真实接入：缺文件时报实际读取失败而非占位未接入 | `tests/unit/misc-search/522-source-order.test.js:64` | `AssertionError`: yande 缺文件应报实际错误 |
| 24 | 裁定三 前端展示层无绝对外部 URL 与其他网络 API；fetch/EventSource 只允许同源 /api 相对路径（静态扫描） | `tests/unit/platform/egress-whitelist.test.js:91` | `src/web/misc-search/misc-search-api.js` 其余 fetch 必须使用同源 `/api/` 相对路径（实际 `6`，期望 `5`） |
| 25 | 502 数据管理只从设置进入，不占七项顶栏快捷入口 | `tests/unit/web/502-single-data-entry.test.mjs:7` | `AssertionError` / `deepStrictEqual` |
| 26 | 84 服务端可迁移的每一项都有界面名称与消费面，未知键原样显示 | `tests/unit/web/84-preference-refresh.test.mjs:35` | `AssertionError`: `misc_search_root` |
| 27 | 458/108 右侧七项全序固定：画师→下载→S04→主题→全屏→设置→退出，运行时不可变 | `tests/unit/web/topbar-model.test.js:12` | `AssertionError` / `deepStrictEqual`（实际新增 `misc-search` 项） |

### 3.2 瀑布流 E2E：10 项失败

原始日志：`phase4-l2-gate/e2e-waterfall.log`；JSON 报告：`phase4-l2-gate/e2e-waterfall-report.json`；结构化失败清单：`phase4-l2-gate/e2e-waterfall-failures.json`。

| # | 测试 | 位置 | 客观错误 |
|---:|---|---|---|
| 1 | 612 仅显示本图源画师主页，站名使用实际回链 | `tests/e2e/waterfall/612-artist-shortcuts.spec.js:4` | `locator.toHaveCount` failed |
| 2 | 622 / 749 失败占位区仍打开作品详情 | `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:13` | `locator.toBeVisible` failed |
| 3 | 622 封面失败在卡内提示，经点击重试原位补齐 | `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:24` | `locator.toBeVisible` failed |
| 4 | 622 封面失败在卡内提示，经 cover-ready 原位补齐 | `tests/e2e/waterfall/622-cover-failure-placeholder.spec.js:24` | `locator.toBeVisible` failed |
| 5 | 654 / R-22 单点画师名独占勾选，回顶后可用复选框追加其他画师 | `tests/e2e/waterfall/654-selection-rebuild-top.spec.js:15` | `expect(received).toEqual(expected)` failed |
| 6 | 677/682 R-16 簇默认展开且连续，封面右上只显示本组数量 | `tests/e2e/waterfall/cluster.spec.js:19` | `locator.toHaveCSS` failed |
| 7 | 691 取图失败保持占位并给出如实原因（不渲染破图、不伪造成功） | `tests/e2e/waterfall/preview.spec.js:61` | `locator.toBeVisible` failed |
| 8 | 691 解码失败保持占位并给出如实原因（HTTP 200 但字节不可解码） | `tests/e2e/waterfall/preview.spec.js:70` | `locator.toBeVisible` failed |
| 9 | REQ-D019-1 预览内旋转：封面/预览同源，关闭不归零，退出放大归零 | `tests/e2e/waterfall/rotate-download.spec.js:146` | `Test timeout of 30000ms exceeded` |
| 10 | 2 无新增搜索模块 | `tests/e2e/waterfall/waterfall.spec.js:52` | 搜索匹配数实际 `1`，期望 `0` |

### 3.3 跳过与缺失项

全量 Node 的 2 项跳过均未计为通过：

- `tests/integration/library/640-startup-library-scan.test.mjs:167` — `640 homepage and its static module respond while startup is reading an original`：干净 Node 快照不含 `dist/web/index.html`（构建在独立构建快照中执行，按本轮命令顺序先 Node 后构建）。
- `tests/integration/platform/504-gallery-verification.test.mjs:7` — `504 real X cookie through encrypted storage and native worker`：未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据。

其他剩余事项：

- `tests/e2e/phase4/phase4-tag-badge-layer.spec.js` 缺失，未计为通过；需主控确认其归档/合入位置。
- 构建告警：Vuetify Sass 弃用告警、chunk 超过 500 kB；不属于本次退出码失败，但保留为 WARNING。

## 4. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase4-l2-gate.md`
- 正式全量 Node：`phase4-l2-gate/node-full.log`、`node-full-result.json`、`node-full-failures.json`
- 过程性初次 Node（含历史 artifacts 测试副本）：`phase4-l2-gate/node-full-with-artifact-tests.log`、`node-full-with-artifact-tests-result.json`、`node-full-with-artifact-tests-failures.json`
- 构建：`phase4-l2-gate/build.log`、`build-result.json`
- E2E：`phase4-l2-gate/e2e-waterfall.log`、`e2e-waterfall-report.json`、`e2e-waterfall-result.json`、`e2e-waterfall-failures.json`
- 结构与原件：`phase4-l2-gate/original-check.log`、`verify-batch-plan.log`、`verify-schedule.log`、`verify-batch-table-B05.log`、`verify-readers.log`、`structure-gates-result.json`
- 体积与空白：`phase4-l2-gate/size-scan.log`、`size-scan-shared.log`、`git-diff-check.log`、`git-diff-cached-check.log`、`diff-check-result.json`
- 快照与完整性：`phase4-l2-gate/snapshot.json`、`snapshot-node-clean.json`、`snapshot-integrity.json`、`snapshot-node-clean-integrity.json`、`baseline-sha256.json`、`baseline-sha256-node-clean.json`

## 5. 结论与下一步

- **未通过**：第四阶段 L2 当前不能收口；全量 Node 仍有 `27` 项失败，指定瀑布流 E2E 仍有 `10` 项失败。
- **已完成**：隔离构建、原件与结构门禁、20KB 扫描、`git diff --check` 和暂存 diff 检查均通过。
- **未计通过**：2 项 Node 跳过、缺失的 `phase4-tag-badge-layer.spec.js`、未在本次指定目录中重跑的 `phase4-card-badge-geometry.spec.js`。
- **未验收 / 未发布 / 未提交**：本轮未修改产品或测试，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`。
- **下一步**：主控将本报告中的 27 项 Node 失败和 10 项 E2E 失败交给 Astra 按既有授权分类整改；确认缺失 tag badge 规格的归档位置；修复后重新建立隔离快照并复跑第四阶段 L2，不得用本轮构建或结构门禁通过替代业务 L2 通过。
