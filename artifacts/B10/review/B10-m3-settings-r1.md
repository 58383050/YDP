FULL_REVIEW: FAIL

# B10 M3 设置完整候选 · r1 独立审核

六项阻断（F01–F06）。全量 Node 复跑另确认四项候选新增门禁失败。

## 范围与候选

B10 seq 84、86、502、1079、1105 及直接消费方。派单候选 `FILE=1211 BYTES=86191 SHA=7e463474533a48e6b1a8bf55e9f837b1b170417d13a6f84298329eef03710b00`。

## 逐条核验与门禁

### 候选锁定与第一轮实测

- 仓库与 `D:/tmp/b10m3r1-1229` 隔离副本分别执行 `node D:/tmp/b05-fp.cjs`，均为 `FILE=1211 BYTES=86191`、`SHA=7e463474533a48e6b1a8bf55e9f837b1b170417d13a6f84298329eef03710b00`。隔离副本没有复制仓库 `.data`、本地浏览器配置或 Git 目录。
- 5 seq 与附带 812 回归共 10 个 Node 文件，`node --test` 定向运行 47 pass / 0 fail。原件包哈希 `PASS_PACKAGE_CHECKS_ONLY`，代码体积 `CODE_COUNT=0`，归属快照 `modules=432 missing=0 state=18`。
- 已读 `ui-red.md`、`ui-build.md`、`ui-change-declaration.md`、后端执行与主控复测报告及退出链 r5。执行席 `uv_spawn` 的记录属于当时的环境故障。界面声明未列 `preference-refresh.js`，实际界面施工单 `artifacts/dispatch/B10-m3-ui-build.md:17` 明列该路径。保留两处登记差异的事实。

### seq 502 · G-CAND-523（Chrome 第一轮）

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4566` 规定设置内单一入口、页内四区、进入只读，并保留原备份事务与恢复契约。独立 Chrome 四项通过。`tests/e2e/settings/502-data-management-entry.spec.js:8` 查顶栏零独立入口、抽屉入口唯一、四区和零写；`:44` 验证显式恢复按钮发原 `POST /api/backup/restore`，请求体精确到 `{file}`，且 409 与成功反馈可区分。`502-data-management-sections.spec.js:20` 验证操作可达及轮询期零写；`:31` 实测导入与恢复分区转绿。四区截图在隔离副本 `D:/tmp/b10m3r1-1229/artifacts/B10/m3/502-sections.png`。

### seq 84 · G-CAND-90（Chrome 第一轮）

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:549`。独立 Chrome 的 84 九项通过，包括浏览器实际下载并解析 JSON、文件预览、冲突默认不选、取消及关闭抽屉零写、只应用所选冲突、未知项跳过、无效格式及值拒绝、应用失败保留输入，以及正常受支持值的主题、键位、列数、严格值、黑名单、显示、缓存输入与来源排序实时刷新。结合 `84-preference-package-http.test.mjs`，验证了真实组合根和排序改名联动。以下继续核对导入兼容边界、恢复实库、直接消费方与全量红态归因。

### seq 84 / 1079 · 已复现缺陷

**F01 · 跨层契约断裂 / 义务失真（§1.1、§1.2）。偏好包将不完整键位表标为可应用，落库后活跃键位回退默认。** `src/server/settings/preference-package.js:81-84,106-125` 的包验证调用 `src/server/platform/ui-pref-catalog.js:101-113`，它允许只含一个动作的表。界面读取方 `src/web/shell/hotkeys.js:85-98` 要求全表，发现缺项直接重设默认并回 `ok:true`。独立 Chrome 探针 `review-r1-probes.spec.js:10`：本机已生效自定义 N，选包仅带 `{ "preview.next": "Z" }`，预览通过，明确勾选后库中为 Z、界面为 ArrowRight，界面报「已应用 1 项」。同类支持值入口须与实际消费契约逐项对照，覆盖主题、严格模式、列数和动作完整性、可用键位及同作用域冲突。以已有有效偏好不被非法包破坏、刷新值与落库值一致为收口断言。

**F02 · 跨层契约断裂 / 静默覆盖（§1.1、§1.2）。偏好刷新后，保存单组来源草稿会回滚用户没有编辑的其他组。** `src/web/shell/settings-extension/SourcePrioritySection.vue:97-109` 在任何组有草稿时保留整套旧 `draft`，却替换整套 `saved`；`:160-168` 保存整套 `draft`。探针 `review-r1-probes.spec.js:38`：仅移动图片组 X，选择保留草稿，导入只改变名称组为 `X,Y,D,P`，应用状态成功且库已更新。回来源页保存图片组草稿，名称组无编辑却持久回到 `Y,D,P,X`。违反仍有效的 G536（seq 515）「未变更的组保持既有已保存值」。应保存用户实际编辑和明确提交的组，同时保留已导入的其他组。继续核查同类整组刷新和保存。

**F03 · 需求义务缺失（§1.1）。成功导入一条键位变化会丢弃另一条未保存的键位草稿。** `src/web/shell/SettingsDrawer.vue:237-243` 以 `this.draft = getBindings()` 整体覆盖编辑草稿。探针 `review-r1-probes.spec.js:25`：未保存关闭预览键 Q，导入的完整包只改下一张为 N；确认覆盖后下一张为 N，未编辑的关闭预览项草稿从 Q 回退 Escape。界面施工单 `artifacts/dispatch/B10-m3-ui-build.md:22` 要求刷新只触及已应用项且保留草稿。按动作的已存值和草稿变化核对同类控件。

以上探针断言复现现象，其 `3 passed` 表示三条缺陷均复现。脚本与截图位于 `D:/tmp/b10m3r1-1229`，执行 `node node_modules/@playwright/test/cli.js test --config review-chrome.config.mjs review-r1-probes --output=chrome-probe-output`。

**F04 · 只读预览依赖试写 / 重复写路径（§1.1、§1.4）。** 选文件触发 `src/web/shell/PreferencePackagePanel.vue:114-124` 的预览，并经 `src/server/settings/routes.js:32-34` 到 `preference-package.js:54-65,86,106-108`。它创建第二个无名称回调的解析器，调用写方法再强制回滚。`src/server/platform/priority.js:100-114` 确实逐组执行更新；应用时 `preference-package.js:91,113-123` 在同一事务中再验证并写入同一排序。隔离副本 `node review-preview-sqlite.mjs` 对本机原样导出包执行预览，输出 `updates:9, equalExport:true`，开启 SQLite `query_only` 后报 `attempt to write a readonly database`。因此持久结果保持不变，预览实际进入写事务并更新九行。当前持久断言无法检出。收口断言为预览零写语句且复用正常排序校验契约，明确应用继续通过单一写入口。

**F05 · 新增私有字段依赖（§1.3）。** `src/web/shell/PreferencePackagePanel.vue:135-144` 正常应用成功时读取 `this._isDestroyed` 决定是否继续写本组件结果。Vue 2.7 源 `node_modules/vue/src/core/instance/lifecycle.ts:58,129` 在内部初始化、写入该字段，组件当前通过该内部字段跨过框架生命周期契约。组件现已有公开 `beforeDestroy` 钩子（`:79-81`）。范围限新增偏好包调用点。同类存量的读法留在当前变更之外。

### seq 502 · 恢复实库与职责复核

- 回环 Chrome 使用实际 `src/server/main.js`、实际备份与恢复路由、临时 SQLite。`review-r1-real.spec.js:28` 先备份画师 901，再写入 902。打开页没有写请求，点恢复所得 `200`、marker 存在，活库仍是 901/902。用户显式重开进程才应用恢复，活库只剩 901，生成恢复前安全副本，marker 消失。`src/server/backup/routes.js:75-81`、`src/server/backup/restore.js:27-58,125-165` 是原服务链。`DataManagementPage.vue:10-14` 仍保留备份、校验、比较与 G-CAND-538 的图库位置迁移，后者为独立有效义务。恢复保持点击选定文件登记、原错误反馈和下次启动安全替换。
- **F06 · 单一职责（§1.3）。** `src/web/settings/ImportPanel.vue` 的唯一生产调用方为 `src/web/settings/DataManagementPage.vue:11,22`。`ImportPanel.vue:3-44,63-79,87-97,120-151` 独立承担合并导入的文件、预览、确认、轮询和队列状态，消费 `/api/import/*`；`:45-58,99-119` 独立渲染候选列表并发 `/api/backup/restore`，持有独立 `restoreMessage`。移走合并导入，恢复列表、请求及反馈原样可运行，且反过来也成立。G523 要求两个业务在同一分区，分区的组合可保留，两套请求和状态各自只应归属一个业务。

### seq 86 · G-CAND-92

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:561`。`tests/integration/settings/86-no-reset-all.test.mjs` 三项全绿，单项修改不改其余设置，设置路由及设置界面无整体重置入口。已有主题、键位逐项表、列数、缓存、显示选项、来源优先级与独立偏好包仍可达。禁项和原入口保留段通过，G90 的兼容与草稿问题由 F01–F04 约束。

### seq 1079 · RUN-13

原件 `DOMAIN_LOCKED.json:1` 的 RUN-13，G90/91/92/93 见 `G_CURRENT_EFFECTIVE_CLEAN.json:549-570`。`1079-keep-and-forbidden.test.mjs` 四项通过。`ArtistRow.vue:127-135` 将真实鼠标修饰键传给 `PanelList.vue:123-149`，列表处理 Ctrl+A 当前范围、Shift 锚点范围和 Ctrl 单项切换。`tests/e2e/artist-panel/selection.spec.js:62,80,97,133,219` 的真实 Chrome 复测通过，包括瀑布流三种组合键无多选或批量下载，以及逐项改键和重载恢复。左、右侧栏要求适用具备多选语义的列表，右侧现有通知卡处置及下载操作仍走各自的现行交互。对前后端禁项扫描，未命中壁纸复制、图片导入/同步、版本检查入口。G90 的兼容问题同 F01–F04，影响 RUN-13 的保留义务。

### seq 1105 · S12 与组合根

原件 `S_CURRENT.json:1` 的 S12、S12-A。退出独立复审 r5 `SCOPED_REVIEW: PASS`（25 pass / 0 fail）；本轮复跑两份退出集成用例与 `1105-exit-confirm.test.mjs`。`TopBar.vue:38-44,183` → `exit-flow.js:32-55` → `http/routes.js:176-186` → `lifecycle/routes.js:33-64` 接通确认、前端断 SSE、后端排空并等受控浏览器、停止日备、等待导入、响应完成后进程退出。仍在启动或校验中的登录流程、清理失败重试、导入不抢跑、迟到响应均有定向测试。附带 812 账号 UID 透传两用例通过。

实体 Chrome 客户端另经回环真实服务做取消及确认，取消 `/api/exit` 为 0 次且健康检查仍成功，确认 1 次 POST、`{"ok":true}`、受测实际 Node 进程 exit 0、原端口结束监听。重启由审核探针明确发起以验证 502，定向 1105 真实进程用例覆盖未自行拉起。实体 Chrome 测到的是操作端，受控登录 Chrome 进程树仍采用 r5 的替身及系统进程探针证据。本轮未用真实登录凭据。

## 门禁与红态归因

| 验证 | 实测 |
| --- | --- |
| `npm.cmd run build` | exit 0，741 modules，Sass 弃用和包体积提示。日志 `build-review.log`。 |
| 五 seq ＋ 812 定向 `node --test` | 47 pass / 0 fail。可从 `directed-review.log` 核对 10 个用例文件的输出。 |
| Chrome `84-preference 502-data-management` | 13 pass / 0 fail。另有两个真实组合根探针通过，分别覆盖 84 下载、预览、取消、应用与实时主题，以及 502 恢复、1105 取消和确认。真实组合根探针无路由桩，日志 `chrome-real-pref.log`、`chrome-real.log`。三个缺陷复现探针见 F01–F03。 |
| `node --test` | 2,187 tests / 2,162 pass / 24 fail / 1 skip，exit 1。八份集成文件的启动或加载失败伴随 Windows 分页文件不足与 `Zone Allocation failed` 等，降并发后全部消失。 |
| `node --test --test-concurrency=2` | 2,207 tests / 2,191 pass / 15 fail / 1 skip，exit 1。11 项与 HEAD 同名同根因失败，另有下表四项候选门禁红。默认并发另有一项 HEAD 同样出现的 720 读故障重试用例，降并发后通过。 |
| 同仓 HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` 的 `node --test` | 2,159 tests / 2,146 pass / 12 fail / 1 skip，见 `D:/tmp/b10m3r1-head/baseline-full-node.log`。涉及 780、721、56、数据库表预期、scope-gate 两项、SSE 导入边现状、29 导出扫描、720 四项。 |
| 20 KB 机检 | `CODE_COUNT=0`，最大代码文件 `526-batch-persist.test.js` 19,912 B。 |
| 四校验器 | 全 exit 0，`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 19 后发）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1749`。 |
| `node tools/export-contract.mjs --seqs 84,86,502,1079,1105 --out review-contract.json` | `SNAPSHOT modules=432 seq=211/5 missing=0 state=18`，exit 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，文件 102，G 536，nonG 572。 |

### 当前候选四项新增门禁红

| 用例位置 | 当前输出与直接归因 |
| --- | --- |
| `tests/integration/logs/31-diagnostic-package.test.js:79,85` | 实际命中多出 `server/settings/routes.js`。原扫描把任意 `.exportPackage()` 当日志导出网络出口，新偏好导出在 `settings/routes.js:29` 命中。Chrome 已从设置明确点击导出 JSON，实际调用 `/api/settings/preference-package`。 |
| `tests/unit/migration/37-no-portable-autostart.test.js:8-9` | 实际命中 `[src\\server\\settings\\preference-package.js]`，来自偏好可迁移键的 `PORTABLE_KEYS`（`:23`）。词法触发，无便携版或开机自启动运行时行为证据。 |
| `tests/unit/platform/m7-negatives.test.js:169` | `未登记的前端请求出口：/api/settings/preference-package`。新出口在 `PreferencePackagePanel.vue:102,122,139`，分别由主动导出、选文件和显式应用触发。现有请求清单断言失配。 |
| `tests/unit/web/688-refresh-body.test.js:49-58` | 期望 `['applySimilarityCompletion','onStrictChange']`，实际第二项为 `undefined`。`WaterfallPage.vue:137,317-331,342-345` 已将手动和导入严格切换汇入 `rebuildFromTop`，现有源码扫描依赖旧拥有者名。Chrome 和 `688` 的前两条行为断言继续验证了筛选刷新和无锚请求体。 |

四项是候选引入的可重复门禁失败。上述扫描证据支持断言与新接口、符号或调用关系失配，未证明对应的四项产品禁令被违反。

### 红态再现与证据边界

- 在同仓 HEAD 独立构建，复制当前 84、502 的相应用例与夹具复测。`node --test tests/unit/web/84-preference-refresh.test.mjs` 得 `ERR_MODULE_NOT_FOUND`，对应基线缺模块。Chrome `84-preference-package 502-data-management-sections -g '唯一偏好包分组|页面清晰分为'` 得 2 fail，缺偏好包分组与「导入与恢复」标题。候选 13 条实测转绿。后端历史主控验证阶段曾得到 404 和后续 13 pass，此轮进一步以 47 条定向 Node 与真实 Chrome 补证。
- WARNING。`ui-red.md` 记录过整份覆盖 `84-preference-package.spec.js`。当前路径在工作树为 `??`，Git 记录无已提交版，原稿具体断言无可比版本。现稿逐项实跑覆盖见 seq 84，无法验证被覆盖稿是否另有断言。
- WARNING。`ui-change-declaration.md` 与实际界面施工单路径登记不一致，施工单明确列 `preference-refresh.js`。覆盖范围按施工单及实际调用链核对。
- 所有构建、截图、探针与日志在 `D:/tmp/b10m3r1-1229` 或 `D:/tmp/b10m3r1-head`。复跑前后仓库候选指纹相同，仓库新增交付仅本审核记录。环境启动失败、用例体断言失败、缺陷探针复现分别按对应实测记账。

## 五项最高要求复核

| 判据 | 核验结论 |
| --- | --- |
| 1 功能完整 | FAIL。五 seq 文件归属无缺口，正常偏好包与恢复退出链已跑通。F01–F04 复现兼容、草稿和预览义务缺口。全量技术门禁有四项候选引入的用例失败。 |
| 2 模块化 | FAIL。F05 读框架内部字段，F06 把两套独立运行流程交给单个组件。新增偏好包经路由工厂装配，域可脱离 UI 测试。未新增继承；新增全局重读信号归豁免 `store.js`，其余新状态属于组件实例或已标记的闭包。`lifecycle/routes.js:24`、`platform/accounts/login.js:95` 的登记与创建端和消费端实查相符。20 KB 结果为 0。 |
| 3 禁止补丁套补丁 | FAIL。F04 以调用实际排序写端再回滚作为预览验证，应用路径再走一次写端。恢复只在新分区请求旧路由，原备份面恢复按钮与方法已移除。 |
| 4 禁止给不存在的东西加判定 | FAIL。F04 同一应用事务在试写计划验证后再经真实写端重复验证。新增其余导出有生产调用，包括 `createPreferencePackage`、`preferenceLabel`、`refreshAppliedPreferences` 和两类重读信号。零读者校验 PASS。 |
| 5 必须留下良好的修改空间 | FAIL。F01 允许偏好包兼容判断与键位消费契约分叉，F02 持久排序与草稿整套表示无组级同步，F06 两个独立业务集中更改同一组件。 |

复审范围锁定 F01–F06 的根因、整改 diff 与直接消费方。全量 Node 仍需满足项目技术门禁。候选新红、基线红、环境故障的记录见上表。

## Chrome 直接消费方补验

- 设置、平台账号和画师侧栏扩展运行，首次收到 22 pass 和两个超时，未取得该次完整退出汇总。两条超时在同仓 HEAD 分别复现。`504-notification-history.spec.js:5` 卡在 `notification-handle` hover，`515-stale-confirm.spec.js:3` 卡在 `priority-image` 等待 X。按基线红登记，日志 `D:/tmp/b10m3r1-head/baseline-adjacent.log`。
- 排除这两条已独立复现的基线红后，余下 39 条完整复跑 `39 passed (33.8s)`，含上述 13 条，日志 `chrome-adjacent-control.log`。另外 530/532/533/534/535 独立跑 8 pass。此外，两条实库探针各自通过。
- 关键截图位于隔离目录 `D:/tmp/b10m3r1-1229`。`review-real-preference-preview.png` 为真实偏好包预览，`review-invalid-hotkey.png` 与 `review-priority-draft.png` 对应 F01/F02，`review-real-restore.png` 为原恢复反馈，`review-real-exit.png` 为实体 Chrome 的确认框。候选指纹收尾复核同派单，没有提交或触及生产。
