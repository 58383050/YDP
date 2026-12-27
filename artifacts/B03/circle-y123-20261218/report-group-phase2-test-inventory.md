# B03 · 第二阶段前置旧测试及复现用例调查报告（2026-12-19）

- **角色**：`group/group`（Magpie high，单次只读调研）。
- **用途**：只报告事实、精确位置、可复核命令与测试预期冲突，供主控安排 `astra` 仅更新/新增测试、再由 `group` 做红态验证；本报告不替代用户裁决，不直接整改产品代码。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`。工作树存在大量并行未提交改动；本报告未修改、覆盖或清理其中任何文件。
- **隔离副本**：`D:\tmp\r275-isolated-20261219\repo`。本轮再次核对工作树与隔离副本的 `src/`、`tests/`、`tools/` 逐文件 SHA-256：实际输出 `CHECKED=2109 DIFF_COUNT=0 MISSING=0`。隔离数据目录为 `D:\tmp\r275-isolated-20261219\data`、`targeted-data`、`fulldata`；测试使用 `18199`、`18299` 等隔离端口，不接触生产实例。
- **证据根目录**：`D:\tmp\r275-isolated-20261219\`；全量日志 `full-run.log`，定向日志 `targeted\*.log`。
- **唯一写入仓库文件**：`artifacts/B03/circle-y123-20261218/report-group-phase2-test-inventory.md`。
- **边界**：未修改源码、测试、需求原件、验收矩阵、运行库、真实图库或构建产物；未复制生产数据/凭据；未构建共享 `dist`；未重启生产；未提交推送；未派发其他任务；未轮询。

---

## 0. 判据（最高要求五项原文照抄）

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

---

## 1. 结论摘要（只列事实）

1. 隔离全量 `node --test --test-concurrency=1` 结果：`tests 3839 / pass 3810 / fail 27 / cancelled 0 / skipped 2 / todo 0`。本报告复用该轮隔离证据，未在本轮重复启动服务或重跑全量。
2. 第二阶段通用身份、社团、拆分、归属及其直接测试中，**6 个测试文件共 12 条失败**：
   - `tests/integration/identity/472-site-circle.test.mjs`：7 tests / 3 pass / 4 fail。
   - `tests/integration/identity/549-general-circle-identity.test.mjs`：14 tests / 11 pass / 3 fail。
   - `tests/integration/platform/594-gallery-native.test.mjs`：6 tests / 5 pass / 1 fail。
   - `tests/integration/platform/212-shared-image-routing.test.mjs`：12 tests / 11 pass / 1 fail。
   - `tests/integration/identity/25-startup-throughput.test.mjs`：6 tests / 5 pass / 1 fail。
   - `tests/unit/b12/835-compact-prefix-inputs.test.mjs`：6 tests / 4 pass / 2 fail。
3. 按最新用户裁定分类：
   - **旧断言失效，需更新测试预期**：06–09 远端社团建档（4 条）；16 冲突期望 `confirmed`（1 条）；17–18 第二次同站绑定期望 200（2 条）；05 下载旧 2 目录期望（1 条）。
   - **真实缺陷，当前测试方向仍正确或部分正确**：10/12 人工绑定保护（`manual`）；13 多署名被索引为 `other` 名字桥（594）；17/18 指定中文提示缺失及选择保留未验证。
   - **需要拆成正例/负例的边界**：11 的 `circle anchor`、`typed circle anchor`；10/12 与 11 的“显式社团证据”与“真实个人署名”必须分开验证。
   - **测试替身/夹具问题**：14 的 `212` 只读替身缺 `classifiedSources`；`907`、`1066` 的 `invalid_source_path` 首先落在 `local-placement.js:29`，夹具路径/目录事实与真实仓储接口需补齐后再判断产品行为。
   - **第三阶段登记，不在本阶段施工**：05 的 2/3/4/5 本地移动、去重、配套文件、回滚与下载版本直测（`708`、`907`、`1066`、`472-coop-waterfall` 及 `local-placement.js` 无直接单测）。
4. 已有未验收 `astra` 实现和未提交测试改动作为可信原始材料核对，但存在必须独立质疑的点：`551-multi-account.test.mjs` 当前工作树把两个 Y 账号预期改为“均不绑定、两候选 pending”，与“保留首次绑定”存在潜在冲突；`539-external-profiles.test.mjs` 当前工作树把跨资料仲裁改为多个 Twitter 账号直接绑定，需确认是否属于一手站多账号例外而非放宽冲突规则；`835` 指定中文提示在 `src`/`tests` 中无匹配，当前只有错误码 `artist_folder_conflict`。

---

## 2. 需求原文、最新裁定与旧测试预期对照

| 编号/主题 | 最新用户裁定（摘要） | 需求/规则原文依据（`ledger/rules.jsonl`） | 对旧测试的直接影响 |
|---|---|---|---|
| 06–09 远端社团 | 允许站点明确分类的远端社团先登记；没有同名本地档时侧栏不显示。 | seq 472 / G-CAND-493：社团作为独立身份对象建档，单项线索不得自动合并；seq 474 / G-CAND-495：社团与个人画师共享列表、明确类型标识；seq 479 / G-CAND-500：社团作品唯一下载归档、参与画师视图可见；seq 480 / G-CAND-501：前台不互显社团—画师成员关系。 | `472-site-circle` 旧“远端不建档、无 `site_circle` 事件”断言失效；侧栏隐藏规则仍成立。 |
| 10、12 防误迁 | 手动绑定优先；显式社团证据不得误迁。 | GM-001（seq 537）：人工明确绑定优先于自动判断；GM-002（seq 538）：自动识别不得擅自拆开、覆盖或修改人工绑定；G-CAND-510（seq 489）：人工确认即账号级绑定。 | `549` 的 `manual` 旧断言 `splitLocal() === false` 正确，当前实现触发 `assignOwner`，属真实问题。 |
| 11 社团混档拆分 | 有真实个人署名的社团混档可独立拆分。 | GM-075（seq 549）：用户否认疑似关联后由用户决定是否独立建档；G-CAND-493（seq 472）：社团独立身份、成员画师独立；G-CAND-495（seq 474）：混排但不合并成员。 | `circle anchor`、`typed circle anchor` 不能整条沿用统一 `false`；需区分“真实个人署名可拆”与“纯社团/无个人证据不迁”。 |
| 13 多作者与两作品门槛 | 账号未在建表证据链中且不足至少两张作品独立归属证据，不得自动绑定；多作者合作作品要区分真实个人归属。 | GM-003（seq 539）：强证据可自动关联；GM-004（seq 540）：强证据自动、弱证据留人工；G-CAND-516（seq 495）：实质矛盾证据暂停新归属并交人工；G-CAND-517（seq 496）：冲突社团由人工指定唯一归档。 | `594` 的 `byName('other') === []` 符合裁定，当前返回 G/R34 两行属真实问题；两独立作品/重复内容/同目标 PID 等负例保留。 |
| 14 只读替身 | 真正仓储查询成功；旧替身缺接口是测试问题。 | 无独立产品规则；消费方受 G-CAND-493/495 的署名投影约束。 | `212` 的 `repo.classifiedSources is not a function` 是测试替身缺方法；真实 `createIdentityRepository` 已暴露该方法。 |
| 16 冲突待判 | 身份冲突需用户判定，不能机械确认或迁图。 | G-CAND-516（seq 495）：冲突时暂停新归属并交人工；G-CAND-517（seq 496）：证据不足阻止争议归档。 | `25-startup-throughput` 旧期望 `target === confirmed` 失效；当前实际 `pending` 与裁定方向一致，需按待判流程重定后续断言。 |
| 17–18 同站第二 UID | 同一画师文件夹不得绑定第二个同站不同个人的类 Danbooru 建表结果；指定提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」；保留正常绑定、跨站、一手站多账号与勾选。 | GM-130（seq 551）：同一画师可绑定同一平台多个真实账户；GM-131（seq 552）、GM-132（seq 553）保留多账号/补扫语义。**最新用户裁定对类 Danbooru 同站不同个人作更具体限制，按 AGENTS §2 以用户当前明确指令为先。** | `835` 第二候选确认 200 旧断言失效，实际 409 符合方向；但指定中文文案缺失，`835:108` 取消勾选保留流程需重写；`549:117–129` 负例保留。 |
| 05 下载与本地移动 | 点 5 进 5 目录；已有图（含 `old` 和数字目录）点 2/3/4/5 移到对应目录、不重下、不出现第二张、配套文件与记录一致、失败回滚；直接下载根目录。 | 最新用户裁定（第二阶段边界登记；完整移动验收属后续独立阶段）。 | `708` 旧期望 `画师甲/2/907_p0.jpg` 失效，实际 `画师甲/5/907_p0.jpg`；移动/去重/回滚专门覆盖不足，第三阶段处理。 |

---

## 3. 逐主题事实、受影响旧测试与精确位置

### 3.1 06–09：远端社团先登记，侧栏无同名本地档不显示

**代码事实**

- `src/server/identity/societies.js:15-27`：`recordSiteCircles` 遍历 `tags`，对 `tagTypes[name] === 'circle'` 且非空的标签调用 `createSociety` 建立 `confirmed` 社团，并写入 `site_circle` 事件；同一来源作品键已有事件则跳过（幂等）。
- `src/server/identity/societies.js:111-128`：`appearsInPanel` 仅要求 `status === 'confirmed'`；`listForPanel` 再按 `repo.localArtistsNamed(...)` 过滤，只有唯一同名本地画师才进入侧栏，重名或缺失均不显示。
- `src/server/identity/societies.js:29-36`：`siteWorksOfSociety` 也先要求 `appearsInPanel(society)`，因此远端已登记但无同名本地档的社团不会通过侧栏/作品归属展示。
- 结论：当前实现已经是“建档层先登记、显示层再过滤”的两层结构；用户裁定 06–09 与当前代码方向一致，旧测试的“完全不建档”断言失效。

**受影响测试与精确位置**

| 测试/行 | 旧断言/旧目标 | 实际结果（隔离日志） | 最新裁定下的新预期与归类 |
|---|---|---|---|
| `tests/integration/identity/472-site-circle.test.mjs:12-26`（Y/D/P 三例，第 19 行） | `listSocieties().map(name)` 仅为 `['group']`；`remote` 不建档；重复访问不重复；不猜成员。 | `['group','remote']`；日志 `targeted\tests_integration_identity_472-site-circle.test.mjs.log`。 | 旧断言失效。新预期：`group` 与 `remote` 均建档；`listForPanel` 仍只显示有唯一同名本地档的 `group`；重复访问社团数与事件数不增；`listSocietyRelations()` 为空。 |
| `tests/integration/identity/472-site-circle.test.mjs:63-81`（第 69–70 行） | 只有远端 `group` 标签时 `listSocieties() === []`、`listEvents('site_circle') === []`；历史孤立社团不显示；导入同名本地档后显示；移除后隐藏。 | 第 69 行实际 `[{id:1,name:'group',sourceUrl:null,status:'confirmed'}]`；第 70 行未执行。 | 旧断言失效。新预期：`listSocieties()` 含 `group`；`listEvents('site_circle')` 有 1 条 `Y:42`；`listForPanel` 在仅有 `group_extra` 时为空；创建本地 `group` 后显示 `[id]`；`clearForArtist` 后隐藏且 `listSocieties().length === 2`（`old` + `group`）。 |
| `tests/integration/identity/472-site-circle.test.mjs:28-42` | 低优先来源 D 证明社团，保留 Y 标签和同作品独立证据。 | 当前通过；保留。 | 保留为负例/回归：不因远端社团登记改写 Y 作品标签，不跨源伪造同一作品归属。 |
| `tests/integration/identity/472-site-circle.test.mjs:44-61` | D/P 适配器与取数链传递明确分类；普通文字 `circle` 不构成分类。 | 当前通过；保留。 | 保留：只认 `tagTypes[name] === 'circle'`，不把普通文字标签当分类。 |
| `tests/integration/identity/472-site-circle.test.mjs:83-91` | 目录名与当前名不同仍按本地目录认定；重名歧义不代选。 | 当前通过；保留。 | 保留：侧栏显示以唯一同名本地档为准，重名不自动选择。 |
| `tests/unit/b03/474-society-mixed-list.test.mjs:12-78` | 已确认且匹配本地画师才展示；未确认不出现；混排带 `type`；不合并成员/账号。 | 当前通过；保留。 | 保留；与 06–09 新规则一致。 |
| `tests/unit/identity/societies.test.js:14-117` | 社团独立建档、证据门、两类关系生命周期。 | 当前通过；保留。 | 保留。 |

**补充用例缺口（只列，不落测试）**

1. `472/474 remote circle registers once and stays hidden without local same-name folder`：对 Y/D/P 各跑两遍 `admitSourceRecord`，断言社团存在、事件恰 1 条、`listForPanel` 为空、关系/账号为空。
2. `472 remote circle appears after unique local same-name folder is added and hides after removal`：加入同名本地档后显示，`clearForArtist` 后隐藏但社团与事件仍保留。
3. `472 duplicate local names keep remote society hidden`：两个同名本地画师时不代选、不显示。
4. `472 remote society registration creates no membership or account`：显式断言 `listSocietyRelations()` 与 `listAllAccounts()` 不因远端标签变化。
5. `472 low-priority source proves society without rewriting Y tags`：现有 28–42 行可保留并补 D/P 变体。

**待确认**

- “先登记”是否要求 `listSocieties()` 对外可见远端社团，还是只要求数据库内部建档；本报告依据当前代码与日志记录为“建档可见、侧栏隐藏”。
- 远端 `site_circle` 事件是否必须长期保留，以及同名 `pending` 社团再次出现时是否合并/去重，现有测试未覆盖。

---

### 3.2 10–12 / 11：混档拆分、人工绑定保护与防误迁

**代码事实**

- `src/server/identity/credit-import.js:11-22`：`retainedAccount` 从同平台有效账号中找与实际文件夹唯一匹配的账号，并把 `manual` 视为已验证原档账号。
- `src/server/identity/credit-import.js:85-109`：`splitLocal` 读取已知/缺失分类事实并调用 `splitBatch`。
- `src/server/identity/credit-import.js:111-170`：`splitBatch` 通过 `creditIndex` 取第一位个人/社团；`circleOnly` 分支走 `importCircle`，个人分支在 `owner === artistId && !splitFrom` 时跳过；`splitFrom` 由 `retainedAccount` 决定。
- `src/server/identity/split-candidate.js:14-67`：`creditedFiles` 按账号 UID、目录、来源作品号匹配本地文件。
- `src/server/identity/split-candidate.js:69-78`：`transfer` 对每个匹配调用 `assignOwner({pid,yid,group}, artistId)`，这是当前三例失败的直接位置。
- `src/server/identity/split-candidate.js:89-131`：`importCredit` 在 `splitFrom` 时创建/复用目标画师并写绑定、迁图；`splitFrom` 存在时不会因 `manual` 而提前退出。
- `src/server/identity/coop-credits.js:21-51`：`creditIndex` 只把 `tagTypes === 'artist'` 计入 `people`，把 `circle` 或已确认社团名计入 `groups`；`first = people[0] ?? groups[0]`，`circleOnly = !people.length && groups.length > 0`。

**受影响测试与精确位置**

`tests/integration/identity/549-general-circle-identity.test.mjs:28-64` 循环 9 种模式，统一期望 `splitLocal() === false`、文件字节不变、账号不变、画师数 1。实际 3 种模式在 `split-candidate.js:75` 调用 `assignOwner({group:null,pid:null,yid:'912'}, 2)` 并抛错：

| 模式 | 夹具事实 | 实际结果 | 最新裁定下的判断 |
|---|---|---|---|
| `manual` | `home` 文件夹；`yande.re 912 guest.jpg`；账号 82 为 `origin:'manual'`、证据 `catalog_tag guest`。 | `assignOwner({group:null,pid:null,yid:'912'}, 2)` 被测试 `assert.fail` 捕获。 | **真实问题（10/12）**：人工绑定优先，自动拆分不得改写/迁移；旧 `splitLocal() === false` 断言正确，产品代码需整改。 |
| `circle anchor` | `home` 被 `createSociety(... site_circle ...)` 登记为社团；912 有 `guest` 的 `artist` 分类与候选账号 82（`auto`）。 | 同样调用 `assignOwner`。 | **边界需拆分（11 vs 10/12）**：若 `guest` 是真实个人署名，按 11 可独立拆分；若仅凭社团锚点无个人证据，则不得迁。旧统一 `false` 过粗，不能直接保留为唯一预期。 |
| `typed circle anchor` | 额外有 913：`tags:['home']`、`types:{home:'circle'}`；912 仍为 `guest` 个人署名与候选 82。 | 同样在 912 路径调用 `assignOwner`。 | **边界需拆分（11 vs 12）**：912 真实个人作品与 913 `circle` 作品必须分开断言；913 纯社团作品不得作为个人迁移，912 是否拆分取决于 11 的个人署名边界。 |

**当前通过、应保留的相关断言**

- `tests/integration/identity/549-general-circle-identity.test.mjs:66-115`：混档拆分、保留原档其他站点账号、`old`/`.mpkg` 移动、复用目录、首次全量位、`discoverArtist`；当前通过，保留。
- `tests/integration/identity/549-general-circle-identity.test.mjs:117-129`：Y/D/G/R34/S 第二个人 UID 被拒绝，P/TWITTER 允许；当前通过。新裁定下继续保留负例，但错误匹配目前仅 `/artist_folder_conflict/`，未验证指定中文提示。
- `tests/integration/identity/549-general-circle-identity.test.mjs:131-169`：拆分 D 账号并首次导入 Pixiv 资料一次；当前通过，保留。
- `tests/integration/identity/549-independent-files.test.mjs:32-71`、`:80-141`：启动按第一作者迁图、只首次收录、包/旋转文件移动、占用回滚、目录冲突；当前工作树把 `niliuchahui` 标为 `circle`，需作为 11 的回归保留并复核。
- `tests/integration/identity/549-auto-credits.test.mjs:33-38`：当前工作树新增 `env.startup.register()`、`Promise.all(env.wakeups)` 与 `env.fetched` 断言；属于未验收改动，保留待复跑。

**补充用例缺口（只列，不落测试）**

1. `549 manual bound account is never migrated`：10/12 核心负例；断言 `splitLocal() === false`、文件字节不变、账号集合不变、画师数不变、不调用 `assignOwner`。
2. `549 mixed circle folder splits real personal signature`：11 正例；`home` 为社团但 `guest` 有真实 `artist` 分类/候选账号时，只迁 `guest` 对应文件，不迁纯社团文件。
3. `549 typed circle-only file is never migrated`：`913` 只有 `home` 的 `circle` 分类，断言不建立个人 UID、不迁移到个人目录。
4. `549 circle anchor without personal signature does not migrate`：只有社团锚点、没有个人 `artist` 分类时保持原档。
5. `549 retained home account keeps cross-site bindings`：保留现有 66–115 行断言并补充“拆分后原档仍保留其他平台账号”。

**待确认**

- 11 的“真实个人署名”是否要求同时满足 `tagTypes[name] === 'artist'` 与可核验候选 UID；`typed circle anchor` 中 912 的个人证据是否足够触发拆分，需用户明确。
- 10/12 的“显式社团证据禁止误迁”是否仅禁止“无个人证据的社团作品”迁移，而不禁止“社团混档中的真实个人作品”独立拆分。
- `manual` 账号与 `auto` 候选同时存在时，是否永远保护原档 `manual` 行并拒绝拆分，即使候选有独立个人署名；当前测试按保护处理。

---

### 3.3 13：多作者署名、名字桥与两作品独立归属

**代码事实**

- `src/server/platform/adapters/gallery-booru.js:30-36`：`fetchArtist(name)` 先找 `work.tagTypes[name] === 'artist'` 的作品；即使 `work.artistTag !== name`（如 `tags_artist: 'other second'`），仍返回 `{ id:name, name, urls:[] }`，而不是 `null`。
- `src/server/identity/profile-cache.js:55-67`：`keysOf(row)` 把 `row.name` 及别名写入 `name` 键。
- `src/server/identity/profile-cache.js:153-195`：gallery 来源使用 `createProfileTags(db, site)` 按本地 `artist_name` 名字逐页请求；返回的空 URL `other` 记录也会把名字写入缓存。
- `src/server/identity/profile-tags.js:1-25`：从 `artist_name` 读取待刷新名字。
- `src/server/platform/adapters/yandere.js:25-32`：`galleryTagTypes` 将 `tags_artist` 拆成 `artist` 类型；`yandere.js:135-149` 的 `artistTag` 取第一个 artist 标签。
- `src/server/identity/work-artist.js:13-36`：Y/D 多作者解析；`:89-104` D 多作者返回 `artist_uncertain`。
- `src/server/platform/adapters/danbooru.js:19-35`：保留多作者有序标签与类别。
- `src/server/identity/startup-arbitration.js:26-44`：`sharedCredits` 只解释同一作品上的共同署名，不消去独立冲突、缺失证据或人工否认。
- `src/server/identity/cross-source-evidence.js:176-203`：`independentWorkCount` 将同一来源作品、相同内容摘要、共享目标 PID 合并；`:205-213` 的 `sufficient` 要求至少两份独立归属。
- `src/server/platform/priority.js:16-23` 与 `src/server/identity/repository.js:49`：真实仓储暴露 `classifiedSources()`，当前集合包含 `Y,D,S,G,R34` 及动态 `sakugabooru.com/yande.re` 适配器来源。

**受影响测试与精确位置**

| 测试/行 | 旧断言/旧目标 | 实际结果（隔离日志） | 最新裁定下的判断 |
|---|---|---|---|
| `tests/integration/platform/594-gallery-native.test.mjs:117-130`（第 128 行） | `tags_artist: 'other second'` 时，`index.byName('other')` 必须为空；`byAccount('TWITTER:author')` 仍为 G/R34；R34 `art` 仍保留 Twitter 链接。 | 第 128 行实际返回 `[{site:'G',uid:'other',name:'other'},{site:'R34',uid:'other',name:'other'}]`，期望 `[]`。 | **真实问题（13）**：多作者标签不得把 `other` 当作单人名建立名字桥；`byAccount('TWITTER:author')` 已通过，说明精确 `art` 查询/账号链接可保留。 |
| `tests/integration/platform/594-gallery-native.test.mjs` 其余 5 条 | 精确单 artist 标签、账号链接、平台来源等。 | 5 pass / 1 fail。 | 保留，作为 13 正例和回归。 |

**应保留的负例与相关回归**

- `tests/integration/identity/25-local-work-name-consensus.test.mjs:29-49`：两个独立 Y/D 作品可确认；`:51-63` 单作/重复/不同名/畸形/冲突/无效/近似保持 pending；`:65-76` denial 持久。保留。
- `tests/integration/identity/25-independent-pending.test.mjs:9-35`、`:61-74`、`:76-99`、`:101-134`：重复内容不达阈值、两独立作品确认、重试期间 pending、直接作品与 profile 合并。保留。
- `tests/integration/identity/25-independent-backlinks.test.mjs:21-49`：重复内容 pending、独立内容绑定、两份副本不耗尽样本。保留。
- `tests/integration/identity/1098-c28-local-work-promotion.test.mjs:9-73`、`:75-137`：历史候选不被主页链接 promotion、重查保留一条 verified backlink。保留。
- `tests/integration/identity/1098-cross-source-discovery.test.mjs:42-150`：多源回链、冲突候选、重复内容、两独立作品。保留。
- `tests/integration/identity/1098-startup-source-discovery.test.mjs:45-69`（多作者/冲突候选与人工确认）、`:232-255`（F-06 单强身份重试）、`:257-294`（人工解绑）、`:296-326`（F-08 平台独立）、`:328-364`（D 多标签收敛/单作品待候选/不同账号待候选）。保留并复核 13/16/17 交叉语义。
- `tests/integration/identity/25-folder-discovery.test.mjs:192-228`（circle folder exact records 需独立 Pixiv ownership）、`:233-249`（D 文件夹需两个不同本地 hash 与验证签名）、`:263-273`（弱名字不能单独 bootstrap Pixiv）。保留。
- `tests/integration/identity/binding.test.js:22-237`（人工优先、自动不改写、强弱证据分流、否认/独立建档）；`routes.test.js:39-242`（人工绑定入口与候选确认）；`conflicts.test.js:15-147`（同平台同 UID 多画师冲突）。保留为边界回归。

**补充用例缺口（只列，不落测试）**

1. `25 multi-artist gallery tags do not create a name bridge for second author`：G/R34 `tags_artist:'other second'`；断言 `byName('other') === []`，`byAccount('TWITTER:author')` 仍为 G/R34，`links({site:'R34',uid:'art'})` 仍含 Twitter 来源。
2. `25 exact single artist tag still bridges gallery profile`：`tags_artist:'art'` 保持现有正例。
3. `25 collaboration tags never bind an unrelated second artist by name`：两作者作品只允许真实个人归属/合绘证据，不得把第二作者名字当单人名桥。
4. `25 duplicate content and shared target PID do not satisfy two independent works`：在现有 25 独立作品测试上明确重复内容/共享目标 PID 的负例边界。
5. `25 profile-only evidence without build chain does not auto-bind`：验证“账号未在建表证据链中 + 不足两张独立作品”不自动绑定。

**待确认**

- “建表证据链”是否专指 `local_work_author` / 建表时作品署名证据，还是包含后续回链、主页链接、资料页；本报告按当前 `cross-source-evidence.js` 与 `startup-arbitration.js` 的 `independentWorkCount`/`sufficient` 口径记录。
- 合作作品中的“真实个人归属”是否以第一位个人 artist 标签为准；Y/D 的 `artist.json` 多作者行为与 G/R34 的 `tags_artist` 精确匹配是否需要统一口径，现有 `25-local-work-name-consensus` 依赖 Y/D 多作者作品可确认第一位作者。

---

### 3.4 14：真实仓储可调用，旧只读测试替身缺 `classifiedSources`

**代码事实**

- `tests/integration/platform/212-shared-image-routing.test.mjs:73-87`：测试构造的只读 `repo` 仅有 `listSocieties`、`listAccounts`、`listAllAccounts`，没有 `classifiedSources`。
- `src/server/identity/coop-credits.js:2-4`：`creditIndex(repo)` 第一行即调用 `repo.classifiedSources()`；`:57-75` 的 `createCoopProjection` 首次调用时初始化该索引。
- 隔离真实仓储 probe 日志 `D:\tmp\r275-isolated-20261219\targeted\probe-742.log` 实际输出：`{"hasClassifiedSources":"function","classified":["Y","D","S","G","R34"],"out":null}`。
- 真实仓储 `src/server/identity/repository.js:49` 暴露 `classifiedSources: priority.classifiedSources`；`src/server/platform/priority.js:16-23` 返回上述集合并追加动态来源。
- 因此 `212` 的 `TypeError: repo.classifiedSources is not a function` 是测试替身缺接口，不是真实仓储/产品源码缺失。用户裁定 14 与此一致。

**受影响测试与精确位置**

| 测试/行 | 旧目标 | 实际结果 | 新预期与归类 |
|---|---|---|---|
| `tests/integration/platform/212-shared-image-routing.test.mjs:73-87` | 只读署名投影不枚举账号；`[reads, scans]` 必须为 `[1,0]`。 | 第 80 行调用 `createCoopProjection(repo)` 时在 `coop-credits.js:4` 抛 `TypeError: repo.classifiedSources is not a function`；其余 11 条通过。 | **测试替身问题**：为 `repo` 补 `classifiedSources: () => new Set(['Y','D','S','G','R34'])`，或改用统一真实测试仓储夹具；保留 `[reads, scans] === [1,0]`。无需产品源码改动。 |

**补充用例缺口（只列，不落测试）**

- `742 read-only credit projection uses classifiedSources and scans accounts zero times`：替身提供 `classifiedSources` 后断言 `reads=1`、`scans=0`；另补一条真实仓储集成验证 `createCoopProjection(createIdentityRepository(...))` 可调用。

**待确认**

- 是只补 `classifiedSources` 方法，还是把该测试统一迁移到真实仓储夹具；本报告只列事实，两种都符合用户裁定 14 的方向，由测试更新阶段选择。

---

### 3.5 16：冲突证据必须保持待判，不得自动确认

**代码事实**

- `src/server/identity/startup-arbitration.js:108-141`：`multiple` 在非一手站且候选不唯一/已有 pending 未覆盖/已绑定时置真；`independentAllowed` 仅当候选唯一或来源非分类站；`independent` 要求 `independentWorkCount(pairs) >= 2`、所有结果 `ok` 且候选唯一；`unanimous` 还要求 `!multiple && !retry && ...`。不满足时走 `queueCandidate`，不会自动确认。
- `src/server/identity/startup-arbitration.js:26-44`：`sharedCredits` 仅解释同一作品上的共同署名，独立冲突/缺失证据/人工否认不能被消去。
- `src/server/identity/cross-source-evidence.js:176-213`：`independentWorkCount` 合并同一来源作品、同内容摘要、共享目标 PID；`sufficient` 需至少两份独立归属。

**受影响测试与精确位置**

| 测试/行 | 旧断言/旧目标 | 实际结果 | 最新裁定下的新预期与归类 |
|---|---|---|---|
| `tests/integration/identity/25-startup-throughput.test.mjs:33-50`（`conflict=true`，第 44 行） | target 候选最终 `confirmed`；first 保持 `pending`；events=1；authors=2；requests=7+authors。 | 诊断 `{"requests":9,"authors":2,"status":"pending"}`；第 44 行实际 `pending`，期望 `confirmed`。`conflict=false` 分支通过。 | **旧断言失效（16）**：冲突分支 target 应保持 `pending`，不自动确认、不迁图；`authors=2`、`requests=9` 可作为冲突核查证据保留；后续 `events`、请求尾项等断言需按待判流程重定。 |
| `tests/integration/identity/25-startup-throughput.test.mjs:53-...`（`conflict=false` 与串行验证） | 无冲突时两独立作品可确认；串行读取重复作者只解析一次。 | 5 pass / 1 fail。 | 保留，作为 16 正例/回归。 |

**应保留的负例与相关回归**

- `tests/integration/identity/25-pending-restart.test.mjs`、`25-startup-jobs-pending.test.mjs`、`25-real-startup.test.mjs`：pending 启动重查、重试、批量确认场景；保留并复核 13 阈值/16 待判流程。
- `tests/integration/identity/25-local-work-name-consensus.test.mjs:51-63`：单作/重复/不同名/畸形/冲突/无效/近似保持 pending；保留。
- `tests/integration/identity/25-independent-pending.test.mjs:76-99`：重试期间 pending；保留。
- `tests/integration/identity/1098-startup-source-discovery.test.mjs:45-69`、`:328-364`：冲突候选人工确认、D 多标签不同账号待候选；保留。

**补充用例缺口（只列，不落测试）**

1. `25 conflicting local evidence stays pending for user decision`：`conflict=true`；断言 target 与 first 均 `pending`、无自动账号、无文件移动、无 `confirmed` 状态；当前旧断言红，更新后应绿。
2. `25 conflicting evidence can be manually confirmed only by explicit user action`：冲突候选保持 pending 后，人工确认才写绑定/更新状态；未确认前不得迁移。
3. `25 non-conflicting two independent works still confirm`：保留 `conflict=false` 分支。
4. `25 shared co-credit does not erase independent conflict or denial`：合绘共同署名存在时仍保留独立冲突/否认负例。

**待确认**

- 冲突 `pending` 后 UI/接口如何显示“待用户判定”，以及人工确认入口是否沿用现有候选确认接口。
- 何种证据可消解冲突（例如人工确认、独立第三方来源、撤销争议来源）；当前测试只证明“不能自动确认”，未定义消解条件。

---

### 3.6 17–18：同站第二 UID 拒绝、指定提示与勾选保留

**代码事实**

- `src/server/identity/binding.js:103-106`：`occupiedCatalog` 只在 `repo.classifiedSources().has(platform)` 时检查；同一 `artistId` 下已有同平台、未归档、不同 `account_uid` 的账号即判定占用。
- `src/server/identity/binding.js:108-123`：`writeBinding` 在新增绑定前执行上述检查；`origin === 'auto'` 时进入候选队列，人工来源直接 `throw conflict('artist_folder_conflict')`。`:349-354` 的 `restoreAccount` 对恢复归档账号执行同一检查。
- `src/server/identity/binding.js:24-40`、`:42-49`、`:52-60`：勾选集合独立于抓取集合；`afterBind` 仅在首次确认时自动勾选，解除全部有效账号后 `rebalanceArtist` 回到 `pending_identity`，后续重新绑定不应无条件改写既有勾选。
- `src/server/platform/priority.js:16-23`：当前 `classifiedSources()` 为 `Y,D,S,G,R34` 加动态 `sakugabooru.com` / `yande.re` 适配器来源；`P`、`TWITTER` 不在其中。`src/server/identity/repository.js:49` 暴露该查询面。
- `src/server/errors.js:15-19`：`conflict(message)` 创建 `status = 409` 的 `Error`；`src/server/http.js:127-136` 未提供 `err.payload` 时返回 `{ error: err.message ?? 'internal' }`。
- `src/web/api.js:8-19`：非 2xx 时抛出 `payload.error`；`src/web/artist-panel/SourceManagerModal.vue:166-180` 显示 `未生效（${body.error ?? 'unknown'}）`；`src/web/artist-panel/SearchCandidates.vue:103-117` 不读取 `payload.error`，固定显示“确认未生效，请核对候选状态。”。
- `src/server/identity/split-candidate.js:98`、`:114`、`:163` 与 `src/server/library/split-folder.js:18`、`:24` 也使用 `artist_folder_conflict`，但它们分别承担拆分候选、原档多账号和目录冲突判断，不能仅凭错误码相同就视为同一业务规则。
- 在 `src`、`tests` 中检索用户指定的中文提示“一个画师文件夹仅支持绑定一条类danbooru建表结果”：**0 命中**；当前只有错误码 `artist_folder_conflict`。

**受影响测试与精确位置**

| 测试/行 | 旧断言/旧目标 | 实际结果（隔离日志） | 最新裁定下的新预期与归类 |
|---|---|---|---|
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs:49-106`（第 90、95–96 行） | 两个 Y 候选 `first(501)`、`second(502)` 均可分别确认 200；确认第二个后勾选恢复 `selectionBeforeConfirm`；随后 Pixiv 9001 自动账号独立且追加勾选。 | 第 90 行第一个候选确认 200；第 95–96 行第二个候选确认实际 `409 !== 200`；后续 Pixiv 断言未执行。 | **旧断言失效（17）**：第二个同站不同 UID 必须拒绝，第一个保持有效；新用例应断言 `409`、指定中文提示、第二候选不新增账号/不覆盖第一绑定、取消勾选状态保持；随后继续验证 Pixiv 9001 正常绑定与勾选追加。 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs:108-153`（第 134、141 行） | 首次 `POST /api/accounts` 绑定 `501` 成功并默认勾选；取消勾选后绑定 `502` 仍成功且选择保持 `[]`；删除两个账号后重搜、重绑 `501` 仍保持未勾选。 | 第一次 `bind('501')` 的 `200` 断言通过；第 141 行调用 `bind('502')` 时，第 134 行断言实际 `409 !== 200`；删除、重搜、重绑断言未执行。 | **旧断言失效（17–18）**：第二次绑定改为断言 `409` 与指定提示；保留“首次绑定默认勾选、取消勾选后拒绝不改变选择”的断言；删除流程改为只删除有效账号 `501`，验证回到 `pending_identity` 后重绑 `501` 仍保持未勾选。 |
| `tests/unit/b12/835-compact-prefix-inputs.test.mjs:155-180` | 已移除搜索建档的编号复用后，文件夹画师确认候选仍保留取消勾选。 | 当前通过。 | **保留（18）**：作为“候选确认不覆盖既有未勾选选择”的独立回归。 |
| `tests/integration/identity/549-general-circle-identity.test.mjs:117-129` | Y/D/G/R34/S 第二个人 UID：自动路径入候选、人工路径抛 `/artist_folder_conflict/`；P/TWITTER 可自动关联。 | 当前通过。 | **保留并补充（17–18）**：负例方向正确；补断言指定中文提示，并补动态分类来源与 `restoreAccount` 场景。 |
| `tests/integration/identity/551-multi-account.test.mjs:7-57` | 一手站 Pixiv 同平台多真实账号：Y 回链、本地 P、重复内容三类均可绑定；第二 UID 达阈值后继续绑定。 | 当前通过。 | **保留（17–18 例外）**：Pixiv 属一手站，正常多账号与跨站绑定不得被类 Danbooru 限制误伤。 |
| `tests/integration/identity/551-multi-account.test.mjs:59-99` | 旧基线期望两个 Y 账号 `710`、`711` 都绑定；当前工作树改为 Y 账号为空、两个候选均 `pending`。 | 当前工作树断言为“均不绑定、两候选 pending”；旧基线与当前工作树均需按最新裁定复核。 | **重点待确认（17–18）**：最新裁定明确“不得绑定第二个”且“保留首次”，当前“两个都 pending”可能过严；应验证首个可绑定、第二个拒绝/待处理，而不是两个都不绑定。 |

**补充用例缺口（只列，不落测试）**

1. `835 second same-site catalog UID returns 409 with required Chinese message`：首次绑定 `501` 后，第二个 `502` 的 HTTP 响应体含“一个画师文件夹仅支持绑定一条类danbooru建表结果”，状态 409，账号表与绑定选择不变。
2. `835 rejected second candidate does not replace first binding or selection`：第一个账号保留；第二候选被拒后不新增账号、不改变 `listSelection()`；随后 Pixiv 9001 正常绑定。
3. `835 delete only valid account then rebind preserves unchecked selection`：仅删除有效 `501`，验证 `pending_identity`、重搜、重绑后选择仍为空。
4. `835 restore archived second catalog UID is rejected while first active`：同一画师存在有效 `501`，归档的 `502` 通过 `PATCH /api/accounts/:id` 恢复为 `active` 时应拒绝；先归档 `501` 后再恢复 `502` 的边界另列。
5. `835 dynamic classified adapter source follows same restriction`：为 `sakugabooru.com` / `yande.re` 动态适配器来源建立第二个 UID，断言与内置分类来源一致。
6. `835 P and TWITTER multi-account remain allowed`：保留现有 P/TWITTER 正例，防止限制外溢到一手站。

**待确认**

- “类 Danbooru”是否就是当前 `classifiedSources()` 的 `Y,D,S,G,R34` 加动态适配器来源；是否包含其他未来分类站点。
- 指定中文提示由服务端 `conflict(...)` 消息返回、由前端映射，还是两端都保证；`SearchCandidates.vue` 当前不读 `error`，只改服务端消息不会自动覆盖该入口。
- 第二个同站 UID 被拒后，第一个绑定是否在所有入口（候选确认、来源管理新增、归档恢复）都保持有效；当前 `occupiedCatalog` 方向是保留第一行，但缺少完整断言。
- `551-multi-account.test.mjs:59-99` 当前“两候选均 pending”与最新“保留首次”是否冲突，需用户明确测试基线。
- “画师文件夹”是按 `artistId` 现有绑定判断，还是按目录路径/复用文件夹判断；同一目录被不同 `artistId` 复用时是否同样受限。

---

### 3.7 05 / 第三阶段直接消费方：下载版本与本地移动（仅登记，不提前施工）

**代码事实**

- `src/server/download/card-resolver.js:134-198`：卡片解析先调用 `creditOwner`（`:140`），再构造 `placeLocal`（`:146`）；当 `tier` 为 2/3/4/5 或非 `force` 请求时，本地完成判断优先于远端取图（`:147`）。`force` 且无数字档时，`:181` 以 `placeLocal` 返回的服务端路径作为 `replacePath`，不采用客户端路径。
- `src/server/download/local-placement.js:16-40`：`existingImages` 遍历 `listAllFiles()`，经 `fileBelongsToCard` 匹配本卡片，检查文件存在、非空、是文件、所在目录与 `artist_folder.rel_path` 一致、路径段合法、真实路径位于图库根内；任一不满足抛 `invalid_source_path`（`:29`）。内容摘要与记录不一致抛 `source_changed`（`:32`）；按当前版本、目标目录、同画师排序，只保留与首选摘要相同的文件。
- `src/server/download/local-placement.js:42-47`：`targetName` 按目标画师名替换文件名中的旧画师名；`:49-58` 目标目录为 `tier ? 根/画师/数字档 : 根/画师`，原位且无副本时直接返回；`:59-62` 存在活动任务占用源文件时抛 `source_changed`；`:64-66` 目标名经 `freeNameOf` 避免覆盖。
- `src/server/download/local-placement.js:82-96`：`movePackages` 复用 `planSplitPackage` 移动/联动 `.mpkg`；`:97-131` 创建目标目录、移动 `.rot`、清理同内容副本、移动主图并更新 `local_file`，经 `withSplitFolder` 与 `undoOperations` 在失败时回滚，成功后发布 `task` 通知。
- `src/server/library/split-folder.js:10-35`：拆分与本地移动共用文件夹创建、`artist_folder` 注册和源路径校验；`:63` 执行 `transferFile`。
- `src/server/waterfall/card-file.js:3-10`：`fileBelongsToCard` 以版本行 ID 或文件名解析的 `source/sourcePid` 匹配；Pixiv 还要求页索引一致，避免跨站同号或不同页误认。
- `src/server/waterfall/repository.js:35-72`：预览/选档按 `fileBelongsToCard` 选当前本地文件，支持同内容跨站共享；`:75-78` 按归属投影主作者；`:127-152` 预览只读当前页；`:157-166` 定位与预览同源；`:177-228` 个人视图、社团视图和参与卡均消费同一归属与文件投影。
- `src/server/waterfall/domain.js:33-34`、`:62`：社团作品/参与画师视图注入归属与协作投影；`src/server/download/domain.js:72-75` 将 `createLocalPlacement` 注入下载解析；`src/server/download/service.js:144-147`、`:194-195`、`:253-264` 传递本地完成、任务准入和当前点击有效性；`src/server/main.js:124-127`、`:158-169`、`:175`、`:264-280`、`:465-480` 是正式组合根与启动接线。

**受影响测试与精确位置**

| 测试/行 | 旧断言/旧目标 | 实际结果（隔离日志） | 最新裁定下的判断 |
|---|---|---|---|
| `tests/integration/download/708-preview-overwrite.test.mjs:8-38`（第 28 行） | 预置 `画师甲/2/907_p0.jpg`；请求 `tier:5, force:true`；旧期望任务目标仍为 `画师甲/2/907_p0.jpg`，再覆盖原图并保留 p1。 | 第 28 行实际 `画师甲/5/907_p0.jpg`，期望 `画师甲/2/907_p0.jpg`；后续 `task_exists`、覆盖、p1 未动、文件数断言未执行。 | **旧断言失效（05）**：点 5 进入 5 目录符合新裁定。但本用例混装了“选档本地移动”和“强制覆盖”，需拆成移动用例与直接下载/覆盖用例；当前夹具无 `work_version` 行，`fileBelongsToCard` 未匹配到预置文件，未真正走到本地移动断言。 |
| `tests/integration/b12/907-deferred-force.test.mjs:25-94`、`tests/integration/b12/907-restart-force.test.mjs:25-...` | 首次下载完成后，429 排队保留人工 `force`，恢复/重启后仍建新任务且原图不变。 | 两者均在第二次请求的 `local-placement.js:29` 抛 `invalid_source_path`（409），未进入延迟/重启断言。 | **第三阶段登记（05/直接消费方）**：测试夹具只插入 `artist`/`artist_name`，未预置 `artist_folder`；首次下载由 `worker.js:54-62` 写 `local_file`（带 `versionId`），第二次本地移动发现 `getFolder(1)` 为空而拒绝。需先补夹具目录事实，再判断是否存在“首次下载应自动登记画师目录”的产品问题。 |
| `tests/integration/download/1066-response-bound-version-race.test.js:20-88`（第 81、85 行） | 选源响应晚于新版准入时绑定新版任务；响应仍指旧原图时按本地完成跳过。 | 两个用例均在 `local-placement.js:29` 抛 `invalid_source_path`，未进入版本竞态断言。 | **第三阶段登记（05/版本）**：与 907 同源，先核对夹具 `artist_folder` 与 `local_file` 的一致性，再决定是夹具修正还是产品目录登记缺失。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:76-86` | D 站 artist-only 归属，`tier=null,2,3,4,5` 均落到个人目录（数字档追加 `/2`…`/5`），社团视图仍显示该作品。 | 当前不在全量失败名单。 | **保留为第三阶段联测**：覆盖下载目录投影与社团视图；不是已有图跨目录移动专项。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:88-94` | 有序个人作者覆盖旧归档目录，即使卡片带 sources。 | 当前通过。 | 保留：验证归属优先于归档目录。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:96-113` | 不同 `existing/typed` 组合下，目标为个人目录或社团目录，下载后 `local_complete`，社团关联标记正确。 | 当前通过。 | 保留：验证下载目录与卡片/预览投影一致。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:115-131` | 合作作品由第二作者发布时第一作者控制；个人首发但社团标作 artist 时社团仍有参与卡。 | 当前通过。 | 保留：13/16/归属投影联测。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:133-163` | 独立建画师/新建画师后共显同一作品；旧 `circle/old` 下图片与 `.mpkg` 各迁到 `meion/old` 一份，预览/定位/本地完成一致。 | 当前通过。 | 保留：覆盖拆分路径的本地移动、包联动和归属投影；仍不覆盖 `local-placement` 的 2/3/4/5 原位换档。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:165-175` | 启动读取存量 Y circle、重复启动仅一个社团、独立视图含无 PID 合作作品。 | 当前通过。 | 保留：启动/社团投影回归。 |

**补充用例缺口（只列，不落测试）**

1. `local-placement root and old move to tier 2/3/4/5 without redownload`：已有图在根目录、`old`、任意数字目录时，点 2/3/4/5 只移动，不创建远端下载任务，不出现第二张相同图。
2. `local-placement same content duplicates collapse to one while different versions remain`：同页同摘要副本清理；不同内容版本独立保留；目标冲突和活动任务占用分别报 `target_conflict`/`source_changed`。
3. `local-placement moves mpkg rot and records atomically with rollback`：`.mpkg`、`.rot`、`local_file.artist_id/rel_path` 同步更新；任一步失败逆序回滚文件、包、目录和记录。
4. `local-placement publishes task notification after move`：移动成功发布 `task` 通知，失败不发布。
5. `card-resolver local placement precedes remote fetch for tier and force`：验证 `creditOwner`、`placeLocal`、`localComplete`、`replacePath` 的调用顺序和结果；直接下载根目录与详情强制覆盖分开断言。
6. `card-file separates cross-site same number and Pixiv pages`：`fileBelongsToCard` 的 Y/D/G/R34/S 同号、Pixiv 不同页、版本 ID 与文件名回退边界。
7. `907 and 1066 fixtures seed artist_folder before local placement`：补夹具目录后重跑，确认 `invalid_source_path` 消失；若仍失败，再记录为产品目录登记缺口。
8. `waterfall preview/reveal/cards follow file after local move`：移动后 `previewFacts`、`revealTarget`、个人卡/社团卡均指向新路径，旧路径不再显示为当前文件。

**待确认**

- 已有图在 `tier` 2/3/4/5 请求下，接口应返回 `local_complete`（不建任务）还是建立“移动任务”；当前 `card-resolver.js:146-147` 是本地完成后直接返回，测试需按此拆分。
- 同一作品“不同内容”是否属于独立版本并允许并存；同内容但文件名不同是否只保留一份，以哪一份为权威路径。
- `907`、`1066` 的 `invalid_source_path` 是夹具未登记 `artist_folder`，还是首次下载创建新画师目录时产品确实漏登记；需第三阶段先核对真实调用链。
- `708` 的“强制覆盖”与 05“已有图移动”是否为两个独立行为；直接下载根目录时的覆盖规则是否仍沿用既有覆盖裁定。

---

## 4. 相邻旧测试与未验收 astra 改动（保留、复核与质疑）

**未验收实现与历史报告**

- `artifacts/B03/circle-y123-20261218/report-astra-circle-split.md` 明确基于 `7562eb7` 与接手时未提交工作树，涉及身份、社团、下载、瀑布流等模块，且自述“仅交付代码与本报告”，未完成真实库/装载验收。该报告和当前源码应作为可信原始材料，不当作已验收结论。
- `artifacts/B05/live-7562eb7-20261217-234019/report-astra-general-circle-identity.md` 与 `report-astra-general-circle-continuation.md` 记录过早期实现与部分绿态（例如 549 组 15/15、539 组 3/3 等）；但当前隔离全量仍失败 27 条，且 `549-general-circle-identity.test.mjs` 当前 3 条失败，历史 PASS 不能证明当前工作树通过。
- `artifacts/B05/live-7562eb7-20261217-234019/report-group-general-circle-gate.md:34-49` 曾对 `539`、`551` 断言改动做过独立核验，其理由是两个 Twitter UID 属不同平台/一手站例外，且 551 原文允许同平台多真实账户；最新 17–18 进一步明确“同一画师文件夹不得绑定第二个同站不同个人的类 Danbooru 建表结果”，因此 551 当前工作树需重新裁定，不能直接沿用旧 gate 的“两候选 pending”结论。

**相邻测试核对表**

| 测试/行 | 当前内容/工作树状态 | 判断与待复核点 |
|---|---|---|
| `tests/integration/identity/549-independent-files.test.mjs:20-21`、`:32-71`、`:80-141` | 当前工作树把 `niliuchahui` 标为 `circle`；覆盖启动拆分、首次收录、包/旋转移动、占包与 DB 触发器回滚、目录冲突、未勾选否认。 | 当前不在失败名单；保留为 11/13 回归，但需复核 `circle` 分类改动是否符合最新裁定，以及“第一作者/真实个人署名”的边界。 |
| `tests/integration/identity/549-auto-credits.test.mjs:33-38` | 当前工作树新增 `env.startup.register()`、`Promise.all(env.wakeups)`、`env.fetched` 断言，覆盖 Y1/Y2/Y3 顺序收录与包迁移。 | 未验收改动；需复跑并确认是否与 13/17 的新规则一致，不能仅凭新增断言判通过。 |
| `tests/integration/identity/539-external-profiles.test.mjs:21-54` | 当前工作树把 D/Y 资料引出的两个 Twitter 账号改为直接绑定、候选为空；保留 inactive/denied 负例。 | 若确认 Twitter 属一手站多账号例外，则保留；必须复核其没有放宽 D/Y 同站第二个 UID 的限制。 |
| `tests/integration/identity/551-multi-account.test.mjs:7-57` | P 站 Y 回链、本地 P、重复内容三类多账号正例。 | 保留，作为一手站多账号正例。 |
| `tests/integration/identity/551-multi-account.test.mjs:59-99` | 当前工作树改为 Y 账号为空、`710/711` 两候选均 `pending`；旧基线期望两个 Y 账号都绑定。 | **重点质疑**：最新 17–18 要求保留首次、拒绝第二个；当前“两个都不绑定”可能过严，需用户裁定后再更新断言。 |
| `tests/integration/identity/472-coop-waterfall.test.mjs:76-175` | 当前工作树改为 `amber_studio` 并扩充社团/下载/拆分/启动断言。 | 当前不在失败名单；保留为第三阶段联测，复核其 `circle`/`artist` 分类与 11/13 最新裁定。 |
| `tests/integration/identity/549-general-circle-identity.test.mjs:28-64` | 当前未跟踪的新测试文件，9 种 `no transfer` 模式；`manual`、`circle anchor`、`typed circle anchor` 3 条失败。 | 旧统一 `false` 预期不能整条沿用：`manual` 属 10/12 真实问题；`circle anchor`/`typed circle anchor` 需按 11 拆成正例/负例。 |
| `tests/integration/library/640-startup-library-scan.test.mjs:63-160` | 当前工作树新增桌面启动器超时/HTTP 等待测试。 | 与本第二阶段身份/社团主题无关，属并行改动；本报告不评价、不触碰。 |
| `tests/integration/identity/1098-firstparty-multiple.test.mjs:8-37` | 多主页链接 promotion、Pixiv→Bluesky；一手站多账号。 | 保留；复核不把一手站例外扩展到类 Danbooru 同站。 |
| `tests/integration/identity/1098-startup-independent-platforms.test.mjs:29-129` | Y/P 独立强账号、P 分歧、Y 人工解绑保护等。 | 保留；复核 Y 第二 UID 与 17–18 的交叉行为。 |
| `tests/integration/identity/1098-startup-source-discovery.test.mjs:45-69`、`:232-255`、`:257-294`、`:296-326`、`:328-364` | 多作者/冲突候选人工确认、单强身份重试、人工解绑、平台独立、D 多标签收敛/单作品待候选/不同账号待候选。 | 保留；13/16/17 交叉点需补断言，不因旧绿态跳过。 |
| `tests/integration/identity/1098-cross-source-discovery.test.mjs:42-150`、`1098-again-backlinks.test.mjs`、`1098-c28-shared-target-backlinks.test.mjs`、`1098-yande-corroboration.test.mjs` | 多源回链、重复内容、共享目标 PID、两独立作品、延迟/失败重试。 | 保留为 13/16 回归；明确重复内容/共享目标不计两独立归属。 |
| `tests/integration/identity/25-local-work-name-consensus.test.mjs:29-76`、`25-independent-pending.test.mjs:9-134`、`25-independent-backlinks.test.mjs:21-49` | 两独立作品确认、重复内容 pending、重试期间 pending、直接作品+资料合并、否认持久。 | 保留；与 13 的“建表证据链/两作品独立归属”口径逐条对齐。 |
| `tests/integration/identity/25-folder-discovery.test.mjs:192-273` | circle folder 需独立 Pixiv ownership；D 文件夹需两个不同本地 hash；弱名字不能单独 bootstrap。 | 保留；作为 13/16 负例。 |
| `tests/integration/identity/binding.test.js:22-237`、`routes.test.js:39-242`、`conflicts.test.js:15-147` | 人工优先、自动不改写、强弱分流、否认/独立建档、唯一绑定入口、冲突检测。 | 保留为边界回归；补 17–18 指定提示、恢复归档和选择保持断言。 |

---

## 5. 待用户裁定与歧义（只列问题，不预判实现）

1. **06–09 远端社团**：是否要求 `listSocieties()` 对外可见远端社团，还是只要求数据库内部先登记；`site_circle` 事件是否长期保留；删除同名本地档后社团登记是否保留；同名 `pending` 社团再次出现时是否合并/去重。
2. **10/12 与 11 的边界**：`circle anchor`、`typed circle anchor` 中，仅 `tagTypes[name] === 'artist'` 是否算“真实个人署名”，还是还需可核验候选 UID；“显式社团证据禁止误迁”是否仅禁止纯社团作品迁移；`manual` 绑定是否在所有混档情况下绝对优先。
3. **13 的证据链与独立性**： “建表证据链”具体指哪些记录（`local_work_author`、建表时作品署名、后续回链、主页链接、资料页）；两张独立作品是否排除重复内容、共享目标 PID、重复重试、合作署名；Y/D 多作者作品与 G/R34 `tags_artist` 是否统一口径。
4. **17–18 的平台范围与提示层**：类 Danbooru 平台是否就是当前 `classifiedSources()`（含动态适配器）；指定中文提示由 HTTP 错误体、前端映射还是两端共同保证；第二 UID 被拒后第一绑定是否始终保留；`551` 当前“两候选均 pending”与“保留首次”如何取舍；文件夹边界按 `artistId` 还是路径复用。
5. **16 冲突待判**：冲突 `pending` 的 UI/接口如何显示和人工确认；哪些证据可消解冲突（人工确认、独立第三方来源、撤销争议来源）；确认前是否一律禁止迁图和自动绑定；`events`、请求次数等旧断言按何种新流程重定。
6. **14 替身修复范围**：只给 `212` 的只读 `repo` 补 `classifiedSources`，还是统一迁移到真实仓储夹具；是否要覆盖动态分类来源。
7. **05 / 第三阶段移动语义**：已有图在根、`old`、数字目录间移动时，接口返回 `local_complete` 还是建立移动任务；同内容副本、不同内容版本、`.mpkg`/`.rot`/数据库记录、失败回滚和 `force` 覆盖的边界；`907`/`1066` 的 `invalid_source_path` 是夹具缺 `artist_folder` 还是产品首次下载漏登记目录。
8. **既有未验收 astra 测试改动**：`539`、`551`、`549-independent`、`549-auto`、`472-coop` 以及新文件 `549-general-circle-identity` 哪些保留、回退或按最新裁定重写；旧 gate 报告中的“两候选 pending”和“Twitter 两账号直接绑定”是否均被最新 17–18 覆盖。

---

## 6. 可复核命令、隔离日志与历史证据

以下为本任务在隔离副本 `D:\tmp\r275-isolated-20261219\repo` 已取得的证据；报告撰写阶段未再次启动服务或重跑全量。隔离副本与工作树 `src/`、`tests/`、`tools/` 的 SHA-256 核对输出为 `CHECKED=2109 DIFF_COUNT=0 MISSING=0`。复跑前在 PowerShell 会话清空 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及对应小写变量；测试使用隔离数据目录与 `18199`、`18299` 等端口，未接触生产实例。

```powershell
Set-Location D:\tmp\r275-isolated-20261219\repo
node --test --test-concurrency=1 *> D:\tmp\r275-isolated-20261219\full-run.log
node --test tests/integration/identity/472-site-circle.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_identity_472-site-circle.test.mjs.log
node --test tests/integration/identity/549-general-circle-identity.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_identity_549-general-circle-identity.test.mjs.log
node --test tests/integration/platform/594-gallery-native.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_platform_594-gallery-native.test.mjs.log
node --test tests/integration/platform/212-shared-image-routing.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_platform_212-shared-image-routing.test.mjs.log
node --test tests/integration/identity/25-startup-throughput.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_identity_25-startup-throughput.test.mjs.log
node --test tests/unit/b12/835-compact-prefix-inputs.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_unit_b12_835-compact-prefix-inputs.test.mjs.log
node --test tests/integration/download/708-preview-overwrite.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_download_708-preview-overwrite.test.mjs.log
node --test tests/integration/b12/907-deferred-force.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_b12_907-deferred-force.test.mjs.log
node --test tests/integration/b12/907-restart-force.test.mjs *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_b12_907-restart-force.test.mjs.log
node --test tests/integration/download/1066-response-bound-version-race.test.js *> D:\tmp\r275-isolated-20261219\targeted\tests_integration_download_1066-response-bound-version-race.test.js.log
```

| 日志 | 实际结果 |
|---|---|
| `D:\tmp\r275-isolated-20261219\full-run.log` | 全量串行：`tests 3839 / pass 3810 / fail 27 / cancelled 0 / skipped 2 / todo 0`。其中第二阶段直接相关的 6 个文件共 12 条失败；其余失败及 `scope-gate` 隔离缺件背景见第一阶段报告。 |
| `targeted\tests_integration_identity_472-site-circle.test.mjs.log` | 7 tests / 3 pass / 4 fail。 |
| `targeted\tests_integration_identity_549-general-circle-identity.test.mjs.log` | 14 tests / 11 pass / 3 fail（`manual`、`circle anchor`、`typed circle anchor`）。 |
| `targeted\tests_integration_platform_594-gallery-native.test.mjs.log` | 6 tests / 5 pass / 1 fail（`byName('other')` 返回 G/R34）。 |
| `targeted\tests_integration_platform_212-shared-image-routing.test.mjs.log` | 12 tests / 11 pass / 1 fail（`repo.classifiedSources is not a function`）。 |
| `targeted\tests_integration_identity_25-startup-throughput.test.mjs.log` | 6 tests / 5 pass / 1 fail（冲突分支 target 实际 `pending`，旧期望 `confirmed`）。 |
| `targeted\tests_unit_b12_835-compact-prefix-inputs.test.mjs.log` | 6 tests / 4 pass / 2 fail（两次第二同站 UID 绑定均 `409 !== 200`）。 |
| `targeted\tests_integration_download_708-preview-overwrite.test.mjs.log` | 1 test / 1 fail（实际 `画师甲/5/907_p0.jpg`，旧期望 `画师甲/2/907_p0.jpg`）。 |
| `targeted\tests_integration_b12_907-deferred-force.test.mjs.log`、`907-restart-force.test.mjs.log` | 各 1 test / 1 fail；`Error: invalid_source_path`，栈在 `local-placement.js:29`。 |
| `targeted\tests_integration_download_1066-response-bound-version-race.test.js.log` | 2 tests / 2 fail；同为 `invalid_source_path`。 |
| `targeted\probe-742.log` | 真实仓储探针输出：`{"hasClassifiedSources":"function","classified":["Y","D","S","G","R34"],"out":null}`。 |

**历史证据复用**

- `artifacts/B03/circle-y123-20261218/report-group-user-adjudications-20261219.md`：第一阶段全量失败事实、17/18/05 的旧断言与实际输出、`549-general` 三模式、`835` 两次 409 的客观记录。
- `artifacts/B03/circle-y123-20261218/report-astra-circle-split.md`：未验收 astra 实现范围、代码位置与未交付边界。
- `artifacts/B05/live-7562eb7-20261217-234019/report-astra-general-circle-identity.md`、`report-astra-general-circle-continuation.md`：更早一轮实现与部分绿态记录；只能作为历史材料，不能替代当前隔离复跑。
- `artifacts/B05/live-7562eb7-20261217-234019/report-group-general-circle-gate.md`：此前对 539/551 断言改动的独立核验及“Twitter 属不同平台/一手站例外”的理由；该理由需与最新 17–18 一起复核。
- `artifacts/B03/circle-y123-20261218/report-group-gate-circle.md`：更早的 549 门禁报告（3955 tests / 34 fail，且报告记录退出码 0 与失败数不一致），仅作历史线索，不作为当前通过证据。
- `artifacts/B03/circle-y123-20261218/report-group-circle-y123-binding.md`：只读真实库中 `niliu_chahui` / Y1–Y4 的现状与历史拆分失败线索；未复制生产库或凭据。
- `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`、`dispatch-draft-user-adjudications-20261219.md`、`dispatch-group-phase2-test-inventory.md`：需求、用户裁定与本轮调研范围。
- `ledger/rules.jsonl`：seq 472、474、479、480、489、495、496、537–553 及对应 G-CAND/GM 原文。

**本轮未执行**

- 未修改源码、测试、需求原件、验收矩阵、运行库、真实图库或构建产物；未复制生产数据/凭据。
- 未执行 `npm run build`，未做浏览器/真实桌面验收，未重启生产，未做 `T+0/T+5m/T+10m/T+15m` 采样。
- 未重复执行全量回归（复用同一任务隔离副本已取得的 `full-run.log`）；未执行第三阶段 2/3/4/5 移动、去重、配套文件、回滚专项；未对 `907`/`1066` 的夹具/产品归因作最终结论；未对未验收测试改动给出通过或否决结论。

---

## 7. 只读边界声明

本报告只写入 `artifacts/B03/circle-y123-20261218/report-group-phase2-test-inventory.md`。调研期间未修改源码、测试、运行库、真实图库或构建产物，未复制生产数据或凭据，未重启服务，未提交或推送，未派发其他任务，未使用固定间隔轮询。后续由主控按本报告安排测试用例更新与红态验证；只有取得红态证据后，才进入产品源码整改。
