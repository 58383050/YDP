SECOND_REVIEW_FULL: PASS/0

# B10 M3 收口二审

审核进行中。独立核对当前工作树，结论待各项取证完成后更新。

## S1 五条义务

原件路径下文以 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 为根。五条序号与原件映射均与 `ledger/BATCH_PLAN.csv` 一致。

| seq / 原件 | 逐段核对与运行证据入口 | 义务判定 |
|---|---|---|
| 84 · G-CAND-90，`G_CURRENT_EFFECTIVE_CLEAN.json:549–552` | `SettingsDrawer.vue:107` → `PreferencePackagePanel.vue:7,27,128` → `settings/routes.js:35–47` → `preference-package.js:61–119`。用户可独立导出、预览与应用。可迁移键覆盖高清缓存与快捷键，另带三套来源顺序。未来正式新增来源的启用以届时存在的设置为前提，当前来源注册按 S03-1 验收即启用（`platform/adapters/registry.js:133`）。包识别、值校验、未知项列示、冲突选中后覆盖均由 `plan` 与原子应用承载。导出只读 `TRANSFERABLE_KEYS` 和来源顺序，独立备份与保护仍走 `BackupPanel.vue`、`BackupRestoreList.vue` 与原备份域。格式号只核包兼容，没有应用升级入口。定向用例含 `84-preference-package-http.test.mjs`、`84-preference-preview-readonly.test.mjs`、`84-preference-consumer-contract.test.mjs`。连续导入的主题生效缺陷见 F-03。 | 不符 |
| 86 · G-CAND-92，`G_CURRENT_EFFECTIVE_CLEAN.json:561–564` | `crawl/task-routes.js:50–85` 保留逐键 GET/PUT 和限定 PATCH，`settings/routes.js:18–49` 全部路由无整体重置，`SettingsDrawer.vue:107` 保留 G90，数据设置仍由 `:115–116` 进入。`86-no-reset-all.test.mjs` 核逐项修改保留、无整体重置端点及界面入口。 | 已实现 |
| 502 · G-CAND-523，`G_CURRENT_EFFECTIVE_CLEAN.json:4565–4573` | `SettingsDrawer.vue:115–116` → `ExtensionOverlay.vue:28` → `DataSection.vue:3–4` → `DataManagementPage.vue:10–17`。备份管理走 `BackupPanel.vue:117`，导入与恢复在同一区且恢复走 `BackupRestoreList.vue:33`，单份检查走 `CheckPanel.vue:62`、双份比较走 `DiffPanel.vue` 的比较表单。`topbar-model.js:4` 仍列七项，`App.vue:23` 左侧为画师列表。`502-single-data-entry.test.mjs` 与 `502-restore-separation.test.mjs` 核入口和布局。其余原文段见下。 | 已实现 |
| 1079 · RUN-13，`DOMAIN_LOCKED.json:1` | G90/G92 取同一实现。G91 的 Ctrl+A 按当前结果、Shift 按锚点连选、Ctrl 单项切换，由 `ArtistRow.vue:129–136` → `PanelList.vue:123–149` → `panel-selection.js:6–19` 及 `hotkeys.js:87` 承载。G91 原文限定适合且允许多选的列表，右侧 `NotificationSidebar.vue` 是逐条通知操作面。瀑布流在 `resolveKey` 无登记作用域，卡片单图交互，`tests/e2e/artist-panel/selection.spec.js:219` 监听非法勾选与下载请求。G93 保留 `CardActions.vue:14` 原图定位，原图下载仍走 `download-actions.js`。`1079-keep-and-forbidden.test.mjs` 扫描全仓生产路由和界面，核壁纸复制、图片导入/同步、版本检查缺席。G90 部分沿用 F-03。 | 不符，沿用 F-03 |
| 1105 · S12，`S_CURRENT.json:1` | `TopBar.vue:183,217` → `ExitConfirmDialog.vue:9` → `exit-flow.js:34–55`，确认后退订当前 SSE，失败恢复并展示结果。`lifecycle/routes.js:31–64` 清服务端 SSE、等 API 排空、经 `http/routes.js:176–184` 关闭受控登录浏览器、停日备和排空导入，然后停监听且在响应发出后退出进程。`1105-exit.test.mjs:25` 对真实子进程、SSE 与退出后端口实测，`:349–363` 验证浏览器进程结束和失败可重试，另有恢复用例与 `1105-exit-confirm.test.mjs` 前端确认及会话断开用例。 | 已实现 |

**502 其余三个原文段。** `DataManagementPage.vue:57–75` 进入只拉备份列表，恢复、导入、检查和比较各以本区按钮启动。`ImportPanel.vue` 继续使用原受控导入协议，`wiring/import-domain.js:19–30` 保留快照校验链，`MigrationPanel.vue` 保留既有独立迁移接口。全量 TAP 182/183 验证检查与比较均只读，188 验证临时任务排除，529/530/533 验证安全快照、事务回滚与快照失败阻断。日常备份保留配置仍通过 `BackupPanel.vue:175` 持久化。`DataManagementPage.vue:44–53` 使用全局明暗令牌，`ExtensionOverlay.vue:164` 新过渡为 `150ms ease-out`，数据管理页没有新增过渡。此次没有用旧实现或冻结脚本替代新版证据。

**F-03 · 连续导入后迟到的主题响应覆盖最新生效值，`REVIEW.md` §1.2。** `PreferencePackagePanel.vue:141–145,165–179` 在成功回执后异步发起主题重读，随后重新开放应用操作。`theme-state.js:17–26,43–46` 接到每个响应即写入全局主题，无请求顺序约束。先导入深色，首个 GET 已取到 `dark` 但响应延迟。接着导入亮色，第二个 GET 返回 `light` 且显示亮色。首个响应到达后覆盖当前显示为深色。针对同一生产函数组合和调用顺序独立运行 `node D:/tmp/b10-m3-second-9a196e48/theme-late-read.mjs`，实测 `LATEST_READ=light THEME_AFTER_DELAY=dark`，退出 1，`AssertionError: true !== false`。缺陷是生效主题与已成功导入的最新设置不一致，两个 seq 共用 G90，计一项阻断。

## S2 锚点与定向用例

逐个以 `Get-Content -LiteralPath <文件> -Encoding UTF8` 读取指定行并核对施工报告 A、F 两节。F 节对 502 保留的原锚点 `DataSection.vue:4 / :5` 实为挂载和闭合标签，现锚点 `:3 / :4` 分别为按钮和唯一挂载，A 节与 `fill.json` 也都指向现锚点。

| seq | A 节锚点 | F 节摘录 |
|---|---|---|
| 84 | 11 处均定位到包服务、路由或界面构件 | 11 处均可在对应行找到 |
| 86 | 4 处均定位到实际路由或挂载 | 3 处逐字匹配，另 1 处见 W-01 |
| 502 | `DataSection.vue:3–4`、`DataManagementPage.vue:10–17`、`topbar-model.js:4` 均正确 | 现锚点摘录对应实际行 |
| 1079 | `panel-selection.js:6 / :11`、`hotkeys.js:11 / :87` 均定位到所述符号 | 4 处均逐字匹配。生产点击语义另核 `PanelList.vue:123–149` |
| 1105 | 12 组均对应退出链实体 | 12 组摘录均可在对应行或区间找到 |

**W-01 · 引文错行。** `artifacts/B10/m3-closeout-build.md:169` 将 `method: 'PUT',` 作为 `src/server/crawl/task-routes.js:60` 摘录。实际 `:59` 是 `method: 'PUT',`，`:60` 是 `path: '/api/ui-prefs/:key',`。`:59–60` 同属一个路由对象，A 节的 `:60` 可定位正确端点，账目 `fill.json:20` 所引 `:52` 也能定位同一逐键接口。按 `REVIEW.md` §1.1，摘录精度缺陷归 WARNING。

定向复跑命令为 `node --test --test-concurrency=1 --test-reporter=tap <该 seq 的 unit 与 integration 文件>`。逐组退出码均为 0，日志在隔离根 `logs/targeted-<seq>.log`。

| seq | `# tests` | `# pass` | `# fail` | `# skipped` |
|---|---:|---:|---:|---:|
| 84 | 31 | 31 | 0 | 0 |
| 86 | 3 | 3 | 0 | 0 |
| 502 | 4 | 4 | 0 | 0 |
| 1079 | 4 | 4 | 0 | 0 |
| 1105 | 19 | 19 | 0 | 0 |

**W-03 · 分组计数抄录。** 施工报告第 22 行的 1105 `16 + 4 + 1` 与逐文件用例数有差异。`1105-exit.test.mjs` 实际有 14 个 `test(` 声明，另两文件分别为 4 和 1。独立运行总数 19 与施工报告实际 TAP 数相符。

## S3 B10 账目与依赖

直接解析 `artifacts/B10/fill.json` 和 `artifacts/B10/rule-table.md` 的 seq、状态列。两侧均为 19 个相同键，逐键状态一致，分布 **15 已实现／4 待依赖／0 待填**。独立复跑 B10 校验器输出 `统计：已实现 15 / 待依赖 4` 和 `PASS BATCH-TABLE B10`。账目中的测试文件均可定位，532 的 `preview.spec.js（694）` 尾注指测试编号，文件为 `tests/e2e/waterfall/preview.spec.js`。

| seq | `fill.json` | `rule-table.md` | 实际指针 | 依赖内容 |
|---|---|---|---|---|
| 514 | `:45–48` | `:17` | `@B04`、`@B12` | 正常抓取访问调用标签优先级写入 |
| 515 | `:56–59` | `:18` | `@B04`、`@B12` | 下次访问按新优先级写入标签 |
| 516 | `:67–70` | `:19` | `@B04`、`@B12` | 验收来源进入访问写入链 |
| 532 | `:113–116` | `:25` | `B06`、`B12` | 封面样本变体取图 |

`ledger/SCHEDULE.md:17–25` 有 B04、B06、B12 三个有效批次。用 `rg -n 'applyTagsFromVisit' src/server tests/integration/settings` 实读，`metadata.js:46 / :63` 提供接口，`515-save-takes-effect.test.mjs:34` 调用，生产端暂未接线。`artifacts/B10/m2-closeout.md:13` 已登记该缺段归 `@B04/@B12`。532 的两枚结构化值在生成表中显示为 `@B06`、`@B12`。

**F-01 · 收口依赖指针与派单目标不符。** S3 将允许的目标列为 `@B06`／`@B12`。用 `$rows = (Get-Content artifacts/B10/fill.json -Raw -Encoding UTF8 | ConvertFrom-Json).rows; 514,515,516 | ForEach-Object { "$($_): $($rows.$_.depends -join ', ')" }` 可复现三行均为 `@B04, @B12`，定位见上表。三个 `@B04` 是同一标签访问依赖，归一项阻断。现有归属指向真实批次，且与标签访问的实际缺段一致。去向是否应调整需要先确认 S3 对既有 `@B04` 的裁定。

## S4 隔离运行门禁

验证根 `D:/tmp/b10-m3-second-9a196e48`，源码、依赖和账目复制到 `candidate/`。Node `v24.21.0`，Python `3.10.3`。runner 使用独立临时目录和用户目录，Node 网络连接仅允许回环，测试只使用临时库与模拟数据。逐项原始日志在 `logs/`，结构化结果在 `gate-results.jsonl`。

| 验证 | 退出码 | 实际输出 |
|---|---:|---|
| `node --test --test-concurrency=1 --test-reporter=tap` | 0 | `1..2226`，`# tests 2226`，`# pass 2225`，`# fail 0`，`# cancelled 0`，`# skipped 1`，`# todo 0` |
| `node node_modules/vite/bin/vite.js build` | 0 | `743 modules transformed`，`✓ built in 16.48s` |
| `src/`、`tests/` 文件体积，按 `.git/hooks/pre-commit` 后缀与排除规则，以 20000 B 为上限 | 0 | `CODE_COUNT=0`，最大 `526-batch-persist.test.js` 为 19912 B |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`，`G=536`，`nonG=572`，`zip_compared=true` |
| `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0 | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B10` | 0 | `统计：已实现 15 / 待依赖 4`，末行 `PASS BATCH-TABLE B10` |
| `node tools/verify-readers.mjs` | 0 | `PASS ZERO-READER keys=1743` |
| `node tools/export-contract.mjs --seqs 52,84,86,502,504,514,515,516,527,528,529,530,531,532,533,534,535,1079,1105` | 0 | `SNAPSHOT modules=434 seq=211/19 missing=0 state=19 out=artifacts/B05/m5/build/contract-snapshot.json` |

全量计数与施工席完全一致。唯一跳过项为 TAP 1661「r5 B1 监听不过」，用例自身在端口场景无法构造时跳过。Vite 发出包块大小提示，构建退出码为 0。

## S5 结构与候选边界

| 检查 | 审核取证 |
|---|---|
| 依赖方向 | `settings/routes.js:1–2,8` 经包服务公开工厂装配，`preference-package.js:13,54,74` 经偏好目录导出与优先级服务签名交互。`PreferencePackagePanel.vue:37–42` → 偏好刷新模块、store 与主题函数，数据管理容器 → 各分区，退出路由 → 注入的 `stream`、生命周期清理及 server hook。上述消费方通过导出、组件事件或显式注入调用。 |
| 单一职责 | 去掉偏好包即包格式、兼容校验、冲突决策和应用后界面回读一起失去调用。去掉快捷键即按键规范、校验、当前键位读写及作用域匹配一起失效。去掉数据管理页面即容器和分区编排一起失效。`BackupRestoreList` 以恢复操作为边界，`BackupPanel` 管备份生成、目录、保留和导出。去掉退出协议即确认、SSE 排空与退出锁一起失效。仅测试消费的迁移后导出见 F-02。 |
| 组合 | `git diff HEAD -- src tests` 的新增行未命中 `extends`，对新增文件也扫描继承语法。现有 `rename-undo.js`、`exit-flow.test.js` 的两个继承均为基线代码。 |
| 状态登记 | `hotkeys.js:25–27` 登记 `current`／`reads`，局部写入限 `loadBindings`、`saveBindings`，消费方经 `getBindings`／`resolveKey`。`lifecycle/routes.js:24–27` 的退出锁由路由写入，导入域只通过 `busyCount` 读。`platform/accounts/login.js:95–98` 的会话、在途状态与退出标志在同一登录域内管理，经 `shutdown` 接线。`theme-state.js:8–9`、`exit-flow.js:7` 为旧状态，早在 `ledger/legacy-audit.md:131–132` 登记，模块内无新增状态，源码注解与快照覆盖差异见 W-02。 |
| 单文件体积 | 按 hook 后缀与排除规则量尺，结果见 S4。 |

**F-02 · 新增兼容导出只供测试消费，`REVIEW.md` §1.4。** `src/web/shell/hotkeys.js:5–8` 将默认表迁往 `src/shared/hotkey-bindings.js:3` 后，新增 `export { DEFAULT_BINDINGS }`，注释明确保留原导出。独立扫描 `src/` 和 `tests/` 中指向 `hotkeys.js` 的具名 import 得到 `src DEFAULT_BINDINGS 0`、`tests DEFAULT_BINDINGS 11`，可用 `rg -n 'DEFAULT_BINDINGS' src tests` 复核各命中。生产校验已直接从 `src/server/platform/ui-pref-catalog.js:10` 引入共享定义，前端 `current` 也在 `hotkeys.js:5,26` 直接读同一来源。测试继续经过旧导出，导致仅为测试保留了一层公开面。`FIXED_MOUSE_BINDINGS` 同样只有测试读者，但定义早于本轮，1079 的生产语义另由 `PanelList` 的实际点击链验证。

**W-02 · 旧状态源码登记未同步。** `theme-state.js:8–9` 与 `exit-flow.js:7` 的既有持有者可在 `ledger/legacy-audit.md:131–132` 找到，源文件没有 `@state-holder`。B10 复用了主题持有者，关闭链继续使用既有退出状态。按本轮对新增状态的核对口径记录差异。后续按项目的存量整改口径处理。

**候选边界。** `node D:/tmp/b05-fp.cjs` 在工作树与隔离副本均输出 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与施工报告第 7–8 行的收口开工和收工指纹均一致。Git `HEAD` 为 `797ed3bc5ea5181bf97aa646772b1262f803bd04`（B10 M2）。以 HEAD 为基线运行 `git diff --name-status HEAD -- src tests` 得 44 个已追踪改动，另有 31 个未追踪文件。以施工取证指纹为基线，当前 `src/`、`tests/` 内容一致。仓库仍保有尚未提交的 M3 候选，`git status` 对 HEAD 的范围不限于 `artifacts/`。

## S6 批次第一段收口

B10_M3_CLOSEOUT_SECOND: PASS 0 / FAIL 0
