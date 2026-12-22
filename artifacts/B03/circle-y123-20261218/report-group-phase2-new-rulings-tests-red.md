# B03 · 第二阶段新增裁决测试编写与红态验证报告（2026-12-19）

- **角色**：`group/group`（Magpie high，单次测试编写 + 独立红态验证）。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`。工作树保留大量并行未提交改动（`src/server/**`、`src/web/**`、部分 `tests/**`）；本报告未清理、暂存、提交或覆盖任何非本任务文件。
- **本轮允许写入**：`tests/integration/{identity,library,crawl,platform}/**`、`tests/unit/{b12,web}/**`、`tests/e2e/{artist-panel,settings}/**`（本轮未用 e2e）及本报告。
- **边界**：未修改产品源码、配置、共享 `dist`、生产库或服务；未提交推送；未派发其他任务；未轮询；未启动生产服务。所有运行均在仓库内以 `node --test --test-concurrency=1 <file>` 直接执行，清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`；夹具自建临时数据目录与 `127.0.0.1` 空闲端口，不接触生产数据。
- **本轮新增 9 个测试文件**，共 42 个用例：**26 通过 / 16 失败（真实红态）**。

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

## 1. 本轮对应的用户裁定（原文来源）

来源 `pending-user-requirements-20261219.md` 第 39–47 行及 `dispatch-group-phase2-new-rulings-tests-red.md` 正文：

- **第 39 行**：① 所有已接入站点均须支持画师主页、作品链接及可可靠反查直图链接导入；② 链接导入成功后立即创建/复用对应画师文件夹；③ 已有画师 + 可靠核实的新账号 → 立即开始该账号首次全历史抓取，完成状态须与实际成功一致。
- **补充裁决 1–4（第 40 行）**：用户显式关联已有画师或新建画师＝人工绑定并受保护；同名文件夹占用先暂停并弹确认，同一人可关联复用、不同人另设目录名或取消；合作作品链接展示「第一作者最高、社团第二、其他按署名顺序」，每项有勾选框，支持单选/多选/Ctrl+A，点击批量导入按既有完整导入流程处理已勾选项；部分失败保留已成功项并可独立重试、幂等、同站限制、通知；待确认界面展示真实证据。
- **第 47 行**：继续核查后续未归属作品及建表证据，直到确认没有可建联证据才进入通知栏，禁止过早生成待确认；已有明确多个候选条件仍按原裁定（两者均待确认，用户选择）；同一文件夹同时有两个足够证据账号 → 两者均待确认。
- **旧问题真实缺陷**（`report-group-phase2-old-issues-test-correction.md` §5）：`split-candidate.js:130` 自动关联遇目录冲突返回英文内部码 `artist_folder_conflict`，前端原样显示；同站第二账号必须用用户指定中文，普通目录归属冲突须按实际原因中文提示并接入确认。

---

## 2. 逐文件结果（命令 + 实际输出 + 精确位置）

统一执行环境（每个文件单独跑）：

```powershell
$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''
node --test --test-concurrency=1 <file>
```

### 2.1 `tests/integration/platform/835-link-coverage.test.mjs` — 16/16 全绿（exit 0）

- **覆盖 seq 835 / R-02**：12 个一手站点（Twitter/Bluesky/Skeb/Misskey/Pawoo/ArtStation/DeviantArt/Tumblr/Newgrounds/Bilibili/Weibo/Lofter）主页+作品链接解析，Pixiv 主页/作品/pximg 直图，booru 作品与标签页，Yande 直图只作线索不臆造作品号，未知链接不识别。
- **实际输出**：`ℹ tests 16 / ℹ pass 16 / ℹ fail 0`，exit 0。
- **产品位置**：`src/server/platform/source-url.js`（`workLinkOf`/`artistTagLinkOf`）、`src/server/platform/profile.js`（`parseHomepageUrl`）。
- **判定**：绿。解析契约对已登记站点与直图/未知链接的边界符合裁定①。

### 2.2 `tests/integration/identity/835-link-first-author.test.mjs` — 1 通过 / 1 失败（exit 1）

- **覆盖 seq 835/539/540**：合作作品链接排序「首位个人 > 社团 > 其余署名」。
- **红态用例** `835 coop work link ranks first personal author above circle and later signers`：
  - 实际输出：`AssertionError: society (circle) must surface as the second-priority result, got ["501","502"]`（社团被整体丢弃）。
  - 产品位置：`src/server/identity/input-resolve.js:236` `resolveNames`（`input-resolve.js:276`/`292` 调 `artistNamesFromTagMap`/`danbooruCredits` 只取 artist 标签，未接 `coop-credits.js` 的 `creditIndex`，社团标签被丢弃）。
- **绿态用例** `835 coop work link never auto-binds a non-first personal author as owner`：候选全部 `queued`，默认 owner 为 `501`，未自动绑定。
- **判定**：真实红态。排序与社团展示未落地。

### 2.3 `tests/integration/identity/835-manual-associate.test.mjs` — 0 通过 / 2 失败（exit 1）

- **覆盖 seq 835/537/538**：用户显式关联/新建＝人工绑定（`binding_origin=manual`）并受保护。
- **红态用例**：
  - `835 显式关联已有画师记人工绑定且不被后续自动识别改写`：`actual: 'auto', expected: 'manual'`。
  - `835 显式新建画师（createArtist）同样记人工绑定`：`actual: 'auto', expected: 'manual'`。
- **产品位置**：`src/server/identity/identify.js:34`（`resolve` 走 `autoAssociate`）与 `src/server/identity/binding.js:249`（`autoAssociate` 写 `origin:'auto'`）；`identify.js:16-18` 的 `createArtist` 分支经 `identifyWithFiles` → `createArtistFromIdentification` → `autoAssociate`，同样记 `auto`。
- **判定**：真实红态。主动关联未记为人工，未享受人工保护。

### 2.4 `tests/integration/identity/549-folder-conflict-message.test.mjs` — 1 通过 / 2 失败（exit 1）

- **覆盖 seq 549（旧问题真实缺陷）**：目录冲突提示不得显示英文内部码；同站第二账号用用户指定中文。
- **绿态用例** `549 同站第二账号人工绑定返回用户指定中文`：`writeBinding` 同站第二账号抛 409 + 中文 `一个画师文件夹仅支持绑定一条类danbooru建表结果`（`binding.js:104` `CATALOG_LIMIT`）——已正确，如实记绿。
- **红态用例**：
  - `549 split-candidate queued 分支不得显示英文内部码...`：`actual: 'artist_folder_conflict'`（要求中文），缺 `payload.folder`/`conflict` 确认信息。产品位置 `src/server/identity/split-candidate.js:130`（`if (result.queued) throw conflict('artist_folder_conflict')`）。
  - `549 普通同名目录归属他人时按实际原因中文提示...`：`Error: artist_folder_conflict at assign (split-folder.js:24)`。产品位置 `src/server/library/split-folder.js:24`（目录归属他人时抛英文码）。
- **判定**：真实红态。旧缺陷仍未修：英文内部码绕过中文提示，且无确认信息。

### 2.5 `tests/integration/library/835-import-folder.test.mjs` — 0 通过 / 3 失败（exit 1）

- **覆盖 seq 835 裁定②③**：链接导入成功即建/复用文件夹；同名占用暂停+确认。
- **红态用例**：
  - `835 链接导入成功后立即创建同名画师文件夹`：`actual: null`（未创建目录）。
  - `835 同名文件夹已存在时复用该画师，不重复建档`：`2 !== 1`（为同名目录另建了第二个画师）。
  - `835 同名文件夹归属他人时暂停导入并返回确认信息`：`err: undefined`（未暂停、无 409 确认）。
- **产品位置**：`src/server/identity/identify.js:16-18` → `identifyWithFiles`（`src/server/identity/split-candidate.js` 仅在 `library` 存在且候选含 `catalog_tag` 且 `creditedFiles` 有本地匹配时才 `withSplitFolder`）；纯 URL 导入走 `createArtistFromIdentification`/`registerArtist`（`binding.js:253/71`），从不调用 `withSplitFolder`/`assign`，也不查同名文件夹归属。
- **判定**：真实红态。链接导入既未建目录，也不在占用时暂停确认。

### 2.6 `tests/integration/crawl/617-first-full.test.mjs` — 2 通过 / 2 失败（exit 1）

- **覆盖 seq 617/835 裁定③**：新账号首次全历史；完成写 `first_full_done=1`；既有账号不重复全量；失败保持未完成。
- **红态用例**：
  - `617 新账号首次抓取使用 full_history，成功后记录 first_full_done=1`：`0 !== 1`（成功后从未写完成位）。
  - `617 既有画师新增第二账号时，该账号首次仍须全量`：`actual: 'incremental', expected: 'full_history'`（只看第一个账号）。
- **产品位置**：`src/server/crawl/startup.js:13`（`const [account] = identityRepo.listAccounts(artistId)` 只取首个账号）；`src/server/crawl/engine.js:227`（完成后仅 `scheduler.complete(task.id)`，全仓无生产调用 `setAccountFirstFullDone(id, true)`，仅 `binding.js:168/365` 写 0）。
- **绿态用例**：既有已完成账号登记只跑 `incremental`；首次全量失败保持 `first_full_done=0`。
- **判定**：真实红态。完成位无生产写入；多账号只看首个。

### 2.7 `tests/unit/web/835-coop-batch-import.test.mjs` — 1 通过 / 5 失败（exit 1）

- **覆盖 seq 835 补充裁决 1–4（UI 层）**：合作排序、勾选框/多选/Ctrl+A、批量导入、部分失败独立重试、同站限制、真实证据。
- **红态用例**：
  - `合作候选展示顺序...`：`actual: ['second','circle','first'], expected: ['first','circle','second']`（未重排）。
  - `每项提供勾选框...`：`0 !== 3`（无勾选框）。
  - `点击批量导入...`：`须提供批量导入入口`（无批量入口）。
  - `部分失败保留已成功项并可独立重试`：`失败项须提供独立重试入口`（无逐项重试）。
  - `同站限制在批量导入前给出提示`：`vm.batchSiteLimit` 为 `undefined`。
- **绿态用例** `835 待确认界面展示真实证据而非空占位`：展开后展示 `catalog_tag` 与真实链接 `yande.re/post/show/777`。
- **产品位置**：`src/web/artist-panel/SearchCandidates.vue`（仅有 `data-testid="candidate-confirm"` 逐项确认按钮 `:52`，无 checkbox/多选/Ctrl+A/批量/重试/同站校验，按 `result.candidates` 原序渲染不排序）。
- **判定**：真实红态（UI 未实现多选批量交互）。证据展示已正确（绿）。

### 2.8 `tests/integration/identity/835-coop-batch.test.mjs` — 3/3 全绿（exit 0）

- **覆盖 seq 835 补充裁决（服务端批量契约）**：批量＝逐项走既有 `confirm` 唯一写路径；4 成功/1 同站限制失败保留成功项；失败项独立重试；重复导入幂等。
- **实际输出**：`ℹ tests 3 / ℹ pass 3 / ℹ fail 0`，exit 0。
- **产品位置**：`src/server/identity/routes.js`（`/api/binding-candidates/:id/confirm`）+ `binding.js:confirmCandidate`（`origin:'manual'`）+ `catalogConflict`（中文 `CATALOG_LIMIT`）。
- **判定**：绿。无新增批量端点，批量经既有逐项确认组合即可满足裁定（部分成功/独立重试/幂等/同站中文限制）。注：UI 批量入口缺失见 2.7，属 UI 红态，非服务端缺陷。

### 2.9 `tests/integration/identity/835-notification-timing.test.mjs` — 2 通过 / 1 失败（exit 1）

- **覆盖 seq 835/549 裁定（第 47 行）**：弱候选不得在完整建表核查前提前进 A04；明确多候选仍全部待确认；强证据自动绑定不出待确认。
- **红态用例** `835 弱证据候选在完整建表核查前不得立即出 A04 待确认`：`actual: [A04 卡], expected: []`（弱候选入队即出卡）。
- **产品位置**：`src/server/wiring/notification-domain.js:44`（`candidates.listPending()` 直接投影）+ `src/server/notifications/cards.js:79`（`put(cards,'A04',...)`）；`src/server/identity/candidate-reads.js:35` `listPending()` 仅过滤 `onlyParticipation`，无「完整建表核查完成」门槛。
- **绿态用例**：明确多候选两卡全出；强证据自动绑定零 A04。
- **判定**：真实红态。弱候选过早通知未修。

### 2.10 汇总

| 文件 | 用例 | 通过 | 失败 | exit |
|---|---|---|---|---|
| platform/835-link-coverage | 16 | 16 | 0 | 0 |
| identity/835-link-first-author | 2 | 1 | 1 | 1 |
| identity/835-manual-associate | 2 | 0 | 2 | 1 |
| identity/549-folder-conflict-message | 3 | 1 | 2 | 1 |
| library/835-import-folder | 3 | 0 | 3 | 1 |
| crawl/617-first-full | 4 | 2 | 2 | 1 |
| unit/web/835-coop-batch-import | 6 | 1 | 5 | 1 |
| identity/835-coop-batch | 3 | 3 | 0 | 0 |
| identity/835-notification-timing | 3 | 2 | 1 | 1 |
| **合计** | **42** | **26** | **16** | — |

合并跑（9 文件一次）复核：`ℹ tests 42 / ℹ pass 26 / ℹ fail 16`，exit 1，与逐文件一致。

---

## 3. 需 astra 处理的红态清单（精确产品位置）

1. **合作作品排序丢社团**：`src/server/identity/input-resolve.js:236/276/292` 未接 `coop-credits.js` `creditIndex`，社团标签被丢弃、无首位个人优先排序。（2.2）
2. **主动关联/新建记 auto**：`src/server/identity/identify.js:34` 与 `binding.js:249` 走 `origin:'auto'`；`createArtist` 分支（`identify.js:16-18`）同记 auto。应记 `manual` 并受人工保护。（2.3）
3. **目录冲突英文内部码**：`split-candidate.js:130`、`split-folder.js:24` 抛 `artist_folder_conflict` 英文码，且无 `payload.folder`/`conflict` 确认信息。应返回用户指定中文并按实际原因提示+确认。（2.4）
4. **链接导入不建/不复用/不暂停**：`identify.js:16-18` → `createArtistFromIdentification`/`registerArtist`（`binding.js:253/71`）从不 `withSplitFolder`，不查同名归属。应成功后建/复用目录、占用时 409 暂停确认。（2.5）
5. **first_full_done 无生产写入 + 只看首账号**：`crawl/engine.js:227` 完成后不写完成位；全仓无 `setAccountFirstFullDone(id,true)` 调用；`crawl/startup.js:13` 只取 `listAccounts()[0]`。应在抓取成功写 1、按新账号逐个全量、既有账号不重复。（2.6）
6. **候选 UI 无多选批量**：`src/web/artist-panel/SearchCandidates.vue` 缺 checkbox/多选/Ctrl+A/批量导入/逐项重试/同站校验/合作排序。服务端逐项确认已可用（2.8 绿）。（2.7）
7. **弱候选过早 A04**：`wiring/notification-domain.js:44` + `cards.js:79` + `candidate-reads.js:35` 无「完整建表核查完成」门槛，弱候选入队即通知。应核查耗尽后才进通知栏。（2.9）

---

## 4. 旧测试预期冲突（仅记录，未修改）

- `tests/integration/notifications/1053-dpy-and-candidate-providers.test.js` 用例 `B08-1046 弱证据候选出 A04 卡，确认后消失` **期望弱候选立即出 A04**。本组实测该文件 4/4 全绿——其断言与第 47 行新裁定（弱候选不得在完整建表核查前提前通知）**冲突**。该目录 `tests/integration/notifications/**` 不在本任务可写范围，**未修改**，仅在此记录；新裁定由 `tests/integration/identity/835-notification-timing.test.mjs`（2.9）覆盖。后续需用户裁定后由可写方统一纠偏。
- 其余旧测试本轮未发现因新裁定直接失效的断言（未全量扫描，只定向相关文件）。

---

## 5. 契约核对（阶段三下载归属 / 阶段四反查，仅核契约不扩测）

- **阶段三下载归属**：`src/server/download/` 域导出面存在（`createDownloadDomain` 等 24 个模块），下载归属与恢复链沿用既有 `download/service.js`、`download/transfer.js`、`download/local-placement.js`；本阶段新增裁决（链接导入/首次全量/目录冲突）与其接口无新增耦合，契约边界清晰。未扩展下载测试。
- **阶段四反查**：`src/` 内无 `reverse-image`/`reverseImage`/`反查`/`saucenao`/`iqdb`/`ascii2d` 实现（grep 空结果）。与 `report-group-phase2-new-rulings-inventory.md` §10 一致：反查属第四阶段，本阶段只保留接口边界（链接识别主干 `input-resolve.js`/`identify.js` 与反查「确认后导入」可共用 `writeBinding`/候选确认链）。本阶段未扩展反查测试。

---

## 6. 隔离、边界与未做项

- **数据/端口**：全部测试用夹具自建 `os.tmpdir()` 临时库与 `listenFree` 空闲端口，未使用生产 `R275_DATA_DIR`、生产库、凭据或真实图片；清空代理环境变量，仅走 `127.0.0.1`。
- **构建/浏览器**：本轮为测试编写+红态验证，未运行 `npm run build`、未改共享 `dist`、未起浏览器 e2e、未起生产服务。
- **未做**：未全仓 `node --test` 回归、未跑四条校验器/`verify-batch-*`、未提交推送。这些属后续定向/门禁阶段。
- **体积/空白检查**：9 个新测试文件均 < 20 KB（最大 5252 B）；无行尾空白；均为新增未跟踪文件（`??`），未触碰并行改动。

## 7. 结论

- 9 文件 42 用例：26 绿（真实正确行为，含链接覆盖全绿、同站中文限制、服务端批量契约、强证据不出通知、真实证据展示），16 红（7 类真实产品缺陷，见 §3）。
- 未为实现迁就断言、未人为制造失败；红态均来自当前产品代码真实行为。
- 待用户明确授权后再派 astra 按 §3 整改；本报告不把任何未运行项标为通过。
