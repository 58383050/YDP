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
# 任务：B12 M2 施工（欠账 5 条补交付）

BATCH=B12
SEQ=832,833,884,907,945
MUTATE=src/server/http/routes.js,src/server/library/renamer.js,src/server/attribution/confirm.js,src/server/cover/cache.js,src/server/cover/generator.js,src/server/download/service.js,src/server/library/routes.js,src/server/account-health/probe-runner.js,src/web/shell/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build.md

允许写：`src/server/http/routes.js`、`src/server/library/renamer.js`、`src/server/attribution/confirm.js`、`src/server/cover/cache.js`、`src/server/cover/generator.js`、`src/server/download/service.js`、`src/server/library/routes.js`、`src/server/account-health/probe-runner.js`、`src/web/shell/SourceManagerModal.vue`（本单 src 改动限于此清单）、`tests/**`、`artifacts/B12/m2-build.md`；其余目录只读；不提交。账目由主控回填，**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`。


若施工中发现必须动清单外的 `src/` 文件：在报告里写「需扩范围：文件:行 + 为什么清单内文件无法承载」，然后停下等下一轮派单，**不得**擅自越界。
## 0. 交付顺序（硬性）

每条 seq 固定三步，顺序不可调换：

1. 用例（红）：`tests/{unit|integration}/b12/<seq>-<语义>.test.mjs`，先跑出失败，记录红态输出；
2. 实现（绿）：改 `src/` 让该用例转绿，不改别的东西；
3. 报告：`artifacts/B12/m2-build.md` 逐 seq 一节，写完一节再写下一节（禁一次性憋完再落盘）。

每条 seq 的用例名必须以 seq 开头，且该用例必须能在 `node --test` 单跑通过。

## 1. 五条义务与实测缺口

义务原文只认 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json` 的对应 `id` 与其 `refs` 指向的规则；下面「实测缺口」是二审独立取证结果，用它定位缺口，不替代原件。

### 832 · PF-004（作者自动更名与原图同目录一致）

- 实测缺口：`renameArtistFolder` 无生产调用方（`rg` 仅 `src/server/library/renamer.js:36` 注释、`:124` 定义、`:311` 公开返回）；改名称优先级后 `artist.current_name` 会变，但磁盘目录与 `artist_folder.rel_path` 不变（真实进程实测 `folder=AuditBefore`、`newDirectoryPresent=false`）。
- 现有接线点：`src/server/http/routes.js:85-89` 的 `onNameOrder → applyNameOrder`。
- 验收断言：真进程改名称优先级后，磁盘目录名与 `artist_folder.rel_path` 同步为新名，原图字节在新目录可读回，旧目录不再残留同名图片；数据库重建阶段不搬旧图（PF-004 note）。
- 禁止：新增第二套名称事实；改名失败须可观察（不得静默吞错）。

### 833 · PF-005（人工修正来源账号 P UID 与 D 标签）

- 实测缺口：`src/server/attribution/confirm.js:77-93,159-173` 在 `initialEvidence=[]` 时仍写 `resolved` 与绑定（真库＋真审核 HTTP 实测 `applied=true`）。
- 验收断言：同一真库＋真审核 HTTP 路径下，P UID／D 标签的确认在缺明确证据时保持 `open` 且不写归属；携带明确证据后才写入并 `resolved`。
- 禁止：用前端隐藏按钮冒充闸门；证据判定不得依赖调用方自报字段。

### 884 · PF-056（普通封面长期保留、损坏自动修复）

- 实测缺口：普通封面 GET 经 `src/server/cover/routes.js:33-43` → `generator.js:180-185` → `cache.js:101-113`；缓存 `.bin` 被写入非零长度坏字节（元数据有效）后两次请求均 `http=200 decoded=false sourceFetches=1`，始终不重建。
- 验收断言：同一缓存文件损坏后请求触发重建并返回可解码封面；未损坏时命中缓存不重复抓取（`sourceFetches` 不增加）。
- 禁止：例行全库清理、按画师手动清理（PF-056 note）；不得让每次请求都触发重建。

### 907 · PF-079（手动操作将已下载作品重新下载）

- 实测缺口：文件仍在时 `POST /api/download/request` 回 `{"accepted":true,"created":false,"reason":"local_complete"}`（`src/server/download/service.js:177-179,228,245`）；`/api/library/redownload` 仅受理缺失（`src/server/library/routes.js:90-98`，已有文件 400 `file_not_missing`）。
- 验收断言：文件存在时用户显式人工重下载请求产生新任务并按角度/格式输出；**自动**路径遇到已拥有仍跳过（GM-287 语义），两条路径行为可区分。
- 禁止：把自动跳过闸整体拆掉；不得让重下载默认覆盖原图（`writer.js` 的误覆盖防护须保持）。

### 945 · PF-117（人工停用的来源 UID 显示归档及复查入口）

- 实测缺口：`checkArchivedAccounts` 只在 `src/server/account-health/probe-runner.js:100,125` 定义与返回，仅 `tests/integration/account-health/runner-core.test.js:163` 直接调用，组合根未接线；`SourceManagerModal.vue:37-43,189` 的恢复按钮直接写 `active`。
- 验收断言：真进程触发归档账号复查，复查结果经决策链写回；`GET /api/notifications/pending-archives` 与同一 SQLite 读到状态流转；人工停用（非永久注销）与永久注销归档不混淆。
- 禁止：新增独立审核页；恢复按钮绕过复查决策直写 `active`。

## 2. 技术出口（每条 seq 绿之后、全批收口前都要成立）

1. 目标用例单跑 `EXIT=0`、末行 `fail 0`；
2. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` → `fail 0`；
3. `npm run build` → exit 0；
4. 单文件体积：12 个代码后缀无 `>20000 B`（`CODE_COUNT=0`），超限只能按功能边界拆分，禁压缩与 `--no-verify`；
5. `node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs` 四条末行 PASS；
6. `node tools/export-contract.mjs` 归属快照 `missing=0`。

## 3. 交付

`artifacts/B12/m2-build.md`：

- 首行 `B12_M2_BUILD: PASS` 或 `B12_M2_BUILD: FAIL`
- 逐 seq 一节：`义务段` / `红态输出` / `改的文件:行` / `绿态末行` / `反证点（改哪一处会让用例变红）`
- §技术出口表（6 项命令 + 末行）
- 显式声明：未新增 `extends`、未新增未登记模块级可变状态、未加兼容层或旁路、未提交
- 末行：`seq=<n>/5 gate=<PASS|FAIL>`

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
