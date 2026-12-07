# CLOSING-28 整改 r4（B02 / seq 1098）

- 批次：B02；seq：1098。
- 候选：`HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` ＋ 工作树。工作树包含 CLOSING-28 前几轮已存在、未提交的改动（`binding.js`、`candidate-reads.js`、`repository.js`、`startup-identity.js`、适配器等），本轮未回退、未改写它们。
- 范围：`artifacts/closing-28/review-r2.md` 的 R2-01、R2-02、R2-03，以及三项的红→绿回归用例。
- 本轮未提交 git。

结论：**REM_R4: PASS**。三项阻断均已关闭；全量 `2804 tests / 2803 pass / 0 fail / 1 skipped`；`CODE_COUNT=0`；四支校验器与需求包核查全 PASS。

## 0. 三项阻断关闭摘要

| 阻断 | 根因 | 权威修复位置 | 红态用例 | 终态 |
| --- | --- | --- | --- | --- |
| R2-01 改名把另一 UID 的现名写入磁盘及数据库 | 按名查询只返回 `present/name`，改名闸只比名字，不核对记录是否属于本画师已绑定 UID | `src/server/identity/artist-existence.js:57`；`src/server/wiring/artist-rename.js:36,76,83-88,128-133` | `tests/integration/identity/1098-batch-rename-y-name.test.mjs:185` | 关闭 |
| R2-02 未结束的开始标签触发自动绑定 | `readStartTag` 到 EOF 仍返回 `href`，调用方据此发出链接证据 | `src/server/platform/artist-record-links.js:39,43,64-65,109-111` | `tests/unit/platform/1098-artist-record-links.test.mjs:52`；`tests/integration/identity/1098-c28-link-arbitration.test.mjs:184` | 关闭 |
| R2-03 无本地样本时绕过 denied 候选自动绑定 | 链接发现另有一套 `reconcileLinkCandidates`，先滤掉非 pending 行再自动确认，看不到同一账号的 denied 行 | `src/server/identity/startup-discovery.js:24-97,48-58,66,210-214,345-347` | `tests/integration/identity/1098-c28-link-arbitration.test.mjs:223` | 关闭 |

## 1. R2-01：改名只接受本画师已绑定 UID 的现名

### 根因

- `checkNamedArtist` 对 Y/D 的按名查询只返回 `{ verdict: 'present', reason: 'exact_name', name }`，丢掉了响应里已经解析出的记录 `id`。
- `artist-rename.js` 的 `judgeSample` 只看 `present` 与名字；同名的 Y/799 因此可以被当成 Y/710 的现名，随后 `renameArtistFolderWithIdentity` 把该名字写入目录和 `artist.source_names/current_name`。

### 改法

- `artist-existence.js:57`：`present` 结果增加 `id: String(exact.id)`。这是同一次 `/artist.json`、`/artists.json` 响应里已有的字段，没有新增请求、没有新增解析分支。
- `artist-rename.js:36,76`：每个 Y/D 样本携带 `uids`，值来自 `boundUids(accounts, source)`；P 样本为 `[]`（P 已由 `uid`/`user_id_match` 约束）。
- `artist-rename.js:83-88`：`boundUids` 只从 `identityRepo.listAccounts(artistId)` 的 `account` 行取本画师、本平台的 `account_uid`。
- `artist-rename.js:128-133`：`present` 且样本有绑定 UID 时，`verdict.id` 必须落在 `sample.uids` 内，否则返回 `uncertain('record_uid_mismatch')`，不进入选名快照。

这样“某记录是否属于本画师”只由账号表里的绑定 UID 回答，不再由名字回答；同名但不同 UID 的记录不会落盘，也不会写数据库。

### 红→绿

- 红态：`artifacts/closing-28/rem-r4-red.log:39-55`，用例 `1098 C28-03 a stored Y name that resolves to another UID is not used for rename`，实际 `renamed=1`、期望 `0`。
- 绿态：同一用例通过；定向 39/39、身份邻域 76/76、全量 2803 pass。
- 回归断言同时覆盖落盘与数据库：`fs.readdirSync(f.libraryRoot)` 仍为 `['Pixiv_1']`，`currentName` 仍为 `Pixiv_1`，`currentSourceNames().y` 仍为 `former_y_name`（`1098-batch-rename-y-name.test.mjs:224-226`）。

### 测试夹具同步

`1098-batch-rename-y-name.test.mjs:104,108,156,158` 把 30 目录用例的 Y/D 绑定 UID 从 `y<n>`/`d<n>` 改为站点记录 ID `String(710+n)`/`String(810+n)`。旧夹具的 UID 永远不可能命中 `/artist.json` 的记录 ID，绿色态无法证明账号归属一致；这是 review-r2 对 C28-03 指出的夹具缺陷，不是为通过而放宽断言。

## 2. R2-02：未闭合的开始标签不产生链接证据

### 根因

`readStartTag` 在输入结束（EOF）时仍返回已读到的 `href`；`externalLinksOfHtml` 在 `:109-111` 直接使用该结果。因此 `<a href="https://www.pixiv.net/users/610"`（缺 `>`）会被当成外链，触发 P/610 自动绑定。按 WHATWG HTML 解析规则，EOF 发生在开始标签内部时只发 EOF token，不发该开始标签。

### 改法

- `artist-record-links.js:39,43`：`readStartTag` 记录 `closed`，只有读到 `>` 才置真。
- `artist-record-links.js:64-65`：EOF 退出时 `href` 一律置 `null`，同时返回 `closed:false`。
- `artist-record-links.js:109-111`：只有 `tag.closed && tag.name === 'a' && tag.href !== null` 才收集外链。

词法扫描仍只有这一处实现；未新增调用方分支，也未对“以后可能”的残缺标签写回退。

### 红→绿

- 红态（纯函数）：`rem-r4-red.log:118-140`，`1098 C28-05 an unclosed anchor start tag is not a link` 实际 `['https://www.pixiv.net/users/610']`、期望 `[]`。
- 红态（生产链）：`rem-r4-red.log:57-85`，`1098 C28-05 an unclosed anchor start tag does not bind P` 实际账号 `[['P','610','auto'],['Y','710','auto']]`、期望仅 `[['Y','710','auto']]`。
- 绿态：两条用例均通过；覆盖缺 `>`、只有开始标签、未加引号属性三种 EOF 形态（`1098-artist-record-links.test.mjs:53-55`）。

## 3. R2-03：无本地样本的链接发现复用同一仲裁

### 根因

`reconcileLinkCandidates` 是链接发现专用的第二套自动确认规则：它先把 `existing` 中非 `pending` 的行滤掉，再判断“只有一个候选”并自动绑定，因此看不到同一账号的 `denied` 行，也绕过了 `reconcileSource` 里的 `hasBindingRemoval` 人工解绑闸。有作品分支与无作品分支对同一账号状态给出不同结果。

### 改法

- 删除 `reconcileLinkCandidates`（全仓 `rg` 0 命中），不再保留第二套状态规则。
- `startup-discovery.js:210-214`：链接有效、且本轮没有 P 批次时，补一个空 P 批次（`samples/results` 为空、`sufficient:false`），让链接候选进入与作品回链相同的 `reconcileSource`。
- `startup-discovery.js:48-58`：链接候选合并时补 `platform: source`，与作品候选同形。
- `startup-discovery.js:66`：自动绑定统一要求 `!repo.hasBindingRemoval(artistId, source)`；`:77` 统一要求既有候选全部为同一账号的 `pending`，`denied` 行不满足即不绑定。
- 绑定后仍走原有 `queueCandidate`：用户否认/解绑的账号最多重新成为 `pending` 候选，不会被自动写绑定表。

### 红→绿

- 红态：`rem-r4-red.log:88-116`，`1098 C28-07 record links do not auto-bind a denied P candidate without local samples` 实际 `[['P','610','auto'],['Y','710','auto']]`、期望仅 `['Y','710','auto']`；同时 P 候选状态仍应为 `denied`。
- 绿态：该用例通过，P 候选保持 `[['610','denied']]`，且链接读取确实发生（请求含 `/ajax/user/610?full=1`）。
- 人工解绑补充用例：`1098-c28-link-arbitration.test.mjs:251`，先绑定 P/610 再经 `DELETE /api/accounts/:id` 解绑，再跑无本地样本的链接发现；断言仍只有 Y/710 绑定，P/610 最多回到 `pending`。该用例与 denied 用例共用 `reconcileSource` 的同一仲裁：解绑闸在 `:66`，denied 闸在 `:77`，故为绿态补充证据。
- 既有正向路径不回退：`1098 C28-07 a bound Y record without local samples still discovers its Pixiv account`（`:206`）仍通过，0 本地文件的 Y/710 能发现并核实 P/610。

## 4. 与本次改动直接相关的用例修正

- `tests/unit/b12/946-r17-closures.test.mjs:271,280`：`exact.id` 不再列入“死字段”清单，断言改为 `exact.id === '55774'`。原因：该字段现在有生产读取方（`artist-rename.js:131` 的 `verdict.id`），继续断言“没有 id”会与本次修复直接冲突。其余死分支断言（`Array.isArray(ports)`、`initial.verdict === 'present'`）保留。
- `tests/unit/b12/946-r18-fields.test.mjs:36`：期望结果增加 `id: '55774'`，与探测面实际输出一致。

## 5. 门禁（最终候选实跑）

| 命令 | 实际输出 | 退出码 |
| --- | --- | --- |
| `node --test --test-concurrency=1` | `tests 2804 / pass 2803 / fail 0 / cancelled 0 / skipped 1`，`duration_ms=797040.2388`（`artifacts/closing-28/rem-r4-full-test.log`） | 0 |
| 定向 1098 用例（unit＋integration） | `tests 39 / pass 39 / fail 0`（`rem-r4-green-targeted.log`） | 0 |
| `tests/integration/identity/*.test.mjs` | `tests 76 / pass 76 / fail 0`（`rem-r4-green-identity.log`） | 0 |
| B12 邻域（`946-*`、`832-*`、`946-startup-autorename`、`640-startup-library-scan`） | `tests 199 / pass 199 / fail 0`（`rem-r4-green-b12.log`） | 0 |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `CODE_COUNT=0`，共 1440 个文件，最大 `tests/integration/waterfall/view.test.js` 19,926 B | 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `node tools/verify-batch-table.mjs B02` | `统计：未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4`；`PASS BATCH-TABLE B02` | 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980` | 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536`，`files=102` | 0 |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/rem-r4-contract-snapshot.json` | `modules=486 seq=274/1 missing=0 state=28` | 0 |
| `git diff --check -- src tests` | 无输出 | 0 |

红态原始日志：`artifacts/closing-28/rem-r4-red.log`（`tests 27 / pass 23 / fail 4`，4 条失败即上述三项的 4 个反例）。

## 6. 最高要求第 2—5 项逐条自证

### 第 2 项：模块化

- **依赖接口不依赖实现**：R2-01 只扩展 `exists` 端口返回的既有结果字段，`artist-rename.js` 仍通过注入的 `exists` 调用，不 import 探测模块内部；R2-02 只改 `artist-record-links.js` 的导出函数内部；R2-03 只改 `startup-discovery.js` 内部编排，调用方签名未变。
- **单一职责**：`artist-record-links.js` 仍只回答“HTML 里有哪些外链证据”；`artist-existence.js` 仍只回答“该名字/UID 的站点记录是什么”；`startup-discovery.js` 仍是唯一“候选→绑定”仲裁者。移走其中任一问题，该模块输出整体失效，没有“顺手”职责。
- **组合优先于继承**：本轮未新增 `extends`，复用全部经既有函数注入（`exists`、`reconcileSource`）。
- **状态纪律**：本轮未新增模块级可变状态，未新增 `@state-holder`；`export-contract` 快照 `state=28` 与既有清单一致。
- **单文件 ≤20 KB**：最终候选 `CODE_COUNT=0`，最大 19,926 B。

### 第 3 项：禁止补丁套补丁

- R2-01 的唯一权威是“绑定 UID 集合”，在 `boundUids` 计算一次，改名闸只读该集合；没有按名字兜底的第二条路径。
- R2-02 的唯一权威是 `readStartTag` 的 `closed` 状态；没有在调用方另写“尾部是否有 `>`”的修补。
- R2-03 直接删除 `reconcileLinkCandidates`，没有保留旁路或兼容层；全仓 `rg reconcileLinkCandidates` 为 0 命中，链接与作品回链共用 `reconcileSource` 一套状态规则。

### 第 4 项：禁止给不存在的东西加判定、校验

- `exact.id` 有生产读取方（`artist-rename.js:131`）和用例断言（`946-r17:280`、`946-r18:36`），不是无调用方的公开面。
- `closed` 只有 `externalLinksOfHtml` 一个调用点使用（`:111`），没有为其他调用方预留分支。
- `record_uid_mismatch` 只在 `judgeSample` 的 `present` 分支产生，且只在样本有绑定 UID 时检查；没有对 P 重复校验已由 `user_id_match` 保证的不变量。
- 未写不可达分支，未为“以后可能”的回退写代码。

### 第 5 项：必须留下良好的修改空间

- 改动面：R2-01 为 2 个文件、3 处小改；R2-02 为 1 个文件、3 处小改；R2-03 为净删除一个函数＋5 行批次补齐，未扩散到适配器或 UI。
- “某账号是否属于本画师”只在 `boundUids` 表示一次；“人工解绑”只在 `hasBindingRemoval` 表示一次；“候选能否自动确认”只在 `reconcileSource` 表示一次。
- 测试夹具把 `y<n>` 改为真实记录 ID，消除了“夹具 UID 与站点记录 ID 是两套事实”的重复表示；没有把生产判定复制进测试。

## 7. 功能完整（第 1 项）证据索引

| 阻断 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| R2-01 | `src/server/identity/artist-existence.js:57`；`src/server/wiring/artist-rename.js:36,76,83-88,128-133` | `1098 C28-03 a stored Y name that resolves to another UID is not used for rename`（红：`rem-r4-red.log:39-55`；绿：定向 39/39） |
| R2-02 | `src/server/platform/artist-record-links.js:39,43,64-65,109-111` | `1098 C28-05 an unclosed anchor start tag is not a link`、`1098 C28-05 an unclosed anchor start tag does not bind P`（红：`rem-r4-red.log:57-85,118-140`） |
| R2-03 | `src/server/identity/startup-discovery.js:24-97,48-58,66,210-214,345-347` | `1098 C28-07 record links do not auto-bind a denied P candidate without local samples`、`... after a manual P unbind ...`（红：`rem-r4-red.log:88-116`；绿：定向 39/39） |

## 8. 第 2—5 项结论

- 第 2 项（模块化）：PASS — 依赖注入的既有端口、单一职责、无新增 `extends`、无新增状态持有者，`CODE_COUNT=0`。
- 第 3 项（禁止补丁套补丁）：PASS — 三项各只有一处权威实现，链接仲裁的重复函数已删除。
- 第 4 项（禁止给不存在的东西加判定）：PASS — 新增字段与 `closed` 标志均有生产读取方，无不可达分支、无预留回退。
- 第 5 项（良好的修改空间）：PASS — 改动面 4 个产品文件，绑定 UID、人工解绑、自动确认三件事实各只表示一次。

`REM_R4: PASS`
