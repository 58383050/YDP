B12_M1_FIX_R4: PASS

# B12 M1 整改 r4（4 行证据不承担义务 + 7 条观察取值）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 0. 本轮范围与口径

- 范围：`artifacts/B12/review/m1-first-r4.md` §8 的四条 FAIL（916/924/927/928）与七条 OBS（W-01…W-07）。只产出账目字段**正确取值**交主控回填，不改 `fill.json`、不改 `rule-table.md`、不改 `src/`、不新增用例、不提交。
- 所有 `ev` 行锚均核对当前工作树原文；单跑命令在工作根目录执行。`FAIL行` 只计本轮四条 FAIL 是否全部给出可承担义务的取值，不把账目修正冒充功能已实现。
- 924 的 e2e 候选存在运行时定位问题：见 §2 与 §4.2，已单列缺 `gap`，不并入全绿末行。

## 1. 实测命令与末行

| 编号 | 命令 | 末行 | 说明 |
|---|---|---|---|
| E1 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/waterfall/filter.test.js` | `# tests 2` / `# pass 2` / `# fail 0` / `EXIT=0` | 916、W-01 关联 |
| E2 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/logs/logs-domain.test.js` | `# tests 8` / `# pass 8` / `# fail 0` / `EXIT=0` | 924、927 |
| E3 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/logs/31-diagnostic-package.test.js` | `# tests 3` / `# pass 3` / `# fail 0` / `EXIT=0` | 924「不建独立日志页」 |
| E4 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/misc-search/526-batch-persist.test.js` | `# tests 13` / `# pass 13` / `# fail 0` / `EXIT=0` | 928 旧状态文件不读取 |
| E5 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/backup/774-pre-migration-snapshot.test.js tests/integration/misc-search/526-batch-persist.test.js` | `# tests 14` / `# pass 14` / `# fail 0` / `EXIT=0` | 928 冷启动只开新库 |
| E6 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/image/80-static-formats-chain.test.js` | `# tests 7` / `# pass 7` / `# fail 0` / `EXIT=0` | W-02 |
| E7 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/download/1066-absent-session-stop-at-source.test.js` | `# tests 3` / `# pass 3` / `# fail 0` / `EXIT=0` | W-03 关联（仍无直接断言） |
| E8 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/web/1041-stream-wiring.test.js` | `# tests 4` / `# pass 4` / `# fail 0` / `EXIT=0` | W-04 |
| E9 | `node --test --test-concurrency=1 --test-reporter=tap tests/unit/b12/882-multi-page-status-isolation.test.mjs` | `# tests 1` / `# pass 1` / `# fail 0` / `EXIT=0` | W-01 关联（真断言源 ID＋页键） |
| E10 | `node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/logs-modal.spec.js -g "无独立运行错误日志" --reporter=line --config=<临时无 webServer 复用配置>` | `1 failed` / `EXIT=1` | 924 独立页面守卫，失败原因见 §4.2 |

E10 说明：默认 `playwright.config.js` 的 `reuseExistingServer: false` 与当前占用 `127.0.0.1:15199` 的真实服务冲突，故用只去掉 `webServer`、保留 Chrome project 的临时配置复用现网服务；临时配置写在系统临时目录，不属于本工程产物。E10 的失败**不是**产品规则失败，而是 spec 内 `page.locator('header')` 同时命中 topbar 与扩展设置 header，触发 Playwright strict mode；因此 924 的 `ev` 不能写成 `EXIT=0`。

## 2. 四条 FAIL：新 `loc` / `ev` 取值

| seq | 新 `loc` | 新 `ev`（实测存在 + 断言行） | 为什么承担该义务（一句话） | 建议状态 |
|---|---|---|---|---|
| 916 | `src/server/waterfall/filter.js:3,13-17`（唯一黑名单过滤面：不默认屏蔽、只隐藏显式名单词）；`src/server/waterfall/view.js:1`（真实入流面） | `tests/unit/waterfall/filter.test.js:21-25`；`tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77`（E1 `EXIT=0 fail 0`；E9 `EXIT=0 fail 0`） | 前者断言空名单全保留且 `r18` 标签不因语义被过滤，后者在真实 `work_source(source_pid)` 上钉住作品源 ID 身份，合起来覆盖「按源站标签屏蔽已撤销、合格成人作品不被额外过滤、身份按源 ID」。 | 已实现 |
| 924 | `src/server/logs/routes.js:3-6,11,21,53`（日志查询/上报/导出端点，全为 API）；`src/web/dashboard/LogsModal.vue:10,88`（日志查看唯一 UI＝模态导出）；`src/web/shell/routes.js:9-32,37-46`（路由表无日志页） | `tests/integration/logs/logs-domain.test.js:197-209,211-225`；`tests/integration/logs/31-diagnostic-package.test.js:73-88`；`tests/e2e/dashboard/logs-modal.spec.js:71-88`（E2/E3 `EXIT=0 fail 0`；E10 `EXIT=1 fail 1`，见 §4.2） | 集成用例断言真实日志保留、导出审计与 `GET /api/logs` 可检索；`31-diagnostic-package` 枚举 `exportPackage` 调用面只剩日志路由与模态，e2e 断言三个疑似日志 hash 回 home、无独立页；但 e2e 本轮单跑不绿，状态须带缺口登记。 | 已实现（附 `gap`，见 §4.2） |
| 927 | `src/web/shell/error-report.js:11-16,34-44`（前端异常采集入口）；`src/server/logs/routes.js:4-5,21`（真实入流 `/api/logs/ui`）；`src/server/logs/diagnostics.js:22-37`（服务端唯一脱敏后导出） | `tests/integration/logs/logs-domain.test.js:110-145,147-179`；`tests/integration/logs/31-diagnostic-package.test.js:47-70`（E2/E3 `EXIT=0 fail 0`） | `1104` 用例从异常触发走到 `log_entry` 落库并读回 `kind/location/at`，`826` 用例对 Cookie/Basic/Proxy-Authorization 在落库与导出两处断言 0 命中；覆盖真实诊断与不泄凭据。 | 已实现 |
| 928 | `src/server/db-bootstrap.js:49-56,65-84`（冷启动只检查/恢复/打开配置的新版 `r275.db`，无旧库导入）；`src/server/wiring/migration-domain.js:13-31`（迁移只处理图库/包目录文件）；`tests/integration/misc-search/526-batch-persist.test.js:118-130`（缺席守卫面） | `tests/integration/misc-search/526-batch-persist.test.js:114-132`；`tests/integration/backup/774-pre-migration-snapshot.test.js:11-59`（E4/E5 `EXIT=0 fail 0`） | 前者断言旧 `.yande_state.json` 原样保留且用户目录只有原文件/原图，后者证明启动只对**新版自有库**做快照/迁移/回滚，组合面说明旧缓存/任务没有进入新版 DB 的读取路径。 | 已实现 |

### 2.1 928 的缺席依据

- `src/server/db-bootstrap.js` 只按 `config.dbFile` 做 `applyPendingRestore` / `quick_check` / `runMigrate`；`applyPendingRestore` 只接受新版备份元数据，`runMigrate` 只读 `src/server/db/migrations/*.sql`。无 `.yande_state.json`、旧任务文件或旧 SQLite 的读取入口。
- `src/server/migration/preflight.js:12` 的 `MIGRATION_ROOTS = ['gallery','package']` 及 `src/server/wiring/migration-domain.js:13-31` 只搬运/切换图库与包目录；它不是旧状态迁移器，不能继续作为 928 的 `loc`。
- 因此 `loc` 采用冷启动权威入口 `db-bootstrap.js`，`ev` 采用「旧状态文件不被读取/改动」＋「新版库自有迁移链」两条真实断言。

### 2.2 916 的证据说明

- `tests/unit/waterfall/filter.test.js:21-25` 明确断言：空黑名单全保留、`applyBlacklist(cards,['r18']).length === 3`，即标签语义本身不触发成人过滤。
- `src/server/waterfall/filter.js:3,13-17` 是唯一权威过滤函数，注释与实现都只有显式名单匹配；全仓 `rg -i adult|r18|nsfw src/server/waterfall src/web/waterfall` 无成年标签过滤实现。
- `tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77` 在真实 `work_source.source_pid='88001'` 上区分同 PID 不同页，补上旧 `ev` 缺失的「作品源 ID」锚点；它不承担 916 的成人过滤语义，只承担该 seq note 中的身份口径。

## 3. 七条观察：统一取值

统一口径：W-05 三行一律**去掉报告括注**，与两份账目载体逐字一致；凡原 `ev` 已含的断言锚点不在末尾追加解释。

| 编号 | 取值 |
|---|---|
| W-01 880 | `ev` 改为 `tests/unit/download/728-content-key-algorithm.test.js:16,20,26-31`；`tests/unit/download/726-shared-content-status.test.js:14-17,41-49`；`tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77`。仍无单条测试直接断言「按作品源 ID 识别重复 PID」的完整因果；882 用真实 `work_source(source_pid)` 与页键提供最接近的真断言，按观察项保留说明，不新增用例。单跑 E1 `EXIT=0 fail 0`、E9 `EXIT=0 fail 0`。 |
| W-02 886 | `ev` 改为 `tests/e2e/waterfall/preview.spec.js:225`；`tests/unit/waterfall/preview-model.test.js:70`；`tests/e2e/waterfall/preview.spec.js:107`；`tests/integration/image/80-static-formats-chain.test.js:130-141,152-168,175-206`。新增 80 用例真断言 APNG/动画 JXL 在预览、下载、封面、相似度全链排除；单跑 E6 `EXIT=0 fail 0`。 |
| W-03 906 | 无可补的直接断言。现有可跑证据为 `tests/unit/download/708-frontend-download-wiring.test.js:10-14,35-48`；`tests/unit/download/1066-absent-session-stop-at-source.test.js:1,68`；单跑 E7 `EXIT=0 fail 0`。缺口：没有断言 `window.open` 与 `<a download>` 全仓 0 命中的用例，现只证明入口走 `/api/download/request` 且失败按真实响应回执。按观察项保留，不虚构证据。 |
| W-04 909 | `ev` 改为 `tests/unit/web/1041-stream-wiring.test.js:60-63`；`tests/integration/waterfall/684-shared-cursor-broadcast.test.js:1`。`1041` 真断言返回对象恰为八类事件＋`open`、未知事件不在其中；作为「无专门跨标签端点」的事件面缺席依据。单跑 E8 `EXIT=0 fail 0`；路由枚举仍无显式断言，按观察项保留。 |
| W-05 894／915／917 | 三行 `ev` 去掉报告括注，与载体一致：894＝`tests/e2e/waterfall/tag-display.spec.js:52`；915＝`tests/e2e/waterfall/waterfall.spec.js:1；tests/e2e/waterfall/admission.spec.js:1；tests/unit/b12/918-no-auto-stream-switch.test.mjs:26-40`；917＝`tests/e2e/waterfall/admission.spec.js:1；tests/e2e/waterfall/1068-keep-position.spec.js:1；tests/unit/b12/920-source-platform-filter.test.mjs:10-19`。本轮未跑这三份（不在派单四条 FAIL 的必跑范围）；括注只在报告正文保留，不进账目。 |
| W-06 918 | `ev` 中 `tests/e2e/artist-panel/fast-scroll.spec.js:1` 改为 `tests/e2e/artist-panel/fast-scroll.spec.js:74`；该行为 `test('122/1007 拖动滑块连续移动列表…')` 的真实声明行，行 1 只是注释。 |
| W-07 924／927 | `loc` 按 `ev` 顺排：924＝`src/server/logs/routes.js:3-6,11,21,53；src/web/dashboard/LogsModal.vue:10,88；src/web/shell/routes.js:9-32,37-46`；927＝`src/web/shell/error-report.js:11-16,34-44；src/server/logs/routes.js:4-5,21；src/server/logs/diagnostics.js:22-37`。不再保留旧报告那种 `loc` 先 `error-report.js`、后 `logs/routes.js` 而 `ev` 反向的顺序。 |

## 4. `gap` / 状态补充

### 4.1 四条 FAIL 的 `gap` 字段

四条 FAIL 的旧 `ev` 均不承担义务，但本轮已找到可承担义务的真证据，故建议 `gap` 全部清空（不存在则删除该键，不写空串）：

- 916：`gap` 删除。
- 927：`gap` 删除。
- 928：`gap` 删除。
- 924：保留 `gap`，见 §4.2；这不把 924 判回「未实现」，只是挂账 e2e 证据的运行时定位缺陷。

### 4.2 924 的 e2e 运行时缺口

`gap` 建议值：`tests/e2e/dashboard/logs-modal.spec.js:81` 用 `page.locator('header')` 取页面抬头，当前 DOM 同时存在 `header[data-testid=topbar]` 与 `header.extension-header`，Playwright strict mode 在 `:82` 抛 `strict mode violation`，E10 `1 failed / EXIT=1`。日志保留/查询/导出审计由 E2 承担，独立日志页缺席的源码面由 E3 承担；e2e 只能在修复该定位器后成为可跑证据。建议状态维持 `已实现`，同时把该 `gap` 与 E10 末行挂账到主控观察项。

## 5. 逐 seq 取值总表（供主控回填）

| seq | id | `loc` | `ev` | `status` | `gap` |
|---|---|---|---|---|---|
| 924 | PF-096 | `src/server/logs/routes.js:3-6,11,21,53；src/web/dashboard/LogsModal.vue:10,88；src/web/shell/routes.js:9-32,37-46` | `tests/integration/logs/logs-domain.test.js:197-209,211-225；tests/integration/logs/31-diagnostic-package.test.js:73-88；tests/e2e/dashboard/logs-modal.spec.js:71-88` | 已实现 | §4.2 文本挂账 |
| 927 | PF-099 | `src/web/shell/error-report.js:11-16,34-44；src/server/logs/routes.js:4-5,21；src/server/logs/diagnostics.js:22-37` | `tests/integration/logs/logs-domain.test.js:110-145,147-179；tests/integration/logs/31-diagnostic-package.test.js:47-70` | 已实现 | 删除 |
| 928 | PF-100 | `src/server/db-bootstrap.js:49-56,65-84；src/server/wiring/migration-domain.js:13-31；tests/integration/misc-search/526-batch-persist.test.js:118-130` | `tests/integration/misc-search/526-batch-persist.test.js:114-132；tests/integration/backup/774-pre-migration-snapshot.test.js:11-59` | 已实现 | 删除 |
| 916 | PF-088 | `src/server/waterfall/filter.js:3,13-17；src/server/waterfall/view.js:1` | `tests/unit/waterfall/filter.test.js:21-25；tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77` | 已实现 | 删除 |

880/886/894/906/909/915/917/918 的观察取值只按 §3 改 `ev`，`loc/status/gap` 不动（W-05 三行只同步 `ev` 文本）。

## 6. 纪律声明

- 未改 `src/`；未改 `fill.json`；未改 `rule-table.md`；未新增用例；未提交。
- E10 使用的临时 Playwright 配置写在系统临时目录，不属于本工程产物；失败结果如实登记，不隐藏。

## 最高要求 2—5 逐条表态

- **2 模块化**：本轮未写产品代码，未新增 `extends`、未引入模块级可变状态；所有取值都指向现有导出面/调用方或现有测试，未建立深引用旁路。
- **3 禁止补丁套补丁**：未加覆写、兼容层或后置迁移；928 明确排除目录迁移器冒充旧状态迁移，未制造第二权威实现。
- **4 禁止给不存在的东西加判定、校验**：W-03/W-04 的缺口如实写明，不新增无义务断言；924 e2e 不绿不冒充绿态。
- **5 必须留下良好的修改空间**：W-05 统一去掉括注，与两份载体逐字一致；四条 FAIL 的字段集中交由主控一次回填，同一事实不重复编码。

FAIL行=0/4 W=7/7
