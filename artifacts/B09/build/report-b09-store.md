# B09 第二段施工报告（seq 525/526 + 目录枚举 + HTTP）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

## 最高要求（用户 2026-11-04 定；项目级，优先于本文件其余条款）
任何方案、代码、审核、验收都必须同时满足以下五项，缺一不可：
1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

- 状态：施工完成，待审核（本报告为施工证据，不构成批次收口结论）

## 1. 新表结构与「未决/已决」判定

迁移 `src/server/db/migrations/020_misc_search.sql`（编号接 019，命名符合 `^\d{3}_[a-z_]+\.sql$`），唯一写者 `src/server/misc-search/repository.js`。

| 表 | 承载的事实 | 关键列 |
|---|---|---|
| `misc_search_batch` | 一次目录快照与它的进度 | `root_path`（用户给定目录的解析结果）、`status ∈ {open, closed}`、`created_at/closed_at` |
| `misc_search_image` | 逐图：内容指纹、结论、证据、检查点 | `rel_path`、`content_sha256`、`status`、`verified_*`、`original_url`、`failure_reason`、`evidence`、`ordinal` |

**未决/已决判定只落在 `misc_search_image.status` 这一列（`020_misc_search.sql:22-23`）**：

- `verified` ＝ 已决：可靠来源核实了原创发布链接与作者（526 的「已通过可靠来源核实且当前任务处理完成」）。
- `pending`（尚未处理/检查点）、`no_match`（无匹配待人工判断）、`conflict`（来源候选冲突）、`failed`（限流/网络/未接入/文件缺失待重试）＝ 未决，四种原因各自保留，不互相冒充。

两条 CHECK 让「已决/未决证据不并存」成为库级不变量（`020_misc_search.sql:32-33`）：`verified` 行必须有画师 ID 与原创链接、且 `evidence` 为空；非 `verified` 行不得带 `verified_artist_id`。因此不存在「状态已决但证据是旧候选」或「未决却挂了已核实画师」的中间态。

同一事实只存一处：内容指纹只有 `content_sha256`；已核实结论只有 `verified_*` 三列 + `original_url`；未决原始证据只有 `evidence`（JSON：`attempts` 逐站状态 + `notQueried` 未查原因）。不另存「是否已决」布尔、不另存分组表。

## 2. 525 三态判定与 identity 读面复用点

`src/server/misc-search/view.js` 只做「结果页视图」一件事：四区来自 `groupByArtist`，每个画师组追加 `viewArtist` 三态。

| 判定 | 依据 | 复用点 |
|---|---|---|
| `registered` | 该组来源平台 + 画师稳定 ID 在 identity 域已有有效绑定 | `identityRepo.listAccountsByPlatformUid(platform, accountUid)`（`src/server/identity/repository.js:163`）；显示名取 `identityRepo.currentName(artistId)`（`:59`） |
| `unregistered` | 可信但库内无该身份，或来源本身没有可绑定的平台身份 | 同上查询为空；`SOURCE_PLATFORM` 为 `null` 的来源（IQDB/SauceNAO 算法命中）直接判未登记，不造 UID |
| `disputed` | 同一稳定身份被绑到多个画师 | `identityRepo.listConflictRows({platform, accountUid})`（`:172`，identity 域冲突判定的唯一实现） |

不新建第二套画师注册：本文件没有任何 INSERT/UPDATE，只调 identity 域既有读面。不按重名、父目录名、转载 tag 定位——分组键是「来源 + 画师稳定 ID」（`src/server/misc-search/group-results.js:7`），跨来源同 ID 数值不合并（用例 `525 跨来源不合并…`）。未核实记录（unknown/conflict/failed）不进画师组，也不带 `viewArtist`，因此「查看画师」不可能被当成身份确认绕道。

## 3. seq → 用例 → 红/绿

红态实测（把实现文件临时移出后运行，随后立即还原）：

```
$ Move-Item src/server/misc-search/view.js /tmp/view.js.bak
$ node --test tests/unit/misc-search/525-view-artist.test.js
✖ tests\unit\misc-search\525-view-artist.test.js (108.2229ms)   'test failed'
ℹ pass 0   ℹ fail 1

$ Move-Item src/server/misc-search/repository.js /tmp/repo.js.bak
$ node --test tests/unit/misc-search/526-persist-undecided.test.js
✖ tests\unit\misc-search\526-persist-undecided.test.js (109.7122ms)   'test failed'
ℹ pass 0   ℹ fail 1
```

红态（本段新增的「待重试 + 推进顺序」判据）：移出 `src/server/misc-search/advance-plan.js` 后运行 526 单元与集成，`tests 2 / pass 0 / fail 2`，随后立即还原（`restored=True`）。另在实现前用 `526 集成 HTTP：limit 按张数截断…` 复现过饥饿：`failed` 行排在前面时第二次推进 `pending` 仍为 1，改由 `orderForAdvance` 排先后后转绿。

绿态：

```
$ node --test tests/unit/misc-search/*.test.js
ℹ tests 33   ℹ pass 33   ℹ fail 0
$ node --test tests/integration/misc-search/（三文件）
ℹ tests 11   ℹ pass 11   ℹ fail 0
$ node --test（本段 8 文件合跑）
ℹ tests 44   ℹ pass 44   ℹ fail 0
```

| seq | 义务段 | 用例 |
|---|---|---|
| 525 | 只对用户明确点击的那个画师组给出入口 | `525 未核实记录不进画师组，也不给「查看画师」入口` |
| 525 | 已存在真实绑定：按稳定身份定位，不按重名/父目录名 | `525 已登记：按来源稳定 ID 命中现有画师…`、`525 重名不合并、不定位…` |
| 525 | 跨来源不擅自合并 | `525 跨来源不合并…`（单元）、`525 集成：同名不同稳定 ID 各自判定…` |
| 525 | 尚未登记：只给候选，不自动建档 | `525 未登记：可信但库内无该身份…` |
| 525 | 存疑/多候选保持未核实，不指认某一作者 | `525 冲突：同一稳定身份被绑到多个画师 → disputed…`（单元 + 集成） |
| 526 | 只保留仍有待办或未完成的图与进度 | `526 新建批次：逐图 pending，进度可跨会话读回`、`526 未决原因与检查点分别落库…` |
| 526 | 未决不等于失败可忽略：各自保留真实原因 | `526 未决原因与检查点分别落库：失败不等于无命中`、`526 集成 HTTP：默认来源零外连…` |
| 526 | 限流/网络失败待重试：下次推进必须重新问一次 | `526 推进判定：限流/网络失败待重试与尚未处理都再问一次…`（单元）、`526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实` |
| 526 | 按序推进：limit 只决定本次问几张，进度可续；失败行不得饿死后面的图 | `526 推进顺序：未问过的先问，待重试的后问…`（单元）、`526 集成 HTTP：limit 按张数截断，分次推进续上同一批进度` |
| 526 | 关闭批次删已决逐图结果与分组历史，保留未决 | `526 关闭批次：删已核实且已完成，保留未决项与批次进度`、`526 集成：关闭批次只删本批已决…` |
| 526 | 全部已决则不留空壳批次 | `526 全部已决时关闭批次：批次一并消失…` |
| 526 | 不删原图/正式图库/旧状态文件 | `526 集成：关闭不删原图、不删图库表、不碰旧状态文件` |
| 526 | 图片内容变更不得复用过期结果 | `526 内容变更不复用旧结论…`（单元 + 集成）、`526 集成：文件…消失 → failed(file_missing)` |
| 第二段 | 建批次/推进/读四区/关闭三条以上 HTTP | `526 集成 HTTP：建批次 → 推进 → 读四区 → 关闭` |

单文件字节数（本次新增/修改的最大者）：`repository.js` 5,325 B、`wiring/misc-search.js` 5,287 B、`advance-plan.js` 1,384 B、`view.js` 2,451 B、`enumerate.js` 2,505 B、`routes.js` 1,175 B、`020_misc_search.sql` 1,844 B；`CODE_COUNT=0`（`src,tests` 全量 >20000 B 的代码文件为 0）。

## 4. 三个自答

**① 关闭批次时删什么、凭什么不越界删正式库**

只删 `misc_search_image` 里 `batch_id = 本批 AND status = 'verified'` 的行（`src/server/misc-search/repository.js:105`），批次本身在仍有未决行时保留并置 `closed`（`:111`）；一行不剩才删批次行（`:107-108`）。分组是从这些行派生的视图，行删掉分组自然消失，因此不另存、也不需要单独删分组表。SQL 的 WHERE 只有这两个条件，不触 `work/work_source/local_file/artist/account` 任何一张图库或身份表；原图在用户目录里，本模块全程只读（`enumerate.js` 只有 readdir/stat/read）。用例 `526 集成：关闭不删原图、不删图库表、不碰旧状态文件` 用 `local_file` 行数不变 + 目录清单不变 + `.yande_state.json` 字节不变三条断言钉住。

**② 图片内容变了如何不复用旧结果**

内容指纹＝整文件 sha256，只在 `content_sha256` 一处。每次 `advance` 对每张图只读一次当前内容，再由 `planQuery`（`src/server/misc-search/advance-plan.js:17`）给出唯一判定：读不到→`missing`（落 `failed(file_missing)`，不查询）；指纹变了→`query + reset`（`resetForNewContent` 在同一 UPDATE 里换指纹并清空结论/证据）；指纹没变→已有结论的 `skip`、`pending`/`failed` 的 `query`。同一判定不在 `advance` 与 SQL 里各写一遍。用例 `526 集成：内容变了不复用旧结论…` 改字节后重跑，断言 verified 从 1 变 0、两张都按新内容重判；`526 集成：文件…消失 → failed(file_missing)` 断言读不到时不查询、不判无命中。

**④（补）「待重试」不是死状态**

`failed`（限流/网络/未接入/文件缺失）是未决而非终态：`planQuery` 把它与 `pending` 一起判为要再问一次，因此下次 `advance` 会重新查询，恢复后落已核实（用例 `526 集成：来源限流待重试 → 下次推进重新查询，恢复后落已核实`）。`no_match`/`conflict` 已得结论、等人判断，推进时不静默重问；`verified` 内容没变即已完成。此前 `repository.js:62` 注释提到一个并不存在的 `reopen`，本次已删除该说法并把这个判定收成单一纯函数。重试与顺序分开：`orderForAdvance`（`advance-plan.js:12`）把未问过的 `pending` 排在待重试的 `failed` 之前，否则 `limit` 较小时前面的失败行每轮被重试、后面的图永远轮不到（用例 `526 集成 HTTP：limit 按张数截断…`）。

**③ `searchImage` / `groupByArtist` 各自的生产调用方**

- `searchImage`：`src/server/wiring/misc-search.js:63` 的 `advance()`（`:41`）内每图一次（`await searchImage({image, sources})`）；HTTP `POST /api/misc-search/batches/:id/advance` 经 `src/server/http/routes.js:111` 的 `createMiscSearchRoutes` 进既有 `createRoutes`，域实例在 `src/server/main.js:239` 构造、`:330` 注入 `services.miscSearch`。
- `groupByArtist`：`src/server/misc-search/view.js:39` 的 `viewOf()` 内调用（`group-results.js:16`）；`viewOf` 由 `src/server/wiring/misc-search.js:101` 的 `read()` 调用，HTTP `GET /api/misc-search/batches/:id` 返回四区。

两者都不再是零读者导出；`verify-readers.mjs` 末行 `PASS ZERO-READER keys=1210`（ZERO_READER 0 / TEST_ONLY 92 / 通过 1118）。

## 4b. 本段 gate 实测与跨单归属（如实登记，不冒充全绿）

本段可写范围内的实测：

| 项 | 实测 |
|---|---|
| 本段 8 个测试文件合跑 | `tests 42 / pass 42 / fail 0` |
| `verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `verify-batch-table.mjs B09` | 末行 `PASS BATCH-TABLE B09` |
| `verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1210`（ZERO_READER 0） |
| 单文件体积（代码后缀） | `CODE_COUNT=0` |

全仓 `node --test` 当前**不是全绿**，失败项全部落在本单可写范围之外，逐条归属如下（同一时刻另有会话在写 `src/web/misc-search/` 与 `src/server/similarity/`，文件 mtime 10:04—11:27）：

| 失败项 | 归属 | 与本段的关系 |
|---|---|---|
| `689 零订阅者不写游标…`、`1041 视图应用…`、`1068 会话范围…` 共 8 条 | `src/server/similarity/{runner,repository,cluster}.js`（10:03—10:04 另会话改动） | 本段代码不被 similarity/waterfall 引用（`rg -n "misc-search\|planQuery\|orderForAdvance" src/server/similarity src/server/waterfall` 无命中），单跑这些文件同样失败 |

（`820 (1)` 曾在 11:26—11:31 因另单新加 `/api/misc-search` 前端调用面而失败，该单随后补齐登记，11:35 复跑已绿；与上表 8 条无关，留此记录以免误判为本段引入。）

因此本报告只主张「本段交付的 44 条用例全绿、四条校验器末行 PASS」，不主张全仓 gate 全绿；全仓收口需由对应单补登记后再复跑。

## 5. 五项自证

1. **功能完整**：525/526 逐义务段落用例（§3 表），33 条单测 + 11 条集成＝44 条全绿；seq→用例名即证据；本段 gate 见 §4b（四条校验器末行 PASS、`CODE_COUNT=0`、本段用例 0 fail）；全仓 `node --test` 未全绿的 8 条逐条登记归属，均在本单可写范围之外（similarity 域「零订阅者」路径，另会话改动）。
2. **模块化**：依赖单向 `wiring/misc-search.js → misc-search/*`，`misc-search/*` 不 import wiring/HTTP/main；判定（verify）、推进判定（advance-plan）、分组（group-results）、视图（view）、枚举（enumerate）、持久化（repository）各自单一职责，移走任一则该问题全部输出失效；无 `extends`；无模块级可变状态（`repository` 闭包内只有 db 句柄与 clock，无缓存）；最大文件 5,325 B。
3. **禁止补丁套补丁**：顺序只在 `SOURCE_ORDER`、核实判定只在 `judgeSourceResult`、分组键只在 `groupKeyOf`、未决/已决只在 `status` 列、指纹只在 `content_sha256`、**「这张图现在要不要再问」只在 `planQuery`**；无覆写、无旁路、无兼容层，未改 017—019 既有迁移；已删除 `repository.js` 里提到不存在 `reopen` 的注释。
4. **禁止给不存在的东西加判定**：`viewArtist` 只在已核实组上产出；`SOURCE_PLATFORM` 只登记现有三来源；未接入来源走既有 `createUnconnectedSources`，不写「以后可能」的客户端分支；HTTP 只开四个有消费方的端点，无多余公开面。
5. **良好的修改空间**：加来源＝`SOURCE_ORDER`/`SOURCE_PLATFORM` 各加一项；换身份判定＝只改 `view.js`；换重试策略＝只改 `advance-plan.js` 的 `AWAITING_QUERY`，换推进先后＝只改同文件 `orderForAdvance`；换保留策略＝只改 `closeBatch` 一条 SQL；`root_path`/`content_sha256`/`status` 各只出现一处权威定义。
