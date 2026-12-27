# R275 第四阶段 L2 独立门禁复验 r2（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`report-astra-phase4-l2-fix.md`、当前维护台账、`docs/validation.md`
- 结论：**FAIL（指定 L2 门禁未通过）**
- 汇总：全量 Node `4190` 项中 `4176` 通过、`12` 失败、`2` 跳过、退出码 `1`；隔离构建退出码 `0`；`tests/e2e/waterfall` 全量 `116/116` 通过、`0` 失败、`0` 跳过、退出码 `0`；原件、批计划、有效排期、B05 批表、读者索引、20KB 扫描与 `git diff --check` 均退出码 `0`。

## 1. 范围、隔离与完整性

本轮只读产品与测试，未修改产品、测试、配置或矩阵，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。仅新增本报告、本轮证据目录，并在当前维护台账追加本轮状态。

- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`
- 快照根目录：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326`
- 正式全量 Node 快照：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\node-clean2\repo`
- 隔离构建/E2E 快照：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\build-e2e\repo`
- Node 数据目录：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\node\data\node-full-clean2`
- Node 临时目录：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\node\data\tmp-node-full-clean2`
- Node 图库根：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\node\data\library-clean2`
- E2E 数据目录：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\e2e\data`
- E2E 图库根：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\e2e\library`
- E2E 截图目录：`D:\tmp\r275-phase4-l2-gate-r2-clean-20261220-194326\e2e\screenshots`
- E2E 端口：`15199`；运行前监听数 `0`
- 浏览器：系统 Chrome `channel=chrome`（`C:\Program Files\Google\Chrome\Application\chrome.exe`，版本 `158.0.8127.108`）
- 运行时：Node `v24.21.0`，Python `3.10.3`
- 环境隔离：清除代理环境变量，设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_E2E_RUN_ROOT`、`R275_E2E_SCREENSHOTS`、`R275_E2E_WEB_ROOT`、`TMP`、`TEMP`；构建/E2E 使用快照内 `dist\web`
- 快照完整性：源码、测试、工具、配置等 `3226` 个输入文件在源工作树与两份快照间 SHA-256 完全一致，差异 `0`；快照复制跳过历史证据中的 Junction，避免展开 `node_modules`/`dist`。Node 快照排除了历史 `artifacts` 中会被 Node 测试发现机制误认的测试文件/目录；对应证据夹具 `28609` 个文件、源侧排除同类测试发现项后 `28611` 个文件（差额为被排除的 `test` 目录内文件），不计入正式测试库。构建/E2E 快照不携带无关历史 `artifacts`。
- 特殊路径说明：工作树根部的既存未跟踪 `NUL` 是 Windows 保留设备路径，无法读取哈希，已登记并跳过；不属于产品或测试输入。
- 诊断性中间运行：初次 Node 快照未排除历史证据目录，`node-full.log` 中出现的 `9` 个 `*.test.mjs` 目录错误与 `diag-801-test.mjs` 均来自 `artifacts` 历史副本，未计入正式结果；正式结果使用 `node-full-clean.log`。初次构建因 PowerShell 将 Sass stderr 警告提升为终止错误而中断，保留为 `build-attempt1.log`；随后以相同 `npm.cmd run build` 完整重跑，正式结果使用 `build.log`。

## 2. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node（清洁隔离快照，单用例 120s 上限） | `node --test --test-concurrency=1 --test-timeout=120000` | **1** | `4190` tests / `4176` pass / `12` fail / `2` skipped / `0` cancelled / `0` todo；runner `1524329.1527 ms` |
| 隔离构建 | `npm.cmd run build` | **0** | Vite `792 modules transformed`；`built in 16.60s`；保留 Vuetify Sass 弃用与 chunk 超过 500 kB 警告 |
| 瀑布流 E2E（隔离快照、端口 15199、系统 Chrome） | `node_modules\.bin\playwright.cmd test tests/e2e/waterfall --workers=1 --reporter=line,json` | **0** | `116` expected / `116` passed / `0` failed / `0` skipped / `0` flaky；JSON duration `152667.213 ms` |
| 原件与包结构检查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | **0** | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、`functional_tests_executed=false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | **0** | 记录 `1120`、批次 `13`、判断性归属 `64`；`PASS V1–V7` |
| 有效排期与矩阵结构 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | **0** | `14 PASS + 1 预期 SKIP`（S6 历史过渡）；有效条款 `2313`、来源覆盖 `1187`、原始 `1120/1120`、历史后发 `19/19`、最新裁决 `48` 行 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | **0** | T1–T7 PASS；表/计划 `153/153`；已实现 `118`、不涉及 `2`、待依赖 `25`、未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | **0** | `ZERO_READER 0` / `TEST_ONLY 75` / 通过 `2418`；`PASS ZERO-READER keys=2493` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | **0** | 无输出；超限 `0` |
| 工作树空白检查 | `git diff --check` | **0** | 无输出；无尾随空白或冲突标记 |
| 暂存区空白检查（补充） | `git diff --cached --check` | **0** | 无输出；暂存 diff 为空 |

## 3. 全量 Node 结果与剩余失败

正式输出位于 `node-full-clean.log`，结构化失败清单位于 `node-full-clean-failures.json`。

```text
ℹ tests 4190
ℹ pass 4176
ℹ fail 12
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 1524329.1527
```

两项跳过均未计为通过：

- `tests/integration/library/640-startup-library-scan.test.mjs:167`：`640 homepage and its static module respond while startup is reading an original`，清洁 Node 快照不含 `dist/web/index.html`（构建在独立快照执行）。
- `tests/integration/platform/504-gallery-verification.test.mjs:7`：`504 real X cookie through encrypted storage and native worker`，未设置 `R275_X_COOKIE_FILE`，未使用真实 X 凭据。

### 3.1 剩余失败（12 项）

| # | 测试 | 位置 | 客观错误 |
|---:|---|---|---|
| 1 | `888 详情页旋转按钮令可见图像顺时针 +90°（两次累计到 180°）` | `tests/integration/b12/888-preview-detail-rotates.test.mjs:8` | `locator.waitFor: Timeout 30000ms exceeded`；等待 `getByTestId('waterfall-masonry')` 可见超时（定位 `:24:47`） |
| 2 | `913 预览跨图切换后关闭，仍回到瀑布流原滚动位置` | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8` | `locator.waitFor: Timeout 30000ms exceeded`；等待 `getByTestId('waterfall-masonry')` 可见超时（定位 `:24:47`） |
| 3 | `945-archive-confirmed real Chrome review preserves user-confirmed archive` | `tests/integration/b12/945-archive-confirmed-chrome.test.mjs:27` | `locator.click: Timeout 10000ms exceeded`；等待 `getByTestId('panel-toggle')`（定位 `:94:42`） |
| 4 | `781 受限堆跨日启动在备份发布前可访问，日备完整` | `tests/integration/backup/781-cross-day-startup.test.mjs:47` | `AssertionError`：`404 !== 200`（定位 `:73:12`） |
| 5 | `746 F01 Masonry 仅真正当前视口卡 eager=true 挂载 GET，缓冲卡经 imminent 排程不抢跑` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js:199` | `AssertionError`：Masonry 模板未匹配 `/:eager="entry\.inViewport"/` |
| 6 | `80 桌面入口在解码器可用时进入正常运行态并返回可访问地址` | `tests/integration/image/80-desktop-entry-jxl.test.mjs:71` | `AssertionError`：`404 !== 200`（定位 `:86:10`） |
| 7 | `525 集成：同名不同稳定 ID 各自判定，重名不合并` | `tests/integration/misc-search/525-view-artist.test.js:46` | `AssertionError` / `deepStrictEqual`：实际 `not found/c.png`，期望 `c.png` |
| 8 | `526 再查单一权威：内容漂移后读面与推进面同结论，重判后旧结论被替换` | `tests/integration/misc-search/526-query-authority.test.js:52` | `AssertionError: 图内容变了仍能重判`；`0 !== 1`（定位 `:71:10`） |
| 9 | `526 同根复用：内容漂移的 open 批次仍是未完成任务，重新开始沿用同一批次` | `tests/integration/misc-search/526-query-authority.test.js:106` | `AssertionError: 漂移行仍有查询活＝同一未完成任务`；`false !== true`（定位 `:118:10`） |
| 10 | `three successful no-match sources are eligible, failures and verified images stay put` | `tests/integration/phase4/phase4-not-found-move-batch.test.mjs:59` | `AssertionError`：实际 `not found/sub/a.png`，期望 `sub/a.png`（定位 `:65:10`） |
| 11 | `repeated moves are idempotent and never overwrite the destination` | `tests/integration/phase4/phase4-not-found-move-batch.test.mjs:75` | `AssertionError`：`false !== true`（定位 `:79:10`） |
| 12 | `a complete cluster moves together while an incomplete cluster stays put` | `tests/integration/phase4/phase4-not-found-move-batch.test.mjs:84` | `TypeError: Cannot read properties of undefined (reading 'imageId')`（定位 `:88:70`） |

## 4. 构建与瀑布流 E2E

构建日志：`build.log`。Vite 输出 `792 modules transformed`，产物位于隔离快照 `build-e2e\repo\dist\web`；保留 Vuetify Sass 弃用警告与 `Some chunks are larger than 500 kB` 警告，退出码仍为 `0`。

E2E 使用隔离快照内的 `dist/web`，运行前 `15199` 端口无监听，系统 Chrome 通道为 `chrome`。JSON 报告统计：

```text
expected 116
passed   116
failed     0
skipped    0
flaky      0
```

E2E 日志出现启动夹具的 `no_eligible_port` 提示及 `NO_COLOR`/`FORCE_COLOR` 警告，不影响 116 项断言结果，未作为失败处理。

## 5. 原件、结构与体积门禁

原件检查为包结构检查（`functional_tests_executed=false`），不是业务功能验收；有效排期、批计划、B05 批表与读者索引是结构与覆盖检查，不是第四阶段业务语义验收。上述检查均退出 `0`，不能替代全量 Node 结果。

## 6. 证据路径

- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase4-l2-gate-r2.md`
- 快照与完整性：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/snapshot.json`、`snapshot-integrity.json`、`baseline-sha256.json`
- 全量 Node（正式）：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/node-full-clean.log`、`node-full-clean-result.json`、`node-full-clean-failures.json`
- 全量 Node（诊断性历史副本污染运行）：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/node-full.log`、`node-full-result.json`
- 构建：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/build.log`、`build-result.json`、`build-attempt1.log`
- E2E：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/e2e-waterfall.log`、`e2e-waterfall-report.json`、`e2e-waterfall-result.json`
- 结构与原件：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/original-check.log`、`verify-batch-plan.log`、`verify-schedule.log`、`verify-batch-table-B05.log`、`verify-readers.log`、`structure-gates-result.json`
- 体积与空白：`artifacts/B03/circle-y123-20261218/phase4-l2-gate-r2/size-scan.log`、`git-diff-check.log`、`git-diff-cached-check.log`

## 7. 结论与下一步

- **未通过**：第四阶段 L2 r2 仍不能收口；阻断项是正式全量 Node 的 `12` 项失败，退出码 `1`。
- **已通过**：隔离构建、完整 `tests/e2e/waterfall`、原件/结构门禁、20KB 扫描、`git diff --check` 与暂存 diff 检查。
- **未计通过**：2 项 Node 跳过；`tests/e2e/phase4/phase4-tag-badge-layer.spec.js` 当前仍不存在；`tests/e2e/phase4/phase4-card-badge-geometry.spec.js` 不在本次指定目录 `tests/e2e/waterfall` 内，未作为本轮 E2E 结果。
- **下一步**：主控按上述 12 项失败清单交 Astra 继续分类整改，保留两项跳过和缺失规格的独立状态；整改后重建隔离快照并重跑第四阶段 L2。不得用构建、E2E 或结构门禁通过替代全量 Node 通过。
- **边界**：本轮未修改产品或测试，未提交、未推送，未启动或重启生产服务，未修改 `.data/r275.db`，未批量暂存、清理或覆盖并行工作。
